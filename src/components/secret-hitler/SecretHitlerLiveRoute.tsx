import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { InGameSideMenu, type SideMenuPlayer } from '../InGameSideMenu';
import { Toast } from '../Toast';
import { SecretHitlerRulesSheet } from './SecretHitlerRulesSheet';
import { SecretHitlerReveal } from '../../pages/secret-hitler/SecretHitlerReveal';
import { SecretHitlerTableScreen } from '../../pages/secret-hitler/SecretHitlerTableScreen';
import { SecretHitlerLegislative } from '../../pages/secret-hitler/SecretHitlerLegislative';
import { SecretHitlerDrawThree } from '../../pages/secret-hitler/SecretHitlerDrawThree';
import {
  SecretHitlerPowerGuard,
  isShExecutivePowerPhase,
} from '../../pages/secret-hitler/SecretHitlerPowerGuard';
import { SecretHitlerPeekScreen } from '../../pages/secret-hitler/SecretHitlerPowerOverlays';
import { SecretHitlerResults } from '../../pages/secret-hitler/SecretHitlerResults';
import { useWakeLock } from '../../hooks/useWakeLock';
import { useToast } from '../../hooks/useToast';
import { playCue } from '../../lib/feedback';
import { isSoundEnabled, setSoundEnabledPref } from '../../lib/preferences';
import {
  SH_BG_IMAGES,
  preloadSecretHitlerAssets,
} from '../../lib/secretHitlerAssets';
import {
  getSavedShNarratorPack,
  playShNarratorClip,
  resolveShPhaseNarratorClip,
  stopShNarrator,
} from '../../lib/secretHitlerNarrator';
import {
  fetchShPublicState,
  forceShSkipDisconnected,
  shCastVote,
  shChancellorEnact,
  shChancellorProposeVeto,
  shContinuePhase,
  shExecutiveAction,
  shGetMyPrivateState,
  shMarkReady,
  shNominateChancellor,
  shPresidentDiscard,
  shPresidentRespondVeto,
  shResolveTimeout,
  startSecretHitlerRound,
  subscribeToShNominationPreview,
  subscribeToShRoom,
  type ShNominationPreviewPayload,
  type ShPrivateState,
  type ShPublicState,
} from '../../lib/secretHitlerGame';
import type { RoomRecord } from '../../lib/rooms';
import '../../styles/secret-hitler.css';

const TRANSIENT_AUTO_PHASES = new Set<string>([
  'vote_result',
  'policy_enacted',
  'chaos',
]);

export interface SecretHitlerLiveRouteProps {
  room: RoomRecord;
  roomCodeFormatted: string;
  currentUserId: string;
  isHost: boolean;
  isGuest: boolean;
  friendIds: string[];
  sideMenuPlayers: SideMenuPlayer[];
  onlineUserIds: Set<string>;
  onAddFriend: (targetId: string) => Promise<{ ok: boolean; error?: string }> | void;
  onKickPlayer: (targetId: string) => Promise<{ ok: boolean; error?: string }> | void;
  onBackToLobby: () => void;
  onLeaveRoom: () => void;
}

