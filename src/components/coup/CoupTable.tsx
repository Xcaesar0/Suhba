import type { CSSProperties } from 'react';
import {
  COUP_DECK_STACK_CROP,
  COUP_DECK_STACK_IMAGE,
  type CoupRole,
} from '../../lib/coupAssets';
import { CoupCoinBadge } from './CoupCoinBadge';
import '../../styles/coup.css';

export interface CoupSeatPlayer {
  id: string;
  name: string;
  avatarUrl?: string | null;
  coins: number;
  /** Number of unrevealed (alive) influence cards: 0, 1, or 2 */
  aliveCards: number;
  /** Roles of revealed/lost cards (0, 1, or 2) */
  lostCards?: CoupRole[];
  isActiveTurn?: boolean;
  isChallenged?: boolean;
  isDisconnected?: boolean;
  isEliminated?: boolean;
}

export interface CoupTableProps {
  opponents: CoupSeatPlayer[];
  deckCount: number;
  lastActionText?: string | null;
  /** When true, highlights valid non-eliminated opponents as tappable targets */
  targetingMode?: boolean;
  selectedTargetId?: string | null;
  onSelectTarget?: (playerId: string) => void;
  /** When true, adds a pulsing emerald halo to the center deck (Card Swap draw) */
  deckInteractive?: boolean;
  onDeckClick?: () => void;
  className?: string;
}

const SEAT_LAYOUTS: Record<number, Array<[number, number]>> = {
  1: [[50, 14]],
  2: [
    [30, 16],
    [70, 16],
  ],
  3: [
    [14, 26],
    [50, 13],
    [86, 26],
  ],
  4: [
    [10, 26],
    [35, 14],
    [65, 14],
    [90, 26],
  ],
  5: [
    [9, 30],
    [28, 16],
    [50, 12],
    [72, 16],
    [91, 30],
  ],
  6: [
    [8.5, 44],
    [21, 24],
    [39, 13],
    [61, 13],
    [79, 24],
    [91.5, 44],
  ],
  7: [
    [8.5, 46],
    [17, 26],
    [33, 13],
    [50, 11],
    [67, 13],
    [83, 26],
    [91.5, 46],
  ],
  8: [
    [8.5, 48],
    [15, 29],
    [28, 16],
    [43, 11],
    [57, 11],
    [72, 16],
    [85, 29],
    [91.5, 48],
  ],
  9: [
    [8.5, 50],
    [14.5, 29],
    [26, 17],
    [38, 11],
    [50, 10],
    [62, 11],
    [74, 17],
    [85.5, 29],
    [91.5, 50],
  ],
};

function getSeatPosition(index: number, total: number): CSSProperties {
  const clamped = Math.min(9, Math.max(1, total));
  const coords = SEAT_LAYOUTS[clamped]?.[index] ?? [50, 14];
  return {
    left: `${coords[0]}%`,
    top: `${coords[1]}%`,
  };
}

