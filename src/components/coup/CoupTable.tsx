import type { CSSProperties } from 'react';
import {
  COUP_CARD_CROP,
  COUP_CARD_IMAGES,
  COUP_DECK_STACK_CROP,
  COUP_DECK_STACK_IMAGE,
  COUP_ROLE_LABELS,
  type CoupRole,
} from '../../lib/coupAssets';
import {
  COUP_V2_BG_IMAGES,
  COUP_V2_CARD_IMAGES,
  COUP_V2_DECK_IMAGES,
  COUP_V2_ICONS,
} from '../../lib/coupV2Assets';
import { CoupCoinBadge } from './CoupCoinBadge';
import '../../styles/coup.css';
import '../../styles/coup-v2.css';

export type CoupSeatTone = 'active' | 'amber' | 'coral' | 'none';

export interface CoupSeatPlayer {
  id: string;
  name: string;
  avatarUrl?: string | null;
  coins: number;
  /** Number of unrevealed (alive) influence cards: 0, 1, or 2 */
  aliveCards: number;
  /** Roles of revealed/lost cards (0, 1, or 2) */
  lostCards?: CoupRole[];
  /** Explicit semantic ring tone matching Figma 162:1474 / 162:1475 */
  seatTone?: CoupSeatTone;
  isActiveTurn?: boolean;
  isChallenged?: boolean;
  isDisconnected?: boolean;
  isEliminated?: boolean;
}

export interface CoupRevealedChip {
  role: CoupRole;
  label?: string;
}

