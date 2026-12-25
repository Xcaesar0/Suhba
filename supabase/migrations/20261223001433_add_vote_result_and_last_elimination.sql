alter table public.rooms
  drop constraint if exists rooms_status_check;

alter table public.rooms
  add constraint rooms_status_check
  check (status = any (array[
    'lobby'::text,
    'reveal'::text,
    'questioning'::text,
    'voting'::text,
    'tie_vote'::text,
    'guess'::text,
    'vote_result'::text,
    'results'::text
  ]));

create or replace function public.cast_vote_and_maybe_advance(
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

create or replace function public.judge_spy_guess(
  p_room_id uuid,
  p_is_correct boolean
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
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

create or replace function public.continue_after_vote_result(p_room_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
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

revoke all on function public.continue_after_vote_result(uuid) from public;
grant execute on function public.continue_after_vote_result(uuid) to authenticated;
