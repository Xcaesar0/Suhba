create or replace function public.transfer_host(p_room_id uuid, p_new_host_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_room record;
  v_target_exists boolean;
begin
  if v_uid is null then
    raise exception 'Not authenticated';
  end if;

  select * into v_room
  from public.rooms
  where id = p_room_id
  for update;

  if not found then
    raise exception 'Room not found';
  end if;

  if v_room.host_id <> v_uid then
    raise exception 'Only the current host can transfer host status';
  end if;

  if p_new_host_id = v_uid then
    return jsonb_build_object('ok', true, 'new_host_id', v_uid);
  end if;

  select exists (
    select 1
    from public.room_players rp
    where rp.room_id = p_room_id
      and rp.user_id = p_new_host_id
  ) into v_target_exists;

  if not v_target_exists then
    raise exception 'Target player is not in this room';
  end if;

  update public.room_players
  set is_host = (user_id = p_new_host_id)
  where room_id = p_room_id;

  update public.rooms
  set host_id = p_new_host_id
  where id = p_room_id;

  return jsonb_build_object('ok', true, 'new_host_id', p_new_host_id);
end;
$$;

revoke all on function public.transfer_host(uuid, uuid) from public;
grant execute on function public.transfer_host(uuid, uuid) to authenticated;
