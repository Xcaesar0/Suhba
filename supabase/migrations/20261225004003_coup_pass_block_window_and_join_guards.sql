-- #3 shared pass resolution, #4 target block window after a failed challenge, #5 join/start guards.
-- Existing functions are patched in place; every patch aborts the whole migration if its anchor is not found exactly once.
set local lock_timeout = '3s';

create function public._coup_register_pass(p_room_id uuid, p_user_id uuid)
returns jsonb language plpgsql security definer set search_path = public as $f$
declare
  v_pub public.coup_public_state%rowtype;
  v_blk jsonb;
  v_subject uuid;
  v_passed uuid[];
  v_need int;
  v_have int;
begin
  select * into v_pub from public.coup_public_state where room_id = p_room_id for update;
  if not found or v_pub.phase <> 'response_window' then
    raise exception 'Not in response_window phase';
  end if;

  v_blk := v_pub.pending_block;
  v_subject := coalesce(v_blk ->> 'blockerId', v_pub.pending_action ->> 'actorId')::uuid;
  v_passed := v_pub.passed_user_ids;
  if not (p_user_id = any(v_passed)) then
    v_passed := array_append(v_passed, p_user_id);
  end if;

  select count(*)::int,
         count(*) filter (where (e ->> 'userId')::uuid = any(v_passed))::int
    into v_need, v_have
  from jsonb_array_elements(v_pub.public_players) e
  where not coalesce((e ->> 'isEliminated')::boolean, false)
    and (e ->> 'userId')::uuid <> v_subject;

  if v_have < v_need then
    update public.coup_public_state
    set passed_user_ids = v_passed,
        state_version = state_version + 1
    where room_id = p_room_id;
    return jsonb_build_object('ok', true, 'outcome', 'passed');
  end if;

  if v_blk is not null then
    -- Block stands: original action is cancelled (assassination coins stay spent)
    update public.coup_public_state
    set last_log = jsonb_build_object(
      'text', format('تم صد الفعل بواسطة %s', public._coup_get_player_name(v_pub.public_players, v_subject)),
      'type', 'block_success',
      'at', now()
    )
    where room_id = p_room_id;
    perform public._coup_advance_turn(p_room_id);
    return jsonb_build_object('ok', true, 'outcome', 'block_succeeded');
  end if;

  perform public._coup_execute_action(p_room_id);
  return jsonb_build_object('ok', true, 'outcome', 'action_executed');
end $f$;

create function public._coup_resume_after_swap(p_room_id uuid)
returns text language plpgsql security definer set search_path = public as $f$
declare
  v_pub public.coup_public_state%rowtype;
  v_act jsonb;
  v_target uuid;
  v_actor uuid;
  v_t jsonb;
  v_set jsonb;
  v_sec int;
  v_dl timestamptz;
  v_others uuid[];
begin
  select * into v_pub from public.coup_public_state where room_id = p_room_id for update;
  v_act := v_pub.pending_action;

  if v_act ->> 'type' in ('assassinate', 'steal')
     and coalesce((v_act ->> 'challengeResolved')::boolean, false)
     and not coalesce((v_act ->> 'blockWaived')::boolean, false) then
    v_target := (v_act ->> 'targetId')::uuid;
    v_actor := (v_act ->> 'actorId')::uuid;
    v_t := public._coup_get_player_obj(v_pub.public_players, v_target);

    if v_t is not null and not coalesce((v_t ->> 'isEliminated')::boolean, false) then
      select settings into v_set from public.rooms where id = p_room_id;
      if jsonb_typeof(v_set -> 'responseTimeoutSec') = 'number' then
        v_sec := (v_set ->> 'responseTimeoutSec')::int;
        if v_sec in (15, 20, 30) then
          v_dl := now() + make_interval(secs => v_sec);
        end if;
      end if;

      -- Everyone except the target counts as passed, so only the target can respond
      select coalesce(array_agg((e ->> 'userId')::uuid), '{}') into v_others
      from jsonb_array_elements(v_pub.public_players) e
      where not coalesce((e ->> 'isEliminated')::boolean, false)
        and (e ->> 'userId')::uuid not in (v_actor, v_target);

      update public.coup_public_state
      set phase = 'response_window',
          pending_block = null,
          passed_user_ids = v_others,
          card_swap_target = null,
          deadline_at = v_dl,
          state_version = state_version + 1,
          last_log = jsonb_build_object(
            'text', format('بانتظار رد %s: صد أو تمرير', v_t ->> 'displayName'),
            'type', 'block_window',
            'at', now()
          )
      where room_id = p_room_id;
      return 'block_window';
    end if;
  end if;

  perform public._coup_execute_action(p_room_id);
  return 'action_executed_after_swap';
end $f$;

