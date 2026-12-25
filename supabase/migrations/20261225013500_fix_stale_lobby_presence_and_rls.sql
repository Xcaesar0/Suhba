-- Fix stuck "مشغول" (in_other_room) friend presence, RLS self-equality typo,
-- auto-cleanup of stale lobby memberships in join_room, and one-time cleanup
-- of abandoned lobby rooms older than 2 hours.

-- 1. Staleness cutoff in public.get_friends_lobby_presence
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
          and (
            (r.status = 'lobby' and coalesce(r.updated_at, r.created_at) > now() - interval '30 minutes')
            or (
              r.status in ('reveal', 'questioning', 'voting', 'tie_vote', 'vote_result', 'guess')
              and coalesce(r.updated_at, r.created_at) > now() - interval '2 hours'
            )
          )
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
$function$;

revoke all on function public.get_friends_lobby_presence(uuid) from public;
grant execute on function public.get_friends_lobby_presence(uuid) to authenticated;

-- 2. Fix RLS typo in room_invites_insert_friend (rp.room_id = rp.room_id -> rp.room_id = room_invites.room_id)
alter policy room_invites_insert_friend on public.room_invites
with check (
  (auth.uid() = inviter_id)
  and (inviter_id <> invitee_id)
  and (status = 'pending'::text)
  and (coalesce(((auth.jwt() ->> 'is_anonymous'::text))::boolean, false) is false)
  and (exists (
    select 1 from public.profiles p
    where (p.id = room_invites.inviter_id) and (p.is_guest = false)
  ))
  and (exists (
    select 1 from public.profiles p
    where (p.id = room_invites.invitee_id) and (p.is_guest = false)
  ))
  and (exists (
    select 1 from public.friendships f
    where (f.status = 'accepted'::text)
      and (
        ((f.requester_id = room_invites.inviter_id) and (f.addressee_id = room_invites.invitee_id))
        or ((f.requester_id = room_invites.invitee_id) and (f.addressee_id = room_invites.inviter_id))
      )
  ))
  and (exists (
    select 1 from public.rooms r
    where (r.id = room_invites.room_id) and (r.status = 'lobby'::text)
  ))
  and (not (exists (
    select 1 from public.room_players rp
    where (rp.room_id = room_invites.room_id) and (rp.user_id = room_invites.invitee_id)
  )))
);

-- 3. Auto-leave caller's stale lobbies (>30 min) inside public.join_room
CREATE OR REPLACE FUNCTION public.join_room(p_code text, p_display_name text DEFAULT NULL::text, p_avatar_url text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_uid uuid := auth.uid();
  v_room public.rooms%rowtype;
  v_p public.profiles%rowtype;
  v_member boolean;
  v_n int;
begin
  if v_uid is null then raise exception 'يجب تسجيل الدخول أولاً'; end if;

  select * into v_room from public.rooms
  where code = regexp_replace(coalesce(p_code, ''), '\D', '', 'g')
  for update;
  if not found then raise exception 'لم يتم العثور على الغرفة'; end if;
  if v_uid = any(v_room.kicked_user_ids) then raise exception 'لا يمكنك الانضمام إلى هذه الغرفة'; end if;

  -- Clean up caller's stale room_players rows in other abandoned lobby rooms
  delete from public.room_players rp
  using public.rooms r
  where rp.room_id = r.id
    and rp.user_id = v_uid
    and rp.room_id <> v_room.id
    and r.status = 'lobby'
    and coalesce(r.updated_at, r.created_at) <= now() - interval '30 minutes';

  select exists (
    select 1 from public.room_players where room_id = v_room.id and user_id = v_uid
  ) into v_member;

  -- Existing members may reconnect in any phase
  if not v_member then
    if v_room.status <> 'lobby' then raise exception 'لا يمكن الانضمام أثناء جولة نشطة'; end if;
    select count(*) into v_n from public.room_players where room_id = v_room.id;
    if v_n >= 10 then raise exception 'الغرفة ممتلئة'; end if;

    select * into v_p from public.profiles where id = v_uid;
    insert into public.room_players (room_id, user_id, display_name, avatar_url, is_host)
    values (
      v_room.id,
      v_uid,
      coalesce(nullif(left(trim(p_display_name), 40), ''), nullif(v_p.display_name, ''), 'لاعب'),
      coalesce(p_avatar_url, v_p.avatar_url),
      v_room.host_id = v_uid
    );
  end if;

  return jsonb_build_object('ok', true, 'already_member', v_member, 'room', to_jsonb(v_room));
end $function$;

revoke all on function public.join_room(text, text, text) from public, anon;
grant execute on function public.join_room(text, text, text) to authenticated;

-- 4. One-time cleanup of abandoned lobby rooms older than 2 hours (cascades room_players)
delete from public.rooms
where status = 'lobby'
  and coalesce(updated_at, created_at) < now() - interval '2 hours';
