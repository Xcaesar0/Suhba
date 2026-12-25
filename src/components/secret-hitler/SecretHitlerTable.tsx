import { useRef, type ReactNode } from 'react';
import {
  SELF_SEAT_ANCHOR,
  SH_BG_IMAGES,
  seatAnchors,
  type SeatAnchor,
} from '../../lib/secretHitlerAssets';

const OVAL_W = 310;
const OVAL_H = 500;
const OVAL_R = 155;
const OVAL_STRAIGHT = OVAL_H - OVAL_W; // 190
const OVAL_HALF_ARC = (Math.PI * OVAL_R) / 2;
const OVAL_PERIMETER = 2 * Math.PI * OVAL_R + 2 * OVAL_STRAIGHT;
const STADIUM_PATH =
  'M 155 0 A 155 155 0 0 1 310 155 L 310 345 A 155 155 0 0 1 155 500 A 155 155 0 0 1 0 345 L 0 155 A 155 155 0 0 1 155 0 Z';

/** Maps a percentage seat anchor along the stadium perimeter to [0, 1000). */
function anchorToNormalizedPerimeter(anchor: SeatAnchor): number {
  const x = (anchor.left / 100) * OVAL_W;
  const y = (anchor.top / 100) * OVAL_H;
  let s: number;

  if (y <= OVAL_R) {
    const theta = Math.atan2(x - OVAL_R, OVAL_R - y);
    s = theta >= 0 ? OVAL_R * theta : OVAL_PERIMETER + OVAL_R * theta;
  } else if (y >= OVAL_H - OVAL_R) {
    const phi = Math.atan2(x - OVAL_R, y - (OVAL_H - OVAL_R));
    s = OVAL_HALF_ARC + OVAL_STRAIGHT + (Math.PI / 2 - phi) * OVAL_R;
  } else if (x >= OVAL_R) {
    s = OVAL_HALF_ARC + (y - OVAL_R);
  } else {
    s = 3 * OVAL_HALF_ARC + OVAL_STRAIGHT + (OVAL_H - OVAL_R - y);
  }

  return (((s % OVAL_PERIMETER) + OVAL_PERIMETER) % OVAL_PERIMETER) / OVAL_PERIMETER * 1000;
}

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
  /** Renders the live glowing brass segment along the oval rail (auto-tracks president/chancellor). */
  highlightRailSegment?: boolean;
  /** Explicit president seat ID for the dynamic rail arc. */
  presidentId?: string | null;
  /** Explicit chancellor/nominee seat ID to connect from the president along the rail. */
  chancellorId?: string | null;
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
  presidentId = null,
  chancellorId = null,
  onSelectSeat,
  className = '',
}: SecretHitlerTableProps) {
  const totalPlayers = opponents.length + 1;
  const anchors = seatAnchors(totalPlayers);
  const unwrappedOffsetRef = useRef<number | null>(null);

  const findAnchorById = (id: string | null | undefined): SeatAnchor | null => {
    if (!id) return null;
    if (selfPlayer.id === id) return SELF_SEAT_ANCHOR;
    const idx = opponents.findIndex((p) => p.id === id);
    return idx >= 0 ? anchors[idx] ?? null : null;
  };

  const inferredPresidentId =
    presidentId ??
    (highlightRailSegment
      ? (selfPlayer.state === 'president'
          ? selfPlayer.id
          : opponents.find((p) => p.state === 'president')?.id ?? null)
      : null);

  const inferredChancellorId =
    chancellorId ??
    (highlightRailSegment
      ? (opponents.find(
          (p) =>
            p.state === 'chancellor' ||
            p.state === 'nominee' ||
            p.state === 'selected',
        )?.id ??
        (selfPlayer.state === 'chancellor' || selfPlayer.state === 'nominee'
          ? selfPlayer.id
          : null))
      : null);

  const presAnchor = findAnchorById(inferredPresidentId);
  const chanAnchor =
    inferredChancellorId && inferredChancellorId !== inferredPresidentId
      ? findAnchorById(inferredChancellorId)
      : null;

  let railSegLen = 0;
  let railOffset: number | null = null;
  if (presAnchor) {
    const uPres = anchorToNormalizedPerimeter(presAnchor);
    let startPos: number;
    if (chanAnchor) {
      const uChan = anchorToNormalizedPerimeter(chanAnchor);
      const cw = (uChan - uPres + 1000) % 1000;
      const ccw = (uPres - uChan + 1000) % 1000;
      if (cw <= ccw) {
        startPos = uPres;
        railSegLen = Math.max(48, cw);
      } else {
        startPos = uChan;
        railSegLen = Math.max(48, ccw);
      }
    } else {
      railSegLen = 118;
      startPos = (uPres - railSegLen / 2 + 1000) % 1000;
    }

    const rawOffset = -startPos;
    if (unwrappedOffsetRef.current === null) {
      unwrappedOffsetRef.current = rawOffset;
    } else {
      let delta = (rawOffset - unwrappedOffsetRef.current) % 1000;
      if (delta > 500) delta -= 1000;
      if (delta < -500) delta += 1000;
      unwrappedOffsetRef.current += delta;
    }
    railOffset = unwrappedOffsetRef.current;
  }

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

        {/* Dynamic animated glowing brass arc following President -> Chancellor */}
        {railOffset !== null && railSegLen > 0 && (
          <svg
            className="sh-oval__active-rail"
            viewBox="0 0 310 500"
            fill="none"
            aria-hidden="true"
          >
            <path
              className="sh-oval__rail-path"
              d={STADIUM_PATH}
              pathLength={1000}
              stroke="#e0bc73"
              strokeWidth="5.5"
              strokeLinecap="round"
              style={{
                strokeDasharray: `${railSegLen} ${1000 - railSegLen}`,
                strokeDashoffset: railOffset,
                filter: 'drop-shadow(0 0 10px rgba(199, 154, 75, 0.78))',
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
