import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import type { AuthUser } from './AuthModal';
import { Lobby, type LobbyPlayer } from '../pages/Lobby';
import { LobbyStatusScreen } from './lobby/LobbyStatusScreen';
import { ConfirmExitModal } from './lobby/ConfirmExitModal';
import { Toast } from './Toast';
import type { SideMenuPlayer } from './InGameSideMenu';
import { SpyReveal } from '../pages/spy/SpyReveal';
import { SpyQuestioning, type TurnPlayer } from '../pages/spy/SpyQuestioning';
import { SpyVote, type VoteCandidate } from '../pages/spy/SpyVote';
import { SpyGuess, type GuessRoleView } from '../pages/spy/SpyGuess';
import { SpyVoteResult } from '../pages/spy/SpyVoteResult';
import { SpyResults, type SummaryPlayer } from '../pages/spy/SpyResults';
import { startCoupRound } from '../lib/coupGame';
import { startSecretHitlerRound } from '../lib/secretHitlerGame';
import {
  getSavedShNarratorPack,
  normalizeShNarratorPack,
} from '../lib/secretHitlerNarrator';

const CoupLiveRoute = lazy(() =>
  import('./coup/CoupLiveRoute').then((m) => ({ default: m.CoupLiveRoute })),
);
const SecretHitlerLiveRoute = lazy(() =>
  import('./secret-hitler/SecretHitlerLiveRoute').then((m) => ({
    default: m.SecretHitlerLiveRoute,
  })),
);
import {
  clearStoredActiveRoom,
  fetchRoomPlayers,
  fetchRoomSnapshot,
  fetchRoomVotes,
  formatRoomCode,
  joinRoomByCode,
  kickPlayer,
  leaveRoom,
  returnRoomToLobby,
  setStoredActiveRoom,
  subscribeToRoom,
  switchRoomGame,
  togglePlayerReady,
  transferHost,
  updateCoupRoomSettings,
  updateRoomSettings,
  updateSecretHitlerRoomSettings,
  type RoomPlayerRecord,
  type RoomRecord,
  type RoomStatus,
  type VoteRecord,
} from '../lib/rooms';
import {
  advanceQuestioningTurn,
  castVote,
  continueAfterVoteResult,
  forceStartQuestions,
  forceTallyVotes,
  judgeSpyGuess,
  markReadyForQuestions,
  moveToVoting,
  startSpyRound,
} from '../lib/spyGame';
import {
  fetchFriendsAndRequests,
  sendFriendRequest,
  subscribeToFriendships,
} from '../lib/social';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { playCue } from '../lib/feedback';

export const KICKED_TOAST_KEY = 'suhbav1_kicked_toast';
const ROOM_SENTINEL_KEY = 'suhbav1RoomSentinel';

function hasRoomSentinel(state: unknown): boolean {
  return Boolean(
    state &&
      typeof state === 'object' &&
      (state as Record<string, unknown>)[ROOM_SENTINEL_KEY] === true,
  );
}

function notifyKickedAndRedirect(
  onExit: (to: string) => void,
): void {
  clearStoredActiveRoom();
  try {
    sessionStorage.setItem(KICKED_TOAST_KEY, 'تم طردك من الغرفة');
  } catch {
    // ignore storage errors
  }
  onExit('/');
}

export interface LiveRoomRouteProps {
  roomCode: string;
  currentPath: string;
  user: AuthUser | null;
  initialRoom?: RoomRecord | null;
  initialPlayers?: RoomPlayerRecord[] | null;
  onRequireAuth: (pendingCode: string) => void;
  onNavigate: (to: string, options?: { replace?: boolean }) => void;
}

function pathForStatus(status: RoomStatus, code: string): string {
  switch (status) {
    case 'lobby':
      return `/lobby?code=${code}`;
    case 'reveal':
      return `/game/spy/reveal?code=${code}`;
    case 'questioning':
      return `/game/spy/play?code=${code}`;
    case 'voting':
      return `/game/spy/vote?code=${code}`;
    case 'tie_vote':
      return `/game/spy/vote?code=${code}&state=tie`;
    case 'guess':
      return `/game/spy/guess?code=${code}`;
    case 'vote_result':
      return `/game/spy/vote-result?code=${code}`;
    case 'results':
      return `/game/spy/results?code=${code}`;
    default:
      return `/lobby?code=${code}`;
  }
}

