create table public.room_invites (
  id uuid not null default gen_random_uuid(),
  room_id uuid not null,
  room_code text not null,
  inviter_id uuid not null,
  invitee_id uuid not null,
  game_id text not null default 'spy'::text,
  category_name text,
  player_count integer not null default 1,
  status text not null default 'pending'::text,
  created_at timestamp with time zone not null default now(),
  expires_at timestamp with time zone not null default (now() + '00:05:00'::interval),
  read_at timestamp with time zone,
  constraint room_invites_pkey PRIMARY KEY (id),
  constraint room_invites_invitee_id_fkey FOREIGN KEY (invitee_id) REFERENCES profiles(id) ON DELETE CASCADE,
  constraint room_invites_inviter_id_fkey FOREIGN KEY (inviter_id) REFERENCES profiles(id) ON DELETE CASCADE,
  constraint room_invites_room_id_fkey FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE CASCADE,
  constraint room_invites_status_check CHECK ((status = ANY (ARRAY['pending'::text, 'accepted'::text, 'declined'::text, 'expired'::text])))
);

CREATE INDEX idx_room_invites_invitee ON public.room_invites USING btree (invitee_id, created_at DESC);
CREATE INDEX idx_room_invites_room ON public.room_invites USING btree (room_id);
CREATE UNIQUE INDEX room_invites_unique_pending ON public.room_invites USING btree (room_id, invitee_id) WHERE (status = 'pending'::text);

alter table public.room_invites enable row level security;
alter table public.room_invites replica identity full;
alter publication supabase_realtime add table public.room_invites;

create policy room_invites_delete_own on public.room_invites for delete to authenticated
using (((auth.uid() = inviter_id) OR (auth.uid() = invitee_id)));

create policy room_invites_insert_friend on public.room_invites for insert to authenticated
with check (((auth.uid() = inviter_id) AND (inviter_id <> invitee_id) AND (status = 'pending'::text) AND (COALESCE(((auth.jwt() ->> 'is_anonymous'::text))::boolean, false) IS FALSE) AND (EXISTS ( SELECT 1
   FROM profiles p
  WHERE ((p.id = room_invites.inviter_id) AND (p.is_guest = false)))) AND (EXISTS ( SELECT 1
   FROM profiles p
  WHERE ((p.id = room_invites.invitee_id) AND (p.is_guest = false)))) AND (EXISTS ( SELECT 1
   FROM friendships f
  WHERE ((f.status = 'accepted'::text) AND (((f.requester_id = room_invites.inviter_id) AND (f.addressee_id = room_invites.invitee_id)) OR ((f.requester_id = room_invites.invitee_id) AND (f.addressee_id = room_invites.inviter_id)))))) AND (EXISTS ( SELECT 1
   FROM rooms r
  WHERE ((r.id = room_invites.room_id) AND (r.status = 'lobby'::text)))) AND (NOT (EXISTS ( SELECT 1
   FROM room_players rp
  WHERE ((rp.room_id = rp.room_id) AND (rp.user_id = room_invites.invitee_id)))))));

create policy room_invites_select_own on public.room_invites for select to authenticated
using (((auth.uid() = inviter_id) OR (auth.uid() = invitee_id)));

create policy room_invites_update_invitee on public.room_invites for update to authenticated
using ((auth.uid() = invitee_id))
with check (((auth.uid() = invitee_id) AND (status = ANY (ARRAY['pending'::text, 'accepted'::text, 'declined'::text, 'expired'::text]))));

