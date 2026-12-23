import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { playCue } from '../lib/feedback';
import checkReadyIcon from '../assets/icons/check-ready.svg';

export type PrimaryCTAVariant = 'default' | 'waiting' | 'ready';

export interface PrimaryCTAProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  label?: string;
  variant?: PrimaryCTAVariant;
  /** Optional icon rendered before the label (right side in RTL). */
  leadingIcon?: ReactNode;
}

export function PrimaryCTA({
  label = 'ابدأ اللعبة',
  variant = 'default',
  leadingIcon,
  disabled,
  className = '',
  type = 'button',
  onClick,
  ...props
}: PrimaryCTAProps) {
  const isWaiting = variant === 'waiting';
  const isReady = variant === 'ready';
  const isDisabled = isWaiting || disabled;

  const classes = ['suhba-cta', `suhba-cta--${variant}`, className]
    .filter(Boolean)
    .join(' ');

  return (
    <button
      type={type}
      disabled={isDisabled}
      aria-pressed={isReady ? true : undefined}
      className={classes}
      onClick={(e) => {
        if (!isDisabled) playCue('tap');
        onClick?.(e);
      }}
      {...props}
    >
      {leadingIcon}
      {isReady && (
        <img
          src={checkReadyIcon}
          alt=""
          width={17}
          height={17}
          aria-hidden="true"
          className="suhba-cta__icon"
        />
      )}
      <span>{label}</span>
    </button>
  );
}

export default PrimaryCTA;