export function CoupTable({
  opponents,
  deckCount,
  lastActionText,
  targetingMode = false,
  selectedTargetId = null,
  onSelectTarget,
  deckInteractive = false,
  onDeckClick,
  className = '',
}: CoupTableProps) {
  const isCompact = opponents.length >= 6;
  const deckCropStyle: CSSProperties = {
    width: COUP_DECK_STACK_CROP.width,
    height: COUP_DECK_STACK_CROP.height,
    left: COUP_DECK_STACK_CROP.left,
    top: COUP_DECK_STACK_CROP.top,
  };

  return (
    <section
      className={[
        'coup-table',
        isCompact ? 'coup-table--compact' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      aria-label="طاولة الانقلاب"
    >
      <div className="coup-table__ambient" aria-hidden="true" />

      {/* Oval Tabletop */}
      <div className="coup-table__oval-wrap">
        <div className="coup-table__ground-shadow" aria-hidden="true" />
        <div className="coup-table__rail">
          <div className="coup-table__felt">
            <div className="coup-table__pinstripe" aria-hidden="true" />
            <div className="coup-table__watermark" aria-hidden="true" />

            {/* Center Deck Stack + Count Badge */}
            <div className="coup-table__deck-cluster">
              <button
                type="button"
                className={[
                  'coup-table__deck-btn',
                  deckInteractive ? 'coup-table__deck-btn--interactive' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                disabled={!deckInteractive}
                onClick={deckInteractive ? onDeckClick : undefined}
                aria-label={`كومة الأوراق (${deckCount})`}
              >
                <div className="coup-table__deck-frame">
                  <img
                    src={COUP_DECK_STACK_IMAGE}
                    alt=""
                    className="coup-table__deck-img"
                    style={deckCropStyle}
                    draggable={false}
                  />
                </div>
                <span className="coup-table__deck-badge rim-button">
                  <span dir="ltr">{deckCount}</span>
                  <svg
                    width="11"
                    height="12"
                    viewBox="0 0 11 12"
                    fill="none"
                    aria-hidden="true"
                  >
                    <rect
                      x="1.5"
                      y="1"
                      width="8"
                      height="10"
                      rx="1.5"
                      stroke="rgba(255,255,255,0.8)"
                      strokeWidth="1.1"
                    />
                  </svg>
                </span>
              </button>
            </div>

            {/* Last Action Log Pill */}
            {lastActionText ? (
              <div className="coup-table__log-pill rim-emerald">
                {lastActionText}
              </div>
            ) : null}
          </div>
        </div>
      </div>

      {/* Parametric Opponent Seats (1 to 9 opponents = 2 to 10 total players) */}
      {opponents.map((player, index) => {
        const lostCount = player.lostCards?.length ?? 0;
        const aliveCount = Math.max(0, player.aliveCards);
        const isEliminated = player.isEliminated ?? (aliveCount === 0 && lostCount > 0);
        const canTarget = targetingMode && !isEliminated && Boolean(onSelectTarget);
        const isSelected = selectedTargetId === player.id;
        const initial = player.name.trim().charAt(0) || '؟';

        const seatClasses = [
          'coup-seat',
          player.isActiveTurn ? 'coup-seat--active' : '',
          player.isChallenged ? 'coup-seat--challenged' : '',
          canTarget ? 'coup-seat--targetable' : '',
          isSelected ? 'coup-seat--selected' : '',
          isEliminated ? 'coup-seat--eliminated' : '',
        ]
          .filter(Boolean)
          .join(' ');

        const seatContent = (
          <>
            <div className="coup-seat__avatar rim-button">
              {player.avatarUrl ? (
                <img
                  src={player.avatarUrl}
                  alt=""
                  className="coup-seat__avatar-img"
                />
              ) : (
                <span>{initial}</span>
              )}
            </div>
            <span className="coup-seat__name">{player.name}</span>
            {player.isDisconnected ? (
              <span className="coup-seat__disconnect">يعيد الاتصال</span>
            ) : null}
            <CoupCoinBadge count={player.coins} size="sm" />
            <div className="coup-seat__pips" aria-label={`أوراق ${player.name}`}>
              {Array.from({ length: lostCount }).map((_, i) => (
                <span
                  key={`lost-${i}`}
                  className="coup-pip coup-pip--lost"
                  aria-label="ورقة مكشوفة"
                >
                  ×
                </span>
              ))}
              {Array.from({ length: aliveCount }).map((_, i) => (
                <span
                  key={`alive-${i}`}
                  className="coup-pip coup-pip--alive rim-emerald"
                  aria-label="ورقة مخفية"
                />
              ))}
            </div>
          </>
        );

        if (canTarget) {
          return (
            <button
              key={player.id}
              type="button"
              className={seatClasses}
              style={getSeatPosition(index, opponents.length)}
              onClick={() => onSelectTarget?.(player.id)}
              aria-label={`اختر ${player.name}`}
              aria-pressed={isSelected}
            >
              {seatContent}
            </button>
          );
        }

        return (
          <div
            key={player.id}
            className={seatClasses}
            style={getSeatPosition(index, opponents.length)}
          >
            {seatContent}
          </div>
        );
      })}
    </section>
  );
}

export default CoupTable;
