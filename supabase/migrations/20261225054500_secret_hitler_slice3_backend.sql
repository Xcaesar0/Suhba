-- ============================================================================
-- Secret Hitler (هتلر السري) — Slice 3 Server-Authoritative Backend & RPCs
-- Pure additive migration (+ widening switch_room_game to accept 'secret-hitler').
-- Zero modifications to Coup RPCs/tables, Spy RPCs/tables, or rooms_status_check.
-- ============================================================================

-- 1. Widen public.switch_room_game to allow 'secret-hitler' alongside 'spy' & 'coup'
create or replace function public.switch_room_game(
  p_room_id uuid,
  p_game_id text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_room record;
  v_next_settings jsonb;
begin
  if v_uid is null then raise exception 'Not authenticated'; end if;
  if p_game_id not in ('spy', 'coup', 'secret-hitler') then
    raise exception 'Invalid game_id: %', p_game_id;
  end if;

  select * into v_room from public.rooms where id = p_room_id for update;
  if not found then raise exception 'Room not found'; end if;
  if v_room.host_id <> v_uid then
    raise exception 'Only the host can switch games';
  end if;
  if v_room.status <> 'lobby' then
    raise exception 'Cannot switch game outside lobby';
  end if;

  v_next_settings := coalesce(v_room.settings, '{}'::jsonb);

  if p_game_id = 'coup' and not (v_next_settings ? 'responseTimeoutSec') then
    v_next_settings := v_next_settings || '{"responseTimeoutSec": null}'::jsonb;
  end if;

  if p_game_id = 'secret-hitler' then
    if not (v_next_settings ? 'timerSeconds') then
      v_next_settings := v_next_settings || '{"timerSeconds": null}'::jsonb;
    end if;
    if not (v_next_settings ? 'narratorEnabled') then
      v_next_settings := v_next_settings || '{"narratorEnabled": false}'::jsonb;
    end if;
    if not (v_next_settings ? 'narratorVoicePack') then
      v_next_settings := v_next_settings || '{"narratorVoicePack": "default"}'::jsonb;
    end if;
  end if;

  update public.rooms
  set game_id = p_game_id,
      settings = v_next_settings
  where id = p_room_id;

  return jsonb_build_object('ok', true, 'game_id', p_game_id, 'settings', v_next_settings);
end;
$$;

revoke all on function public.switch_room_game(uuid, text) from public, anon;
grant execute on function public.switch_room_game(uuid, text) to authenticated;

-- 2. public.sh_public_state (Realtime enabled, REPLICA IDENTITY FULL, member SELECT only)
create table if not exists public.sh_public_state (
  room_id uuid primary key references public.rooms (id) on delete cascade,
  state_version int not null default 1,
  phase text not null check (
    phase in (
      'reveal',
      'nomination',
      'voting',
      'vote_result',
      'legislative_president',
      'legislative_chancellor',
      'veto_pending',
      'policy_enacted',
      'chaos',
      'power_investigate',
      'power_investigate_result',
      'power_peek',
      'power_special_election',
      'power_execution',
      'results'
    )
  ),
  round_number int not null default 1,
  player_order uuid[] not null,
  public_players jsonb not null default '[]'::jsonb,
  alive_player_ids uuid[] not null,
  president_id uuid not null,
  chancellor_id uuid,
  nominee_id uuid,
  prev_president_id uuid,
  prev_chancellor_id uuid,
  special_next_president_id uuid,
  liberal_policies int not null default 0 check (liberal_policies between 0 and 5),
  fascist_policies int not null default 0 check (fascist_policies between 0 and 6),
  election_tracker int not null default 0 check (election_tracker between 0 and 3),
  draw_count int not null default 17 check (draw_count >= 0),
  discard_count int not null default 0 check (discard_count >= 0),
  ready_player_ids uuid[] not null default '{}'::uuid[],
  voted_player_ids uuid[] not null default '{}'::uuid[],
  last_votes jsonb,
  last_policy text check (last_policy in ('liberal', 'fascist')),
  last_log jsonb,
  veto_rejected boolean not null default false,
  deadline_at timestamptz,
  winner text check (winner in ('liberal', 'fascist')),
  win_reason text,
  revealed_roles jsonb,
  updated_at timestamptz not null default now()
);

drop trigger if exists set_sh_public_state_updated_at on public.sh_public_state;
create trigger set_sh_public_state_updated_at
  before update on public.sh_public_state
  for each row execute function public.handle_updated_at();

alter table public.sh_public_state enable row level security;

drop policy if exists "sh_public_state_select_member" on public.sh_public_state;
create policy "sh_public_state_select_member"
  on public.sh_public_state for select
  to authenticated
  using (public.is_room_member(room_id));

revoke insert, update, delete on public.sh_public_state from anon, authenticated;
grant select on public.sh_public_state to authenticated;

alter table public.sh_public_state replica identity full;

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'sh_public_state'
  ) then
    alter publication supabase_realtime add table public.sh_public_state;
  end if;
end $$;

-- 3. public.sh_private_state (STRICTLY LOCKED — NOT in Realtime, zero client policies)
create table if not exists public.sh_private_state (
  room_id uuid primary key references public.rooms (id) on delete cascade,
  roles jsonb not null default '{}'::jsonb,
  draw_pile text[] not null default '{}'::text[],
  discard_pile text[] not null default '{}'::text[],
  legislative_hand text[] not null default '{}'::text[],
  peeked_cards text[] not null default '{}'::text[],
  pending_votes jsonb not null default '{}'::jsonb,
  last_investigation jsonb,
  investigated_player_ids uuid[] not null default '{}'::uuid[]
);

alter table public.sh_private_state enable row level security;

revoke all on public.sh_private_state from public, anon, authenticated;

-- 4. Internal Helpers (all revoked from public, anon, authenticated)

create or replace function public._sh_player_name(p_players jsonb, p_uid uuid)
returns text
language sql
immutable
as $$
  select coalesce(
    (
      select elem ->> 'displayName'
      from jsonb_array_elements(coalesce(p_players, '[]'::jsonb)) elem
      where elem ->> 'userId' = p_uid::text
      limit 1
    ),
    'لاعب'
  );
$$;

create or replace function public._sh_phase_deadline(p_room_id uuid)
returns timestamptz
language plpgsql
security definer
set search_path = public
as $$
declare
  v_raw text;
  v_sec int;
begin
  select settings ->> 'timerSeconds' into v_raw
  from public.rooms
  where id = p_room_id;

  if v_raw is null or v_raw !~ '^[0-9]+$' then
    return null;
  end if;

  v_sec := v_raw::int;
  if v_sec in (30, 45, 60) then
    return now() + make_interval(secs => v_sec);
  end if;

  return null;
end;
$$;

create or replace function public._sh_next_alive_clockwise(
  p_order uuid[],
  p_alive uuid[],
  p_from uuid
)
returns uuid
language plpgsql
immutable
as $$
declare
  v_len int := coalesce(array_length(p_order, 1), 0);
  v_idx int := 0;
  v_step int;
  v_cand uuid;
begin
  if v_len = 0 then
    return p_from;
  end if;

  for i in 1..v_len loop
    if p_order[i] = p_from then
      v_idx := i;
      exit;
    end if;
  end loop;

  for v_step in 1..v_len loop
    v_cand := p_order[((v_idx - 1 + v_step) % v_len) + 1];
    if v_cand = any(p_alive) then
      return v_cand;
    end if;
  end loop;

  return p_alive[1];
end;
$$;

create or replace function public._sh_executive_power_for(
  p_start_count int,
  p_fascist_count int
)
returns text
language sql
immutable
as $$
  select case
    when p_start_count <= 6 then
      case p_fascist_count
        when 3 then 'peek'
        when 4 then 'execution'
        when 5 then 'execution'
        else null
      end
    when p_start_count <= 8 then
      case p_fascist_count
        when 2 then 'investigate'
        when 3 then 'special_election'
        when 4 then 'execution'
        when 5 then 'execution'
        else null
      end
    else
      case p_fascist_count
        when 1 then 'investigate'
        when 2 then 'investigate'
        when 3 then 'special_election'
        when 4 then 'execution'
        when 5 then 'execution'
        else null
      end
  end;
$$;

