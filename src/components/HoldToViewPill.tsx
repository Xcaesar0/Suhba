import { useState, type PointerEventHandler } from 'react';
import { playCue } from '../lib/feedback';
import eyeOffIcon from '../assets/icons/eye-off.svg';
import eyeIcon from '../assets/icons/eye.svg';

export type HoldToViewState = 'idle' | 'holding';

export interface HoldToViewPillProps {
  idleLabel?: string;
  secretWord?: string;
  isSpy?: boolean;
  revealedLabel?: string;
  /** Controlled state for previews; when omitted the pill responds interactively to press-and-hold. */
  state?: HoldToViewState;
  onHoldChange?: (isHolding: boolean) => void;
  className?: string;
}

export function HoldToViewPill({
  idleLabel = 'اضغط مطولاً لرؤية الكلمة',
  secretWord = 'محمد صلاح',
  isSpy = false,
  revealedLabel,
  state,
  onHoldChange,
  className = '',
}: HoldToViewPillProps) {
  const [internalHolding, setInternalHolding] = useState(false);
  const isControlled = state !== undefined;
  const isHolding = isControlled ? state === 'holding' : internalHolding;

  const setHolding = (next: boolean) => {
    if (!isControlled) {
      setInternalHolding(next);
    }
    onHoldChange?.(next);
  };

  const handlePointerDown: PointerEventHandler<HTMLButtonElement> = (e) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    playCue('tap');
    setHolding(true);
  };

  const handleRelease = () => {
    if (isHolding) setHolding(false);
  };

  const classes = [
    'suhba-hold-pill',
    isHolding ? 'suhba-hold-pill--holding' : 'suhba-hold-pill--idle',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button
      type="button"
      className={classes}
      aria-pressed={isHolding}
      onPointerDown={handlePointerDown}
      onPointerUp={handleRelease}
      onPointerLeave={handleRelease}
      onPointerCancel={handleRelease}
      onContextMenu={(e) => e.preventDefault()}
    >
      <img
        src={isHolding ? eyeIcon : eyeOffIcon}
        alt=""
        width={15}
        height={15}
        aria-hidden="true"
        className="suhba-hold-pill__icon"
      />
      <span className="suhba-hold-pill__text">
        {isHolding
          ? (revealedLabel ?? (isSpy ? secretWord : `الكلمة: ${secretWord}`))
          : idleLabel}
      </span>
    </button>
  );
}

export default HoldToViewPill;