export function LiveRoomRoute({
  roomCode,
  currentPath,
  user,
  initialRoom = null,
  initialPlayers = null,
  onRequireAuth,
  onNavigate,
}: LiveRoomRouteProps) {
  const hasHandoff = Boolean(initialRoom && initialRoom.code === roomCode);
  const [room, setRoom] = useState<RoomRecord | null>(() =>
    hasHandoff ? initialRoom : null,
  );
  const [players, setPlayers] = useState<RoomPlayerRecord[]>(() =>
    hasHandoff && initialPlayers ? initialPlayers : [],
  );
  const [votes, setVotes] = useState<VoteRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(() => !hasHandoff);
  const [notFound, setNotFound] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);
  const [retryTick, setRetryTick] = useState(0);
  const [friendIds, setFriendIds] = useState<string[]>([]);
  const [guestIds, setGuestIds] = useState<string[]>([]);
  const [profileAvatars, setProfileAvatars] = useState<Record<string, string | null>>({});
  const [profileRefreshTick, setProfileRefreshTick] = useState(0);
  const [onlineUserIds, setOnlineUserIds] = useState<Set<string>>(() => new Set());
  const [hasPresenceSync, setHasPresenceSync] = useState(false);
  const [isReconnecting, setIsReconnecting] = useState(false);
  const [channelEpoch, setChannelEpoch] = useState(0);
  const [backExitOpen, setBackExitOpen] = useState(false);
  const [leaveError, setLeaveError] = useState<string | null>(null);
  const guardActiveRef = useRef(false);
  const backExitOpenRef = useRef(false);
  backExitOpenRef.current = backExitOpen;
  const latestRoomUrlRef = useRef('');
  const startInFlightRef = useRef(false);
  const reconnectAttemptRef = useRef(0);
  const reconnectTimerRef = useRef<number | null>(null);
  const prevStatusRef = useRef<RoomStatus | null>(null);
  const prevPlayerCountRef = useRef<number | null>(null);

  useEffect(() => {
    if (!user?.id || user.mode === 'guest') {
      setFriendIds([]);
      return;
    }

    const userId = user.id;
    let active = true;
    const load = () => {
      void fetchFriendsAndRequests(userId).then(({ friends }) => {
        if (!active) return;
        setFriendIds(friends.map((f) => f.profile.id));
      });
    };

    load();
    const unsub = subscribeToFriendships(userId, load);
    return () => {
      active = false;
      unsub();
    };
  }, [user?.id, user?.mode]);

  const playerIdsKey = useMemo(
    () =>
      [...new Set(players.map((p) => p.user_id))]
        .sort()
        .join(','),
    [players],
  );

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase || !playerIdsKey) {
      setGuestIds([]);
      setProfileAvatars({});
      return;
    }

    const ids = playerIdsKey.split(',').filter(Boolean);
    let active = true;

    const loadProfiles = () => {
      void supabase!
        .from('profiles')
        .select('id, is_guest, avatar_url')
        .in('id', ids)
        .then(({ data }) => {
          if (!active || !data) return;
          const nextGuests: string[] = [];
          const nextAvatars: Record<string, string | null> = {};
          for (const row of data as { id: string; is_guest: boolean | null; avatar_url: string | null }[]) {
            if (row.is_guest) nextGuests.push(row.id);
            nextAvatars[row.id] = row.avatar_url ?? null;
          }
          setGuestIds(nextGuests);
          setProfileAvatars(nextAvatars);
        });
    };

    loadProfiles();

    const channel = supabase
      .channel(`suhbav1_room_profiles_${roomCode}_${ids.length}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'profiles',
          filter: `id=in.(${ids.join(',')})`,
        },
        (payload) => {
          if (!active) return;
          const row = payload.new as { id?: string; is_guest?: boolean | null; avatar_url?: string | null } | null;
          if (!row?.id) {
            loadProfiles();
            return;
          }
          const updatedId = row.id;
          if ('avatar_url' in row) {
            setProfileAvatars((prev) => ({
              ...prev,
              [updatedId]: row.avatar_url ?? null,
            }));
          }
          if ('is_guest' in row) {
            setGuestIds((prev) => {
              const without = prev.filter((id) => id !== updatedId);
              return row.is_guest ? [...without, updatedId] : without;
            });
          }
        },
      )
      .subscribe();

    return () => {
      active = false;
      void supabase?.removeChannel(channel);
    };
  }, [playerIdsKey, roomCode, profileRefreshTick]);

  useEffect(() => {
    if (!user?.id) {
      onRequireAuth(roomCode);
      setLoading(false);
      return;
    }

    const userId = user.id;
    let active = true;
    let unsubscribe = () => {};

    const bootstrap = async () => {
      const canUseHandoff = Boolean(initialRoom && initialRoom.code === roomCode && retryTick === 0);
      if (!canUseHandoff) {
        setLoading(true);
      }
      setNotFound(false);
      setJoinError(null);

      const snapshot = await fetchRoomSnapshot(roomCode);
      if (!active) return;

      if (!snapshot.room) {
        if (canUseHandoff && initialRoom) {
          // Keep optimistic handoff briefly only if room truly disappeared
        }
        clearStoredActiveRoom();
        setNotFound(true);
        setLoading(false);
        return;
      }

      if (snapshot.room.kicked_user_ids?.includes(userId)) {
        notifyKickedAndRedirect((to) => exitRoomCleanly(to));
        return;
      }

      setStoredActiveRoom(snapshot.room.code);
      setRoom(snapshot.room);
      setVotes(snapshot.votes);

      const isAlreadyMember = snapshot.players.some((p) => p.user_id === userId);
      if (!isAlreadyMember) {
        const joined = await joinRoomByCode(snapshot.room.code, {
          id: userId,
          name: user.name,
          avatarUrl: user.avatarUrl ?? null,
        });
        if (!active) return;
        if (!joined.room) {
          if (snapshot.room.kicked_user_ids?.includes(userId)) {
            notifyKickedAndRedirect((to) => exitRoomCleanly(to));
            return;
          }
          clearStoredActiveRoom();
          setJoinError(joined.error?.message || 'تعذر الانضمام إلى الغرفة، حاول مرة أخرى.');
          setLoading(false);
          return;
        }
        setPlayers(joined.players);
      } else {
        setPlayers(snapshot.players);
      }

      unsubscribe = subscribeToRoom(
        snapshot.room.id,
        {
          onRoomChange: (nextRoom) => {
            if (!active) return;
            setRoom(nextRoom);
          },
          onPlayersChange: () => {
            void fetchRoomPlayers(snapshot.room!.id).then((nextPlayers) => {
              if (!active) return;
              setPlayers(nextPlayers);
              setProfileRefreshTick((t) => t + 1);
            });
          },
          onVotesChange: () => {
            void fetchRoomVotes(snapshot.room!.id).then((nextVotes) => {
              if (!active) return;
              setVotes(nextVotes);
            });
          },
          onPresenceChange: (online) => {
            if (!active) return;
            setHasPresenceSync(true);
            setOnlineUserIds(new Set(online));
          },
          onChannelStatus: (status) => {
            if (!active) return;
            if (status === 'SUBSCRIBED') {
              reconnectAttemptRef.current = 0;
              setIsReconnecting(false);
              return;
            }
            setIsReconnecting(true);
            void fetchRoomSnapshot(roomCode).then((fresh) => {
              if (!active || !fresh.room) return;
              setRoom(fresh.room);
              setPlayers(fresh.players);
              setVotes(fresh.votes);
            });
            if (reconnectTimerRef.current === null) {
              const delayMs = Math.min(5000, 1500 * Math.pow(1.6, reconnectAttemptRef.current));
              reconnectAttemptRef.current += 1;
              reconnectTimerRef.current = window.setTimeout(() => {
                reconnectTimerRef.current = null;
                if (active) setChannelEpoch((e) => e + 1);
              }, delayMs);
            }
          },
        },
        userId,
      );

      setLoading(false);
    };

    void bootstrap();

    return () => {
      active = false;
      if (reconnectTimerRef.current !== null) {
        window.clearTimeout(reconnectTimerRef.current);
        reconnectTimerRef.current = null;
      }
      unsubscribe();
    };
  }, [roomCode, user?.id, retryTick, channelEpoch]);

  // Silent snapshot re-sync on phone wake or network return
  useEffect(() => {
    if (!roomCode || !user?.id) return;
    let active = true;

    const silentResync = () => {
      void fetchRoomSnapshot(roomCode).then((fresh) => {
        if (!active || !fresh.room) return;
        setRoom(fresh.room);
        setPlayers(fresh.players);
        setVotes(fresh.votes);
      });
    };

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        silentResync();
      }
    };

    const onOnline = () => {
      silentResync();
      setChannelEpoch((e) => e + 1);
    };

    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('online', onOnline);
    return () => {
      active = false;
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('online', onOnline);
    };
  }, [roomCode, user?.id]);

  // Guarded Realtime transition sound cues (never fire on initial mount/reload)
  useEffect(() => {
    if (loading || !room || room.game_id === 'coup' || room.game_id === 'secret-hitler') {
      return;
    }
    const prev = prevStatusRef.current;
    prevStatusRef.current = room.status;
    if (prev === null || prev === room.status) return;

    if (room.status === 'tie_vote') {
      playCue('tie');
    } else if (room.status === 'vote_result') {
      playCue('eliminated');
    } else if (room.status === 'results') {
      playCue(room.active_round?.winner === 'spy' ? 'win-spy' : 'win-citizens');
    }
  }, [loading, room?.game_id, room?.status, room?.active_round?.winner]);

  useEffect(() => {
    if (loading || players.length === 0) return;
    const prev = prevPlayerCountRef.current;
    prevPlayerCountRef.current = players.length;
    if (prev === null || prev === players.length) return;
    if (players.length > prev && room?.status === 'lobby') {
      playCue('join');
    }
  }, [loading, players.length, room?.status]);
  const exitRoomCleanly = (target = '/') => {
    guardActiveRef.current = false;
    setBackExitOpen(false);
    if (hasRoomSentinel(window.history.state)) {
      let finished = false;
      const finish = () => {
        if (finished) return;
        finished = true;
        window.removeEventListener('popstate', onPopDone);
        onNavigate(target, { replace: true });
      };
      const onPopDone = () => finish();
      window.addEventListener('popstate', onPopDone, { once: true });
      window.history.back();
      window.setTimeout(() => {
        if (`${window.location.pathname}${window.location.search}` !== target) {
          finish();
        }
      }, 250);
      return;
    }
    onNavigate(target, { replace: true });
  };

  useEffect(() => {
    if (!leaveError) return;
    const t = window.setTimeout(() => setLeaveError(null), 3500);
    return () => window.clearTimeout(t);
  }, [leaveError]);

  // Keep latest room URL for restoring the history sentinel on back-button press
  useEffect(() => {
    latestRoomUrlRef.current = `${window.location.pathname}${window.location.search}`;
  }, [currentPath, roomCode, room?.status, room?.game_id]);

  // Mobile Back button guard: push one sentinel history entry and confirm before leaving
  useEffect(() => {
    if (!room?.id) return;
    guardActiveRef.current = true;

    const currentUrl = `${window.location.pathname}${window.location.search}`;
    latestRoomUrlRef.current = currentUrl;

    if (!hasRoomSentinel(window.history.state)) {
      const nextState = {
        ...(window.history.state && typeof window.history.state === 'object'
          ? window.history.state
          : {}),
        [ROOM_SENTINEL_KEY]: true,
        roomCode: room.code,
      };
      window.history.pushState(nextState, '', currentUrl);
    }

    const onPopState = (e: PopStateEvent) => {
      if (!guardActiveRef.current) return;
      if (hasRoomSentinel(e.state)) return;

      const restoreUrl =
        latestRoomUrlRef.current || `${window.location.pathname}${window.location.search}`;
      window.history.pushState(
        { [ROOM_SENTINEL_KEY]: true, roomCode: room.code },
        '',
        restoreUrl,
      );

      if (backExitOpenRef.current) {
        return;
      }

      const openDialog = document.querySelector('[role="dialog"]');
      if (openDialog) {
        window.dispatchEvent(
          new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
        );
        return;
      }

      setBackExitOpen(true);
    };

    window.addEventListener('popstate', onPopState);
    return () => {
      window.removeEventListener('popstate', onPopState);
    };
  }, [room?.id, room?.code]);

  useEffect(() => {
    if (!room) return;
    const expected =
      room.game_id === 'coup'
        ? room.status === 'lobby'
          ? `/lobby?code=${room.code}`
          : `/game/coup?code=${room.code}`
        : room.game_id === 'secret-hitler'
          ? room.status === 'lobby'
            ? `/lobby?code=${room.code}`
            : `/game/secret-hitler?code=${room.code}`
          : pathForStatus(room.status, room.code);
    const expectedPath = expected.split('?')[0];
    if (currentPath !== expectedPath) {
      latestRoomUrlRef.current = expected;
      onNavigate(expected, { replace: true });
      if (guardActiveRef.current && !hasRoomSentinel(window.history.state)) {
        window.history.replaceState(
          { [ROOM_SENTINEL_KEY]: true, roomCode: room.code },
          '',
          expected,
        );
      }
    }
  }, [room?.game_id, room?.status, room?.code, currentPath, onNavigate]);

  // If the current player was kicked from the room, return home cleanly with toast
  useEffect(() => {
    if (loading || !room || !user?.id) return;
    const isBlocked = Boolean(room.kicked_user_ids?.includes(user.id));
    const isRemoved = players.length > 0 && !players.some((p) => p.user_id === user.id);
    if (isBlocked || isRemoved) {
      notifyKickedAndRedirect((to) => exitRoomCleanly(to));
    }
  }, [loading, room, players, user?.id, onNavigate]);

  const isHost = Boolean(room && user?.id && room.host_id === user.id);
  const formattedCode = room ? formatRoomCode(room.code) : formatRoomCode(roomCode);
  const round = room?.active_round ?? null;
  const isSpy = Boolean(round && user?.id && round.spyIds.includes(user.id));
  const eliminatedSet = useMemo(
    () => new Set(round?.eliminatedPlayerIds ?? []),
    [round?.eliminatedPlayerIds],
  );
  const alivePlayers = useMemo(
    () => players.filter((p) => !eliminatedSet.has(p.user_id)),
    [players, eliminatedSet],
  );

  const isPlayerOnline = (userId: string) =>
    !hasPresenceSync || userId === user?.id || onlineUserIds.has(userId);

  const getPlayerAvatar = (p: RoomPlayerRecord): string | null => {
    if (Object.prototype.hasOwnProperty.call(profileAvatars, p.user_id)) {
      return profileAvatars[p.user_id] ?? null;
    }
    return p.avatar_url ?? null;
  };

  const lobbyPlayers: LobbyPlayer[] = useMemo(
    () =>
      players.map((p) => ({
        id: p.user_id,
        name: p.display_name,
        initial: (p.display_name || 'ل').trim().charAt(0),
        avatarUrl: getPlayerAvatar(p),
        isHost: p.is_host,
        isYou: p.user_id === user?.id,
        isGuest: guestIds.includes(p.user_id),
        isReconnecting: !isPlayerOnline(p.user_id),
        ready: p.is_ready,
      })),
    [players, guestIds, profileAvatars, user?.id, hasPresenceSync, onlineUserIds],
  );

  const turnOrderPlayers: TurnPlayer[] = useMemo(() => {
    if (!round) return [];
    const byId = new Map(players.map((p) => [p.user_id, p]));
    return round.turnOrder
      .filter((id) => !eliminatedSet.has(id))
      .map((id) => byId.get(id))
      .filter((p): p is RoomPlayerRecord => Boolean(p))
      .map((p) => ({
        id: p.user_id,
        name: p.display_name,
        initial: (p.display_name || 'ل').trim().charAt(0),
        avatarUrl: getPlayerAvatar(p),
      }));
  }, [round, players, profileAvatars, eliminatedSet]);

  const isTieRevote = room?.status === 'tie_vote';
  const currentRoundVotes = useMemo(() => {
    if (!round) return [];
    return votes.filter(
      (v) =>
        v.round_number === round.roundNumber &&
        v.is_tie_revote === isTieRevote &&
        !eliminatedSet.has(v.voter_id),
    );
  }, [votes, round?.roundNumber, isTieRevote, eliminatedSet]);

  const voteCandidates: VoteCandidate[] = useMemo(() => {
    const counts = new Map<string, number>();
    for (const v of currentRoundVotes) {
      counts.set(v.target_id, (counts.get(v.target_id) ?? 0) + 1);
    }
    const tiedSet = new Set(round?.tiedPlayerIds ?? []);
    return players.map((p) => ({
      id: p.user_id,
      name: p.user_id === user?.id ? `${p.display_name} (أنت)` : p.display_name,
      initial: (p.display_name || 'ل').trim().charAt(0),
      avatarUrl: getPlayerAvatar(p),
      isSelf: p.user_id === user?.id,
      isTied: isTieRevote ? tiedSet.has(p.user_id) : false,
      isEliminated: eliminatedSet.has(p.user_id),
      liveDots: counts.get(p.user_id) ?? 0,
    }));
  }, [players, profileAvatars, currentRoundVotes, round?.tiedPlayerIds, isTieRevote, eliminatedSet, user?.id]);

  const hasVoted = Boolean(
    user?.id && currentRoundVotes.some((v) => v.voter_id === user.id),
  );

  const summaryPlayers: SummaryPlayer[] = useMemo(() => {
    const spySet = new Set(round?.spyIds ?? []);
    return players.map((p) => ({
      id: p.user_id,
      name: p.display_name,
      initial: (p.display_name || 'ل').trim().charAt(0),
      avatarUrl: getPlayerAvatar(p),
      isSpy: spySet.has(p.user_id),
      isEliminated: eliminatedSet.has(p.user_id),
    }));
  }, [players, profileAvatars, round?.spyIds, eliminatedSet]);

  const handleLeave = async () => {
    if (room && user?.id) {
      const res = await leaveRoom(room.id, user.id);
      if (res.error) {
        setLeaveError(res.error.message || 'تعذر مغادرة الغرفة، حاول مرة أخرى.');
        return;
      }
    } else {
      clearStoredActiveRoom();
    }
    exitRoomCleanly('/');
  };

  const handleBackToLobby = async () => {
    if (!room) {
      exitRoomCleanly('/');
      return;
    }
    if (isHost) {
      await returnRoomToLobby(room.id);
    }
    onNavigate(`/lobby?code=${room.code}`, { replace: true });
  };

  const handleGuardedStartGame = async () => {
    if (!room || startInFlightRef.current) {
      return { ok: false, error: 'جارٍ بدء الجولة...' };
    }
    startInFlightRef.current = true;
    try {
      if (room.game_id === 'coup') {
        const res = await startCoupRound(room.id);
        return res.ok ? { ok: true } : { ok: false, error: res.error || 'تعذر بدء الانقلاب' };
      }
      if (room.game_id === 'secret-hitler') {
        const res = await startSecretHitlerRound(room.id);
        return res.ok ? { ok: true } : { ok: false, error: res.error || 'تعذر بدء هتلر السري' };
      }
      const res = await startSpyRound(room, players);
      return res.error ? { ok: false, error: res.error.message } : { ok: true };
    } finally {
      startInFlightRef.current = false;
    }
  };

  if (!user?.id) {
    return (
      <div className="lobby-shell" dir="rtl">
        <div
          className="lobby-page"
          style={{ alignItems: 'center', justifyContent: 'center', gap: 16, padding: 24, textAlign: 'center' }}
        >
          <p style={{ color: '#f4f4f5', fontSize: 18, fontWeight: 700, margin: 0 }}>
            سجّل دخولك للانضمام إلى الغرفة
          </p>
          <p style={{ color: '#a1a1aa', fontSize: 14, margin: 0 }}>
            اختر الدخول عبر Google أو كضيف للانضمام إلى رمز الغرفة {formattedCode}.
          </p>
          <button
            type="button"
            className="results-secondary-btn rim-emerald"
            onClick={() => onRequireAuth(roomCode)}
          >
            تسجيل الدخول
          </button>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <LobbyStatusScreen
        mode="joining"
        roomCode={roomCode}
        onCancel={() => onNavigate('/')}
        onBackHome={() => onNavigate('/')}
      />
    );
  }

  if (joinError || notFound || !room) {
    return (
      <LobbyStatusScreen
        mode="error"
        roomCode={roomCode}
        errorMessage={
          joinError || 'تحقق من صحة رمز الغرفة أو من اتصالك بالإنترنت ثم حاول مجدداً.'
        }
        onRetry={() => setRetryTick((t) => t + 1)}
        onBackHome={() => onNavigate('/')}
        onCancel={() => onNavigate('/')}
      />
    );
  }

  const currentUserId = user.id;

  const sideMenuPlayers: SideMenuPlayer[] = players.map((p) => ({
    id: p.user_id,
    name: p.user_id === currentUserId ? `${p.display_name} (أنت)` : p.display_name,
    initial: (p.display_name || 'ل').trim().charAt(0),
    avatarUrl: getPlayerAvatar(p),
    isHost: p.is_host,
    isYou: p.user_id === currentUserId,
    isGuest: guestIds.includes(p.user_id),
    isEliminated: eliminatedSet.has(p.user_id),
    status: isPlayerOnline(p.user_id) ? 'online' : 'reconnecting',
  }));

  const reconnectingPill = isReconnecting ? (
    <div
      role="status"
      aria-live="polite"
      style={{
        position: 'fixed',
        top: 'max(14px, env(safe-area-inset-top, 0px))',
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 9998,
        padding: '6px 14px',
        borderRadius: 99,
        background: 'rgba(24, 18, 10, 0.92)',
        color: '#fcd34d',
        fontSize: 12,
        fontWeight: 600,
        pointerEvents: 'none',
        boxShadow: '0 6px 18px rgba(0,0,0,0.65)',
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
      }}
      className="rim-subtle"
    >
      جارٍ إعادة الاتصال...
    </div>
  ) : null;

  const handleKickLivePlayer = (targetId: string) =>
    kickPlayer(room.id, targetId);

  const handleAddFriendLive = (targetId: string) =>
    sendFriendRequest(targetId);

  const isLobbyPhase = room.status === 'lobby';
  const roomOverlays = (
    <>
      <ConfirmExitModal
        open={backExitOpen}
        title={isLobbyPhase ? 'هل تريد مغادرة الغرفة؟' : 'هل تريد مغادرة الجولة؟'}
        subtitle={
          isLobbyPhase
            ? 'سيتم إخراجك من غرفة الانتظار.'
            : 'ستغادر الجولة الحالية وقد لا تتمكن من إكمالها.'
        }
        cancelLabel="البقاء"
        confirmLabel="مغادرة"
        onCancel={() => setBackExitOpen(false)}
        onConfirm={() => {
          setBackExitOpen(false);
          void handleLeave();
        }}
      />
      {leaveError && (
        <div
          style={{
            position: 'fixed',
            top: 'max(16px, env(safe-area-inset-top, 0px))',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 10000,
          }}
        >
          <Toast type="error" message={leaveError} />
        </div>
      )}
    </>
  );

  if (room.game_id === 'coup' && room.status !== 'lobby') {
    return (
      <>
        {reconnectingPill}
        {roomOverlays}
        <Suspense fallback={<div style={{ minHeight: '100dvh', backgroundColor: '#000000' }} />}>
          <CoupLiveRoute
            room={room}
            roomCodeFormatted={formattedCode}
            currentUserId={currentUserId}
            isHost={isHost}
            isGuest={user.mode === 'guest'}
            friendIds={friendIds}
            sideMenuPlayers={sideMenuPlayers}
            onlineUserIds={onlineUserIds}
            onAddFriend={handleAddFriendLive}
            onKickPlayer={handleKickLivePlayer}
            onBackToLobby={() => {
              void handleBackToLobby();
            }}
            onLeaveRoom={() => {
              void handleLeave();
            }}
          />
        </Suspense>
      </>
    );
  }

  if (room.game_id === 'secret-hitler' && room.status !== 'lobby') {
    return (
      <>
        {reconnectingPill}
        {roomOverlays}
        <Suspense fallback={<div style={{ minHeight: '100dvh', backgroundColor: '#000000' }} />}>
          <SecretHitlerLiveRoute
            room={room}
            roomCodeFormatted={formattedCode}
            currentUserId={currentUserId}
            isHost={isHost}
            isGuest={user.mode === 'guest'}
            friendIds={friendIds}
            sideMenuPlayers={sideMenuPlayers}
            onlineUserIds={onlineUserIds}
            onAddFriend={handleAddFriendLive}
            onKickPlayer={handleKickLivePlayer}
            onBackToLobby={() => {
              void handleBackToLobby();
            }}
            onLeaveRoom={() => {
              void handleLeave();
            }}
          />
        </Suspense>
      </>
    );
  }

  if (room.status === 'reveal' && round) {
    const readyList = round.readyForQuestions ?? [];
    const readyCount = alivePlayers.filter((p) =>
      readyList.includes(p.user_id),
    ).length;
    const totalCount = alivePlayers.length;
    const currentPlayerReady = readyList.includes(currentUserId);

    const hasDisconnectedUnready =
      hasPresenceSync &&
      alivePlayers.some(
        (p) => !readyList.includes(p.user_id) && !isPlayerOnline(p.user_id),
      );

    return (
      <>
      {reconnectingPill}
      {roomOverlays}
      <SpyReveal
        role={isSpy ? 'spy' : 'citizen'}
        isHost={isHost}
        category={round.categoryName}
        secretWord={round.secretWord}
        roomCode={formattedCode}
        spiesCount={round.spyIds.length}
        sideMenuPlayers={sideMenuPlayers}
        currentUserId={currentUserId}
        friendIds={friendIds}
        isGuest={user.mode === 'guest'}
        onAddFriend={handleAddFriendLive}
        onKickPlayer={handleKickLivePlayer}
        liveReadyCount={readyCount}
        liveTotalCount={totalCount}
        isReadyOverride={currentPlayerReady}
        canForceStart={isHost && hasDisconnectedUnready}
        onForceStartQuestions={() => forceStartQuestions(room.id)}
        onPlayerReadyOverride={() => markReadyForQuestions(room)}
        onBackToLobby={() => {
          void handleBackToLobby();
        }}
        onLeaveRoom={() => {
          void handleLeave();
        }}
      />
      </>
    );
  }

  if (room.status === 'questioning' && round) {
    const activeAskerId = round.turnOrder[round.currentAskerIndex] ?? round.turnOrder[0];
    const isAsker = activeAskerId === user.id;
    return (
      <>
      {reconnectingPill}
      {roomOverlays}
      <SpyQuestioning
        view={isAsker ? 'asker' : 'player'}
        isHost={isHost}
        totalRounds={round.totalQuestionRounds}
        category={round.categoryName}
        secretWord={round.secretWord}
        roomCode={formattedCode}
        spiesCount={round.spyIds.length}
        sideMenuPlayers={sideMenuPlayers}
        currentUserId={currentUserId}
        friendIds={friendIds}
        isGuest={user.mode === 'guest'}
        onAddFriend={handleAddFriendLive}
        onKickPlayer={handleKickLivePlayer}
        liveTurnOrder={turnOrderPlayers}
        liveCurrentRound={round.currentQuestionRound}
        liveActiveIndex={round.currentAskerIndex}
        isCurrentPlayerSpy={isSpy}
        isCurrentPlayerEliminated={eliminatedSet.has(currentUserId)}
        onAdvanceTurnOverride={async () => {
          const res = await advanceQuestioningTurn(room);
          return res;
        }}
        onStartVoting={async () => {
          const res = await moveToVoting(room, false, []);
          return res.error ? { ok: false, error: res.error.message } : { ok: true };
        }}
        onBackToLobby={() => {
          void handleBackToLobby();
        }}
        onLeaveRoom={() => {
          void handleLeave();
        }}
      />
      </>
    );
  }

  if ((room.status === 'voting' || room.status === 'tie_vote') && round) {
    const voterIds = new Set(currentRoundVotes.map((v) => v.voter_id));
    const hasDisconnectedNonVoter =
      hasPresenceSync &&
      alivePlayers.some(
        (p) => !voterIds.has(p.user_id) && !isPlayerOnline(p.user_id),
      );

    return (
      <>
      {reconnectingPill}
      {roomOverlays}
      <SpyVote
        mode={isTieRevote ? 'tie' : 'normal'}
        isHost={isHost}
        category={round.categoryName}
        secretWord={round.secretWord}
        roomCode={formattedCode}
        spiesCount={round.spyIds.length}
        sideMenuPlayers={sideMenuPlayers}
        currentUserId={currentUserId}
        friendIds={friendIds}
        isGuest={user.mode === 'guest'}
        onAddFriend={handleAddFriendLive}
        onKickPlayer={handleKickLivePlayer}
        liveCandidates={voteCandidates}
        liveVotedCount={currentRoundVotes.length}
        liveTotalVoters={alivePlayers.length}
        hasVotedOverride={hasVoted}
        isCurrentPlayerSpy={isSpy}
        isCurrentPlayerEliminated={eliminatedSet.has(currentUserId)}
        canForceTally={isHost && currentRoundVotes.length >= 1 && hasDisconnectedNonVoter}
        onForceTallyVotes={() => forceTallyVotes(room.id)}
        onCastVoteOverride={async (targetId) => {
          const res = await castVote(room.id, round.roundNumber, currentUserId, targetId, isTieRevote);
          return res.error ? { ok: false, error: res.error.message } : { ok: true };
        }}
        onBackToLobby={() => {
          void handleBackToLobby();
        }}
        onLeaveRoom={() => {
          void handleLeave();
        }}
      />
      </>
    );
  }

  if (room.status === 'guess' && round) {
    const caughtPlayer = players.find((p) => p.user_id === round.caughtPlayerId);
    const caughtName = caughtPlayer?.display_name ?? 'الجاسوس';
    const caughtInitial = caughtName.trim().charAt(0);
    const guessRole: GuessRoleView =
      round.caughtPlayerId === user.id || isSpy
        ? 'spy'
        : isHost
          ? 'host'
          : 'player';

    return (
      <>
      {reconnectingPill}
      {roomOverlays}
      <SpyGuess
        role={guessRole}
        caughtName={caughtName}
        caughtInitial={caughtInitial}
        caughtAvatarUrl={caughtPlayer ? getPlayerAvatar(caughtPlayer) : null}
        category={round.categoryName}
        secretWord={round.secretWord}
        roomCode={formattedCode}
        spiesCount={round.spyIds.length}
        sideMenuPlayers={sideMenuPlayers}
        currentUserId={currentUserId}
        friendIds={friendIds}
        isGuest={user.mode === 'guest'}
        isCurrentPlayerSpy={isSpy}
        isCurrentPlayerEliminated={eliminatedSet.has(currentUserId)}
        onAddFriend={handleAddFriendLive}
        onKickPlayer={handleKickLivePlayer}
        onJudgeCorrect={async () => {
          const res = await judgeSpyGuess(room, true);
          return res.error ? { ok: false, error: res.error.message } : { ok: true };
        }}
        onJudgeWrong={async () => {
          const res = await judgeSpyGuess(room, false);
          return res.error ? { ok: false, error: res.error.message } : { ok: true };
        }}
        onBackToLobby={() => {
          void handleBackToLobby();
        }}
        onLeaveRoom={() => {
          void handleLeave();
        }}
      />
      </>
    );
  }

  if (room.status === 'vote_result' && round && round.lastElimination) {
    const eliminatedPlayer = players.find((p) => p.user_id === round.lastElimination!.playerId);
    return (
      <>
      {reconnectingPill}
      {roomOverlays}
      <SpyVoteResult
        elimination={round.lastElimination}
        eliminationAvatarUrl={eliminatedPlayer ? getPlayerAvatar(eliminatedPlayer) : null}
        nextRoundNumber={round.currentQuestionRound}
        isHost={isHost}
        category={round.categoryName}
        roomCode={formattedCode}
        spiesCount={round.spyIds.length}
        sideMenuPlayers={sideMenuPlayers}
        currentUserId={currentUserId}
        friendIds={friendIds}
        isGuest={user.mode === 'guest'}
        onAddFriend={handleAddFriendLive}
        onKickPlayer={handleKickLivePlayer}
        onContinue={async () => {
          const res = await continueAfterVoteResult(room);
          return res.error ? { ok: false, error: res.error.message } : { ok: true };
        }}
        onBackToLobby={() => {
          void handleBackToLobby();
        }}
        onLeaveRoom={() => {
          void handleLeave();
        }}
      />
      </>
    );
  }

  if (room.status === 'results' && round) {
    const spyNames = players
      .filter((p) => round.spyIds.includes(p.user_id))
      .map((p) => p.display_name)
      .join('، ');

    return (
      <>
      {reconnectingPill}
      {roomOverlays}
      <SpyResults
        winner={round.winner ?? 'citizens'}
        isHost={isHost}
        category={round.categoryName}
        secretWord={round.secretWord}
        spyName={spyNames || '—'}
        winReason={round.winReason}
        livePlayers={summaryPlayers}
        roomCode={formattedCode}
        spiesCount={round.spyIds.length}
        sideMenuPlayers={sideMenuPlayers}
        currentUserId={currentUserId}
        friendIds={friendIds}
        isGuest={user.mode === 'guest'}
        onAddFriend={handleAddFriendLive}
        onKickPlayer={handleKickLivePlayer}
        onNewRound={handleGuardedStartGame}
        onBackToLobby={() => {
          void handleBackToLobby();
        }}
        onLeaveRoom={() => {
          void handleLeave();
        }}
      />
      </>
    );
  }

  return (
    <>
    {reconnectingPill}
    {roomOverlays}
    <Lobby
      role={isHost ? 'host' : 'player'}
      gameId={
        room.game_id === 'coup'
          ? 'coup'
          : room.game_id === 'secret-hitler'
            ? 'secret-hitler'
            : 'spy'
      }
      roomId={room.id}
      roomCode={formattedCode}
      showInviteFriends={user.mode === 'google'}
      currentUserId={currentUserId}
      inviterName={user.name}
      isGuest={user.mode === 'guest'}
      friendIds={friendIds}
      livePlayers={lobbyPlayers}
      liveSettings={{
        category: room.settings?.category ?? 'الكل (عشوائي)',
        spiesCount: room.settings?.spiesCount ?? 1,
        questionRounds: room.settings?.rounds ?? 1,
      }}
      liveCoupSettings={{
        responseTimeoutSec: room.settings?.responseTimeoutSec ?? null,
      }}
      liveSecretHitlerSettings={{
        narratorEnabled: Boolean(room.settings?.narratorEnabled),
        narratorVoicePack: normalizeShNarratorPack(
          room.settings?.narratorVoicePack || getSavedShNarratorPack(),
        ),
      }}
      onAddFriend={(targetId) => sendFriendRequest(targetId)}
      onToggleReady={(nextReady) => {
        void togglePlayerReady(room.id, currentUserId, nextReady);
      }}
      onKickPlayer={(targetId) => kickPlayer(room.id, targetId)}
      onTransferHost={(newHostId) => transferHost(room.id, newHostId)}
      onSaveSettings={async (nextSettings) => {
        const res = await updateRoomSettings(
          room.id,
          {
            category: nextSettings.category,
            spiesCount: nextSettings.spiesCount,
            rounds: nextSettings.questionRounds,
          },
          players.length,
          room.settings,
        );
        return res.error ? { ok: false, error: res.error.message } : { ok: true };
      }}
      onSaveCoupSettings={async (nextCoup) => {
        const res = await updateCoupRoomSettings(
          room.id,
          nextCoup.responseTimeoutSec,
          room.settings,
        );
        return res.error ? { ok: false, error: res.error.message } : { ok: true };
      }}
      onSaveSecretHitlerSettings={async (nextSh) => {
        const res = await updateSecretHitlerRoomSettings(
          room.id,
          {
            narratorEnabled: nextSh.narratorEnabled,
            narratorVoicePack: normalizeShNarratorPack(nextSh.narratorVoicePack),
          },
          room.settings,
        );
        return res.error ? { ok: false, error: res.error.message } : { ok: true };
      }}
      onSelectGame={(nextGame) =>
        switchRoomGame(room.id, nextGame, room.settings)
      }
      onStartGame={handleGuardedStartGame}
      onLeave={() => {
        void handleLeave();
      }}
    />
    </>
  );
}

export default LiveRoomRoute;
