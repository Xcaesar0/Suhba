-- ============================================================================
-- Coup (الانقلاب) Slice 3 — Server-Authoritative Backend
-- Pure additive migration: zero changes to Spy RPCs or Spy gameplay tables.
-- ============================================================================

-- 1. Widen rooms_status_check additively to allow 'playing'
alter table public.rooms drop constraint if exists rooms_status_check;
alter table public.rooms
  add constraint rooms_status_check check (
    status = any (array[
      'lobby'::text,
      'reveal'::text,
      'questioning'::text,
      'voting'::text,
      'tie_vote'::text,
      'guess'::text,
      'vote_result'::text,
      'results'::text,
      'playing'::text
    ])
  );

-- 2. public.coup_public_state (Realtime enabled, room-member SELECT only)
create table if not exists public.coup_public_state (
  room_id uuid primary key references public.rooms (id) on delete cascade,
  phase text not null check (
    phase in (
      'reveal',
      'action_select',
      'response_window',
      'card_swap_draw',
      'ambassador_exchange',
      'lose_influence',
      'turn_outcome',
      'results'
    )
  ),
  turn_order uuid[] not null,
  active_player_index int not null default 0,
  state_version int not null default 1,
  deck_count int not null default 0 check (deck_count >= 0),
  pending_action jsonb,
  pending_block jsonb,
  passed_user_ids uuid[] not null default '{}'::uuid[],
  lose_influence_queue jsonb not null default '[]'::jsonb,
  card_swap_target jsonb,
  deadline_at timestamptz,
  public_players jsonb not null default '[]'::jsonb,
  last_log jsonb,
  winner_id uuid,
  standings jsonb,
  updated_at timestamptz not null default now()
);

drop trigger if exists set_coup_public_state_updated_at on public.coup_public_state;
create trigger set_coup_public_state_updated_at
  before update on public.coup_public_state
  for each row execute function public.handle_updated_at();

alter table public.coup_public_state enable row level security;

drop policy if exists "coup_public_state_select_member" on public.coup_public_state;
create policy "coup_public_state_select_member"
  on public.coup_public_state for select
  to authenticated
  using (public.is_room_member(room_id));

revoke insert, update, delete on public.coup_public_state from anon, authenticated;
grant select on public.coup_public_state to authenticated;

alter table public.coup_public_state replica identity full;

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'coup_public_state'
  ) then
    alter publication supabase_realtime add table public.coup_public_state;
  end if;
end $$;

-- 3. public.coup_private_state (STRICTLY LOCKED — NOT in Realtime, NO policies)
create table if not exists public.coup_private_state (
  room_id uuid primary key references public.rooms (id) on delete cascade,
  deck text[] not null,
  hands jsonb not null default '{}'::jsonb,
  exchange_pool jsonb
);

alter table public.coup_private_state enable row level security;

revoke all on public.coup_private_state from public, anon, authenticated;

-- 4. Internal Helpers (revoked from public/anon/authenticated)
create or replace function public._coup_role_label(p_role text)
returns text
language sql
immutable
as $$
  select case p_role
    when 'duke' then 'الدوق'
    when 'assassin' then 'القاتل'
    when 'captain' then 'كابتن'
    when 'ambassador' then 'السفير'
    when 'contessa' then 'الكونتيسة'
    else p_role
  end;
$$;

create or replace function public._coup_deck_copies(p_player_count int)
returns int
language sql
immutable
as $$
  select case
    when p_player_count <= 6 then 3
    when p_player_count <= 8 then 4
    else 5
  end;
$$;

create or replace function public._coup_shuffle(p_arr text[])
returns text[]
language plpgsql
volatile
as $$
declare
  v_arr text[] := p_arr;
  v_len int := coalesce(array_length(p_arr, 1), 0);
  v_i int;
  v_j int;
  v_tmp text;
begin
  if v_len <= 1 then
    return v_arr;
  end if;
  for v_i in reverse v_len..2 loop
    v_j := floor(random() * v_i)::int + 1;
    v_tmp := v_arr[v_i];
    v_arr[v_i] := v_arr[v_j];
    v_arr[v_j] := v_tmp;
  end loop;
  return v_arr;
end;
$$;

create or replace function public._coup_build_deck(p_player_count int)
returns text[]
language plpgsql
volatile
as $$
declare
  v_copies int := public._coup_deck_copies(p_player_count);
  v_roles text[] := array['duke', 'assassin', 'captain', 'ambassador', 'contessa'];
  v_deck text[] := '{}'::text[];
  v_r text;
  v_k int;
begin
  foreach v_r in array v_roles loop
    for v_k in 1..v_copies loop
      v_deck := array_append(v_deck, v_r);
    end loop;
  end loop;
  return public._coup_shuffle(v_deck);
end;
$$;

create or replace function public._coup_get_player_obj(p_players jsonb, p_user_id uuid)
returns jsonb
language sql
immutable
as $$
  select elem
  from jsonb_array_elements(coalesce(p_players, '[]'::jsonb)) as elem
  where elem ->> 'userId' = p_user_id::text
  limit 1;
$$;

create or replace function public._coup_get_player_name(p_players jsonb, p_user_id uuid)
returns text
language sql
immutable
as $$
  select coalesce(
    (select elem ->> 'displayName'
     from jsonb_array_elements(coalesce(p_players, '[]'::jsonb)) as elem
     where elem ->> 'userId' = p_user_id::text
     limit 1),
    'لاعب'
  );
$$;

create or replace function public._coup_patch_player(
  p_players jsonb,
  p_user_id uuid,
  p_patch jsonb
)
returns jsonb
language sql
immutable
as $$
  select coalesce(
    jsonb_agg(
      case
        when elem ->> 'userId' = p_user_id::text then elem || p_patch
        else elem
      end
    ),
    '[]'::jsonb
  )
  from jsonb_array_elements(coalesce(p_players, '[]'::jsonb)) as elem;
$$;

create or replace function public._coup_hand_array(p_hands jsonb, p_user_id uuid)
returns text[]
language sql
immutable
as $$
  select coalesce(
    array(
      select jsonb_array_elements_text(coalesce(p_hands -> (p_user_id::text), '[]'::jsonb))
    ),
    '{}'::text[]
  );
$$;