CREATE OR REPLACE FUNCTION public.force_start_questions(p_room_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_uid uuid := auth.uid();
  v_room record;
begin
  if v_uid is null then raise exception 'Not authenticated'; end if;
  select * into v_room from public.rooms where id = p_room_id for update;
  if not found or v_room.active_round is null then raise exception 'No active round'; end if;
  if v_uid <> v_room.host_id then raise exception 'Only the host can force start questioning'; end if;
  if v_room.status <> 'reveal' then
    return jsonb_build_object('status', v_room.status, 'advanced', false);
  end if;
  update public.rooms set status = 'questioning' where id = p_room_id;
  return jsonb_build_object('status', 'questioning', 'advanced', true);
end;
$function$
;
revoke all on function force_start_questions(uuid) from public;
grant execute on function force_start_questions(uuid) to authenticated;

CREATE OR REPLACE FUNCTION public.force_tally_votes(p_room_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_uid uuid := auth.uid();
  v_room record;
  v_round jsonb;
  v_elim jsonb;
  v_spies jsonb;
  v_is_tie boolean;
  v_tie_count int;
  v_round_number int;
  v_q_round int;
  v_total_q_rounds int;
  v_votes_count int;
  v_max_votes int;
  v_top_ids text[];
  v_caught_id text;
  v_caught_name text;
  v_is_spy boolean;
  v_alive_spies int;
  v_alive_citizens int;
  v_next_status text;
  v_updated jsonb;
  v_last_elim jsonb;
begin
  if v_uid is null then raise exception 'Not authenticated'; end if;
  select * into v_room from public.rooms r where r.id = p_room_id for update;
  if not found or v_room.active_round is null then raise exception 'No active round'; end if;
  if v_uid <> v_room.host_id then raise exception 'Only the host can force tally votes'; end if;
  if v_room.status not in ('voting', 'tie_vote') then
    return jsonb_build_object('status', v_room.status, 'advanced', false);
  end if;

  v_round := v_room.active_round;
  v_elim := coalesce(v_round -> 'eliminatedPlayerIds', '[]'::jsonb);
  v_spies := coalesce(v_round -> 'spyIds', '[]'::jsonb);
  v_is_tie := (v_room.status = 'tie_vote');
  v_tie_count := coalesce((v_round ->> 'tieCount')::int, 0);
  v_round_number := coalesce((v_round ->> 'roundNumber')::int, 1);
  v_q_round := coalesce((v_round ->> 'currentQuestionRound')::int, 1);
  v_total_q_rounds := coalesce((v_round ->> 'totalQuestionRounds')::int, 1);

  select count(distinct v.voter_id)::int into v_votes_count
  from public.votes v
  join public.room_players rp on rp.room_id = v.room_id and rp.user_id = v.voter_id
  where v.room_id = p_room_id
    and v.round_number = v_round_number
    and v.is_tie_revote = v_is_tie
    and not (v_elim ? v.voter_id::text);

  if v_votes_count < 1 then
    raise exception 'No votes have been cast yet';
  end if;

  v_next_status := v_room.status;
  v_updated := v_round;

  with tally as (
    select v.target_id::text as pid, count(*)::int as cnt
    from public.votes v
    join public.room_players rp on rp.room_id = v.room_id and rp.user_id = v.voter_id
    where v.room_id = p_room_id
      and v.round_number = v_round_number
      and v.is_tie_revote = v_is_tie
      and not (v_elim ? v.voter_id::text)
      and not (v_elim ? v.target_id::text)
    group by v.target_id
  )
  select max(cnt) into v_max_votes from tally;

  with tally as (
    select v.target_id::text as pid, count(*)::int as cnt
    from public.votes v
    join public.room_players rp on rp.room_id = v.room_id and rp.user_id = v.voter_id
    where v.room_id = p_room_id
      and v.round_number = v_round_number
      and v.is_tie_revote = v_is_tie
      and not (v_elim ? v.voter_id::text)
      and not (v_elim ? v.target_id::text)
    group by v.target_id
  )
  select array_agg(pid order by pid) into v_top_ids from tally where cnt = v_max_votes;

  if coalesce(array_length(v_top_ids, 1), 0) > 1 then
    if v_tie_count < 1 then
      v_next_status := 'tie_vote';
      v_updated := jsonb_set(v_updated, '{tiedPlayerIds}', to_jsonb(v_top_ids), true);
      v_updated := jsonb_set(v_updated, '{tieCount}', to_jsonb(v_tie_count + 1), true);
      delete from public.votes where room_id = p_room_id and round_number = v_round_number and is_tie_revote = true;
    else
      delete from public.votes where room_id = p_room_id and round_number = v_round_number;
      v_updated := jsonb_set(v_updated, '{tiedPlayerIds}', '[]'::jsonb, true);
      v_updated := jsonb_set(v_updated, '{tieCount}', '0'::jsonb, true);
      v_updated := jsonb_set(v_updated, '{caughtPlayerId}', 'null'::jsonb, true);
      if v_q_round < v_total_q_rounds then
        v_next_status := 'questioning';
        v_updated := jsonb_set(v_updated, '{currentQuestionRound}', to_jsonb(v_q_round + 1), true);
        v_updated := jsonb_set(v_updated, '{currentAskerIndex}', '0'::jsonb, true);
      else
        v_next_status := 'results';
        v_updated := jsonb_set(v_updated, '{winner}', to_jsonb('spy'::text), true);
        v_updated := jsonb_set(v_updated, '{winReason}', to_jsonb('انتهت جولات الأسئلة بتعادل ولا يزال هناك جواسيس!'::text), true);
      end if;
    end if;
  elsif coalesce(array_length(v_top_ids, 1), 0) = 1 then
    v_caught_id := v_top_ids[1];
    v_is_spy := v_spies ? v_caught_id;
    if not (v_elim ? v_caught_id) then
      v_elim := v_elim || to_jsonb(v_caught_id);
    end if;
    v_updated := jsonb_set(v_updated, '{eliminatedPlayerIds}', v_elim, true);
    v_updated := jsonb_set(v_updated, '{caughtPlayerId}', to_jsonb(v_caught_id), true);
    v_updated := jsonb_set(v_updated, '{tiedPlayerIds}', '[]'::jsonb, true);
    v_updated := jsonb_set(v_updated, '{tieCount}', '0'::jsonb, true);

    if v_is_spy then
      v_next_status := 'guess';
    else
      delete from public.votes where room_id = p_room_id and round_number = v_round_number;
      select rp.display_name into v_caught_name from public.room_players rp where rp.room_id = p_room_id and rp.user_id::text = v_caught_id;
      select count(*) filter (where v_spies ? rp.user_id::text)::int,
             count(*) filter (where not (v_spies ? rp.user_id::text))::int
        into v_alive_spies, v_alive_citizens
      from public.room_players rp
      where rp.room_id = p_room_id and not (v_elim ? rp.user_id::text);

      v_last_elim := jsonb_build_object(
        'playerId', v_caught_id,
        'playerName', coalesce(v_caught_name, 'لاعب'),
        'role', 'innocent',
        'reason', 'voted_out',
        'round', v_q_round,
        'remainingSpies', v_alive_spies,
        'remainingCitizens', v_alive_citizens,
        'at', now()
      );
      v_updated := jsonb_set(v_updated, '{lastElimination}', v_last_elim, true);

      if v_alive_spies >= v_alive_citizens then
        v_next_status := 'results';
        v_updated := jsonb_set(v_updated, '{winner}', to_jsonb('spy'::text), true);
        v_updated := jsonb_set(v_updated, '{winReason}', to_jsonb(
          case when v_caught_name is not null and length(trim(v_caught_name)) > 0
            then format('تم التصويت على %s (مواطن بريء) — وصل الجواسيس إلى التكافؤ!', v_caught_name)
            else 'تم التصويت خطأً على مواطن بريء ووصل الجواسيس إلى التكافؤ!'
          end
        ), true);
      elsif v_q_round >= v_total_q_rounds then
        v_next_status := 'results';
        v_updated := jsonb_set(v_updated, '{winner}', to_jsonb('spy'::text), true);
        v_updated := jsonb_set(v_updated, '{winReason}', to_jsonb('انتهت جولات الأسئلة ولا يزال هناك جواسيس لم يُكشفوا!'::text), true);
      else
        v_next_status := 'vote_result';
        v_updated := jsonb_set(v_updated, '{currentQuestionRound}', to_jsonb(v_q_round + 1), true);
        v_updated := jsonb_set(v_updated, '{currentAskerIndex}', '0'::jsonb, true);
        v_updated := jsonb_set(v_updated, '{caughtPlayerId}', 'null'::jsonb, true);
      end if;
    end if;
  end if;

  update public.rooms set status = v_next_status, active_round = v_updated where id = p_room_id;
  return jsonb_build_object('status', v_next_status, 'advanced', true, 'votes_count', v_votes_count);
end;
$function$
;
revoke all on function force_tally_votes(uuid) from public;
grant execute on function force_tally_votes(uuid) to authenticated;

CREATE OR REPLACE FUNCTION public.get_friends_lobby_presence(p_current_room_id uuid DEFAULT NULL::uuid)
 RETURNS TABLE(friend_id uuid, lobby_status text, has_pending_invite boolean)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then return; end if;
  if coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) then return; end if;
  if not exists (select 1 from public.profiles where id = v_uid and is_guest = false) then return; end if;

  return query
  with my_friends as (
    select case when f.requester_id = v_uid then f.addressee_id else f.requester_id end as fid
    from public.friendships f
    where f.status = 'accepted'
      and (f.requester_id = v_uid or f.addressee_id = v_uid)
  )
  select
    mf.fid as friend_id,
    case
      when p_current_room_id is not null and exists (
        select 1 from public.room_players rp
        where rp.room_id = p_current_room_id and rp.user_id = mf.fid
      ) then 'in_this_room'
      when exists (
        select 1 from public.room_players rp
        join public.rooms r on r.id = rp.room_id
        where rp.user_id = mf.fid
          and (p_current_room_id is null or rp.room_id <> p_current_room_id)
          and r.status in ('lobby', 'reveal', 'questioning', 'voting', 'tie_vote', 'vote_result', 'guess')
      ) then 'in_other_room'
      when exists (
        select 1 from public.profiles p
        where p.id = mf.fid
          and p.last_seen_at is not null
          and p.last_seen_at > now() - interval '5 minutes'
      ) then 'online'
      else 'offline'
    end as lobby_status,
    case
      when p_current_room_id is not null and exists (
        select 1 from public.room_invites ri
        where ri.room_id = p_current_room_id
          and ri.invitee_id = mf.fid
          and ri.status = 'pending'
          and ri.expires_at > now()
      ) then true
      else false
    end as has_pending_invite
  from my_friends mf;
end;
$function$
;
revoke all on function get_friends_lobby_presence(uuid) from public;
grant execute on function get_friends_lobby_presence(uuid) to authenticated;

CREATE OR REPLACE FUNCTION public.send_room_invite(p_room_id uuid, p_invitee_id uuid, p_game_id text DEFAULT 'spy'::text, p_category_name text DEFAULT 'عشوائي'::text, p_player_count integer DEFAULT 1)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_uid uuid := auth.uid();
  v_room record;
  v_existing record;
  v_new_id uuid;
begin
  if v_uid is null then
    raise exception 'يجب تسجيل الدخول أولاً';
  end if;
  if coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) then
    raise exception 'اربط حسابك بـ Google لإرسال الدعوات';
  end if;
  if v_uid = p_invitee_id then
    raise exception 'لا يمكنك دعوة نفسك';
  end if;

  if not exists (select 1 from public.profiles where id = v_uid and is_guest = false)
     or not exists (select 1 from public.profiles where id = p_invitee_id and is_guest = false) then
    raise exception 'الدعوات متاحة لحسابات Google الموثقة فقط';
  end if;

  if not exists (
    select 1 from public.friendships f
    where f.status = 'accepted'
      and (
        (f.requester_id = v_uid and f.addressee_id = p_invitee_id)
        or (f.requester_id = p_invitee_id and f.addressee_id = v_uid)
      )
  ) then
    raise exception 'يمكنك دعوة الأصدقاء المقبولين فقط';
  end if;

  select id, code, status into v_room
  from public.rooms
  where id = p_room_id;

  if not found or v_room.status <> 'lobby' then
    raise exception 'الغرفة لم تعد متاحة للانضمام';
  end if;

  if exists (
    select 1 from public.room_players rp
    where rp.room_id = p_room_id and rp.user_id = p_invitee_id
  ) then
    raise exception 'اللاعب موجود في الغرفة بالفعل';
  end if;

  select id, expires_at into v_existing
  from public.room_invites
  where room_id = p_room_id
    and invitee_id = p_invitee_id
    and status = 'pending'
  limit 1;

  if found then
    if v_existing.expires_at > now() then
      return jsonb_build_object(
        'ok', true,
        'already_invited', true,
        'invite_id', v_existing.id
      );
    else
      update public.room_invites
      set status = 'expired'
      where id = v_existing.id;
    end if;
  end if;

  insert into public.room_invites (
    room_id, room_code, inviter_id, invitee_id,
    game_id, category_name, player_count, status
  )
  values (
    p_room_id,
    v_room.code,
    v_uid,
    p_invitee_id,
    coalesce(nullif(trim(p_game_id), ''), 'spy'),
    coalesce(nullif(trim(p_category_name), ''), 'عشوائي'),
    greatest(1, coalesce(p_player_count, 1)),
    'pending'
  )
  returning id into v_new_id;

  return jsonb_build_object(
    'ok', true,
    'already_invited', false,
    'invite_id', v_new_id
  );
end;
$function$
;
revoke all on function send_room_invite(uuid,uuid,text,text,integer) from public;
grant execute on function send_room_invite(uuid,uuid,text,text,integer) to authenticated;

CREATE OR REPLACE FUNCTION public.trg_accept_invites_on_room_join()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  update public.room_invites
  set status = 'accepted',
      read_at = coalesce(read_at, now())
  where room_id = new.room_id
    and invitee_id = new.user_id
    and status = 'pending';
  return new;
end;
$function$
;
revoke all on function trg_accept_invites_on_room_join() from public;

CREATE TRIGGER on_room_player_join_accept_invites AFTER INSERT ON public.room_players FOR EACH ROW EXECUTE FUNCTION trg_accept_invites_on_room_join();
