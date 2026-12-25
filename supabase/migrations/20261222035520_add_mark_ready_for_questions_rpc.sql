create or replace function public.mark_ready_for_questions(p_room_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_is_member boolean;
  v_round jsonb;
  v_ready jsonb;
  v_updated jsonb;
begin
  if v_uid is null then
    raise exception 'Not authenticated';
  end if;

  select exists (
    select 1
    from public.room_players rp
    where rp.room_id = p_room_id
      and rp.user_id = v_uid
  ) into v_is_member;

  if not v_is_member then
    raise exception 'Not a member of this room';
  end if;

  -- Lock the room row for an atomic update (prevents lost updates when players tap simultaneously)
  select r.active_round
    into v_round
  from public.rooms r
  where r.id = p_room_id
  for update;

  if v_round is null then
    raise exception 'No active round';
  end if;

  v_ready := coalesce(v_round -> 'readyForQuestions', '[]'::jsonb);

  if not (v_ready ? v_uid::text) then
    v_ready := v_ready || to_jsonb(v_uid::text);
  end if;

  v_updated := jsonb_set(v_round, '{readyForQuestions}', v_ready, true);

  update public.rooms
  set active_round = v_updated
  where id = p_room_id;

  return v_updated;
end;
$$;

revoke all on function public.mark_ready_for_questions(uuid) from public;
grant execute on function public.mark_ready_for_questions(uuid) to authenticated;
