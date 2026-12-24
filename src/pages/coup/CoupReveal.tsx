import { useState, type PointerEventHandler } from 'react';
import { PrimaryCTA } from '../../components/PrimaryCTA';
import { CoupCard } from '../../components/coup/CoupCard';
import { CoupCoinBadge } from '../../components/coup/CoupCoinBadge';
import type { CoupRole } from '../../lib/coupAssets';
import { playCue } from '../../lib/feedback';
import eyeIcon from '../../assets/icons/eye.svg';
import eyeOffIcon from '../../assets/icons/eye-off.svg';
import soundLobbyIcon from '../../assets/icons/sound-lobby.svg';
import menuIcon from '../../assets/icons/menu.svg';
import '../../styles/coup.css';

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
    <div className="coup-screen" dir="rtl">
      <div className="coup-screen__inner">
        {/* Top Bar */}
        <header className="coup-topbar">
          <button
            type="button"
            className="coup-icon-btn rim-button"
            onClick={onOpenMenu}
            aria-label="القائمة"
          >
            <img src={menuIcon} alt="" width={17} height={17} aria-hidden="true" />
          </button>

          <span className="coup-phase-pill rim-subtle">كشف الأوراق</span>

          <button
            type="button"
            className={`coup-icon-btn rim-button ${!soundEnabled ? 'is-muted' : ''}`}
            onClick={onToggleSound}
            aria-label={soundEnabled ? 'كتم الصوت' : 'تشغيل الصوت'}
            aria-pressed={!soundEnabled}
          >
            <img src={soundLobbyIcon} alt="" width={17} height={17} aria-hidden="true" />
          </button>
        </header>

        {/* Center Content */}
        <main className="coup-reveal__main">
          <div className="coup-reveal__heading">
            <h1 className="coup-reveal__title">أوراقك السرية</h1>
            <p className="coup-reveal__subtitle">
              اضغط مطولاً على أي ورقة لكشف أوراقك معاً، وعند الإفلات تعود مقلوبة.
            </p>
          </div>

          <div
            className="coup-reveal__cards"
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
                className={`coup-flip-card${isHolding ? ' is-flipped' : ''}`}
              >
                <div className="coup-flip-card__inner">
                  <div className="coup-flip-card__face coup-flip-card__face--back">
                    <CoupCard
                      role="back"
                      size="lg"
                      className="coup-reveal__card"
                    />
                  </div>
                  <div className="coup-flip-card__face coup-flip-card__face--front">
                    <CoupCard
                      role={role}
                      revealed
                      size="lg"
                      className="coup-reveal__card"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            className={`coup-peek-pill ${isHolding ? 'coup-peek-pill--active rim-emerald' : 'rim-emerald'}`}
            onPointerDown={handlePointerDown}
            onPointerUp={handleRelease}
            onPointerLeave={handleRelease}
            onPointerCancel={handleRelease}
            onLostPointerCapture={handleRelease}
            onContextMenu={(e) => e.preventDefault()}
          >
            <img
              src={isHolding ? eyeOffIcon : eyeIcon}
              alt=""
              width={14}
              height={14}
              aria-hidden="true"
            />
            <span>{isHolding ? 'أفلت للإخفاء' : 'اضغط مطولاً للكشف'}</span>
          </button>

          <CoupCoinBadge count={coins} suffix="عملات" size="lg" />
        </main>

        {/* Footer CTA */}
        <footer className="coup-footer">
          <PrimaryCTA
            label={
              busy
                ? 'جارٍ التأكيد...'
                : isReady
                  ? 'في انتظار البقية...'
                  : 'فهمت وجاهز'
            }
            variant={isReady || busy ? 'waiting' : 'default'}
            disabled={isReady || busy}
            onClick={onReady}
          />
          <p className="coup-footer__counter">
            <span dir="ltr">{`${readyCount}/${totalCount}`}</span> جاهز
          </p>
        </footer>
      </div>
    </div>
  );
}

export default CoupReveal;
