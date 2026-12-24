import type { CSSProperties } from 'react';
import {
  COUP_CARD_CROP,
  COUP_CARD_IMAGES,
  COUP_ROLE_LABELS,
  type CoupCardFace,
} from '../../lib/coupAssets';
import {
  COUP_V2_CARD_IMAGES,
} from '../../lib/coupV2Assets';
import '../../styles/coup.css';
import '../../styles/coup-v2.css';

export interface CoupCardProps {
  role?: CoupCardFace;
  revealed?: boolean;
  dimmed?: boolean;
  selected?: boolean;
  lost?: boolean;
  rimTone?: 'gold' | 'emerald' | 'coral';
  badge?: string;
  badgeTone?: 'emerald' | 'muted';
  size?: 'sm' | 'md' | 'lg';
  variant?: 'v1' | 'v2';
  onClick?: () => void;
  className?: string;
  ariaLabel?: string;
}

export function CoupCard({
  role = 'back',
  revealed = false,
  dimmed = false,
  selected = false,
  lost = false,
  rimTone = 'emerald',
  badge,
  badgeTone = 'emerald',
  size = 'md',
  variant = 'v1',
  onClick,
  className = '',
  ariaLabel,
}: CoupCardProps) {
  const label =
    ariaLabel ??
    (role === 'back' ? 'ورقة مخفية' : COUP_ROLE_LABELS[role]);

  if (variant === 'v2') {
    const v2Classes = [
      'coup-v2-card',
      'coup-v2-rim',
      `coup-v2-card--${size}`,
      selected ? `coup-v2-card--selected coup-v2-card--rim-${rimTone}` : '',
      revealed ? 'coup-v2-card--revealed' : '',
      dimmed ? 'coup-v2-card--dimmed' : '',
      lost ? 'coup-v2-card--lost' : '',
      onClick ? 'coup-v2-card--interactive' : '',
      className,
    ]
      .filter(Boolean)
      .join(' ');

    const v2Content = (
      <>
        <div className="coup-v2-card__frame">
          <img
            src={COUP_V2_CARD_IMAGES[role]}
            alt={label}
            className="coup-v2-card__img"
            loading="eager"
            decoding="async"
            draggable={false}
          />
          {lost ? (
            <span className="coup-v2-card__lost-mark coup-v2-rim" aria-hidden="true">
              ×
            </span>
          ) : null}
        </div>
        {badge ? (
          <span
            className={`coup-v2-card__badge coup-v2-rim ${
              badgeTone === 'muted'
                ? 'coup-v2-card__badge--muted'
                : 'coup-v2-card__badge--emerald'
            }`}
          >
            {badge}
          </span>
        ) : null}
      </>
    );

    if (onClick) {
      return (
        <button
          type="button"
          className={v2Classes}
          onClick={onClick}
          aria-label={label}
          aria-pressed={selected}
        >
          {v2Content}
        </button>
      );
    }

    return (
      <div className={v2Classes} aria-label={label}>
        {v2Content}
      </div>
    );
  }

  const crop = COUP_CARD_CROP[role];
  const imgStyle: CSSProperties = {
    width: crop.width,
    height: crop.height,
    left: crop.left,
    top: crop.top,
  };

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
