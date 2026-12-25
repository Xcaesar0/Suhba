import type { ReactNode } from 'react';
import {
  SELF_SEAT_ANCHOR,
  SH_BG_IMAGES,
  seatAnchors,
  type SeatAnchor,
} from '../../lib/secretHitlerAssets';

export type SecretHitlerSeatState =
  | 'default'
  | 'you'
  | 'president'
  | 'chancellor'
  | 'nominee'
  | 'eligible'
  | 'selected'
  | 'eligible-target'
  | 'target'
  | 'selected-brass';

export interface SecretHitlerSeatPlayer {
  id: string;
  name: string;
  avatarUrl?: string | null;
  state?: SecretHitlerSeatState;
  roleLabel?: string;
  isEliminated?: boolean;
  isDisconnected?: boolean;
  isIneligible?: boolean;
  selectable?: boolean;
}

export interface SecretHitlerTableProps {
  /** Players ordered with `self` separated or flagged via `isSelfId`. */
  opponents: SecretHitlerSeatPlayer[];
  selfPlayer: SecretHitlerSeatPlayer;
  /** Optional content placed inside the oval felt (normally SecretHitlerPolicyBoards). */
  centerContent?: ReactNode;
  /** Renders the live glowing brass segment along the oval rail between two seat anchors. */
  highlightRailSegment?: boolean;
  /** Called when an eligible/selectable seat is tapped. */
  onSelectSeat?: (playerId: string) => void;
  className?: string;
}

function getInitial(name: string): string {
  const trimmed = name.trim();
  return trimmed ? trimmed.charAt(0) : '؟';
}

function getRoleTagClass(state: SecretHitlerSeatState, isEliminated?: boolean): string {
  if (isEliminated) return 'sh-seat__role-tag sh-seat__role-tag--eliminated';
  if (state === 'president' || state === 'selected-brass') {
    return 'sh-seat__role-tag sh-seat__role-tag--president';
  }
  if (state === 'chancellor' || state === 'selected') {
    return 'sh-seat__role-tag sh-seat__role-tag--chancellor';
  }
  if (state === 'target' || state === 'eligible-target') {
    return 'sh-seat__role-tag sh-seat__role-tag--target';
  }
  return 'sh-seat__role-tag sh-seat__role-tag--nominee';
}

function SeatNode({
  player,
  anchor,
  onSelectSeat,
}: {
  player: SecretHitlerSeatPlayer;
  anchor: SeatAnchor;
  onSelectSeat?: (playerId: string) => void;
}) {
  const state = player.state ?? 'default';
  const isInteractive = Boolean(
    player.selectable &&
      onSelectSeat &&
      !player.isEliminated &&
      !player.isIneligible,
  );
  const classes = [
    'sh-seat',
    `sh-seat--${state}`,
    player.isEliminated ? 'sh-seat--eliminated' : '',
    player.isIneligible ? 'sh-seat--ineligible' : '',
    isInteractive ? 'sh-seat--interactive' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const content = (
    <>
      <span className="sh-seat__avatar sh-rim">
        {player.avatarUrl ? (
          <img
            src={player.avatarUrl}
            alt={player.name}
            className="sh-seat__avatar-img"
            draggable={false}
          />
        ) : (
          <span>{getInitial(player.name)}</span>
        )}
        <span className="sh-seat__ring-dashed" aria-hidden="true" />
        {player.isDisconnected && (
          <span
            className="sh-seat__offline-dot"
            title="منقطع"
            aria-label="منقطع"
          />
        )}
      </span>
      <span className="sh-seat__plate">
        <span className="sh-seat__name">{player.name}</span>
        {player.roleLabel && (
          <span className={getRoleTagClass(state, player.isEliminated)}>
            {player.roleLabel}
          </span>
        )}
      </span>
    </>
  );

  const posStyle = { left: `${anchor.left}%`, top: `${anchor.top}%` };

  if (isInteractive) {
    return (
      <button
        type="button"
        className={classes}
        style={posStyle}
        onClick={() => onSelectSeat?.(player.id)}
        aria-label={`اختيار ${player.name}`}
      >
        {content}
      </button>
    );
  }

  return (
    <div className={classes} style={posStyle}>
      {content}
    </div>
  );
}

export function SecretHitlerTable({
  opponents,
  selfPlayer,
  centerContent,
  highlightRailSegment = false,
  onSelectSeat,
  className = '',
}: SecretHitlerTableProps) {
  const totalPlayers = opponents.length + 1;
  const anchors = seatAnchors(totalPlayers);

  return (
    <div className={`sh-table-stage ${className}`.trim()}>
      <div className="sh-oval">
        {/* Ambient brass halo tracks oval dynamically on mobile & tablet */}
        <div className="sh-oval__halo" aria-hidden="true" />

        {/* Split oval table bitmap (220:73 with 223:60 active rail hidden) */}
        <img
          src={SH_BG_IMAGES.tableOval}
          alt=""
          aria-hidden="true"
          className="sh-oval__art"
          draggable={false}
        />

        {/* Optional live active rail arc connecting top president to right-top nominee */}
        {highlightRailSegment && (
          <svg
            className="sh-oval__active-rail"
            viewBox="0 0 310 500"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M155 0 A155 155 0 0 1 273 56"
              stroke="#e0bc73"
              strokeWidth="5"
              strokeLinecap="round"
              style={{
                filter: 'drop-shadow(0 0 10px rgba(199, 154, 75, 0.72))',
              }}
            />
          </svg>
        )}

        {/* Center felt content (scales via cqi container units) */}
        {centerContent && (
          <div className="sh-oval__center">
            <div className="sh-oval__dossier">{centerContent}</div>
          </div>
        )}

        {/* Opponents positioned by exact percentage anchors */}
        {opponents.map((player, index) => (
          <SeatNode
            key={player.id}
            player={player}
            anchor={anchors[index] ?? { left: 50, top: 0 }}
            onSelectSeat={onSelectSeat}
          />
        ))}

        {/* Current player anchored at bottom center */}
        <SeatNode
          player={{ ...selfPlayer, state: selfPlayer.state ?? 'you' }}
          anchor={SELF_SEAT_ANCHOR}
          onSelectSeat={onSelectSeat}
        />
      </div>
    </div>
  );
}
