import type { RealtimeChannel } from '@supabase/supabase-js';
import { supabase, isSupabaseConfigured } from './supabase';

export const ACTIVE_ROOM_STORAGE_KEY = 'suhbav1_active_room';

export type RoomStatus =
  | 'lobby'
  | 'reveal'
  | 'questioning'
  | 'voting'
  | 'tie_vote'
  | 'guess'
  | 'vote_result'
  | 'results'
  | 'playing';

export interface LastElimination {
  playerId: string;
  playerName: string;
  role: 'innocent' | 'spy';
  reason: 'voted_out' | 'guess_wrong';
  round: number;
  remainingSpies: number;
  remainingCitizens: number;
  at: string;
}

export type SecretHitlerTimerSec = null | 30 | 45 | 60;
export type NarratorVoicePackId = 'default' | (string & {});

export interface SecretHitlerRoomSettings {
  timerSeconds: SecretHitlerTimerSec;
  narratorEnabled: boolean;
  narratorVoicePack: NarratorVoicePackId;
}

export interface RoomSettings {
  category: string;
  spiesCount: number;
  rounds: number;
  responseTimeoutSec?: null | 15 | 20 | 30;
  timerSeconds?: SecretHitlerTimerSec;
  narratorEnabled?: boolean;
  narratorVoicePack?: NarratorVoicePackId;
}

export interface ActiveRound {
  roundNumber: number;
  categoryName: string;
  secretWord: string;
  spyIds: string[];
  turnOrder: string[];
  currentAskerIndex: number;
  currentQuestionRound: number;
  totalQuestionRounds: number;
  tiedPlayerIds: string[];
  tieCount?: number;
  eliminatedPlayerIds?: string[];
  lastElimination?: LastElimination | null;
  readyForQuestions?: string[];
  caughtPlayerId: string | null;
  winner: 'citizens' | 'spy' | null;
  winReason: string | null;
}

export interface RoomRecord {
  id: string;
  code: string;
  host_id: string;
  game_id: string;
  status: RoomStatus;
  settings: RoomSettings;
  active_round: ActiveRound | null;
  kicked_user_ids?: string[];
  created_at: string;
  updated_at: string;
}

export interface RoomPlayerRecord {
  id: string;
  room_id: string;
  user_id: string;
  display_name: string;
  avatar_url: string | null;
  is_host: boolean;
  is_ready: boolean;
  joined_at: string;
}

export interface VoteRecord {
  id: string;
  room_id: string;
  round_number: number;
  voter_id: string;
  target_id: string;
  is_tie_revote: boolean;
  created_at: string;
}

export interface RoomUserInput {
  id: string;
  name: string;
  avatarUrl?: string | null;
}

export type RoomChannelStatus =
  | 'SUBSCRIBED'
  | 'CHANNEL_ERROR'
  | 'TIMED_OUT'
  | 'CLOSED';

export interface RoomCallbacks {
  onRoomChange?: (room: RoomRecord) => void;
  onPlayersChange?: () => void;
  onVotesChange?: () => void;
  onPresenceChange?: (onlineUserIds: Set<string>) => void;
  onChannelStatus?: (status: RoomChannelStatus) => void;
}

export function normalizeRoomCode(raw: string): string {
  return raw.replace(/\D/g, '').slice(0, 6);
}

export function formatRoomCode(raw: string): string {
  const digits = normalizeRoomCode(raw);
  if (digits.length !== 6) return digits;
  return `${digits.slice(0, 3)} ${digits.slice(3)}`;
}

export function setStoredActiveRoom(code: string | null): void {
  try {
    if (!code) {
      sessionStorage.removeItem(ACTIVE_ROOM_STORAGE_KEY);
      localStorage.removeItem(ACTIVE_ROOM_STORAGE_KEY);
      return;
    }
    const clean = normalizeRoomCode(code);
    sessionStorage.setItem(ACTIVE_ROOM_STORAGE_KEY, clean);
    localStorage.setItem(ACTIVE_ROOM_STORAGE_KEY, clean);
  } catch {
    // ignore storage errors
  }
}

