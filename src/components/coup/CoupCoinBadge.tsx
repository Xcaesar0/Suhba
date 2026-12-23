import { COUP_COIN_ICON } from '../../lib/coupAssets';
import '../../styles/coup.css';

export interface CoupCoinBadgeProps {
  count: number;
  suffix?: string;
  size?: 'sm' | 'md' | 'lg';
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
        'coup-coin-badge',
        `coup-coin-badge--${size}`,
        size === 'lg' ? 'rim-button' : 'rim-subtle',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <span className="coup-coin-badge__text">
        <span dir="ltr" className="coup-coin-badge__num">
          {count}
        </span>
        {suffix ? <span className="coup-coin-badge__suffix">{suffix}</span> : null}
      </span>
      <img
        src={COUP_COIN_ICON}
        alt=""
        width={iconSize}
        height={iconSize}
        aria-hidden="true"
        className="coup-coin-badge__icon"
      />
    </span>
  );
}

export default CoupCoinBadge;
