-- Reusable Suhba (صحبة) Backend Matrix Verification Script
-- Run against Supabase project zycmkcsyfzymigmnxfwq via SQL editor or MCP execute_sql.
-- Raises sentinel error 'FULL_BACKEND_MATRIX_PASSED' to force automatic rollback (zero leftover rows).

do $$
declare
  v_h uuid := gen_random_uuid();
  v_p2 uuid := gen_random_uuid();
  v_p3 uuid := gen_random_uuid();
  v_p4 uuid := gen_random_uuid();
  v_p5 uuid := gen_random_uuid();
  v_room uuid;
  v_room5 uuid;
  v_res jsonb;
  v_err boolean;
  v_gp_before int;
  v_gp_after int;
  v_wins_before int;
  v_wins_after int;
  v_status text;
  v_new_host uuid;
begin
  insert into auth.users (id, aud, role, email, is_anonymous, raw_user_meta_data) values
    (v_h,  'authenticated', 'authenticated', v_h::text  || '@m.local', false, '{"display_name":"Host"}'::jsonb),
    (v_p2, 'authenticated', 'authenticated', v_p2::text || '@m.local', false, '{"display_name":"P2"}'::jsonb),
    (v_p3, 'authenticated', 'authenticated', v_p3::text || '@m.local', false, '{"display_name":"P3"}'::jsonb),
    (v_p4, 'authenticated', 'authenticated', v_p4::text || '@m.local', false, '{"display_name":"P4"}'::jsonb),
    (v_p5, 'authenticated', 'authenticated', v_p5::text || '@m.local', false, '{"display_name":"P5"}'::jsonb);

  insert into public.profiles (id, display_name, is_guest)
  values (v_h,'Host',false),(v_p2,'P2',false),(v_p3,'P3',false),(v_p4,'P4',false),(v_p5,'P5',false)
  on conflict (id) do update set is_guest = false;

  -- Scenario A: 3p / 1s Full Lifecycle + Permissions + Tie + Guess + Stats Idempotency + Host Transfer
  insert into public.rooms (code, host_id, game_id, status, settings, active_round)
  values (
    '777111', v_h, 'spy', 'reveal',
    '{"category":"أماكن","spiesCount":1,"rounds":2}'::jsonb,
    jsonb_build_object(
      'roundNumber',1,'categoryName','أماكن','secretWord','مطار',
      'spyIds',jsonb_build_array(v_p2::text),
      'turnOrder',jsonb_build_array(v_h::text,v_p2::text,v_p3::text),
      'currentAskerIndex',0,'currentQuestionRound',1,'totalQuestionRounds',2,
      'tiedPlayerIds','[]'::jsonb,'tieCount',0,'eliminatedPlayerIds','[]'::jsonb,
      'readyForQuestions','[]'::jsonb,'caughtPlayerId',null,'winner',null,'winReason',null
    )
  ) returning id into v_room;

  insert into public.room_players (room_id, user_id, display_name, is_host, is_ready) values
    (v_room, v_h,  'Host', true,  true),
    (v_room, v_p2, 'P2',   false, true),
    (v_room, v_p3, 'P3',   false, true);

  perform set_config('request.jwt.claims', json_build_object('sub',v_h::text,'role','authenticated')::text, true);
  perform public.mark_ready_for_questions(v_room);
  perform set_config('request.jwt.claims', json_build_object('sub',v_p2::text,'role','authenticated')::text, true);
  perform public.mark_ready_for_questions(v_room);
  select status into v_status from public.rooms where id = v_room;
  if v_status <> 'reveal' then raise exception 'A1 FAIL: expected reveal, got %', v_status; end if;

  v_err := false;
  begin perform public.force_start_questions(v_room); exception when others then v_err := true; end;
  if not v_err then raise exception 'A2 FAIL: non-host called force_start_questions'; end if;

  perform set_config('request.jwt.claims', json_build_object('sub',v_p3::text,'role','authenticated')::text, true);
  perform public.mark_ready_for_questions(v_room);
  select status into v_status from public.rooms where id = v_room;
  if v_status <> 'questioning' then raise exception 'A1b FAIL: expected questioning, got %', v_status; end if;

  v_err := false;
  begin perform public.advance_questioning_turn(v_room); exception when others then v_err := true; end;
  if not v_err then raise exception 'A3 FAIL: non-asker non-host called advance_questioning_turn'; end if;

  perform set_config('request.jwt.claims', json_build_object('sub',v_h::text,'role','authenticated')::text, true);
  perform public.advance_questioning_turn(v_room);
  perform public.advance_questioning_turn(v_room);
  perform public.advance_questioning_turn(v_room);

  -- Tie vote -> tie_vote -> 2nd consecutive tie -> questioning
  perform set_config('request.jwt.claims', json_build_object('sub',v_h::text,'role','authenticated')::text, true);
  perform public.cast_vote_and_maybe_advance(v_room, v_p2);
  perform set_config('request.jwt.claims', json_build_object('sub',v_p2::text,'role','authenticated')::text, true);
  perform public.cast_vote_and_maybe_advance(v_room, v_p3);
  perform set_config('request.jwt.claims', json_build_object('sub',v_p3::text,'role','authenticated')::text, true);
  v_res := public.cast_vote_and_maybe_advance(v_room, v_h);
  if (v_res ->> 'status') <> 'tie_vote' then raise exception 'A4 FAIL: %', v_res; end if;

  perform set_config('request.jwt.claims', json_build_object('sub',v_h::text,'role','authenticated')::text, true);
  perform public.cast_vote_and_maybe_advance(v_room, v_p2);
  perform set_config('request.jwt.claims', json_build_object('sub',v_p2::text,'role','authenticated')::text, true);
  perform public.cast_vote_and_maybe_advance(v_room, v_p3);
  perform set_config('request.jwt.claims', json_build_object('sub',v_p3::text,'role','authenticated')::text, true);
  v_res := public.cast_vote_and_maybe_advance(v_room, v_h);
  if (v_res ->> 'status') <> 'questioning' then raise exception 'A5 FAIL: %', v_res; end if;

  -- Catch spy -> guess -> non-host blocked -> wrong guess -> citizens win + idempotent stats
  update public.rooms set status = 'voting' where id = v_room;
  perform set_config('request.jwt.claims', json_build_object('sub',v_h::text,'role','authenticated')::text, true);
  perform public.cast_vote_and_maybe_advance(v_room, v_p2);
  perform set_config('request.jwt.claims', json_build_object('sub',v_p3::text,'role','authenticated')::text, true);
  perform public.cast_vote_and_maybe_advance(v_room, v_p2);
  perform set_config('request.jwt.claims', json_build_object('sub',v_p2::text,'role','authenticated')::text, true);
  v_res := public.cast_vote_and_maybe_advance(v_room, v_h);
  if (v_res ->> 'status') <> 'guess' then raise exception 'A6 FAIL: %', v_res; end if;

  v_err := false;
  begin perform public.judge_spy_guess(v_room, true); exception when others then v_err := true; end;
  if not v_err then raise exception 'A7 FAIL: non-host called judge_spy_guess'; end if;

  select games_played, wins into v_gp_before, v_wins_before from public.profiles where id = v_h;
  perform set_config('request.jwt.claims', json_build_object('sub',v_h::text,'role','authenticated')::text, true);
  v_res := public.judge_spy_guess(v_room, false);
  if (v_res ->> 'status') <> 'results' or (v_res -> 'active_round' ->> 'winner') <> 'citizens' then
    raise exception 'A8 FAIL: %', v_res;
  end if;

  perform public.record_spy_round_results(v_room);
  select games_played, wins into v_gp_after, v_wins_after from public.profiles where id = v_h;
  if v_gp_after <> v_gp_before + 1 or v_wins_after <> v_wins_before + 1 then
    raise exception 'A8 IDEMPOTENCY FAIL: gp %->%, wins %->%', v_gp_before, v_gp_after, v_wins_before, v_wins_after;
  end if;

  v_res := public.leave_room(v_room);
  v_new_host := (v_res ->> 'new_host_id')::uuid;
  if v_new_host is null or v_new_host = v_h then raise exception 'A9 FAIL: %', v_res; end if;

  -- Scenario B: 5p / 2s Parity + Multi-Round Elimination + Force Tally + Eliminated Guards
  insert into public.rooms (code, host_id, game_id, status, settings, active_round)
  values (
    '777222', v_h, 'spy', 'voting',
    '{"category":"أماكن","spiesCount":2,"rounds":3}'::jsonb,
    jsonb_build_object(
      'roundNumber',1,'categoryName','أماكن','secretWord','مستشفى',
      'spyIds',jsonb_build_array(v_p2::text, v_p3::text),
      'turnOrder',jsonb_build_array(v_h::text,v_p2::text,v_p3::text,v_p4::text,v_p5::text),
      'currentAskerIndex',0,'currentQuestionRound',1,'totalQuestionRounds',3,
      'tiedPlayerIds','[]'::jsonb,'tieCount',0,'eliminatedPlayerIds','[]'::jsonb,
      'readyForQuestions','[]'::jsonb,'caughtPlayerId',null,'winner',null,'winReason',null
    )
  ) returning id into v_room5;

  insert into public.room_players (room_id, user_id, display_name, is_host, is_ready) values
    (v_room5, v_h, 'Host', true, true), (v_room5, v_p2, 'P2', false, true),
    (v_room5, v_p3, 'P3', false, true), (v_room5, v_p4, 'P4', false, true),
    (v_room5, v_p5, 'P5', false, true);

  perform set_config('request.jwt.claims', json_build_object('sub',v_h::text,'role','authenticated')::text, true);
  perform public.cast_vote_and_maybe_advance(v_room5, v_p4);
  perform set_config('request.jwt.claims', json_build_object('sub',v_p2::text,'role','authenticated')::text, true);
  perform public.cast_vote_and_maybe_advance(v_room5, v_p4);
  perform set_config('request.jwt.claims', json_build_object('sub',v_p3::text,'role','authenticated')::text, true);
  perform public.cast_vote_and_maybe_advance(v_room5, v_p4);
  perform set_config('request.jwt.claims', json_build_object('sub',v_p5::text,'role','authenticated')::text, true);
  perform public.cast_vote_and_maybe_advance(v_room5, v_p4);
  perform set_config('request.jwt.claims', json_build_object('sub',v_p4::text,'role','authenticated')::text, true);
  v_res := public.cast_vote_and_maybe_advance(v_room5, v_p2);
  if (v_res ->> 'status') <> 'results' then raise exception 'B1 FAIL: %', v_res; end if;

  delete from public.votes where room_id = v_room5;
  update public.rooms set status = 'guess', active_round = jsonb_build_object(
    'roundNumber',2,'categoryName','أماكن','secretWord','مستشفى',
    'spyIds',jsonb_build_array(v_p2::text, v_p3::text),
    'turnOrder',jsonb_build_array(v_h::text,v_p2::text,v_p3::text,v_p4::text,v_p5::text),
    'currentAskerIndex',0,'currentQuestionRound',1,'totalQuestionRounds',3,
    'tiedPlayerIds','[]'::jsonb,'tieCount',0,'eliminatedPlayerIds','[]'::jsonb,
    'readyForQuestions','[]'::jsonb,'caughtPlayerId',v_p2::text,'winner',null,'winReason',null
  ) where id = v_room5;

  perform set_config('request.jwt.claims', json_build_object('sub',v_h::text,'role','authenticated')::text, true);
  v_res := public.judge_spy_guess(v_room5, false);
  if (v_res ->> 'status') <> 'vote_result' then raise exception 'B2 FAIL: %', v_res; end if;

  perform set_config('request.jwt.claims', json_build_object('sub',v_p3::text,'role','authenticated')::text, true);
  v_err := false;
  begin perform public.continue_after_vote_result(v_room5); exception when others then v_err := true; end;
  if not v_err then raise exception 'B3 FAIL: non-host called continue_after_vote_result'; end if;

  perform set_config('request.jwt.claims', json_build_object('sub',v_h::text,'role','authenticated')::text, true);
  perform public.continue_after_vote_result(v_room5);

  update public.rooms set status = 'voting' where id = v_room5;
  perform set_config('request.jwt.claims', json_build_object('sub',v_p2::text,'role','authenticated')::text, true);
  v_err := false;
  begin perform public.cast_vote_and_maybe_advance(v_room5, v_p3); exception when others then v_err := true; end;
  if not v_err then raise exception 'B4 FAIL: eliminated voted'; end if;

  perform set_config('request.jwt.claims', json_build_object('sub',v_h::text,'role','authenticated')::text, true);
  v_err := false;
  begin perform public.cast_vote_and_maybe_advance(v_room5, v_p2); exception when others then v_err := true; end;
  if not v_err then raise exception 'B4b FAIL: voted for eliminated'; end if;

  perform public.cast_vote_and_maybe_advance(v_room5, v_p3);
  perform set_config('request.jwt.claims', json_build_object('sub',v_p4::text,'role','authenticated')::text, true);
  v_err := false;
  begin perform public.force_tally_votes(v_room5); exception when others then v_err := true; end;
  if not v_err then raise exception 'B5 FAIL: non-host called force_tally_votes'; end if;

  perform set_config('request.jwt.claims', json_build_object('sub',v_h::text,'role','authenticated')::text, true);
  v_res := public.force_tally_votes(v_room5);
  if (v_res ->> 'status') <> 'guess' then raise exception 'B5b FAIL: %', v_res; end if;

  v_res := public.judge_spy_guess(v_room5, false);
  if (v_res ->> 'status') <> 'results' or (v_res -> 'active_round' ->> 'winner') <> 'citizens' then
    raise exception 'B6 FAIL: %', v_res;
  end if;

  raise exception 'FULL_BACKEND_MATRIX_PASSED';
end;
$$;
