import { PrimaryCTA } from '../components/PrimaryCTA';
import { SECRET_HITLER_GUIDEBOOK } from '../data/games';
import { SH_BG_IMAGES } from '../lib/secretHitlerAssets';
import hubSecretHitlerIcon from '../assets/images/hub-secret-hitler-icon.webp';
import arrowBackIcon from '../assets/icons/arrow-back-rtl.svg';
import gamepadDarkIcon from '../assets/icons/gamepad-dark.svg';

export interface SecretHitlerGuidebookProps {
  onBack: () => void;
  onPlayNow: () => void;
}

export function SecretHitlerGuidebook({
  onBack,
  onPlayNow,
}: SecretHitlerGuidebookProps) {
  return (
    <div className="guide-shell coup-guide-shell sh-guide-shell" dir="rtl">
      <div className="guide-page coup-guide-page sh-guide-page">
        {/* 1940s Dossier Cover Hero Banner */}
        <header className="coup-guide-hero sh-guide-hero">
          <img
            src={SH_BG_IMAGES.woodDesk}
            alt=""
            aria-hidden="true"
            className="coup-guide-hero__art"
            loading="eager"
            decoding="async"
          />
          <span className="sh-guide-hero__glow" aria-hidden="true" />
          <div className="sh-guide-hero__emblem" aria-hidden="true">
            <img
              src={hubSecretHitlerIcon}
              alt="شعار لعبة هتلر السري"
              className="sh-guide-hero__icon"
            />
          </div>
          <span className="sh-guide-hero__scrim" aria-hidden="true" />

          <div className="guide-topbar coup-guide-topbar">
            <button
              type="button"
              className="guide-back-btn coup-guide-back-btn rim-button"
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
            <h1 className="guide-topbar__title coup-guide-topbar__title">
              {SECRET_HITLER_GUIDEBOOK.headerTitle}
            </h1>
            <span className="guide-topbar__spacer" aria-hidden="true" />
          </div>

          <div className="coup-guide-hero__info">
            <h2 className="coup-guide-hero__title sh-guide-hero__title">
              {SECRET_HITLER_GUIDEBOOK.title}
            </h2>
            <p className="coup-guide-hero__meta">
              <span className="coup-guide-ltr" dir="ltr">
                {SECRET_HITLER_GUIDEBOOK.playerRange}
              </span>{' '}
              {SECRET_HITLER_GUIDEBOOK.playerRangeLabel}
              {' • '}
              {SECRET_HITLER_GUIDEBOOK.metaTail}
            </p>
          </div>
        </header>

        {/* Objective, 4-Step Timeline, 3 Roles & Chaos Pro-Tip */}
        <main className="coup-guide-content">
          <section className="coup-guide-objective sh-guide-objective" aria-label="الهدف من اللعبة">
            <span className="sh-guide-objective__bar" aria-hidden="true" />
            <div className="coup-guide-objective__text">
              <p className="coup-guide-objective__title sh-guide-objective__title">
                {SECRET_HITLER_GUIDEBOOK.objectiveTitle}
              </p>
              <p className="coup-guide-objective__body">
                {SECRET_HITLER_GUIDEBOOK.objectiveBody}
              </p>
            </div>
          </section>

          <div className="coup-guide-divider sh-guide-divider" aria-hidden="true" />

          <section className="coup-guide-timeline sh-guide-timeline" aria-label="خطوات اللعب">
            <span className="sh-guide-timeline__line" aria-hidden="true" />

            {SECRET_HITLER_GUIDEBOOK.steps.map((step, idx) => (
              <div key={step.numeral} className="coup-guide-step-wrap">
                {idx > 0 && (
                  <div className="coup-guide-step-divider-wrap" aria-hidden="true">
                    <span className="coup-guide-step-divider sh-guide-step-divider" />
                  </div>
                )}

                <div className="coup-guide-step">
                  <span className="coup-guide-step__badge sh-guide-step__badge" aria-hidden="true">
                    {step.numeral}
                  </span>
                  <div className="coup-guide-step__copy">
                    <h3 className="coup-guide-step__title sh-guide-step__title">{step.title}</h3>
                    <p className="coup-guide-step__desc">{step.description}</p>
                    {step.note && (
                      <p className="coup-guide-step__note sh-guide-step__note">{step.note}</p>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </section>

          <section className="coup-guide-roles" aria-label={SECRET_HITLER_GUIDEBOOK.rolesTitle}>
            <div className="coup-guide-divider sh-guide-divider" aria-hidden="true" />
            <h2 className="coup-guide-roles__title sh-guide-roles__title">
              {SECRET_HITLER_GUIDEBOOK.rolesTitle}
            </h2>

            <div className="coup-guide-role-list sh-guide-role-list">
              {SECRET_HITLER_GUIDEBOOK.roles.map((role, idx) => (
                <div key={role.name} className="coup-guide-role-wrap">
                  {idx > 0 && (
                    <div className="coup-guide-role-hairline" aria-hidden="true" />
                  )}
                  <div className="coup-guide-role-row">
                    <div className="coup-guide-role-row__head">
                      <span
                        className={`sh-guide-role-dot sh-guide-role-dot--${role.team}`}
                        aria-hidden="true"
                      />
                      <span className="coup-guide-role-row__name">{role.name}</span>
                    </div>
                    <p className="coup-guide-role-row__desc">{role.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <div className="coup-guide-divider sh-guide-divider" aria-hidden="true" />

          <div className="coup-guide-tip sh-guide-tip">
            <span className="sh-guide-tip__bar" aria-hidden="true" />
            <p className="coup-guide-tip__text sh-guide-tip__text">
              {SECRET_HITLER_GUIDEBOOK.proTip}
            </p>
          </div>
        </main>

        {/* Sticky Bottom CTA Footer (no Bottom Nav) */}
        <footer className="coup-guide-footer sh-guide-footer">
          <div className="coup-guide-footer__inner">
            <PrimaryCTA
              label="العب الآن"
              variant="default"
              className="sh-guide-play-cta"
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

export default SecretHitlerGuidebook;
