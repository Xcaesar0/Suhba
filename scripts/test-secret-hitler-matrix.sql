-- Reusable Secret Hitler (هتلر السري) Backend Matrix Verification Script
-- Run against Supabase project zycmkcsyfzymigmnxfwq via SQL editor or MCP execute_sql.
-- Raises sentinel error 'SH_BACKEND_MATRIX_PASSED' to force automatic rollback (zero leftover rows).

do $$
declare
  v_users uuid[] := '{}'::uuid[];
  v_r5 uuid;
  v_r7 uuid;
  v_r9 uuid;
  v_res jsonb;
  v_pub public.sh_public_state%rowtype;
  v_priv public.sh_private_state%rowtype;
  v_err boolean;
  v_ldr uuid;
  v_fas uuid[];
  v_lib uuid[];
  v_pres uuid;
  v_nom uuid;
  v_other uuid;
  v_i int;
  v_u uuid;
  v_st jsonb;
  v_gp_before int;
  v_gp_after int;
  v_wins_before int;
  v_wins_after int;
  v_guest_gp int;
  v_normal_next uuid;
  v_saved_next uuid;
  v_top text;
  v_settings jsonb;
begin
  -- Create 10 users (index 10 is guest to verify stats exclusion)
  for v_i in 1..10 loop
    v_u := gen_random_uuid();
    v_users := array_append(v_users, v_u);
    insert into auth.users (id, aud, role, email, is_anonymous, raw_user_meta_data)
    values (
      v_u, 'authenticated', 'authenticated',
      v_u::text || '@sh-matrix.local', (v_i = 10),
      jsonb_build_object('display_name', 'P' || v_i::text)
    );
    insert into public.profiles (id, display_name, is_guest)
    values (v_u, 'P' || v_i::text, (v_i = 10))
    on conflict (id) do update set is_guest = (v_i = 10);
  end loop;

  -- =========================================================================
  -- 1. switch_room_game widens to 'secret-hitler' without wiping Spy/Coup keys
  -- =========================================================================
  insert into public.rooms (code, host_id, game_id, status, settings)
  values ('910005', v_users[1], 'spy', 'lobby', '{"category":"أماكن","spiesCount":1,"rounds":2,"responseTimeoutSec":15}'::jsonb)
  returning id into v_r5;

  for v_i in 1..5 loop
    insert into public.room_players (room_id, user_id, display_name, is_host, is_ready)
    values (v_r5, v_users[v_i], 'P' || v_i::text, v_i = 1, true);
  end loop;

  perform set_config('request.jwt.claims', json_build_object('sub', v_users[1]::text, 'role', 'authenticated')::text, true);
  v_res := public.switch_room_game(v_r5, 'secret-hitler');
  select settings into v_settings from public.rooms where id = v_r5;
  if (v_settings ->> 'category') <> 'أماكن'
     or (v_settings ->> 'responseTimeoutSec')::int <> 15
     or (v_settings ? 'timerSeconds')
     or (v_settings ->> 'narratorEnabled')::boolean <> false
     or (v_settings ->> 'narratorVoicePack') <> 'default' then
    raise exception 'T1 FAIL: switch_room_game settings merge bad: %', v_settings;
  end if;

  -- =========================================================================
  -- 2. 5p role counts & knowledge (Leader knows Fascist & vice versa)
  -- =========================================================================
  perform public.start_secret_hitler_round(v_r5);
  select * into v_pub from public.sh_public_state where room_id = v_r5;
  select * into v_priv from public.sh_private_state where room_id = v_r5;

  if v_pub.draw_count <> 17 or array_length(v_priv.draw_pile, 1) <> 17 then
    raise exception 'T2a FAIL: expected 17 cards';
  end if;

  select kv.key::uuid into v_ldr from jsonb_each_text(v_priv.roles) kv where kv.value = 'leader';
  select array_agg(kv.key::uuid) into v_fas from jsonb_each_text(v_priv.roles) kv where kv.value = 'fascist';
  select array_agg(kv.key::uuid) into v_lib from jsonb_each_text(v_priv.roles) kv where kv.value = 'liberal';

  if v_ldr is null or array_length(v_fas, 1) <> 1 or array_length(v_lib, 1) <> 3 then
    raise exception 'T2b FAIL: 5p role counts wrong: %', v_priv.roles;
  end if;

  -- Leader knows Fascist in 5p
  perform set_config('request.jwt.claims', json_build_object('sub', v_ldr::text, 'role', 'authenticated')::text, true);
  v_st := public.sh_get_my_private_state(v_r5);
  if jsonb_array_length(v_st -> 'knownAllies') <> 1 or (v_st -> 'knownAllies' -> 0 ->> 'userId') <> v_fas[1]::text then
    raise exception 'T2c FAIL: 5p leader should know fascist: %', v_st;
  end if;

  -- Fascist knows Leader in 5p
  perform set_config('request.jwt.claims', json_build_object('sub', v_fas[1]::text, 'role', 'authenticated')::text, true);
  v_st := public.sh_get_my_private_state(v_r5);
  if jsonb_array_length(v_st -> 'knownAllies') <> 1 or (v_st -> 'knownAllies' -> 0 ->> 'userId') <> v_ldr::text then
    raise exception 'T2d FAIL: 5p fascist should know leader: %', v_st;
  end if;

  -- Liberal knows nobody
  perform set_config('request.jwt.claims', json_build_object('sub', v_lib[1]::text, 'role', 'authenticated')::text, true);
  v_st := public.sh_get_my_private_state(v_r5);
  if jsonb_array_length(v_st -> 'knownAllies') <> 0 then
    raise exception 'T2e FAIL: liberal should know nobody: %', v_st;
  end if;

  -- =========================================================================
  -- 3. Security: direct SELECT on sh_private_state blocked for authenticated
  -- =========================================================================
  v_err := false;
  begin
    set local role authenticated;
    perform 1 from public.sh_private_state where room_id = v_r5;
  exception when insufficient_privilege then
    v_err := true;
  end;
  reset role;
  if not v_err then
    raise exception 'T3 FAIL: authenticated should not SELECT sh_private_state';
  end if;

  -- =========================================================================
  -- 4. 7p & 9p role counts and knowledge (Leader does NOT know Fascists)
  -- =========================================================================
  insert into public.rooms (code, host_id, game_id, status, settings)
  values ('910007', v_users[1], 'secret-hitler', 'lobby', '{"narratorEnabled":false,"narratorVoicePack":"default"}'::jsonb)
  returning id into v_r7;
  for v_i in 1..7 loop
    insert into public.room_players (room_id, user_id, display_name, is_host, is_ready)
    values (v_r7, v_users[v_i], 'P' || v_i::text, v_i = 1, true);
  end loop;
  perform set_config('request.jwt.claims', json_build_object('sub', v_users[1]::text, 'role', 'authenticated')::text, true);
  perform public.start_secret_hitler_round(v_r7);
  select * into v_priv from public.sh_private_state where room_id = v_r7;
  select kv.key::uuid into v_ldr from jsonb_each_text(v_priv.roles) kv where kv.value = 'leader';
  select array_agg(kv.key::uuid) into v_fas from jsonb_each_text(v_priv.roles) kv where kv.value = 'fascist';
  if array_length(v_fas, 1) <> 2 then raise exception 'T4a FAIL: 7p fascist count'; end if;

  perform set_config('request.jwt.claims', json_build_object('sub', v_ldr::text, 'role', 'authenticated')::text, true);
  v_st := public.sh_get_my_private_state(v_r7);
  if jsonb_array_length(v_st -> 'knownAllies') <> 0 then
    raise exception 'T4b FAIL: 7p leader must not know fascists: %', v_st;
  end if;

  perform set_config('request.jwt.claims', json_build_object('sub', v_fas[1]::text, 'role', 'authenticated')::text, true);
  v_st := public.sh_get_my_private_state(v_r7);
  if jsonb_array_length(v_st -> 'knownAllies') <> 2 then
    raise exception 'T4c FAIL: 7p fascist must know other fascist + leader: %', v_st;
  end if;

  -- 9p
  insert into public.rooms (code, host_id, game_id, status, settings)
  values ('910009', v_users[1], 'secret-hitler', 'lobby', '{"narratorEnabled":false,"narratorVoicePack":"default"}'::jsonb)
  returning id into v_r9;
  for v_i in 1..9 loop
    insert into public.room_players (room_id, user_id, display_name, is_host, is_ready)
    values (v_r9, v_users[v_i], 'P' || v_i::text, v_i = 1, true);
  end loop;
  perform set_config('request.jwt.claims', json_build_object('sub', v_users[1]::text, 'role', 'authenticated')::text, true);
  perform public.start_secret_hitler_round(v_r9);
  select * into v_priv from public.sh_private_state where room_id = v_r9;
  select array_agg(kv.key::uuid) into v_fas from jsonb_each_text(v_priv.roles) kv where kv.value = 'fascist';
  if array_length(v_fas, 1) <> 3 then raise exception 'T4d FAIL: 9p fascist count'; end if;

  -- =========================================================================
  -- 5. Ready -> Nomination -> Voting (last_votes hidden mid-vote) -> Legislative
  -- =========================================================================
  for v_i in 1..5 loop
    perform set_config('request.jwt.claims', json_build_object('sub', v_users[v_i]::text, 'role', 'authenticated')::text, true);
    perform public.sh_mark_ready(v_r5);
  end loop;
  select * into v_pub from public.sh_public_state where room_id = v_r5;
  if v_pub.phase <> 'nomination' or v_pub.revealed_roles is not null or v_pub.deadline_at is not null then
    raise exception 'T5a FAIL: expected nomination with hidden roles and null deadline_at';
  end if;
  -- Decision phases must NOT resolve via sh_resolve_timeout
  v_res := public.sh_resolve_timeout(v_r5);
  if (v_res ->> 'resolved')::boolean <> false or (v_res ->> 'reason') <> 'not_transient_phase' then
    raise exception 'T5a2 FAIL: sh_resolve_timeout should ignore decision phase: %', v_res;
  end if;

  v_pres := v_pub.president_id;
  select u into v_nom from unnest(v_pub.alive_player_ids) u where u <> v_pres limit 1;
  select u into v_other from unnest(v_pub.alive_player_ids) u where u <> v_pres and u <> v_nom limit 1;

  perform set_config('request.jwt.claims', json_build_object('sub', v_pres::text, 'role', 'authenticated')::text, true);
  perform public.sh_nominate_chancellor(v_r5, v_nom);

  -- Cast 1 vote, verify last_votes stays NULL
  perform public.sh_cast_vote(v_r5, true);
  select * into v_pub from public.sh_public_state where room_id = v_r5;
  if v_pub.last_votes is not null then
    raise exception 'T5b FAIL: last_votes leaked mid-voting';
  end if;

  -- Cast remaining 4 votes (all approve)
  for v_u in select u from unnest(v_pub.alive_player_ids) u where u <> v_pres loop
    perform set_config('request.jwt.claims', json_build_object('sub', v_u::text, 'role', 'authenticated')::text, true);
    perform public.sh_cast_vote(v_r5, true);
  end loop;

  select * into v_pub from public.sh_public_state where room_id = v_r5;
  if v_pub.phase <> 'vote_result' or v_pub.last_votes is null or jsonb_array_length(v_pub.last_votes) <> 5 then
    raise exception 'T5c FAIL: expected vote_result with 5 revealed votes';
  end if;

  -- Continue -> legislative_president (3 cards private to President only)
  perform set_config('request.jwt.claims', json_build_object('sub', v_pres::text, 'role', 'authenticated')::text, true);
  perform public.sh_continue_phase(v_r5);
  v_st := public.sh_get_my_private_state(v_r5);
  if jsonb_array_length(v_st -> 'legislativeHand') <> 3 then
    raise exception 'T5d FAIL: president should see 3 cards';
  end if;

  perform set_config('request.jwt.claims', json_build_object('sub', v_other::text, 'role', 'authenticated')::text, true);
  v_st := public.sh_get_my_private_state(v_r5);
  if (v_st -> 'legislativeHand') <> 'null'::jsonb then
    raise exception 'T5e FAIL: non-president leaked legislativeHand: %', v_st;
  end if;

  -- President discards index 0 -> Chancellor enacts index 0 -> policy_enacted
  perform set_config('request.jwt.claims', json_build_object('sub', v_pres::text, 'role', 'authenticated')::text, true);
  perform public.sh_president_discard(v_r5, 0);

  -- Veto blocked when fascist_policies < 5
  v_err := false;
  perform set_config('request.jwt.claims', json_build_object('sub', v_nom::text, 'role', 'authenticated')::text, true);
  begin perform public.sh_chancellor_propose_veto(v_r5); exception when others then v_err := true; end;
  if not v_err then raise exception 'T5f FAIL: veto allowed before 5 fascist policies'; end if;

  perform public.sh_chancellor_enact(v_r5, 0);
  select * into v_pub from public.sh_public_state where room_id = v_r5;
  if v_pub.phase <> 'policy_enacted' then
    raise exception 'T5g FAIL: expected policy_enacted, got %', v_pub.phase;
  end if;

  -- =========================================================================
  -- 6. Term limits (7p prev president blocked when alive > 5) & 3 rejections -> Chaos
  -- =========================================================================
  for v_i in 1..7 loop
    perform set_config('request.jwt.claims', json_build_object('sub', v_users[v_i]::text, 'role', 'authenticated')::text, true);
    perform public.sh_mark_ready(v_r7);
  end loop;
  select * into v_pub from public.sh_public_state where room_id = v_r7;
  v_pres := v_pub.president_id;
  select u into v_nom from unnest(v_pub.alive_player_ids) u where u <> v_pres limit 1;
  select u into v_other from unnest(v_pub.alive_player_ids) u where u <> v_pres and u <> v_nom limit 1;

  -- Set prev_president & prev_chancellor manually to assert term limit
  update public.sh_public_state
  set prev_president_id = v_nom,
      prev_chancellor_id = v_other
  where room_id = v_r7;

  perform set_config('request.jwt.claims', json_build_object('sub', v_pres::text, 'role', 'authenticated')::text, true);
  v_err := false;
  begin perform public.sh_nominate_chancellor(v_r7, v_nom); exception when others then v_err := true; end;
  if not v_err then raise exception 'T6a FAIL: prev president allowed at 7p'; end if;
  v_err := false;
  begin perform public.sh_nominate_chancellor(v_r7, v_other); exception when others then v_err := true; end;
  if not v_err then raise exception 'T6b FAIL: prev chancellor allowed'; end if;

  -- Clear term limits and force 3 rejected votes -> chaos
  update public.sh_public_state
  set prev_president_id = null, prev_chancellor_id = null, election_tracker = 2, fascist_policies = 1
  where room_id = v_r7;
  select draw_pile[1] into v_top from public.sh_private_state where room_id = v_r7;

  perform public.sh_nominate_chancellor(v_r7, v_nom);
  for v_u in select u from unnest(v_pub.alive_player_ids) u loop
    perform set_config('request.jwt.claims', json_build_object('sub', v_u::text, 'role', 'authenticated')::text, true);
    perform public.sh_cast_vote(v_r7, false);
  end loop;
  perform set_config('request.jwt.claims', json_build_object('sub', v_pres::text, 'role', 'authenticated')::text, true);
  perform public.sh_continue_phase(v_r7);
  select * into v_pub from public.sh_public_state where room_id = v_r7;
  if v_pub.phase <> 'chaos' or v_pub.election_tracker <> 0 or v_pub.last_policy <> v_top then
    raise exception 'T6c FAIL: chaos expected (phase=%, tracker=%, last=%, top=%)', v_pub.phase, v_pub.election_tracker, v_pub.last_policy, v_top;
  end if;

  -- =========================================================================
  -- 7. Executive Powers on 7p: investigate (Leader -> 'fascist' + no dupe), special_election, execution
  -- =========================================================================
  select * into v_priv from public.sh_private_state where room_id = v_r7;
  select kv.key::uuid into v_ldr from jsonb_each_text(v_priv.roles) kv where kv.value = 'leader';
  select * into v_pub from public.sh_public_state where room_id = v_r7;
  v_pres := v_pub.president_id;
  if v_pres = v_ldr then
    select u into v_pres from unnest(v_pub.alive_player_ids) u where u <> v_ldr limit 1;
    update public.sh_public_state set president_id = v_pres where room_id = v_r7;
  end if;

  -- Investigate Leader -> must report 'fascist'
  update public.sh_public_state set phase = 'power_investigate' where room_id = v_r7;
  perform set_config('request.jwt.claims', json_build_object('sub', v_pres::text, 'role', 'authenticated')::text, true);
  v_res := public.sh_executive_action(v_r7, v_ldr);
  if (v_res ->> 'party') <> 'fascist' then
    raise exception 'T7a FAIL: investigating leader must report fascist: %', v_res;
  end if;
  -- Non-president cannot see investigationResult
  select u into v_other from unnest(v_pub.alive_player_ids) u where u <> v_pres limit 1;
  perform set_config('request.jwt.claims', json_build_object('sub', v_other::text, 'role', 'authenticated')::text, true);
  v_st := public.sh_get_my_private_state(v_r7);
  if (v_st -> 'investigationResult') <> 'null'::jsonb then
    raise exception 'T7b FAIL: non-president leaked investigationResult';
  end if;

  -- Duplicate investigation blocked
  update public.sh_public_state set phase = 'power_investigate' where room_id = v_r7;
  perform set_config('request.jwt.claims', json_build_object('sub', v_pres::text, 'role', 'authenticated')::text, true);
  v_err := false;
  begin perform public.sh_executive_action(v_r7, v_ldr); exception when others then v_err := true; end;
  if not v_err then raise exception 'T7c FAIL: duplicate investigation allowed'; end if;

  -- Special election saves normal next president and restores it after
  v_normal_next := public._sh_next_alive_clockwise(v_pub.player_order, v_pub.alive_player_ids, v_pres);
  select u into v_other from unnest(v_pub.alive_player_ids) u where u <> v_pres and u <> v_normal_next limit 1;
  update public.sh_public_state set phase = 'power_special_election', special_next_president_id = null where room_id = v_r7;
  perform public.sh_executive_action(v_r7, v_other);
  select special_next_president_id into v_saved_next from public.sh_public_state where room_id = v_r7;
  if v_saved_next <> v_normal_next then
    raise exception 'T7d FAIL: special election did not save normal next president';
  end if;
  perform public._sh_advance_president(v_r7);
  select president_id into v_u from public.sh_public_state where room_id = v_r7;
  if v_u <> v_normal_next then
    raise exception 'T7e FAIL: normal rotation not restored after special election';
  end if;

  -- Peek power on 5p
  update public.sh_public_state set phase = 'policy_enacted', last_policy = 'fascist', fascist_policies = 3 where room_id = v_r5;
  select president_id into v_pres from public.sh_public_state where room_id = v_r5;
  perform set_config('request.jwt.claims', json_build_object('sub', v_pres::text, 'role', 'authenticated')::text, true);
  perform public.sh_continue_phase(v_r5);
  v_st := public.sh_get_my_private_state(v_r5);
  if jsonb_array_length(v_st -> 'peekedCards') <> 3 then
    raise exception 'T7f FAIL: peekedCards should have 3 cards';
  end if;

  -- =========================================================================
  -- 8. Veto at 5 Fascist policies (reject blocks 2nd veto; approve discards + tracker +1)
  -- =========================================================================
  update public.sh_public_state
  set phase = 'legislative_chancellor', fascist_policies = 5, veto_rejected = false, election_tracker = 0
  where room_id = v_r5;
  update public.sh_private_state set legislative_hand = array['fascist','liberal'] where room_id = v_r5;
  select president_id, chancellor_id into v_pres, v_nom from public.sh_public_state where room_id = v_r5;
  if v_nom is null then
    select u into v_nom from unnest((select alive_player_ids from public.sh_public_state where room_id = v_r5)) u where u <> v_pres limit 1;
    update public.sh_public_state set chancellor_id = v_nom where room_id = v_r5;
  end if;

  perform set_config('request.jwt.claims', json_build_object('sub', v_nom::text, 'role', 'authenticated')::text, true);
  perform public.sh_chancellor_propose_veto(v_r5);
  perform set_config('request.jwt.claims', json_build_object('sub', v_pres::text, 'role', 'authenticated')::text, true);
  perform public.sh_president_respond_veto(v_r5, false);

  perform set_config('request.jwt.claims', json_build_object('sub', v_nom::text, 'role', 'authenticated')::text, true);
  v_err := false;
  begin perform public.sh_chancellor_propose_veto(v_r5); exception when others then v_err := true; end;
  if not v_err then raise exception 'T8a FAIL: 2nd veto allowed after rejection'; end if;

  update public.sh_public_state set veto_rejected = false where room_id = v_r5;
  perform public.sh_chancellor_propose_veto(v_r5);
  perform set_config('request.jwt.claims', json_build_object('sub', v_pres::text, 'role', 'authenticated')::text, true);
  perform public.sh_president_respond_veto(v_r5, true);
  select * into v_pub from public.sh_public_state where room_id = v_r5;
  if v_pub.election_tracker <> 1 or v_pub.phase <> 'nomination' then
    raise exception 'T8b FAIL: veto approve should increment tracker and advance: %', v_pub.phase;
  end if;

  -- =========================================================================
  -- 9. Leader elected Chancellor at >= 3 Fascist -> vote_result then results (Fascist win)
  -- =========================================================================
  select * into v_priv from public.sh_private_state where room_id = v_r7;
  select kv.key::uuid into v_ldr from jsonb_each_text(v_priv.roles) kv where kv.value = 'leader';
  select * into v_pub from public.sh_public_state where room_id = v_r7;
  select u into v_pres from unnest(v_pub.alive_player_ids) u where u <> v_ldr limit 1;
  update public.sh_public_state
  set phase = 'nomination', president_id = v_pres, fascist_policies = 3,
      prev_president_id = null, prev_chancellor_id = null
  where room_id = v_r7;

  perform set_config('request.jwt.claims', json_build_object('sub', v_pres::text, 'role', 'authenticated')::text, true);
  perform public.sh_nominate_chancellor(v_r7, v_ldr);
  for v_u in select u from unnest(v_pub.alive_player_ids) u loop
    perform set_config('request.jwt.claims', json_build_object('sub', v_u::text, 'role', 'authenticated')::text, true);
    perform public.sh_cast_vote(v_r7, true);
  end loop;
  select * into v_pub from public.sh_public_state where room_id = v_r7;
  if v_pub.phase <> 'vote_result' then
    raise exception 'T9a FAIL: leader election should stop at vote_result first';
  end if;

  perform set_config('request.jwt.claims', json_build_object('sub', v_pres::text, 'role', 'authenticated')::text, true);
  perform public.sh_continue_phase(v_r7);
  select * into v_pub from public.sh_public_state where room_id = v_r7;
  if v_pub.phase <> 'results' or v_pub.winner <> 'fascist' or v_pub.win_reason <> 'leader_elected_chancellor' or v_pub.revealed_roles is null then
    raise exception 'T9b FAIL: expected fascist win leader_elected_chancellor: %, %, %', v_pub.phase, v_pub.winner, v_pub.win_reason;
  end if;

  -- =========================================================================
  -- 10. Execution of Leader -> Liberal win + Guest-excluded idempotent stats
  -- =========================================================================
  insert into public.rooms (code, host_id, game_id, status, settings)
  values ('910010', v_users[1], 'secret-hitler', 'lobby', '{"narratorEnabled":false,"narratorVoicePack":"default"}'::jsonb)
  returning id into v_r9;
  -- Include guest user 10
  for v_i in 6..10 loop
    insert into public.room_players (room_id, user_id, display_name, is_host, is_ready)
    values (v_r9, v_users[v_i], 'P' || v_i::text, v_i = 6, true);
  end loop;
  update public.rooms set host_id = v_users[6] where id = v_r9;
  perform set_config('request.jwt.claims', json_build_object('sub', v_users[6]::text, 'role', 'authenticated')::text, true);
  perform public.start_secret_hitler_round(v_r9);

  select * into v_priv from public.sh_private_state where room_id = v_r9;
  select kv.key::uuid into v_ldr from jsonb_each_text(v_priv.roles) kv where kv.value = 'leader';
  select array_agg(kv.key::uuid) into v_lib from jsonb_each_text(v_priv.roles) kv where kv.value = 'liberal';
  select u into v_pres from unnest((select alive_player_ids from public.sh_public_state where room_id = v_r9)) u where u <> v_ldr limit 1;
  update public.sh_public_state set phase = 'power_execution', president_id = v_pres where room_id = v_r9;

  -- Pick a non-guest liberal for stats assertion
  select u into v_other from unnest(v_lib) u where u <> v_users[10] limit 1;
  select games_played, wins into v_gp_before, v_wins_before from public.profiles where id = v_other;

  perform set_config('request.jwt.claims', json_build_object('sub', v_pres::text, 'role', 'authenticated')::text, true);
  perform public.sh_executive_action(v_r9, v_ldr);
  -- Repeat _sh_finish_if_winner to prove idempotency
  perform public._sh_finish_if_winner(v_r9, 'liberal', 'leader_executed');

  select games_played, wins into v_gp_after, v_wins_after from public.profiles where id = v_other;
  select games_played into v_guest_gp from public.profiles where id = v_users[10];

  if v_gp_after <> v_gp_before + 1 or v_wins_after <> v_wins_before + 1 or v_guest_gp <> 0 then
    raise exception 'T10 FAIL: stats wrong (gp %->%, wins %->%, guest_gp=%)', v_gp_before, v_gp_after, v_wins_before, v_wins_after, v_guest_gp;
  end if;

  raise exception 'SH_BACKEND_MATRIX_PASSED';
end $$;
