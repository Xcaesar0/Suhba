import { useCallback, useEffect, useState } from 'react';
import {
  SH_ICONS,
  SH_REVEAL_IMAGES,
  SH_ROLE_CARDS,
  type SecretHitlerRole,
} from '../../lib/secretHitlerAssets';

export interface SecretHitlerAlly {
  name: string;
  isLeader?: boolean;
}

export interface SecretHitlerRoleCardProps {
  role: SecretHitlerRole;
  /** Controlled envelope opened state (optional). */
  envelopeOpened?: boolean;
  onEnvelopeOpen?: () => void;
  /** Live HTML allies strip shown only on Fascist cards (kept out of bitmaps). */
  allies?: SecretHitlerAlly[];
  /** Optional custom intel note for the Secret Leader card. */
  intelNote?: string;
  /** Fires whenever hold-to-reveal changes (for dynamic reveal subtitles). */
  onHoldChange?: (holding: boolean) => void;
  className?: string;
}

const ROLE_ALT: Record<SecretHitlerRole, string> = {
  liberal: 'دورك السري: ليبرالي',
  fascist: 'دورك السري: فاشي',
  leader: 'دورك السري: الزعيم السري',
};

export function SecretHitlerRoleCard({
  role,
  envelopeOpened: controlledOpen,
  onEnvelopeOpen,
  allies = [],
  intelNote = 'أنت لا تعرف هوية الفاشيين، لكنهم يعرفونك',
  onHoldChange,
  className = '',
}: SecretHitlerRoleCardProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const [isOpening, setIsOpening] = useState(false);
  const [isRevealed, setIsRevealed] = useState(false);

  const isOpened = controlledOpen ?? internalOpen;

  const handleOpenEnvelope = useCallback(() => {
    if (isOpened || isOpening) return;
    setIsOpening(true);
    window.setTimeout(() => {
      setInternalOpen(true);
      setIsOpening(false);
      onEnvelopeOpen?.();
    }, 320);
  }, [isOpened, isOpening, onEnvelopeOpen]);

  const hideCard = useCallback(() => {
    setIsRevealed(false);
    onHoldChange?.(false);
  }, [onHoldChange]);
  const showCard = useCallback(() => {
    setIsRevealed(true);
    onHoldChange?.(true);
  }, [onHoldChange]);

  // Guarantee role never stays visible if user switches tab or window loses focus
  useEffect(() => {
    const onBlur = () => hideCard();
    window.addEventListener('blur', onBlur);
    document.addEventListener('visibilitychange', onBlur);
    return () => {
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('visibilitychange', onBlur);
    };
  }, [hideCard]);

  if (!isOpened) {
    return (
      <div className={`sh-reveal-wrap ${className}`.trim()}>
        <button
          type="button"
          className={`sh-envelope ${isOpening ? 'sh-envelope--opening' : ''}`.trim()}
          onClick={handleOpenEnvelope}
          aria-label="اضغط لفتح الظرف وكشف دورك السري"
        >
          <img
            src={SH_REVEAL_IMAGES.envelopeBase}
            alt=""
            aria-hidden="true"
            className="sh-envelope__base"
            draggable={false}
          />
          <img
            src={SH_REVEAL_IMAGES.envelopeFlap}
            alt=""
            aria-hidden="true"
            className="sh-envelope__flap"
            draggable={false}
          />
          <img
            src={SH_REVEAL_IMAGES.waxSeal}
            alt=""
            aria-hidden="true"
            className="sh-envelope__seal"
            draggable={false}
          />
        </button>
        <p style={{ margin: 0, fontSize: 13.5, fontWeight: 600, color: 'var(--sh-text-subtitle)' }}>
          اضغط على الظرف لفضّ الختم وكشف دورك
        </p>
      </div>
    );
  }

  return (
    <div className={`sh-reveal-wrap ${className}`.trim()}>
      <div
        className="sh-card-scene"
        role="button"
        tabIndex={0}
        aria-label={isRevealed ? 'أفلت لإخفاء البطاقة' : 'اضغط مع الاستمرار على البطاقة لكشف الهوية'}
        aria-pressed={isRevealed}
        onPointerDown={showCard}
        onPointerUp={hideCard}
        onPointerCancel={hideCard}
        onPointerLeave={hideCard}
        onKeyDown={(e) => {
          if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
            e.preventDefault();
            showCard();
          }
        }}
        onKeyUp={(e) => {
          if (e.key === ' ' || e.key === 'Enter') hideCard();
        }}
        onBlur={hideCard}
        onContextMenu={(e) => e.preventDefault()}
      >
        <div
          className={`sh-card-flipper ${isRevealed ? 'sh-card-flipper--revealed' : ''}`.trim()}
        >
          {/* Face-down card back */}
          <div className="sh-card-face sh-card-face--back">
            <img
              src={SH_ROLE_CARDS.back}
              alt="بطاقة دور سرية مقلوبة"
              className="sh-card-face__art"
              draggable={false}
            />
          </div>

          {/* Role front with live HTML overlays kept out of exported bitmaps */}
          <div className="sh-card-face sh-card-face--front">
            <img
              src={SH_ROLE_CARDS[role]}
              alt={ROLE_ALT[role]}
              className="sh-card-face__art"
              draggable={false}
            />

            {(role === 'fascist' || role === 'leader') && allies.length > 0 && (
              <div className="sh-card-allies">
                <div className="sh-card-allies__label">
                  {role === 'leader' ? 'حليفك الفاشي' : 'حلفاؤك الفاشيون'}
                </div>
                <div className="sh-card-allies__list">
                  {allies.map((ally, i) => (
                    <span key={`${ally.name}-${i}`} className="sh-card-allies__chip">
                      {ally.isLeader ? `${ally.name} (الزعيم السري)` : ally.name}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {role === 'leader' && allies.length === 0 && intelNote && (
              <div className="sh-card-intel">{intelNote}</div>
            )}
          </div>
        </div>
      </div>

      {/* Hold-to-reveal tactile button (instant hide on up/cancel/leave) */}
      <button
        type="button"
        className={`sh-hold-btn sh-rim ${isRevealed ? 'sh-hold-btn--pressed' : ''}`.trim()}
        onPointerDown={showCard}
        onPointerUp={hideCard}
        onPointerCancel={hideCard}
        onPointerLeave={hideCard}
        onContextMenu={(e) => e.preventDefault()}
        aria-pressed={isRevealed}
      >
        <img
          src={isRevealed ? SH_ICONS.eyeOff : SH_ICONS.eye}
          alt=""
          aria-hidden="true"
          width={20}
          height={20}
          draggable={false}
        />
        <span>{isRevealed ? 'أفلت للإخفاء' : 'اضغط مطولاً لكشف الهوية'}</span>
      </button>
    </div>
  );
}
