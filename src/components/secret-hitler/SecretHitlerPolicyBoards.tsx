import { SH_BOARD_PAPERS, SH_ICONS } from '../../lib/secretHitlerAssets';
import { SecretHitlerStamp } from './SecretHitlerStamp';

export type FascistSlotIcon = 'none' | 'vote' | 'cross' | 'crown';

export interface SecretHitlerPolicyBoardsProps {
  liberalCount: number;
  fascistCount: number;
  /** Total player count determines fascist executive power slot icons (defaults to 8). */
  playerCount?: number;
  /** Failed-election tracker (0 to 3). Omit to hide tracker strip. */
  electionTracker?: number;
  /** Optional draw pile count (when set with discardCount, shows 3-column dossier stats). */
  drawCount?: number;
  /** Optional discard pile count (when set with drawCount, shows 3-column dossier stats). */
  discardCount?: number;
  /** Highlights a newly enacted slot with a single 320ms pulse. */
  newlyFilled?: { track: 'liberal' | 'fascist'; index: number } | null;
  showTopSecretStamp?: boolean;
  className?: string;
}

function getFascistSlotIcons(playerCount: number): FascistSlotIcon[] {
  // 5-6 players: none, none, none (peek), cross, cross, crown
  if (playerCount <= 6) {
    return ['none', 'none', 'none', 'cross', 'cross', 'crown'];
  }
  // 7-8 players: none, none, vote (special election), cross, cross, crown
  if (playerCount <= 8) {
    return ['none', 'none', 'vote', 'cross', 'cross', 'crown'];
  }
  // 9-10 players: none, none, vote, cross, cross, crown
  return ['none', 'none', 'vote', 'cross', 'cross', 'crown'];
}

