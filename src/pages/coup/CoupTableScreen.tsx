import { useEffect, useState, type PointerEventHandler } from 'react';
import { CoupCard } from '../../components/coup/CoupCard';
import { CoupCoinBadge } from '../../components/coup/CoupCoinBadge';
import {
  CoupTable,
  type CoupSeatPlayer,
  type CoupSeatTone,
} from '../../components/coup/CoupTable';
import { CoupResponseSheet } from './CoupResponseSheet';
import { COUP_ROLE_LABELS, type CoupRole } from '../../lib/coupAssets';
import type {
  CoupActionType,
  CoupPublicState,
  CoupRespondDecision,
} from '../../lib/coupGame';
import { playCue } from '../../lib/feedback';
import eyeIcon from '../../assets/icons/eye.svg';
import eyeOffIcon from '../../assets/icons/eye-off.svg';
import lockIcon from '../../assets/icons/lock.svg';
import soundLobbyIcon from '../../assets/icons/sound-lobby.svg';
import menuIcon from '../../assets/icons/menu.svg';
import '../../styles/coup.css';

export interface CoupTableScreenProps {
  state: CoupPublicState;
  myCards: CoupRole[];
  currentUserId: string;
  onlineUserIds?: Set<string>;
  secondsLeft: number | null;
  totalSeconds: number | null;
  isHost?: boolean;
  busy?: boolean;
  soundEnabled?: boolean;
  forceHolding?: boolean;
  forcePendingTargetAction?: CoupActionType | null;
  onToggleSound?: () => void;
  onOpenMenu?: () => void;
  onDeclareAction: (action: CoupActionType, targetId?: string | null) => void;
  onRespond: (decision: CoupRespondDecision, blockRole?: CoupRole | null) => void;
  onDrawReplacement: () => void;
  onForceSkipDisconnected?: (userId: string) => void;
}

const TARGETED_ACTIONS: CoupActionType[] = ['coup', 'assassinate', 'steal'];

