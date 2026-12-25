import { supabase, isSupabaseConfigured } from './supabase';
import type {
  ActiveRound,
  RoomPlayerRecord,
  RoomRecord,
  VoteRecord,
} from './rooms';

function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

interface WordWithCategory {
  word_ar: string;
  categories: { name_ar: string } | { name_ar: string }[] | null;
}

async function pickRandomSecretWord(selectedCategory: string): Promise<{
  categoryName: string;
  secretWord: string;
}> {
  if (!isSupabaseConfigured || !supabase) {
    return { categoryName: 'مشاهير', secretWord: 'محمد صلاح' };
  }

  const isRandomAll =
    !selectedCategory ||
    selectedCategory === 'الكل (عشوائي)' ||
    selectedCategory === 'عشوائي';

  const { data, error } = await supabase
    .from('words')
    .select('word_ar, categories(name_ar)')
    .eq('is_active', true);

  if (error) {
    throw new Error('تعذر جلب كلمات اللعبة، حاول مرة أخرى');
  }

  const rows = ((data as WordWithCategory[]) ?? [])
    .map((row) => {
      const catObj = Array.isArray(row.categories)
        ? row.categories[0]
        : row.categories;
      return {
        word_ar: row.word_ar,
        categoryName: catObj?.name_ar ?? 'أماكن',
      };
    })
    .filter((row) =>
      isRandomAll ? true : row.categoryName === selectedCategory,
    );

  if (rows.length === 0) {
    throw new Error('لا توجد كلمات متاحة في هذا التصنيف حالياً');
  }

  const chosen = rows[Math.floor(Math.random() * rows.length)];
  return {
    categoryName: chosen.categoryName,
    secretWord: chosen.word_ar,
  };
}

export async function startSpyRound(
  room: RoomRecord,
  players: RoomPlayerRecord[],
): Promise<{ round: ActiveRound | null; error: Error | null }> {
  if (!isSupabaseConfigured || !supabase) {
    return { round: null, error: new Error('Supabase is not configured.') };
  }

  if (players.length < 2) {
    return {
      round: null,
      error: new Error('تحتاج إلى لاعبين على الأقل لبدء الجولة.'),
    };
  }

  const maxSpies = Math.max(1, Math.floor((players.length - 1) / 2));
  const spiesCount = Math.min(Math.max(1, room.settings?.spiesCount ?? 1), maxSpies);
  const totalQuestionRounds = Math.max(spiesCount, room.settings?.rounds ?? 1);

  let categoryName: string;
  let secretWord: string;
  try {
    const picked = await pickRandomSecretWord(
      room.settings?.category ?? 'الكل (عشوائي)',
    );
    categoryName = picked.categoryName;
    secretWord = picked.secretWord;
  } catch (err) {
    return {
      round: null,
      error: err instanceof Error ? err : new Error('لا توجد كلمات متاحة في هذا التصنيف حالياً'),
    };
  }

  const shuffledPlayers = shuffle(players);
  const spyIds = shuffledPlayers.slice(0, spiesCount).map((p) => p.user_id);
  const turnOrder = shuffle(players.map((p) => p.user_id));
  const nextRoundNumber = (room.active_round?.roundNumber ?? 0) + 1;

  const activeRound: ActiveRound = {
    roundNumber: nextRoundNumber,
    categoryName,
    secretWord,
    spyIds,
    turnOrder,
    currentAskerIndex: 0,
    currentQuestionRound: 1,
    totalQuestionRounds,
    tiedPlayerIds: [],
    tieCount: 0,
    eliminatedPlayerIds: [],
    readyForQuestions: [],
    caughtPlayerId: null,
    winner: null,
    winReason: null,
  };

  const { data, error } = await supabase
    .from('rooms')
    .update({
      active_round: activeRound,
      status: 'reveal',
    })
    .eq('id', room.id)
    .in('status', ['lobby', 'results'])
    .select('id')
    .maybeSingle();

  if (error) {
    return { round: null, error: new Error(error.message) };
  }
  if (!data) {
    return { round: null, error: new Error('الجولة جارية بالفعل') };
  }

  // Delete old votes for nextRoundNumber only after conditional room transition succeeded
  const { error: votesDeleteError } = await supabase
    .from('votes')
    .delete()
    .eq('room_id', room.id)
    .eq('round_number', nextRoundNumber);

  if (votesDeleteError) {
    return { round: null, error: new Error(votesDeleteError.message) };
  }

  return { round: activeRound, error: null };
}