export function getStoredActiveRoom(): string | null {
  try {
    const val =
      sessionStorage.getItem(ACTIVE_ROOM_STORAGE_KEY) ||
      localStorage.getItem(ACTIVE_ROOM_STORAGE_KEY);
    if (!val) return null;
    const clean = normalizeRoomCode(val);
    return clean.length === 6 ? clean : null;
  } catch {
    return null;
  }
}

export function clearStoredActiveRoom(): void {
  setStoredActiveRoom(null);
}

function generateSixDigitCode(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

async function resolveFreshAvatarUrl(user: RoomUserInput): Promise<string | null> {
  if (!isSupabaseConfigured || !supabase) return user.avatarUrl ?? null;
  try {
    const { data } = await supabase
      .from('profiles')
      .select('avatar_url')
      .eq('id', user.id)
      .maybeSingle();
    if (data && 'avatar_url' in data) {
      return (data.avatar_url as string | null) ?? null;
    }
  } catch {
    // ignore and fall back to provided avatarUrl
  }
  return user.avatarUrl ?? null;
}

export async function createRoom(
  user: RoomUserInput,
  gameId = 'spy',
): Promise<{ room: RoomRecord | null; error: Error | null }> {
  if (!isSupabaseConfigured || !supabase) {
    return { room: null, error: new Error('Supabase is not configured.') };
  }

  const defaultSettings: RoomSettings = {
    category: 'الكل (عشوائي)',
    spiesCount: 1,
    rounds: 1,
    ...(gameId === 'coup' ? { responseTimeoutSec: null } : {}),
    ...(gameId === 'secret-hitler'
      ? {
          timerSeconds: null,
          narratorEnabled: false,
          narratorVoicePack: 'default',
        }
      : {}),
  };

  let createdRoom: RoomRecord | null = null;
  let lastError: Error | null = null;

  for (let attempt = 0; attempt < 5; attempt += 1) {
    const code = generateSixDigitCode();
    const { data, error } = await supabase
      .from('rooms')
      .insert({
        code,
        host_id: user.id,
        game_id: gameId,
        status: 'lobby',
        settings: defaultSettings,
        active_round: null,
      })
      .select('*')
      .single();

    if (!error && data) {
      createdRoom = data as RoomRecord;
      break;
    }

    lastError = error ? new Error(error.message) : new Error('Failed to create room.');
    // retry only on unique code collision
    if (error && !error.message.toLowerCase().includes('duplicate')) {
      break;
    }
  }

  if (!createdRoom) {
    return { room: null, error: lastError ?? new Error('Could not create room.') };
  }

  const freshAvatarUrl = await resolveFreshAvatarUrl(user);

  // Best-effort cleanup of stale lobby memberships (>30 min) so abandoned rows don't pile up
  try {
    const staleCutoff = new Date(Date.now() - 30 * 60 * 1000).toISOString();
    const { data: staleMemberships } = await supabase
      .from('room_players')
      .select('room_id, rooms!inner(id, status, updated_at, created_at)')
      .eq('user_id', user.id)
      .neq('room_id', createdRoom.id)
      .eq('rooms.status', 'lobby')
      .lte('rooms.updated_at', staleCutoff);

    const staleRoomIds = (staleMemberships ?? [])
      .map((row) => (row as { room_id?: string }).room_id)
      .filter((id): id is string => Boolean(id));

    if (staleRoomIds.length > 0) {
      await supabase
        .from('room_players')
        .delete()
        .eq('user_id', user.id)
        .in('room_id', staleRoomIds);
    }
  } catch {
    // non-fatal best-effort cleanup
  }

  const { error: playerError } = await supabase.from('room_players').upsert(
    {
      room_id: createdRoom.id,
      user_id: user.id,
      display_name: user.name.trim() || 'لاعب',
      avatar_url: freshAvatarUrl,
      is_host: true,
      is_ready: true,
    },
    { onConflict: 'room_id,user_id' },
  );

  if (playerError) {
    return { room: null, error: new Error(playerError.message) };
  }

  setStoredActiveRoom(createdRoom.code);
  return { room: createdRoom, error: null };
}

export async function joinRoomByCode(
  rawCode: string,
  user: RoomUserInput,
): Promise<{
  room: RoomRecord | null;
  players: RoomPlayerRecord[];
  error: Error | null;
}> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      room: null,
      players: [],
      error: new Error('Supabase is not configured.'),
    };
  }

  const code = normalizeRoomCode(rawCode);
  if (code.length !== 6) {
    return {
      room: null,
      players: [],
      error: new Error('رمز الغرفة يجب أن يتكون من 6 أرقام.'),
    };
  }

  const freshAvatarUrl = await resolveFreshAvatarUrl(user);

  const { data: rpcData, error: rpcError } = await supabase.rpc('join_room', {
    p_code: code,
    p_display_name: user.name.trim() || 'لاعب',
    p_avatar_url: freshAvatarUrl,
  });

  if (rpcError) {
    const rawMsg = rpcError.message || 'تعذر الانضمام إلى الغرفة، حاول مرة أخرى.';
    if (rawMsg.includes('طرد')) {
      clearStoredActiveRoom();
    }
    return { room: null, players: [], error: new Error(rawMsg) };
  }

  const payload = rpcData as {
    ok?: boolean;
    already_member?: boolean;
    room?: RoomRecord | null;
    error?: string;
  } | null;

  if (!payload || payload.ok === false || !payload.room) {
    const errMsg = payload?.error || 'لم يتم العثور على غرفة بهذا الرمز.';
    if (errMsg.includes('طرد')) {
      clearStoredActiveRoom();
    }
    return { room: null, players: [], error: new Error(errMsg) };
  }

  const room = payload.room;
  setStoredActiveRoom(room.code);

  const { data: playersData } = await supabase
    .from('room_players')
    .select('*')
    .eq('room_id', room.id)
    .order('joined_at', { ascending: true });

  return {
    room,
    players: (playersData as RoomPlayerRecord[]) ?? [],
    error: null,
  };
}

