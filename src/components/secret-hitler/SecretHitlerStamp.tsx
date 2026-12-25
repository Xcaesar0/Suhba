import type { CSSProperties } from 'react';
import { SH_STAMPS, type SecretHitlerStampKey } from '../../lib/secretHitlerAssets';

const STAMP_DEFAULTS: Record<
  SecretHitlerStampKey,
  { angle: number; opacity: number; alt: string }
> = {
  topSecret: { angle: -7, opacity: 0.6, alt: 'سري للغاية' },
  secretBallot: { angle: -11, opacity: 0.5, alt: 'اقتراع سري' },
  govApproved: { angle: -4, opacity: 0.88, alt: 'تم اعتماد الحكومة' },
  govRejected: { angle: -4, opacity: 0.88, alt: 'رُفضت الحكومة' },
  decreeLiberal: { angle: -4, opacity: 0.88, alt: 'مرسوم ليبرالي' },
  decreeFascist: { angle: -4, opacity: 0.88, alt: 'مرسوم فاشي' },
  chaos: { angle: -4, opacity: 0.88, alt: 'حالة فوضى' },
  secretFile: { angle: -4, opacity: 0.85, alt: 'ملف سري' },
  winLiberal: { angle: -10, opacity: 0.85, alt: 'فوز الليبراليين' },
  winFascist: { angle: -10, opacity: 0.85, alt: 'فوز الفاشيين' },
};

export interface SecretHitlerStampProps {
  stamp: SecretHitlerStampKey;
  /** Resting rotation angle in degrees (defaults to Figma manifest value; vote stamps default to -4). */
  angle?: number;
  /** Starting rotation angle in degrees during slam animation (defaults to angle - 4). */
  startAngle?: number;
  /** Resting opacity (defaults to Figma manifest value). */
  opacity?: number;
  /** Plays the 280ms stamp slam animation (scale 1.8 -> 1, rotate startAngle -> angle). */
  slam?: boolean;
  /** CSS width override (e.g. 207, "100%", "clamp(...)"). */
  width?: number | string;
  alt?: string;
  className?: string;
}

export function SecretHitlerStamp({
  stamp,
  angle,
  startAngle,
  opacity,
  slam = false,
  width,
  alt,
  className = '',
}: SecretHitlerStampProps) {
  const defaults = STAMP_DEFAULTS[stamp];
  const restingAngle = angle ?? defaults.angle;
  const fromAngle = startAngle ?? restingAngle - 4;
  const restingOpacity = opacity ?? defaults.opacity;

  const style: CSSProperties = {
    width,
    '--sh-stamp-angle': `${restingAngle}deg`,
    '--sh-stamp-start-angle': `${fromAngle}deg`,
    '--sh-stamp-opacity': String(restingOpacity),
  } as CSSProperties;

  return (
    <span
      className={`sh-stamp ${slam ? 'sh-stamp--slam' : ''} ${className}`.trim()}
      style={style}
    >
      <img
        src={SH_STAMPS[stamp]}
        alt={alt ?? defaults.alt}
        className="sh-stamp__img"
        draggable={false}
      />
    </span>
  );
}
