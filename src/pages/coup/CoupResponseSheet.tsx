import { COUP_ROLE_LABELS, type CoupRole } from '../../lib/coupAssets';
import type {
  CoupPendingAction,
  CoupPendingBlock,
  CoupPublicPlayer,
  CoupRespondDecision,
} from '../../lib/coupGame';
import '../../styles/coup-v2.css';

export interface CoupResponseSheetProps {
  pendingAction: CoupPendingAction;
  pendingBlock: CoupPendingBlock | null;
  players: CoupPublicPlayer[];
  currentUserId: string;
  passedUserIds: string[];
  secondsLeft: number | null;
  totalSeconds: number | null;
  busy?: boolean;
  onRespond: (decision: CoupRespondDecision, blockRole?: CoupRole | null) => void;
}

function getPlayerName(players: CoupPublicPlayer[], id: string | null): string {
  if (!id) return 'لاعب';
  return players.find((p) => p.userId === id)?.displayName ?? 'لاعب';
}

export function CoupResponseSheet({
  pendingAction,
  pendingBlock,
  players,
  currentUserId,
  passedUserIds,
  secondsLeft,
  totalSeconds,
  busy = false,
  onRespond,
}: CoupResponseSheetProps) {
  const actorName = getPlayerName(players, pendingAction.actorId);
  const targetName = getPlayerName(players, pendingAction.targetId);
  const isTarget = pendingAction.targetId === currentUserId;
  const isActor = pendingAction.actorId === currentUserId;
  const isBlocker = pendingBlock?.blockerId === currentUserId;
  const hasPassed = passedUserIds.includes(currentUserId);
  const selfPlayer = players.find((p) => p.userId === currentUserId);
  const isEliminated = Boolean(selfPlayer?.isEliminated);

  const subjectId = pendingBlock ? pendingBlock.blockerId : pendingAction.actorId;
  const eligiblePlayers = players.filter(
    (p) => !p.isEliminated && p.userId !== subjectId,
  );
  const passedCount = eligiblePlayers.filter((p) =>
    passedUserIds.includes(p.userId),
  ).length;
  const totalEligible = Math.max(1, eligiblePlayers.length);

  const canChallengeAction = !pendingAction.challengeResolved && !pendingBlock;

  const canRespond =
    !isEliminated &&
    !hasPassed &&
    !busy &&
    (pendingBlock ? !isBlocker : !isActor);

  const pct =
    secondsLeft !== null && totalSeconds && totalSeconds > 0
      ? Math.max(0, Math.min(100, (secondsLeft / totalSeconds) * 100))
      : null;

  let title = '';
  let subtitle = '';
  let rimTone: 'amber' | 'emerald' = 'amber';
  let badgeText: string | null = null;

  if (pendingBlock) {
    const blockerName = getPlayerName(players, pendingBlock.blockerId);
    const roleLabel = COUP_ROLE_LABELS[pendingBlock.claimedRole];
    const actionLabel =
      pendingAction.type === 'assassinate'
        ? 'الاغتيال'
        : pendingAction.type === 'steal'
          ? 'السرقة'
          : 'المساعدة الخارجية';
    title = `${blockerName} يصد ${actionLabel} بـ ${roleLabel}`;
    subtitle = `هل تصدّق أن معه ${roleLabel}؟`;
    rimTone = 'amber';
  } else if (pendingAction.type === 'foreign_aid') {
    title = `${actorName} يطلب مساعدة خارجية (+2)`;
    subtitle = 'لا يمكن التحدي — يمكن لأي لاعب صدها بالدوق';
    rimTone = 'emerald';
  } else if (pendingAction.type === 'steal') {
    title = `${actorName} يدّعي كابتن`;
    subtitle = isTarget
      ? 'يحاول سرقة عملتين منك'
      : `يحاول سرقة عملتين من ${targetName}`;
    badgeText = isTarget ? 'أنت المستهدف' : null;
    rimTone = 'amber';
  } else if (pendingAction.type === 'assassinate') {
    title = `${actorName} يدّعي القاتل`;
    subtitle = isTarget
      ? 'يدفع 3 عملات لاغتيالك!'
      : `يدفع 3 عملات لاغتيال ${targetName}`;
    badgeText = isTarget ? 'أنت المستهدف' : null;
    rimTone = 'amber';
  } else if (pendingAction.type === 'tax') {
    title = `${actorName} يدّعي الدوق`;
    subtitle = 'يطلب +3 عملات من الخزينة';
    rimTone = 'amber';
  } else if (pendingAction.type === 'exchange') {
    title = `${actorName} يدّعي السفير`;
    subtitle = 'يريد تبديل أوراقه مع الكومة';
    rimTone = 'amber';
  }

  return (
    <div
      className={`coup-v2-resp-sheet coup-v2-rim ${
        rimTone === 'emerald' ? 'coup-v2-resp-sheet--emerald' : ''
      }`}
      dir="rtl"
    >
      <div className="coup-v2-sheet-handle" aria-hidden="true" />

      {badgeText && <span className="coup-v2-resp-badge coup-v2-rim">{badgeText}</span>}

      <div className="coup-v2-resp-copy">
        <h2 className="coup-v2-resp-title">{title}</h2>
        <p className="coup-v2-resp-subtitle">{subtitle}</p>
      </div>

      {/* Consensus Dots & Count */}
      <div className="coup-v2-resp-progress-row">
        <div className="coup-v2-resp-dots" aria-hidden="true">
          {eligiblePlayers.map((p) => (
            <span
              key={p.userId}
              className={`coup-v2-resp-dot ${
                passedUserIds.includes(p.userId) ? 'is-passed' : ''
              }`}
            />
          ))}
        </div>
        <span className="coup-v2-resp-count coup-v2-rim">
          مرّر <span dir="ltr">{`${passedCount}/${totalEligible}`}</span>
        </span>
      </div>

      {/* Countdown bar when timer is active */}
      {pct !== null && (
        <div
          className="coup-v2-resp-timer-track"
          aria-label={`الوقت المتبقي ${secondsLeft} ثانية`}
        >
          <div className="coup-v2-resp-timer-fill" style={{ width: `${pct}%` }} />
        </div>
      )}

      {/* Action Buttons */}
      {isEliminated ? (
        <p className="coup-v2-resp-waiting">تتابع الجولة بصفتك مشاهداً</p>
      ) : (pendingBlock ? isBlocker : isActor) ? (
        <p className="coup-v2-resp-waiting">في انتظار قرار بقية اللاعبين...</p>
      ) : hasPassed ? (
        <p className="coup-v2-resp-waiting">تم تسجيل موافقتك — في انتظار البقية...</p>
      ) : pendingBlock ? (
        /* Challenge a Block */
        <div className="coup-v2-resp-grid coup-v2-resp-grid--2">
          <button
            type="button"
            className="coup-v2-resp-btn coup-v2-resp-btn--amber coup-v2-rim"
            disabled={!canRespond}
            onClick={() => onRespond('challenge')}
          >
            <span className="coup-v2-resp-btn__title">تحدّى الصد!</span>
            <span className="coup-v2-resp-btn__sub">أشك أنه يكذب</span>
          </button>
          <button
            type="button"
            className="coup-v2-resp-btn coup-v2-resp-btn--muted coup-v2-rim"
            disabled={!canRespond}
            onClick={() => onRespond('pass')}
          >
            <span className="coup-v2-resp-btn__title">قبول الصد</span>
          </button>
        </div>
      ) : pendingAction.type === 'foreign_aid' ? (
        /* Foreign Aid Block-Only — NO Challenge button */
        <div className="coup-v2-resp-grid coup-v2-resp-grid--2">
          <button
            type="button"
            className="coup-v2-resp-btn coup-v2-resp-btn--emerald coup-v2-rim"
            disabled={!canRespond}
            onClick={() => onRespond('block', 'duke')}
          >
            <span className="coup-v2-resp-btn__title">صد (الدوق)</span>
            <span className="coup-v2-resp-btn__sub">أدّعي الدوق لمنعه</span>
          </button>
          <button
            type="button"
            className="coup-v2-resp-btn coup-v2-resp-btn--muted coup-v2-rim"
            disabled={!canRespond}
            onClick={() => onRespond('pass')}
          >
            <span className="coup-v2-resp-btn__title">تمرير (موافق)</span>
          </button>
        </div>
      ) : pendingAction.type === 'steal' && isTarget ? (
        /* Steal Target 2×2 4-Button Response */
        <div className="coup-v2-resp-grid coup-v2-resp-grid--2">
          <button
            type="button"
            className="coup-v2-resp-btn coup-v2-resp-btn--emerald coup-v2-rim"
            disabled={!canRespond}
            onClick={() => onRespond('block', 'captain')}
          >
            <span className="coup-v2-resp-btn__title">صد (كابتن)</span>
          </button>
          <button
            type="button"
            className="coup-v2-resp-btn coup-v2-resp-btn--emerald coup-v2-rim"
            disabled={!canRespond}
            onClick={() => onRespond('block', 'ambassador')}
          >
            <span className="coup-v2-resp-btn__title">صد (السفير)</span>
          </button>
          {canChallengeAction && (
            <button
              type="button"
              className="coup-v2-resp-btn coup-v2-resp-btn--amber coup-v2-rim"
              disabled={!canRespond}
              onClick={() => onRespond('challenge')}
            >
              <span className="coup-v2-resp-btn__title">تحدّى!</span>
              <span className="coup-v2-resp-btn__sub">أشك أنه يكذب</span>
            </button>
          )}
          <button
            type="button"
            className="coup-v2-resp-btn coup-v2-resp-btn--muted coup-v2-rim"
            disabled={!canRespond}
            onClick={() => onRespond('pass')}
          >
            <span className="coup-v2-resp-btn__title">تمرير (موافق)</span>
          </button>
        </div>
      ) : pendingAction.type === 'assassinate' && isTarget ? (
        /* Assassinate Target 3-Button (2-Button when action already challenged) */
        <div
          className={`coup-v2-resp-grid ${
            canChallengeAction ? 'coup-v2-resp-grid--3' : 'coup-v2-resp-grid--2'
          }`}
        >
          <button
            type="button"
            className="coup-v2-resp-btn coup-v2-resp-btn--emerald coup-v2-rim"
            disabled={!canRespond}
            onClick={() => onRespond('block', 'contessa')}
          >
            <span className="coup-v2-resp-btn__title">صد (الكونتيسة)</span>
          </button>
          {canChallengeAction && (
            <button
              type="button"
              className="coup-v2-resp-btn coup-v2-resp-btn--amber coup-v2-rim"
              disabled={!canRespond}
              onClick={() => onRespond('challenge')}
            >
              <span className="coup-v2-resp-btn__title">تحدّى!</span>
            </button>
          )}
          <button
            type="button"
            className="coup-v2-resp-btn coup-v2-resp-btn--muted coup-v2-rim"
            disabled={!canRespond}
            onClick={() => onRespond('pass')}
          >
            <span className="coup-v2-resp-btn__title">تمرير</span>
          </button>
        </div>
      ) : (
        /* Observer 2-Button (1-Button when action already challenged) */
        <div
          className={`coup-v2-resp-grid ${
            canChallengeAction ? 'coup-v2-resp-grid--2' : ''
          }`}
        >
          {canChallengeAction && (
            <button
              type="button"
              className="coup-v2-resp-btn coup-v2-resp-btn--amber coup-v2-rim"
              disabled={!canRespond}
              onClick={() => onRespond('challenge')}
            >
              <span className="coup-v2-resp-btn__title">تحدّى!</span>
              <span className="coup-v2-resp-btn__sub">أشك أنه يكذب</span>
            </button>
          )}
          <button
            type="button"
            className="coup-v2-resp-btn coup-v2-resp-btn--muted coup-v2-rim"
            disabled={!canRespond}
            onClick={() => onRespond('pass')}
          >
            <span className="coup-v2-resp-btn__title">تمرير (موافق)</span>
          </button>
        </div>
      )}
    </div>
  );
}

export default CoupResponseSheet;