export async function fetchRoomSnapshot(rawCode: string): Promise<{
  room: RoomRecord | null;
  players: RoomPlayerRecord[];
  votes: VoteRecord[];
  error: Error | null;
}> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      room: null,
      players: [],
      votes: [],
      error: new Error('Supabase is not configured.'),
    };
  }

  const code = normalizeRoomCode(rawCode);
  const { data: roomData, error: roomError } = await supabase
    .from('rooms')
    .select('*')
    .eq('code', code)
    .maybeSingle();

  if (roomError) {
    return {
      room: null,
      players: [],
      votes: [],
      error: new Error(roomError.message),
    };
  }

  if (!roomData) {
    return {
      room: null,
      players: [],
      votes: [],
      error: new Error('Room not found.'),
    };
  }

  const room = roomData as RoomRecord;

  const [playersRes, votesRes] = await Promise.all([
    supabase
      .from('room_players')
      .select('*')
      .eq('room_id', room.id)
      .order('joined_at', { ascending: true }),
    supabase
      .from('votes')
      .select('*')
      .eq('room_id', room.id)
      .order('created_at', { ascending: true }),
  ]);

  return {
    room,
    players: (playersRes.data as RoomPlayerRecord[]) ?? [],
    votes: (votesRes.data as VoteRecord[]) ?? [],
    error: null,
  };
}

export async function fetchRoomPlayers(roomId: string): Promise<RoomPlayerRecord[]> {
  if (!isSupabaseConfigured || !supabase) return [];
  const { data } = await supabase
    .from('room_players')
    .select('*')
    .eq('room_id', roomId)
    .order('joined_at', { ascending: true });
  return (data as RoomPlayerRecord[]) ?? [];
}

export async function fetchRoomVotes(roomId: string): Promise<VoteRecord[]> {
  if (!isSupabaseConfigured || !supabase) return [];
  const { data } = await supabase
    .from('votes')
    .select('*')
    .eq('room_id', roomId)
    .order('created_at', { ascending: true });
  return (data as VoteRecord[]) ?? [];
}

