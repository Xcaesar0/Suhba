import type { ReactNode } from 'react';
import { PrimaryCTA } from '../components/PrimaryCTA';
import { COUP_GUIDEBOOK } from '../data/games';
import { COUP_HERO_IMAGE } from '../lib/coupAssets';
import arrowBackIcon from '../assets/icons/arrow-back-rtl.svg';
import gamepadDarkIcon from '../assets/icons/gamepad-dark.svg';

export interface CoupGuidebookProps {
  onBack: () => void;
  onPlayNow: () => void;
}

const GUIDEBOOK_TIMELINE: Array<{
  numeral: string;
  title: string;
  description: ReactNode;
  note?: string;
}> = [
  {
    numeral: '1',
    title: 'نفّذ إجراءً في دورك',
    description: (
      <>
        اختر إجراءً عاماً (دخل <span className="coup-guide-ltr" dir="ltr">+1</span>، مساعدة خارجية{' '}
        <span className="coup-guide-ltr" dir="ltr">+2</span>، أو انقلاب{' '}
        <span className="coup-guide-ltr" dir="ltr">-7</span>) أو ادّعِ شخصية لتنفيذ قدرتها.
      </>
    ),
  },
  {
    numeral: '2',
    title: 'الحقيقة أو الخداع',
    description:
      'يمكنك الادّعاء بأي شخصية حتى لو لم تكن تملكها؛ الخصوم لهم حق التحدي أو الصد.',
  },
  {
    numeral: '3',
    title: 'التحدي والصد',
    description:
      'من يخسر التحدي يفقد ورقة نفوذ (يكشفها للجميع). الصدّ نفسه يمكن تحديه!',
  },
  {
    numeral: '4',
    title: 'النفوذ الأخير يفوز',
    description: 'عند خسارة ورقتيك تخرج من الجولة.',
    note: 'من يصل إلى 10 عملات يجب عليه تنفيذ الانقلاب.',
  },
];

const GUIDEBOOK_ROLES = [
  {
    name: 'الدوق (Duke)',
    description: 'يأخذ 3 عملات • يصد المساعدة الخارجية',
  },
  {
    name: 'القاتل (Assassin)',
    description: 'يدفع 3 عملات لاغتيال نفوذ خصم',
  },
  {
    name: 'كابتن (Captain)',
    description: 'يسرق عملتين من خصم • يصد السرقة',
  },
  {
    name: 'السفير (Ambassador)',
    description: 'يسحب ويبدّل أوراقه • يصد السرقة',
  },
  {
    name: 'الكونتيسة (Contessa)',
    description: 'تصد الاغتيال فقط',
  },
];

export function CoupGuidebook({ onBack, onPlayNow }: CoupGuidebookProps) {
  return (
    <div className="guide-shell coup-guide-shell" dir="rtl">
      <div className="guide-page coup-guide-page">
        {/* Full-Bleed Cover Hero Banner (Figma 137:290) */}
        <header className="coup-guide-hero">
          <img
            src={COUP_HERO_IMAGE}
            alt="شخصيات لعبة الانقلاب"
            className="coup-guide-hero__art"
            loading="eager"
            decoding="async"
          />
          <span className="coup-guide-hero__scrim" aria-hidden="true" />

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
              {COUP_GUIDEBOOK.headerTitle}
            </h1>
            <span className="guide-topbar__spacer" aria-hidden="true" />
          </div>

          <div className="coup-guide-hero__info">
            <h2 className="coup-guide-hero__title">{COUP_GUIDEBOOK.title}</h2>
            <p className="coup-guide-hero__meta">
              <span className="coup-guide-ltr" dir="ltr">{COUP_GUIDEBOOK.playerRange}</span>{' '}
              {COUP_GUIDEBOOK.playerRangeLabel}
              {' • حضوري • خداع وتخفي'}
            </p>
          </div>
        </header>

        {/* Objective, 4-Step Timeline, 5-Role Reference & Pro-Tip */}
        <main className="coup-guide-content">
          {/* Quick Intro / Objective Strip (Figma 137:358) */}
          <section className="coup-guide-objective" aria-label="الهدف من اللعبة">
            <span className="coup-guide-objective__bar" aria-hidden="true" />
            <div className="coup-guide-objective__text">
              <p className="coup-guide-objective__title">
                كن آخر لاعب يملك نفوذاً (ورقة واحدة على الأقل).
              </p>
              <p className="coup-guide-objective__body">
                يبدأ كل لاعب بعملتين (2) وورقتي نفوذ سريتين من أصل{' '}
                <span className="coup-guide-ltr" dir="ltr">15–25</span>{' '}
                ورقة (حسب عدد اللاعبين).
              </p>
            </div>
          </section>

          <div className="coup-guide-divider" aria-hidden="true" />

          {/* 4-Step Vertical Emerald Timeline (Figma 137:311) */}
          <section className="coup-guide-timeline" aria-label="قواعد اللعبة">
            <span className="coup-guide-timeline__line" aria-hidden="true" />

            {GUIDEBOOK_TIMELINE.map((step, idx) => (
              <div key={step.numeral} className="coup-guide-step-wrap">
                {idx > 0 && (
                  <div className="coup-guide-step-divider-wrap" aria-hidden="true">
                    <span className="coup-guide-step-divider" />
                  </div>
                )}

                <div className="coup-guide-step">
                  <span className="coup-guide-step__badge" aria-hidden="true">
                    {step.numeral}
                  </span>
                  <div className="coup-guide-step__copy">
                    <h3 className="coup-guide-step__title">{step.title}</h3>
                    <p className="coup-guide-step__desc">{step.description}</p>
                    {step.note && (
                      <p className="coup-guide-step__note">{step.note}</p>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </section>

          {/* 5 Roles Reference (Figma 137:365) */}
          <section className="coup-guide-roles" aria-label={COUP_GUIDEBOOK.rolesTitle}>
            <div className="coup-guide-divider" aria-hidden="true" />
            <h2 className="coup-guide-roles__title">{COUP_GUIDEBOOK.rolesTitle}</h2>

            <div className="coup-guide-role-list">
              {GUIDEBOOK_ROLES.map((role, idx) => (
                <div key={role.name} className="coup-guide-role-wrap">
                  {idx > 0 && (
                    <div className="coup-guide-role-hairline" aria-hidden="true" />
                  )}
                  <div className="coup-guide-role-row">
                    <div className="coup-guide-role-row__head">
                      <span className="coup-guide-role-row__dot" aria-hidden="true" />
                      <span className="coup-guide-role-row__name">{role.name}</span>
                    </div>
                    <p className="coup-guide-role-row__desc">{role.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <div className="coup-guide-divider" aria-hidden="true" />

          {/* Pro-Tip Callout (Figma 137:346) */}
          <div className="coup-guide-tip">
            <span className="coup-guide-tip__bar" aria-hidden="true" />
            <p className="coup-guide-tip__text">
              ليس المهم أن تملك الورقة... المهم أن تقنع الآخرين أنك تملكها!
            </p>
          </div>
        </main>

        {/* Sticky Bottom CTA Footer (Figma 137:349) */}
        <footer className="coup-guide-footer">
          <div className="coup-guide-footer__inner">
            <PrimaryCTA
              label="العب الآن"
              variant="default"
              className="coup-guide-play-cta"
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

export default CoupGuidebook;