-- Internal helpers: never callable by clients
revoke all on function public._coup_register_pass(uuid, uuid) from public, anon, authenticated;
revoke all on function public._coup_resume_after_swap(uuid) from public, anon, authenticated;

create function pg_temp.patch(p_name text, p_old text, p_new text) returns void language plpgsql as $f$
declare d text;
begin
  select pg_get_functiondef(oid) into strict d from pg_proc
  where pronamespace = 'public'::regnamespace and proname = p_name;
  if (length(d) - length(replace(d, p_old, ''))) / length(p_old) <> 1 then
    raise exception 'anchor mismatch in %: %', p_name, left(p_old, 60);
  end if;
  execute replace(d, p_old, p_new);
end $f$;

create function pg_temp.patch_range(p_name text, p_from text, p_to text, p_new text) returns void language plpgsql as $f$
declare d text; a int; b int;
begin
  select pg_get_functiondef(oid) into strict d from pg_proc
  where pronamespace = 'public'::regnamespace and proname = p_name;
  a := strpos(d, p_from);
  b := strpos(d, p_to);
  if a = 0 or b <= a then raise exception 'range mismatch in %', p_name; end if;
  execute left(d, a - 1) || p_new || substr(d, b);
end $f$;

select pg_temp.patch_range('coup_respond', E'  -- PASS\n', E'  -- BLOCK\n', E'  -- PASS\n  if p_decision = ''pass'' then\n    return public._coup_register_pass(p_room_id, v_uid);\n  end if;\n\n');
select pg_temp.patch('coup_respond', E'  -- CHALLENGE\n', E'  -- CHALLENGE\n  if v_blk is null and coalesce((v_act ->> ''challengeResolved'')::boolean, false) then\n    raise exception ''This action has already been challenged'';\n  end if;\n');
select pg_temp.patch('coup_respond', E'set phase = ''lose_influence'',\n        passed_user_ids', E'set phase = ''lose_influence'',\n        pending_action = case when v_blk is null then v_act || jsonb_build_object(''challengeResolved'', true, ''blockWaived'', coalesce(v_target_id = any(v_pub.passed_user_ids), false)) else v_act end,\n        passed_user_ids');
select pg_temp.patch('coup_draw_replacement', E'    perform public._coup_execute_action(p_room_id);\n    return jsonb_build_object(''ok'', true, ''outcome'', ''action_executed_after_swap'');', E'    return jsonb_build_object(''ok'', true, ''outcome'', public._coup_resume_after_swap(p_room_id));');
select pg_temp.patch('coup_resolve_timeout', E'      perform public._coup_execute_action(p_room_id);\n    else\n', E'      perform public._coup_resume_after_swap(p_room_id);\n    else\n');
select pg_temp.patch_range('force_coup_skip_disconnected', E'  if v_pub.phase = ''response_window'' then', E'  if v_pub.phase = ''action_select''', E'  if v_pub.phase = ''response_window'' then\n    if p_target_user_id = coalesce(v_pub.pending_block ->> ''blockerId'', v_pub.pending_action ->> ''actorId'')::uuid\n       or coalesce((public._coup_get_player_obj(v_pub.public_players, p_target_user_id) ->> ''isEliminated'')::boolean, true) then\n      return jsonb_build_object(''ok'', true, ''action'', ''noop'');\n    end if;\n    return public._coup_register_pass(p_room_id, p_target_user_id) || jsonb_build_object(''action'', ''force_passed'');\n  end if;\n\n');
select pg_temp.patch('start_coup_round', E'  if v_room.game_id <> ''coup''', E'  if v_room.status not in (''lobby'', ''results'') then raise exception ''Coup round already in progress''; end if;\n  if v_room.game_id <> ''coup''');

drop function pg_temp.patch(text, text, text);
drop function pg_temp.patch_range(text, text, text, text);

create function public.join_room(p_code text, p_display_name text default null, p_avatar_url text default null)
returns jsonb language plpgsql security definer set search_path = public as $f$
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
end $f$;

revoke all on function public.join_room(text, text, text) from public, anon;
grant execute on function public.join_room(text, text, text) to authenticated;

-- Direct inserts: lobby only, not kicked, max 10, and is_host only for the room's real host (createRoom needs it)
alter policy room_players_insert_self on public.room_players
with check (
  auth.uid() = user_id
  and exists (
    select 1 from public.rooms r
    where r.id = room_players.room_id
      and r.status = 'lobby'
      and not (auth.uid() = any(r.kicked_user_ids))
      and (room_players.is_host = false or r.host_id = auth.uid())
  )
  and (
    select count(*) from public.room_players rp
    where rp.room_id = room_players.room_id and rp.user_id <> auth.uid()
  ) < 10
);
