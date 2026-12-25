import { useEffect, useState, type CSSProperties } from 'react';
import { SH_MEDALLIONS } from '../../lib/secretHitlerAssets';
import { SecretHitlerStamp } from './SecretHitlerStamp';

export type BallotModalMode = 'voting' | 'passed' | 'rejected';

export interface BallotVoterRow {
  id: string;
  name: string;
  vote: 'yes' | 'no';
}

export interface SecretHitlerBallotModalProps {
  mode: BallotModalMode;
  presidentName: string;
  chancellorName: string;
  /** Used in `voting` mode (Western digits 0-9). */
  votedCount?: number;
  totalPlayers?: number;
  /** Highlights current user's submitted ballot choice. */
  myVote?: 'yes' | 'no' | null;
  onVote?: (choice: 'yes' | 'no') => void;
  /** Used in `passed` / `rejected` result modes. */
  voters?: BallotVoterRow[];
  yesCount?: number;
  noCount?: number;
  /** Shown on rejected result mode (0-3). */
  failureTracker?: number;
  /** Duration of the right-draining countdown bar (ms). Defaults to 3000ms. */
  countdownMs?: number;
  /** Forces re-triggering stamp slam animation when incremented. */
  animationKey?: number;
  /** Renders inline (non-fixed) inside DEV preview frames. */
  inline?: boolean;
  /** False for eliminated spectators who cannot cast a ballot. */
  canVote?: boolean;
  /** Disables action buttons during an in-flight RPC. */
  busy?: boolean;
  /** Shows a manual continue button on result modals (President/Host or after timer). */
  canContinue?: boolean;
  onContinue?: () => void;
  /** Optional custom countdown label below the progress bar. */
  countdownLabelOverride?: string;
  className?: string;
}

function getInitial(name: string): string {
  const trimmed = name.trim();
  return trimmed ? trimmed.charAt(0) : '؟';
}

