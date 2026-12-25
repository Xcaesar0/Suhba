import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  SecretHitlerBallotModal,
  SecretHitlerPolicyBoards,
  SecretHitlerTable,
  SecretHitlerTopBar,
  type BallotVoterRow,
  type SecretHitlerSeatPlayer,
  type SecretHitlerSeatState,
} from '../../components/secret-hitler';
import { SH_BG_IMAGES, SH_ICONS } from '../../lib/secretHitlerAssets';
import type {
  ShPrivateState,
  ShPublicState,
} from '../../lib/secretHitlerGame';
import { SecretHitlerEnactmentOverlay } from './SecretHitlerEnactmentOverlay';
import { SecretHitlerInvestigateOverlay } from './SecretHitlerPowerOverlays';
import {
  getShPowerMeta,
  isShExecutivePowerPhase,
} from './SecretHitlerPowerGuard';

export interface SecretHitlerTableScreenProps {
  state: ShPublicState;
  privateState: ShPrivateState | null;
  currentUserId: string;
  onlineUserIds: Set<string>;
  presenceSynced?: boolean;
  secondsLeft: number | null;
  isHost: boolean;
  busy?: boolean;
  soundEnabled: boolean;
  newlyFilled?: { track: 'liberal' | 'fascist'; index: number } | null;
  disconnectedTarget?: { id: string; name: string } | null;
  isPowerGuardObserver?: boolean;
  previewNomineeId?: string | null;
  onPreviewNominee?: (targetId: string | null) => void;
  onToggleSound: () => void;
  onOpenMenu: () => void;
  onNominate: (nomineeId: string) => void;
  onVote: (approve: boolean) => void;
  onContinuePhase: () => void;
  onRespondVeto: (approve: boolean) => void;
  onExecutiveAction: (targetId: string) => void;
  onForceSkipDisconnected?: (targetId: string) => void;
}

function getPhaseLabel(phase: ShPublicState['phase']): string {
  switch (phase) {
    case 'nomination':
      return 'اختيار المستشار';
    case 'voting':
    case 'vote_result':
      return 'انتخاب الحكومة';
    case 'legislative_president':
    case 'legislative_chancellor':
    case 'veto_pending':
      return 'الجلسة التشريعية';
    case 'policy_enacted':
    case 'chaos':
      return 'قرار المجلس';
    case 'power_investigate':
    case 'power_investigate_result':
      return 'التحقيق في الولاء';
    case 'power_peek':
      return 'كشف 3 أوراق';
    case 'power_special_election':
      return 'انتخاب استثنائي';
    case 'power_execution':
      return 'صلاحية الرئيس • الإعدام';
    default:
      return 'هتلر السري';
  }
}

