-- ============================================================================
-- Secret Hitler (هتلر السري) — Remove Turn/Decision Timers
-- Keep deadline_at & auto-advance ONLY for transient display phases:
--   vote_result, policy_enacted, chaos
-- Zero edits to Coup or Spy tables/RPCs.
-- ============================================================================

-- 1. Update switch_room_game: stop seeding timerSeconds for secret-hitler
--    and remove any stale timerSeconds key while preserving Spy/Coup settings.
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
    v_next_settings := v_next_settings - 'timerSeconds';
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

-- 2. _sh_phase_deadline always returns NULL (no turn/decision timers in SH)
create or replace function public._sh_phase_deadline(p_room_id uuid)
returns timestamptz
language sql
stable
security definer
set search_path = public
as $$
  select null::timestamptz;
$$;

revoke all on function public._sh_phase_deadline(uuid) from public, anon, authenticated;

-- 3. sh_resolve_timeout handles ONLY transient display auto-advance phases
--    (vote_result, policy_enacted, chaos). Zero auto-voting/nominating/etc.
create or replace function public.sh_resolve_timeout(p_room_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_pub public.sh_public_state%rowtype;
  v_res jsonb;
begin
  if v_uid is null then raise exception 'Not authenticated'; end if;
  if not public.is_room_member(p_room_id) then raise exception 'Not a room member'; end if;

  select * into v_pub from public.sh_public_state where room_id = p_room_id for update;
  if not found then
    return jsonb_build_object('resolved', false, 'reason', 'not_found');
  end if;

  if v_pub.phase not in ('vote_result', 'policy_enacted', 'chaos') then
    return jsonb_build_object('resolved', false, 'phase', v_pub.phase, 'reason', 'not_transient_phase');
  end if;

  if v_pub.deadline_at is null or now() < v_pub.deadline_at then
    return jsonb_build_object('resolved', false, 'reason', 'not_expired');
  end if;

  v_res := public._sh_continue_phase_internal(p_room_id);
  return jsonb_build_object('resolved', true) || v_res;
end;
$$;

revoke all on function public.sh_resolve_timeout(uuid) from public, anon;
grant execute on function public.sh_resolve_timeout(uuid) to authenticated;

-- 4. Clear any existing decision-phase deadlines in live state rows
update public.sh_public_state
set deadline_at = null
where phase not in ('vote_result', 'policy_enacted', 'chaos')
  and deadline_at is not null;