export function SecretHitlerBallotModal({
  mode,
  presidentName,
  chancellorName,
  votedCount = 0,
  totalPlayers = 8,
  myVote = null,
  onVote,
  voters = [],
  yesCount,
  noCount,
  failureTracker = 2,
  countdownMs = 3000,
  animationKey = 0,
  inline = false,
  canVote = true,
  busy = false,
  canContinue = false,
  onContinue,
  countdownLabelOverride,
  className = '',
}: SecretHitlerBallotModalProps) {
  const [localVote, setLocalVote] = useState<'yes' | 'no' | null>(null);

  useEffect(() => {
    setLocalVote(null);
  }, [mode, presidentName, chancellorName]);

  const activeVote = myVote ?? localVote;
  const resolvedYes = yesCount ?? voters.filter((v) => v.vote === 'yes').length;
  const resolvedNo = noCount ?? voters.filter((v) => v.vote === 'no').length;
  const countdownSec = Math.max(1, Math.round(countdownMs / 1000));

  const handleVoteClick = (choice: 'yes' | 'no') => {
    if (busy || activeVote !== null) return;
    setLocalVote(choice);
    onVote?.(choice);
  };

  return (
    <div
      className={`sh-scrim ${inline ? 'sh-scrim--inline' : ''} ${className}`.trim()}
      role="dialog"
      aria-modal={!inline}
      aria-label={
        mode === 'voting'
          ? 'التصويت على الحكومة'
          : mode === 'passed'
            ? 'تم اعتماد الحكومة'
            : 'رُفضت الحكومة'
      }
    >
      <div className="sh-ballot sh-rim">
        <div className="sh-ballot__inner-frame sh-rim">
          {mode === 'voting' && (
            <>
              <SecretHitlerStamp
                stamp="secretBallot"
                className="sh-ballot__top-stamp"
              />
              <span className="sh-ballot__kicker">التصويت على الحكومة</span>
              <h2 className="sh-ballot__title">هل تمنح الثقة لهذه الحكومة؟</h2>

              <div className="sh-ballot__pair">
                <div className="sh-ballot__person">
                  <div className="sh-ballot__avatar sh-rim">{getInitial(presidentName)}</div>
                  <span className="sh-ballot__person-name">{presidentName}</span>
                  <span className="sh-ballot__person-role">الرئيس</span>
                </div>
                <div className="sh-ballot__person">
                  <div className="sh-ballot__avatar sh-ballot__avatar--chancellor sh-rim">
                    {getInitial(chancellorName)}
                  </div>
                  <span className="sh-ballot__person-name">{chancellorName}</span>
                  <span className="sh-ballot__person-role">مستشار؟</span>
                </div>
              </div>

              <p className="sh-ballot__subtitle">
                {`${presidentName} يرشّح ${chancellorName} لمنصب المستشار`}
              </p>

              <div className="sh-ballot__progress">
                {`حالة تصويت الأعضاء (${votedCount}/${totalPlayers})`}
              </div>

              {canVote ? (
                <>
                  <div className="sh-ballot__actions">
                    <button
                      type="button"
                      disabled={busy || activeVote !== null}
                      className={[
                        'sh-vote-btn',
                        'sh-vote-btn--yes',
                        'sh-rim',
                        activeVote === 'yes' ? 'sh-vote-btn--chosen' : '',
                        activeVote === 'no' ? 'sh-vote-btn--unchosen' : '',
                      ]
                        .filter(Boolean)
                        .join(' ')}
                      onClick={() => handleVoteClick('yes')}
                      aria-pressed={activeVote === 'yes'}
                    >
                      {activeVote === 'yes' ? '✓ تم تسجيل: موافق' : 'نعم، موافق'}
                    </button>
                    <button
                      type="button"
                      disabled={busy || activeVote !== null}
                      className={[
                        'sh-vote-btn',
                        'sh-vote-btn--no',
                        'sh-rim',
                        activeVote === 'no' ? 'sh-vote-btn--chosen' : '',
                        activeVote === 'yes' ? 'sh-vote-btn--unchosen' : '',
                      ]
                        .filter(Boolean)
                        .join(' ')}
                      onClick={() => handleVoteClick('no')}
                      aria-pressed={activeVote === 'no'}
                    >
                      {activeVote === 'no' ? '✓ تم تسجيل: رفض' : 'لا، أرفض'}
                    </button>
                  </div>
                  {activeVote !== null && (
                    <div className="sh-ballot__voted-pill" role="status">
                      تم تسجيل صوتك سراً — بانتظار باقي الأعضاء
                    </div>
                  )}
                </>
              ) : (
                <div className="sh-ballot__failure-pill">
                  تم إقصاؤك — تتابع التصويت كمشاهد
                </div>
              )}

              <p className="sh-ballot__footnote">
                صوتك سرّي ولن يُكشف إلا بعد انتهاء جميع الأعضاء من التصويت
              </p>
            </>
          )}

          {(mode === 'passed' || mode === 'rejected') && (
            <>
              <SecretHitlerStamp
                key={`${mode}-${animationKey}`}
                stamp={mode === 'passed' ? 'govApproved' : 'govRejected'}
                angle={-4}
                startAngle={-8}
                opacity={0.88}
                slam
                width={mode === 'passed' ? 207 : 181}
              />

              <h2 className="sh-ballot__title">نتائج التصويت</h2>
              <p className="sh-ballot__subtitle">
                {`${presidentName} (الرئيس) و${chancellorName} (المستشار)`}
              </p>

              <div className="sh-ballot__tally">
                <div
                  className="sh-ballot__tally-box sh-ballot__tally-box--yes"
                  style={{ flex: Math.max(1, resolvedYes) }}
                >
                  {`موافق: ${resolvedYes}`}
                </div>
                <div
                  className="sh-ballot__tally-box sh-ballot__tally-box--no"
                  style={{ flex: Math.max(1, resolvedNo) }}
                >
                  {`رفض: ${resolvedNo}`}
                </div>
              </div>

              {voters.length > 0 && (
                <div className="sh-ballot__voters">
                  {voters.map((voter) => (
                    <div key={voter.id} className="sh-ballot__voter-row">
                      <span className="sh-ballot__voter-id">
                        <span className="sh-ballot__voter-mini" aria-hidden="true">
                          {getInitial(voter.name)}
                        </span>
                        <span className="sh-ballot__voter-name">{voter.name}</span>
                      </span>
                      <span
                        className={`sh-ballot__voter-badge sh-ballot__voter-badge--${voter.vote}`}
                      >
                        {voter.vote === 'yes' ? '✓ موافق' : '✕ رفض'}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {mode === 'rejected' && (
                <>
                  <div className="sh-ballot__failure-pill">
                    {`مؤشر الفشل ارتفع إلى ${Math.max(0, Math.min(3, failureTracker))}/3`}
                  </div>
                  <p className="sh-ballot__footnote">
                    عند الوصول إلى 3/3 يُقرّ قانون عشوائي تلقائياً
                  </p>
                </>
              )}

              <div className="sh-ballot__footer">
                <div className="sh-ballot__seal-divider" aria-hidden="true">
                  <span className="sh-ballot__seal-line" />
                  <img
                    src={SH_MEDALLIONS.sealCouncil}
                    alt=""
                    className="sh-ballot__seal"
                    draggable={false}
                  />
                  <span className="sh-ballot__seal-line" />
                </div>
                <div className="sh-countdown" aria-hidden="true">
                  <div
                    key={`cd-${mode}-${animationKey}`}
                    className="sh-countdown__fill"
                    style={{ '--sh-countdown-ms': `${countdownMs}ms` } as CSSProperties}
                  />
                </div>
                <span className="sh-ballot__countdown-label">
                  {countdownLabelOverride ??
                    (mode === 'passed'
                      ? `تبدأ الجلسة التشريعية بعد ${countdownSec} ث`
                      : `انتقال الرئاسة للاعب التالي بعد ${countdownSec} ث`)}
                </span>
                {canContinue && onContinue && (
                  <button
                    type="button"
                    disabled={busy}
                    className="sh-btn-paper-secondary sh-rim"
                    onClick={onContinue}
                  >
                    {busy ? 'جارٍ المتابعة...' : 'متابعة'}
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