create or replace function public._sh_ensure_draw_pile(
  p_room_id uuid,
  p_min_cards int default 3
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_priv public.sh_private_state%rowtype;
  v_draw text[];
  v_discard text[];
  v_draw_len int;
begin
  select * into v_priv
  from public.sh_private_state
  where room_id = p_room_id
  for update;

  if not found then return; end if;

  v_draw := coalesce(v_priv.draw_pile, '{}'::text[]);
  v_discard := coalesce(v_priv.discard_pile, '{}'::text[]);
  v_draw_len := coalesce(array_length(v_draw, 1), 0);

  if v_draw_len < p_min_cards and coalesce(array_length(v_discard, 1), 0) > 0 then
    select coalesce(array_agg(c order by random()), '{}'::text[])
      into v_draw
    from unnest(v_draw || v_discard) as c;

    v_discard := '{}'::text[];

    update public.sh_private_state
    set draw_pile = v_draw,
        discard_pile = v_discard
    where room_id = p_room_id;
  end if;

  update public.sh_public_state
  set draw_count = coalesce(array_length(v_draw, 1), 0),
      discard_count = coalesce(array_length(v_discard, 1), 0)
  where room_id = p_room_id;
end;
$$;

create or replace function public._sh_finish_if_winner(
  p_room_id uuid,
  p_winner text,
  p_reason text
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_pub public.sh_public_state%rowtype;
  v_priv public.sh_private_state%rowtype;
  v_log_text text;
begin
  select * into v_pub
  from public.sh_public_state
  where room_id = p_room_id
  for update;

  if not found then return false; end if;

  -- Strictly idempotent
  if v_pub.phase = 'results' then
    return true;
  end if;

  select * into v_priv
  from public.sh_private_state
  where room_id = p_room_id
  for update;

  v_log_text := case p_reason
    when 'five_liberal_policies' then 'فاز الليبراليون بإقرار 5 قوانين ليبرالية!'
    when 'six_fascist_policies' then 'فاز الفاشيون بإقرار 6 قوانين فاشية!'
    when 'leader_executed' then 'فاز الليبراليون بعد إقصاء الزعيم السري!'
    when 'leader_elected_chancellor' then 'فاز الفاشيون بانتخاب الزعيم السري مستشاراً!'
    else case when p_winner = 'liberal' then 'فاز الليبراليون!' else 'فاز الفاشيون!' end
  end;

  update public.sh_public_state
  set phase = 'results',
      winner = p_winner,
      win_reason = p_reason,
      revealed_roles = v_priv.roles,
      deadline_at = null,
      state_version = state_version + 1,
      last_log = jsonb_build_object('text', v_log_text, 'type', 'win', 'at', now())
  where room_id = p_room_id;

  -- Clear active_round so Spy triggers ignore Secret Hitler results
  update public.rooms
  set status = 'results',
      active_round = null
  where id = p_room_id;

  -- Increment stats strictly for non-guest players
  update public.profiles p
  set games_played = p.games_played + 1,
      wins = p.wins + case
        when p_winner = 'liberal' and (v_priv.roles ->> p.id::text) = 'liberal' then 1
        when p_winner = 'fascist' and (v_priv.roles ->> p.id::text) in ('fascist', 'leader') then 1
        else 0
      end
  where p.is_guest = false
    and p.id = any(v_pub.player_order);

  return true;
end;
$$;

create or replace function public._sh_advance_president(p_room_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_pub public.sh_public_state%rowtype;
  v_next_pres uuid;
begin
  select * into v_pub
  from public.sh_public_state
  where room_id = p_room_id
  for update;

  if not found or v_pub.phase = 'results' then
    return;
  end if;

  if v_pub.special_next_president_id is not null then
    if v_pub.special_next_president_id = any(v_pub.alive_player_ids) then
      v_next_pres := v_pub.special_next_president_id;
    else
      v_next_pres := public._sh_next_alive_clockwise(
        v_pub.player_order,
        v_pub.alive_player_ids,
        v_pub.special_next_president_id
      );
    end if;
  else
    v_next_pres := public._sh_next_alive_clockwise(
      v_pub.player_order,
      v_pub.alive_player_ids,
      v_pub.president_id
    );
  end if;

  update public.sh_public_state
  set phase = 'nomination',
      president_id = v_next_pres,
      special_next_president_id = null,
      chancellor_id = null,
      nominee_id = null,
      voted_player_ids = '{}'::uuid[],
      veto_rejected = false,
      round_number = round_number + 1,
      deadline_at = public._sh_phase_deadline(p_room_id),
      state_version = state_version + 1
  where room_id = p_room_id;
end;
$$;

create or replace function public._sh_trigger_chaos(p_room_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_pub public.sh_public_state%rowtype;
  v_priv public.sh_private_state%rowtype;
  v_draw text[];
  v_card text;
  v_new_lib int;
  v_new_fas int;
begin
  perform public._sh_ensure_draw_pile(p_room_id, 1);

  select * into v_pub from public.sh_public_state where room_id = p_room_id for update;
  select * into v_priv from public.sh_private_state where room_id = p_room_id for update;

  v_draw := coalesce(v_priv.draw_pile, '{}'::text[]);
  if coalesce(array_length(v_draw, 1), 0) < 1 then
    raise exception 'لا توجد بطاقات كافية في كومة السحب';
  end if;

  v_card := v_draw[1];
  if array_length(v_draw, 1) > 1 then
    v_draw := v_draw[2:array_length(v_draw, 1)];
  else
    v_draw := '{}'::text[];
  end if;

  update public.sh_private_state
  set draw_pile = v_draw,
      legislative_hand = '{}'::text[]
  where room_id = p_room_id;

  v_new_lib := v_pub.liberal_policies + case when v_card = 'liberal' then 1 else 0 end;
  v_new_fas := v_pub.fascist_policies + case when v_card = 'fascist' then 1 else 0 end;

  update public.sh_public_state
  set liberal_policies = v_new_lib,
      fascist_policies = v_new_fas,
      election_tracker = 0,
      prev_president_id = null,
      prev_chancellor_id = null,
      chancellor_id = null,
      nominee_id = null,
      voted_player_ids = '{}'::uuid[],
      veto_rejected = false,
      last_policy = v_card,
      draw_count = coalesce(array_length(v_draw, 1), 0),
      state_version = state_version + 1,
      last_log = jsonb_build_object(
        'text',
        case when v_card = 'liberal'
          then 'حالة فوضى! تم إقرار قانون ليبرالي عشوائياً وتجاهل الصلاحيات'
          else 'حالة فوضى! تم إقرار قانون فاشي عشوائياً وتجاهل الصلاحيات'
        end,
        'type', 'chaos',
        'at', now()
      )
  where room_id = p_room_id;

  perform public._sh_ensure_draw_pile(p_room_id, 3);

  if v_new_lib >= 5 then
    perform public._sh_finish_if_winner(p_room_id, 'liberal', 'five_liberal_policies');
  elsif v_new_fas >= 6 then
    perform public._sh_finish_if_winner(p_room_id, 'fascist', 'six_fascist_policies');
  else
    update public.sh_public_state
    set phase = 'chaos',
        deadline_at = now() + interval '4 seconds',
        state_version = state_version + 1
    where room_id = p_room_id;
  end if;
end;
$$;

create or replace function public._sh_first_eligible_nominee(p_pub public.sh_public_state)
returns uuid
language plpgsql
immutable
as $$
declare
  v_len int := coalesce(array_length(p_pub.player_order, 1), 0);
  v_alive_len int := coalesce(array_length(p_pub.alive_player_ids, 1), 0);
  v_idx int := 0;
  v_step int;
  v_cand uuid;
begin
  for i in 1..v_len loop
    if p_pub.player_order[i] = p_pub.president_id then
      v_idx := i;
      exit;
    end if;
  end loop;

  for v_step in 1..v_len loop
    v_cand := p_pub.player_order[((v_idx - 1 + v_step) % v_len) + 1];
    if v_cand = any(p_pub.alive_player_ids)
       and v_cand <> p_pub.president_id
       and v_cand is distinct from p_pub.prev_chancellor_id
       and (v_alive_len <= 5 or v_cand is distinct from p_pub.prev_president_id) then
      return v_cand;
    end if;
  end loop;

  -- Fallback if term limits somehow leave no eligible candidate
  return public._sh_next_alive_clockwise(p_pub.player_order, p_pub.alive_player_ids, p_pub.president_id);
end;
$$;

create or replace function public._sh_first_eligible_power_target(
  p_pub public.sh_public_state,
  p_priv public.sh_private_state
)
returns uuid
language plpgsql
immutable
as $$
declare
  v_len int := coalesce(array_length(p_pub.player_order, 1), 0);
  v_idx int := 0;
  v_step int;
  v_cand uuid;
begin
  for i in 1..v_len loop
    if p_pub.player_order[i] = p_pub.president_id then
      v_idx := i;
      exit;
    end if;
  end loop;

  for v_step in 1..v_len loop
    v_cand := p_pub.player_order[((v_idx - 1 + v_step) % v_len) + 1];
    if v_cand = any(p_pub.alive_player_ids) and v_cand <> p_pub.president_id then
      if p_pub.phase <> 'power_investigate'
         or not (v_cand = any(coalesce(p_priv.investigated_player_ids, '{}'::uuid[]))) then
        return v_cand;
      end if;
    end if;
  end loop;

  return null;
end;
$$;

create or replace function public._sh_cast_vote_for(
  p_room_id uuid,
  p_voter_id uuid,
  p_approve boolean
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_pub public.sh_public_state%rowtype;
  v_priv public.sh_private_state%rowtype;
  v_pending jsonb;
  v_voted uuid[];
  v_all_voted boolean;
  v_yes int := 0;
  v_no int := 0;
  v_votes_arr jsonb := '[]'::jsonb;
  v_pid uuid;
  v_val boolean;
  v_pres_name text;
  v_nom_name text;
begin
  select * into v_pub from public.sh_public_state where room_id = p_room_id for update;
  select * into v_priv from public.sh_private_state where room_id = p_room_id for update;

  if v_pub.phase <> 'voting' then
    raise exception 'لا يمكن التصويت خارج مرحلة الاقتراع';
  end if;
  if not (p_voter_id = any(v_pub.alive_player_ids)) then
    raise exception 'هذا اللاعب غير مؤهل للتصويت';
  end if;
  if p_voter_id = any(v_pub.voted_player_ids) then
    raise exception 'تم تسجيل صوتك بالفعل';
  end if;

  v_pending := coalesce(v_priv.pending_votes, '{}'::jsonb) || jsonb_build_object(p_voter_id::text, p_approve);
  v_voted := array_append(v_pub.voted_player_ids, p_voter_id);

  select bool_and(u = any(v_voted))
    into v_all_voted
  from unnest(v_pub.alive_player_ids) as u;

  if not coalesce(v_all_voted, false) then
    update public.sh_private_state
    set pending_votes = v_pending
    where room_id = p_room_id;

    update public.sh_public_state
    set voted_player_ids = v_voted,
        state_version = state_version + 1
    where room_id = p_room_id;

    return jsonb_build_object(
      'ok', true,
      'phase', 'voting',
      'voted_count', coalesce(array_length(v_voted, 1), 0),
      'total_alive', coalesce(array_length(v_pub.alive_player_ids, 1), 0)
    );
  end if;

  -- All alive players voted: reveal tally ordered by player_order
  for v_pid in select u from unnest(v_pub.player_order) as u where u = any(v_pub.alive_player_ids) loop
    v_val := coalesce((v_pending ->> v_pid::text)::boolean, false);
    if v_val then
      v_yes := v_yes + 1;
    else
      v_no := v_no + 1;
    end if;
    v_votes_arr := v_votes_arr || jsonb_build_array(
      jsonb_build_object('userId', v_pid::text, 'approve', v_val)
    );
  end loop;

  v_pres_name := public._sh_player_name(v_pub.public_players, v_pub.president_id);
  v_nom_name := public._sh_player_name(v_pub.public_players, v_pub.nominee_id);

  update public.sh_private_state
  set pending_votes = '{}'::jsonb
  where room_id = p_room_id;

  if v_yes > v_no then
    update public.sh_public_state
    set phase = 'vote_result',
        chancellor_id = v_pub.nominee_id,
        voted_player_ids = v_voted,
        last_votes = v_votes_arr,
        election_tracker = 0,
        deadline_at = now() + interval '3 seconds',
        state_version = state_version + 1,
        last_log = jsonb_build_object(
          'text', format('تم اعتماد الحكومة: %s (الرئيس) و%s (المستشار) — %s/%s', v_pres_name, v_nom_name, v_yes, v_no),
          'type', 'vote_passed',
          'at', now()
        )
    where room_id = p_room_id;

    return jsonb_build_object(
      'ok', true,
      'phase', 'vote_result',
      'passed', true,
      'yes_count', v_yes,
      'no_count', v_no
    );
  else
    update public.sh_public_state
    set phase = 'vote_result',
        chancellor_id = null,
        voted_player_ids = v_voted,
        last_votes = v_votes_arr,
        election_tracker = least(3, election_tracker + 1),
        deadline_at = now() + interval '3 seconds',
        state_version = state_version + 1,
        last_log = jsonb_build_object(
          'text', format('رُفضت الحكومة (%s/%s) — مؤشر الفشل %s/3', v_yes, v_no, least(3, v_pub.election_tracker + 1)),
          'type', 'vote_rejected',
          'at', now()
        )
    where room_id = p_room_id;

    return jsonb_build_object(
      'ok', true,
      'phase', 'vote_result',
      'passed', false,
      'yes_count', v_yes,
      'no_count', v_no
    );
  end if;
end;
$$;

create or replace function public._sh_continue_phase_internal(p_room_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_pub public.sh_public_state%rowtype;
  v_priv public.sh_private_state%rowtype;
  v_draw text[];
  v_hand text[];
  v_power text;
  v_has_inv_target boolean;
begin
  select * into v_pub from public.sh_public_state where room_id = p_room_id for update;
  if not found then raise exception 'حالة اللعبة غير موجودة'; end if;

  select * into v_priv from public.sh_private_state where room_id = p_room_id for update;

  if v_pub.phase = 'vote_result' then
    if v_pub.chancellor_id is not null then
      -- Secret Leader elected Chancellor when >= 3 Fascist policies -> Fascist win
      if v_pub.fascist_policies >= 3 and (v_priv.roles ->> v_pub.chancellor_id::text) = 'leader' then
        perform public._sh_finish_if_winner(p_room_id, 'fascist', 'leader_elected_chancellor');
        return jsonb_build_object('ok', true, 'phase', 'results', 'winner', 'fascist');
      end if;

      perform public._sh_ensure_draw_pile(p_room_id, 3);
      select * into v_priv from public.sh_private_state where room_id = p_room_id for update;
      v_draw := coalesce(v_priv.draw_pile, '{}'::text[]);
      v_hand := v_draw[1:3];
      if array_length(v_draw, 1) > 3 then
        v_draw := v_draw[4:array_length(v_draw, 1)];
      else
        v_draw := '{}'::text[];
      end if;

      update public.sh_private_state
      set draw_pile = v_draw,
          legislative_hand = v_hand
      where room_id = p_room_id;

      update public.sh_public_state
      set phase = 'legislative_president',
          veto_rejected = false,
          draw_count = coalesce(array_length(v_draw, 1), 0),
          deadline_at = public._sh_phase_deadline(p_room_id),
          state_version = state_version + 1
      where room_id = p_room_id;

      return jsonb_build_object('ok', true, 'phase', 'legislative_president');
    else
      if v_pub.election_tracker >= 3 then
        perform public._sh_trigger_chaos(p_room_id);
        select phase into v_pub.phase from public.sh_public_state where room_id = p_room_id;
        return jsonb_build_object('ok', true, 'phase', v_pub.phase);
      else
        perform public._sh_advance_president(p_room_id);
        return jsonb_build_object('ok', true, 'phase', 'nomination');
      end if;
    end if;

  elsif v_pub.phase = 'policy_enacted' then
    if v_pub.last_policy = 'fascist' then
      v_power := public._sh_executive_power_for(
        coalesce(array_length(v_pub.player_order, 1), 0),
        v_pub.fascist_policies
      );

      if v_power = 'peek' then
        perform public._sh_ensure_draw_pile(p_room_id, 3);
        select * into v_priv from public.sh_private_state where room_id = p_room_id for update;
        update public.sh_private_state
        set peeked_cards = (coalesce(v_priv.draw_pile, '{}'::text[]))[1:3]
        where room_id = p_room_id;

        update public.sh_public_state
        set phase = 'power_peek',
            deadline_at = public._sh_phase_deadline(p_room_id),
            state_version = state_version + 1
        where room_id = p_room_id;

        return jsonb_build_object('ok', true, 'phase', 'power_peek');

      elsif v_power = 'investigate' then
        select exists (
          select 1
          from unnest(v_pub.alive_player_ids) u
          where u <> v_pub.president_id
            and not (u = any(coalesce(v_priv.investigated_player_ids, '{}'::uuid[])))
        ) into v_has_inv_target;

        if v_has_inv_target then
          update public.sh_public_state
          set phase = 'power_investigate',
              deadline_at = public._sh_phase_deadline(p_room_id),
              state_version = state_version + 1
          where room_id = p_room_id;
          return jsonb_build_object('ok', true, 'phase', 'power_investigate');
        end if;

        perform public._sh_advance_president(p_room_id);
        return jsonb_build_object('ok', true, 'phase', 'nomination');

      elsif v_power = 'special_election' then
        update public.sh_public_state
        set phase = 'power_special_election',
            deadline_at = public._sh_phase_deadline(p_room_id),
            state_version = state_version + 1
        where room_id = p_room_id;
        return jsonb_build_object('ok', true, 'phase', 'power_special_election');

      elsif v_power = 'execution' then
        update public.sh_public_state
        set phase = 'power_execution',
            deadline_at = public._sh_phase_deadline(p_room_id),
            state_version = state_version + 1
        where room_id = p_room_id;
        return jsonb_build_object('ok', true, 'phase', 'power_execution');
      end if;
    end if;

    perform public._sh_advance_president(p_room_id);
    return jsonb_build_object('ok', true, 'phase', 'nomination');

  elsif v_pub.phase = 'chaos' then
    perform public._sh_advance_president(p_room_id);
    return jsonb_build_object('ok', true, 'phase', 'nomination');

  elsif v_pub.phase = 'power_investigate_result' then
    update public.sh_private_state
    set last_investigation = null
    where room_id = p_room_id;
    perform public._sh_advance_president(p_room_id);
    return jsonb_build_object('ok', true, 'phase', 'nomination');

  elsif v_pub.phase = 'power_peek' then
    update public.sh_private_state
    set peeked_cards = '{}'::text[]
    where room_id = p_room_id;
    perform public._sh_advance_president(p_room_id);
    return jsonb_build_object('ok', true, 'phase', 'nomination');
  end if;

  return jsonb_build_object('ok', true, 'noop', true, 'phase', v_pub.phase);
end;
$$;

create or replace function public._sh_nominate_internal(
  p_room_id uuid,
  p_nominee_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_pub public.sh_public_state%rowtype;
  v_alive_len int;
  v_pres_name text;
  v_nom_name text;
begin
  select * into v_pub from public.sh_public_state where room_id = p_room_id for update;
  if not found or v_pub.phase <> 'nomination' then
    raise exception 'لا يمكن الترشيح خارج مرحلة اختيار المستشار';
  end if;

  if not (p_nominee_id = any(v_pub.alive_player_ids)) then
    raise exception 'اللاعب المرشح غير متاح';
  end if;
  if p_nominee_id = v_pub.president_id then
    raise exception 'لا يمكن للرئيس ترشيح نفسه مستشاراً';
  end if;
  if p_nominee_id is not distinct from v_pub.prev_chancellor_id then
    raise exception 'لا يمكن ترشيح المستشار السابق مرة متتالية';
  end if;

  v_alive_len := coalesce(array_length(v_pub.alive_player_ids, 1), 0);
  if v_alive_len > 5 and p_nominee_id is not distinct from v_pub.prev_president_id then
    raise exception 'لا يمكن ترشيح الرئيس السابق عندما يكون عدد الأحياء أكبر من 5';
  end if;

  v_pres_name := public._sh_player_name(v_pub.public_players, v_pub.president_id);
  v_nom_name := public._sh_player_name(v_pub.public_players, p_nominee_id);

  update public.sh_private_state
  set pending_votes = '{}'::jsonb
  where room_id = p_room_id;

  update public.sh_public_state
  set phase = 'voting',
      nominee_id = p_nominee_id,
      chancellor_id = null,
      voted_player_ids = '{}'::uuid[],
      last_votes = null,
      deadline_at = public._sh_phase_deadline(p_room_id),
      state_version = state_version + 1,
      last_log = jsonb_build_object(
        'text', format('%s يرشّح %s لمنصب المستشار', v_pres_name, v_nom_name),
        'type', 'nomination',
        'at', now()
      )
  where room_id = p_room_id;

  return jsonb_build_object('ok', true, 'phase', 'voting', 'nominee_id', p_nominee_id);
end;
$$;

create or replace function public._sh_president_discard_internal(
  p_room_id uuid,
  p_card_index int
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_pub public.sh_public_state%rowtype;
  v_priv public.sh_private_state%rowtype;
  v_hand text[];
  v_idx int;
  v_discarded text;
  v_kept text[] := '{}'::text[];
  v_new_discard text[];
begin
  select * into v_pub from public.sh_public_state where room_id = p_room_id for update;
  select * into v_priv from public.sh_private_state where room_id = p_room_id for update;

  if not found or v_pub.phase <> 'legislative_president' then
    raise exception 'لا يمكن استبعاد بطاقة خارج دور الرئيس التشريعي';
  end if;

  v_hand := coalesce(v_priv.legislative_hand, '{}'::text[]);
  if coalesce(array_length(v_hand, 1), 0) <> 3 or p_card_index not in (0, 1, 2) then
    raise exception 'اختيار البطاقة غير صالح';
  end if;

  v_idx := p_card_index + 1;
  v_discarded := v_hand[v_idx];
  for i in 1..3 loop
    if i <> v_idx then
      v_kept := array_append(v_kept, v_hand[i]);
    end if;
  end loop;

  v_new_discard := array_append(coalesce(v_priv.discard_pile, '{}'::text[]), v_discarded);

  update public.sh_private_state
  set legislative_hand = v_kept,
      discard_pile = v_new_discard
  where room_id = p_room_id;

  update public.sh_public_state
  set phase = 'legislative_chancellor',
      discard_count = coalesce(array_length(v_new_discard, 1), 0),
      deadline_at = public._sh_phase_deadline(p_room_id),
      state_version = state_version + 1
  where room_id = p_room_id;

  return jsonb_build_object('ok', true, 'phase', 'legislative_chancellor');
end;
$$;

create or replace function public._sh_chancellor_enact_internal(
  p_room_id uuid,
  p_card_index int
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_pub public.sh_public_state%rowtype;
  v_priv public.sh_private_state%rowtype;
  v_hand text[];
  v_idx int;
  v_enacted text;
  v_discarded text;
  v_new_discard text[];
  v_new_lib int;
  v_new_fas int;
begin
  select * into v_pub from public.sh_public_state where room_id = p_room_id for update;
  select * into v_priv from public.sh_private_state where room_id = p_room_id for update;

  if not found or v_pub.phase <> 'legislative_chancellor' then
    raise exception 'لا يمكن إقرار قانون خارج دور المستشار التشريعي';
  end if;

  v_hand := coalesce(v_priv.legislative_hand, '{}'::text[]);
  if coalesce(array_length(v_hand, 1), 0) <> 2 or p_card_index not in (0, 1) then
    raise exception 'اختيار البطاقة غير صالح';
  end if;

  v_idx := p_card_index + 1;
  v_enacted := v_hand[v_idx];
  v_discarded := v_hand[case when v_idx = 1 then 2 else 1 end];
  v_new_discard := array_append(coalesce(v_priv.discard_pile, '{}'::text[]), v_discarded);

  update public.sh_private_state
  set legislative_hand = '{}'::text[],
      discard_pile = v_new_discard
  where room_id = p_room_id;

  v_new_lib := v_pub.liberal_policies + case when v_enacted = 'liberal' then 1 else 0 end;
  v_new_fas := v_pub.fascist_policies + case when v_enacted = 'fascist' then 1 else 0 end;

  update public.sh_public_state
  set liberal_policies = v_new_lib,
      fascist_policies = v_new_fas,
      prev_president_id = v_pub.president_id,
      prev_chancellor_id = v_pub.chancellor_id,
      last_policy = v_enacted,
      discard_count = coalesce(array_length(v_new_discard, 1), 0),
      state_version = state_version + 1,
      last_log = jsonb_build_object(
        'text',
        case when v_enacted = 'liberal'
          then format('تم إقرار قانون ليبرالي (%s/5)', v_new_lib)
          else format('تم إقرار قانون فاشي (%s/6)', v_new_fas)
        end,
        'type', 'policy_enacted',
        'at', now()
      )
  where room_id = p_room_id;

  perform public._sh_ensure_draw_pile(p_room_id, 3);

  if v_new_lib >= 5 then
    perform public._sh_finish_if_winner(p_room_id, 'liberal', 'five_liberal_policies');
    return jsonb_build_object('ok', true, 'phase', 'results', 'winner', 'liberal', 'policy', v_enacted);
  elsif v_new_fas >= 6 then
    perform public._sh_finish_if_winner(p_room_id, 'fascist', 'six_fascist_policies');
    return jsonb_build_object('ok', true, 'phase', 'results', 'winner', 'fascist', 'policy', v_enacted);
  end if;

  update public.sh_public_state
  set phase = 'policy_enacted',
      deadline_at = now() + interval '4 seconds',
      state_version = state_version + 1
  where room_id = p_room_id;

  return jsonb_build_object('ok', true, 'phase', 'policy_enacted', 'policy', v_enacted);
end;
$$;

create or replace function public._sh_respond_veto_internal(
  p_room_id uuid,
  p_approve boolean
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_pub public.sh_public_state%rowtype;
  v_priv public.sh_private_state%rowtype;
  v_new_discard text[];
  v_new_tracker int;
begin
  select * into v_pub from public.sh_public_state where room_id = p_room_id for update;
  select * into v_priv from public.sh_private_state where room_id = p_room_id for update;

  if not found or v_pub.phase <> 'veto_pending' then
    raise exception 'لا يوجد طلب نقض معلّق حالياً';
  end if;

  if p_approve then
    v_new_discard := coalesce(v_priv.discard_pile, '{}'::text[]) || coalesce(v_priv.legislative_hand, '{}'::text[]);
    update public.sh_private_state
    set legislative_hand = '{}'::text[],
        discard_pile = v_new_discard
    where room_id = p_room_id;

    perform public._sh_ensure_draw_pile(p_room_id, 3);

    v_new_tracker := least(3, v_pub.election_tracker + 1);
    update public.sh_public_state
    set prev_president_id = v_pub.president_id,
        prev_chancellor_id = v_pub.chancellor_id,
        election_tracker = v_new_tracker,
        veto_rejected = false,
        state_version = state_version + 1,
        last_log = jsonb_build_object(
          'text', format('تم قبول حق النقض واستبعاد القانونين — مؤشر الفشل %s/3', v_new_tracker),
          'type', 'veto_approved',
          'at', now()
        )
    where room_id = p_room_id;

    if v_new_tracker >= 3 then
      perform public._sh_trigger_chaos(p_room_id);
      select phase into v_pub.phase from public.sh_public_state where room_id = p_room_id;
      return jsonb_build_object('ok', true, 'approved', true, 'phase', v_pub.phase);
    else
      perform public._sh_advance_president(p_room_id);
      return jsonb_build_object('ok', true, 'approved', true, 'phase', 'nomination');
    end if;
  else
    update public.sh_public_state
    set phase = 'legislative_chancellor',
        veto_rejected = true,
        deadline_at = public._sh_phase_deadline(p_room_id),
        state_version = state_version + 1,
        last_log = jsonb_build_object(
          'text', 'رفض الرئيس حق النقض — يجب على المستشار إقرار أحد القانونين',
          'type', 'veto_rejected',
          'at', now()
        )
    where room_id = p_room_id;

    return jsonb_build_object('ok', true, 'approved', false, 'phase', 'legislative_chancellor');
  end if;
end;
$$;

create or replace function public._sh_executive_action_internal(
  p_room_id uuid,
  p_target_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_pub public.sh_public_state%rowtype;
  v_priv public.sh_private_state%rowtype;
  v_target_role text;
  v_party text;
  v_target_name text;
  v_normal_next uuid;
  v_new_alive uuid[];
begin
  select * into v_pub from public.sh_public_state where room_id = p_room_id for update;
  select * into v_priv from public.sh_private_state where room_id = p_room_id for update;

  if not found or v_pub.phase not in ('power_investigate', 'power_special_election', 'power_execution') then
    raise exception 'لا توجد صلاحية تنفيذية نشطة حالياً';
  end if;

  if p_target_id is null or not (p_target_id = any(v_pub.alive_player_ids)) then
    raise exception 'اللاعب المستهدف غير متاح';
  end if;
  if p_target_id = v_pub.president_id then
    raise exception 'لا يمكن للرئيس استهداف نفسه';
  end if;

  v_target_name := public._sh_player_name(v_pub.public_players, p_target_id);

  if v_pub.phase = 'power_investigate' then
    if p_target_id = any(coalesce(v_priv.investigated_player_ids, '{}'::uuid[])) then
      raise exception 'تم التحقيق مع هذا اللاعب سابقاً';
    end if;

    v_target_role := v_priv.roles ->> p_target_id::text;
    -- Secret Leader reports as fascist party during investigation
    v_party := case when v_target_role = 'liberal' then 'liberal' else 'fascist' end;

    update public.sh_private_state
    set investigated_player_ids = array_append(coalesce(investigated_player_ids, '{}'::uuid[]), p_target_id),
        last_investigation = jsonb_build_object(
          'presidentId', v_pub.president_id::text,
          'targetId', p_target_id::text,
          'party', v_party
        )
    where room_id = p_room_id;

    update public.sh_public_state
    set phase = 'power_investigate_result',
        deadline_at = null,
        state_version = state_version + 1,
        last_log = jsonb_build_object(
          'text', format('حقّق الرئيس في ولاء %s', v_target_name),
          'type', 'investigate',
          'at', now()
        )
    where room_id = p_room_id;

    return jsonb_build_object('ok', true, 'phase', 'power_investigate_result', 'party', v_party);

  elsif v_pub.phase = 'power_special_election' then
    v_normal_next := public._sh_next_alive_clockwise(
      v_pub.player_order,
      v_pub.alive_player_ids,
      v_pub.president_id
    );

    update public.sh_public_state
    set phase = 'nomination',
        special_next_president_id = coalesce(special_next_president_id, v_normal_next),
        president_id = p_target_id,
        chancellor_id = null,
        nominee_id = null,
        voted_player_ids = '{}'::uuid[],
        veto_rejected = false,
        round_number = round_number + 1,
        deadline_at = public._sh_phase_deadline(p_room_id),
        state_version = state_version + 1,
        last_log = jsonb_build_object(
          'text', format('انتخابات خاصة! %s يتولى الرئاسة هذا الدور', v_target_name),
          'type', 'special_election',
          'at', now()
        )
    where room_id = p_room_id;

    return jsonb_build_object('ok', true, 'phase', 'nomination', 'president_id', p_target_id);

  else
    -- power_execution
    v_target_role := v_priv.roles ->> p_target_id::text;
    v_new_alive := array_remove(v_pub.alive_player_ids, p_target_id);

    update public.sh_public_state
    set alive_player_ids = v_new_alive,
        state_version = state_version + 1,
        last_log = jsonb_build_object(
          'text', format('أقصى الرئيس اللاعب %s', v_target_name),
          'type', 'execution',
          'at', now()
        )
    where room_id = p_room_id;

    if v_target_role = 'leader' then
      perform public._sh_finish_if_winner(p_room_id, 'liberal', 'leader_executed');
      return jsonb_build_object('ok', true, 'phase', 'results', 'winner', 'liberal', 'executed_id', p_target_id);
    end if;

    perform public._sh_advance_president(p_room_id);
    return jsonb_build_object('ok', true, 'phase', 'nomination', 'executed_id', p_target_id);
  end if;
end;
$$;

-- Revoke all internal helpers from public/anon/authenticated
revoke all on function public._sh_player_name(jsonb, uuid) from public, anon, authenticated;
revoke all on function public._sh_phase_deadline(uuid) from public, anon, authenticated;
revoke all on function public._sh_next_alive_clockwise(uuid[], uuid[], uuid) from public, anon, authenticated;
revoke all on function public._sh_executive_power_for(int, int) from public, anon, authenticated;
revoke all on function public._sh_ensure_draw_pile(uuid, int) from public, anon, authenticated;
revoke all on function public._sh_finish_if_winner(uuid, text, text) from public, anon, authenticated;
revoke all on function public._sh_advance_president(uuid) from public, anon, authenticated;
revoke all on function public._sh_trigger_chaos(uuid) from public, anon, authenticated;
revoke all on function public._sh_first_eligible_nominee(public.sh_public_state) from public, anon, authenticated;
revoke all on function public._sh_first_eligible_power_target(public.sh_public_state, public.sh_private_state) from public, anon, authenticated;
revoke all on function public._sh_cast_vote_for(uuid, uuid, boolean) from public, anon, authenticated;
revoke all on function public._sh_continue_phase_internal(uuid) from public, anon, authenticated;
revoke all on function public._sh_nominate_internal(uuid, uuid) from public, anon, authenticated;
revoke all on function public._sh_president_discard_internal(uuid, int) from public, anon, authenticated;
revoke all on function public._sh_chancellor_enact_internal(uuid, int) from public, anon, authenticated;
revoke all on function public._sh_respond_veto_internal(uuid, boolean) from public, anon, authenticated;
revoke all on function public._sh_executive_action_internal(uuid, uuid) from public, anon, authenticated;

-- 5. Public Atomic SECURITY DEFINER RPCs (13)

-- 5.1 start_secret_hitler_round
create or replace function public.start_secret_hitler_round(p_room_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_room record;
  v_order uuid[];
  v_player_count int;
  v_public_players jsonb;
  v_fascist_count int;
  v_role_pool text[] := '{}'::text[];
  v_roles jsonb := '{}'::jsonb;
  v_deck text[];
begin
  if v_uid is null then raise exception 'Not authenticated'; end if;

  select * into v_room from public.rooms where id = p_room_id for update;
  if not found then raise exception 'Room not found'; end if;
  if v_room.host_id <> v_uid then raise exception 'Only the host can start the round'; end if;
  if v_room.game_id <> 'secret-hitler' then raise exception 'Room game_id is not secret-hitler'; end if;
  if v_room.status not in ('lobby', 'results') then
    raise exception 'Secret Hitler round already in progress';
  end if;

  select
    array_agg(rp.user_id order by random()),
    count(*)::int
    into v_order, v_player_count
  from public.room_players rp
  where rp.room_id = p_room_id;

  if v_player_count < 5 or v_player_count > 10 then
    raise exception 'Secret Hitler requires 5 to 10 players';
  end if;

  select jsonb_agg(
    jsonb_build_object(
      'userId', rp.user_id::text,
      'displayName', rp.display_name,
      'avatarUrl', rp.avatar_url
    )
    order by array_position(v_order, rp.user_id)
  )
    into v_public_players
  from public.room_players rp
  where rp.room_id = p_room_id;

  -- Exact role counts: 5-6p => 1Ldr+1F, 7-8p => 1Ldr+2F, 9-10p => 1Ldr+3F
  v_fascist_count := case
    when v_player_count <= 6 then 1
    when v_player_count <= 8 then 2
    else 3
  end;

  v_role_pool := array_append(v_role_pool, 'leader');
  for i in 1..v_fascist_count loop
    v_role_pool := array_append(v_role_pool, 'fascist');
  end loop;
  for i in 1..(v_player_count - 1 - v_fascist_count) loop
    v_role_pool := array_append(v_role_pool, 'liberal');
  end loop;

  select array_agg(r order by random()) into v_role_pool
  from unnest(v_role_pool) as r;

  for i in 1..v_player_count loop
    v_roles := v_roles || jsonb_build_object(v_order[i]::text, v_role_pool[i]);
  end loop;

  -- Exact 17-card deck: 6 Liberal + 11 Fascist
  select array_agg(c order by random()) into v_deck
  from unnest(array[
    'liberal','liberal','liberal','liberal','liberal','liberal',
    'fascist','fascist','fascist','fascist','fascist','fascist',
    'fascist','fascist','fascist','fascist','fascist'
  ]) as c;

  insert into public.sh_private_state (
    room_id, roles, draw_pile, discard_pile, legislative_hand,
    peeked_cards, pending_votes, last_investigation, investigated_player_ids
  )
  values (
    p_room_id, v_roles, v_deck, '{}'::text[], '{}'::text[],
    '{}'::text[], '{}'::jsonb, null, '{}'::uuid[]
  )
  on conflict (room_id) do update set
    roles = excluded.roles,
    draw_pile = excluded.draw_pile,
    discard_pile = excluded.discard_pile,
    legislative_hand = excluded.legislative_hand,
    peeked_cards = excluded.peeked_cards,
    pending_votes = excluded.pending_votes,
    last_investigation = excluded.last_investigation,
    investigated_player_ids = excluded.investigated_player_ids;

  insert into public.sh_public_state (
    room_id, state_version, phase, round_number, player_order,
    public_players, alive_player_ids, president_id, chancellor_id, nominee_id,
    prev_president_id, prev_chancellor_id, special_next_president_id,
    liberal_policies, fascist_policies, election_tracker,
    draw_count, discard_count, ready_player_ids, voted_player_ids,
    last_votes, last_policy, last_log, veto_rejected,
    deadline_at, winner, win_reason, revealed_roles
  )
  values (
    p_room_id, 1, 'reveal', 1, v_order,
    coalesce(v_public_players, '[]'::jsonb), v_order, v_order[1], null, null,
    null, null, null,
    0, 0, 0,
    17, 0, '{}'::uuid[], '{}'::uuid[],
    null, null,
    jsonb_build_object('text', 'بدأت جلسة جديدة — اكشف دورك السري', 'type', 'start', 'at', now()),
    false,
    null, null, null, null
  )
  on conflict (room_id) do update set
    state_version = public.sh_public_state.state_version + 1,
    phase = excluded.phase,
    round_number = excluded.round_number,
    player_order = excluded.player_order,
    public_players = excluded.public_players,
    alive_player_ids = excluded.alive_player_ids,
    president_id = excluded.president_id,
    chancellor_id = excluded.chancellor_id,
    nominee_id = excluded.nominee_id,
    prev_president_id = excluded.prev_president_id,
    prev_chancellor_id = excluded.prev_chancellor_id,
    special_next_president_id = excluded.special_next_president_id,
    liberal_policies = excluded.liberal_policies,
    fascist_policies = excluded.fascist_policies,
    election_tracker = excluded.election_tracker,
    draw_count = excluded.draw_count,
    discard_count = excluded.discard_count,
    ready_player_ids = excluded.ready_player_ids,
    voted_player_ids = excluded.voted_player_ids,
    last_votes = excluded.last_votes,
    last_policy = excluded.last_policy,
    last_log = excluded.last_log,
    veto_rejected = excluded.veto_rejected,
    deadline_at = excluded.deadline_at,
    winner = excluded.winner,
    win_reason = excluded.win_reason,
    revealed_roles = excluded.revealed_roles;

  update public.rooms
  set status = 'playing',
      active_round = null
  where id = p_room_id;

  return jsonb_build_object(
    'ok', true,
    'player_count', v_player_count,
    'draw_count', 17
  );
end;
$$;

-- 5.2 sh_get_my_private_state
create or replace function public.sh_get_my_private_state(p_room_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_pub public.sh_public_state%rowtype;
  v_priv public.sh_private_state%rowtype;
  v_my_role text;
  v_player_count int;
  v_allies jsonb := '[]'::jsonb;
  v_hand jsonb := null;
  v_peek jsonb := null;
  v_inv jsonb := null;
  v_my_vote boolean := null;
begin
  if v_uid is null then raise exception 'Not authenticated'; end if;
  if not public.is_room_member(p_room_id) then raise exception 'Not a room member'; end if;

  select * into v_pub from public.sh_public_state where room_id = p_room_id;
  select * into v_priv from public.sh_private_state where room_id = p_room_id;

  if not found or v_pub.room_id is null then
    return jsonb_build_object(
      'role', null,
      'knownAllies', '[]'::jsonb,
      'legislativeHand', null,
      'peekedCards', null,
      'investigationResult', null,
      'myVote', null
    );
  end if;

  v_my_role := v_priv.roles ->> v_uid::text;
  v_player_count := coalesce(array_length(v_pub.player_order, 1), 0);

  if v_my_role = 'fascist' then
    select coalesce(jsonb_agg(
      jsonb_build_object('userId', kv.key, 'role', kv.value)
    ), '[]'::jsonb)
      into v_allies
    from jsonb_each_text(v_priv.roles) kv
    where kv.key <> v_uid::text
      and kv.value in ('fascist', 'leader');
  elsif v_my_role = 'leader' and v_player_count <= 6 then
    select coalesce(jsonb_agg(
      jsonb_build_object('userId', kv.key, 'role', kv.value)
    ), '[]'::jsonb)
      into v_allies
    from jsonb_each_text(v_priv.roles) kv
    where kv.key <> v_uid::text
      and kv.value = 'fascist';
  end if;

  if (v_pub.phase = 'legislative_president' and v_uid = v_pub.president_id)
     or (v_pub.phase in ('legislative_chancellor', 'veto_pending') and v_uid = v_pub.chancellor_id) then
    v_hand := to_jsonb(coalesce(v_priv.legislative_hand, '{}'::text[]));
  end if;

  if v_pub.phase = 'power_peek' and v_uid = v_pub.president_id then
    v_peek := to_jsonb(coalesce(v_priv.peeked_cards, '{}'::text[]));
  end if;

  if v_pub.phase = 'power_investigate_result'
     and v_uid = v_pub.president_id
     and v_priv.last_investigation is not null
     and (v_priv.last_investigation ->> 'presidentId') = v_uid::text then
    v_inv := jsonb_build_object(
      'targetId', v_priv.last_investigation ->> 'targetId',
      'party', v_priv.last_investigation ->> 'party'
    );
  end if;

  if v_pub.phase = 'voting' and coalesce(v_priv.pending_votes, '{}'::jsonb) ? v_uid::text then
    v_my_vote := (v_priv.pending_votes ->> v_uid::text)::boolean;
  end if;

  return jsonb_build_object(
    'role', v_my_role,
    'knownAllies', v_allies,
    'legislativeHand', v_hand,
    'peekedCards', v_peek,
    'investigationResult', v_inv,
    'myVote', v_my_vote
  );
end;
$$;

-- 5.3 sh_mark_ready
create or replace function public.sh_mark_ready(p_room_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_pub public.sh_public_state%rowtype;
  v_ready uuid[];
  v_all_ready boolean;
begin
  if v_uid is null then raise exception 'Not authenticated'; end if;
  if not public.is_room_member(p_room_id) then raise exception 'Not a room member'; end if;

  select * into v_pub from public.sh_public_state where room_id = p_room_id for update;
  if not found then raise exception 'حالة اللعبة غير موجودة'; end if;
  if v_pub.phase <> 'reveal' then
    return jsonb_build_object('ok', true, 'phase', v_pub.phase, 'allReady', true);
  end if;

  if v_uid = any(v_pub.ready_player_ids) then
    v_ready := v_pub.ready_player_ids;
  else
    v_ready := array_append(v_pub.ready_player_ids, v_uid);
  end if;

  select bool_and(u = any(v_ready))
    into v_all_ready
  from unnest(v_pub.player_order) as u;

  if coalesce(v_all_ready, false) then
    update public.sh_public_state
    set ready_player_ids = v_ready,
        phase = 'nomination',
        deadline_at = public._sh_phase_deadline(p_room_id),
        state_version = state_version + 1,
        last_log = jsonb_build_object(
          'text', format('بدأت الانتخابات — دور %s في ترشيح مستشار', public._sh_player_name(v_pub.public_players, v_pub.president_id)),
          'type', 'nomination_start',
          'at', now()
        )
    where room_id = p_room_id;

    return jsonb_build_object('ok', true, 'phase', 'nomination', 'allReady', true);
  end if;

  update public.sh_public_state
  set ready_player_ids = v_ready,
      state_version = state_version + 1
  where room_id = p_room_id;

  return jsonb_build_object('ok', true, 'phase', 'reveal', 'allReady', false);
end;
$$;

-- 5.4 sh_nominate_chancellor
create or replace function public.sh_nominate_chancellor(
  p_room_id uuid,
  p_nominee_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_pub public.sh_public_state%rowtype;
begin
  if v_uid is null then raise exception 'Not authenticated'; end if;
  if not public.is_room_member(p_room_id) then raise exception 'Not a room member'; end if;

  select * into v_pub from public.sh_public_state where room_id = p_room_id for update;
  if not found then raise exception 'حالة اللعبة غير موجودة'; end if;
  if v_pub.president_id <> v_uid then raise exception 'الرئيس فقط يمكنه ترشيح المستشار'; end if;

  return public._sh_nominate_internal(p_room_id, p_nominee_id);
end;
$$;

-- 5.5 sh_cast_vote
create or replace function public.sh_cast_vote(
  p_room_id uuid,
  p_approve boolean
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'Not authenticated'; end if;
  if not public.is_room_member(p_room_id) then raise exception 'Not a room member'; end if;

  return public._sh_cast_vote_for(p_room_id, v_uid, coalesce(p_approve, false));
end;
$$;

-- 5.6 sh_continue_phase
create or replace function public.sh_continue_phase(p_room_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_room record;
  v_pub public.sh_public_state%rowtype;
  v_expired boolean;
begin
  if v_uid is null then raise exception 'Not authenticated'; end if;
  if not public.is_room_member(p_room_id) then raise exception 'Not a room member'; end if;

  select * into v_room from public.rooms where id = p_room_id;
  select * into v_pub from public.sh_public_state where room_id = p_room_id for update;
  if not found then raise exception 'حالة اللعبة غير موجودة'; end if;

  v_expired := v_pub.deadline_at is not null and now() >= v_pub.deadline_at;

  if v_uid <> v_pub.president_id and v_uid <> v_room.host_id and not v_expired then
    raise exception 'لا يمكن تخطي هذه المرحلة الآن';
  end if;

  return public._sh_continue_phase_internal(p_room_id);
end;
$$;

-- 5.7 sh_president_discard
create or replace function public.sh_president_discard(
  p_room_id uuid,
  p_card_index integer
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_pub public.sh_public_state%rowtype;
begin
  if v_uid is null then raise exception 'Not authenticated'; end if;
  if not public.is_room_member(p_room_id) then raise exception 'Not a room member'; end if;

  select * into v_pub from public.sh_public_state where room_id = p_room_id for update;
  if not found then raise exception 'حالة اللعبة غير موجودة'; end if;
  if v_pub.president_id <> v_uid then raise exception 'الرئيس فقط يمكنه استبعاد بطاقة'; end if;

  return public._sh_president_discard_internal(p_room_id, p_card_index);
end;
$$;

-- 5.8 sh_chancellor_enact
create or replace function public.sh_chancellor_enact(
  p_room_id uuid,
  p_card_index integer
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_pub public.sh_public_state%rowtype;
begin
  if v_uid is null then raise exception 'Not authenticated'; end if;
  if not public.is_room_member(p_room_id) then raise exception 'Not a room member'; end if;

  select * into v_pub from public.sh_public_state where room_id = p_room_id for update;
  if not found then raise exception 'حالة اللعبة غير موجودة'; end if;
  if v_pub.chancellor_id <> v_uid then raise exception 'المستشار فقط يمكنه إقرار القانون'; end if;

  return public._sh_chancellor_enact_internal(p_room_id, p_card_index);
end;
$$;

-- 5.9 sh_chancellor_propose_veto
create or replace function public.sh_chancellor_propose_veto(p_room_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_pub public.sh_public_state%rowtype;
begin
  if v_uid is null then raise exception 'Not authenticated'; end if;
  if not public.is_room_member(p_room_id) then raise exception 'Not a room member'; end if;

  select * into v_pub from public.sh_public_state where room_id = p_room_id for update;
  if not found or v_pub.phase <> 'legislative_chancellor' then
    raise exception 'لا يمكن اقتراح حق النقض حالياً';
  end if;
  if v_pub.chancellor_id <> v_uid then raise exception 'المستشار فقط يمكنه اقتراح حق النقض'; end if;
  if v_pub.fascist_policies < 5 then
    raise exception 'حق النقض متاح فقط بعد إقرار 5 قوانين فاشية';
  end if;
  if v_pub.veto_rejected then
    raise exception 'تم رفض حق النقض في هذه الجلسة بالفعل';
  end if;

  update public.sh_public_state
  set phase = 'veto_pending',
      deadline_at = public._sh_phase_deadline(p_room_id),
      state_version = state_version + 1,
      last_log = jsonb_build_object(
        'text', 'اقترح المستشار حق النقض — بانتظار قرار الرئيس',
        'type', 'veto_proposed',
        'at', now()
      )
  where room_id = p_room_id;

  return jsonb_build_object('ok', true, 'phase', 'veto_pending');
end;
$$;

-- 5.10 sh_president_respond_veto
create or replace function public.sh_president_respond_veto(
  p_room_id uuid,
  p_approve boolean
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_pub public.sh_public_state%rowtype;
begin
  if v_uid is null then raise exception 'Not authenticated'; end if;
  if not public.is_room_member(p_room_id) then raise exception 'Not a room member'; end if;

  select * into v_pub from public.sh_public_state where room_id = p_room_id for update;
  if not found then raise exception 'حالة اللعبة غير موجودة'; end if;
  if v_pub.president_id <> v_uid then raise exception 'الرئيس فقط يمكنه الرد على حق النقض'; end if;

  return public._sh_respond_veto_internal(p_room_id, coalesce(p_approve, false));
end;
$$;

-- 5.11 sh_executive_action
create or replace function public.sh_executive_action(
  p_room_id uuid,
  p_target_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_pub public.sh_public_state%rowtype;
begin
  if v_uid is null then raise exception 'Not authenticated'; end if;
  if not public.is_room_member(p_room_id) then raise exception 'Not a room member'; end if;

  select * into v_pub from public.sh_public_state where room_id = p_room_id for update;
  if not found then raise exception 'حالة اللعبة غير موجودة'; end if;
  if v_pub.president_id <> v_uid then raise exception 'الرئيس فقط يمكنه استخدام هذه الصلاحية'; end if;

  return public._sh_executive_action_internal(p_room_id, p_target_id);
end;
$$;

-- 5.12 sh_resolve_timeout
create or replace function public.sh_resolve_timeout(p_room_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_pub public.sh_public_state%rowtype;
  v_priv public.sh_private_state%rowtype;
  v_pid uuid;
  v_target uuid;
  v_res jsonb;
begin
  if v_uid is null then raise exception 'Not authenticated'; end if;
  if not public.is_room_member(p_room_id) then raise exception 'Not a room member'; end if;

  select * into v_pub from public.sh_public_state where room_id = p_room_id for update;
  if not found then
    return jsonb_build_object('resolved', false, 'reason', 'not_found');
  end if;
  if v_pub.deadline_at is null or now() < v_pub.deadline_at then
    return jsonb_build_object('resolved', false, 'reason', 'not_expired');
  end if;

  if v_pub.phase in ('vote_result', 'policy_enacted', 'chaos', 'power_investigate_result', 'power_peek') then
    v_res := public._sh_continue_phase_internal(p_room_id);
    return jsonb_build_object('resolved', true) || v_res;

  elsif v_pub.phase = 'voting' then
    for v_pid in
      select u from unnest(v_pub.alive_player_ids) as u
      where not (u = any(v_pub.voted_player_ids))
    loop
      perform public._sh_cast_vote_for(p_room_id, v_pid, false);
    end loop;
    return jsonb_build_object('resolved', true, 'phase', 'vote_result');

  elsif v_pub.phase = 'nomination' then
    v_target := public._sh_first_eligible_nominee(v_pub);
    v_res := public._sh_nominate_internal(p_room_id, v_target);
    return jsonb_build_object('resolved', true) || v_res;

  elsif v_pub.phase = 'legislative_president' then
    v_res := public._sh_president_discard_internal(p_room_id, 0);
    return jsonb_build_object('resolved', true) || v_res;

  elsif v_pub.phase = 'legislative_chancellor' then
    v_res := public._sh_chancellor_enact_internal(p_room_id, 0);
    return jsonb_build_object('resolved', true) || v_res;

  elsif v_pub.phase = 'veto_pending' then
    v_res := public._sh_respond_veto_internal(p_room_id, false);
    return jsonb_build_object('resolved', true) || v_res;

  elsif v_pub.phase in ('power_investigate', 'power_special_election', 'power_execution') then
    select * into v_priv from public.sh_private_state where room_id = p_room_id for update;
    v_target := public._sh_first_eligible_power_target(v_pub, v_priv);
    if v_target is null then
      perform public._sh_advance_president(p_room_id);
      return jsonb_build_object('resolved', true, 'phase', 'nomination');
    end if;
    v_res := public._sh_executive_action_internal(p_room_id, v_target);
    return jsonb_build_object('resolved', true) || v_res;
  end if;

  return jsonb_build_object('resolved', false, 'phase', v_pub.phase);
end;
$$;

-- 5.13 force_sh_skip_disconnected
create or replace function public.force_sh_skip_disconnected(
  p_room_id uuid,
  p_target_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_room record;
  v_pub public.sh_public_state%rowtype;
  v_priv public.sh_private_state%rowtype;
  v_ready uuid[];
  v_all_ready boolean;
  v_target uuid;
  v_res jsonb;
begin
  if v_uid is null then raise exception 'Not authenticated'; end if;

  select * into v_room from public.rooms where id = p_room_id for update;
  if not found then raise exception 'Room not found'; end if;
  if v_room.host_id <> v_uid then raise exception 'Only the host can skip disconnected players'; end if;

  select * into v_pub from public.sh_public_state where room_id = p_room_id for update;
  if not found then raise exception 'حالة اللعبة غير موجودة'; end if;

  if v_pub.phase = 'reveal' and not (p_target_id = any(v_pub.ready_player_ids)) then
    v_ready := array_append(v_pub.ready_player_ids, p_target_id);
    select bool_and(u = any(v_ready)) into v_all_ready from unnest(v_pub.player_order) as u;
    if coalesce(v_all_ready, false) then
      update public.sh_public_state
      set ready_player_ids = v_ready,
          phase = 'nomination',
          deadline_at = public._sh_phase_deadline(p_room_id),
          state_version = state_version + 1
      where room_id = p_room_id;
    else
      update public.sh_public_state
      set ready_player_ids = v_ready,
          state_version = state_version + 1
      where room_id = p_room_id;
    end if;
    return jsonb_build_object('ok', true, 'action', 'marked_ready');

  elsif v_pub.phase = 'voting'
        and p_target_id = any(v_pub.alive_player_ids)
        and not (p_target_id = any(v_pub.voted_player_ids)) then
    v_res := public._sh_cast_vote_for(p_room_id, p_target_id, false);
    return v_res || jsonb_build_object('action', 'force_rejected_vote');

  elsif v_pub.phase = 'nomination' and p_target_id = v_pub.president_id then
    v_target := public._sh_first_eligible_nominee(v_pub);
    v_res := public._sh_nominate_internal(p_room_id, v_target);
    return v_res || jsonb_build_object('action', 'force_nominated');

  elsif v_pub.phase = 'legislative_president' and p_target_id = v_pub.president_id then
    v_res := public._sh_president_discard_internal(p_room_id, 0);
    return v_res || jsonb_build_object('action', 'force_discarded');

  elsif v_pub.phase = 'legislative_chancellor' and p_target_id = v_pub.chancellor_id then
    v_res := public._sh_chancellor_enact_internal(p_room_id, 0);
    return v_res || jsonb_build_object('action', 'force_enacted');

  elsif v_pub.phase = 'veto_pending' and p_target_id = v_pub.president_id then
    v_res := public._sh_respond_veto_internal(p_room_id, false);
    return v_res || jsonb_build_object('action', 'force_rejected_veto');

  elsif v_pub.phase in ('power_investigate', 'power_special_election', 'power_execution')
        and p_target_id = v_pub.president_id then
    select * into v_priv from public.sh_private_state where room_id = p_room_id for update;
    v_target := public._sh_first_eligible_power_target(v_pub, v_priv);
    if v_target is null then
      perform public._sh_advance_president(p_room_id);
      return jsonb_build_object('ok', true, 'action', 'force_skipped_power');
    end if;
    v_res := public._sh_executive_action_internal(p_room_id, v_target);
    return v_res || jsonb_build_object('action', 'force_executive_action');

  elsif v_pub.phase in ('power_investigate_result', 'power_peek') and p_target_id = v_pub.president_id then
    v_res := public._sh_continue_phase_internal(p_room_id);
    return v_res || jsonb_build_object('action', 'force_continued');
  end if;

  return jsonb_build_object('ok', true, 'action', 'noop');
end;
$$;

-- Grants (authenticated only)
revoke all on function public.start_secret_hitler_round(uuid) from public, anon;
grant execute on function public.start_secret_hitler_round(uuid) to authenticated;

revoke all on function public.sh_get_my_private_state(uuid) from public, anon;
grant execute on function public.sh_get_my_private_state(uuid) to authenticated;

revoke all on function public.sh_mark_ready(uuid) from public, anon;
grant execute on function public.sh_mark_ready(uuid) to authenticated;

revoke all on function public.sh_nominate_chancellor(uuid, uuid) from public, anon;
grant execute on function public.sh_nominate_chancellor(uuid, uuid) to authenticated;

revoke all on function public.sh_cast_vote(uuid, boolean) from public, anon;
grant execute on function public.sh_cast_vote(uuid, boolean) to authenticated;

revoke all on function public.sh_continue_phase(uuid) from public, anon;
grant execute on function public.sh_continue_phase(uuid) to authenticated;

revoke all on function public.sh_president_discard(uuid, integer) from public, anon;
grant execute on function public.sh_president_discard(uuid, integer) to authenticated;

revoke all on function public.sh_chancellor_enact(uuid, integer) from public, anon;
grant execute on function public.sh_chancellor_enact(uuid, integer) to authenticated;

revoke all on function public.sh_chancellor_propose_veto(uuid) from public, anon;
grant execute on function public.sh_chancellor_propose_veto(uuid) to authenticated;

revoke all on function public.sh_president_respond_veto(uuid, boolean) from public, anon;
grant execute on function public.sh_president_respond_veto(uuid, boolean) to authenticated;

revoke all on function public.sh_executive_action(uuid, uuid) from public, anon;
grant execute on function public.sh_executive_action(uuid, uuid) to authenticated;

revoke all on function public.sh_resolve_timeout(uuid) from public, anon;
grant execute on function public.sh_resolve_timeout(uuid) to authenticated;

revoke all on function public.force_sh_skip_disconnected(uuid, uuid) from public, anon;
grant execute on function public.force_sh_skip_disconnected(uuid, uuid) to authenticated;
