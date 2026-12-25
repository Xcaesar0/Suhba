-- ============================================================================
-- Batch A & B: Atomic Gameplay RPCs, Hardened RLS, Stats Recording
-- ============================================================================

-- 1. RPC: advance_questioning_turn(p_room_id)
-- Allows ONLY the Host OR the current active Asker to advance the turn atomically.
create or replace function public.advance_questioning_turn(p_room_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_room record;
  v_round jsonb;
  v_turn_order jsonb;
  v_total_players int;
  v_idx int;
  v_q_round int;
  v_total_q_rounds int;
  v_active_asker text;
  v_next_status text;
  v_updated jsonb;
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

  if v_room.status <> 'questioning' or v_room.active_round is null then
    raise exception 'Room is not in questioning phase';
  end if;

  v_round := v_room.active_round;
  v_turn_order := coalesce(v_round -> 'turnOrder', '[]'::jsonb);
  v_total_players := jsonb_array_length(v_turn_order);

  if v_total_players = 0 then
    raise exception 'Empty turn order';
  end if;

  v_idx := coalesce((v_round ->> 'currentAskerIndex')::int, 0);
  v_idx := greatest(0, least(v_idx, v_total_players - 1));
  v_active_asker := v_turn_order ->> v_idx;

  if v_uid <> v_room.host_id and v_uid::text <> v_active_asker then
    raise exception 'Only the host or current active asker can advance the turn';
  end if;

  v_q_round := coalesce((v_round ->> 'currentQuestionRound')::int, 1);
  v_total_q_rounds := coalesce((v_round ->> 'totalQuestionRounds')::int, 1);

  v_idx := v_idx + 1;
  v_next_status := v_room.status;

  if v_idx >= v_total_players then
    if v_q_round < v_total_q_rounds then
      v_idx := 0;
      v_q_round := v_q_round + 1;
    else
      v_idx := v_total_players - 1;
      v_next_status := 'voting';
    end if;
  end if;

  v_updated := jsonb_set(v_round, '{currentAskerIndex}', to_jsonb(v_idx), true);
  v_updated := jsonb_set(v_updated, '{currentQuestionRound}', to_jsonb(v_q_round), true);
  if v_next_status = 'voting' then
    v_updated := jsonb_set(v_updated, '{tiedPlayerIds}', '[]'::jsonb, true);
  end if;

  update public.rooms
  set status = v_next_status,
      active_round = v_updated
  where id = p_room_id;

  return jsonb_build_object('status', v_next_status, 'active_round', v_updated);
end;
$$;

revoke all on function public.advance_questioning_turn(uuid) from public;
grant execute on function public.advance_questioning_turn(uuid) to authenticated;

-- 2. RPC: leave_room(p_room_id)
-- Atomically removes caller; if caller was host, transfers host_id + is_host in ONE transaction,
-- or deletes the room cleanly if no players remain.
create or replace function public.leave_room(p_room_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_room record;
  v_next_host_id uuid;
begin
  if v_uid is null then
    raise exception 'Not authenticated';
  end if;

  select * into v_room
  from public.rooms
  where id = p_room_id
  for update;

  if not found then
    return jsonb_build_object('deleted_room', true, 'new_host_id', null);
  end if;

  delete from public.room_players
  where room_id = p_room_id
    and user_id = v_uid;

  if v_room.host_id = v_uid then
    select rp.user_id into v_next_host_id
    from public.room_players rp
    where rp.room_id = p_room_id
    order by rp.joined_at asc
    limit 1;

    if v_next_host_id is not null then
      update public.room_players
      set is_host = (user_id = v_next_host_id)
      where room_id = p_room_id;

      update public.rooms
      set host_id = v_next_host_id
      where id = p_room_id;

      return jsonb_build_object('deleted_room', false, 'new_host_id', v_next_host_id);
    else
      delete from public.rooms where id = p_room_id;
      return jsonb_build_object('deleted_room', true, 'new_host_id', null);
    end if;
  end if;

  return jsonb_build_object('deleted_room', false, 'new_host_id', v_room.host_id);
end;
$$;

revoke all on function public.leave_room(uuid) from public;
grant execute on function public.leave_room(uuid) to authenticated;

-- 3. Lock down room_players RLS
-- 3a. Prevent kicked players from bypassing the blocklist via direct API insert
drop policy if exists "room_players_insert_self" on public.room_players;
create policy "room_players_insert_self"
  on public.room_players for insert
  to authenticated
  with check (
    auth.uid() = user_id
    and not exists (
      select 1
      from public.rooms r
      where r.id = room_id
        and auth.uid() = any(r.kicked_user_ids)
    )
  );

-- 3b. Prevent non-hosts from self-promoting is_host = true
drop policy if exists "room_players_update_self_or_host" on public.room_players;
create policy "room_players_update_self_or_host"
  on public.room_players for update
  to authenticated
  using (
    auth.uid() = user_id
    or exists (
      select 1 from public.rooms r
      where r.id = room_id and r.host_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.rooms r
      where r.id = room_id and r.host_id = auth.uid()
    )
    or (
      auth.uid() = user_id
      and is_host = false
    )
  );

-- 4. RPC + Trigger: record_spy_round_results(p_room_id)
-- Automatically increments profiles.games_played (+1) and profiles.wins (+1 for winners)
-- for non-guest players when a Spy round transitions to 'results' (idempotent via statsRecorded).
create or replace function public.record_spy_round_results(p_room_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_room record;
  v_round jsonb;
  v_winner text;
  v_spy_ids jsonb;
begin
  select * into v_room
  from public.rooms
  where id = p_room_id
  for update;

  if not found or v_room.status <> 'results' or v_room.active_round is null then
    return false;
  end if;

  v_round := v_room.active_round;
  if coalesce((v_round ->> 'statsRecorded')::boolean, false) then
    return false;
  end if;

  v_winner := v_round ->> 'winner';
  v_spy_ids := coalesce(v_round -> 'spyIds', '[]'::jsonb);

  if v_winner not in ('spy', 'citizens') then
    return false;
  end if;

  -- Increment games_played and wins atomically for all non-guest room players
  update public.profiles p
  set games_played = p.games_played + 1,
      wins = p.wins + case
        when v_winner = 'spy' and (v_spy_ids ? p.id::text) then 1
        when v_winner = 'citizens' and not (v_spy_ids ? p.id::text) then 1
        else 0
      end
  where p.is_guest = false
    and exists (
      select 1 from public.room_players rp
      where rp.room_id = p_room_id
        and rp.user_id = p.id
    );

  update public.rooms
  set active_round = jsonb_set(v_round, '{statsRecorded}', 'true'::jsonb, true)
  where id = p_room_id;

  return true;
end;
$$;

revoke all on function public.record_spy_round_results(uuid) from public;
grant execute on function public.record_spy_round_results(uuid) to authenticated;

create or replace function public.trg_record_spy_results()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status = 'results'
     and (old.status is distinct from 'results')
     and new.active_round is not null
     and not coalesce((new.active_round ->> 'statsRecorded')::boolean, false) then
    perform public.record_spy_round_results(new.id);
  end if;
  return new;
end;
$$;

drop trigger if exists on_room_results_record_stats on public.rooms;
create trigger on_room_results_record_stats
  after update of status on public.rooms
  for each row execute function public.trg_record_spy_results();
