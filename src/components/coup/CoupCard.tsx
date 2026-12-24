import type { CSSProperties } from 'react';
import {
  COUP_CARD_CROP,
  COUP_CARD_IMAGES,
  COUP_ROLE_LABELS,
  type CoupCardFace,
} from '../../lib/coupAssets';
import '../../styles/coup.css';

export interface CoupCardProps {
  role?: CoupCardFace;
  revealed?: boolean;
  dimmed?: boolean;
  selected?: boolean;
  badge?: string;
  badgeTone?: 'emerald' | 'muted';
  size?: 'sm' | 'md' | 'lg';
  onClick?: () => void;
  className?: string;
  ariaLabel?: string;
}

export function CoupCard({
  role = 'back',
  revealed = false,
  dimmed = false,
  selected = false,
  badge,
  badgeTone = 'emerald',
  size = 'md',
  onClick,
  className = '',
  ariaLabel,
}: CoupCardProps) {
  const crop = COUP_CARD_CROP[role];
  const imgStyle: CSSProperties = {
    width: crop.width,
    height: crop.height,
    left: crop.left,
    top: crop.top,
  };

  const label =
    ariaLabel ??
    (role === 'back' ? 'ورقة مخفية' : COUP_ROLE_LABELS[role]);

  const classes = [
    'coup-card',
    `coup-card--${size}`,
    selected ? 'coup-card--selected rim-emerald' : revealed ? 'coup-card--revealed rim-emerald' : 'rim-card',
    dimmed ? 'coup-card--dimmed' : '',
    onClick ? 'coup-card--interactive' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const content = (
    <>
      <div className="coup-card__frame">
        <img
          src={COUP_CARD_IMAGES[role]}
          alt={label}
          className="coup-card__img"
          style={imgStyle}
          loading="eager"
          decoding="async"
          draggable={false}
        />
      </div>
      {badge && (
        <span
          className={`coup-card__badge ${
            badgeTone === 'muted' ? 'coup-card__badge--muted rim-subtle' : 'coup-card__badge--emerald rim-emerald'
          }`}
        >
          {badge}
        </span>
      )}
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        className={classes}
        onClick={onClick}
        aria-label={label}
        aria-pressed={selected}
      >
        {content}
      </button>
    );
  }

  return (
    <div className={classes} aria-label={label}>
      {content}
    </div>
  );
}

export default CoupCard;