export interface CoupTableProps {
  opponents: CoupSeatPlayer[];
  deckCount: number;
  lastActionText?: string | null;
  /** Tone for the status pill under the deck (defaults to emerald) */
  lastActionTone?: 'emerald' | 'amber' | 'coral' | 'muted';
  /** Floating revealed card chip beside the deck (e.g. during card_swap_draw) */
  revealedChip?: CoupRevealedChip | null;
  /** When true, highlights valid non-eliminated opponents as tappable targets */
  targetingMode?: boolean;
  selectedTargetId?: string | null;
  onSelectTarget?: (playerId: string) => void;
  /** When true, adds a pulsing emerald halo to the center deck (Card Swap draw) */
  deckInteractive?: boolean;
  onDeckClick?: () => void;
  variant?: 'v1' | 'v2';
  /** Uses the compact 236×296 oval table for response screens in V2 */
  compactOval?: boolean;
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

/**
 * Exact stadium-perimeter seat anchors from Figma 279:2693 (`05 · Responsive Rules`).
 * Returns percentage coordinates (`left`, `top`) relative to the oval rail box
 * (excluding baked drop-shadow padding), leaving a clean gap at the bottom (`50, 100`)
 * for the local player.
 */
export function seatAnchors(
  players: number,
  ratio: number,
  maxStep = 0.247,
): Array<{ left: number; top: number }> {
  const safePlayers = Math.max(2, Math.min(10, players));
  const w = 1;
  const h = 1 / ratio;
  const r = w / 2;
  const arc = (Math.PI * r) / 2;
  const side = Math.max(0, h - w);
  const half = 2 * arc + side; // top to bottom, one side
  const n = safePlayers - 1;
  const mid = (n - 1) / 2;
  const step = mid ? Math.min(maxStep * half, (0.8 * half) / mid) : 0;

  return Array.from({ length: n }, (_, i) => {
    const d = (i - mid) * step;
    const a = Math.abs(d);
    const s = Math.sign(d);
    let x: number;
    let y: number;
    if (a <= arc) {
      x = r * Math.sin(a / r);
      y = r - r * Math.cos(a / r);
    } else if (a <= arc + side) {
      x = r;
      y = r + a - arc;
    } else {
      const b = (a - arc - side) / r;
      x = r * Math.cos(b);
      y = h - r + r * Math.sin(b);
    }
    return { left: (r + s * x) * 100, top: (y / h) * 100 };
  });
}

// Drawn Figma anchors for 6 players (5 opponents) on main table (279:2693)
const DRAWN_V2_6P_ANCHORS: Array<{ left: number; top: number }> = [
  { left: 1, top: 49.3 },
  { left: 11.9, top: 12.7 },
  { left: 50, top: 0 },
  { left: 88.1, top: 12.7 },
  { left: 99, top: 49.3 },
];

const V2_COMPACT_DENSE_COUNTS = new Set([5, 7, 9, 10]);

export function CoupTable({
  opponents,
  deckCount,
  lastActionText,
  lastActionTone = 'emerald',
  revealedChip = null,
  targetingMode = false,
  selectedTargetId = null,
  onSelectTarget,
  deckInteractive = false,
  onDeckClick,
  variant = 'v1',
  compactOval = false,
  className = '',
}: CoupTableProps) {
  if (variant === 'v2') {
    const totalPlayers = opponents.length + 1;
    const ratio = compactOval ? 236 / 296 : 310 / 434;
    const anchors =
      !compactOval && totalPlayers === 6
        ? DRAWN_V2_6P_ANCHORS
        : seatAnchors(totalPlayers, ratio);
    const chipLabelV2 = revealedChip
      ? (revealedChip.label ?? COUP_ROLE_LABELS[revealedChip.role])
      : '';
    const isDenseCompactMobile =
      compactOval && V2_COMPACT_DENSE_COUNTS.has(totalPlayers);
    const isDenseMainMobile = !compactOval && totalPlayers >= 8;
    const logPillToneClass =
      lastActionTone === 'amber'
        ? 'coup-v2-table__log-pill--amber'
        : lastActionTone === 'coral'
          ? 'coup-v2-table__log-pill--coral'
          : lastActionTone === 'emerald'
            ? 'coup-v2-table__log-pill--emerald'
            : '';

    return (
      <section
        className={[
          'coup-v2-table',
          isDenseCompactMobile
            ? 'coup-v2-table--dense-mobile coup-v2-table--compact-no-pips'
            : '',
          isDenseMainMobile
            ? 'coup-v2-table--dense-mobile coup-v2-table--dense-main'
            : '',
          className,
        ]
          .filter(Boolean)
          .join(' ')}
        aria-label="طاولة الانقلاب"
      >
        <div
          className={[
            'coup-v2-table__oval',
            compactOval ? 'coup-v2-table__oval--compact' : '',
          ]
            .filter(Boolean)
            .join(' ')}
        >
          <img
            src={
              compactOval
                ? COUP_V2_BG_IMAGES.tableOvalCompact
                : COUP_V2_BG_IMAGES.tableOval
            }
            alt=""
            aria-hidden="true"
            className={`coup-v2-table__oval-img ${
              compactOval
                ? 'coup-v2-table__oval-img--compact'
                : 'coup-v2-table__oval-img--main'
            }`}
            draggable={false}
          />

          {/* Center Deck + Optional Floating Revealed Chip + Status Pill */}
          <div className="coup-v2-table__center">
            <div className="coup-v2-table__deck-row">
              <button
                type="button"
                className={[
                  'coup-v2-deck-btn',
                  deckInteractive ? 'coup-v2-deck-btn--interactive' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                disabled={!deckInteractive}
                onClick={deckInteractive ? onDeckClick : undefined}
                aria-label={`كومة الأوراق (${deckCount})`}
              >
                {deckInteractive ? (
                  <span className="coup-v2-deck-btn__pulse" aria-hidden="true" />
                ) : null}
                <img
                  src={COUP_V2_DECK_IMAGES.stack}
                  alt=""
                  className="coup-v2-deck-img"
                  draggable={false}
                />
              </button>

              <span className="coup-v2-deck-count coup-v2-rim" aria-hidden="true">
                <span dir="ltr">{deckCount}</span>
              </span>

              {revealedChip ? (
                <div
                  className="coup-v2-revealed-chip coup-v2-rim"
                  role="status"
                  aria-label={`الورقة المكشوفة: ${chipLabelV2}`}
                >
                  <img
                    src={COUP_V2_CARD_IMAGES[revealedChip.role]}
                    alt=""
                    className="coup-v2-revealed-chip__img"
                    draggable={false}
                  />
                  <span className="coup-v2-revealed-chip__label">{chipLabelV2}</span>
                </div>
              ) : null}
            </div>

            {lastActionText ? (
              <div
                className={`coup-v2-table__log-pill coup-v2-rim ${logPillToneClass}`}
              >
                {lastActionText}
              </div>
            ) : null}
          </div>

          {/* Parametric Opponent Seats (1 to 9 opponents = 2 to 10 total players) */}
          {opponents.map((player, index) => {
            const lostCount = player.lostCards?.length ?? 0;
            const aliveCount = Math.max(0, player.aliveCards);
            const isEliminated =
              player.isEliminated ?? (aliveCount === 0 && lostCount > 0);
            const canTarget =
              targetingMode && !isEliminated && Boolean(onSelectTarget);
            const isSelected = selectedTargetId === player.id;
            const initial = player.name.trim().charAt(0) || '؟';
            const anchor = anchors[index] ?? { left: 50, top: 0 };

            const effectiveTone: CoupSeatTone =
              player.seatTone ??
              (player.isChallenged
                ? 'coral'
                : player.isActiveTurn
                  ? 'active'
                  : 'none');

            const seatClasses = [
              'coup-v2-seat',
              effectiveTone === 'active' ? 'coup-v2-seat--active' : '',
              effectiveTone === 'amber' ? 'coup-v2-seat--amber' : '',
              effectiveTone === 'coral' ? 'coup-v2-seat--coral' : '',
              canTarget ? 'coup-v2-seat--targetable' : '',
              isSelected ? 'coup-v2-seat--selected' : '',
              isEliminated ? 'coup-v2-seat--eliminated' : '',
            ]
              .filter(Boolean)
              .join(' ');

            const seatStyle: CSSProperties = {
              left: `${anchor.left}%`,
              top: `${anchor.top}%`,
            };

            const seatContent = (
              <>
                <div className="coup-v2-seat__avatar coup-v2-rim">
                  {player.avatarUrl ? (
                    <img
                      src={player.avatarUrl}
                      alt=""
                      className="coup-v2-seat__avatar-img"
                    />
                  ) : (
                    <span>{initial}</span>
                  )}
                </div>
                <div className="coup-v2-seat__plate coup-v2-rim">
                  <span className="coup-v2-seat__name">{player.name}</span>
                  {player.isDisconnected ? (
                    <span className="coup-v2-seat__disconnect">يعيد الاتصال</span>
                  ) : null}
                  <div className="coup-v2-seat__meta">
                    <CoupCoinBadge count={player.coins} size="sm" variant="v2" />
                    <div
                      className="coup-v2-seat__pips"
                      aria-label={`أوراق ${player.name}`}
                    >
                      {Array.from({ length: lostCount }).map((_, i) => (
                        <img
                          key={`lost-${i}`}
                          src={COUP_V2_ICONS.pipLost}
                          alt="ورقة مكشوفة"
                          className="coup-v2-pip-img"
                          draggable={false}
                        />
                      ))}
                      {Array.from({ length: aliveCount }).map((_, i) => (
                        <img
                          key={`alive-${i}`}
                          src={COUP_V2_ICONS.pipHidden}
                          alt="ورقة مخفية"
                          className="coup-v2-pip-img"
                          draggable={false}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </>
            );

            if (canTarget) {
              return (
                <button
                  key={player.id}
                  type="button"
                  className={seatClasses}
                  style={seatStyle}
                  onClick={() => onSelectTarget?.(player.id)}
                  aria-label={`اختر ${player.name}`}
                  aria-pressed={isSelected}
                >
                  {seatContent}
                </button>
              );
            }

            return (
              <div key={player.id} className={seatClasses} style={seatStyle}>
                {seatContent}
              </div>
            );
          })}
        </div>
      </section>
    );
  }

  const isCompact = opponents.length >= 6;
  const deckCropStyle: CSSProperties = {
    width: COUP_DECK_STACK_CROP.width,
    height: COUP_DECK_STACK_CROP.height,
    left: COUP_DECK_STACK_CROP.left,
    top: COUP_DECK_STACK_CROP.top,
  };

  const chipCrop = revealedChip ? COUP_CARD_CROP[revealedChip.role] : null;
  const chipLabel = revealedChip
    ? (revealedChip.label ?? COUP_ROLE_LABELS[revealedChip.role])
    : '';
  const logPillRimClass =
    lastActionTone === 'amber'
      ? 'coup-table__log-pill--amber'
      : lastActionTone === 'coral'
        ? 'coup-table__log-pill--coral'
        : lastActionTone === 'muted'
          ? 'rim-subtle'
          : 'rim-emerald';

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

            {/* Center Deck Stack + Optional Floating Revealed Card Chip */}
            <div className="coup-table__deck-cluster">
              <div className="coup-table__deck-row">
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

                {revealedChip && chipCrop ? (
                  <div
                    className="coup-revealed-chip rim-emerald"
                    role="status"
                    aria-label={`الورقة المكشوفة: ${chipLabel}`}
                  >
                    <div className="coup-revealed-chip__thumb">
                      <img
                        src={COUP_CARD_IMAGES[revealedChip.role]}
                        alt=""
                        className="coup-revealed-chip__img"
                        style={{
                          width: chipCrop.width,
                          height: chipCrop.height,
                          left: chipCrop.left,
                          top: chipCrop.top,
                        }}
                        draggable={false}
                      />
                    </div>
                    <span className="coup-revealed-chip__label">{chipLabel}</span>
                  </div>
                ) : null}
              </div>
            </div>

            {/* Last Action / Short Status Pill */}
            {lastActionText ? (
              <div
                className={`coup-table__log-pill coup-table__log-pill--${lastActionTone} ${logPillRimClass}`}
              >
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

        const effectiveTone: CoupSeatTone =
          player.seatTone ??
          (player.isChallenged
            ? 'coral'
            : player.isActiveTurn
              ? 'active'
              : 'none');

        const seatClasses = [
          'coup-seat',
          effectiveTone === 'active' ? 'coup-seat--active' : '',
          effectiveTone === 'amber' ? 'coup-seat--amber' : '',
          effectiveTone === 'coral' ? 'coup-seat--coral' : '',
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
