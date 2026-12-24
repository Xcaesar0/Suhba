import { COUP_V2_ICONS } from '../../lib/coupV2Assets';
import '../../styles/coup-v2.css';

export interface CoupCoinBadgeProps {
  count: number;
  suffix?: string;
  size?: 'sm' | 'md' | 'lg';
  variant?: 'v2';
  className?: string;
}

export function CoupCoinBadge({
  count,
  suffix,
  size = 'sm',
  className = '',
}: CoupCoinBadgeProps) {
  const iconSize = size === 'lg' ? 24 : size === 'md' ? 16 : 13;

  return (
    <span
      className={[
        'coup-v2-coin-badge',
        `coup-v2-coin-badge--${size}`,
        'coup-v2-rim',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <span className="coup-v2-coin-badge__text">
        <span dir="ltr" className="coup-v2-coin-badge__num">
          {count}
        </span>
        {suffix ? <span>{suffix}</span> : null}
      </span>
      <img
        src={COUP_V2_ICONS.coin}
        alt=""
        width={iconSize}
        height={iconSize}
        aria-hidden="true"
        className="coup-v2-coin-badge__icon"
        draggable={false}
      />
    </span>
  );
}

export default CoupCoinBadge;
