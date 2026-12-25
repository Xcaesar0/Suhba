import { useState } from 'react';
import {
  SecretHitlerPolicyCard,
  SecretHitlerStamp,
  SecretHitlerTopBar,
} from '../../components/secret-hitler';
import { SH_BG_IMAGES, SH_ICONS, SH_MEDALLIONS } from '../../lib/secretHitlerAssets';
import type { ShPolicy } from '../../lib/secretHitlerGame';

export interface SecretHitlerInvestigateOverlayProps {
  targetName: string;
  party: ShPolicy;
  busy?: boolean;
  inline?: boolean;
  animationKey?: number;
  onContinue: () => void;
}

export function SecretHitlerInvestigateOverlay({
  targetName,
  party,
  busy = false,
  inline = false,
  animationKey = 0,
  onContinue,
}: SecretHitlerInvestigateOverlayProps) {
  const isLiberal = party === 'liberal';

  return (
    <div
      className={`sh-scrim ${inline ? 'sh-scrim--inline' : ''}`.trim()}
      role="dialog"
      aria-modal={!inline}
      aria-label="نتيجة التحقيق"
    >
      <div className="sh-ballot sh-rim">
        <div className="sh-ballot__inner-frame sh-rim">
          <SecretHitlerStamp
            key={`inv-${animationKey}`}
            stamp="secretFile"
            angle={-4}
            startAngle={-8}
            opacity={0.85}
            slam
            width={168}
          />

          <h2 className="sh-ballot__title">نتيجة التحقيق</h2>
          <p className="sh-ballot__subtitle">
            {`الانتماء الحزبي للاعب ${targetName}:`}
          </p>

          <div
            className={`sh-party-card sh-party-card--${isLiberal ? 'liberal' : 'fascist'}`}
          >
            <img
              src={isLiberal ? SH_MEDALLIONS.eagle : SH_MEDALLIONS.skull}
              alt=""
              aria-hidden="true"
              className="sh-medallion-hero"
              style={{ width: 78, height: 78 }}
              draggable={false}
            />
            <span className="sh-party-card__label">
              {isLiberal ? 'حزب ليبرالي' : 'حزب فاشي'}
            </span>
          </div>

          <p className="sh-ballot__footnote">
            هذا التحقيق خاص بك وحدك — يمكنك قول الحقيقة أو الخداع للطاولة
          </p>

          <button
            type="button"
            disabled={busy}
            className="sh-btn-primary sh-rim"
            onClick={onContinue}
          >
            {busy ? 'جارٍ الإغلاق...' : 'فهمت وإغلاق الملف'}
          </button>
        </div>
      </div>
    </div>
  );
}

export interface SecretHitlerPeekScreenProps {
  cards: ShPolicy[];
  secondsLeft?: number | null;
  busy?: boolean;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onOpenMenu: () => void;
  onContinue: () => void;
}

export function SecretHitlerPeekScreen({
  cards,
  secondsLeft = null,
  busy = false,
  soundEnabled,
  onToggleSound,
  onOpenMenu,
  onContinue,
}: SecretHitlerPeekScreenProps) {
  const [cardsHidden, setCardsHidden] = useState(false);

  return (
    <div className="sh-root" dir="rtl">
      <div className="sh-bg" aria-hidden="true">
        <img
          src={SH_BG_IMAGES.woodDesk}
          alt=""
          className="sh-bg__img"
          draggable={false}
        />
      </div>

      <div className="sh-screen">
        <SecretHitlerTopBar
          phaseLabel="كشف 3 أوراق"
          soundEnabled={soundEnabled}
          onToggleSound={onToggleSound}
          onOpenMenu={onOpenMenu}
        />

        <main className="sh-legislative sh-zone">
          <div className="sh-legislative__header">
            <span className="sh-kicker-pill sh-rim">صلاحية الرئيس</span>
            <h1 className="sh-legislative__title">الأوراق الثلاث القادمة</h1>
            <p className="sh-legislative__subtitle">
              هذا هو ترتيب السحب القادم من اليمين إلى اليسار (تُعاد للكومة بنفس الترتيب)
            </p>
            {secondsLeft !== null && (
              <span
                className={`sh-timer-chip sh-rim ${secondsLeft <= 10 ? 'sh-timer-chip--urgent' : ''}`.trim()}
              >
                {`${secondsLeft} ث`}
              </span>
            )}
          </div>

          <div className="sh-policy-stage">
            <div className="sh-policy-row">
              {cards.slice(0, 3).map((face, idx) => (
                <div key={`${idx}-${face}`} className="sh-policy-slot">
                  {idx === 0 && !cardsHidden && (
                    <span className="sh-policy-tag sh-policy-tag--next">القادمة</span>
                  )}
                  <SecretHitlerPolicyCard
                    face={cardsHidden ? 'back' : face}
                    size="three"
                    interactive={false}
                  />
                </div>
              ))}
            </div>

            <button
              type="button"
              className="sh-privacy-toggle sh-rim"
              onClick={() => setCardsHidden((h) => !h)}
              aria-pressed={cardsHidden}
            >
              <img
                src={cardsHidden ? SH_ICONS.eye : SH_ICONS.eyeOff}
                alt=""
                aria-hidden="true"
                width={17}
                height={17}
                draggable={false}
              />
              <span>{cardsHidden ? 'إظهار الأوراق' : 'إخفاء مؤقت'}</span>
            </button>
          </div>

          <div className="sh-legislative__footer">
            <button
              type="button"
              disabled={busy}
              className="sh-btn-primary sh-rim"
              onClick={onContinue}
            >
              {busy ? 'جارٍ العودة...' : 'فهمت — العودة للطاولة'}
            </button>
          </div>
        </main>
      </div>
    </div>
  );
}
