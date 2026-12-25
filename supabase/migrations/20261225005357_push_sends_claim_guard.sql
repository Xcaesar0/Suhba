-- Private send log plus a single authorization/rate-limit gate for the send-push Edge Function.
set local lock_timeout = '3s';

create table public.push_sends (
  id bigint generated always as identity primary key,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('room_invite', 'friend_request')),
  ref_id uuid not null,
  created_at timestamptz not null default now(),
  unique (kind, ref_id)
);
create index idx_push_sends_sender on public.push_sends (sender_id, created_at desc);
create index idx_push_sends_recipient on public.push_sends (recipient_id);

-- Server-only: RLS on, no policies, no client grants
alter table public.push_sends enable row level security;
revoke all on public.push_sends from public, anon, authenticated;

create function public.claim_push_send(p_sender_id uuid, p_is_anonymous boolean, p_kind text, p_ref_id uuid)
returns jsonb language plpgsql security definer set search_path = public as $f$
declare
  v_recipient uuid;
  v_active boolean;
  v_game text;
  v_code text;
  v_body text;
  v_url text;
begin
  if coalesce(p_is_anonymous, true)
     or not exists (select 1 from public.profiles where id = p_sender_id and is_guest = false) then
    return jsonb_build_object('allow', false, 'status', 403, 'reason', 'guest_not_allowed');
  end if;

  if p_kind = 'room_invite' then
    select i.invitee_id,
           i.status = 'pending' and i.expires_at > now() and r.status = 'lobby',
           r.game_id,
           r.code
      into v_recipient, v_active, v_game, v_code
    from public.room_invites i
    join public.rooms r on r.id = i.room_id
    where i.id = p_ref_id and i.inviter_id = p_sender_id;
    v_body := format('صديقك يدعوك للعب %s الآن!',
      case v_game when 'coup' then 'الانقلاب' when 'spy' then 'الجاسوس' else 'صحبة' end);
    v_url := '/lobby?code=' || v_code;
  elsif p_kind = 'friend_request' then
    select f.addressee_id, f.status = 'pending'
      into v_recipient, v_active
    from public.friendships f
    where f.id = p_ref_id and f.requester_id = p_sender_id;
    v_body := 'وصلك طلب صداقة جديد في صحبة';
    v_url := '/profile/friends';
  else
    return jsonb_build_object('allow', false, 'status', 400, 'reason', 'invalid_type');
  end if;

  -- Same answer for "does not exist" and "not yours"
  if v_recipient is null then
    return jsonb_build_object('allow', false, 'status', 403, 'reason', 'not_sender');
  end if;
  if not v_active then
    return jsonb_build_object('allow', false, 'status', 200, 'reason', 'inactive');
  end if;
  if exists (select 1 from public.profiles where id = v_recipient and notif_invites = false) then
    return jsonb_build_object('allow', false, 'status', 200, 'reason', 'invites_disabled');
  end if;

  -- Serialize per sender so parallel calls cannot slip past the limits
  perform pg_advisory_xact_lock(hashtextextended('push_sends:' || p_sender_id::text, 0));

  if exists (select 1 from public.push_sends where kind = p_kind and ref_id = p_ref_id)
     or (p_kind = 'friend_request' and exists (
       select 1 from public.push_sends
       where sender_id = p_sender_id
         and recipient_id = v_recipient
         and kind = p_kind
         and created_at > now() - interval '1 hour'
     )) then
    return jsonb_build_object('allow', false, 'status', 200, 'reason', 'duplicate');
  end if;

  if (
    select count(*) from public.push_sends
    where sender_id = p_sender_id and created_at > now() - interval '1 minute'
  ) >= 10 then
    return jsonb_build_object('allow', false, 'status', 429, 'reason', 'rate_limited');
  end if;

  insert into public.push_sends (sender_id, recipient_id, kind, ref_id)
  values (p_sender_id, v_recipient, p_kind, p_ref_id);

  return jsonb_build_object(
    'allow', true,
    'recipient_id', v_recipient,
    'title', 'صحبة',
    'body', v_body,
    'url', v_url,
    'tag', 'suhbav1-' || p_kind || '-' || p_ref_id
  );
end $f$;

revoke all on function public.claim_push_send(uuid, boolean, text, uuid) from public, anon, authenticated;
grant execute on function public.claim_push_send(uuid, boolean, text, uuid) to service_role;
