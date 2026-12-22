import { PrimaryCTA } from '../components/PrimaryCTA';
import { SPY_GUIDEBOOK } from '../data/games';
import spyIllustration from '../assets/images/spy-illustration.png';
import arrowBackIcon from '../assets/icons/arrow-back-rtl.svg';
import gamepadDarkIcon from '../assets/icons/gamepad-dark.svg';

export interface SpyGuidebookProps {
  onBack: () => void;
  onPlayNow: () => void;
}

export function SpyGuidebook({ onBack, onPlayNow }: SpyGuidebookProps) {
  return (
    <div className="guide-shell" dir="rtl">
      <div className="guide-page">
        {/* Full-Bleed Hero Banner */}
        <header className="guide-hero">
          <img
            src={spyIllustration}
            alt="شخصيات لعبة الجاسوس"
            className="guide-hero__art"
          />
          <span className="guide-hero__scrim" aria-hidden="true" />

          <div className="guide-topbar">
            <button
              type="button"
              className="guide-back-btn"
              onClick={onBack}
              aria-label="رجوع"
            >
              <img
                src={arrowBackIcon}
                alt=""
                width={18}
                height={18}
                aria-hidden="true"
              />
            </button>
            <h1 className="guide-topbar__title">{SPY_GUIDEBOOK.headerTitle}</h1>
            <span className="guide-topbar__spacer" aria-hidden="true" />
          </div>

          <div className="guide-hero__info">
            <h2 className="guide-hero__title">{SPY_GUIDEBOOK.title}</h2>
            <p className="guide-hero__meta">{SPY_GUIDEBOOK.meta}</p>
          </div>
        </header>

        {/* Vertical Emerald Rules Timeline */}
        <main className="guide-content">
          <div className="guide-timeline">
            <span className="guide-timeline__line" aria-hidden="true" />

            {SPY_GUIDEBOOK.steps.map((step, idx) => (
              <div key={step.numeral} className="guide-step-wrap">
                {idx > 0 && (
                  <div className="guide-divider-wrap" aria-hidden="true">
                    <span className="guide-divider" />
                  </div>
                )}

                <div className="guide-step">
                  <span className="guide-step__badge" aria-hidden="true">
                    {step.numeral}
                  </span>
                  <div className="guide-step__text">
                    <h3 className="guide-step__title">{step.title}</h3>
                    <p className="guide-step__desc">{step.description}</p>
                    {step.note && (
                      <p className="guide-step__note">{step.note}</p>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="guide-tip-divider" aria-hidden="true" />

          <div className="guide-tip">
            <span className="guide-tip__bar" aria-hidden="true" />
            <p className="guide-tip__text">{SPY_GUIDEBOOK.proTip}</p>
          </div>
        </main>

        {/* Sticky Bottom CTA Footer */}
        <footer className="guide-footer">
          <div className="guide-footer__inner">
            <PrimaryCTA
              label="العب الآن"
              variant="default"
              className="guide-play-cta"
              leadingIcon={
                <img
                  src={gamepadDarkIcon}
                  alt=""
                  width={18}
                  height={18}
                  aria-hidden="true"
                />
              }
              onClick={onPlayNow}
            />
          </div>
        </footer>
      </div>
    </div>
  );
}

export default SpyGuidebook;