export function SecretHitlerTableScreen({
  state,
  privateState,
  currentUserId,
  onlineUserIds,
  presenceSynced = false,
  secondsLeft,
  isHost,
  busy = false,
  soundEnabled,
  newlyFilled = null,
  disconnectedTarget = null,
  isPowerGuardObserver = false,
  previewNomineeId = null,
  onPreviewNominee,
  onToggleSound,
  onOpenMenu,
  onNominate,
  onVote,
  onContinuePhase,
  onRespondVeto,
  onExecutiveAction,
  onForceSkipDisconnected,
}: SecretHitlerTableScreenProps) {
  const [selectedTargetId, setSelectedTargetId] = useState<string | null>(null);
  const [confirmExecOpen, setConfirmExecOpen] = useState(false);
  const [peekHolding, setPeekHolding] = useState(false);

  useEffect(() => {
    setSelectedTargetId(null);
    setConfirmExecOpen(false);
  }, [state.state_version, state.phase]);

  const stopPeek = useCallback(() => setPeekHolding(false), []);
  const startPeek = useCallback(() => setPeekHolding(true), []);

  useEffect(() => {
    const onBlur = () => setPeekHolding(false);
    window.addEventListener('blur', onBlur);
    document.addEventListener('visibilitychange', onBlur);
    return () => {
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('visibilitychange', onBlur);
    };
  }, []);

  const playersById = useMemo(
    () => new Map(state.public_players.map((p) => [p.userId, p])),
    [state.public_players],
  );
  const aliveSet = useMemo(
    () => new Set(state.alive_player_ids),
    [state.alive_player_ids],
  );

  const isPresident = state.president_id === currentUserId;
  const isAlive = aliveSet.has(currentUserId);
  const observerPowerMeta =
    isPowerGuardObserver && isShExecutivePowerPhase(state.phase)
      ? getShPowerMeta(state.phase)
      : null;
  const presidentName = playersById.get(state.president_id)?.displayName ?? 'الرئيس';
  const chancellorName =
    (state.chancellor_id && playersById.get(state.chancellor_id)?.displayName) ||
    (state.nominee_id && playersById.get(state.nominee_id)?.displayName) ||
    'المستشار';

  const isTargetingPhase =
    isPresident &&
    (state.phase === 'nomination' ||
      state.phase === 'power_investigate' ||
      state.phase === 'power_special_election' ||
      state.phase === 'power_execution');

  const isIneligibleForNomination = useCallback(
    (playerId: string): boolean => {
      if (state.phase !== 'nomination') return false;
      if (playerId === state.president_id) return true;
      if (playerId === state.prev_chancellor_id) return true;
      if (state.alive_player_ids.length > 5 && playerId === state.prev_president_id) {
        return true;
      }
      return false;
    },
    [
      state.phase,
      state.president_id,
      state.prev_chancellor_id,
      state.prev_president_id,
      state.alive_player_ids.length,
    ],
  );

  const { opponents, selfPlayer } = useMemo(() => {
    const order =
      state.player_order.length > 0
        ? state.player_order
        : state.public_players.map((p) => p.userId);
    const selfIdx = order.indexOf(currentUserId);
    const rotated =
      selfIdx >= 0
        ? [...order.slice(selfIdx + 1), ...order.slice(0, selfIdx)]
        : order.filter((id) => id !== currentUserId);

    const buildSeat = (uid: string, isSelf: boolean): SecretHitlerSeatPlayer => {
      const p = playersById.get(uid);
      const isElim = !aliveSet.has(uid);
      const isOffline =
        presenceSynced && !isSelf && !onlineUserIds.has(uid);
      const ineligible =
        !isSelf && !isElim && state.phase === 'nomination' && isIneligibleForNomination(uid);

      let seatState: SecretHitlerSeatState = isSelf ? 'you' : 'default';
      let roleLabel: string | undefined;
      let selectable = false;

      if (isElim) {
        roleLabel = 'مُعدم';
      } else if (uid === state.president_id) {
        seatState = 'president';
        roleLabel = 'الرئيس';
      } else if (uid === state.chancellor_id) {
        seatState = 'chancellor';
        roleLabel = 'المستشار';
      } else if (uid === state.nominee_id && (state.phase === 'voting' || state.phase === 'vote_result')) {
        seatState = 'nominee';
        roleLabel = 'مستشار؟';
      } else if (
        !isPresident &&
        state.phase === 'nomination' &&
        !state.nominee_id &&
        previewNomineeId === uid
      ) {
        seatState = 'nominee';
        roleLabel = 'مستشار؟';
      } else if (ineligible) {
        roleLabel = 'غير مؤهل';
      }

      if (isTargetingPhase && !isSelf && !isElim && !ineligible) {
        selectable = true;
        const isSelected = selectedTargetId === uid;
        if (state.phase === 'nomination') {
          seatState = isSelected ? 'selected' : 'eligible';
          roleLabel = isSelected ? 'مستشار؟' : roleLabel;
        } else if (state.phase === 'power_investigate') {
          seatState = isSelected ? 'selected' : 'eligible';
          roleLabel = isSelected ? 'فحص' : roleLabel;
        } else if (state.phase === 'power_special_election') {
          seatState = isSelected ? 'selected-brass' : 'eligible';
          roleLabel = isSelected ? 'الرئيس التالي' : roleLabel;
        } else if (state.phase === 'power_execution') {
          seatState = isSelected ? 'target' : 'eligible-target';
          roleLabel = isSelected ? 'الهدف' : roleLabel;
        }
      }

      return {
        id: uid,
        name: isSelf ? 'أنت' : p?.displayName ?? 'لاعب',
        avatarUrl: p?.avatarUrl ?? null,
        state: seatState,
        roleLabel,
        isEliminated: isElim,
        isDisconnected: isOffline,
        isIneligible: ineligible,
        selectable,
      };
    };

    return {
      opponents: rotated.map((id) => buildSeat(id, false)),
      selfPlayer: buildSeat(currentUserId, true),
    };
  }, [
    state,
    playersById,
    aliveSet,
    currentUserId,
    presenceSynced,
    onlineUserIds,
    isTargetingPhase,
    selectedTargetId,
    previewNomineeId,
    isPresident,
    isIneligibleForNomination,
  ]);

  const selectedName = selectedTargetId
    ? playersById.get(selectedTargetId)?.displayName ?? 'اللاعب'
    : null;

  const voters: BallotVoterRow[] = useMemo(() => {
    if (!state.last_votes) return [];
    return state.last_votes.map((v) => ({
      id: v.userId,
      name:
        v.userId === currentUserId
          ? 'أنت'
          : playersById.get(v.userId)?.displayName ?? 'لاعب',
      vote: v.approve ? 'yes' : 'no',
    }));
  }, [state.last_votes, currentUserId, playersById]);

  const yesCount = useMemo(
    () => state.last_votes?.filter((v) => v.approve).length ?? 0,
    [state.last_votes],
  );
  const noCount = useMemo(
    () => state.last_votes?.filter((v) => !v.approve).length ?? 0,
    [state.last_votes],
  );
  const votePassed = yesCount > noCount;

  const observerText = (() => {
    if (state.phase === 'nomination' && !isPresident) {
      return `الرئيس ${presidentName} يختار المستشار...`;
    }
    if (state.phase === 'legislative_president') {
      return `الرئيس ${presidentName} يختار بطاقة للاستبعاد سراً...`;
    }
    if (state.phase === 'legislative_chancellor') {
      return `الرئيس ${presidentName} والمستشار ${chancellorName} يناقشان السياسات سراً...`;
    }
    if (state.phase === 'veto_pending' && !isPresident) {
      return `اقترح المستشار ${chancellorName} النقض — بانتظار قرار الرئيس ${presidentName}...`;
    }
    if (state.phase === 'power_investigate' && !isPresident) {
      return `الرئيس ${presidentName} يختار لاعباً للتحقيق في ولائه...`;
    }
    if (state.phase === 'power_investigate_result' && !isPresident) {
      return `الرئيس ${presidentName} يطّلع على ملف التحقيق السري...`;
    }
    if (state.phase === 'power_peek' && !isPresident) {
      return `الرئيس ${presidentName} يفحص الأوراق الثلاث القادمة...`;
    }
    if (state.phase === 'power_special_election' && !isPresident) {
      return `الرئيس ${presidentName} يختار رئيساً استثنائياً...`;
    }
    if (state.phase === 'power_execution' && !isPresident) {
      return `الرئيس ${presidentName} يتخذ قرار الإعدام...`;
    }
    return null;
  })();

  const targetHint =
    state.phase === 'nomination'
      ? 'اختر لاعباً مؤهلاً لمنصب المستشار'
      : state.phase === 'power_investigate'
        ? 'ستظهر لك انتماءاته الحزبية فقط سراً (دون كشف إن كان الزعيم السري)'
        : state.phase === 'power_special_election'
          ? 'اختر لاعباً لتولي الرئاسة في الجولة القادمة، ثم يعود الدور لترتيبه الطبيعي'
          : state.phase === 'power_execution'
            ? 'إعدام الزعيم السري ينهي اللعبة فوراً بفوز الليبراليين'
            : null;

  const targetCtaLabel = (() => {
    if (!selectedName) {
      if (state.phase === 'nomination') return 'اختر مستشاراً من الطاولة';
      if (state.phase === 'power_investigate') return 'اختر لاعباً للفحص';
      if (state.phase === 'power_special_election') return 'اختر رئيساً تالياً';
      return 'اختر هدفاً للإعدام';
    }
    if (state.phase === 'nomination') return `تأكيد ترشيح ${selectedName}`;
    if (state.phase === 'power_investigate') return `فحص ولاء ${selectedName}`;
    if (state.phase === 'power_special_election') {
      return `تعيين ${selectedName} رئيساً تالياً`;
    }
    return `تأكيد إعدام ${selectedName}`;
  })();

  const handlePrimaryTargetAction = () => {
    if (!selectedTargetId || busy) return;
    if (state.phase === 'nomination') {
      onNominate(selectedTargetId);
      return;
    }
    if (state.phase === 'power_execution') {
      setConfirmExecOpen(true);
      return;
    }
    onExecutiveAction(selectedTargetId);
  };

  const myRole = privateState?.role ?? null;
  const myRoleTitle =
    myRole === 'liberal'
      ? 'ليبرالي'
      : myRole === 'fascist'
        ? 'فاشي'
        : myRole === 'leader'
          ? 'الزعيم السري'
          : '—';

  const alliesText = useMemo(() => {
    if (!privateState || privateState.knownAllies.length === 0) return null;
    return privateState.knownAllies
      .map((a) => {
        const name = playersById.get(a.userId)?.displayName ?? 'لاعب';
        return a.role === 'leader' ? `${name} (الزعيم السري)` : name;
      })
      .join('، ');
  }, [privateState, playersById]);

  const activeChancellorId =
    state.phase === 'nomination'
      ? isPresident
        ? selectedTargetId
        : state.nominee_id ?? previewNomineeId ?? null
      : state.chancellor_id ?? state.nominee_id;

  const canContinueTimed = isPresident || isHost || secondsLeft === 0;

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

      <div className="sh-screen">
        <SecretHitlerTopBar
          phaseLabel={observerPowerMeta ? 'صلاحية رئاسية' : getPhaseLabel(state.phase)}
          soundEnabled={soundEnabled}
          onToggleSound={onToggleSound}
          onOpenMenu={onOpenMenu}
        />

        <SecretHitlerTable
          opponents={opponents}
          selfPlayer={selfPlayer}
          presidentId={state.president_id}
          chancellorId={activeChancellorId}
          onSelectSeat={
            isTargetingPhase
              ? (id) => {
                  const next = selectedTargetId === id ? null : id;
                  setSelectedTargetId(next);
                  if (state.phase === 'nomination') {
                    onPreviewNominee?.(next);
                  }
                }
              : undefined
          }
          centerContent={
            <SecretHitlerPolicyBoards
              liberalCount={state.liberal_policies}
              fascistCount={state.fascist_policies}
              playerCount={state.player_order.length || state.public_players.length}
              electionTracker={state.election_tracker}
              drawCount={state.draw_count}
              discardCount={state.discard_count}
              newlyFilled={newlyFilled}
            />
          }
        />

        <div className="sh-table-bottom">
          {observerPowerMeta ? (
            <div className="sh-observer-dock sh-rim" role="status" aria-live="polite">
              <div className="sh-observer-dock__main">
                {`الرئيس ${presidentName} يستعد لاستخدام صلاحية ${observerPowerMeta.title}...`}
              </div>
              <div className="sh-observer-dock__sub">
                بانتظار الرئيس لتنفيذ الصلاحية
              </div>
            </div>
          ) : (
            <>
              <div className="sh-peek-row">
                {myRole && (
                  <>
                    <button
                      type="button"
                      className={`sh-peek-pill sh-rim ${peekHolding ? 'sh-peek-pill--active' : ''}`.trim()}
                      onPointerDown={startPeek}
                      onPointerUp={stopPeek}
                      onPointerCancel={stopPeek}
                      onPointerLeave={stopPeek}
                      onContextMenu={(e) => e.preventDefault()}
                      aria-pressed={peekHolding}
                    >
                      <img
                        src={peekHolding ? SH_ICONS.eyeOff : SH_ICONS.eye}
                        alt=""
                        aria-hidden="true"
                        width={15}
                        height={15}
                        draggable={false}
                      />
                      <span>{peekHolding ? 'أفلت للإخفاء' : 'اضغط مطولاً لرؤية دورك'}</span>
                    </button>
                    {peekHolding && (
                      <div className="sh-peek-popover sh-rim" role="status">
                        <div
                          className={`sh-peek-popover__role sh-peek-popover__role--${myRole}`}
                        >
                          {myRoleTitle}
                        </div>
                        {alliesText && (
                          <div className="sh-peek-popover__note">
                            {myRole === 'leader' ? `حليفك: ${alliesText}` : `الحلفاء: ${alliesText}`}
                          </div>
                        )}
                        {myRole === 'leader' && !alliesText && (
                          <div className="sh-peek-popover__note">
                            أنت لا تعرف هوية الفاشيين، لكنهم يعرفونك
                          </div>
                        )}
                      </div>
                    )}
                  </>
                )}
              </div>

              {isTargetingPhase && (
                <>
                  {targetHint && <p className="sh-action-hint">{targetHint}</p>}
                  <button
                    type="button"
                    className={`${state.phase === 'power_execution' ? 'sh-btn-danger' : 'sh-btn-primary'} sh-rim`}
                    disabled={!selectedTargetId || busy}
                    onClick={handlePrimaryTargetAction}
                  >
                    {busy ? 'جارٍ التنفيذ...' : targetCtaLabel}
                  </button>
                </>
              )}

              {!isTargetingPhase && observerText && (
                <div className="sh-observer-pill sh-rim" role="status">
                  {observerText}
                </div>
              )}
            </>
          )}

          {disconnectedTarget && onForceSkipDisconnected && (
            <button
              type="button"
              className="sh-skip-btn sh-rim"
              disabled={busy}
              onClick={() => onForceSkipDisconnected(disconnectedTarget.id)}
            >
              {`تخطي ${disconnectedTarget.name} (منقطع)`}
            </button>
          )}
        </div>
      </div>

      {/* Voting Ballot Modal */}
      {state.phase === 'voting' && (
        <SecretHitlerBallotModal
          mode="voting"
          presidentName={presidentName}
          chancellorName={chancellorName}
          votedCount={state.voted_player_ids.length}
          totalPlayers={state.alive_player_ids.length}
          myVote={
            privateState?.myVote === true
              ? 'yes'
              : privateState?.myVote === false
                ? 'no'
                : null
          }
          canVote={isAlive}
          busy={busy}
          onVote={(choice) => onVote(choice === 'yes')}
        />
      )}

      {/* Vote Result Modal */}
      {state.phase === 'vote_result' && (
        <SecretHitlerBallotModal
          mode={votePassed ? 'passed' : 'rejected'}
          presidentName={presidentName}
          chancellorName={chancellorName}
          voters={voters}
          yesCount={yesCount}
          noCount={noCount}
          failureTracker={state.election_tracker}
          countdownMs={3000}
          animationKey={state.state_version}
          busy={busy}
          canContinue={canContinueTimed}
          onContinue={onContinuePhase}
          countdownLabelOverride={
            secondsLeft !== null
              ? votePassed
                ? `تبدأ الجلسة التشريعية بعد ${secondsLeft} ث`
                : `انتقال الرئاسة للاعب التالي بعد ${secondsLeft} ث`
              : undefined
          }
        />
      )}

      {/* Veto Approval Dossier Modal (President only — Figma 243:1165) */}
      {state.phase === 'veto_pending' && isPresident && (
        <div
          className="sh-scrim"
          role="dialog"
          aria-modal="true"
          aria-label="طلب نقض تشريعي"
        >
          <div className="sh-ballot sh-rim">
            <div className="sh-ballot__inner-frame sh-rim">
              <span className="sh-ballot__kicker">طلب نقض تشريعي</span>
              <h2 className="sh-ballot__title">هل توافق على نقض السياسات؟</h2>
              <p className="sh-ballot__subtitle">
                {`المستشار ${chancellorName} يقترح استبعاد الورقتين معاً دون إقرار أي سياسة`}
              </p>

              <div className="sh-ballot__failure-pill">
                {`مؤشر الفشل سيرتفع +1 عند الموافقة (${Math.min(3, state.election_tracker + 1)}/3)`}
              </div>

              <div className="sh-veto-actions">
                <button
                  type="button"
                  disabled={busy}
                  className="sh-vote-btn sh-vote-btn--yes sh-rim"
                  onClick={() => onRespondVeto(true)}
                >
                  موافقة على النقض
                </button>
                <button
                  type="button"
                  disabled={busy}
                  className="sh-vote-btn sh-vote-btn--no sh-rim"
                  onClick={() => onRespondVeto(false)}
                >
                  رفض النقض
                </button>
              </div>

              <p className="sh-ballot__footnote">
                إذا وصل مؤشر الفشل إلى 3/3 يُقرّ قانون عشوائي تلقائياً
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Policy Enacted / Chaos Overlay */}
      {(state.phase === 'policy_enacted' || state.phase === 'chaos') &&
        state.last_policy && (
          <SecretHitlerEnactmentOverlay
            mode={state.phase === 'chaos' ? 'chaos' : state.last_policy}
            enactedPolicy={state.last_policy}
            presidentName={presidentName}
            chancellorName={chancellorName}
            liberalCount={state.liberal_policies}
            fascistCount={state.fascist_policies}
            playerCount={state.player_order.length || state.public_players.length}
            secondsLeft={secondsLeft}
            canContinue={canContinueTimed}
            busy={busy}
            animationKey={state.state_version}
            onContinue={onContinuePhase}
          />
        )}

      {/* Private Investigation Result Overlay (President only) */}
      {state.phase === 'power_investigate_result' &&
        isPresident &&
        privateState?.investigationResult && (
          <SecretHitlerInvestigateOverlay
            targetName={
              playersById.get(privateState.investigationResult.targetId)
                ?.displayName ?? 'اللاعب'
            }
            party={privateState.investigationResult.party}
            busy={busy}
            animationKey={state.state_version}
            onContinue={onContinuePhase}
          />
        )}

      {/* Two-step Execution Confirmation Modal */}
      {confirmExecOpen && selectedTargetId && selectedName && (
        <div
          className="sh-scrim"
          role="dialog"
          aria-modal="true"
          aria-label="تأكيد الإعدام"
          onClick={() => {
            if (!busy) setConfirmExecOpen(false);
          }}
        >
          <div
            className="sh-ballot sh-rim"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sh-ballot__inner-frame sh-rim">
              <span className="sh-ballot__kicker">قرار لا يمكن التراجع عنه</span>
              <h2 className="sh-ballot__title">
                {`هل أنت متأكد من إعدام ${selectedName}؟`}
              </h2>
              <p className="sh-ballot__subtitle">
                هذا القرار نهائي ولا يمكن التراجع عنه. إعدام الزعيم السري ينهي اللعبة فوراً بفوز الليبراليين.
              </p>
              <div className="sh-veto-actions">
                <button
                  type="button"
                  disabled={busy}
                  className="sh-btn-paper-secondary sh-rim"
                  style={{ minHeight: 50 }}
                  onClick={() => setConfirmExecOpen(false)}
                >
                  إلغاء
                </button>
                <button
                  type="button"
                  disabled={busy}
                  className="sh-vote-btn sh-vote-btn--no sh-rim"
                  style={{ minHeight: 50 }}
                  onClick={() => {
                    setConfirmExecOpen(false);
                    onExecutiveAction(selectedTargetId);
                  }}
                >
                  {busy ? 'جارٍ التنفيذ...' : 'إعدام نهائي'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
