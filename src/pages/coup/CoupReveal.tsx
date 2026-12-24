import { useState, type PointerEventHandler } from 'react';
import { CoupCard } from '../../components/coup/CoupCard';
import { CoupCoinBadge } from '../../components/coup/CoupCoinBadge';
import type { CoupRole } from '../../lib/coupAssets';
import { COUP_V2_BG_IMAGES, COUP_V2_ICONS } from '../../lib/coupV2Assets';
import { playCue } from '../../lib/feedback';
import soundLobbyIcon from '../../assets/icons/sound-lobby.svg';
import menuIcon from '../../assets/icons/menu.svg';
import '../../styles/coup-v2.css';

export interface CoupRevealProps {
  cards: CoupRole[];
  coins: number;
  isReady: boolean;
  readyCount: number;
  totalCount: number;
  busy?: boolean;
  /** Optional controlled holding preview for /__dev/coup */
  forceHolding?: boolean;
  soundEnabled?: boolean;
  onToggleSound?: () => void;
  onOpenMenu?: () => void;
  onReady: () => void;
}

export function CoupReveal({
  cards,
  coins,
  isReady,
  readyCount,
  totalCount,
  busy = false,
  forceHolding,
  soundEnabled = true,
  onToggleSound,
  onOpenMenu,
  onReady,
}: CoupRevealProps) {
  const [internalHolding, setInternalHolding] = useState(false);
  const isHolding = forceHolding !== undefined ? forceHolding : internalHolding;

  const handlePointerDown: PointerEventHandler<HTMLElement> = (e) => {
    if (forceHolding !== undefined) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    playCue('curtain-peek');
    setInternalHolding(true);
  };

  const handleRelease = () => {
    if (forceHolding !== undefined) return;
    if (internalHolding) setInternalHolding(false);
  };

  return (
    <div className="coup-v2 coup-v2-screen" dir="rtl">
      <img
        src={COUP_V2_BG_IMAGES.rosewoodIdle}
        alt=""
        aria-hidden="true"
        className="coup-v2-rosewood"
        draggable={false}
      />
      <img
        src={COUP_V2_BG_IMAGES.rosewoodHolding}
        alt=""
        aria-hidden="true"
        className={`coup-v2-rosewood coup-v2-rosewood--holding${isHolding ? ' is-active' : ''}`}
        draggable={false}
      />
      <div className="coup-v2-rosewood-scrim" aria-hidden="true" />

      <div className="coup-v2-screen__inner">
        {/* Top Bar */}
        <header className="coup-v2-topbar">
          <button
            type="button"
            className="coup-v2-icon-btn coup-v2-rim"
            onClick={onOpenMenu}
            aria-label="القائمة"
          >
            <img src={menuIcon} alt="" width={17} height={17} aria-hidden="true" />
          </button>

          <span className="coup-v2-phase-pill coup-v2-rim">كشف الأوراق</span>

          <button
            type="button"
            className={`coup-v2-icon-btn coup-v2-rim ${!soundEnabled ? 'is-muted' : ''}`}
            onClick={onToggleSound}
            aria-label={soundEnabled ? 'كتم الصوت' : 'تشغيل الصوت'}
            aria-pressed={!soundEnabled}
          >
            <img src={soundLobbyIcon} alt="" width={17} height={17} aria-hidden="true" />
          </button>
        </header>

        {/* Center Content */}
        <main className="coup-v2-reveal__main">
          <div className="coup-v2-reveal__heading">
            <h1 className="coup-v2-reveal__title">أوراقك السرية</h1>
            <p className="coup-v2-reveal__subtitle">
              اضغط مطولاً على أي ورقة لكشف أوراقك معاً، وعند الإفلات تعود مقلوبة.
            </p>
          </div>

          <div
            className="coup-v2-reveal__cards"
            onPointerDown={handlePointerDown}
            onPointerUp={handleRelease}
            onPointerLeave={handleRelease}
            onPointerCancel={handleRelease}
            onLostPointerCapture={handleRelease}
            onContextMenu={(e) => e.preventDefault()}
            role="button"
            tabIndex={0}
            aria-label={isHolding ? 'أفلت لإخفاء أوراقك' : 'اضغط مطولاً لكشف أوراقك'}
          >
            {(cards.length > 0 ? cards : (['back', 'back'] as const)).map((role, idx) => (
              <div
                key={`slot-${idx}`}
                className="coup-v2-flip-slot coup-v2-flip-scene"
              >
                <div
                  className={`coup-v2-flip-card${isHolding ? ' coup-v2-flip-card--flipped' : ''}`}
                >
                  <div className="coup-v2-flip-face">
                    <CoupCard
                      variant="v2"
                      role="back"
                      size="lg"
                    />
                  </div>
                  <div className="coup-v2-flip-face coup-v2-flip-face--back">
                    <CoupCard
                      variant="v2"
                      role={role}
                      revealed
                      size="lg"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            className={`coup-v2-hold-pill coup-v2-rim ${isHolding ? 'coup-v2-hold-pill--active' : ''}`}
            onPointerDown={handlePointerDown}
            onPointerUp={handleRelease}
            onPointerLeave={handleRelease}
            onPointerCancel={handleRelease}
            onLostPointerCapture={handleRelease}
            onContextMenu={(e) => e.preventDefault()}
          >
            <img
              src={isHolding ? COUP_V2_ICONS.eyeOff : COUP_V2_ICONS.eye}
              alt=""
              width={16}
              height={16}
              aria-hidden="true"
            />
            <span>{isHolding ? 'أفلت للإخفاء' : 'اضغط مطولاً للكشف'}</span>
          </button>

          <CoupCoinBadge variant="v2" count={coins} suffix="عملات" size="lg" />
        </main>

        {/* Footer CTA */}
        <footer className="coup-v2-footer">
          <button
            type="button"
            className="coup-v2-cta-gold coup-v2-rim"
            disabled={isReady || busy}
            onClick={onReady}
          >
            {busy
              ? 'جارٍ التأكيد...'
              : isReady
                ? 'في انتظار البقية...'
                : 'فهمت وجاهز'}
          </button>
          <p className="coup-v2-footer__counter">
            <span className="coup-v2-footer__dot" aria-hidden="true" />
            <span>
              <span dir="ltr">{`${readyCount}/${totalCount}`}</span> جاهز
            </span>
          </p>
        </footer>
      </div>
    </div>
  );
}

export default CoupReveal;