export async function leaveRoom(
  roomId: string,
  _userId?: string,
): Promise<{ error: Error | null }> {
  clearStoredActiveRoom();
  if (!isSupabaseConfigured || !supabase) return { error: null };

  const { error } = await supabase.rpc('leave_room', {
    p_room_id: roomId,
  });

  return { error: error ? new Error(error.message) : null };
}

export async function kickPlayer(
  roomId: string,
  targetUserId: string,
): Promise<{ ok: boolean; error?: string }> {
  if (!isSupabaseConfigured || !supabase) return { ok: true };

  // 1. Fetch authoritative room + current players
  const [{ data: roomData, error: roomFetchErr }, { data: playerRows }] =
    await Promise.all([
      supabase
        .from('rooms')
        .select('id, status, active_round, kicked_user_ids')
        .eq('id', roomId)
        .maybeSingle(),
      supabase
        .from('room_players')
        .select('user_id')
        .eq('room_id', roomId),
    ]);

  if (roomFetchErr || !roomData) {
    return { ok: false, error: roomFetchErr?.message ?? 'تعذر العثور على الغرفة' };
  }

  // 2. Delete player from room_players (RLS enforces host-only)
  const { error: deleteErr } = await supabase
    .from('room_players')
    .delete()
    .eq('room_id', roomId)
    .eq('user_id', targetUserId);

  if (deleteErr) {
    return { ok: false, error: deleteErr.message };
  }

  // 3. Append targetUserId to rooms.kicked_user_ids
  const prevKicked = Array.isArray(roomData.kicked_user_ids)
    ? (roomData.kicked_user_ids as string[])
    : [];
  const nextKicked = prevKicked.includes(targetUserId)
    ? prevKicked
    : [...prevKicked, targetUserId];

  const remainingCount = ((playerRows as { user_id: string }[]) ?? []).filter(
    (p) => p.user_id !== targetUserId,
  ).length;

  const round = roomData.active_round as ActiveRound | null;
  let nextStatus = roomData.status as RoomStatus;
  let nextRound: ActiveRound | null = round;

  // 4. Clean up mid-round votes & state if a round is active
  if (round) {
    await Promise.all([
      supabase
        .from('votes')
        .delete()
        .eq('room_id', roomId)
        .eq('round_number', round.roundNumber)
        .eq('voter_id', targetUserId),
      supabase
        .from('votes')
        .delete()
        .eq('room_id', roomId)
        .eq('round_number', round.roundNumber)
        .eq('target_id', targetUserId),
    ]);

    const removedTurnIdx = round.turnOrder.indexOf(targetUserId);
    const nextTurnOrder = round.turnOrder.filter((id) => id !== targetUserId);
    const nextSpyIds = round.spyIds.filter((id) => id !== targetUserId);
    const nextReady = (round.readyForQuestions ?? []).filter((id) => id !== targetUserId);
    const nextTied = (round.tiedPlayerIds ?? []).filter((id) => id !== targetUserId);

    let nextAskerIndex = round.currentAskerIndex;
    if (removedTurnIdx !== -1 && removedTurnIdx < round.currentAskerIndex) {
      nextAskerIndex -= 1;
    }
    nextAskerIndex = Math.max(
      0,
      Math.min(nextAskerIndex, Math.max(0, nextTurnOrder.length - 1)),
    );

    if (remainingCount < 2) {
      nextStatus = 'lobby';
      nextRound = null;
    } else if (nextStatus === 'guess' && round.caughtPlayerId === targetUserId) {
      nextStatus = 'results';
      nextRound = {
        ...round,
        turnOrder: nextTurnOrder,
        spyIds: nextSpyIds,
        readyForQuestions: nextReady,
        tiedPlayerIds: nextTied,
        currentAskerIndex: nextAskerIndex,
        winner: 'citizens',
        winReason: 'تم طرد الجاسوس المكشوف من الغرفة',
      };
    } else if (nextSpyIds.length === 0) {
      nextStatus = 'results';
      nextRound = {
        ...round,
        turnOrder: nextTurnOrder,
        spyIds: nextSpyIds,
        readyForQuestions: nextReady,
        tiedPlayerIds: nextTied,
        currentAskerIndex: nextAskerIndex,
        winner: 'citizens',
        winReason: 'غادر جميع الجواسيس الغرفة',
      };
    } else {
      nextRound = {
        ...round,
        turnOrder: nextTurnOrder,
        spyIds: nextSpyIds,
        readyForQuestions: nextReady,
        tiedPlayerIds: nextTied,
        currentAskerIndex: nextAskerIndex,
      };
    }
  }

  const { error: updateErr } = await supabase
    .from('rooms')
    .update({
      kicked_user_ids: nextKicked,
      status: nextStatus,
      active_round: nextRound,
    })
    .eq('id', roomId);

  if (updateErr) {
    return { ok: false, error: updateErr.message };
  }

  return { ok: true };
}