export async function markReadyForQuestions(
  room: RoomRecord,
): Promise<{ ok: boolean; error?: string }> {
  if (!isSupabaseConfigured || !supabase || !room.active_round) {
    return { ok: true };
  }

  const { error } = await supabase.rpc('mark_ready_for_questions', {
    p_room_id: room.id,
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  return { ok: true };
}

export async function moveToQuestioning(
  room: RoomRecord,
): Promise<{ error: Error | null }> {
  if (!isSupabaseConfigured || !supabase) return { error: null };

  const { error } = await supabase
    .from('rooms')
    .update({ status: 'questioning' })
    .eq('id', room.id);

  return { error: error ? new Error(error.message) : null };
}

export async function advanceQuestioningTurn(
  room: RoomRecord,
): Promise<{ ok: boolean; error?: string }> {
  if (!isSupabaseConfigured || !supabase || !room.active_round) {
    return { ok: true };
  }

  const { error } = await supabase.rpc('advance_questioning_turn', {
    p_room_id: room.id,
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  return { ok: true };
}

export async function moveToVoting(
  room: RoomRecord,
  isTieRevote = false,
  tiedIds: string[] = [],
): Promise<{ error: Error | null }> {
  if (!isSupabaseConfigured || !supabase || !room.active_round) {
    return { error: null };
  }

  const updatedRound: ActiveRound = {
    ...room.active_round,
    tiedPlayerIds: isTieRevote ? tiedIds : [],
  };

  const { error } = await supabase
    .from('rooms')
    .update({
      status: isTieRevote ? 'tie_vote' : 'voting',
      active_round: updatedRound,
    })
    .eq('id', room.id);

  return { error: error ? new Error(error.message) : null };
}

export async function castVote(
  roomId: string,
  _roundNumber: number,
  _voterId: string,
  targetId: string,
  _isTieRevote: boolean,
): Promise<{
  error: Error | null;
  status?: string;
  advanced?: boolean;
  votesCount?: number;
  totalVoters?: number;
}> {
  if (!isSupabaseConfigured || !supabase) return { error: null };

  const { data, error } = await supabase.rpc('cast_vote_and_maybe_advance', {
    p_room_id: roomId,
    p_target_id: targetId,
  });

  if (error) {
    return { error: new Error(error.message) };
  }

  const res = (data as {
    status?: string;
    advanced?: boolean;
    votes_count?: number;
    total_voters?: number;
  } | null) ?? {};

  return {
    error: null,
    status: res.status,
    advanced: res.advanced,
    votesCount: res.votes_count,
    totalVoters: res.total_voters,
  };
}

export async function tallyVotesAndAdvance(
  room: RoomRecord,
  players: RoomPlayerRecord[],
  votes: VoteRecord[],
): Promise<{ error: Error | null }> {
  if (!isSupabaseConfigured || !supabase || !room.active_round) {
    return { error: null };
  }

  const round = room.active_round;
  const isTieRevote = room.status === 'tie_vote';
  const relevantVotes = votes.filter(
    (v) =>
      v.round_number === round.roundNumber &&
      v.is_tie_revote === isTieRevote,
  );

  const counts = new Map<string, number>();
  for (const v of relevantVotes) {
    counts.set(v.target_id, (counts.get(v.target_id) ?? 0) + 1);
  }

  let maxVotes = 0;
  for (const count of counts.values()) {
    if (count > maxVotes) maxVotes = count;
  }

  const topIds: string[] = [];
  if (maxVotes > 0) {
    for (const [playerId, count] of counts.entries()) {
      if (count === maxVotes) topIds.push(playerId);
    }
  } else {
    // No votes cast yet: default to all players tied or do nothing
    return { error: new Error('لم يتم تسجيل أي صوت بعد.') };
  }

  if (topIds.length > 1) {
    return moveToVoting(room, true, topIds);
  }

  const caughtPlayerId = topIds[0];
  const caughtPlayer = players.find((p) => p.user_id === caughtPlayerId);
  const isCaughtSpy = round.spyIds.includes(caughtPlayerId);

  if (isCaughtSpy) {
    const updatedRound: ActiveRound = {
      ...round,
      caughtPlayerId,
      tiedPlayerIds: [],
    };
    const { error } = await supabase
      .from('rooms')
      .update({
        status: 'guess',
        active_round: updatedRound,
      })
      .eq('id', room.id);
    return { error: error ? new Error(error.message) : null };
  }

  const updatedRound: ActiveRound = {
    ...round,
    caughtPlayerId,
    tiedPlayerIds: [],
    winner: 'spy',
    winReason: caughtPlayer
      ? `تم التصويت على ${caughtPlayer.display_name} وهو مواطن بريء!`
      : 'تم التصويت خطأً على مواطن بريء!',
  };

  const { error } = await supabase
    .from('rooms')
    .update({
      status: 'results',
      active_round: updatedRound,
    })
    .eq('id', room.id);

  return { error: error ? new Error(error.message) : null };
}

export async function judgeSpyGuess(
  room: RoomRecord,
  isCorrect: boolean,
): Promise<{ error: Error | null }> {
  if (!isSupabaseConfigured || !supabase || !room.active_round) {
    return { error: null };
  }

  const { error } = await supabase.rpc('judge_spy_guess', {
    p_room_id: room.id,
    p_is_correct: isCorrect,
  });

  return { error: error ? new Error(error.message) : null };
}

export async function continueAfterVoteResult(
  room: RoomRecord,
): Promise<{ error: Error | null }> {
  if (!isSupabaseConfigured || !supabase) {
    return { error: null };
  }

  const { error } = await supabase.rpc('continue_after_vote_result', {
    p_room_id: room.id,
  });

  return { error: error ? new Error(error.message) : null };
}

export async function forceStartQuestions(
  roomId: string,
): Promise<{ ok: boolean; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { ok: true };
  }

  const { error } = await supabase.rpc('force_start_questions', {
    p_room_id: roomId,
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  return { ok: true };
}

export async function forceTallyVotes(
  roomId: string,
): Promise<{ ok: boolean; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { ok: true };
  }

  const { error } = await supabase.rpc('force_tally_votes', {
    p_room_id: roomId,
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  return { ok: true };
}
