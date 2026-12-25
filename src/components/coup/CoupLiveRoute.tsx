import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { InGameSideMenu, type SideMenuPlayer } from '../InGameSideMenu';
import { Toast } from '../Toast';
import { CoupQuickCheatSheet } from './CoupQuickCheatSheet';
import { CoupRulesSheet } from './CoupRulesSheet';
import { CoupReveal } from '../../pages/coup/CoupReveal';
import { CoupTableScreen } from '../../pages/coup/CoupTableScreen';
import { CoupExchange } from '../../pages/coup/CoupExchange';
import { CoupLoseInfluence } from '../../pages/coup/CoupLoseInfluence';
import { CoupResults } from '../../pages/coup/CoupResults';
import { useWakeLock } from '../../hooks/useWakeLock';
import { useToast } from '../../hooks/useToast';
import { playCue } from '../../lib/feedback';
import {
  isSoundEnabled,
  setSoundEnabledPref,
} from '../../lib/preferences';
import {
  formatCoupTimeoutLabel,
  type CoupRole,
} from '../../lib/coupAssets';
import {
  COUP_V2_BG_IMAGES,
  preloadCoupV2Assets,
} from '../../lib/coupV2Assets';
import '../../styles/coup-v2.css';
import {
  coupConfirmExchange,
  coupDeclareAction,
  coupDrawReplacement,
  coupGetMyHand,
  coupLoseInfluence,
  coupMarkReady,
  coupResolveTimeout,
  coupRespond,
  fetchCoupPublicState,
  forceCoupSkipDisconnected,
  startCoupRound,
  subscribeToCoupRoom,
  type CoupActionType,
  type CoupPublicState,
  type CoupRespondDecision,
} from '../../lib/coupGame';
import type { RoomRecord } from '../../lib/rooms';

