import { SH_POLICY_CARDS, type SecretHitlerPolicy } from '../../lib/secretHitlerAssets';

export interface SecretHitlerPolicyCardProps {
  face: SecretHitlerPolicy | 'back';
  /** Responsive sizing preset from Figma 279:3705. */
  size?: 'three' | 'two' | 'back-sm';
  selected?: boolean;
  dimmed?: boolean;
  interactive?: boolean;
  onClick?: () => void;
  ariaLabel?: string;
  className?: string;
}

const DEFAULT_ALT: Record<SecretHitlerPolicy | 'back', string> = {
  liberal: 'سياسة ليبرالية',
  fascist: 'سياسة فاشية',
  back: 'بطاقة سياسة مقلوبة',
};

export function SecretHitlerPolicyCard({
  face,
  size = 'three',
  selected = false,
  dimmed = false,
  interactive = true,
  onClick,
  ariaLabel,
  className = '',
}: SecretHitlerPolicyCardProps) {
  const sizeClass =
    size === 'two'
      ? 'sh-policy-card--2'
      : size === 'back-sm'
        ? 'sh-policy-card--back-sm'
        : 'sh-policy-card--3';

  const classes = [
    'sh-policy-card',
    sizeClass,
    selected ? 'sh-policy-card--selected sh-rim' : '',
    dimmed ? 'sh-policy-card--dimmed' : '',
    !interactive || face === 'back' ? 'sh-policy-card--static' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const art = (
    <img
      src={SH_POLICY_CARDS[face]}
      alt={ariaLabel ?? DEFAULT_ALT[face]}
      className="sh-policy-card__art"
      draggable={false}
    />
  );

  if (!interactive || !onClick) {
    return <div className={classes}>{art}</div>;
  }

  return (
    <button
      type="button"
      className={classes}
      onClick={onClick}
      aria-pressed={selected}
      aria-label={ariaLabel ?? DEFAULT_ALT[face]}
    >
      {art}
    </button>
  );
}
