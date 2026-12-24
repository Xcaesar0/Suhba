import { COUP_ROLE_LABELS, type CoupRole } from '../../lib/coupAssets';
import type {
  CoupPendingAction,
  CoupPendingBlock,
  CoupPublicPlayer,
  CoupRespondDecision,
} from '../../lib/coupGame';
import '../../styles/coup.css';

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

  const canRespond =
    !isEliminated &&
    !hasPassed &&
    !busy &&
    (pendingBlock ? !isBlocker : !isActor);

  const pct =
    secondsLeft !== null && totalSeconds && totalSeconds > 0
      ? Math.max(0, Math.min(100, (secondsLeft / totalSeconds) * 100))
      : null;

  // Determine title, subtitle, rim color & buttons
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
      className={`coup-resp-card ${
        rimTone === 'emerald' ? 'rim-emerald' : 'coup-resp-card--amber'
      }`}
      dir="rtl"
    >
      {badgeText && <span className="coup-resp-badge">{badgeText}</span>}

      <div className="coup-resp-copy">
        <h2 className="coup-resp-title">{title}</h2>
        <p className="coup-resp-subtitle">{subtitle}</p>
      </div>

      {/* Consensus Dots & Count */}
      <div className="coup-resp-progress-head">
        <div className="coup-resp-dots" aria-hidden="true">
          {eligiblePlayers.map((p) => (
            <span
              key={p.userId}
              className={`coup-resp-dot ${
                passedUserIds.includes(p.userId) ? 'is-passed' : ''
              }`}
            />
          ))}
        </div>
        <span className="coup-resp-count rim-subtle">
          مرّر <span dir="ltr">{`${passedCount}/${totalEligible}`}</span>
        </span>
      </div>

      {/* Countdown bar when timer is active */}
      {pct !== null && (
        <div className="coup-resp-timer-track" aria-label={`الوقت المتبقي ${secondsLeft} ثانية`}>
          <div
            className="coup-resp-timer-fill"
            style={{ width: `${pct}%` }}
          />
        </div>
      )}

      {/* Action Buttons */}
      {isEliminated ? (
        <p className="coup-resp-waiting">تتابع الجولة بصفتك مشاهداً</p>
      ) : (pendingBlock ? isBlocker : isActor) ? (
        <p className="coup-resp-waiting">
          في انتظار قرار بقية اللاعبين...
        </p>
      ) : hasPassed ? (
        <p className="coup-resp-waiting">تم تسجيل موافقتك — في انتظار البقية...</p>
      ) : pendingBlock ? (
        /* Challenge a Block (169:1932) */
        <div className="coup-resp-grid coup-resp-grid--2">
          <button
            type="button"
            className="coup-resp-btn coup-resp-btn--amber"
            disabled={!canRespond}
            onClick={() => onRespond('challenge')}
          >
            <span className="coup-resp-btn__title">تحدّى الصد!</span>
            <span className="coup-resp-btn__sub">أشك أنه يكذب</span>
          </button>
          <button
            type="button"
            className="coup-resp-btn coup-resp-btn--muted rim-button"
            disabled={!canRespond}
            onClick={() => onRespond('pass')}
          >
            <span className="coup-resp-btn__title">قبول الصد</span>
          </button>
        </div>
      ) : pendingAction.type === 'foreign_aid' ? (
        /* Foreign Aid Block-Only (165:1648) — NO Challenge button */
        <div className="coup-resp-grid coup-resp-grid--2">
          <button
            type="button"
            className="coup-resp-btn coup-resp-btn--emerald rim-emerald"
            disabled={!canRespond}
            onClick={() => onRespond('block', 'duke')}
          >
            <span className="coup-resp-btn__title">صد (الدوق)</span>
            <span className="coup-resp-btn__sub">أدّعي الدوق لمنعه</span>
          </button>
          <button
            type="button"
            className="coup-resp-btn coup-resp-btn--muted rim-button"
            disabled={!canRespond}
            onClick={() => onRespond('pass')}
          >
            <span className="coup-resp-btn__title">تمرير (موافق)</span>
          </button>
        </div>
      ) : pendingAction.type === 'steal' && isTarget ? (
        /* Steal Target 4-Button Response (167:1790) */
        <div className="coup-resp-grid coup-resp-grid--2">
          <button
            type="button"
            className="coup-resp-btn coup-resp-btn--emerald rim-emerald"
            disabled={!canRespond}
            onClick={() => onRespond('block', 'captain')}
          >
            <span className="coup-resp-btn__title">صد (كابتن)</span>
          </button>
          <button
            type="button"
            className="coup-resp-btn coup-resp-btn--emerald rim-emerald"
            disabled={!canRespond}
            onClick={() => onRespond('block', 'ambassador')}
          >
            <span className="coup-resp-btn__title">صد (السفير)</span>
          </button>
          <button
            type="button"
            className="coup-resp-btn coup-resp-btn--amber"
            disabled={!canRespond}
            onClick={() => onRespond('challenge')}
          >
            <span className="coup-resp-btn__title">تحدّى!</span>
            <span className="coup-resp-btn__sub">أشك أنه يكذب</span>
          </button>
          <button
            type="button"
            className="coup-resp-btn coup-resp-btn--muted rim-button"
            disabled={!canRespond}
            onClick={() => onRespond('pass')}
          >
            <span className="coup-resp-btn__title">تمرير (موافق)</span>
          </button>
        </div>
      ) : pendingAction.type === 'assassinate' && isTarget ? (
        /* Assassinate Target (152:574) */
        <div className="coup-resp-grid coup-resp-grid--3">
          <button
            type="button"
            className="coup-resp-btn coup-resp-btn--emerald rim-emerald"
            disabled={!canRespond}
            onClick={() => onRespond('block', 'contessa')}
          >
            <span className="coup-resp-btn__title">صد (الكونتيسة)</span>
          </button>
          <button
            type="button"
            className="coup-resp-btn coup-resp-btn--amber"
            disabled={!canRespond}
            onClick={() => onRespond('challenge')}
          >
            <span className="coup-resp-btn__title">تحدّى!</span>
          </button>
          <button
            type="button"
            className="coup-resp-btn coup-resp-btn--muted rim-button"
            disabled={!canRespond}
            onClick={() => onRespond('pass')}
          >
            <span className="coup-resp-btn__title">تمرير</span>
          </button>
        </div>
      ) : (
        /* Observer (155:752) */
        <div className="coup-resp-grid coup-resp-grid--2">
          <button
            type="button"
            className="coup-resp-btn coup-resp-btn--amber"
            disabled={!canRespond}
            onClick={() => onRespond('challenge')}
          >
            <span className="coup-resp-btn__title">تحدّى!</span>
            <span className="coup-resp-btn__sub">أشك أنه يكذب</span>
          </button>
          <button
            type="button"
            className="coup-resp-btn coup-resp-btn--muted rim-button"
            disabled={!canRespond}
            onClick={() => onRespond('pass')}
          >
            <span className="coup-resp-btn__title">تمرير (موافق)</span>
          </button>
        </div>
      )}
    </div>
  );
}

export default CoupResponseSheet;