export interface CoupLiveRouteProps {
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

export function CoupLiveRoute({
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
}: CoupLiveRouteProps) {
  useWakeLock(true);

  const [state, setState] = useState<CoupPublicState | null>(null);
  const [myCards, setMyCards] = useState<CoupRole[]>([]);
  const [exchangeDrawn, setExchangeDrawn] = useState<CoupRole[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [retrying, setRetrying] = useState(false);
  const [handError, setHandError] = useState<string | null>(null);
  const [handRetrying, setHandRetrying] = useState(false);
  const [busy, setBusy] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [cheatOpen, setCheatOpen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(() => isSoundEnabled());
  const [nowMs, setNowMs] = useState(() => Date.now());
  const { toast, showToast } = useToast(2800);

  const retryInFlightRef = useRef(false);
  const handRetryInFlightRef = useRef(false);
  const timeoutFiredVersionRef = useRef<number | null>(null);
  const prevPhaseRef = useRef<string | null>(null);
  const prevVersionRef = useRef<number | null>(null);
  const prevPlayersRef = useRef<Map<string, string> | null>(null);
  const stateRef = useRef<CoupPublicState | null>(null);
  stateRef.current = state;

  // Preload all Coup V2 assets on mount for instantaneous reveals
  useEffect(() => {
    void preloadCoupV2Assets();
  }, []);

  // Fix 2: notify everyone when a player leaves or is kicked (ignore self, initial load, and transient empty snapshots)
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

  const totalTimeoutSec =
    room.settings?.responseTimeoutSec === 15 ||
    room.settings?.responseTimeoutSec === 20 ||
    room.settings?.responseTimeoutSec === 30
      ? room.settings.responseTimeoutSec
      : null;

  const loadHand = useCallback(async () => {
    const res = await coupGetMyHand(room.id);
    if (res.ok && res.data) {
      setMyCards(res.data.cards ?? []);
      setExchangeDrawn(res.data.exchangeDrawnCards ?? null);
      setHandError(null);
      return true;
    }
    setHandError(res.error || 'تعذر تحميل أوراقك، تحقق من الاتصال وحاول مجدداً.');
    return false;
  }, [room.id]);

  const handleRetryHand = useCallback(async () => {
    if (handRetryInFlightRef.current) return;
    handRetryInFlightRef.current = true;
    setHandRetrying(true);
    try {
      await loadHand();
    } finally {
      handRetryInFlightRef.current = false;
      setHandRetrying(false);
    }
  }, [loadHand]);

  const checkAndResolveTimeout = useCallback(
    (targetState: CoupPublicState | null) => {
      if (!targetState || !targetState.deadline_at) return;
      const deadlineMs = Date.parse(targetState.deadline_at);
      if (Number.isNaN(deadlineMs) || Date.now() < deadlineMs) return;
      // Guardrail 2: fire at most once per state_version
      if (timeoutFiredVersionRef.current === targetState.state_version) return;
      timeoutFiredVersionRef.current = targetState.state_version;
      void coupResolveTimeout(room.id);
    },
    [room.id],
  );

  const resyncAll = useCallback(async () => {
    try {
      const fresh = await fetchCoupPublicState(room.id);
      if (fresh) {
        setState(fresh);
        setLoadError(null);
        checkAndResolveTimeout(fresh);
        await loadHand();
      } else if (!stateRef.current) {
        setLoadError('تعذر تحميل حالة الطاولة، تحقق من اتصالك بالإنترنت وحاول مرة أخرى.');
      }
    } catch {
      if (!stateRef.current) {
        setLoadError('حدث خطأ أثناء تحميل الطاولة، حاول مرة أخرى.');
      }
    } finally {
      setLoading(false);
    }
  }, [room.id, loadHand, checkAndResolveTimeout]);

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

  // Initial fetch + Realtime subscription
  useEffect(() => {
    let active = true;
    void resyncAll();

    const unsub = subscribeToCoupRoom(room.id, (nextState) => {
      if (!active) return;
      setState(nextState);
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
  }, [room.id, resyncAll]);

  // Re-fetch private hand & reset timeout guard whenever state_version or phase advances
  useEffect(() => {
    if (!state) return;
    if (prevVersionRef.current !== state.state_version) {
      timeoutFiredVersionRef.current = null;
      void loadHand();
    }

    // Guardrail 3: play feedback cues on transitions only (skip initial mount)
    const prevPhase = prevPhaseRef.current;
    prevPhaseRef.current = state.phase;
    prevVersionRef.current = state.state_version;

    if (prevPhase !== null && prevPhase !== state.phase) {
      if (state.phase === 'action_select') {
        playCue('turn-advance');
      } else if (state.phase === 'response_window') {
        playCue('tie');
      } else if (state.phase === 'lose_influence') {
        playCue('eliminated');
      } else if (state.phase === 'results') {
        playCue(state.winner_id === currentUserId ? 'win-citizens' : 'win-spy');
      }
    }
  }, [state?.state_version, state?.phase, state?.winner_id, currentUserId, loadHand]);

  // Lightweight countdown ticker when deadline_at is active
  useEffect(() => {
    if (!state?.deadline_at) return;
    setNowMs(Date.now());
    const id = window.setInterval(() => {
      setNowMs(Date.now());
      checkAndResolveTimeout(stateRef.current);
    }, 250);
    return () => window.clearInterval(id);
  }, [state?.deadline_at, state?.state_version, checkAndResolveTimeout]);

  const secondsLeft = useMemo(() => {
    if (!state?.deadline_at) return null;
    const ms = Date.parse(state.deadline_at) - nowMs;
    if (Number.isNaN(ms)) return null;
    return Math.max(0, Math.ceil(ms / 1000));
  }, [state?.deadline_at, nowMs]);

  const toggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabledPref(next);
    setSoundEnabled(next);
    playCue(next ? 'toggle-on' : 'toggle-off', { skipSoundGate: next });
  };

  // Guardrail 1: single in-flight double-tap wrapper
  const runRpc = async (fn: () => Promise<{ ok: boolean; error?: string }>) => {
    if (busy) return;
    setBusy(true);
    try {
      const res = await fn();
      if (!res.ok) {
        showToast(res.error || 'تعذر تنفيذ الإجراء', 'error');
        playCue('error');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(room.code);
      showToast('تم نسخ الرمز', 'success');
    } catch {
      // ignore
    }
  };

  const sideMenuNode = menuOpen ? (
    <InGameSideMenu
      role={isHost ? 'host' : 'player'}
      gameName="الانقلاب"
      gameSummary={`2–10 لاعبين • ${formatCoupTimeoutLabel(totalTimeoutSec)}`}
      roomCode={roomCodeFormatted}
      players={sideMenuPlayers}
      soundEnabled={soundEnabled}
      currentUserId={currentUserId}
      friendIds={friendIds}
      isGuest={isGuest}
      onToggleSound={(enabled) => {
        setSoundEnabledPref(enabled);
        setSoundEnabled(enabled);
      }}
      onCopyCode={() => {
        void handleCopyCode();
      }}
      onClose={() => setMenuOpen(false)}
      onRules={() => {
        setMenuOpen(false);
        setRulesOpen(true);
      }}
      extraActions={
        <button
          type="button"
          className="suhba-drawer__row"
          onClick={() => {
            setMenuOpen(false);
            setCheatOpen(true);
          }}
        >
          <span className="suhba-drawer__row-main">
            <span style={{ width: 17, textAlign: 'center', fontWeight: 700, color: '#34d399' }}>
              ؟
            </span>
            <span className="suhba-drawer__row-label">دليل الشخصيات السريع</span>
          </span>
        </button>
      }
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
        dir="rtl"
        style={{
          minHeight: '100dvh',
          backgroundColor: '#000000',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 20,
        }}
      >
        <div
          className="rim-card"
          style={{
            width: '100%',
            maxWidth: 360,
            background: '#0b0b0d',
            borderRadius: 20,
            padding: 24,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 14,
            textAlign: 'center',
          }}
        >
          <h2 style={{ margin: 0, color: '#f4f4f5', fontSize: 18, fontWeight: 700 }}>
            تعذر تحميل الطاولة
          </h2>
          <p style={{ margin: 0, color: '#a1a1aa', fontSize: 14, lineHeight: 1.6 }}>
            {loadError}
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, width: '100%', marginTop: 4 }}>
            <button
              type="button"
              className="results-secondary-btn rim-emerald"
              disabled={retrying}
              onClick={() => {
                void handleRetryLoad();
              }}
              style={{
                width: '100%',
                opacity: retrying ? 0.7 : 1,
                cursor: retrying ? 'wait' : 'pointer',
              }}
            >
              {retrying ? 'جارٍ إعادة المحاولة...' : 'إعادة المحاولة'}
            </button>
            <button
              type="button"
              className="confirm-exit-btn confirm-exit-btn--leave"
              onClick={onLeaveRoom}
              style={{ width: '100%' }}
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
      <div className="coup-v2 coup-v2-shell" dir="rtl">
        <img
          src={COUP_V2_BG_IMAGES.room}
          alt=""
          aria-hidden="true"
          className="coup-v2-bg-layer"
          draggable={false}
        />
        <div className="coup-v2-bg-falloff" aria-hidden="true" />
        <div className="coup-v2-screen__inner" style={{ justifyContent: 'center', alignItems: 'center' }}>
          <span className="coup-v2-phase-pill coup-v2-phase-pill--gold coup-v2-rim">
            جارٍ تجهيز الطاولة...
          </span>
        </div>
      </div>
    );
  }

  const selfPlayer = state.public_players.find((p) => p.userId === currentUserId);
  const readyCount = state.public_players.filter((p) => p.isReady).length;
  const totalPlayers = state.public_players.length;
  const isLoseTarget =
    state.phase === 'lose_influence' &&
    state.lose_influence_queue[0]?.userId === currentUserId;
  const isExchangeActor =
    state.phase === 'ambassador_exchange' &&
    state.turn_order[state.active_player_index] === currentUserId &&
    exchangeDrawn !== null;

  const loseReason = state.lose_influence_queue[0]?.reason;
  const loseReasonText =
    loseReason === 'coup'
      ? 'تعرّضت لانقلاب — ستُكشف هذه الورقة للجميع'
      : loseReason === 'assassinate'
        ? 'تم اغتيالك — اختر ورقة لخسارتها'
        : loseReason === 'failed_challenge'
          ? 'خسرت التحدي — ستُكشف هذه الورقة للجميع'
          : 'كُشف خداعك — ستُكشف هذه الورقة للجميع';

  return (
    <div className="coup-v2 coup-v2-shell" dir="rtl">
      <img
        src={COUP_V2_BG_IMAGES.room}
        alt=""
        aria-hidden="true"
        className="coup-v2-bg-layer"
        draggable={false}
      />
      <div className="coup-v2-bg-falloff" aria-hidden="true" />
      {state.phase === 'reveal' ? (
        <CoupReveal
          cards={myCards}
          coins={selfPlayer?.coins ?? 2}
          isReady={Boolean(selfPlayer?.isReady)}
          readyCount={readyCount}
          totalCount={totalPlayers}
          busy={busy}
          soundEnabled={soundEnabled}
          onToggleSound={toggleSound}
          onOpenMenu={() => setMenuOpen(true)}
          onReady={() => {
            playCue('ready');
            void runRpc(() => coupMarkReady(room.id));
          }}
        />
      ) : isExchangeActor ? (
        <CoupExchange
          poolCards={[...myCards, ...(exchangeDrawn ?? [])]}
          keepCount={Math.max(1, myCards.length)}
          stateKey={state.state_version}
          busy={busy}
          soundEnabled={soundEnabled}
          onToggleSound={toggleSound}
          onOpenMenu={() => setMenuOpen(true)}
          onConfirm={(indices) => {
            void runRpc(() => coupConfirmExchange(room.id, indices));
          }}
        />
      ) : isLoseTarget ? (
        <CoupLoseInfluence
          cards={myCards}
          reasonText={loseReasonText}
          stateKey={state.state_version}
          busy={busy}
          soundEnabled={soundEnabled}
          onToggleSound={toggleSound}
          onOpenMenu={() => setMenuOpen(true)}
          onConfirm={(idx) => {
            void runRpc(() => coupLoseInfluence(room.id, idx));
          }}
        />
      ) : state.phase === 'results' ? (
        <CoupResults
          standings={state.standings ?? []}
          players={state.public_players}
          currentUserId={currentUserId}
          isHost={isHost}
          busy={busy}
          soundEnabled={soundEnabled}
          onToggleSound={toggleSound}
          onOpenMenu={() => setMenuOpen(true)}
          onPlayAgain={() => {
            void runRpc(() => startCoupRound(room.id));
          }}
          onBackToLobby={onBackToLobby}
        />
      ) : (
        <CoupTableScreen
          state={state}
          myCards={myCards}
          currentUserId={currentUserId}
          onlineUserIds={onlineUserIds}
          secondsLeft={secondsLeft}
          totalSeconds={state.phase === 'card_swap_draw' ? 10 : totalTimeoutSec}
          isHost={isHost}
          busy={busy}
          soundEnabled={soundEnabled}
          onToggleSound={toggleSound}
          onOpenMenu={() => setMenuOpen(true)}
          onDeclareAction={(action: CoupActionType, targetId?: string | null) => {
            void runRpc(() => coupDeclareAction(room.id, action, targetId));
          }}
          onRespond={(decision: CoupRespondDecision, blockRole?: CoupRole | null) => {
            void runRpc(() => coupRespond(room.id, decision, blockRole));
          }}
          onDrawReplacement={() => {
            void runRpc(() => coupDrawReplacement(room.id));
          }}
          onForceSkipDisconnected={(targetUserId) => {
            void runRpc(() => forceCoupSkipDisconnected(room.id, targetUserId));
          }}
        />
      )}

      {sideMenuNode}
      <CoupRulesSheet open={rulesOpen} onClose={() => setRulesOpen(false)} />
      <CoupQuickCheatSheet open={cheatOpen} onClose={() => setCheatOpen(false)} />

      {handError && (
        <div
          role="alert"
          className="rim-card"
          style={{
            position: 'fixed',
            top: 'max(14px, env(safe-area-inset-top, 0px))',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 9999,
            width: 'min(calc(100% - 28px), 360px)',
            background: 'rgba(18, 10, 10, 0.94)',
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
          <span style={{ color: '#fca5a5', fontSize: 12, fontWeight: 600, lineHeight: 1.4 }}>
            {handError}
          </span>
          <button
            type="button"
            className="rim-emerald"
            disabled={handRetrying}
            onClick={() => {
              void handleRetryHand();
            }}
            style={{
              flexShrink: 0,
              background: '#052e1e',
              color: '#34d399',
              fontSize: 12,
              fontWeight: 700,
              padding: '6px 10px',
              borderRadius: 10,
              border: 'none',
              cursor: handRetrying ? 'wait' : 'pointer',
              opacity: handRetrying ? 0.7 : 1,
            }}
          >
            {handRetrying ? '...' : 'إعادة المحاولة'}
          </button>
        </div>
      )}

      {toast && (
        <div className="coup-v2-toast-wrap">
          <Toast type={toast.type} message={toast.message} />
        </div>
      )}
    </div>
  );
}

export default CoupLiveRoute;