export function SecretHitlerLiveRoute({
  room,
  roomCodeFormatted,
  currentUserId,
  isHost,
  isGuest,
  friendIds,
  sideMenuPlayers,
  onlineUserIds,
  onAddFriend,
  onKickPlayer,
  onBackToLobby,
  onLeaveRoom,
}: SecretHitlerLiveRouteProps) {
  useWakeLock(true);

  const [state, setState] = useState<ShPublicState | null>(null);
  const [privateState, setPrivateState] = useState<ShPrivateState | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [retrying, setRetrying] = useState(false);
  const [privateError, setPrivateError] = useState<string | null>(null);
  const [privateRetrying, setPrivateRetrying] = useState(false);
  const [busy, setBusy] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(() => isSoundEnabled());
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [optimisticVote, setOptimisticVote] = useState<{
    version: number;
    vote: 'yes' | 'no';
  } | null>(null);
  const [previewNomineeId, setPreviewNomineeId] = useState<string | null>(null);
  const [powerGuardDismissedKey, setPowerGuardDismissedKey] = useState<string | null>(null);
  const [draw3CompletedKey, setDraw3CompletedKey] = useState<string | null>(null);
  const [newlyFilled, setNewlyFilled] = useState<{
    track: 'liberal' | 'fascist';
    index: number;
  } | null>(null);

  const { toast, showToast } = useToast(2800);

  // Safeguard 1: synchronous double-tap guard alongside React busy state
  const busyRef = useRef(false);
  const retryInFlightRef = useRef(false);
  const privateRetryInFlightRef = useRef(false);
  // Safeguard 3: per-version timeout ref cleared on failure/clock skew with backoff
  const timeoutFiredVersionRef = useRef<number | null>(null);
  const timeoutInFlightRef = useRef(false);
  const timeoutNextAttemptAtRef = useRef(0);

  const prevPhaseRef = useRef<string | null>(null);
  const prevVersionRef = useRef<number | null>(null);
  const prevPlayersRef = useRef<Map<string, string> | null>(null);
  const prevCountsRef = useRef<{ lib: number; fas: number } | null>(null);
  const previewSenderRef = useRef<((payload: ShNominationPreviewPayload) => void) | null>(null);
  const stateRef = useRef<ShPublicState | null>(null);
  stateRef.current = state;

  // Ephemeral Realtime Broadcast subscription for public nomination candidate preview
  useEffect(() => {
    const handle = subscribeToShNominationPreview(room.id, (payload) => {
      const cur = stateRef.current;
      if (
        !cur ||
        cur.phase !== 'nomination' ||
        cur.nominee_id !== null ||
        payload.presidentId !== cur.president_id
      ) {
        return;
      }
      if (
        payload.targetId !== null &&
        (!cur.alive_player_ids.includes(payload.targetId) ||
          payload.targetId === cur.president_id)
      ) {
        return;
      }
      setPreviewNomineeId(payload.targetId);
    });
    previewSenderRef.current = handle.sendPreview;
    return () => {
      previewSenderRef.current = null;
      handle.unsubscribe();
    };
  }, [room.id]);

  // Clear preview whenever nomination closes, a nominee commits, or turn rotates
  useEffect(() => {
    setPreviewNomineeId(null);
  }, [state?.phase, state?.nominee_id, state?.president_id, state?.state_version]);

  const handlePreviewNominee = useCallback(
    (targetId: string | null) => {
      const cur = stateRef.current;
      if (!cur || cur.phase !== 'nomination' || cur.president_id !== currentUserId) {
        return;
      }
      previewSenderRef.current?.({ presidentId: currentUserId, targetId });
    },
    [currentUserId],
  );

  // Preload all 40 Secret Hitler assets on mount
  useEffect(() => {
    void preloadSecretHitlerAssets();
  }, []);

  // Safeguard 2: monotonic state_version check (allows new-round reset to version 1)
  const applyIncomingState = useCallback((next: ShPublicState) => {
    setState((prev) => {
      if (!prev) return next;
      const isNewRoundReset =
        next.phase === 'reveal' &&
        next.state_version === 1 &&
        (prev.phase === 'results' ||
          Date.parse(next.updated_at) > Date.parse(prev.updated_at));
      if (!isNewRoundReset && next.state_version < prev.state_version) {
        return prev;
      }
      return next;
    });
  }, []);

  // Leave / kick toast notifications (ignoring self, initial load, and empty snapshots)
  useEffect(() => {
    if (sideMenuPlayers.length === 0) return;

    const currentMap = new Map<string, string>();
    for (const p of sideMenuPlayers) {
      if (p.isYou || p.id === currentUserId) continue;
      currentMap.set(p.id, p.name);
    }

    const prevMap = prevPlayersRef.current;
    prevPlayersRef.current = currentMap;
    if (!prevMap) return;

    const kickedSet = new Set(room.kicked_user_ids ?? []);
    for (const [id, name] of prevMap.entries()) {
      if (!currentMap.has(id)) {
        if (kickedSet.has(id)) {
          showToast(`تم طرد ${name} من الغرفة`, 'error');
        } else {
          showToast(`غادر ${name} الغرفة`, 'info');
        }
        break;
      }
    }
  }, [sideMenuPlayers, room.kicked_user_ids, currentUserId, showToast]);

  const loadPrivateState = useCallback(async () => {
    const res = await shGetMyPrivateState(room.id);
    if (res.ok && res.data) {
      setPrivateState(res.data);
      setPrivateError(null);
      return true;
    }
    setPrivateError(
      res.error || 'تعذر تحميل بياناتك السرية، تحقق من الاتصال وحاول مجدداً.',
    );
    return false;
  }, [room.id]);

  const handleRetryPrivate = useCallback(async () => {
    if (privateRetryInFlightRef.current) return;
    privateRetryInFlightRef.current = true;
    setPrivateRetrying(true);
    try {
      await loadPrivateState();
    } finally {
      privateRetryInFlightRef.current = false;
      setPrivateRetrying(false);
    }
  }, [loadPrivateState]);

  const checkAndResolveTimeout = useCallback(
    (target: ShPublicState | null) => {
      if (
        !target ||
        !TRANSIENT_AUTO_PHASES.has(target.phase) ||
        !target.deadline_at
      ) {
        return;
      }
      const deadlineMs = Date.parse(target.deadline_at);
      if (Number.isNaN(deadlineMs) || Date.now() < deadlineMs) return;
      if (timeoutFiredVersionRef.current === target.state_version) return;
      if (
        timeoutInFlightRef.current ||
        Date.now() < timeoutNextAttemptAtRef.current
      ) {
        return;
      }
      timeoutFiredVersionRef.current = target.state_version;
      timeoutInFlightRef.current = true;

      void shResolveTimeout(room.id)
        .then((res) => {
          if (!res.ok || !res.data?.resolved) {
            // Clear fired ref with 1s backoff so minor client clock skew retries cleanly
            if (timeoutFiredVersionRef.current === target.state_version) {
              timeoutFiredVersionRef.current = null;
            }
            timeoutNextAttemptAtRef.current = Date.now() + 1000;
          }
        })
        .catch(() => {
          if (timeoutFiredVersionRef.current === target.state_version) {
            timeoutFiredVersionRef.current = null;
          }
          timeoutNextAttemptAtRef.current = Date.now() + 1000;
        })
        .finally(() => {
          timeoutInFlightRef.current = false;
        });
    },
    [room.id],
  );

  const resyncAll = useCallback(async () => {
    try {
      const fresh = await fetchShPublicState(room.id);
      if (fresh) {
        applyIncomingState(fresh);
        setLoadError(null);
        checkAndResolveTimeout(fresh);
        await loadPrivateState();
      } else if (!stateRef.current) {
        setLoadError(
          'تعذر تحميل حالة الطاولة، تحقق من اتصالك بالإنترنت وحاول مرة أخرى.',
        );
      }
    } catch {
      if (!stateRef.current) {
        setLoadError('حدث خطأ أثناء تحميل الطاولة، حاول مرة أخرى.');
      }
    } finally {
      setLoading(false);
    }
  }, [room.id, applyIncomingState, loadPrivateState, checkAndResolveTimeout]);

  const handleRetryLoad = useCallback(async () => {
    if (retryInFlightRef.current) return;
    retryInFlightRef.current = true;
    setRetrying(true);
    setLoadError(null);
    try {
      await resyncAll();
    } finally {
      retryInFlightRef.current = false;
      setRetrying(false);
    }
  }, [resyncAll]);

  // Initial fetch + Realtime subscription + visibility/online silent resync
  useEffect(() => {
    let active = true;
    void resyncAll();

    const unsub = subscribeToShRoom(room.id, (nextState) => {
      if (!active) return;
      applyIncomingState(nextState);
      setLoadError(null);
      setLoading(false);
    });

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        setNowMs(Date.now());
        void resyncAll();
      }
    };

    const onOnline = () => {
      setNowMs(Date.now());
      void resyncAll();
    };

    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('online', onOnline);

    return () => {
      active = false;
      unsub();
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('online', onOnline);
    };
  }, [room.id, applyIncomingState, resyncAll]);

  // Re-fetch private state, track board slot pulses, and play transition cues
  useEffect(() => {
    if (!state) return;

    const versionChanged = prevVersionRef.current !== state.state_version;
    const phaseChanged = prevPhaseRef.current !== state.phase;

    if (versionChanged || phaseChanged) {
      if (versionChanged) {
        timeoutFiredVersionRef.current = null;
        timeoutNextAttemptAtRef.current = 0;
      }
      setOptimisticVote(null);
      void loadPrivateState();
    }

    const prevCounts = prevCountsRef.current;
    prevCountsRef.current = {
      lib: state.liberal_policies,
      fas: state.fascist_policies,
    };
    if (prevCounts) {
      if (state.liberal_policies > prevCounts.lib) {
        setNewlyFilled({ track: 'liberal', index: state.liberal_policies - 1 });
      } else if (state.fascist_policies > prevCounts.fas) {
        setNewlyFilled({ track: 'fascist', index: state.fascist_policies - 1 });
      }
    }

    const prevPhase = prevPhaseRef.current;
    prevPhaseRef.current = state.phase;
    prevVersionRef.current = state.state_version;

    if (prevPhase !== null && prevPhase !== state.phase) {
      if (
        state.phase === 'nomination' ||
        state.phase === 'legislative_president' ||
        state.phase === 'legislative_chancellor'
      ) {
        playCue('turn-advance');
      } else if (state.phase === 'voting') {
        playCue('vote-cast');
      } else if (state.phase === 'chaos' || state.phase === 'veto_pending') {
        playCue('tie');
      } else if (state.phase === 'power_execution') {
        playCue('eliminated');
      } else if (state.phase === 'results') {
        playCue(state.winner === 'liberal' ? 'win-citizens' : 'win-spy');
      }

      if (room.settings?.narratorEnabled) {
        const clip = resolveShPhaseNarratorClip(state);
        if (clip) {
          playShNarratorClip(clip, {
            packId: room.settings?.narratorVoicePack || getSavedShNarratorPack(),
            narratorEnabled: true,
          });
        }
      }
    }
  }, [
    state?.state_version,
    state?.phase,
    state?.liberal_policies,
    state?.fascist_policies,
    state?.last_votes,
    state?.last_policy,
    state?.winner,
    room.settings?.narratorEnabled,
    room.settings?.narratorVoicePack,
    loadPrivateState,
  ]);

  // Stop any playing narrator clip on unmount
  useEffect(() => {
    return () => {
      stopShNarrator();
    };
  }, []);

  // Clear newlyFilled pulse highlight shortly after triggering
  useEffect(() => {
    if (!newlyFilled) return;
    const id = window.setTimeout(() => setNewlyFilled(null), 900);
    return () => window.clearTimeout(id);
  }, [newlyFilled]);

  // Lightweight countdown ticker ONLY for transient auto-advance display phases
  useEffect(() => {
    if (
      !state ||
      !TRANSIENT_AUTO_PHASES.has(state.phase) ||
      !state.deadline_at
    ) {
      return;
    }
    setNowMs(Date.now());
    const id = window.setInterval(() => {
      setNowMs(Date.now());
      checkAndResolveTimeout(stateRef.current);
    }, 250);
    return () => window.clearInterval(id);
  }, [state?.phase, state?.deadline_at, state?.state_version, checkAndResolveTimeout]);

  const secondsLeft = useMemo(() => {
    if (
      !state ||
      !TRANSIENT_AUTO_PHASES.has(state.phase) ||
      !state.deadline_at
    ) {
      return null;
    }
    const ms = Date.parse(state.deadline_at) - nowMs;
    if (Number.isNaN(ms)) return null;
    return Math.max(0, Math.ceil(ms / 1000));
  }, [state?.phase, state?.deadline_at, nowMs]);

  const toggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabledPref(next);
    setSoundEnabled(next);
    if (!next) stopShNarrator();
    playCue(next ? 'toggle-on' : 'toggle-off', { skipSoundGate: next });
  };

  // Synchronous double-tap guard wrapper for all mutating RPCs
  const runRpc = async (
    fn: () => Promise<{ ok: boolean; error?: string }>,
  ): Promise<boolean> => {
    if (busyRef.current) return false;
    busyRef.current = true;
    setBusy(true);
    try {
      const res = await fn();
      if (!res.ok) {
        showToast(res.error || 'تعذر تنفيذ الإجراء', 'error');
        playCue('error');
        return false;
      }
      return true;
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(room.code);
      showToast('تم نسخ الرمز', 'success');
    } catch {
      // ignore clipboard errors
    }
  };

  const presenceSynced = onlineUserIds.size > 0;

  const disconnectedTarget = useMemo(() => {
    if (!isHost || !state || !presenceSynced) return null;
    const byId = new Map(state.public_players.map((p) => [p.userId, p.displayName]));
    const isOfflineOther = (uid: string | null | undefined) =>
      Boolean(uid && uid !== currentUserId && !onlineUserIds.has(uid));

    if (state.phase === 'reveal') {
      const readySet = new Set(state.ready_player_ids);
      const target = state.player_order.find(
        (uid) => !readySet.has(uid) && isOfflineOther(uid),
      );
      return target ? { id: target, name: byId.get(target) ?? 'لاعب' } : null;
    }

    if (state.phase === 'voting') {
      const votedSet = new Set(state.voted_player_ids);
      const target = state.alive_player_ids.find(
        (uid) => !votedSet.has(uid) && isOfflineOther(uid),
      );
      return target ? { id: target, name: byId.get(target) ?? 'لاعب' } : null;
    }

    if (state.phase === 'legislative_chancellor') {
      return isOfflineOther(state.chancellor_id) && state.chancellor_id
        ? {
            id: state.chancellor_id,
            name: byId.get(state.chancellor_id) ?? 'المستشار',
          }
        : null;
    }

    if (
      state.phase === 'nomination' ||
      state.phase === 'legislative_president' ||
      state.phase === 'veto_pending' ||
      state.phase === 'power_investigate' ||
      state.phase === 'power_investigate_result' ||
      state.phase === 'power_peek' ||
      state.phase === 'power_special_election' ||
      state.phase === 'power_execution'
    ) {
      return isOfflineOther(state.president_id)
        ? {
            id: state.president_id,
            name: byId.get(state.president_id) ?? 'الرئيس',
          }
        : null;
    }

    return null;
  }, [isHost, state, presenceSynced, currentUserId, onlineUserIds]);

  const effectivePrivateState = useMemo<ShPrivateState | null>(() => {
    if (!state) return privateState;
    if (privateState?.myVote !== null && privateState?.myVote !== undefined) {
      return privateState;
    }
    if (optimisticVote && optimisticVote.version === state.state_version) {
      return {
        role: privateState?.role ?? null,
        knownAllies: privateState?.knownAllies ?? [],
        legislativeHand: privateState?.legislativeHand ?? null,
        peekedCards: privateState?.peekedCards ?? null,
        investigationResult: privateState?.investigationResult ?? null,
        myVote: optimisticVote.vote === 'yes',
      };
    }
    return privateState;
  }, [state, privateState, optimisticVote]);

  const sideMenuNode = menuOpen ? (
    <InGameSideMenu
      role={isHost ? 'host' : 'player'}
      gameName="هتلر السري"
      gameSummary={`5–10 لاعبين • ${room.settings?.narratorEnabled ? 'الراوي مفعّل' : 'الراوي معطّل'}`}
      roomCode={roomCodeFormatted}
      players={sideMenuPlayers}
      soundEnabled={soundEnabled}
      currentUserId={currentUserId}
      friendIds={friendIds}
      isGuest={isGuest}
      onToggleSound={(enabled) => {
        setSoundEnabledPref(enabled);
        setSoundEnabled(enabled);
        if (!enabled) stopShNarrator();
      }}
      onCopyCode={() => {
        void handleCopyCode();
      }}
      onClose={() => setMenuOpen(false)}
      onRules={() => {
        setMenuOpen(false);
        setRulesOpen(true);
      }}
      onAddFriend={onAddFriend}
      onKickPlayer={onKickPlayer}
      onBackToLobby={() => {
        setMenuOpen(false);
        onBackToLobby();
      }}
      onLeaveRoom={() => {
        setMenuOpen(false);
        onLeaveRoom();
      }}
    />
  ) : null;

  if (loadError && !state) {
    return (
      <div
        className="sh-root"
        dir="rtl"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 20,
        }}
      >
        <div
          className="sh-ballot sh-rim"
          style={{ maxWidth: 360, width: '100%' }}
        >
          <div className="sh-ballot__inner-frame sh-rim">
            <h2 className="sh-ballot__title">تعذر تحميل الطاولة</h2>
            <p className="sh-ballot__subtitle">{loadError}</p>
            <button
              type="button"
              className="sh-btn-primary sh-rim"
              disabled={retrying}
              onClick={() => {
                void handleRetryLoad();
              }}
            >
              {retrying ? 'جارٍ إعادة المحاولة...' : 'إعادة المحاولة'}
            </button>
            <button
              type="button"
              className="sh-btn-secondary sh-rim"
              onClick={onLeaveRoom}
            >
              مغادرة الغرفة
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (loading || !state) {
    return (
      <div className="sh-root" dir="rtl">
        <div className="sh-bg" aria-hidden="true">
          <img
            src={SH_BG_IMAGES.chamber}
            alt=""
            className="sh-bg__img"
            draggable={false}
          />
        </div>
        <div
          className="sh-screen"
          style={{ justifyContent: 'center', alignItems: 'center' }}
        >
          <span className="sh-phase-pill">جارٍ تجهيز الطاولة...</span>
        </div>
      </div>
    );
  }

  const playerCount = state.player_order.length || state.public_players.length;
  const presidentName =
    state.public_players.find((p) => p.userId === state.president_id)
      ?.displayName ?? 'الرئيس';
  const isPresident = state.president_id === currentUserId;
  const isChancellor = state.chancellor_id === currentUserId;

  const isPresidentLegislating =
    state.phase === 'legislative_president' &&
    isPresident &&
    Array.isArray(privateState?.legislativeHand) &&
    privateState.legislativeHand.length > 0;

  const isChancellorLegislating =
    state.phase === 'legislative_chancellor' &&
    isChancellor &&
    Array.isArray(privateState?.legislativeHand) &&
    privateState.legislativeHand.length > 0;

  const isPresidentPeeking =
    state.phase === 'power_peek' &&
    isPresident &&
    Array.isArray(privateState?.peekedCards) &&
    privateState.peekedCards.length > 0;

  const powerKey = `${state.state_version}:${state.phase}`;
  const isExecutivePower = isShExecutivePowerPhase(state.phase);
  const showPresidentPowerGuard =
    isExecutivePower && isPresident && powerGuardDismissedKey !== powerKey;
  const showObserverPowerGuard = isExecutivePower && !isPresident;

  const drawKey = `${state.state_version}:${state.round_number}`;
  const showPresidentDraw3 =
    isPresidentLegislating && draw3CompletedKey !== drawKey;

  let activeScreen: React.ReactNode;

  if (state.phase === 'reveal') {
    activeScreen = (
      <SecretHitlerReveal
        role={privateState?.role ?? 'liberal'}
        knownAllies={privateState?.knownAllies ?? []}
        players={state.public_players}
        isReady={state.ready_player_ids.includes(currentUserId)}
        readyCount={state.ready_player_ids.length}
        totalCount={playerCount}
        busy={busy}
        soundEnabled={soundEnabled}
        disconnectedTarget={disconnectedTarget}
        onToggleSound={toggleSound}
        onOpenMenu={() => setMenuOpen(true)}
        onReady={() => {
          playCue('ready');
          void runRpc(() => shMarkReady(room.id));
        }}
        onForceSkipDisconnected={(targetId) => {
          void runRpc(() => forceShSkipDisconnected(room.id, targetId));
        }}
      />
    );
  } else if (showPresidentDraw3 && privateState?.legislativeHand) {
    activeScreen = (
      <SecretHitlerDrawThree
        cards={privateState.legislativeHand}
        roundNumber={state.round_number}
        stateVersion={state.state_version}
        soundEnabled={soundEnabled}
        onToggleSound={toggleSound}
        onOpenMenu={() => setMenuOpen(true)}
        onComplete={() => setDraw3CompletedKey(drawKey)}
      />
    );
  } else if (isPresidentLegislating && privateState?.legislativeHand) {
    activeScreen = (
      <SecretHitlerLegislative
        mode="president"
        cards={privateState.legislativeHand}
        presidentName={presidentName}
        fascistPolicies={state.fascist_policies}
        vetoRejected={state.veto_rejected}
        stateVersion={state.state_version}
        busy={busy}
        soundEnabled={soundEnabled}
        onToggleSound={toggleSound}
        onOpenMenu={() => setMenuOpen(true)}
        onSubmitCard={(idx) => {
          void runRpc(() => shPresidentDiscard(room.id, idx));
        }}
      />
    );
  } else if (isChancellorLegislating && privateState?.legislativeHand) {
    activeScreen = (
      <SecretHitlerLegislative
        mode="chancellor"
        cards={privateState.legislativeHand}
        presidentName={presidentName}
        fascistPolicies={state.fascist_policies}
        vetoRejected={state.veto_rejected}
        stateVersion={state.state_version}
        busy={busy}
        soundEnabled={soundEnabled}
        onToggleSound={toggleSound}
        onOpenMenu={() => setMenuOpen(true)}
        onSubmitCard={(idx) => {
          void runRpc(() => shChancellorEnact(room.id, idx));
        }}
        onProposeVeto={() => {
          void runRpc(() => shChancellorProposeVeto(room.id));
        }}
      />
    );
  } else if (showPresidentPowerGuard && isShExecutivePowerPhase(state.phase)) {
    activeScreen = (
      <SecretHitlerPowerGuard
        powerPhase={state.phase}
        soundEnabled={soundEnabled}
        busy={busy}
        onToggleSound={toggleSound}
        onOpenMenu={() => setMenuOpen(true)}
        onActivate={() => setPowerGuardDismissedKey(powerKey)}
      />
    );
  } else if (isPresidentPeeking && privateState?.peekedCards) {
    activeScreen = (
      <SecretHitlerPeekScreen
        cards={privateState.peekedCards}
        busy={busy}
        soundEnabled={soundEnabled}
        onToggleSound={toggleSound}
        onOpenMenu={() => setMenuOpen(true)}
        onContinue={() => {
          void runRpc(() => shContinuePhase(room.id));
        }}
      />
    );
  } else if (state.phase === 'results') {
    activeScreen = (
      <SecretHitlerResults
        winner={state.winner ?? 'liberal'}
        winReason={state.win_reason}
        liberalPolicies={state.liberal_policies}
        fascistPolicies={state.fascist_policies}
        players={state.public_players}
        alivePlayerIds={state.alive_player_ids}
        revealedRoles={state.revealed_roles}
        currentUserId={currentUserId}
        isHost={isHost}
        busy={busy}
        soundEnabled={soundEnabled}
        onToggleSound={toggleSound}
        onOpenMenu={() => setMenuOpen(true)}
        onPlayAgain={() => {
          void runRpc(() => startSecretHitlerRound(room.id));
        }}
        onBackToLobby={onBackToLobby}
        onLeaveRoom={onLeaveRoom}
      />
    );
  } else {
    activeScreen = (
      <SecretHitlerTableScreen
        state={state}
        privateState={effectivePrivateState}
        currentUserId={currentUserId}
        onlineUserIds={onlineUserIds}
        presenceSynced={presenceSynced}
        secondsLeft={secondsLeft}
        isHost={isHost}
        busy={busy}
        soundEnabled={soundEnabled}
        newlyFilled={newlyFilled}
        disconnectedTarget={disconnectedTarget}
        isPowerGuardObserver={showObserverPowerGuard}
        previewNomineeId={
          state.phase === 'nomination' && !state.nominee_id
            ? previewNomineeId
            : null
        }
        onPreviewNominee={handlePreviewNominee}
        onToggleSound={toggleSound}
        onOpenMenu={() => setMenuOpen(true)}
        onNominate={(nomineeId) => {
          void runRpc(() => shNominateChancellor(room.id, nomineeId));
        }}
        onVote={(approve) => {
          const voteVersion = state.state_version;
          setOptimisticVote({
            version: voteVersion,
            vote: approve ? 'yes' : 'no',
          });
          playCue('vote-cast');
          void runRpc(() => shCastVote(room.id, approve)).then((ok) => {
            if (!ok) {
              setOptimisticVote((prev) =>
                prev && prev.version === voteVersion ? null : prev,
              );
            }
          });
        }}
        onContinuePhase={() => {
          void runRpc(() => shContinuePhase(room.id));
        }}
        onRespondVeto={(approve) => {
          void runRpc(() => shPresidentRespondVeto(room.id, approve));
        }}
        onExecutiveAction={(targetId) => {
          void runRpc(() => shExecutiveAction(room.id, targetId));
        }}
        onForceSkipDisconnected={(targetId) => {
          void runRpc(() => forceShSkipDisconnected(room.id, targetId));
        }}
      />
    );
  }

  return (
    <>
      {activeScreen}
      {sideMenuNode}
      <SecretHitlerRulesSheet
        open={rulesOpen}
        onClose={() => setRulesOpen(false)}
        playerCount={playerCount}
      />

      {privateError && (
        <div
          role="alert"
          className="sh-root sh-rim"
          style={{
            position: 'fixed',
            top: 'max(14px, env(safe-area-inset-top, 0px))',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 9999,
            minHeight: 0,
            width: 'min(calc(100% - 28px), 360px)',
            background: 'rgba(28, 14, 12, 0.94)',
            borderRadius: 14,
            padding: '10px 14px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            boxShadow: '0 8px 24px rgba(0, 0, 0, 0.75)',
            backdropFilter: 'blur(12px)',
            WebkitBackdropFilter: 'blur(12px)',
          }}
        >
          <span
            style={{
              color: '#fca5a5',
              fontSize: 12,
              fontWeight: 600,
              lineHeight: 1.4,
            }}
          >
            {privateError}
          </span>
          <button
            type="button"
            disabled={privateRetrying}
            className="sh-skip-btn sh-rim"
            style={{ flexShrink: 0 }}
            onClick={() => {
              void handleRetryPrivate();
            }}
          >
            {privateRetrying ? '...' : 'إعادة المحاولة'}
          </button>
        </div>
      )}

      {toast && (
        <div className="sh-toast-wrap">
          <Toast type={toast.type} message={toast.message} />
        </div>
      )}
    </>
  );
}

export default SecretHitlerLiveRoute;