export async function togglePlayerReady(
  roomId: string,
  userId: string,
  isReady: boolean,
): Promise<{ error: Error | null }> {
  if (!isSupabaseConfigured || !supabase) return { error: null };

  const { error } = await supabase
    .from('room_players')
    .update({ is_ready: isReady })
    .eq('room_id', roomId)
    .eq('user_id', userId);

  return { error: error ? new Error(error.message) : null };
}

export async function transferHost(
  roomId: string,
  newHostId: string,
): Promise<{ ok: boolean; error?: string }> {
  if (!isSupabaseConfigured || !supabase) return { ok: true };

  const { error } = await supabase.rpc('transfer_host', {
    p_room_id: roomId,
    p_new_host_id: newHostId,
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  return { ok: true };
}

export function clampRoomSettings(
  settings: RoomSettings,
  playerCount: number,
): RoomSettings {
  const maxSpies = Math.max(1, Math.floor((Math.max(2, playerCount) - 1) / 2));
  const spiesCount = Math.min(Math.max(1, settings.spiesCount), maxSpies);
  const rounds = Math.max(spiesCount, settings.rounds || 1);
  return {
    category: settings.category || 'الكل (عشوائي)',
    spiesCount,
    rounds,
  };
}

export async function updateRoomSettings(
  roomId: string,
  settings: RoomSettings,
  playerCount: number,
  existingSettings?: RoomSettings | null,
): Promise<{ settings: RoomSettings; error: Error | null }> {
  const clamped = clampRoomSettings(settings, playerCount);
  const merged: RoomSettings = {
    ...(existingSettings ?? {}),
    ...clamped,
    ...(existingSettings && 'responseTimeoutSec' in existingSettings
      ? { responseTimeoutSec: existingSettings.responseTimeoutSec }
      : {}),
  };
  if (!isSupabaseConfigured || !supabase) {
    return { settings: merged, error: null };
  }

  const { error } = await supabase
    .from('rooms')
    .update({ settings: merged })
    .eq('id', roomId);

  return {
    settings: merged,
    error: error ? new Error(error.message) : null,
  };
}

export async function updateCoupRoomSettings(
  roomId: string,
  responseTimeoutSec: null | 15 | 20 | 30,
  existingSettings?: RoomSettings | null,
): Promise<{ settings: RoomSettings; error: Error | null }> {
  const base: RoomSettings = existingSettings ?? {
    category: 'الكل (عشوائي)',
    spiesCount: 1,
    rounds: 1,
  };
  const merged: RoomSettings = {
    ...base,
    responseTimeoutSec,
  };
  if (!isSupabaseConfigured || !supabase) {
    return { settings: merged, error: null };
  }

  const { error } = await supabase
    .from('rooms')
    .update({ settings: merged })
    .eq('id', roomId);

  return {
    settings: merged,
    error: error ? new Error(error.message) : null,
  };
}

export async function updateSecretHitlerRoomSettings(
  roomId: string,
  nextSettings: SecretHitlerRoomSettings,
  existingSettings?: RoomSettings | null,
): Promise<{ settings: RoomSettings; error: Error | null }> {
  const base: RoomSettings = existingSettings ?? {
    category: 'الكل (عشوائي)',
    spiesCount: 1,
    rounds: 1,
  };
  const merged: RoomSettings = {
    ...base,
    timerSeconds: nextSettings.timerSeconds,
    narratorEnabled: nextSettings.narratorEnabled,
    narratorVoicePack: nextSettings.narratorVoicePack,
  };
  if (!isSupabaseConfigured || !supabase) {
    return { settings: merged, error: null };
  }

  const { error } = await supabase
    .from('rooms')
    .update({ settings: merged })
    .eq('id', roomId);

  return {
    settings: merged,
    error: error ? new Error(error.message) : null,
  };
}

export async function switchRoomGame(
  roomId: string,
  gameId: 'spy' | 'coup' | 'secret-hitler',
  existingSettings?: RoomSettings | null,
): Promise<{ ok: boolean; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { ok: true };
  }

  const base: RoomSettings = existingSettings ?? {
    category: 'الكل (عشوائي)',
    spiesCount: 1,
    rounds: 1,
  };
  const merged: RoomSettings = {
    ...base,
    ...(gameId === 'coup' && !('responseTimeoutSec' in base)
      ? { responseTimeoutSec: null }
      : {}),
    ...(gameId === 'secret-hitler'
      ? {
          timerSeconds: 'timerSeconds' in base ? (base.timerSeconds ?? null) : null,
          narratorEnabled:
            'narratorEnabled' in base ? Boolean(base.narratorEnabled) : false,
          narratorVoicePack: base.narratorVoicePack || 'default',
        }
      : {}),
  };

  const { error } = await supabase
    .from('rooms')
    .update({ game_id: gameId, settings: merged })
    .eq('id', roomId);

  if (error) {
    return { ok: false, error: error.message };
  }
  return { ok: true };
}

export async function returnRoomToLobby(
  roomId: string,
): Promise<{ error: Error | null }> {
  if (!isSupabaseConfigured || !supabase) return { error: null };

  await supabase.from('votes').delete().eq('room_id', roomId);

  const { error } = await supabase
    .from('rooms')
    .update({
      status: 'lobby',
      active_round: null,
    })
    .eq('id', roomId);

  return { error: error ? new Error(error.message) : null };
}

export function subscribeToRoom(
  roomId: string,
  callbacks: RoomCallbacks,
  currentUserId?: string,
): () => void {
  if (!isSupabaseConfigured || !supabase) {
    return () => {};
  }

  const channel: RealtimeChannel = supabase
    .channel(`suhbav1_room_${roomId}`, {
      config: currentUserId
        ? { presence: { key: currentUserId } }
        : {},
    })
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'rooms',
        filter: `id=eq.${roomId}`,
      },
      (payload) => {
        if (payload.new && typeof payload.new === 'object') {
          callbacks.onRoomChange?.(payload.new as RoomRecord);
        }
      },
    )
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'room_players',
        filter: `room_id=eq.${roomId}`,
      },
      () => {
        callbacks.onPlayersChange?.();
      },
    )
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'votes',
        filter: `room_id=eq.${roomId}`,
      },
      () => {
        callbacks.onVotesChange?.();
      },
    );

  if (callbacks.onPresenceChange) {
    const emitPresence = () => {
      const state = channel.presenceState<{ user_id?: string }>();
      const online = new Set<string>();
      for (const [key, entries] of Object.entries(state)) {
        if (key) online.add(key);
        if (Array.isArray(entries)) {
          for (const entry of entries) {
            if (entry?.user_id) online.add(entry.user_id);
          }
        }
      }
      callbacks.onPresenceChange?.(online);
    };

    channel
      .on('presence', { event: 'sync' }, emitPresence)
      .on('presence', { event: 'join' }, emitPresence)
      .on('presence', { event: 'leave' }, emitPresence);
  }

  channel.subscribe((status) => {
    if (status === 'SUBSCRIBED') {
      if (currentUserId) {
        void channel.track({
          user_id: currentUserId,
          joined_at: new Date().toISOString(),
        });
      }
      callbacks.onChannelStatus?.('SUBSCRIBED');
      return;
    }
    if (
      status === 'CHANNEL_ERROR' ||
      status === 'TIMED_OUT' ||
      status === 'CLOSED'
    ) {
      callbacks.onChannelStatus?.(status);
    }
  });

  return () => {
    void supabase?.removeChannel(channel);
  };
}