export function CoupTableScreen({
  state,
  myCards,
  currentUserId,
  onlineUserIds,
  secondsLeft,
  totalSeconds,
  isHost = false,
  busy = false,
  soundEnabled = true,
  forceHolding,
  forcePendingTargetAction = null,
  onToggleSound,
  onOpenMenu,
  onDeclareAction,
  onRespond,
  onDrawReplacement,
  onForceSkipDisconnected,
}: CoupTableScreenProps) {
  const [internalHolding, setInternalHolding] = useState(false);
  const [pendingTargetAction, setPendingTargetAction] =
    useState<CoupActionType | null>(forcePendingTargetAction);

  const isHolding = forceHolding !== undefined ? forceHolding : internalHolding;

  // Guardrail 3: reset local targeting whenever state_version or phase changes
  useEffect(() => {
    setPendingTargetAction(forcePendingTargetAction);
  }, [state.state_version, state.phase, forcePendingTargetAction]);

  const activePlayerId = state.turn_order[state.active_player_index] ?? null;
  const isMyTurn = activePlayerId === currentUserId;
  const selfPlayer = state.public_players.find((p) => p.userId === currentUserId);
  const myCoins = selfPlayer?.coins ?? 0;
  const isEliminated = Boolean(selfPlayer?.isEliminated);
  const mandatoryCoup = isMyTurn && state.phase === 'action_select' && myCoins >= 10;

  const isSwapPhase = state.phase === 'card_swap_draw';
  const isSwappingMe =
    isSwapPhase && state.card_swap_target?.userId === currentUserId;

  const getSeatTone = (userId: string): CoupSeatTone => {
    if (state.phase === 'card_swap_draw') {
      if (state.card_swap_target?.userId === userId) return 'active';
      if (state.lose_influence_queue[0]?.userId === userId) return 'coral';
      return 'none';
    }
    if (state.phase === 'response_window') {
      if (state.pending_block) {
        if (state.pending_block.blockerId === userId) return 'active';
        if (state.pending_action?.actorId === userId) return 'coral';
        return 'none';
      }
      if (state.pending_action?.actorId === userId) return 'amber';
      if (state.pending_action?.targetId === userId) return 'coral';
      return 'none';
    }
    if (state.phase === 'action_select') {
      if (userId === activePlayerId) return 'active';
    }
    return 'none';
  };

  const opponents: CoupSeatPlayer[] = state.public_players
    .filter((p) => p.userId !== currentUserId)
    .map((p) => {
      const seatTone = getSeatTone(p.userId);
      return {
        id: p.userId,
        name: p.displayName,
        avatarUrl: p.avatarUrl,
        coins: p.coins,
        aliveCards: p.aliveCount,
        lostCards: p.revealedCards,
        seatTone,
        isActiveTurn: seatTone === 'active',
        isChallenged: seatTone === 'coral',
        isDisconnected: onlineUserIds
          ? onlineUserIds.size > 0 && !onlineUserIds.has(p.userId)
          : false,
        isEliminated: p.isEliminated,
      };
    });

  const disconnectedOffline = opponents.find(
    (op) => op.isDisconnected && !op.isEliminated,
  );

  // Top phase pill
  let pillLabel = 'جولة الانقلاب';
  let pillTone: 'emerald' | 'amber' | 'coral' | 'muted' = 'emerald';
  if (isEliminated) {
    pillLabel = 'مشاهد •';
    pillTone = 'amber';
  } else if (isSwapPhase) {
    pillLabel = 'استبدال ورقة •';
    pillTone = 'emerald';
  } else if (state.phase === 'response_window') {
    if (state.pending_block) {
      pillLabel = 'تحدي الصد •';
      pillTone = 'amber';
    } else if (state.pending_action?.type === 'foreign_aid') {
      pillLabel = 'صد المساعدة •';
      pillTone = 'emerald';
    } else {
      pillLabel = 'تحدٍ أو صد •';
      pillTone = 'amber';
    }
  } else if (state.phase === 'ambassador_exchange') {
    pillLabel = 'تبادل الأوراق •';
    pillTone = 'emerald';
  } else if (mandatoryCoup) {
    pillLabel = 'انقلاب إجباري •';
    pillTone = 'amber';
  } else if (isMyTurn) {
    pillLabel = 'دورك الآن •';
    pillTone = 'emerald';
  } else {
    const activeName =
      state.public_players.find((p) => p.userId === activePlayerId)?.displayName ?? 'لاعب';
    pillLabel = `دور ${activeName}`;
    pillTone = 'muted';
  }

  const handleActionClick = (action: CoupActionType) => {
    if (busy || !isMyTurn || state.phase !== 'action_select') return;
    if (mandatoryCoup && action !== 'coup') return;
    playCue('tap');
    if (TARGETED_ACTIONS.includes(action)) {
      setPendingTargetAction(action);
      return;
    }
    onDeclareAction(action, null);
  };

  const handleSelectTarget = (targetId: string) => {
    if (!pendingTargetAction || busy) return;
    playCue('tap');
    const action = pendingTargetAction;
    setPendingTargetAction(null);
    onDeclareAction(action, targetId);
  };

  const handlePointerDown: PointerEventHandler<HTMLElement> = (e) => {
    if (forceHolding !== undefined || isEliminated) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    playCue('curtain-peek');
    setInternalHolding(true);
  };

  const handleRelease = () => {
    if (forceHolding !== undefined) return;
    if (internalHolding) setInternalHolding(false);
  };

  const swappedRole = state.card_swap_target?.roleToReplace ?? null;
  const swappedRoleLabel = swappedRole ? COUP_ROLE_LABELS[swappedRole] : '';
  const swapPlayerName = state.card_swap_target
    ? (state.public_players.find((p) => p.userId === state.card_swap_target?.userId)
        ?.displayName ?? 'لاعب')
    : '';
  const nextLoserId = state.lose_influence_queue[0]?.userId ?? null;
  const nextLoserName = nextLoserId
    ? nextLoserId === currentUserId
      ? 'أنت'
      : (state.public_players.find((p) => p.userId === nextLoserId)?.displayName ?? 'لاعب')
    : null;

  const deckPillText = isSwapPhase
    ? isSwappingMe
      ? `أثبتّ ${swappedRoleLabel}!`
      : `${swapPlayerName} أثبت ${swappedRoleLabel}!`
    : (state.last_log?.text ?? null);

  return (
    <div className="coup-screen coup-screen--table" dir="rtl">
      <div className="coup-screen__inner coup-screen__inner--table">
        {/* Top Bar */}
        <header className="coup-topbar">
          <button
            type="button"
            className="coup-icon-btn rim-button"
            onClick={onOpenMenu}
            aria-label="القائمة"
          >
            <img src={menuIcon} alt="" width={17} height={17} aria-hidden="true" />
          </button>

          <span className={`coup-phase-pill coup-phase-pill--${pillTone}`}>
            {pillLabel}
          </span>

          <button
            type="button"
            className={`coup-icon-btn rim-button ${!soundEnabled ? 'is-muted' : ''}`}
            onClick={onToggleSound}
            aria-label={soundEnabled ? 'كتم الصوت' : 'تشغيل الصوت'}
            aria-pressed={!soundEnabled}
          >
            <img src={soundLobbyIcon} alt="" width={17} height={17} aria-hidden="true" />
          </button>
        </header>

        {/* Eliminated Spectator Banner (157:1009) */}
        {isEliminated && (
          <div className="coup-warning-strip coup-warning-strip--amber" role="status">
            تم إقصاؤك من اللعبة — أنت الآن مشاهد
          </div>
        )}

        {/* Targeting Banner (152:435) */}
        {pendingTargetAction && !isEliminated && (
          <div className="coup-target-banner rim-emerald">
            <span>
              اختر خصماً لتنفيذ{' '}
              {pendingTargetAction === 'coup'
                ? 'الانقلاب (-7)'
                : pendingTargetAction === 'assassinate'
                  ? 'الاغتيال (-3)'
                  : 'السرقة (+2)'}
            </span>
            <button
              type="button"
              className="coup-target-cancel rim-button"
              onClick={() => setPendingTargetAction(null)}
            >
              إلغاء
            </button>
          </div>
        )}

        {/* Host-only skip offline player escape hatch */}
        {isHost && disconnectedOffline && onForceSkipDisconnected && (
          <button
            type="button"
            className="coup-skip-offline rim-button"
            disabled={busy}
            onClick={() => onForceSkipDisconnected(disconnectedOffline.id)}
          >
            تخطي {disconnectedOffline.name} (غير متصل)
          </button>
        )}

        {/* Parametric Oval Tabletop */}
        <CoupTable
          opponents={opponents}
          deckCount={state.deck_count}
          lastActionText={deckPillText}
          lastActionTone={isSwapPhase ? 'emerald' : 'emerald'}
          revealedChip={isSwapPhase && swappedRole ? { role: swappedRole } : null}
          targetingMode={Boolean(pendingTargetAction)}
          onSelectTarget={handleSelectTarget}
          deckInteractive={isSwappingMe && !busy}
          onDeckClick={isSwappingMe ? onDrawReplacement : undefined}
        />

        {isSwappingMe && (
          <p className="coup-swap-hint">اضغط على الكومة لسحب بطاقة بديلة</p>
        )}

        {/* My Seat Foreground */}
        <section className="coup-my-seat" aria-label="مقعدك">
          <div className="coup-my-cards-col">
            <div
              className="coup-my-cards-row"
              onPointerDown={handlePointerDown}
              onPointerUp={handleRelease}
              onPointerLeave={handleRelease}
              onPointerCancel={handleRelease}
              onContextMenu={(e) => e.preventDefault()}
            >
              {isEliminated ? (
                (selfPlayer?.revealedCards ?? []).map((role, i) => (
                  <CoupCard
                    key={`lost-${role}-${i}`}
                    role={role}
                    size="sm"
                    dimmed
                    badge="مكشوفة"
                    badgeTone="muted"
                  />
                ))
              ) : (
                <>
                  {isSwappingMe && (
                    <button
                      type="button"
                      className="coup-swap-slot"
                      disabled={busy}
                      onClick={onDrawReplacement}
                    >
                      <span className="coup-swap-slot__plus">+</span>
                      <span className="coup-swap-slot__text">بطاقة بديلة</span>
                    </button>
                  )}
                  {(myCards.length > 0 ? myCards : (['back', 'back'] as const))
                    .slice(0, isSwappingMe ? Math.max(0, myCards.length - 1) : 2)
                    .map((role, idx) => (
                      <CoupCard
                        key={`mine-${role}-${idx}`}
                        role={isHolding ? role : 'back'}
                        revealed={isHolding}
                        size="sm"
                      />
                    ))}
                  {(selfPlayer?.revealedCards ?? []).map((role, idx) => (
                    <CoupCard
                      key={`self-lost-${role}-${idx}`}
                      role={role}
                      size="sm"
                      dimmed
                      badge="مكشوفة"
                      badgeTone="muted"
                    />
                  ))}
                </>
              )}
            </div>
            {!isEliminated && (
              <span className="coup-my-peek-hint">
                <img
                  src={isHolding ? eyeOffIcon : eyeIcon}
                  alt=""
                  width={12}
                  height={12}
                  aria-hidden="true"
                />
                <span>{isHolding ? 'أفلت للإخفاء' : 'اضغط مطولاً للكشف'}</span>
              </span>
            )}
          </div>

          <div className="coup-my-balance-col">
            <span className="coup-my-label">أنت</span>
            <CoupCoinBadge count={myCoins} suffix="عملات" size="lg" />
          </div>
        </section>

        {/* Bottom Zone (varies by phase & role) */}
        <footer className="coup-action-zone">
          {state.phase === 'response_window' && state.pending_action ? (
            <CoupResponseSheet
              pendingAction={state.pending_action}
              pendingBlock={state.pending_block}
              players={state.public_players}
              currentUserId={currentUserId}
              passedUserIds={state.passed_user_ids}
              secondsLeft={secondsLeft}
              totalSeconds={totalSeconds}
              busy={busy}
              onRespond={onRespond}
            />
          ) : isSwappingMe ? (
            <div className="coup-status-card rim-emerald">
              <span className="coup-phase-pill coup-phase-pill--emerald">
                {secondsLeft !== null ? `سحب تلقائي بعد ${secondsLeft} ث` : 'اسحب ورقة بديلة'}
              </span>
              {secondsLeft !== null && (
                <div className="coup-resp-timer-track">
                  <div
                    className="coup-resp-timer-fill"
                    style={{ width: `${Math.max(0, Math.min(100, (secondsLeft / 10) * 100))}%` }}
                  />
                </div>
              )}
              <p className="coup-status-card__sub">اضغط على الكومة أو انتظر السحب التلقائي</p>
            </div>
          ) : isSwapPhase ? (
            <div className="coup-status-card rim-subtle">
              <div className="coup-status-card__lead">
                <span className="coup-status-dot" aria-hidden="true" />
                <p className="coup-status-card__title">
                  {swapPlayerName} يسحب بطاقة بديلة من الكومة...
                </p>
              </div>
              {nextLoserName ? (
                <p className="coup-status-card__sub">
                  {nextLoserId === currentUserId
                    ? 'بعدها تخسر إحدى أوراقك'
                    : `بعدها يخسر ${nextLoserName} إحدى أوراقه`}
                </p>
              ) : null}
            </div>
          ) : state.phase === 'turn_outcome' ? (
            <div className="coup-status-card rim-subtle">
              <p className="coup-status-card__title">
                {state.last_log?.text || 'تم حسم الجولة'}
              </p>
            </div>
          ) : state.phase === 'ambassador_exchange' ? (
            <div className="coup-status-card rim-subtle">
              <p className="coup-status-card__title">
                {state.public_players.find((p) => p.userId === activePlayerId)?.displayName ?? 'لاعب'}{' '}
                يختار أوراقه من الكومة...
              </p>
            </div>
          ) : isEliminated ? (
            <div className="coup-status-card coup-status-card--amber">
              <p className="coup-status-card__title">متابعة الجولة بصفتك مشاهداً</p>
              <p className="coup-status-card__sub">بانتظار انتهاء الجولة الحالية</p>
            </div>
          ) : isMyTurn && state.phase === 'action_select' ? (
            /* 7-Action Keypad (146:22 / 163:1472) */
            <div className="coup-actions-stack">
              {mandatoryCoup && (
                <div className="coup-warning-strip coup-warning-strip--amber" role="alert">
                  لديك 10 عملات — يجب تنفيذ الانقلاب
                </div>
              )}

              <div className="coup-actions-row">
                <button
                  type="button"
                  className={`coup-action-btn rim-button ${mandatoryCoup ? 'is-locked' : ''}`}
                  disabled={busy || mandatoryCoup}
                  onClick={() => handleActionClick('income')}
                >
                  {mandatoryCoup && (
                    <img src={lockIcon} alt="" width={11} height={11} className="coup-action-btn__lock" aria-hidden="true" />
                  )}
                  <span className="coup-action-btn__title">دخل</span>
                  <span className="coup-action-btn__delta is-emerald" dir="ltr">+1</span>
                </button>
                <button
                  type="button"
                  className={`coup-action-btn rim-button ${mandatoryCoup ? 'is-locked' : ''}`}
                  disabled={busy || mandatoryCoup}
                  onClick={() => handleActionClick('foreign_aid')}
                >
                  {mandatoryCoup && (
                    <img src={lockIcon} alt="" width={11} height={11} className="coup-action-btn__lock" aria-hidden="true" />
                  )}
                  <span className="coup-action-btn__title">مساعدة</span>
                  <span className="coup-action-btn__delta is-emerald" dir="ltr">+2</span>
                </button>
                <button
                  type="button"
                  className={`coup-action-btn ${
                    mandatoryCoup
                      ? 'coup-action-btn--mandatory'
                      : myCoins >= 7
                        ? 'rim-emerald'
                        : 'rim-subtle is-locked'
                  }`}
                  disabled={busy || myCoins < 7}
                  onClick={() => handleActionClick('coup')}
                >
                  <span className="coup-action-btn__title">انقلاب</span>
                  <span
                    className={`coup-action-btn__delta ${
                      mandatoryCoup ? 'is-amber' : myCoins >= 7 ? 'is-coral' : ''
                    }`}
                    dir="ltr"
                  >
                    -7
                  </span>
                </button>
              </div>

              <div className="coup-actions-row">
                <button
                  type="button"
                  className={`coup-action-btn coup-action-btn--role rim-emerald ${mandatoryCoup ? 'is-locked' : ''}`}
                  disabled={busy || mandatoryCoup}
                  onClick={() => handleActionClick('tax')}
                >
                  {mandatoryCoup && (
                    <img src={lockIcon} alt="" width={11} height={11} className="coup-action-btn__lock" aria-hidden="true" />
                  )}
                  <span className="coup-action-btn__title">الدوق</span>
                  <span className="coup-action-btn__delta is-emerald" dir="ltr">+3</span>
                </button>
                <button
                  type="button"
                  className={`coup-action-btn coup-action-btn--role rim-emerald ${
                    mandatoryCoup || myCoins < 3 ? 'is-locked' : ''
                  }`}
                  disabled={busy || mandatoryCoup || myCoins < 3}
                  onClick={() => handleActionClick('assassinate')}
                >
                  {mandatoryCoup && (
                    <img src={lockIcon} alt="" width={11} height={11} className="coup-action-btn__lock" aria-hidden="true" />
                  )}
                  <span className="coup-action-btn__title">القاتل</span>
                  <span className="coup-action-btn__delta is-coral" dir="ltr">-3</span>
                </button>
              </div>

              <div className="coup-actions-row">
                <button
                  type="button"
                  className={`coup-action-btn coup-action-btn--role rim-emerald ${mandatoryCoup ? 'is-locked' : ''}`}
                  disabled={busy || mandatoryCoup}
                  onClick={() => handleActionClick('steal')}
                >
                  {mandatoryCoup && (
                    <img src={lockIcon} alt="" width={11} height={11} className="coup-action-btn__lock" aria-hidden="true" />
                  )}
                  <span className="coup-action-btn__title">كابتن</span>
                  <span className="coup-action-btn__delta is-emerald">سرقة +2</span>
                </button>
                <button
                  type="button"
                  className={`coup-action-btn coup-action-btn--role rim-emerald ${mandatoryCoup ? 'is-locked' : ''}`}
                  disabled={busy || mandatoryCoup}
                  onClick={() => handleActionClick('exchange')}
                >
                  {mandatoryCoup && (
                    <img src={lockIcon} alt="" width={11} height={11} className="coup-action-btn__lock" aria-hidden="true" />
                  )}
                  <span className="coup-action-btn__title">السفير</span>
                  <span className="coup-action-btn__delta">تبادل</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="coup-status-card rim-subtle">
              <p className="coup-status-card__title">
                في انتظار قرار{' '}
                {state.public_players.find((p) => p.userId === activePlayerId)?.displayName ?? 'اللاعب'}...
              </p>
            </div>
          )}
        </footer>
      </div>
    </div>
  );
}

export default CoupTableScreen;
