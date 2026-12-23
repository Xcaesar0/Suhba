import { PrimaryCTA } from '../components/PrimaryCTA';
import { COUP_GUIDEBOOK } from '../data/games';
import dukeCardImg from '../assets/images/coup-duke.png';
import assassinCardImg from '../assets/images/coup-assassin.png';
import contessaCardImg from '../assets/images/coup-contessa.png';
import arrowBackIcon from '../assets/icons/arrow-back-rtl.svg';
import coinIcon from '../assets/icons/coup-coin.svg';

export interface CoupGuidebookProps {
  onBack: () => void;
  onPlayNow: () => void;
}

export function CoupGuidebook({ onBack, onPlayNow }: CoupGuidebookProps) {
  return (
    <div className="guide-shell coup-guide-shell" dir="rtl">
      <div className="guide-page coup-guide-page">
        {/* Hero Banner with Fanned Coup Cards */}
        <header className="coup-guide-hero">
          <div className="coup-guide-hero__cards" aria-hidden="true">
            <div className="coup-guide-card coup-guide-card--duke">
              <div className="coup-guide-card__frame coup-guide-card__frame--duke">
                <img
                  src={dukeCardImg}
                  alt=""
                  className="coup-guide-card__img coup-guide-card__img--duke"
                />
              </div>
            </div>

            <div className="coup-guide-card coup-guide-card--assassin">
              <div className="coup-guide-card__frame coup-guide-card__frame--assassin">
                <img
                  src={assassinCardImg}
                  alt=""
                  className="coup-guide-card__img coup-guide-card__img--assassin"
                />
              </div>
            </div>

            <div className="coup-guide-card coup-guide-card--contessa">
              <div className="coup-guide-card__frame coup-guide-card__frame--contessa">
                <img
                  src={contessaCardImg}
                  alt=""
                  className="coup-guide-card__img coup-guide-card__img--contessa"
                />
              </div>
            </div>
          </div>

          <span className="coup-guide-hero__scrim" aria-hidden="true" />

          <div className="guide-topbar coup-guide-topbar">
            <button
              type="button"
              className="guide-back-btn coup-guide-back-btn"
              onClick={onBack}
              aria-label="رجوع"
            >
              <img
                src={arrowBackIcon}
                alt=""
                width={16}
                height={16}
                aria-hidden="true"
              />
            </button>
            <h1 className="guide-topbar__title coup-guide-topbar__title">
              {COUP_GUIDEBOOK.headerTitle}
            </h1>
            <span className="guide-topbar__spacer" aria-hidden="true" />
          </div>

          <div className="coup-guide-hero__info">
            <h2 className="coup-guide-hero__title">{COUP_GUIDEBOOK.title}</h2>
            <p className="coup-guide-hero__meta">
              <span dir="ltr">{COUP_GUIDEBOOK.playerRange}</span>{' '}
              {COUP_GUIDEBOOK.playerRangeLabel}
              {'  •  '}
              {COUP_GUIDEBOOK.metaTail}
            </p>
          </div>
        </header>

        {/* Rules Timeline & 5-Role Cheat Table */}
        <main className="coup-guide-content">
          <section className="coup-guide-timeline" aria-label="قواعد اللعبة">
            {COUP_GUIDEBOOK.steps.map((step, idx) => {
              const isLast = idx === COUP_GUIDEBOOK.steps.length - 1;
              return (
                <div key={step.numeral} className="coup-guide-step">
                  <div className="coup-guide-step__marker" aria-hidden="true">
                    <span className="coup-guide-step__badge">{step.numeral}</span>
                    {!isLast && <span className="coup-guide-step__connector" />}
                  </div>

                  <div className="coup-guide-step__copy">
                    <h3 className="coup-guide-step__title">{step.title}</h3>
                    <p className="coup-guide-step__desc">{step.description}</p>
                  </div>
                </div>
              );
            })}
          </section>

          <div className="coup-guide-divider" aria-hidden="true" />

          <section className="coup-guide-roles" aria-label={COUP_GUIDEBOOK.rolesTitle}>
            <div className="coup-guide-roles__header">
              <h2 className="coup-guide-roles__title">{COUP_GUIDEBOOK.rolesTitle}</h2>
              <div className="coup-guide-coin-ref">
                <img
                  src={coinIcon}
                  alt=""
                  width={13}
                  height={13}
                  className="coup-guide-coin-ref__icon"
                  aria-hidden="true"
                />
                <span className="coup-guide-coin-ref__text">
                  {COUP_GUIDEBOOK.startingCoinsNote}
                </span>
              </div>
            </div>

            <div className="coup-guide-table" role="table" aria-label={COUP_GUIDEBOOK.rolesTitle}>
              <div className="coup-guide-table__head" role="row">
                <span className="coup-guide-col coup-guide-col--role" role="columnheader">
                  الشخصية
                </span>
                <span className="coup-guide-col coup-guide-col--action" role="columnheader">
                  الفعل
                </span>
                <span className="coup-guide-col coup-guide-col--block" role="columnheader">
                  الصد
                </span>
              </div>

              {COUP_GUIDEBOOK.roles.map((row, idx) => (
                <div key={row.role}>
                  {idx > 0 && <div className="coup-guide-table__hairline" aria-hidden="true" />}
                  <div className="coup-guide-table__row" role="row">
                    <span className="coup-guide-col coup-guide-col--role coup-guide-role-name" role="cell">
                      {row.role}
                    </span>
                    <span
                      className={`coup-guide-col coup-guide-col--action coup-guide-role-action${
                        row.actionMuted ? ' is-muted' : ''
                      }`}
                      role="cell"
                    >
                      {row.action}
                    </span>
                    <span
                      className={`coup-guide-col coup-guide-col--block coup-guide-role-block${
                        row.blockMuted ? ' is-muted' : ''
                      }`}
                      role="cell"
                    >
                      {row.block}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </main>

        {/* Sticky Bottom CTA Footer */}
        <footer className="coup-guide-footer">
          <div className="coup-guide-footer__inner">
            <PrimaryCTA
              label="العب الآن"
              variant="default"
              className="coup-guide-play-cta"
              onClick={onPlayNow}
            />
          </div>
        </footer>
      </div>
    </div>
  );
}

export default CoupGuidebook;