export function SecretHitlerPolicyBoards({
  liberalCount,
  fascistCount,
  playerCount = 8,
  electionTracker,
  drawCount,
  discardCount,
  newlyFilled = null,
  showTopSecretStamp = true,
  className = '',
}: SecretHitlerPolicyBoardsProps) {
  const safeLib = Math.max(0, Math.min(5, liberalCount));
  const safeFas = Math.max(0, Math.min(6, fascistCount));
  const fascistIcons = getFascistSlotIcons(playerCount);

  return (
    <div className={`sh-boards ${className}`.trim()}>
      {/* Liberal Policy Track (5 slots, RTL) */}
      <div className="sh-board" aria-label={`سياسات ليبرالية ${safeLib} من 5`}>
        <img
          src={SH_BOARD_PAPERS.liberal}
          alt=""
          aria-hidden="true"
          className="sh-board__paper"
          draggable={false}
        />
        <div className="sh-board__content">
          <div className="sh-board__header">
            <span className="sh-board__title sh-board__title--liberal">
              <img
                src={SH_ICONS.eagle}
                alt=""
                aria-hidden="true"
                className="sh-board__title-icon sh-board__title-icon--liberal"
                draggable={false}
              />
              <span>سياسات ليبرالية</span>
            </span>
            <span className="sh-board__count sh-board__count--liberal">{`${safeLib}/5`}</span>
          </div>
          <div className="sh-board__slots sh-board__slots--5">
            {Array.from({ length: 5 }, (_, i) => {
              const filled = i < safeLib;
              const isPulse =
                newlyFilled?.track === 'liberal' && newlyFilled.index === i;
              const isFinalCrown = !filled && i === 4;
              return (
                <div
                  key={i}
                  className={[
                    'sh-board__slot',
                    filled ? 'sh-board__slot--liberal-filled' : '',
                    isPulse ? 'sh-board__slot--pulse' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                >
                  {filled ? (
                    <img
                      src={SH_ICONS.eagle}
                      alt=""
                      aria-hidden="true"
                      className="sh-board__slot-icon"
                      draggable={false}
                    />
                  ) : isFinalCrown ? (
                    <img
                      src={SH_ICONS.crown}
                      alt=""
                      aria-hidden="true"
                      className="sh-board__slot-icon sh-board__title-icon--liberal"
                      draggable={false}
                    />
                  ) : (
                    <span>{i + 1}</span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Fascist Policy Track (6 slots, RTL) */}
      <div className="sh-board" aria-label={`سياسات فاشية ${safeFas} من 6`}>
        <img
          src={SH_BOARD_PAPERS.fascist}
          alt=""
          aria-hidden="true"
          className="sh-board__paper"
          draggable={false}
        />
        <div className="sh-board__content">
          <div className="sh-board__header">
            <span className="sh-board__title sh-board__title--fascist">
              <img
                src={SH_ICONS.skull}
                alt=""
                aria-hidden="true"
                className="sh-board__title-icon sh-board__title-icon--fascist"
                draggable={false}
              />
              <span>سياسات فاشية</span>
            </span>
            <span className="sh-board__count sh-board__count--fascist">{`${safeFas}/6`}</span>
          </div>
          <div className="sh-board__slots sh-board__slots--6">
            {Array.from({ length: 6 }, (_, i) => {
              const filled = i < safeFas;
              const isPulse =
                newlyFilled?.track === 'fascist' && newlyFilled.index === i;
              const slotIcon = fascistIcons[i];
              return (
                <div
                  key={i}
                  className={[
                    'sh-board__slot',
                    filled ? 'sh-board__slot--fascist-filled' : '',
                    isPulse ? 'sh-board__slot--pulse' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                >
                  {filled ? (
                    <img
                      src={SH_ICONS.skull}
                      alt=""
                      aria-hidden="true"
                      className="sh-board__slot-icon"
                      draggable={false}
                    />
                  ) : slotIcon === 'crown' ? (
                    <img
                      src={SH_ICONS.crown}
                      alt=""
                      aria-hidden="true"
                      className="sh-board__slot-icon"
                      draggable={false}
                    />
                  ) : slotIcon === 'cross' ? (
                    <img
                      src={SH_ICONS.cross}
                      alt=""
                      aria-hidden="true"
                      className="sh-board__slot-icon"
                      draggable={false}
                    />
                  ) : slotIcon === 'vote' ? (
                    <img
                      src={SH_ICONS.vote}
                      alt=""
                      aria-hidden="true"
                      className="sh-board__slot-icon"
                      draggable={false}
                    />
                  ) : (
                    <span>{i + 1}</span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {typeof drawCount === 'number' && typeof discardCount === 'number' ? (
        <div className="sh-counters-row" aria-label="إحصاءات كومة السياسات ومؤشر الفشل">
          {/* RTL order right -> left: مؤشر الفشل | السحب | المرفوضة (Figma 237:601) */}
          <div className="sh-counters-col">
            <span className="sh-counters-label">مؤشر الفشل</span>
            <div className="sh-counters-val">
              <div className="sh-counters-pips" aria-hidden="true">
                {[0, 1, 2].map((pip) => {
                  const active = pip < Math.max(0, Math.min(3, electionTracker ?? 0));
                  return (
                    <span
                      key={pip}
                      className={`sh-counters-pip ${active ? 'sh-counters-pip--active' : ''}`.trim()}
                    />
                  );
                })}
              </div>
              <span className="sh-counters-count" dir="ltr">
                {`${Math.max(0, Math.min(3, electionTracker ?? 0))}/3`}
              </span>
            </div>
          </div>

          <span className="sh-counters-divider" aria-hidden="true" />

          <div className="sh-counters-col">
            <span className="sh-counters-label">السحب</span>
            <div className="sh-counters-val">
              <svg
                className="sh-counters-stack"
                width="14"
                height="14"
                viewBox="0 0 14 14"
                fill="none"
                aria-hidden="true"
              >
                <rect x="4" y="0.5" width="9.5" height="12.5" rx="1.5" fill="#bfa976" stroke="rgba(42,33,24,0.8)" strokeWidth="0.75" />
                <rect x="2.2" y="0.5" width="9.5" height="12.5" rx="1.5" fill="#bfa976" stroke="rgba(42,33,24,0.8)" strokeWidth="0.75" />
                <rect x="0.4" y="0.5" width="9.5" height="12.5" rx="1.5" fill="#d3c093" stroke="rgba(42,33,24,0.8)" strokeWidth="0.75" />
              </svg>
              <span className="sh-counters-count">{drawCount}</span>
            </div>
          </div>

          <span className="sh-counters-divider" aria-hidden="true" />

          <div className="sh-counters-col">
            <span className="sh-counters-label">المرفوضة</span>
            <div className="sh-counters-val">
              <svg
                className="sh-counters-stack"
                width="12"
                height="14"
                viewBox="0 0 12 14"
                fill="none"
                aria-hidden="true"
              >
                <rect x="2.1" y="0.5" width="9.5" height="12.5" rx="1.5" fill="#bfa976" stroke="rgba(42,33,24,0.8)" strokeWidth="0.75" />
                <rect x="0.4" y="0.5" width="9.5" height="12.5" rx="1.5" fill="#d3c093" stroke="rgba(42,33,24,0.8)" strokeWidth="0.75" />
              </svg>
              <span className="sh-counters-count">{discardCount}</span>
            </div>
          </div>
        </div>
      ) : (
        typeof electionTracker === 'number' && (
          <div className="sh-tracker" aria-label={`مؤشر الفشل ${electionTracker} من 3`}>
            <span className="sh-tracker__label">مؤشر الفشل</span>
            <div className="sh-tracker__pips">
              {[0, 1, 2].map((pip) => (
                <span
                  key={pip}
                  className={`sh-tracker__pip ${pip < electionTracker ? 'sh-tracker__pip--active' : ''}`.trim()}
                />
              ))}
            </div>
            <span className="sh-tracker__label" style={{ fontVariantNumeric: 'tabular-nums', direction: 'ltr' }}>
              {`${Math.max(0, Math.min(3, electionTracker))}/3`}
            </span>
          </div>
        )
      )}

      {showTopSecretStamp && (
        <SecretHitlerStamp
          stamp="topSecret"
          className="sh-board__stamp"
        />
      )}
    </div>
  );
}