create or replace function public._coup_finish_if_winner(p_room_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_pub public.coup_public_state%rowtype;
  v_alive_ids uuid[];
  v_winner_id uuid;
  v_winner_name text;
  v_standings jsonb;
begin
  select * into v_pub
  from public.coup_public_state
  where room_id = p_room_id
  for update;

  if not found then
    return false;
  end if;

  -- Guardrail 2: strictly idempotent if already in 'results'
  if v_pub.phase = 'results' then
    return true;
  end if;

  select array_agg((elem ->> 'userId')::uuid)
    into v_alive_ids
  from jsonb_array_elements(v_pub.public_players) elem
  where not coalesce((elem ->> 'isEliminated')::boolean, false);

  if coalesce(array_length(v_alive_ids, 1), 0) <> 1 then
    return false;
  end if;

  v_winner_id := v_alive_ids[1];
  v_winner_name := public._coup_get_player_name(v_pub.public_players, v_winner_id);

  select jsonb_agg(
    jsonb_build_object(
      'userId', elem ->> 'userId',
      'displayName', elem ->> 'displayName',
      'avatarUrl', elem -> 'avatarUrl',
      'coins', coalesce((elem ->> 'coins')::int, 0),
      'aliveCount', coalesce((elem ->> 'aliveCount')::int, 0),
      'isWinner', (elem ->> 'userId') = v_winner_id::text
    )
    order by
      case when (elem ->> 'userId') = v_winner_id::text then 0 else 1 end,
      coalesce((elem ->> 'aliveCount')::int, 0) desc,
      coalesce((elem ->> 'coins')::int, 0) desc
  )
    into v_standings
  from jsonb_array_elements(v_pub.public_players) elem;

  update public.coup_public_state
  set phase = 'results',
      winner_id = v_winner_id,
      standings = v_standings,
      pending_action = null,
      pending_block = null,
      passed_user_ids = '{}'::uuid[],
      lose_influence_queue = '[]'::jsonb,
      card_swap_target = null,
      deadline_at = null,
      state_version = state_version + 1,
      last_log = jsonb_build_object(
        'text', format('فاز %s بالجولة!', v_winner_name),
        'type', 'win',
        'at', now()
      )
  where room_id = p_room_id;

  -- Clear active_round so Spy trigger ignores Coup results
  update public.rooms
  set status = 'results',
      active_round = null
  where id = p_room_id;

  -- Guardrail 2: increment games_played and wins strictly for non-guest players
  update public.profiles p
  set games_played = p.games_played + 1,
      wins = p.wins + case when p.id = v_winner_id then 1 else 0 end
  where p.is_guest = false
    and p.id = any(v_pub.turn_order);

  return true;
end;
$$;

create or replace function public._coup_advance_turn(p_room_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_pub public.coup_public_state%rowtype;
  v_len int;
  v_next_idx int;
  v_tries int := 0;
  v_candidate uuid;
  v_player jsonb;
begin
  if public._coup_finish_if_winner(p_room_id) then
    return;
  end if;

  select * into v_pub
  from public.coup_public_state
  where room_id = p_room_id
  for update;

  v_len := coalesce(array_length(v_pub.turn_order, 1), 0);
  if v_len = 0 then
    return;
  end if;

  v_next_idx := v_pub.active_player_index;
  loop
    v_next_idx := (v_next_idx + 1) % v_len;
    v_tries := v_tries + 1;
    v_candidate := v_pub.turn_order[v_next_idx + 1];
    v_player := public._coup_get_player_obj(v_pub.public_players, v_candidate);
    exit when not coalesce((v_player ->> 'isEliminated')::boolean, false) or v_tries >= v_len;
  end loop;

  update public.coup_public_state
  set phase = 'action_select',
      active_player_index = v_next_idx,
      pending_action = null,
      pending_block = null,
      passed_user_ids = '{}'::uuid[],
      lose_influence_queue = '[]'::jsonb,
      card_swap_target = null,
      deadline_at = null,
      state_version = state_version + 1
  where room_id = p_room_id;
end;
$$;

create or replace function public._coup_execute_action(p_room_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_pub public.coup_public_state%rowtype;
  v_priv public.coup_private_state%rowtype;
  v_act jsonb;
  v_type text;
  v_actor_id uuid;
  v_target_id uuid;
  v_actor_obj jsonb;
  v_target_obj jsonb;
  v_actor_name text;
  v_target_name text;
  v_actor_coins int;
  v_target_coins int;
  v_stolen int;
  v_deck text[];
  v_drawn text[];
  v_draw_count int;
  v_players jsonb;
  v_i int;
begin
  select * into v_pub from public.coup_public_state where room_id = p_room_id for update;
  select * into v_priv from public.coup_private_state where room_id = p_room_id for update;

  v_act := v_pub.pending_action;
  if v_act is null then
    perform public._coup_advance_turn(p_room_id);
    return;
  end if;

  v_type := v_act ->> 'type';
  v_actor_id := (v_act ->> 'actorId')::uuid;
  v_target_id := case when v_act ? 'targetId' and jsonb_typeof(v_act -> 'targetId') = 'string'
    then (v_act ->> 'targetId')::uuid else null end;
  v_players := v_pub.public_players;
  v_actor_obj := public._coup_get_player_obj(v_players, v_actor_id);
  v_actor_name := coalesce(v_actor_obj ->> 'displayName', 'لاعب');
  v_actor_coins := coalesce((v_actor_obj ->> 'coins')::int, 0);

  if v_type = 'foreign_aid' then
    v_players := public._coup_patch_player(v_players, v_actor_id, jsonb_build_object('coins', v_actor_coins + 2));
    update public.coup_public_state
    set public_players = v_players,
        pending_action = jsonb_set(v_act, '{resolved}', 'true'::jsonb, true),
        last_log = jsonb_build_object('text', format('أخذ %s +2 (مساعدة خارجية)', v_actor_name), 'type', 'foreign_aid', 'at', now())
    where room_id = p_room_id;
    perform public._coup_advance_turn(p_room_id);
    return;
  end if;

  if v_type = 'tax' then
    v_players := public._coup_patch_player(v_players, v_actor_id, jsonb_build_object('coins', v_actor_coins + 3));
    update public.coup_public_state
    set public_players = v_players,
        pending_action = jsonb_set(v_act, '{resolved}', 'true'::jsonb, true),
        last_log = jsonb_build_object('text', format('أخذ %s +3 (الدوق)', v_actor_name), 'type', 'tax', 'at', now())
    where room_id = p_room_id;
    perform public._coup_advance_turn(p_room_id);
    return;
  end if;

  if v_type = 'steal' then
    v_target_obj := public._coup_get_player_obj(v_players, v_target_id);
    v_target_name := coalesce(v_target_obj ->> 'displayName', 'لاعب');
    if v_target_obj is null or coalesce((v_target_obj ->> 'isEliminated')::boolean, false) then
      perform public._coup_advance_turn(p_room_id);
      return;
    end if;
    v_target_coins := coalesce((v_target_obj ->> 'coins')::int, 0);
    v_stolen := least(2, greatest(0, v_target_coins));
    v_players := public._coup_patch_player(v_players, v_target_id, jsonb_build_object('coins', v_target_coins - v_stolen));
    v_players := public._coup_patch_player(v_players, v_actor_id, jsonb_build_object('coins', v_actor_coins + v_stolen));
    update public.coup_public_state
    set public_players = v_players,
        pending_action = jsonb_set(v_act, '{resolved}', 'true'::jsonb, true),
        last_log = jsonb_build_object('text', format('سرق %s +%s من %s (كابتن)', v_actor_name, v_stolen, v_target_name), 'type', 'steal', 'at', now())
    where room_id = p_room_id;
    perform public._coup_advance_turn(p_room_id);
    return;
  end if;

  if v_type = 'assassinate' then
    v_target_obj := public._coup_get_player_obj(v_players, v_target_id);
    v_target_name := coalesce(v_target_obj ->> 'displayName', 'لاعب');
    if v_target_obj is null or coalesce((v_target_obj ->> 'isEliminated')::boolean, false) then
      perform public._coup_advance_turn(p_room_id);
      return;
    end if;
    update public.coup_public_state
    set phase = 'lose_influence',
        pending_action = jsonb_set(v_act, '{resolved}', 'true'::jsonb, true),
        pending_block = null,
        passed_user_ids = '{}'::uuid[],
        deadline_at = null,
        lose_influence_queue = jsonb_build_array(
          jsonb_build_object('userId', v_target_id::text, 'reason', 'assassinate', 'count', 1)
        ),
        state_version = state_version + 1,
        last_log = jsonb_build_object('text', format('تم اغتيال %s على يد %s', v_target_name, v_actor_name), 'type', 'assassinate', 'at', now())
    where room_id = p_room_id;
    return;
  end if;

  if v_type = 'exchange' then
    v_deck := v_priv.deck;
    v_draw_count := least(2, coalesce(array_length(v_deck, 1), 0));
    v_drawn := '{}'::text[];
    for v_i in 1..v_draw_count loop
      v_drawn := array_append(v_drawn, v_deck[1]);
      if coalesce(array_length(v_deck, 1), 0) > 1 then
        v_deck := v_deck[2:array_length(v_deck, 1)];
      else
        v_deck := '{}'::text[];
      end if;
    end loop;

    update public.coup_private_state
    set deck = v_deck,
        exchange_pool = jsonb_build_object('userId', v_actor_id::text, 'drawnCards', to_jsonb(v_drawn))
    where room_id = p_room_id;

    update public.coup_public_state
    set phase = 'ambassador_exchange',
        deck_count = coalesce(array_length(v_deck, 1), 0),
        pending_action = jsonb_set(v_act, '{resolved}', 'true'::jsonb, true),
        pending_block = null,
        passed_user_ids = '{}'::uuid[],
        deadline_at = null,
        state_version = state_version + 1,
        last_log = jsonb_build_object('text', format('يقوم %s بتبادل الأوراق (السفير)', v_actor_name), 'type', 'exchange', 'at', now())
    where room_id = p_room_id;
    return;
  end if;

  perform public._coup_advance_turn(p_room_id);
end;
$$;

revoke all on function public._coup_role_label(text) from public, anon, authenticated;
revoke all on function public._coup_deck_copies(int) from public, anon, authenticated;
revoke all on function public._coup_shuffle(text[]) from public, anon, authenticated;
revoke all on function public._coup_build_deck(int) from public, anon, authenticated;
revoke all on function public._coup_get_player_obj(jsonb, uuid) from public, anon, authenticated;
revoke all on function public._coup_get_player_name(jsonb, uuid) from public, anon, authenticated;
revoke all on function public._coup_patch_player(jsonb, uuid, jsonb) from public, anon, authenticated;
revoke all on function public._coup_hand_array(jsonb, uuid) from public, anon, authenticated;
revoke all on function public._coup_finish_if_winner(uuid) from public, anon, authenticated;
revoke all on function public._coup_advance_turn(uuid) from public, anon, authenticated;
revoke all on function public._coup_execute_action(uuid) from public, anon, authenticated;

-- 5. Public SECURITY DEFINER RPCs

-- 5.1 start_coup_round
create or replace function public.start_coup_round(p_room_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_room record;
  v_players record;
  v_player_count int;
  v_deck text[];
  v_turn_order uuid[] := '{}'::uuid[];
  v_hands jsonb := '{}'::jsonb;
  v_pub_players jsonb := '[]'::jsonb;
  v_c1 text;
  v_c2 text;
begin
  if v_uid is null then raise exception 'Not authenticated'; end if;

  select * into v_room from public.rooms where id = p_room_id for update;
  if not found then raise exception 'Room not found'; end if;
  if v_room.host_id <> v_uid then raise exception 'Only the host can start the game'; end if;
  if v_room.game_id <> 'coup' then raise exception 'Room game_id is not coup'; end if;

  select count(*)::int into v_player_count from public.room_players where room_id = p_room_id;
  if v_player_count < 2 or v_player_count > 10 then
    raise exception 'Coup requires 2 to 10 players (got %)', v_player_count;
  end if;

  v_deck := public._coup_build_deck(v_player_count);

  for v_players in
    select user_id, display_name, avatar_url
    from public.room_players
    where room_id = p_room_id
    order by joined_at asc, user_id asc
  loop
    v_c1 := v_deck[1];
    v_c2 := v_deck[2];
    v_deck := v_deck[3:array_length(v_deck, 1)];
    if v_deck is null then v_deck := '{}'::text[]; end if;

    v_turn_order := array_append(v_turn_order, v_players.user_id);
    v_hands := jsonb_set(v_hands, array[v_players.user_id::text], to_jsonb(array[v_c1, v_c2]), true);
    v_pub_players := v_pub_players || jsonb_build_array(
      jsonb_build_object(
        'userId', v_players.user_id::text,
        'displayName', v_players.display_name,
        'avatarUrl', v_players.avatar_url,
        'coins', 2,
        'aliveCount', 2,
        'revealedCards', '[]'::jsonb,
        'isReady', false,
        'isEliminated', false
      )
    );
  end loop;

  insert into public.coup_private_state (room_id, deck, hands, exchange_pool)
  values (p_room_id, v_deck, v_hands, null)
  on conflict (room_id) do update
    set deck = excluded.deck,
        hands = excluded.hands,
        exchange_pool = null;

  insert into public.coup_public_state (
    room_id, phase, turn_order, active_player_index, state_version, deck_count,
    pending_action, pending_block, passed_user_ids, lose_influence_queue,
    card_swap_target, deadline_at, public_players, last_log, winner_id, standings
  ) values (
    p_room_id, 'reveal', v_turn_order, 0, 1, coalesce(array_length(v_deck, 1), 0),
    null, null, '{}'::uuid[], '[]'::jsonb,
    null, null, v_pub_players,
    jsonb_build_object('text', 'بدأت الجولة — اكشف أوراقك', 'type', 'start', 'at', now()),
    null, null
  )
  on conflict (room_id) do update
    set phase = 'reveal',
        turn_order = excluded.turn_order,
        active_player_index = 0,
        state_version = public.coup_public_state.state_version + 1,
        deck_count = excluded.deck_count,
        pending_action = null,
        pending_block = null,
        passed_user_ids = '{}'::uuid[],
        lose_influence_queue = '[]'::jsonb,
        card_swap_target = null,
        deadline_at = null,
        public_players = excluded.public_players,
        last_log = excluded.last_log,
        winner_id = null,
        standings = null;

  update public.rooms
  set status = 'playing',
      active_round = null
  where id = p_room_id;

  return jsonb_build_object(
    'ok', true,
    'deck_count', coalesce(array_length(v_deck, 1), 0),
    'player_count', v_player_count
  );
end;
$$;

-- 5.2 coup_get_my_hand
create or replace function public.coup_get_my_hand(p_room_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_priv public.coup_private_state%rowtype;
  v_cards jsonb;
  v_drawn jsonb := null;
begin
  if v_uid is null then raise exception 'Not authenticated'; end if;
  if not public.is_room_member(p_room_id) then raise exception 'Not a member of this room'; end if;

  select * into v_priv from public.coup_private_state where room_id = p_room_id;
  if not found then
    return jsonb_build_object('cards', '[]'::jsonb, 'exchangeDrawnCards', null);
  end if;

  v_cards := coalesce(v_priv.hands -> (v_uid::text), '[]'::jsonb);
  if v_priv.exchange_pool is not null and (v_priv.exchange_pool ->> 'userId') = v_uid::text then
    v_drawn := v_priv.exchange_pool -> 'drawnCards';
  end if;

  return jsonb_build_object('cards', v_cards, 'exchangeDrawnCards', v_drawn);
end;
$$;

-- 5.3 coup_mark_ready
create or replace function public.coup_mark_ready(p_room_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_pub public.coup_public_state%rowtype;
  v_players jsonb;
  v_all_ready boolean;
  v_next_phase text;
begin
  if v_uid is null then raise exception 'Not authenticated'; end if;
  select * into v_pub from public.coup_public_state where room_id = p_room_id for update;
  if not found then raise exception 'Coup state not found'; end if;
  if v_pub.phase <> 'reveal' then
    return jsonb_build_object('phase', v_pub.phase, 'allReady', true);
  end if;

  v_players := public._coup_patch_player(v_pub.public_players, v_uid, jsonb_build_object('isReady', true));
  select bool_and(coalesce((elem ->> 'isReady')::boolean, false))
    into v_all_ready
  from jsonb_array_elements(v_players) elem;

  v_next_phase := case when coalesce(v_all_ready, false) then 'action_select' else 'reveal' end;

  update public.coup_public_state
  set public_players = v_players,
      phase = v_next_phase,
      state_version = state_version + 1
  where room_id = p_room_id;

  return jsonb_build_object('phase', v_next_phase, 'allReady', coalesce(v_all_ready, false));
end;
$$;

-- 5.4 coup_declare_action
create or replace function public.coup_declare_action(
  p_room_id uuid,
  p_action text,
  p_target_id uuid default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_room record;
  v_pub public.coup_public_state%rowtype;
  v_active_id uuid;
  v_actor_obj jsonb;
  v_target_obj jsonb;
  v_actor_name text;
  v_target_name text;
  v_coins int;
  v_players jsonb;
  v_claimed text := null;
  v_cost int := 0;
  v_timeout_sec int;
  v_deadline timestamptz := null;
begin
  if v_uid is null then raise exception 'Not authenticated'; end if;

  select * into v_room from public.rooms where id = p_room_id for update;
  if not found then raise exception 'Room not found'; end if;

  select * into v_pub from public.coup_public_state where room_id = p_room_id for update;
  if not found then raise exception 'Coup state not found'; end if;
  if v_pub.phase <> 'action_select' then raise exception 'Not in action_select phase'; end if;

  v_active_id := v_pub.turn_order[v_pub.active_player_index + 1];
  if v_uid <> v_active_id then raise exception 'Not your turn'; end if;

  v_players := v_pub.public_players;
  v_actor_obj := public._coup_get_player_obj(v_players, v_uid);
  v_actor_name := coalesce(v_actor_obj ->> 'displayName', 'لاعب');
  v_coins := coalesce((v_actor_obj ->> 'coins')::int, 0);

  if p_action not in ('income', 'foreign_aid', 'coup', 'tax', 'assassinate', 'steal', 'exchange') then
    raise exception 'Invalid action: %', p_action;
  end if;

  -- Mandatory Coup at 10+ coins
  if v_coins >= 10 and p_action <> 'coup' then
    raise exception 'Mandatory coup at 10 or more coins';
  end if;

  -- Validate target for targeted actions
  if p_action in ('coup', 'assassinate', 'steal') then
    if p_target_id is null or p_target_id = v_uid then
      raise exception 'Valid opponent target is required';
    end if;
    v_target_obj := public._coup_get_player_obj(v_players, p_target_id);
    if v_target_obj is null or coalesce((v_target_obj ->> 'isEliminated')::boolean, false) then
      raise exception 'Target player is invalid or eliminated';
    end if;
    v_target_name := coalesce(v_target_obj ->> 'displayName', 'لاعب');
  end if;

  if p_action = 'income' then
    v_players := public._coup_patch_player(v_players, v_uid, jsonb_build_object('coins', v_coins + 1));
    update public.coup_public_state
    set public_players = v_players,
        last_log = jsonb_build_object('text', format('أخذ %s +1 (دخل)', v_actor_name), 'type', 'income', 'at', now())
    where room_id = p_room_id;
    perform public._coup_advance_turn(p_room_id);
    return jsonb_build_object('ok', true, 'phase', 'action_select');
  end if;

  if p_action = 'coup' then
    if v_coins < 7 then raise exception 'Not enough coins for coup'; end if;
    v_players := public._coup_patch_player(v_players, v_uid, jsonb_build_object('coins', v_coins - 7));
    update public.coup_public_state
    set public_players = v_players,
        phase = 'lose_influence',
        pending_action = jsonb_build_object('type', 'coup', 'actorId', v_uid::text, 'targetId', p_target_id::text, 'costPaid', 7, 'resolved', true),
        pending_block = null,
        passed_user_ids = '{}'::uuid[],
        deadline_at = null,
        lose_influence_queue = jsonb_build_array(
          jsonb_build_object('userId', p_target_id::text, 'reason', 'coup', 'count', 1)
        ),
        state_version = state_version + 1,
        last_log = jsonb_build_object('text', format('نفّذ %s انقلاباً ضد %s (-7)', v_actor_name, v_target_name), 'type', 'coup', 'at', now())
    where room_id = p_room_id;
    return jsonb_build_object('ok', true, 'phase', 'lose_influence');
  end if;

  if p_action = 'assassinate' then
    if v_coins < 3 then raise exception 'Not enough coins to assassinate'; end if;
    v_cost := 3;
    v_claimed := 'assassin';
    v_players := public._coup_patch_player(v_players, v_uid, jsonb_build_object('coins', v_coins - 3));
  elsif p_action = 'tax' then
    v_claimed := 'duke';
  elsif p_action = 'steal' then
    v_claimed := 'captain';
  elsif p_action = 'exchange' then
    v_claimed := 'ambassador';
  end if;

  if v_room.settings ? 'responseTimeoutSec' and jsonb_typeof(v_room.settings -> 'responseTimeoutSec') = 'number' then
    v_timeout_sec := (v_room.settings ->> 'responseTimeoutSec')::int;
    if v_timeout_sec in (15, 20, 30) then
      v_deadline := now() + make_interval(secs => v_timeout_sec);
    end if;
  end if;

  update public.coup_public_state
  set public_players = v_players,
      phase = 'response_window',
      pending_action = jsonb_build_object(
        'type', p_action,
        'actorId', v_uid::text,
        'targetId', case when p_target_id is not null then to_jsonb(p_target_id::text) else 'null'::jsonb end,
        'claimedRole', case when v_claimed is not null then to_jsonb(v_claimed) else 'null'::jsonb end,
        'costPaid', v_cost,
        'resolved', false
      ),
      pending_block = null,
      passed_user_ids = '{}'::uuid[],
      deadline_at = v_deadline,
      state_version = state_version + 1,
      last_log = jsonb_build_object(
        'text',
        case p_action
          when 'foreign_aid' then format('طلب %s مساعدة خارجية (+2)', v_actor_name)
          when 'tax' then format('يدّعي %s الدوق (+3)', v_actor_name)
          when 'assassinate' then format('يدّعي %s القاتل ضد %s (-3)', v_actor_name, v_target_name)
          when 'steal' then format('يدّعي %s كابتن ضد %s (سرقة)', v_actor_name, v_target_name)
          when 'exchange' then format('يدّعي %s السفير (تبادل)', v_actor_name)
        end,
        'type', p_action,
        'at', now()
      )
  where room_id = p_room_id;

  return jsonb_build_object('ok', true, 'phase', 'response_window', 'deadline_at', v_deadline);
end;
$$;

-- 5.5 coup_respond
create or replace function public.coup_respond(
  p_room_id uuid,
  p_decision text,
  p_block_role text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_room record;
  v_pub public.coup_public_state%rowtype;
  v_priv public.coup_private_state%rowtype;
  v_act jsonb;
  v_blk jsonb;
  v_act_type text;
  v_actor_id uuid;
  v_target_id uuid;
  v_claimed_role text;
  v_blocker_id uuid;
  v_block_role text;
  v_caller_obj jsonb;
  v_caller_name text;
  v_subject_id uuid;
  v_subject_name text;
  v_subject_hand text[];
  v_has_role boolean;
  v_passed uuid[];
  v_eligible_count int;
  v_passed_eligible_count int;
  v_players jsonb;
  v_cost int;
  v_timeout_sec int;
  v_deadline timestamptz := null;
begin
  if v_uid is null then raise exception 'Not authenticated'; end if;

  select * into v_room from public.rooms where id = p_room_id for update;
  select * into v_pub from public.coup_public_state where room_id = p_room_id for update;
  select * into v_priv from public.coup_private_state where room_id = p_room_id for update;

  if not found or v_pub.phase <> 'response_window' then
    raise exception 'Not in response_window phase';
  end if;

  if p_decision not in ('pass', 'challenge', 'block') then
    raise exception 'Invalid decision: %', p_decision;
  end if;

  v_caller_obj := public._coup_get_player_obj(v_pub.public_players, v_uid);
  if v_caller_obj is null or coalesce((v_caller_obj ->> 'isEliminated')::boolean, false) then
    raise exception 'Eliminated or invalid player cannot respond';
  end if;
  v_caller_name := coalesce(v_caller_obj ->> 'displayName', 'لاعب');

  v_act := v_pub.pending_action;
  v_blk := v_pub.pending_block;
  v_act_type := v_act ->> 'type';
  v_actor_id := (v_act ->> 'actorId')::uuid;
  v_target_id := case when v_act ? 'targetId' and jsonb_typeof(v_act -> 'targetId') = 'string'
    then (v_act ->> 'targetId')::uuid else null end;
  v_cost := coalesce((v_act ->> 'costPaid')::int, 0);
  v_players := v_pub.public_players;

  -- Determine who is being responded to
  if v_blk is not null then
    v_blocker_id := (v_blk ->> 'blockerId')::uuid;
    v_block_role := v_blk ->> 'claimedRole';
    if v_uid = v_blocker_id then
      raise exception 'Blocker cannot respond to own block';
    end if;
    if p_decision = 'block' then
      raise exception 'Cannot block a block';
    end if;
    v_subject_id := v_blocker_id;
    v_claimed_role := v_block_role;
  else
    if v_uid = v_actor_id then
      raise exception 'Actor cannot respond to own action';
    end if;
    v_subject_id := v_actor_id;
    v_claimed_role := case when v_act ? 'claimedRole' and jsonb_typeof(v_act -> 'claimedRole') = 'string'
      then v_act ->> 'claimedRole' else null end;
  end if;

  -- PASS
  if p_decision = 'pass' then
    v_passed := v_pub.passed_user_ids;
    if not (v_uid = any(v_passed)) then
      v_passed := array_append(v_passed, v_uid);
    end if;

    select count(*)::int,
           count(*) filter (where (elem ->> 'userId')::uuid = any(v_passed))::int
      into v_eligible_count, v_passed_eligible_count
    from jsonb_array_elements(v_players) elem
    where not coalesce((elem ->> 'isEliminated')::boolean, false)
      and (elem ->> 'userId')::uuid <> v_subject_id;

    if v_passed_eligible_count >= v_eligible_count then
      if v_blk is not null then
        -- Block stands: cancel original action (Assassin 3 coins stay spent!)
        update public.coup_public_state
        set last_log = jsonb_build_object(
          'text', format('تم صد الفعل بواسطة %s', public._coup_get_player_name(v_players, v_blocker_id)),
          'type', 'block_success',
          'at', now()
        )
        where room_id = p_room_id;
        perform public._coup_advance_turn(p_room_id);
        return jsonb_build_object('ok', true, 'outcome', 'block_succeeded');
      else
        -- Action stands: execute it
        perform public._coup_execute_action(p_room_id);
        return jsonb_build_object('ok', true, 'outcome', 'action_executed');
      end if;
    else
      update public.coup_public_state
      set passed_user_ids = v_passed,
          state_version = state_version + 1
      where room_id = p_room_id;
      return jsonb_build_object('ok', true, 'outcome', 'passed');
    end if;
  end if;

  -- BLOCK
  if p_decision = 'block' then
    if v_act_type = 'foreign_aid' then
      if p_block_role is not null and p_block_role <> 'duke' then
        raise exception 'Foreign aid can only be blocked by duke';
      end if;
      v_block_role := 'duke';
    elsif v_act_type = 'assassinate' then
      if v_uid <> v_target_id then
        raise exception 'Only the target can block assassination';
      end if;
      if p_block_role is not null and p_block_role <> 'contessa' then
        raise exception 'Assassination can only be blocked by contessa';
      end if;
      v_block_role := 'contessa';
    elsif v_act_type = 'steal' then
      if v_uid <> v_target_id then
        raise exception 'Only the target can block steal';
      end if;
      if p_block_role not in ('captain', 'ambassador') then
        raise exception 'Steal can only be blocked by captain or ambassador';
      end if;
      v_block_role := p_block_role;
    else
      raise exception 'Action % cannot be blocked', v_act_type;
    end if;

    if v_room.settings ? 'responseTimeoutSec' and jsonb_typeof(v_room.settings -> 'responseTimeoutSec') = 'number' then
      v_timeout_sec := (v_room.settings ->> 'responseTimeoutSec')::int;
      if v_timeout_sec in (15, 20, 30) then
        v_deadline := now() + make_interval(secs => v_timeout_sec);
      end if;
    end if;

    update public.coup_public_state
    set pending_block = jsonb_build_object('blockerId', v_uid::text, 'claimedRole', v_block_role),
        passed_user_ids = '{}'::uuid[],
        deadline_at = v_deadline,
        state_version = state_version + 1,
        last_log = jsonb_build_object(
          'text', format('صدّ %s بادّعاء %s', v_caller_name, public._coup_role_label(v_block_role)),
          'type', 'block',
          'at', now()
        )
    where room_id = p_room_id;

    return jsonb_build_object('ok', true, 'outcome', 'blocked', 'claimedRole', v_block_role);
  end if;

  -- CHALLENGE
  if v_claimed_role is null then
    raise exception 'This action cannot be challenged';
  end if;

  v_subject_name := public._coup_get_player_name(v_players, v_subject_id);
  v_subject_hand := public._coup_hand_array(v_priv.hands, v_subject_id);
  v_has_role := (v_claimed_role = any(v_subject_hand));

  if v_has_role then
    -- Proven! Challenger loses 1 influence FIRST, then subject swaps card in card_swap_draw,
    -- preserving pending_action (and pending_block if block was challenged) for Guardrail 1.
    update public.coup_public_state
    set phase = 'lose_influence',
        passed_user_ids = '{}'::uuid[],
        deadline_at = null,
        lose_influence_queue = jsonb_build_array(
          jsonb_build_object('userId', v_uid::text, 'reason', 'failed_challenge', 'count', 1)
        ),
        card_swap_target = jsonb_build_object(
          'userId', v_subject_id::text,
          'roleToReplace', v_claimed_role,
          'autoDrawAt', (now() + interval '10 seconds')
        ),
        state_version = state_version + 1,
        last_log = jsonb_build_object(
          'text', format('أثبت %s امتلاكه لـ %s! يخسر %s ورقة', v_subject_name, public._coup_role_label(v_claimed_role), v_caller_name),
          'type', 'challenge_failed',
          'at', now()
        )
    where room_id = p_room_id;

    return jsonb_build_object('ok', true, 'outcome', 'challenge_failed');
  else
    -- Bluff caught!
    if v_blk is not null then
      -- Blocker caught bluffing: blocker loses 1 influence, then original action executes!
      update public.coup_public_state
      set phase = 'lose_influence',
          pending_block = null,
          passed_user_ids = '{}'::uuid[],
          deadline_at = null,
          card_swap_target = null,
          lose_influence_queue = jsonb_build_array(
            jsonb_build_object('userId', v_subject_id::text, 'reason', 'bluff_block_caught', 'count', 1)
          ),
          state_version = state_version + 1,
          last_log = jsonb_build_object(
            'text', format('كُشف خداع %s (%s)! يخسر ورقة وينفّذ الفعل', v_subject_name, public._coup_role_label(v_claimed_role)),
            'type', 'bluff_caught',
            'at', now()
          )
      where room_id = p_room_id;
    else
      -- Actor caught bluffing: Assassin coin rule — refund 3 coins if assassinate bluff!
      if v_act_type = 'assassinate' and v_cost > 0 then
        v_players := public._coup_patch_player(
          v_players,
          v_subject_id,
          jsonb_build_object('coins', coalesce((public._coup_get_player_obj(v_players, v_subject_id) ->> 'coins')::int, 0) + v_cost)
        );
      end if;

      update public.coup_public_state
      set public_players = v_players,
          phase = 'lose_influence',
          pending_action = jsonb_set(v_act, '{resolved}', 'true'::jsonb, true),
          pending_block = null,
          passed_user_ids = '{}'::uuid[],
          deadline_at = null,
          card_swap_target = null,
          lose_influence_queue = jsonb_build_array(
            jsonb_build_object('userId', v_subject_id::text, 'reason', 'bluff_caught', 'count', 1)
          ),
          state_version = state_version + 1,
          last_log = jsonb_build_object(
            'text', format('كُشف خداع %s (%s)! يخسر ورقة', v_subject_name, public._coup_role_label(v_claimed_role)),
            'type', 'bluff_caught',
            'at', now()
          )
      where room_id = p_room_id;
    end if;

    return jsonb_build_object('ok', true, 'outcome', 'bluff_caught');
  end if;
end;
$$;

-- 5.6 coup_draw_replacement
create or replace function public.coup_draw_replacement(p_room_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_pub public.coup_public_state%rowtype;
  v_priv public.coup_private_state%rowtype;
  v_swap_uid uuid;
  v_role text;
  v_hand text[];
  v_new_hand text[] := '{}'::text[];
  v_removed boolean := false;
  v_deck text[];
  v_new_card text;
  v_card text;
begin
  if v_uid is null then raise exception 'Not authenticated'; end if;
  select * into v_pub from public.coup_public_state where room_id = p_room_id for update;
  select * into v_priv from public.coup_private_state where room_id = p_room_id for update;

  if not found or v_pub.phase <> 'card_swap_draw' or v_pub.card_swap_target is null then
    raise exception 'Not in card_swap_draw phase';
  end if;

  v_swap_uid := (v_pub.card_swap_target ->> 'userId')::uuid;
  if v_uid <> v_swap_uid then
    raise exception 'Only the swapping player can draw replacement';
  end if;

  v_role := v_pub.card_swap_target ->> 'roleToReplace';
  v_hand := public._coup_hand_array(v_priv.hands, v_swap_uid);

  foreach v_card in array v_hand loop
    if not v_removed and v_card = v_role then
      v_removed := true;
    else
      v_new_hand := array_append(v_new_hand, v_card);
    end if;
  end loop;

  v_deck := array_append(v_priv.deck, v_role);
  v_deck := public._coup_shuffle(v_deck);
  v_new_card := v_deck[1];
  if coalesce(array_length(v_deck, 1), 0) > 1 then
    v_deck := v_deck[2:array_length(v_deck, 1)];
  else
    v_deck := '{}'::text[];
  end if;
  v_new_hand := array_append(v_new_hand, v_new_card);

  update public.coup_private_state
  set deck = v_deck,
      hands = jsonb_set(hands, array[v_swap_uid::text], to_jsonb(v_new_hand), true)
  where room_id = p_room_id;

  update public.coup_public_state
  set deck_count = coalesce(array_length(v_deck, 1), 0),
      card_swap_target = null,
      state_version = state_version + 1
  where room_id = p_room_id;

  -- If block was proven, original action is canceled -> advance turn
  if v_pub.pending_block is not null then
    perform public._coup_advance_turn(p_room_id);
    return jsonb_build_object('ok', true, 'outcome', 'block_succeeded_after_swap');
  end if;

  -- If action was proven (e.g. Assassin double-loss!), execute pending_action now
  if v_pub.pending_action is not null and not coalesce((v_pub.pending_action ->> 'resolved')::boolean, false) then
    perform public._coup_execute_action(p_room_id);
    return jsonb_build_object('ok', true, 'outcome', 'action_executed_after_swap');
  end if;

  perform public._coup_advance_turn(p_room_id);
  return jsonb_build_object('ok', true, 'outcome', 'turn_advanced');
end;
$$;

-- 5.7 coup_confirm_exchange
create or replace function public.coup_confirm_exchange(
  p_room_id uuid,
  p_keep_indices int[]
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_pub public.coup_public_state%rowtype;
  v_priv public.coup_private_state%rowtype;
  v_hand text[];
  v_drawn text[];
  v_pool text[];
  v_pool_len int;
  v_need int;
  v_kept text[] := '{}'::text[];
  v_returned text[] := '{}'::text[];
  v_idx int;
  v_i int;
  v_seen int[] := '{}'::int[];
  v_deck text[];
begin
  if v_uid is null then raise exception 'Not authenticated'; end if;
  select * into v_pub from public.coup_public_state where room_id = p_room_id for update;
  select * into v_priv from public.coup_private_state where room_id = p_room_id for update;

  if not found or v_pub.phase <> 'ambassador_exchange' or v_priv.exchange_pool is null then
    raise exception 'Not in ambassador_exchange phase';
  end if;
  if (v_priv.exchange_pool ->> 'userId')::uuid <> v_uid then
    raise exception 'Only the exchanging player can confirm exchange';
  end if;

  v_hand := public._coup_hand_array(v_priv.hands, v_uid);
  v_drawn := coalesce(array(select jsonb_array_elements_text(v_priv.exchange_pool -> 'drawnCards')), '{}'::text[]);
  v_pool := v_hand || v_drawn;
  v_pool_len := coalesce(array_length(v_pool, 1), 0);
  v_need := coalesce(array_length(v_hand, 1), 0);

  if coalesce(array_length(p_keep_indices, 1), 0) <> v_need then
    raise exception 'Must keep exactly % cards', v_need;
  end if;

  foreach v_idx in array p_keep_indices loop
    if v_idx < 0 or v_idx >= v_pool_len then
      raise exception 'Invalid card index: %', v_idx;
    end if;
    if v_idx = any(v_seen) then
      raise exception 'Duplicate card index: %', v_idx;
    end if;
    v_seen := array_append(v_seen, v_idx);
    v_kept := array_append(v_kept, v_pool[v_idx + 1]);
  end loop;

  for v_i in 0..(v_pool_len - 1) loop
    if not (v_i = any(v_seen)) then
      v_returned := array_append(v_returned, v_pool[v_i + 1]);
    end if;
  end loop;

  v_deck := public._coup_shuffle(v_priv.deck || v_returned);

  update public.coup_private_state
  set deck = v_deck,
      hands = jsonb_set(hands, array[v_uid::text], to_jsonb(v_kept), true),
      exchange_pool = null
  where room_id = p_room_id;

  update public.coup_public_state
  set deck_count = coalesce(array_length(v_deck, 1), 0),
      last_log = jsonb_build_object(
        'text', format('أكمل %s تبادل الأوراق', public._coup_get_player_name(v_pub.public_players, v_uid)),
        'type', 'exchange_done',
        'at', now()
      )
  where room_id = p_room_id;

  perform public._coup_advance_turn(p_room_id);
  return jsonb_build_object('ok', true, 'deck_count', coalesce(array_length(v_deck, 1), 0));
end;
$$;

-- 5.8 coup_lose_influence
create or replace function public.coup_lose_influence(
  p_room_id uuid,
  p_card_index int
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_pub public.coup_public_state%rowtype;
  v_priv public.coup_private_state%rowtype;
  v_head jsonb;
  v_queue jsonb;
  v_rest jsonb := '[]'::jsonb;
  v_target_uid uuid;
  v_hand text[];
  v_hand_len int;
  v_lost_role text;
  v_new_hand text[] := '{}'::text[];
  v_i int;
  v_player jsonb;
  v_revealed jsonb;
  v_new_alive int;
  v_eliminated boolean;
  v_players jsonb;
begin
  if v_uid is null then raise exception 'Not authenticated'; end if;
  select * into v_pub from public.coup_public_state where room_id = p_room_id for update;
  select * into v_priv from public.coup_private_state where room_id = p_room_id for update;

  if not found or v_pub.phase <> 'lose_influence' then
    raise exception 'Not in lose_influence phase';
  end if;

  v_queue := coalesce(v_pub.lose_influence_queue, '[]'::jsonb);
  if jsonb_array_length(v_queue) = 0 then
    perform public._coup_advance_turn(p_room_id);
    return jsonb_build_object('ok', true);
  end if;

  v_head := v_queue -> 0;
  v_target_uid := (v_head ->> 'userId')::uuid;
  if v_uid <> v_target_uid then
    raise exception 'Not your turn to lose influence';
  end if;

  v_hand := public._coup_hand_array(v_priv.hands, v_target_uid);
  v_hand_len := coalesce(array_length(v_hand, 1), 0);
  if p_card_index < 0 or p_card_index >= v_hand_len then
    raise exception 'Invalid card index: %', p_card_index;
  end if;

  v_lost_role := v_hand[p_card_index + 1];
  for v_i in 1..v_hand_len loop
    if v_i <> (p_card_index + 1) then
      v_new_hand := array_append(v_new_hand, v_hand[v_i]);
    end if;
  end loop;

  v_new_alive := coalesce(array_length(v_new_hand, 1), 0);
  v_eliminated := (v_new_alive = 0);

  v_player := public._coup_get_player_obj(v_pub.public_players, v_target_uid);
  v_revealed := coalesce(v_player -> 'revealedCards', '[]'::jsonb) || to_jsonb(v_lost_role);
  v_players := public._coup_patch_player(
    v_pub.public_players,
    v_target_uid,
    jsonb_build_object(
      'aliveCount', v_new_alive,
      'revealedCards', v_revealed,
      'isEliminated', v_eliminated
    )
  );

  -- Build remaining queue; Guardrail 1: drop any remaining entries for target if eliminated
  for v_i in 1..(jsonb_array_length(v_queue) - 1) loop
    if not (v_eliminated and (v_queue -> v_i ->> 'userId') = v_target_uid::text) then
      v_rest := v_rest || jsonb_build_array(v_queue -> v_i);
    end if;
  end loop;

  update public.coup_private_state
  set hands = jsonb_set(hands, array[v_target_uid::text], to_jsonb(v_new_hand), true)
  where room_id = p_room_id;

  update public.coup_public_state
  set public_players = v_players,
      lose_influence_queue = v_rest,
      state_version = state_version + 1,
      last_log = jsonb_build_object(
        'text', format('خسر %s ورقة %s', public._coup_get_player_name(v_players, v_target_uid), public._coup_role_label(v_lost_role)),
        'type', 'lose_influence',
        'at', now()
      )
  where room_id = p_room_id;

  -- Check winner first (Guardrail 2 idempotent + non-guest only)
  if public._coup_finish_if_winner(p_room_id) then
    return jsonb_build_object('ok', true, 'lostRole', v_lost_role, 'phase', 'results');
  end if;

  if jsonb_array_length(v_rest) > 0 then
    return jsonb_build_object('ok', true, 'lostRole', v_lost_role, 'phase', 'lose_influence');
  end if;

  -- Guardrail 1: transition to card_swap_draw if actor/blocker needs to swap proven card
  if v_pub.card_swap_target is not null then
    update public.coup_public_state
    set phase = 'card_swap_draw',
        deadline_at = now() + interval '10 seconds',
        state_version = state_version + 1
    where room_id = p_room_id;
    return jsonb_build_object('ok', true, 'lostRole', v_lost_role, 'phase', 'card_swap_draw');
  end if;

  -- If an action was pending and unresolved (e.g. blocker caught bluffing!), execute it now
  if v_pub.pending_action is not null and not coalesce((v_pub.pending_action ->> 'resolved')::boolean, false) then
    perform public._coup_execute_action(p_room_id);
    return jsonb_build_object('ok', true, 'lostRole', v_lost_role, 'phase', 'action_executed');
  end if;

  perform public._coup_advance_turn(p_room_id);
  return jsonb_build_object('ok', true, 'lostRole', v_lost_role, 'phase', 'action_select');
end;
$$;

-- 5.9 coup_resolve_timeout
create or replace function public.coup_resolve_timeout(p_room_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_pub public.coup_public_state%rowtype;
  v_priv public.coup_private_state%rowtype;
  v_swap_uid uuid;
  v_role text;
  v_hand text[];
  v_new_hand text[] := '{}'::text[];
  v_removed boolean := false;
  v_deck text[];
  v_new_card text;
  v_card text;
begin
  if v_uid is null then raise exception 'Not authenticated'; end if;
  if not public.is_room_member(p_room_id) then raise exception 'Not a member of this room'; end if;

  select * into v_pub from public.coup_public_state where room_id = p_room_id for update;
  if not found then
    return jsonb_build_object('resolved', false, 'reason', 'not_found');
  end if;

  if v_pub.deadline_at is null or now() < v_pub.deadline_at then
    return jsonb_build_object('resolved', false, 'reason', 'not_expired');
  end if;

  if v_pub.phase = 'response_window' then
    if v_pub.pending_block is not null then
      update public.coup_public_state
      set deadline_at = null,
          last_log = jsonb_build_object('text', 'انتهى الوقت — تم اعتماد الصد تلقائياً', 'type', 'timeout', 'at', now())
      where room_id = p_room_id;
      perform public._coup_advance_turn(p_room_id);
      return jsonb_build_object('resolved', true, 'phase', 'action_select');
    else
      update public.coup_public_state
      set deadline_at = null
      where room_id = p_room_id;
      perform public._coup_execute_action(p_room_id);
      return jsonb_build_object('resolved', true, 'phase', 'action_executed');
    end if;
  end if;

  if v_pub.phase = 'card_swap_draw' and v_pub.card_swap_target is not null then
    select * into v_priv from public.coup_private_state where room_id = p_room_id for update;
    v_swap_uid := (v_pub.card_swap_target ->> 'userId')::uuid;
    v_role := v_pub.card_swap_target ->> 'roleToReplace';
    v_hand := public._coup_hand_array(v_priv.hands, v_swap_uid);

    foreach v_card in array v_hand loop
      if not v_removed and v_card = v_role then
        v_removed := true;
      else
        v_new_hand := array_append(v_new_hand, v_card);
      end if;
    end loop;

    v_deck := public._coup_shuffle(array_append(v_priv.deck, v_role));
    v_new_card := v_deck[1];
    if coalesce(array_length(v_deck, 1), 0) > 1 then
      v_deck := v_deck[2:array_length(v_deck, 1)];
    else
      v_deck := '{}'::text[];
    end if;
    v_new_hand := array_append(v_new_hand, v_new_card);

    update public.coup_private_state
    set deck = v_deck,
        hands = jsonb_set(hands, array[v_swap_uid::text], to_jsonb(v_new_hand), true)
    where room_id = p_room_id;

    update public.coup_public_state
    set deck_count = coalesce(array_length(v_deck, 1), 0),
        card_swap_target = null,
        deadline_at = null,
        state_version = state_version + 1
    where room_id = p_room_id;

    if v_pub.pending_block is not null then
      perform public._coup_advance_turn(p_room_id);
    elsif v_pub.pending_action is not null and not coalesce((v_pub.pending_action ->> 'resolved')::boolean, false) then
      perform public._coup_execute_action(p_room_id);
    else
      perform public._coup_advance_turn(p_room_id);
    end if;

    return jsonb_build_object('resolved', true, 'phase', 'card_swapped');
  end if;

  return jsonb_build_object('resolved', false, 'reason', 'nothing_to_resolve');
end;
$$;

-- 5.10 force_coup_skip_disconnected
create or replace function public.force_coup_skip_disconnected(
  p_room_id uuid,
  p_target_user_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_room record;
  v_pub public.coup_public_state%rowtype;
  v_players jsonb;
  v_all_ready boolean;
  v_passed uuid[];
begin
  if v_uid is null then raise exception 'Not authenticated'; end if;
  select * into v_room from public.rooms where id = p_room_id for update;
  if not found or v_room.host_id <> v_uid then
    raise exception 'Only the host can force skip';
  end if;

  select * into v_pub from public.coup_public_state where room_id = p_room_id for update;
  if not found then raise exception 'Coup state not found'; end if;

  if v_pub.phase = 'reveal' then
    v_players := public._coup_patch_player(v_pub.public_players, p_target_user_id, jsonb_build_object('isReady', true));
    select bool_and(coalesce((elem ->> 'isReady')::boolean, false)) into v_all_ready
    from jsonb_array_elements(v_players) elem;
    update public.coup_public_state
    set public_players = v_players,
        phase = case when coalesce(v_all_ready, false) then 'action_select' else 'reveal' end,
        state_version = state_version + 1
    where room_id = p_room_id;
    return jsonb_build_object('ok', true, 'action', 'marked_ready');
  end if;

  if v_pub.phase = 'response_window' then
    v_passed := v_pub.passed_user_ids;
    if not (p_target_user_id = any(v_passed)) then
      v_passed := array_append(v_passed, p_target_user_id);
      update public.coup_public_state
      set passed_user_ids = v_passed,
          state_version = state_version + 1
      where room_id = p_room_id;
    end if;
    return jsonb_build_object('ok', true, 'action', 'force_passed');
  end if;

  if v_pub.phase = 'action_select' and v_pub.turn_order[v_pub.active_player_index + 1] = p_target_user_id then
    perform public._coup_advance_turn(p_room_id);
    return jsonb_build_object('ok', true, 'action', 'turn_skipped');
  end if;

  return jsonb_build_object('ok', true, 'action', 'noop');
end;
$$;

-- 5.11 switch_room_game (Guardrail 3: lobby only + merge settings via ||)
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
  if p_game_id not in ('spy', 'coup') then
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

  update public.rooms
  set game_id = p_game_id,
      settings = v_next_settings
  where id = p_room_id;

  return jsonb_build_object('ok', true, 'game_id', p_game_id, 'settings', v_next_settings);
end;
$$;

-- Grants (authenticated only)
revoke all on function public.start_coup_round(uuid) from public, anon;
grant execute on function public.start_coup_round(uuid) to authenticated;

revoke all on function public.coup_get_my_hand(uuid) from public, anon;
grant execute on function public.coup_get_my_hand(uuid) to authenticated;

revoke all on function public.coup_mark_ready(uuid) from public, anon;
grant execute on function public.coup_mark_ready(uuid) to authenticated;

revoke all on function public.coup_declare_action(uuid, text, uuid) from public, anon;
grant execute on function public.coup_declare_action(uuid, text, uuid) to authenticated;

revoke all on function public.coup_respond(uuid, text, text) from public, anon;
grant execute on function public.coup_respond(uuid, text, text) to authenticated;

revoke all on function public.coup_draw_replacement(uuid) from public, anon;
grant execute on function public.coup_draw_replacement(uuid) to authenticated;

revoke all on function public.coup_confirm_exchange(uuid, int[]) from public, anon;
grant execute on function public.coup_confirm_exchange(uuid, int[]) to authenticated;

revoke all on function public.coup_lose_influence(uuid, int) from public, anon;
grant execute on function public.coup_lose_influence(uuid, int) to authenticated;

revoke all on function public.coup_resolve_timeout(uuid) from public, anon;
grant execute on function public.coup_resolve_timeout(uuid) to authenticated;

revoke all on function public.force_coup_skip_disconnected(uuid, uuid) from public, anon;
grant execute on function public.force_coup_skip_disconnected(uuid, uuid) to authenticated;

revoke all on function public.switch_room_game(uuid, text) from public, anon;
grant execute on function public.switch_room_game(uuid, text) to authenticated;
