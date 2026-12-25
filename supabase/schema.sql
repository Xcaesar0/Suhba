


SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;


COMMENT ON SCHEMA "public" IS 'standard public schema';



CREATE EXTENSION IF NOT EXISTS "pg_stat_statements" WITH SCHEMA "extensions";






CREATE EXTENSION IF NOT EXISTS "pgcrypto" WITH SCHEMA "extensions";






CREATE EXTENSION IF NOT EXISTS "supabase_vault" WITH SCHEMA "vault";






CREATE EXTENSION IF NOT EXISTS "uuid-ossp" WITH SCHEMA "extensions";






CREATE OR REPLACE FUNCTION "public"."_coup_advance_turn"("p_room_id" "uuid") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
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


ALTER FUNCTION "public"."_coup_advance_turn"("p_room_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."_coup_build_deck"("p_player_count" integer) RETURNS "text"[]
    LANGUAGE "plpgsql"
    AS $$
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


ALTER FUNCTION "public"."_coup_build_deck"("p_player_count" integer) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."_coup_deck_copies"("p_player_count" integer) RETURNS integer
    LANGUAGE "sql" IMMUTABLE
    AS $$
  select case
    when p_player_count <= 6 then 3
    when p_player_count <= 8 then 4
    else 5
  end;
$$;


ALTER FUNCTION "public"."_coup_deck_copies"("p_player_count" integer) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."_coup_execute_action"("p_room_id" "uuid") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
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


ALTER FUNCTION "public"."_coup_execute_action"("p_room_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."_coup_finish_if_winner"("p_room_id" "uuid") RETURNS boolean
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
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


ALTER FUNCTION "public"."_coup_finish_if_winner"("p_room_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."_coup_get_player_name"("p_players" "jsonb", "p_user_id" "uuid") RETURNS "text"
    LANGUAGE "sql" IMMUTABLE
    AS $$
  select coalesce(
    (select elem ->> 'displayName'
     from jsonb_array_elements(coalesce(p_players, '[]'::jsonb)) as elem
     where elem ->> 'userId' = p_user_id::text
     limit 1),
    'لاعب'
  );
$$;


ALTER FUNCTION "public"."_coup_get_player_name"("p_players" "jsonb", "p_user_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."_coup_get_player_obj"("p_players" "jsonb", "p_user_id" "uuid") RETURNS "jsonb"
    LANGUAGE "sql" IMMUTABLE
    AS $$
  select elem
  from jsonb_array_elements(coalesce(p_players, '[]'::jsonb)) as elem
  where elem ->> 'userId' = p_user_id::text
  limit 1;
$$;


ALTER FUNCTION "public"."_coup_get_player_obj"("p_players" "jsonb", "p_user_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."_coup_hand_array"("p_hands" "jsonb", "p_user_id" "uuid") RETURNS "text"[]
    LANGUAGE "sql" IMMUTABLE
    AS $$
  select coalesce(
    array(
      select jsonb_array_elements_text(coalesce(p_hands -> (p_user_id::text), '[]'::jsonb))
    ),
    '{}'::text[]
  );
$$;


ALTER FUNCTION "public"."_coup_hand_array"("p_hands" "jsonb", "p_user_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."_coup_patch_player"("p_players" "jsonb", "p_user_id" "uuid", "p_patch" "jsonb") RETURNS "jsonb"
    LANGUAGE "sql" IMMUTABLE
    AS $$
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


ALTER FUNCTION "public"."_coup_patch_player"("p_players" "jsonb", "p_user_id" "uuid", "p_patch" "jsonb") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."_coup_register_pass"("p_room_id" "uuid", "p_user_id" "uuid") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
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
end $$;


ALTER FUNCTION "public"."_coup_register_pass"("p_room_id" "uuid", "p_user_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."_coup_resume_after_swap"("p_room_id" "uuid") RETURNS "text"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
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
end $$;


ALTER FUNCTION "public"."_coup_resume_after_swap"("p_room_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."_coup_role_label"("p_role" "text") RETURNS "text"
    LANGUAGE "sql" IMMUTABLE
    AS $$
  select case p_role
    when 'duke' then 'الدوق'
    when 'assassin' then 'القاتل'
    when 'captain' then 'كابتن'
    when 'ambassador' then 'السفير'
    when 'contessa' then 'الكونتيسة'
    else p_role
  end;
$$;


ALTER FUNCTION "public"."_coup_role_label"("p_role" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."_coup_shuffle"("p_arr" "text"[]) RETURNS "text"[]
    LANGUAGE "plpgsql"
    AS $$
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


ALTER FUNCTION "public"."_coup_shuffle"("p_arr" "text"[]) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."advance_questioning_turn"("p_room_id" "uuid") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
declare
  v_uid uuid := auth.uid();
  v_room record;
  v_round jsonb;
  v_elim jsonb;
  v_alive_order jsonb;
  v_total_alive int;
  v_idx int;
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
  v_elim := coalesce(v_round -> 'eliminatedPlayerIds', '[]'::jsonb);

  select coalesce(jsonb_agg(elem order by ord), '[]'::jsonb)
    into v_alive_order
  from jsonb_array_elements_text(coalesce(v_round -> 'turnOrder', '[]'::jsonb)) with ordinality as t(elem, ord)
  where not (v_elim ? elem)
    and exists (
      select 1 from public.room_players rp
      where rp.room_id = p_room_id
        and rp.user_id::text = elem
    );

  v_total_alive := jsonb_array_length(v_alive_order);
  if v_total_alive = 0 then
    raise exception 'No alive players in turn order';
  end if;

  v_idx := coalesce((v_round ->> 'currentAskerIndex')::int, 0);
  v_idx := greatest(0, least(v_idx, v_total_alive - 1));
  v_active_asker := v_alive_order ->> v_idx;

  if v_uid <> v_room.host_id and v_uid::text <> v_active_asker then
    raise exception 'Only the host or current active asker can advance the turn';
  end if;

  v_idx := v_idx + 1;
  v_next_status := v_room.status;

  if v_idx >= v_total_alive then
    v_idx := v_total_alive - 1;
    v_next_status := 'voting';
  end if;

  v_updated := jsonb_set(v_round, '{currentAskerIndex}', to_jsonb(v_idx), true);
  if v_next_status = 'voting' then
    v_updated := jsonb_set(v_updated, '{tiedPlayerIds}', '[]'::jsonb, true);
    v_updated := jsonb_set(v_updated, '{tieCount}', '0'::jsonb, true);
  end if;

  update public.rooms
  set status = v_next_status,
      active_round = v_updated
  where id = p_room_id;

  return jsonb_build_object('status', v_next_status, 'active_round', v_updated);
end;
$$;


ALTER FUNCTION "public"."advance_questioning_turn"("p_room_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."cast_vote_and_maybe_advance"("p_room_id" "uuid", "p_target_id" "uuid") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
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
  v_is_member boolean;
  v_target_member boolean;
  v_total_voters int;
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
  v_advanced boolean := false;
  v_last_elim jsonb;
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

  if p_target_id = v_uid then
    raise exception 'Cannot vote for yourself';
  end if;

  select exists (
    select 1
    from public.room_players rp
    where rp.room_id = p_room_id
      and rp.user_id = p_target_id
  ) into v_target_member;

  if not v_target_member then
    raise exception 'Target player is not in this room';
  end if;

  select *
    into v_room
  from public.rooms r
  where r.id = p_room_id
  for update;

  if not found or v_room.active_round is null then
    raise exception 'No active round';
  end if;

  if v_room.status not in ('voting', 'tie_vote') then
    raise exception 'Room is not in voting phase';
  end if;

  v_round := v_room.active_round;
  v_elim := coalesce(v_round -> 'eliminatedPlayerIds', '[]'::jsonb);
  v_spies := coalesce(v_round -> 'spyIds', '[]'::jsonb);

  if v_elim ? v_uid::text then
    raise exception 'Eliminated players cannot vote';
  end if;

  if v_elim ? p_target_id::text then
    raise exception 'Cannot vote for an eliminated player';
  end if;

  v_is_tie := (v_room.status = 'tie_vote');
  v_tie_count := coalesce((v_round ->> 'tieCount')::int, 0);
  v_round_number := coalesce((v_round ->> 'roundNumber')::int, 1);
  v_q_round := coalesce((v_round ->> 'currentQuestionRound')::int, 1);
  v_total_q_rounds := coalesce((v_round ->> 'totalQuestionRounds')::int, 1);

  if v_is_tie then
    if not (coalesce(v_round -> 'tiedPlayerIds', '[]'::jsonb) ? p_target_id::text) then
      raise exception 'Target player is not among tied players';
    end if;
  end if;

  insert into public.votes (room_id, round_number, voter_id, target_id, is_tie_revote)
  values (p_room_id, v_round_number, v_uid, p_target_id, v_is_tie)
  on conflict (room_id, round_number, voter_id, is_tie_revote)
  do update set target_id = excluded.target_id;

  select count(*)::int
    into v_total_voters
  from public.room_players rp
  where rp.room_id = p_room_id
    and not (v_elim ? rp.user_id::text);

  select count(distinct v.voter_id)::int
    into v_votes_count
  from public.votes v
  join public.room_players rp
    on rp.room_id = v.room_id
   and rp.user_id = v.voter_id
  where v.room_id = p_room_id
    and v.round_number = v_round_number
    and v.is_tie_revote = v_is_tie
    and not (v_elim ? v.voter_id::text);

  v_next_status := v_room.status;
  v_updated := v_round;

  if v_total_voters > 0 and v_votes_count >= v_total_voters then
    with tally as (
      select v.target_id::text as pid, count(*)::int as cnt
      from public.votes v
      join public.room_players rp
        on rp.room_id = v.room_id
       and rp.user_id = v.voter_id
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
      join public.room_players rp
        on rp.room_id = v.room_id
       and rp.user_id = v.voter_id
      where v.room_id = p_room_id
        and v.round_number = v_round_number
        and v.is_tie_revote = v_is_tie
        and not (v_elim ? v.voter_id::text)
        and not (v_elim ? v.target_id::text)
      group by v.target_id
    )
    select array_agg(pid order by pid)
      into v_top_ids
    from tally
    where cnt = v_max_votes;

    if coalesce(array_length(v_top_ids, 1), 0) > 1 then
      if v_tie_count < 1 then
        v_next_status := 'tie_vote';
        v_updated := jsonb_set(v_updated, '{tiedPlayerIds}', to_jsonb(v_top_ids), true);
        v_updated := jsonb_set(v_updated, '{tieCount}', to_jsonb(v_tie_count + 1), true);
        delete from public.votes
        where room_id = p_room_id
          and round_number = v_round_number
          and is_tie_revote = true;
      else
        delete from public.votes
        where room_id = p_room_id
          and round_number = v_round_number;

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
          v_updated := jsonb_set(
            v_updated,
            '{winReason}',
            to_jsonb('انتهت جولات الأسئلة بتعادل ولا يزال هناك جواسيس!'::text),
            true
          );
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
        delete from public.votes
        where room_id = p_room_id
          and round_number = v_round_number;

        select rp.display_name
          into v_caught_name
        from public.room_players rp
        where rp.room_id = p_room_id
          and rp.user_id::text = v_caught_id;

        select count(*) filter (where v_spies ? rp.user_id::text)::int,
               count(*) filter (where not (v_spies ? rp.user_id::text))::int
          into v_alive_spies, v_alive_citizens
        from public.room_players rp
        where rp.room_id = p_room_id
          and not (v_elim ? rp.user_id::text);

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
          v_updated := jsonb_set(
            v_updated,
            '{winReason}',
            to_jsonb(
              case
                when v_caught_name is not null and length(trim(v_caught_name)) > 0
                  then format('تم التصويت على %s (مواطن بريء) — وصل الجواسيس إلى التكافؤ!', v_caught_name)
                else 'تم التصويت خطأً على مواطن بريء ووصل الجواسيس إلى التكافؤ!'
              end
            ),
            true
          );
        elsif v_q_round >= v_total_q_rounds then
          v_next_status := 'results';
          v_updated := jsonb_set(v_updated, '{winner}', to_jsonb('spy'::text), true);
          v_updated := jsonb_set(
            v_updated,
            '{winReason}',
            to_jsonb('انتهت جولات الأسئلة ولا يزال هناك جواسيس لم يُكشفوا!'::text),
            true
          );
        else
          v_next_status := 'vote_result';
          v_updated := jsonb_set(v_updated, '{currentQuestionRound}', to_jsonb(v_q_round + 1), true);
          v_updated := jsonb_set(v_updated, '{currentAskerIndex}', '0'::jsonb, true);
          v_updated := jsonb_set(v_updated, '{caughtPlayerId}', 'null'::jsonb, true);
        end if;
      end if;
    end if;

    update public.rooms
    set status = v_next_status,
        active_round = v_updated
    where id = p_room_id;

    v_advanced := true;
  end if;

  return jsonb_build_object(
    'status', v_next_status,
    'advanced', v_advanced,
    'votes_count', v_votes_count,
    'total_voters', v_total_voters
  );
end;
$$;


ALTER FUNCTION "public"."cast_vote_and_maybe_advance"("p_room_id" "uuid", "p_target_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."claim_push_send"("p_sender_id" "uuid", "p_is_anonymous" boolean, "p_kind" "text", "p_ref_id" "uuid") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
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
end $$;


ALTER FUNCTION "public"."claim_push_send"("p_sender_id" "uuid", "p_is_anonymous" boolean, "p_kind" "text", "p_ref_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."continue_after_vote_result"("p_room_id" "uuid") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
declare
  v_uid uuid := auth.uid();
  v_room record;
begin
  if v_uid is null then
    raise exception 'Not authenticated';
  end if;

  select *
    into v_room
  from public.rooms r
  where r.id = p_room_id
  for update;

  if not found then
    raise exception 'Room not found';
  end if;

  if v_uid <> v_room.host_id then
    raise exception 'Only the host can continue to the next round';
  end if;

  if v_room.status <> 'vote_result' then
    return jsonb_build_object('status', v_room.status);
  end if;

  update public.rooms
  set status = 'questioning'
  where id = p_room_id;

  return jsonb_build_object('status', 'questioning');
end;
$$;


ALTER FUNCTION "public"."continue_after_vote_result"("p_room_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."coup_confirm_exchange"("p_room_id" "uuid", "p_keep_indices" integer[]) RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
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


ALTER FUNCTION "public"."coup_confirm_exchange"("p_room_id" "uuid", "p_keep_indices" integer[]) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."coup_declare_action"("p_room_id" "uuid", "p_action" "text", "p_target_id" "uuid" DEFAULT NULL::"uuid") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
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


ALTER FUNCTION "public"."coup_declare_action"("p_room_id" "uuid", "p_action" "text", "p_target_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."coup_draw_replacement"("p_room_id" "uuid") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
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
    return jsonb_build_object('ok', true, 'outcome', public._coup_resume_after_swap(p_room_id));
  end if;

  perform public._coup_advance_turn(p_room_id);
  return jsonb_build_object('ok', true, 'outcome', 'turn_advanced');
end;
$$;


ALTER FUNCTION "public"."coup_draw_replacement"("p_room_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."coup_get_my_hand"("p_room_id" "uuid") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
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


ALTER FUNCTION "public"."coup_get_my_hand"("p_room_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."coup_lose_influence"("p_room_id" "uuid", "p_card_index" integer) RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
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


ALTER FUNCTION "public"."coup_lose_influence"("p_room_id" "uuid", "p_card_index" integer) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."coup_mark_ready"("p_room_id" "uuid") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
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


ALTER FUNCTION "public"."coup_mark_ready"("p_room_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."coup_resolve_timeout"("p_room_id" "uuid") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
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
      perform public._coup_resume_after_swap(p_room_id);
    else
      perform public._coup_advance_turn(p_room_id);
    end if;

    return jsonb_build_object('resolved', true, 'phase', 'card_swapped');
  end if;

  return jsonb_build_object('resolved', false, 'reason', 'nothing_to_resolve');
end;
$$;


ALTER FUNCTION "public"."coup_resolve_timeout"("p_room_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."coup_respond"("p_room_id" "uuid", "p_decision" "text", "p_block_role" "text" DEFAULT NULL::"text") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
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
    return public._coup_register_pass(p_room_id, v_uid);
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
  if v_blk is null and coalesce((v_act ->> 'challengeResolved')::boolean, false) then
    raise exception 'This action has already been challenged';
  end if;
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
        pending_action = case when v_blk is null then v_act || jsonb_build_object('challengeResolved', true, 'blockWaived', coalesce(v_target_id = any(v_pub.passed_user_ids), false)) else v_act end,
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


ALTER FUNCTION "public"."coup_respond"("p_room_id" "uuid", "p_decision" "text", "p_block_role" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."force_coup_skip_disconnected"("p_room_id" "uuid", "p_target_user_id" "uuid") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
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
    if p_target_user_id = coalesce(v_pub.pending_block ->> 'blockerId', v_pub.pending_action ->> 'actorId')::uuid
       or coalesce((public._coup_get_player_obj(v_pub.public_players, p_target_user_id) ->> 'isEliminated')::boolean, true) then
      return jsonb_build_object('ok', true, 'action', 'noop');
    end if;
    return public._coup_register_pass(p_room_id, p_target_user_id) || jsonb_build_object('action', 'force_passed');
  end if;

  if v_pub.phase = 'action_select' and v_pub.turn_order[v_pub.active_player_index + 1] = p_target_user_id then
    perform public._coup_advance_turn(p_room_id);
    return jsonb_build_object('ok', true, 'action', 'turn_skipped');
  end if;

  return jsonb_build_object('ok', true, 'action', 'noop');
end;
$$;


ALTER FUNCTION "public"."force_coup_skip_disconnected"("p_room_id" "uuid", "p_target_user_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."force_start_questions"("p_room_id" "uuid") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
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
$$;


ALTER FUNCTION "public"."force_start_questions"("p_room_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."force_tally_votes"("p_room_id" "uuid") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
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
$$;


ALTER FUNCTION "public"."force_tally_votes"("p_room_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."generate_friend_code"() RETURNS "text"
    LANGUAGE "plpgsql"
    AS $$
declare
  v_code text;
  v_exists boolean;
begin
  loop
    v_code := lpad(floor(100000 + random() * 900000)::bigint::text, 6, '0');
    select exists (select 1 from public.profiles where friend_code = v_code) into v_exists;
    exit when not v_exists;
  end loop;
  return v_code;
end;
$$;


ALTER FUNCTION "public"."generate_friend_code"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_friends_lobby_presence"("p_current_room_id" "uuid" DEFAULT NULL::"uuid") RETURNS TABLE("friend_id" "uuid", "lobby_status" "text", "has_pending_invite" boolean)
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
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
$$;


ALTER FUNCTION "public"."get_friends_lobby_presence"("p_current_room_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."handle_new_user"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
begin
  insert into public.profiles (id, display_name, avatar_url, is_guest)
  values (
    new.id,
    coalesce(
      new.raw_user_meta_data ->> 'display_name',
      new.raw_user_meta_data ->> 'full_name',
      new.raw_user_meta_data ->> 'name',
      'لاعب'
    ),
    new.raw_user_meta_data ->> 'avatar_url',
    coalesce(new.is_anonymous, false)
  )
  on conflict (id) do nothing;
  return new;
end;
$$;


ALTER FUNCTION "public"."handle_new_user"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."handle_updated_at"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
begin
  new.updated_at = now();
  return new;
end;
$$;


ALTER FUNCTION "public"."handle_updated_at"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."is_room_member"("target_room_id" "uuid") RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
  select exists (
    select 1
    from public.room_players rp
    where rp.room_id = target_room_id
      and rp.user_id = auth.uid()
  );
$$;


ALTER FUNCTION "public"."is_room_member"("target_room_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."join_room"("p_code" "text", "p_display_name" "text" DEFAULT NULL::"text", "p_avatar_url" "text" DEFAULT NULL::"text") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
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
end $$;


ALTER FUNCTION "public"."join_room"("p_code" "text", "p_display_name" "text", "p_avatar_url" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."judge_spy_guess"("p_room_id" "uuid", "p_is_correct" boolean) RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
declare
  v_uid uuid := auth.uid();
  v_room record;
  v_round jsonb;
  v_elim jsonb;
  v_spies jsonb;
  v_caught_id text;
  v_caught_name text;
  v_round_number int;
  v_q_round int;
  v_total_q_rounds int;
  v_alive_spies int;
  v_alive_citizens int;
  v_next_status text;
  v_updated jsonb;
  v_last_elim jsonb;
begin
  if v_uid is null then
    raise exception 'Not authenticated';
  end if;

  select *
    into v_room
  from public.rooms r
  where r.id = p_room_id
  for update;

  if not found or v_room.active_round is null then
    raise exception 'No active round';
  end if;

  if v_uid <> v_room.host_id then
    raise exception 'Only the host can judge the spy guess';
  end if;

  if v_room.status <> 'guess' then
    raise exception 'Room is not in guess phase';
  end if;

  v_round := v_room.active_round;
  v_elim := coalesce(v_round -> 'eliminatedPlayerIds', '[]'::jsonb);
  v_spies := coalesce(v_round -> 'spyIds', '[]'::jsonb);
  v_caught_id := v_round ->> 'caughtPlayerId';
  v_round_number := coalesce((v_round ->> 'roundNumber')::int, 1);
  v_q_round := coalesce((v_round ->> 'currentQuestionRound')::int, 1);
  v_total_q_rounds := coalesce((v_round ->> 'totalQuestionRounds')::int, 1);

  v_updated := v_round;

  if v_caught_id is not null and not (v_elim ? v_caught_id) then
    v_elim := v_elim || to_jsonb(v_caught_id);
    v_updated := jsonb_set(v_updated, '{eliminatedPlayerIds}', v_elim, true);
  end if;

  if p_is_correct then
    v_next_status := 'results';
    v_updated := jsonb_set(v_updated, '{winner}', to_jsonb('spy'::text), true);
    v_updated := jsonb_set(
      v_updated,
      '{winReason}',
      to_jsonb('نجح الجاسوس في تخمين الكلمة السرية الصحيحة!'::text),
      true
    );
  else
    select rp.display_name
      into v_caught_name
    from public.room_players rp
    where rp.room_id = p_room_id
      and rp.user_id::text = v_caught_id;

    select count(*) filter (where v_spies ? rp.user_id::text)::int,
           count(*) filter (where not (v_spies ? rp.user_id::text))::int
      into v_alive_spies, v_alive_citizens
    from public.room_players rp
    where rp.room_id = p_room_id
      and not (v_elim ? rp.user_id::text);

    v_last_elim := jsonb_build_object(
      'playerId', coalesce(v_caught_id, ''),
      'playerName', coalesce(v_caught_name, 'الجاسوس'),
      'role', 'spy',
      'reason', 'guess_wrong',
      'round', v_q_round,
      'remainingSpies', v_alive_spies,
      'remainingCitizens', v_alive_citizens,
      'at', now()
    );
    v_updated := jsonb_set(v_updated, '{lastElimination}', v_last_elim, true);

    if v_alive_spies = 0 then
      v_next_status := 'results';
      v_updated := jsonb_set(v_updated, '{winner}', to_jsonb('citizens'::text), true);
      v_updated := jsonb_set(
        v_updated,
        '{winReason}',
        to_jsonb('تم كشف جميع الجواسيس وفشل التخمين الأخير'::text),
        true
      );
    elsif v_alive_spies >= v_alive_citizens then
      v_next_status := 'results';
      v_updated := jsonb_set(v_updated, '{winner}', to_jsonb('spy'::text), true);
      v_updated := jsonb_set(
        v_updated,
        '{winReason}',
        to_jsonb('وصل عدد الجواسيس إلى التكافؤ مع المواطنين!'::text),
        true
      );
    elsif v_q_round >= v_total_q_rounds then
      v_next_status := 'results';
      v_updated := jsonb_set(v_updated, '{winner}', to_jsonb('spy'::text), true);
      v_updated := jsonb_set(
        v_updated,
        '{winReason}',
        to_jsonb('انتهت جولات الأسئلة ولا يزال هناك جواسيس لم يُكشفوا!'::text),
        true
      );
    else
      delete from public.votes
      where room_id = p_room_id
        and round_number = v_round_number;

      v_next_status := 'vote_result';
      v_updated := jsonb_set(v_updated, '{currentQuestionRound}', to_jsonb(v_q_round + 1), true);
      v_updated := jsonb_set(v_updated, '{currentAskerIndex}', '0'::jsonb, true);
      v_updated := jsonb_set(v_updated, '{tiedPlayerIds}', '[]'::jsonb, true);
      v_updated := jsonb_set(v_updated, '{tieCount}', '0'::jsonb, true);
      v_updated := jsonb_set(v_updated, '{caughtPlayerId}', 'null'::jsonb, true);
    end if;
  end if;

  update public.rooms
  set status = v_next_status,
      active_round = v_updated
  where id = p_room_id;

  return jsonb_build_object('status', v_next_status, 'active_round', v_updated);
end;
$$;


ALTER FUNCTION "public"."judge_spy_guess"("p_room_id" "uuid", "p_is_correct" boolean) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."leave_room"("p_room_id" "uuid") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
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


ALTER FUNCTION "public"."leave_room"("p_room_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."mark_ready_for_questions"("p_room_id" "uuid") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
declare
  v_uid uuid := auth.uid();
  v_is_member boolean;
  v_room record;
  v_round jsonb;
  v_ready jsonb;
  v_elim jsonb;
  v_updated jsonb;
  v_total_players int;
  v_ready_count int;
  v_next_status text;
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

  select *
    into v_room
  from public.rooms r
  where r.id = p_room_id
  for update;

  if not found or v_room.active_round is null then
    raise exception 'No active round';
  end if;

  if v_room.status <> 'reveal' then
    return v_room.active_round;
  end if;

  v_round := v_room.active_round;
  v_elim := coalesce(v_round -> 'eliminatedPlayerIds', '[]'::jsonb);

  if v_elim ? v_uid::text then
    return v_round;
  end if;

  v_ready := coalesce(v_round -> 'readyForQuestions', '[]'::jsonb);

  if not (v_ready ? v_uid::text) then
    v_ready := v_ready || to_jsonb(v_uid::text);
  end if;

  v_updated := jsonb_set(v_round, '{readyForQuestions}', v_ready, true);

  select count(*)::int,
         count(*) filter (where v_ready ? rp.user_id::text)::int
    into v_total_players, v_ready_count
  from public.room_players rp
  where rp.room_id = p_room_id
    and not (v_elim ? rp.user_id::text);

  v_next_status := v_room.status;
  if v_total_players > 0 and v_ready_count >= v_total_players then
    v_next_status := 'questioning';
  end if;

  update public.rooms
  set status = v_next_status,
      active_round = v_updated
  where id = p_room_id;

  return v_updated;
end;
$$;


ALTER FUNCTION "public"."mark_ready_for_questions"("p_room_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."record_spy_round_results"("p_room_id" "uuid") RETURNS boolean
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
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


ALTER FUNCTION "public"."record_spy_round_results"("p_room_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."send_room_invite"("p_room_id" "uuid", "p_invitee_id" "uuid", "p_game_id" "text" DEFAULT 'spy'::"text", "p_category_name" "text" DEFAULT 'عشوائي'::"text", "p_player_count" integer DEFAULT 1) RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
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
$$;


ALTER FUNCTION "public"."send_room_invite"("p_room_id" "uuid", "p_invitee_id" "uuid", "p_game_id" "text", "p_category_name" "text", "p_player_count" integer) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."start_coup_round"("p_room_id" "uuid") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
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
  if v_room.status not in ('lobby', 'results') then raise exception 'Coup round already in progress'; end if;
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


ALTER FUNCTION "public"."start_coup_round"("p_room_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."switch_room_game"("p_room_id" "uuid", "p_game_id" "text") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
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


ALTER FUNCTION "public"."switch_room_game"("p_room_id" "uuid", "p_game_id" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."transfer_host"("p_room_id" "uuid", "p_new_host_id" "uuid") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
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


ALTER FUNCTION "public"."transfer_host"("p_room_id" "uuid", "p_new_host_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."trg_accept_invites_on_room_join"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
begin
  update public.room_invites
  set status = 'accepted',
      read_at = coalesce(read_at, now())
  where room_id = new.room_id
    and invitee_id = new.user_id
    and status = 'pending';
  return new;
end;
$$;


ALTER FUNCTION "public"."trg_accept_invites_on_room_join"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."trg_assign_friend_code"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
begin
  if new.friend_code is null then
    new.friend_code := public.generate_friend_code();
  end if;
  return new;
end;
$$;


ALTER FUNCTION "public"."trg_assign_friend_code"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."trg_delete_empty_room"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
begin
  if not exists (
    select 1 from public.room_players where room_id = old.room_id
  ) then
    delete from public.rooms where id = old.room_id;
  end if;
  return old;
end;
$$;


ALTER FUNCTION "public"."trg_delete_empty_room"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."trg_record_spy_results"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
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


ALTER FUNCTION "public"."trg_record_spy_results"() OWNER TO "postgres";

SET default_tablespace = '';

SET default_table_access_method = "heap";


CREATE TABLE IF NOT EXISTS "public"."categories" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "slug" "text" NOT NULL,
    "name_ar" "text" NOT NULL,
    "is_active" boolean DEFAULT true NOT NULL
);


ALTER TABLE "public"."categories" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."coup_private_state" (
    "room_id" "uuid" NOT NULL,
    "deck" "text"[] NOT NULL,
    "hands" "jsonb" DEFAULT '{}'::"jsonb" NOT NULL,
    "exchange_pool" "jsonb"
);


ALTER TABLE "public"."coup_private_state" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."coup_public_state" (
    "room_id" "uuid" NOT NULL,
    "phase" "text" NOT NULL,
    "turn_order" "uuid"[] NOT NULL,
    "active_player_index" integer DEFAULT 0 NOT NULL,
    "state_version" integer DEFAULT 1 NOT NULL,
    "deck_count" integer DEFAULT 0 NOT NULL,
    "pending_action" "jsonb",
    "pending_block" "jsonb",
    "passed_user_ids" "uuid"[] DEFAULT '{}'::"uuid"[] NOT NULL,
    "lose_influence_queue" "jsonb" DEFAULT '[]'::"jsonb" NOT NULL,
    "card_swap_target" "jsonb",
    "deadline_at" timestamp with time zone,
    "public_players" "jsonb" DEFAULT '[]'::"jsonb" NOT NULL,
    "last_log" "jsonb",
    "winner_id" "uuid",
    "standings" "jsonb",
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "coup_public_state_deck_count_check" CHECK (("deck_count" >= 0)),
    CONSTRAINT "coup_public_state_phase_check" CHECK (("phase" = ANY (ARRAY['reveal'::"text", 'action_select'::"text", 'response_window'::"text", 'card_swap_draw'::"text", 'ambassador_exchange'::"text", 'lose_influence'::"text", 'turn_outcome'::"text", 'results'::"text"])))
);

ALTER TABLE ONLY "public"."coup_public_state" REPLICA IDENTITY FULL;


ALTER TABLE "public"."coup_public_state" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."friendships" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "requester_id" "uuid" NOT NULL,
    "addressee_id" "uuid" NOT NULL,
    "status" "text" DEFAULT 'pending'::"text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "friendships_check" CHECK (("requester_id" <> "addressee_id")),
    CONSTRAINT "friendships_status_check" CHECK (("status" = ANY (ARRAY['pending'::"text", 'accepted'::"text"])))
);

ALTER TABLE ONLY "public"."friendships" REPLICA IDENTITY FULL;


ALTER TABLE "public"."friendships" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."profiles" (
    "id" "uuid" NOT NULL,
    "display_name" "text" DEFAULT ''::"text" NOT NULL,
    "avatar_url" "text",
    "is_guest" boolean DEFAULT false NOT NULL,
    "games_played" integer DEFAULT 0 NOT NULL,
    "wins" integer DEFAULT 0 NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "friend_code" "text",
    "last_seen_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "notif_invites" boolean DEFAULT true NOT NULL,
    "notif_updates" boolean DEFAULT false NOT NULL,
    CONSTRAINT "profiles_games_played_check" CHECK (("games_played" >= 0)),
    CONSTRAINT "profiles_wins_check" CHECK (("wins" >= 0))
);


ALTER TABLE "public"."profiles" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."push_sends" (
    "id" bigint NOT NULL,
    "sender_id" "uuid" NOT NULL,
    "recipient_id" "uuid" NOT NULL,
    "kind" "text" NOT NULL,
    "ref_id" "uuid" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "push_sends_kind_check" CHECK (("kind" = ANY (ARRAY['room_invite'::"text", 'friend_request'::"text"])))
);


ALTER TABLE "public"."push_sends" OWNER TO "postgres";


ALTER TABLE "public"."push_sends" ALTER COLUMN "id" ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME "public"."push_sends_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



CREATE TABLE IF NOT EXISTS "public"."push_subscriptions" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "user_id" "uuid" NOT NULL,
    "endpoint" "text" NOT NULL,
    "p256dh" "text" NOT NULL,
    "auth" "text" NOT NULL,
    "user_agent" "text",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."push_subscriptions" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."room_invites" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "room_id" "uuid" NOT NULL,
    "room_code" "text" NOT NULL,
    "inviter_id" "uuid" NOT NULL,
    "invitee_id" "uuid" NOT NULL,
    "game_id" "text" DEFAULT 'spy'::"text" NOT NULL,
    "category_name" "text",
    "player_count" integer DEFAULT 1 NOT NULL,
    "status" "text" DEFAULT 'pending'::"text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "expires_at" timestamp with time zone DEFAULT ("now"() + '00:05:00'::interval) NOT NULL,
    "read_at" timestamp with time zone,
    CONSTRAINT "room_invites_status_check" CHECK (("status" = ANY (ARRAY['pending'::"text", 'accepted'::"text", 'declined'::"text", 'expired'::"text"])))
);

ALTER TABLE ONLY "public"."room_invites" REPLICA IDENTITY FULL;


ALTER TABLE "public"."room_invites" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."room_players" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "room_id" "uuid" NOT NULL,
    "user_id" "uuid" NOT NULL,
    "display_name" "text" NOT NULL,
    "avatar_url" "text",
    "is_host" boolean DEFAULT false NOT NULL,
    "is_ready" boolean DEFAULT false NOT NULL,
    "joined_at" timestamp with time zone DEFAULT "now"() NOT NULL
);

ALTER TABLE ONLY "public"."room_players" REPLICA IDENTITY FULL;


ALTER TABLE "public"."room_players" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."rooms" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "code" "text" NOT NULL,
    "host_id" "uuid" NOT NULL,
    "game_id" "text" DEFAULT 'spy'::"text" NOT NULL,
    "status" "text" DEFAULT 'lobby'::"text" NOT NULL,
    "settings" "jsonb" DEFAULT '{"rounds": 2, "category": "أماكن", "spiesCount": 1}'::"jsonb" NOT NULL,
    "active_round" "jsonb",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "kicked_user_ids" "uuid"[] DEFAULT '{}'::"uuid"[] NOT NULL,
    CONSTRAINT "rooms_code_check" CHECK (("code" ~ '^[0-9]{6}$'::"text")),
    CONSTRAINT "rooms_status_check" CHECK (("status" = ANY (ARRAY['lobby'::"text", 'reveal'::"text", 'questioning'::"text", 'voting'::"text", 'tie_vote'::"text", 'guess'::"text", 'vote_result'::"text", 'results'::"text", 'playing'::"text"])))
);


ALTER TABLE "public"."rooms" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."votes" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "room_id" "uuid" NOT NULL,
    "round_number" integer DEFAULT 1 NOT NULL,
    "voter_id" "uuid" NOT NULL,
    "target_id" "uuid" NOT NULL,
    "is_tie_revote" boolean DEFAULT false NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "votes_round_number_check" CHECK (("round_number" >= 1))
);

ALTER TABLE ONLY "public"."votes" REPLICA IDENTITY FULL;


ALTER TABLE "public"."votes" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."words" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "category_id" "uuid" NOT NULL,
    "word_ar" "text" NOT NULL,
    "is_active" boolean DEFAULT true NOT NULL
);


ALTER TABLE "public"."words" OWNER TO "postgres";


ALTER TABLE ONLY "public"."categories"
    ADD CONSTRAINT "categories_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."categories"
    ADD CONSTRAINT "categories_slug_key" UNIQUE ("slug");



ALTER TABLE ONLY "public"."coup_private_state"
    ADD CONSTRAINT "coup_private_state_pkey" PRIMARY KEY ("room_id");



ALTER TABLE ONLY "public"."coup_public_state"
    ADD CONSTRAINT "coup_public_state_pkey" PRIMARY KEY ("room_id");



ALTER TABLE ONLY "public"."friendships"
    ADD CONSTRAINT "friendships_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."profiles"
    ADD CONSTRAINT "profiles_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."push_sends"
    ADD CONSTRAINT "push_sends_kind_ref_id_key" UNIQUE ("kind", "ref_id");



ALTER TABLE ONLY "public"."push_sends"
    ADD CONSTRAINT "push_sends_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."push_subscriptions"
    ADD CONSTRAINT "push_subscriptions_endpoint_key" UNIQUE ("endpoint");



ALTER TABLE ONLY "public"."push_subscriptions"
    ADD CONSTRAINT "push_subscriptions_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."room_invites"
    ADD CONSTRAINT "room_invites_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."room_players"
    ADD CONSTRAINT "room_players_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."room_players"
    ADD CONSTRAINT "room_players_room_id_user_id_key" UNIQUE ("room_id", "user_id");



ALTER TABLE ONLY "public"."rooms"
    ADD CONSTRAINT "rooms_code_key" UNIQUE ("code");



ALTER TABLE ONLY "public"."rooms"
    ADD CONSTRAINT "rooms_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."votes"
    ADD CONSTRAINT "votes_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."votes"
    ADD CONSTRAINT "votes_room_id_round_number_voter_id_is_tie_revote_key" UNIQUE ("room_id", "round_number", "voter_id", "is_tie_revote");



ALTER TABLE ONLY "public"."words"
    ADD CONSTRAINT "words_category_id_word_ar_key" UNIQUE ("category_id", "word_ar");



ALTER TABLE ONLY "public"."words"
    ADD CONSTRAINT "words_pkey" PRIMARY KEY ("id");



CREATE INDEX "idx_friendships_addressee" ON "public"."friendships" USING "btree" ("addressee_id");



CREATE UNIQUE INDEX "idx_friendships_pair_unique" ON "public"."friendships" USING "btree" (LEAST("requester_id", "addressee_id"), GREATEST("requester_id", "addressee_id"));



CREATE INDEX "idx_friendships_requester" ON "public"."friendships" USING "btree" ("requester_id");



CREATE UNIQUE INDEX "idx_profiles_friend_code_unique" ON "public"."profiles" USING "btree" ("friend_code") WHERE ("friend_code" IS NOT NULL);



CREATE INDEX "idx_push_sends_recipient" ON "public"."push_sends" USING "btree" ("recipient_id");



CREATE INDEX "idx_push_sends_sender" ON "public"."push_sends" USING "btree" ("sender_id", "created_at" DESC);



CREATE INDEX "idx_push_subscriptions_user_id" ON "public"."push_subscriptions" USING "btree" ("user_id");



CREATE INDEX "idx_room_invites_invitee" ON "public"."room_invites" USING "btree" ("invitee_id", "created_at" DESC);



CREATE INDEX "idx_room_invites_room" ON "public"."room_invites" USING "btree" ("room_id");



CREATE INDEX "idx_room_players_room_id" ON "public"."room_players" USING "btree" ("room_id");



CREATE INDEX "idx_room_players_user_id" ON "public"."room_players" USING "btree" ("user_id");



CREATE INDEX "idx_rooms_code" ON "public"."rooms" USING "btree" ("code");



CREATE INDEX "idx_votes_room_round" ON "public"."votes" USING "btree" ("room_id", "round_number");



CREATE INDEX "idx_words_category_id" ON "public"."words" USING "btree" ("category_id");



CREATE UNIQUE INDEX "room_invites_unique_pending" ON "public"."room_invites" USING "btree" ("room_id", "invitee_id") WHERE ("status" = 'pending'::"text");



CREATE OR REPLACE TRIGGER "on_room_player_join_accept_invites" AFTER INSERT ON "public"."room_players" FOR EACH ROW EXECUTE FUNCTION "public"."trg_accept_invites_on_room_join"();



CREATE OR REPLACE TRIGGER "on_room_player_leave_delete_empty_room" AFTER DELETE ON "public"."room_players" FOR EACH ROW EXECUTE FUNCTION "public"."trg_delete_empty_room"();



CREATE OR REPLACE TRIGGER "on_room_results_record_stats" AFTER UPDATE OF "status" ON "public"."rooms" FOR EACH ROW EXECUTE FUNCTION "public"."trg_record_spy_results"();



CREATE OR REPLACE TRIGGER "set_coup_public_state_updated_at" BEFORE UPDATE ON "public"."coup_public_state" FOR EACH ROW EXECUTE FUNCTION "public"."handle_updated_at"();



CREATE OR REPLACE TRIGGER "set_friendships_updated_at" BEFORE UPDATE ON "public"."friendships" FOR EACH ROW EXECUTE FUNCTION "public"."handle_updated_at"();



CREATE OR REPLACE TRIGGER "set_profiles_friend_code" BEFORE INSERT ON "public"."profiles" FOR EACH ROW EXECUTE FUNCTION "public"."trg_assign_friend_code"();



CREATE OR REPLACE TRIGGER "set_profiles_updated_at" BEFORE UPDATE ON "public"."profiles" FOR EACH ROW EXECUTE FUNCTION "public"."handle_updated_at"();



CREATE OR REPLACE TRIGGER "set_rooms_updated_at" BEFORE UPDATE ON "public"."rooms" FOR EACH ROW EXECUTE FUNCTION "public"."handle_updated_at"();



ALTER TABLE ONLY "public"."coup_private_state"
    ADD CONSTRAINT "coup_private_state_room_id_fkey" FOREIGN KEY ("room_id") REFERENCES "public"."rooms"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."coup_public_state"
    ADD CONSTRAINT "coup_public_state_room_id_fkey" FOREIGN KEY ("room_id") REFERENCES "public"."rooms"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."friendships"
    ADD CONSTRAINT "friendships_addressee_id_fkey" FOREIGN KEY ("addressee_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."friendships"
    ADD CONSTRAINT "friendships_requester_id_fkey" FOREIGN KEY ("requester_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."profiles"
    ADD CONSTRAINT "profiles_id_fkey" FOREIGN KEY ("id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."push_sends"
    ADD CONSTRAINT "push_sends_recipient_id_fkey" FOREIGN KEY ("recipient_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."push_sends"
    ADD CONSTRAINT "push_sends_sender_id_fkey" FOREIGN KEY ("sender_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."push_subscriptions"
    ADD CONSTRAINT "push_subscriptions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."room_invites"
    ADD CONSTRAINT "room_invites_invitee_id_fkey" FOREIGN KEY ("invitee_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."room_invites"
    ADD CONSTRAINT "room_invites_inviter_id_fkey" FOREIGN KEY ("inviter_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."room_invites"
    ADD CONSTRAINT "room_invites_room_id_fkey" FOREIGN KEY ("room_id") REFERENCES "public"."rooms"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."room_players"
    ADD CONSTRAINT "room_players_room_id_fkey" FOREIGN KEY ("room_id") REFERENCES "public"."rooms"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."room_players"
    ADD CONSTRAINT "room_players_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."rooms"
    ADD CONSTRAINT "rooms_host_id_fkey" FOREIGN KEY ("host_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."votes"
    ADD CONSTRAINT "votes_room_id_fkey" FOREIGN KEY ("room_id") REFERENCES "public"."rooms"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."votes"
    ADD CONSTRAINT "votes_target_id_fkey" FOREIGN KEY ("target_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."votes"
    ADD CONSTRAINT "votes_voter_id_fkey" FOREIGN KEY ("voter_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."words"
    ADD CONSTRAINT "words_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE CASCADE;



CREATE POLICY "Users can delete own push subscriptions" ON "public"."push_subscriptions" FOR DELETE TO "authenticated" USING (("auth"."uid"() = "user_id"));



CREATE POLICY "Users can insert own push subscriptions" ON "public"."push_subscriptions" FOR INSERT TO "authenticated" WITH CHECK (("auth"."uid"() = "user_id"));



CREATE POLICY "Users can update own push subscriptions" ON "public"."push_subscriptions" FOR UPDATE TO "authenticated" USING (("auth"."uid"() = "user_id")) WITH CHECK (("auth"."uid"() = "user_id"));



CREATE POLICY "Users can view own push subscriptions" ON "public"."push_subscriptions" FOR SELECT TO "authenticated" USING (("auth"."uid"() = "user_id"));



ALTER TABLE "public"."categories" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "categories_select_active" ON "public"."categories" FOR SELECT TO "authenticated", "anon" USING (("is_active" = true));



ALTER TABLE "public"."coup_private_state" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."coup_public_state" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "coup_public_state_select_member" ON "public"."coup_public_state" FOR SELECT TO "authenticated" USING ("public"."is_room_member"("room_id"));



ALTER TABLE "public"."friendships" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "friendships_delete_own" ON "public"."friendships" FOR DELETE TO "authenticated" USING ((("auth"."uid"() = "requester_id") OR ("auth"."uid"() = "addressee_id")));



CREATE POLICY "friendships_insert_requester" ON "public"."friendships" FOR INSERT TO "authenticated" WITH CHECK ((("auth"."uid"() = "requester_id") AND ("requester_id" <> "addressee_id") AND ("status" = 'pending'::"text")));



CREATE POLICY "friendships_select_own" ON "public"."friendships" FOR SELECT TO "authenticated" USING ((("auth"."uid"() = "requester_id") OR ("auth"."uid"() = "addressee_id")));



CREATE POLICY "friendships_update_addressee_accept" ON "public"."friendships" FOR UPDATE TO "authenticated" USING (("auth"."uid"() = "addressee_id")) WITH CHECK ((("auth"."uid"() = "addressee_id") AND ("status" = 'accepted'::"text")));



ALTER TABLE "public"."profiles" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "profiles_insert_own" ON "public"."profiles" FOR INSERT TO "authenticated" WITH CHECK (("auth"."uid"() = "id"));



CREATE POLICY "profiles_select_authenticated" ON "public"."profiles" FOR SELECT TO "authenticated" USING (true);



CREATE POLICY "profiles_update_own" ON "public"."profiles" FOR UPDATE TO "authenticated" USING (("auth"."uid"() = "id")) WITH CHECK (("auth"."uid"() = "id"));



ALTER TABLE "public"."push_sends" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."push_subscriptions" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."room_invites" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "room_invites_delete_own" ON "public"."room_invites" FOR DELETE TO "authenticated" USING ((("auth"."uid"() = "inviter_id") OR ("auth"."uid"() = "invitee_id")));



CREATE POLICY "room_invites_insert_friend" ON "public"."room_invites" FOR INSERT TO "authenticated" WITH CHECK ((("auth"."uid"() = "inviter_id") AND ("inviter_id" <> "invitee_id") AND ("status" = 'pending'::"text") AND (COALESCE((("auth"."jwt"() ->> 'is_anonymous'::"text"))::boolean, false) IS FALSE) AND (EXISTS ( SELECT 1
   FROM "public"."profiles" "p"
  WHERE (("p"."id" = "room_invites"."inviter_id") AND ("p"."is_guest" = false)))) AND (EXISTS ( SELECT 1
   FROM "public"."profiles" "p"
  WHERE (("p"."id" = "room_invites"."invitee_id") AND ("p"."is_guest" = false)))) AND (EXISTS ( SELECT 1
   FROM "public"."friendships" "f"
  WHERE (("f"."status" = 'accepted'::"text") AND ((("f"."requester_id" = "room_invites"."inviter_id") AND ("f"."addressee_id" = "room_invites"."invitee_id")) OR (("f"."requester_id" = "room_invites"."invitee_id") AND ("f"."addressee_id" = "room_invites"."inviter_id")))))) AND (EXISTS ( SELECT 1
   FROM "public"."rooms" "r"
  WHERE (("r"."id" = "room_invites"."room_id") AND ("r"."status" = 'lobby'::"text")))) AND (NOT (EXISTS ( SELECT 1
   FROM "public"."room_players" "rp"
  WHERE (("rp"."room_id" = "room_invites"."room_id") AND ("rp"."user_id" = "room_invites"."invitee_id")))))));



CREATE POLICY "room_invites_select_own" ON "public"."room_invites" FOR SELECT TO "authenticated" USING ((("auth"."uid"() = "inviter_id") OR ("auth"."uid"() = "invitee_id")));



CREATE POLICY "room_invites_update_invitee" ON "public"."room_invites" FOR UPDATE TO "authenticated" USING (("auth"."uid"() = "invitee_id")) WITH CHECK ((("auth"."uid"() = "invitee_id") AND ("status" = ANY (ARRAY['pending'::"text", 'accepted'::"text", 'declined'::"text", 'expired'::"text"]))));



ALTER TABLE "public"."room_players" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "room_players_delete_self_or_host" ON "public"."room_players" FOR DELETE TO "authenticated" USING ((("auth"."uid"() = "user_id") OR (EXISTS ( SELECT 1
   FROM "public"."rooms" "r"
  WHERE (("r"."id" = "room_players"."room_id") AND ("r"."host_id" = "auth"."uid"()))))));



CREATE POLICY "room_players_insert_self" ON "public"."room_players" FOR INSERT TO "authenticated" WITH CHECK ((("auth"."uid"() = "user_id") AND (EXISTS ( SELECT 1
   FROM "public"."rooms" "r"
  WHERE (("r"."id" = "room_players"."room_id") AND ("r"."status" = 'lobby'::"text") AND (NOT ("auth"."uid"() = ANY ("r"."kicked_user_ids"))) AND (("room_players"."is_host" = false) OR ("r"."host_id" = "auth"."uid"()))))) AND (( SELECT "count"(*) AS "count"
   FROM "public"."room_players" "rp"
  WHERE (("rp"."room_id" = "room_players"."room_id") AND ("rp"."user_id" <> "auth"."uid"()))) < 10)));



CREATE POLICY "room_players_select_authenticated" ON "public"."room_players" FOR SELECT TO "authenticated" USING (true);



CREATE POLICY "room_players_update_self_or_host" ON "public"."room_players" FOR UPDATE TO "authenticated" USING ((("auth"."uid"() = "user_id") OR (EXISTS ( SELECT 1
   FROM "public"."rooms" "r"
  WHERE (("r"."id" = "room_players"."room_id") AND ("r"."host_id" = "auth"."uid"())))))) WITH CHECK (((EXISTS ( SELECT 1
   FROM "public"."rooms" "r"
  WHERE (("r"."id" = "room_players"."room_id") AND ("r"."host_id" = "auth"."uid"())))) OR (("auth"."uid"() = "user_id") AND ("is_host" = false))));



ALTER TABLE "public"."rooms" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "rooms_delete_host" ON "public"."rooms" FOR DELETE TO "authenticated" USING (("auth"."uid"() = "host_id"));



CREATE POLICY "rooms_insert_host" ON "public"."rooms" FOR INSERT TO "authenticated" WITH CHECK (("auth"."uid"() = "host_id"));



CREATE POLICY "rooms_select_authenticated" ON "public"."rooms" FOR SELECT TO "authenticated" USING (true);



CREATE POLICY "rooms_update_host" ON "public"."rooms" FOR UPDATE TO "authenticated" USING (("auth"."uid"() = "host_id")) WITH CHECK (("auth"."uid"() = "host_id"));



ALTER TABLE "public"."votes" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "votes_delete_self_or_host" ON "public"."votes" FOR DELETE TO "authenticated" USING ((("auth"."uid"() = "voter_id") OR (EXISTS ( SELECT 1
   FROM "public"."rooms" "r"
  WHERE (("r"."id" = "votes"."room_id") AND ("r"."host_id" = "auth"."uid"()))))));



CREATE POLICY "votes_insert_self_in_room" ON "public"."votes" FOR INSERT TO "authenticated" WITH CHECK ((("auth"."uid"() = "voter_id") AND "public"."is_room_member"("room_id")));



CREATE POLICY "votes_select_room_member" ON "public"."votes" FOR SELECT TO "authenticated" USING ("public"."is_room_member"("room_id"));



CREATE POLICY "votes_update_self" ON "public"."votes" FOR UPDATE TO "authenticated" USING (("auth"."uid"() = "voter_id")) WITH CHECK (("auth"."uid"() = "voter_id"));



ALTER TABLE "public"."words" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "words_select_active" ON "public"."words" FOR SELECT TO "authenticated", "anon" USING (("is_active" = true));





ALTER PUBLICATION "supabase_realtime" OWNER TO "postgres";


ALTER PUBLICATION "supabase_realtime" ADD TABLE ONLY "public"."coup_public_state";



ALTER PUBLICATION "supabase_realtime" ADD TABLE ONLY "public"."friendships";



ALTER PUBLICATION "supabase_realtime" ADD TABLE ONLY "public"."profiles";



ALTER PUBLICATION "supabase_realtime" ADD TABLE ONLY "public"."room_invites";



ALTER PUBLICATION "supabase_realtime" ADD TABLE ONLY "public"."room_players";



ALTER PUBLICATION "supabase_realtime" ADD TABLE ONLY "public"."rooms";



ALTER PUBLICATION "supabase_realtime" ADD TABLE ONLY "public"."votes";



GRANT USAGE ON SCHEMA "public" TO "postgres";
GRANT USAGE ON SCHEMA "public" TO "anon";
GRANT USAGE ON SCHEMA "public" TO "authenticated";
GRANT USAGE ON SCHEMA "public" TO "service_role";






















































































































































REVOKE ALL ON FUNCTION "public"."_coup_advance_turn"("p_room_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."_coup_advance_turn"("p_room_id" "uuid") TO "service_role";



REVOKE ALL ON FUNCTION "public"."_coup_build_deck"("p_player_count" integer) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."_coup_build_deck"("p_player_count" integer) TO "service_role";



REVOKE ALL ON FUNCTION "public"."_coup_deck_copies"("p_player_count" integer) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."_coup_deck_copies"("p_player_count" integer) TO "service_role";



REVOKE ALL ON FUNCTION "public"."_coup_execute_action"("p_room_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."_coup_execute_action"("p_room_id" "uuid") TO "service_role";



REVOKE ALL ON FUNCTION "public"."_coup_finish_if_winner"("p_room_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."_coup_finish_if_winner"("p_room_id" "uuid") TO "service_role";



REVOKE ALL ON FUNCTION "public"."_coup_get_player_name"("p_players" "jsonb", "p_user_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."_coup_get_player_name"("p_players" "jsonb", "p_user_id" "uuid") TO "service_role";



REVOKE ALL ON FUNCTION "public"."_coup_get_player_obj"("p_players" "jsonb", "p_user_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."_coup_get_player_obj"("p_players" "jsonb", "p_user_id" "uuid") TO "service_role";



REVOKE ALL ON FUNCTION "public"."_coup_hand_array"("p_hands" "jsonb", "p_user_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."_coup_hand_array"("p_hands" "jsonb", "p_user_id" "uuid") TO "service_role";



REVOKE ALL ON FUNCTION "public"."_coup_patch_player"("p_players" "jsonb", "p_user_id" "uuid", "p_patch" "jsonb") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."_coup_patch_player"("p_players" "jsonb", "p_user_id" "uuid", "p_patch" "jsonb") TO "service_role";



REVOKE ALL ON FUNCTION "public"."_coup_register_pass"("p_room_id" "uuid", "p_user_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."_coup_register_pass"("p_room_id" "uuid", "p_user_id" "uuid") TO "service_role";



REVOKE ALL ON FUNCTION "public"."_coup_resume_after_swap"("p_room_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."_coup_resume_after_swap"("p_room_id" "uuid") TO "service_role";



REVOKE ALL ON FUNCTION "public"."_coup_role_label"("p_role" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."_coup_role_label"("p_role" "text") TO "service_role";



REVOKE ALL ON FUNCTION "public"."_coup_shuffle"("p_arr" "text"[]) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."_coup_shuffle"("p_arr" "text"[]) TO "service_role";



REVOKE ALL ON FUNCTION "public"."advance_questioning_turn"("p_room_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."advance_questioning_turn"("p_room_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."advance_questioning_turn"("p_room_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."advance_questioning_turn"("p_room_id" "uuid") TO "service_role";



REVOKE ALL ON FUNCTION "public"."cast_vote_and_maybe_advance"("p_room_id" "uuid", "p_target_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."cast_vote_and_maybe_advance"("p_room_id" "uuid", "p_target_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."cast_vote_and_maybe_advance"("p_room_id" "uuid", "p_target_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."cast_vote_and_maybe_advance"("p_room_id" "uuid", "p_target_id" "uuid") TO "service_role";



REVOKE ALL ON FUNCTION "public"."claim_push_send"("p_sender_id" "uuid", "p_is_anonymous" boolean, "p_kind" "text", "p_ref_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."claim_push_send"("p_sender_id" "uuid", "p_is_anonymous" boolean, "p_kind" "text", "p_ref_id" "uuid") TO "service_role";



REVOKE ALL ON FUNCTION "public"."continue_after_vote_result"("p_room_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."continue_after_vote_result"("p_room_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."continue_after_vote_result"("p_room_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."continue_after_vote_result"("p_room_id" "uuid") TO "service_role";



REVOKE ALL ON FUNCTION "public"."coup_confirm_exchange"("p_room_id" "uuid", "p_keep_indices" integer[]) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."coup_confirm_exchange"("p_room_id" "uuid", "p_keep_indices" integer[]) TO "authenticated";
GRANT ALL ON FUNCTION "public"."coup_confirm_exchange"("p_room_id" "uuid", "p_keep_indices" integer[]) TO "service_role";



REVOKE ALL ON FUNCTION "public"."coup_declare_action"("p_room_id" "uuid", "p_action" "text", "p_target_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."coup_declare_action"("p_room_id" "uuid", "p_action" "text", "p_target_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."coup_declare_action"("p_room_id" "uuid", "p_action" "text", "p_target_id" "uuid") TO "service_role";



REVOKE ALL ON FUNCTION "public"."coup_draw_replacement"("p_room_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."coup_draw_replacement"("p_room_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."coup_draw_replacement"("p_room_id" "uuid") TO "service_role";



REVOKE ALL ON FUNCTION "public"."coup_get_my_hand"("p_room_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."coup_get_my_hand"("p_room_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."coup_get_my_hand"("p_room_id" "uuid") TO "service_role";



REVOKE ALL ON FUNCTION "public"."coup_lose_influence"("p_room_id" "uuid", "p_card_index" integer) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."coup_lose_influence"("p_room_id" "uuid", "p_card_index" integer) TO "authenticated";
GRANT ALL ON FUNCTION "public"."coup_lose_influence"("p_room_id" "uuid", "p_card_index" integer) TO "service_role";



REVOKE ALL ON FUNCTION "public"."coup_mark_ready"("p_room_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."coup_mark_ready"("p_room_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."coup_mark_ready"("p_room_id" "uuid") TO "service_role";



REVOKE ALL ON FUNCTION "public"."coup_resolve_timeout"("p_room_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."coup_resolve_timeout"("p_room_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."coup_resolve_timeout"("p_room_id" "uuid") TO "service_role";



REVOKE ALL ON FUNCTION "public"."coup_respond"("p_room_id" "uuid", "p_decision" "text", "p_block_role" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."coup_respond"("p_room_id" "uuid", "p_decision" "text", "p_block_role" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."coup_respond"("p_room_id" "uuid", "p_decision" "text", "p_block_role" "text") TO "service_role";



REVOKE ALL ON FUNCTION "public"."force_coup_skip_disconnected"("p_room_id" "uuid", "p_target_user_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."force_coup_skip_disconnected"("p_room_id" "uuid", "p_target_user_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."force_coup_skip_disconnected"("p_room_id" "uuid", "p_target_user_id" "uuid") TO "service_role";



REVOKE ALL ON FUNCTION "public"."force_start_questions"("p_room_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."force_start_questions"("p_room_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."force_start_questions"("p_room_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."force_start_questions"("p_room_id" "uuid") TO "service_role";



REVOKE ALL ON FUNCTION "public"."force_tally_votes"("p_room_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."force_tally_votes"("p_room_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."force_tally_votes"("p_room_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."force_tally_votes"("p_room_id" "uuid") TO "service_role";



GRANT ALL ON FUNCTION "public"."generate_friend_code"() TO "anon";
GRANT ALL ON FUNCTION "public"."generate_friend_code"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."generate_friend_code"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."get_friends_lobby_presence"("p_current_room_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_friends_lobby_presence"("p_current_room_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."get_friends_lobby_presence"("p_current_room_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_friends_lobby_presence"("p_current_room_id" "uuid") TO "service_role";



GRANT ALL ON FUNCTION "public"."handle_new_user"() TO "anon";
GRANT ALL ON FUNCTION "public"."handle_new_user"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."handle_new_user"() TO "service_role";



GRANT ALL ON FUNCTION "public"."handle_updated_at"() TO "anon";
GRANT ALL ON FUNCTION "public"."handle_updated_at"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."handle_updated_at"() TO "service_role";



GRANT ALL ON FUNCTION "public"."is_room_member"("target_room_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."is_room_member"("target_room_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."is_room_member"("target_room_id" "uuid") TO "service_role";



REVOKE ALL ON FUNCTION "public"."join_room"("p_code" "text", "p_display_name" "text", "p_avatar_url" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."join_room"("p_code" "text", "p_display_name" "text", "p_avatar_url" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."join_room"("p_code" "text", "p_display_name" "text", "p_avatar_url" "text") TO "service_role";



REVOKE ALL ON FUNCTION "public"."judge_spy_guess"("p_room_id" "uuid", "p_is_correct" boolean) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."judge_spy_guess"("p_room_id" "uuid", "p_is_correct" boolean) TO "anon";
GRANT ALL ON FUNCTION "public"."judge_spy_guess"("p_room_id" "uuid", "p_is_correct" boolean) TO "authenticated";
GRANT ALL ON FUNCTION "public"."judge_spy_guess"("p_room_id" "uuid", "p_is_correct" boolean) TO "service_role";



REVOKE ALL ON FUNCTION "public"."leave_room"("p_room_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."leave_room"("p_room_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."leave_room"("p_room_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."leave_room"("p_room_id" "uuid") TO "service_role";



REVOKE ALL ON FUNCTION "public"."mark_ready_for_questions"("p_room_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."mark_ready_for_questions"("p_room_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."mark_ready_for_questions"("p_room_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."mark_ready_for_questions"("p_room_id" "uuid") TO "service_role";



REVOKE ALL ON FUNCTION "public"."record_spy_round_results"("p_room_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."record_spy_round_results"("p_room_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."record_spy_round_results"("p_room_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."record_spy_round_results"("p_room_id" "uuid") TO "service_role";



REVOKE ALL ON FUNCTION "public"."send_room_invite"("p_room_id" "uuid", "p_invitee_id" "uuid", "p_game_id" "text", "p_category_name" "text", "p_player_count" integer) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."send_room_invite"("p_room_id" "uuid", "p_invitee_id" "uuid", "p_game_id" "text", "p_category_name" "text", "p_player_count" integer) TO "anon";
GRANT ALL ON FUNCTION "public"."send_room_invite"("p_room_id" "uuid", "p_invitee_id" "uuid", "p_game_id" "text", "p_category_name" "text", "p_player_count" integer) TO "authenticated";
GRANT ALL ON FUNCTION "public"."send_room_invite"("p_room_id" "uuid", "p_invitee_id" "uuid", "p_game_id" "text", "p_category_name" "text", "p_player_count" integer) TO "service_role";



REVOKE ALL ON FUNCTION "public"."start_coup_round"("p_room_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."start_coup_round"("p_room_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."start_coup_round"("p_room_id" "uuid") TO "service_role";



REVOKE ALL ON FUNCTION "public"."switch_room_game"("p_room_id" "uuid", "p_game_id" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."switch_room_game"("p_room_id" "uuid", "p_game_id" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."switch_room_game"("p_room_id" "uuid", "p_game_id" "text") TO "service_role";



REVOKE ALL ON FUNCTION "public"."transfer_host"("p_room_id" "uuid", "p_new_host_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."transfer_host"("p_room_id" "uuid", "p_new_host_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."transfer_host"("p_room_id" "uuid", "p_new_host_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."transfer_host"("p_room_id" "uuid", "p_new_host_id" "uuid") TO "service_role";



REVOKE ALL ON FUNCTION "public"."trg_accept_invites_on_room_join"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."trg_accept_invites_on_room_join"() TO "anon";
GRANT ALL ON FUNCTION "public"."trg_accept_invites_on_room_join"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."trg_accept_invites_on_room_join"() TO "service_role";



GRANT ALL ON FUNCTION "public"."trg_assign_friend_code"() TO "anon";
GRANT ALL ON FUNCTION "public"."trg_assign_friend_code"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."trg_assign_friend_code"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."trg_delete_empty_room"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."trg_delete_empty_room"() TO "anon";
GRANT ALL ON FUNCTION "public"."trg_delete_empty_room"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."trg_delete_empty_room"() TO "service_role";



GRANT ALL ON FUNCTION "public"."trg_record_spy_results"() TO "anon";
GRANT ALL ON FUNCTION "public"."trg_record_spy_results"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."trg_record_spy_results"() TO "service_role";


















GRANT ALL ON TABLE "public"."categories" TO "anon";
GRANT ALL ON TABLE "public"."categories" TO "authenticated";
GRANT ALL ON TABLE "public"."categories" TO "service_role";



GRANT ALL ON TABLE "public"."coup_private_state" TO "service_role";



GRANT SELECT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."coup_public_state" TO "anon";
GRANT SELECT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."coup_public_state" TO "authenticated";
GRANT ALL ON TABLE "public"."coup_public_state" TO "service_role";



GRANT ALL ON TABLE "public"."friendships" TO "anon";
GRANT ALL ON TABLE "public"."friendships" TO "authenticated";
GRANT ALL ON TABLE "public"."friendships" TO "service_role";



GRANT ALL ON TABLE "public"."profiles" TO "anon";
GRANT ALL ON TABLE "public"."profiles" TO "authenticated";
GRANT ALL ON TABLE "public"."profiles" TO "service_role";



GRANT ALL ON TABLE "public"."push_sends" TO "service_role";



GRANT ALL ON SEQUENCE "public"."push_sends_id_seq" TO "anon";
GRANT ALL ON SEQUENCE "public"."push_sends_id_seq" TO "authenticated";
GRANT ALL ON SEQUENCE "public"."push_sends_id_seq" TO "service_role";



GRANT ALL ON TABLE "public"."push_subscriptions" TO "anon";
GRANT ALL ON TABLE "public"."push_subscriptions" TO "authenticated";
GRANT ALL ON TABLE "public"."push_subscriptions" TO "service_role";



GRANT ALL ON TABLE "public"."room_invites" TO "anon";
GRANT ALL ON TABLE "public"."room_invites" TO "authenticated";
GRANT ALL ON TABLE "public"."room_invites" TO "service_role";



GRANT ALL ON TABLE "public"."room_players" TO "anon";
GRANT ALL ON TABLE "public"."room_players" TO "authenticated";
GRANT ALL ON TABLE "public"."room_players" TO "service_role";



GRANT ALL ON TABLE "public"."rooms" TO "anon";
GRANT ALL ON TABLE "public"."rooms" TO "authenticated";
GRANT ALL ON TABLE "public"."rooms" TO "service_role";



GRANT ALL ON TABLE "public"."votes" TO "anon";
GRANT ALL ON TABLE "public"."votes" TO "authenticated";
GRANT ALL ON TABLE "public"."votes" TO "service_role";



GRANT ALL ON TABLE "public"."words" TO "anon";
GRANT ALL ON TABLE "public"."words" TO "authenticated";
GRANT ALL ON TABLE "public"."words" TO "service_role";









ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "service_role";






ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "service_role";






ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "service_role";

































-- ============================================================================
-- Secret Hitler (هتلر السري) — Slice 3 Mirror (20261225054500)
-- ============================================================================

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

-- 3. public.sh_private_state (STRICTLY LOCKED â€” NOT in Realtime, zero client policies)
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
    'Ù„Ø§Ø¹Ø¨'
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
    when 'five_liberal_policies' then 'ÙØ§Ø² Ø§Ù„Ù„ÙŠØ¨Ø±Ø§Ù„ÙŠÙˆÙ† Ø¨Ø¥Ù‚Ø±Ø§Ø± 5 Ù‚ÙˆØ§Ù†ÙŠÙ† Ù„ÙŠØ¨Ø±Ø§Ù„ÙŠØ©!'
    when 'six_fascist_policies' then 'ÙØ§Ø² Ø§Ù„ÙØ§Ø´ÙŠÙˆÙ† Ø¨Ø¥Ù‚Ø±Ø§Ø± 6 Ù‚ÙˆØ§Ù†ÙŠÙ† ÙØ§Ø´ÙŠØ©!'
    when 'leader_executed' then 'ÙØ§Ø² Ø§Ù„Ù„ÙŠØ¨Ø±Ø§Ù„ÙŠÙˆÙ† Ø¨Ø¹Ø¯ Ø¥Ù‚ØµØ§Ø¡ Ø§Ù„Ø²Ø¹ÙŠÙ… Ø§Ù„Ø³Ø±ÙŠ!'
    when 'leader_elected_chancellor' then 'ÙØ§Ø² Ø§Ù„ÙØ§Ø´ÙŠÙˆÙ† Ø¨Ø§Ù†ØªØ®Ø§Ø¨ Ø§Ù„Ø²Ø¹ÙŠÙ… Ø§Ù„Ø³Ø±ÙŠ Ù…Ø³ØªØ´Ø§Ø±Ø§Ù‹!'
    else case when p_winner = 'liberal' then 'ÙØ§Ø² Ø§Ù„Ù„ÙŠØ¨Ø±Ø§Ù„ÙŠÙˆÙ†!' else 'ÙØ§Ø² Ø§Ù„ÙØ§Ø´ÙŠÙˆÙ†!' end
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
    raise exception 'Ù„Ø§ ØªÙˆØ¬Ø¯ Ø¨Ø·Ø§Ù‚Ø§Øª ÙƒØ§ÙÙŠØ© ÙÙŠ ÙƒÙˆÙ…Ø© Ø§Ù„Ø³Ø­Ø¨';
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
          then 'Ø­Ø§Ù„Ø© ÙÙˆØ¶Ù‰! ØªÙ… Ø¥Ù‚Ø±Ø§Ø± Ù‚Ø§Ù†ÙˆÙ† Ù„ÙŠØ¨Ø±Ø§Ù„ÙŠ Ø¹Ø´ÙˆØ§Ø¦ÙŠØ§Ù‹ ÙˆØªØ¬Ø§Ù‡Ù„ Ø§Ù„ØµÙ„Ø§Ø­ÙŠØ§Øª'
          else 'Ø­Ø§Ù„Ø© ÙÙˆØ¶Ù‰! ØªÙ… Ø¥Ù‚Ø±Ø§Ø± Ù‚Ø§Ù†ÙˆÙ† ÙØ§Ø´ÙŠ Ø¹Ø´ÙˆØ§Ø¦ÙŠØ§Ù‹ ÙˆØªØ¬Ø§Ù‡Ù„ Ø§Ù„ØµÙ„Ø§Ø­ÙŠØ§Øª'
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
    raise exception 'Ù„Ø§ ÙŠÙ…ÙƒÙ† Ø§Ù„ØªØµÙˆÙŠØª Ø®Ø§Ø±Ø¬ Ù…Ø±Ø­Ù„Ø© Ø§Ù„Ø§Ù‚ØªØ±Ø§Ø¹';
  end if;
  if not (p_voter_id = any(v_pub.alive_player_ids)) then
    raise exception 'Ù‡Ø°Ø§ Ø§Ù„Ù„Ø§Ø¹Ø¨ ØºÙŠØ± Ù…Ø¤Ù‡Ù„ Ù„Ù„ØªØµÙˆÙŠØª';
  end if;
  if p_voter_id = any(v_pub.voted_player_ids) then
    raise exception 'ØªÙ… ØªØ³Ø¬ÙŠÙ„ ØµÙˆØªÙƒ Ø¨Ø§Ù„ÙØ¹Ù„';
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
          'text', format('ØªÙ… Ø§Ø¹ØªÙ…Ø§Ø¯ Ø§Ù„Ø­ÙƒÙˆÙ…Ø©: %s (Ø§Ù„Ø±Ø¦ÙŠØ³) Ùˆ%s (Ø§Ù„Ù…Ø³ØªØ´Ø§Ø±) â€” %s/%s', v_pres_name, v_nom_name, v_yes, v_no),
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
          'text', format('Ø±ÙÙØ¶Øª Ø§Ù„Ø­ÙƒÙˆÙ…Ø© (%s/%s) â€” Ù…Ø¤Ø´Ø± Ø§Ù„ÙØ´Ù„ %s/3', v_yes, v_no, least(3, v_pub.election_tracker + 1)),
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
  if not found then raise exception 'Ø­Ø§Ù„Ø© Ø§Ù„Ù„Ø¹Ø¨Ø© ØºÙŠØ± Ù…ÙˆØ¬ÙˆØ¯Ø©'; end if;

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
    raise exception 'Ù„Ø§ ÙŠÙ…ÙƒÙ† Ø§Ù„ØªØ±Ø´ÙŠØ­ Ø®Ø§Ø±Ø¬ Ù…Ø±Ø­Ù„Ø© Ø§Ø®ØªÙŠØ§Ø± Ø§Ù„Ù…Ø³ØªØ´Ø§Ø±';
  end if;

  if not (p_nominee_id = any(v_pub.alive_player_ids)) then
    raise exception 'Ø§Ù„Ù„Ø§Ø¹Ø¨ Ø§Ù„Ù…Ø±Ø´Ø­ ØºÙŠØ± Ù…ØªØ§Ø­';
  end if;
  if p_nominee_id = v_pub.president_id then
    raise exception 'Ù„Ø§ ÙŠÙ…ÙƒÙ† Ù„Ù„Ø±Ø¦ÙŠØ³ ØªØ±Ø´ÙŠØ­ Ù†ÙØ³Ù‡ Ù…Ø³ØªØ´Ø§Ø±Ø§Ù‹';
  end if;
  if p_nominee_id is not distinct from v_pub.prev_chancellor_id then
    raise exception 'Ù„Ø§ ÙŠÙ…ÙƒÙ† ØªØ±Ø´ÙŠØ­ Ø§Ù„Ù…Ø³ØªØ´Ø§Ø± Ø§Ù„Ø³Ø§Ø¨Ù‚ Ù…Ø±Ø© Ù…ØªØªØ§Ù„ÙŠØ©';
  end if;

  v_alive_len := coalesce(array_length(v_pub.alive_player_ids, 1), 0);
  if v_alive_len > 5 and p_nominee_id is not distinct from v_pub.prev_president_id then
    raise exception 'Ù„Ø§ ÙŠÙ…ÙƒÙ† ØªØ±Ø´ÙŠØ­ Ø§Ù„Ø±Ø¦ÙŠØ³ Ø§Ù„Ø³Ø§Ø¨Ù‚ Ø¹Ù†Ø¯Ù…Ø§ ÙŠÙƒÙˆÙ† Ø¹Ø¯Ø¯ Ø§Ù„Ø£Ø­ÙŠØ§Ø¡ Ø£ÙƒØ¨Ø± Ù…Ù† 5';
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
        'text', format('%s ÙŠØ±Ø´Ù‘Ø­ %s Ù„Ù…Ù†ØµØ¨ Ø§Ù„Ù…Ø³ØªØ´Ø§Ø±', v_pres_name, v_nom_name),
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
    raise exception 'Ù„Ø§ ÙŠÙ…ÙƒÙ† Ø§Ø³ØªØ¨Ø¹Ø§Ø¯ Ø¨Ø·Ø§Ù‚Ø© Ø®Ø§Ø±Ø¬ Ø¯ÙˆØ± Ø§Ù„Ø±Ø¦ÙŠØ³ Ø§Ù„ØªØ´Ø±ÙŠØ¹ÙŠ';
  end if;

  v_hand := coalesce(v_priv.legislative_hand, '{}'::text[]);
  if coalesce(array_length(v_hand, 1), 0) <> 3 or p_card_index not in (0, 1, 2) then
    raise exception 'Ø§Ø®ØªÙŠØ§Ø± Ø§Ù„Ø¨Ø·Ø§Ù‚Ø© ØºÙŠØ± ØµØ§Ù„Ø­';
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
    raise exception 'Ù„Ø§ ÙŠÙ…ÙƒÙ† Ø¥Ù‚Ø±Ø§Ø± Ù‚Ø§Ù†ÙˆÙ† Ø®Ø§Ø±Ø¬ Ø¯ÙˆØ± Ø§Ù„Ù…Ø³ØªØ´Ø§Ø± Ø§Ù„ØªØ´Ø±ÙŠØ¹ÙŠ';
  end if;

  v_hand := coalesce(v_priv.legislative_hand, '{}'::text[]);
  if coalesce(array_length(v_hand, 1), 0) <> 2 or p_card_index not in (0, 1) then
    raise exception 'Ø§Ø®ØªÙŠØ§Ø± Ø§Ù„Ø¨Ø·Ø§Ù‚Ø© ØºÙŠØ± ØµØ§Ù„Ø­';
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
          then format('ØªÙ… Ø¥Ù‚Ø±Ø§Ø± Ù‚Ø§Ù†ÙˆÙ† Ù„ÙŠØ¨Ø±Ø§Ù„ÙŠ (%s/5)', v_new_lib)
          else format('ØªÙ… Ø¥Ù‚Ø±Ø§Ø± Ù‚Ø§Ù†ÙˆÙ† ÙØ§Ø´ÙŠ (%s/6)', v_new_fas)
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
    raise exception 'Ù„Ø§ ÙŠÙˆØ¬Ø¯ Ø·Ù„Ø¨ Ù†Ù‚Ø¶ Ù…Ø¹Ù„Ù‘Ù‚ Ø­Ø§Ù„ÙŠØ§Ù‹';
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
          'text', format('ØªÙ… Ù‚Ø¨ÙˆÙ„ Ø­Ù‚ Ø§Ù„Ù†Ù‚Ø¶ ÙˆØ§Ø³ØªØ¨Ø¹Ø§Ø¯ Ø§Ù„Ù‚Ø§Ù†ÙˆÙ†ÙŠÙ† â€” Ù…Ø¤Ø´Ø± Ø§Ù„ÙØ´Ù„ %s/3', v_new_tracker),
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
          'text', 'Ø±ÙØ¶ Ø§Ù„Ø±Ø¦ÙŠØ³ Ø­Ù‚ Ø§Ù„Ù†Ù‚Ø¶ â€” ÙŠØ¬Ø¨ Ø¹Ù„Ù‰ Ø§Ù„Ù…Ø³ØªØ´Ø§Ø± Ø¥Ù‚Ø±Ø§Ø± Ø£Ø­Ø¯ Ø§Ù„Ù‚Ø§Ù†ÙˆÙ†ÙŠÙ†',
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
    raise exception 'Ù„Ø§ ØªÙˆØ¬Ø¯ ØµÙ„Ø§Ø­ÙŠØ© ØªÙ†ÙÙŠØ°ÙŠØ© Ù†Ø´Ø·Ø© Ø­Ø§Ù„ÙŠØ§Ù‹';
  end if;

  if p_target_id is null or not (p_target_id = any(v_pub.alive_player_ids)) then
    raise exception 'Ø§Ù„Ù„Ø§Ø¹Ø¨ Ø§Ù„Ù…Ø³ØªÙ‡Ø¯Ù ØºÙŠØ± Ù…ØªØ§Ø­';
  end if;
  if p_target_id = v_pub.president_id then
    raise exception 'Ù„Ø§ ÙŠÙ…ÙƒÙ† Ù„Ù„Ø±Ø¦ÙŠØ³ Ø§Ø³ØªÙ‡Ø¯Ø§Ù Ù†ÙØ³Ù‡';
  end if;

  v_target_name := public._sh_player_name(v_pub.public_players, p_target_id);

  if v_pub.phase = 'power_investigate' then
    if p_target_id = any(coalesce(v_priv.investigated_player_ids, '{}'::uuid[])) then
      raise exception 'ØªÙ… Ø§Ù„ØªØ­Ù‚ÙŠÙ‚ Ù…Ø¹ Ù‡Ø°Ø§ Ø§Ù„Ù„Ø§Ø¹Ø¨ Ø³Ø§Ø¨Ù‚Ø§Ù‹';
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
          'text', format('Ø­Ù‚Ù‘Ù‚ Ø§Ù„Ø±Ø¦ÙŠØ³ ÙÙŠ ÙˆÙ„Ø§Ø¡ %s', v_target_name),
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
          'text', format('Ø§Ù†ØªØ®Ø§Ø¨Ø§Øª Ø®Ø§ØµØ©! %s ÙŠØªÙˆÙ„Ù‰ Ø§Ù„Ø±Ø¦Ø§Ø³Ø© Ù‡Ø°Ø§ Ø§Ù„Ø¯ÙˆØ±', v_target_name),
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
          'text', format('Ø£Ù‚ØµÙ‰ Ø§Ù„Ø±Ø¦ÙŠØ³ Ø§Ù„Ù„Ø§Ø¹Ø¨ %s', v_target_name),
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
    jsonb_build_object('text', 'Ø¨Ø¯Ø£Øª Ø¬Ù„Ø³Ø© Ø¬Ø¯ÙŠØ¯Ø© â€” Ø§ÙƒØ´Ù Ø¯ÙˆØ±Ùƒ Ø§Ù„Ø³Ø±ÙŠ', 'type', 'start', 'at', now()),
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
  if not found then raise exception 'Ø­Ø§Ù„Ø© Ø§Ù„Ù„Ø¹Ø¨Ø© ØºÙŠØ± Ù…ÙˆØ¬ÙˆØ¯Ø©'; end if;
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
          'text', format('Ø¨Ø¯Ø£Øª Ø§Ù„Ø§Ù†ØªØ®Ø§Ø¨Ø§Øª â€” Ø¯ÙˆØ± %s ÙÙŠ ØªØ±Ø´ÙŠØ­ Ù…Ø³ØªØ´Ø§Ø±', public._sh_player_name(v_pub.public_players, v_pub.president_id)),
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
  if not found then raise exception 'Ø­Ø§Ù„Ø© Ø§Ù„Ù„Ø¹Ø¨Ø© ØºÙŠØ± Ù…ÙˆØ¬ÙˆØ¯Ø©'; end if;
  if v_pub.president_id <> v_uid then raise exception 'Ø§Ù„Ø±Ø¦ÙŠØ³ ÙÙ‚Ø· ÙŠÙ…ÙƒÙ†Ù‡ ØªØ±Ø´ÙŠØ­ Ø§Ù„Ù…Ø³ØªØ´Ø§Ø±'; end if;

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
  if not found then raise exception 'Ø­Ø§Ù„Ø© Ø§Ù„Ù„Ø¹Ø¨Ø© ØºÙŠØ± Ù…ÙˆØ¬ÙˆØ¯Ø©'; end if;

  v_expired := v_pub.deadline_at is not null and now() >= v_pub.deadline_at;

  if v_uid <> v_pub.president_id and v_uid <> v_room.host_id and not v_expired then
    raise exception 'Ù„Ø§ ÙŠÙ…ÙƒÙ† ØªØ®Ø·ÙŠ Ù‡Ø°Ù‡ Ø§Ù„Ù…Ø±Ø­Ù„Ø© Ø§Ù„Ø¢Ù†';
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
  if not found then raise exception 'Ø­Ø§Ù„Ø© Ø§Ù„Ù„Ø¹Ø¨Ø© ØºÙŠØ± Ù…ÙˆØ¬ÙˆØ¯Ø©'; end if;
  if v_pub.president_id <> v_uid then raise exception 'Ø§Ù„Ø±Ø¦ÙŠØ³ ÙÙ‚Ø· ÙŠÙ…ÙƒÙ†Ù‡ Ø§Ø³ØªØ¨Ø¹Ø§Ø¯ Ø¨Ø·Ø§Ù‚Ø©'; end if;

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
  if not found then raise exception 'Ø­Ø§Ù„Ø© Ø§Ù„Ù„Ø¹Ø¨Ø© ØºÙŠØ± Ù…ÙˆØ¬ÙˆØ¯Ø©'; end if;
  if v_pub.chancellor_id <> v_uid then raise exception 'Ø§Ù„Ù…Ø³ØªØ´Ø§Ø± ÙÙ‚Ø· ÙŠÙ…ÙƒÙ†Ù‡ Ø¥Ù‚Ø±Ø§Ø± Ø§Ù„Ù‚Ø§Ù†ÙˆÙ†'; end if;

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
    raise exception 'Ù„Ø§ ÙŠÙ…ÙƒÙ† Ø§Ù‚ØªØ±Ø§Ø­ Ø­Ù‚ Ø§Ù„Ù†Ù‚Ø¶ Ø­Ø§Ù„ÙŠØ§Ù‹';
  end if;
  if v_pub.chancellor_id <> v_uid then raise exception 'Ø§Ù„Ù…Ø³ØªØ´Ø§Ø± ÙÙ‚Ø· ÙŠÙ…ÙƒÙ†Ù‡ Ø§Ù‚ØªØ±Ø§Ø­ Ø­Ù‚ Ø§Ù„Ù†Ù‚Ø¶'; end if;
  if v_pub.fascist_policies < 5 then
    raise exception 'Ø­Ù‚ Ø§Ù„Ù†Ù‚Ø¶ Ù…ØªØ§Ø­ ÙÙ‚Ø· Ø¨Ø¹Ø¯ Ø¥Ù‚Ø±Ø§Ø± 5 Ù‚ÙˆØ§Ù†ÙŠÙ† ÙØ§Ø´ÙŠØ©';
  end if;
  if v_pub.veto_rejected then
    raise exception 'ØªÙ… Ø±ÙØ¶ Ø­Ù‚ Ø§Ù„Ù†Ù‚Ø¶ ÙÙŠ Ù‡Ø°Ù‡ Ø§Ù„Ø¬Ù„Ø³Ø© Ø¨Ø§Ù„ÙØ¹Ù„';
  end if;

  update public.sh_public_state
  set phase = 'veto_pending',
      deadline_at = public._sh_phase_deadline(p_room_id),
      state_version = state_version + 1,
      last_log = jsonb_build_object(
        'text', 'Ø§Ù‚ØªØ±Ø­ Ø§Ù„Ù…Ø³ØªØ´Ø§Ø± Ø­Ù‚ Ø§Ù„Ù†Ù‚Ø¶ â€” Ø¨Ø§Ù†ØªØ¸Ø§Ø± Ù‚Ø±Ø§Ø± Ø§Ù„Ø±Ø¦ÙŠØ³',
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
  if not found then raise exception 'Ø­Ø§Ù„Ø© Ø§Ù„Ù„Ø¹Ø¨Ø© ØºÙŠØ± Ù…ÙˆØ¬ÙˆØ¯Ø©'; end if;
  if v_pub.president_id <> v_uid then raise exception 'Ø§Ù„Ø±Ø¦ÙŠØ³ ÙÙ‚Ø· ÙŠÙ…ÙƒÙ†Ù‡ Ø§Ù„Ø±Ø¯ Ø¹Ù„Ù‰ Ø­Ù‚ Ø§Ù„Ù†Ù‚Ø¶'; end if;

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
  if not found then raise exception 'Ø­Ø§Ù„Ø© Ø§Ù„Ù„Ø¹Ø¨Ø© ØºÙŠØ± Ù…ÙˆØ¬ÙˆØ¯Ø©'; end if;
  if v_pub.president_id <> v_uid then raise exception 'Ø§Ù„Ø±Ø¦ÙŠØ³ ÙÙ‚Ø· ÙŠÙ…ÙƒÙ†Ù‡ Ø§Ø³ØªØ®Ø¯Ø§Ù… Ù‡Ø°Ù‡ Ø§Ù„ØµÙ„Ø§Ø­ÙŠØ©'; end if;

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
  if not found then raise exception 'Ø­Ø§Ù„Ø© Ø§Ù„Ù„Ø¹Ø¨Ø© ØºÙŠØ± Ù…ÙˆØ¬ÙˆØ¯Ø©'; end if;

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

