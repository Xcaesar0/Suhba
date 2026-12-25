import type { CSSProperties } from 'react';
import { SecretHitlerStamp } from '../../components/secret-hitler';
import { SH_MEDALLIONS } from '../../lib/secretHitlerAssets';
import type { ShPolicy } from '../../lib/secretHitlerGame';

export interface SecretHitlerEnactmentOverlayProps {
  mode: 'liberal' | 'fascist' | 'chaos';
  enactedPolicy: ShPolicy;
  presidentName: string;
  chancellorName: string;
  liberalCount: number;
  fascistCount: number;
  playerCount: number;
  secondsLeft?: number | null;
  canContinue?: boolean;
  busy?: boolean;
  animationKey?: number;
  inline?: boolean;
  onContinue?: () => void;
}

function getTriggeredPowerCopy(
  playerCount: number,
  fascistCount: number,
): { title: string; desc: string } | null {
  if (playerCount <= 6) {
    if (fascistCount === 3) {
      return {
        title: 'صلاحية الرئيس مفعّلة',
        desc: 'كشف أول 3 أوراق من كومة السحب',
      };
    }
    if (fascistCount === 4 || fascistCount === 5) {
      return {
        title: 'صلاحية الرئيس مفعّلة',
        desc: 'إعدام أحد اللاعبين وإقصاؤه من المجلس',
      };
    }
    return null;
  }

  if (playerCount <= 8) {
    if (fascistCount === 2) {
      return {
        title: 'صلاحية الرئيس مفعّلة',
        desc: 'التحقيق السري في ولاء أحد اللاعبين',
      };
    }
    if (fascistCount === 3) {
      return {
        title: 'صلاحية الرئيس مفعّلة',
        desc: 'انتخاب استثنائي لاختيار الرئيس التالي',
      };
    }
    if (fascistCount === 4 || fascistCount === 5) {
      return {
        title: 'صلاحية الرئيس مفعّلة',
        desc: 'إعدام أحد اللاعبين وإقصاؤه من المجلس',
      };
    }
    return null;
  }

  if (fascistCount === 1 || fascistCount === 2) {
    return {
      title: 'صلاحية الرئيس مفعّلة',
      desc: 'التحقيق السري في ولاء أحد اللاعبين',
    };
  }
  if (fascistCount === 3) {
    return {
      title: 'صلاحية الرئيس مفعّلة',
      desc: 'انتخاب استثنائي لاختيار الرئيس التالي',
    };
  }
  if (fascistCount === 4 || fascistCount === 5) {
    return {
      title: 'صلاحية الرئيس مفعّلة',
      desc: 'إعدام أحد اللاعبين وإقصاؤه من المجلس',
    };
  }
  return null;
}

export function SecretHitlerEnactmentOverlay({
  mode,
  enactedPolicy,
  presidentName,
  chancellorName,
  liberalCount,
  fascistCount,
  playerCount,
  secondsLeft = null,
  canContinue = false,
  busy = false,
  animationKey = 0,
  inline = false,
  onContinue,
}: SecretHitlerEnactmentOverlayProps) {
  const isLiberal = mode === 'liberal';
  const isFascist = mode === 'fascist';
  const isChaos = mode === 'chaos';

  const stampKey = isChaos
    ? 'chaos'
    : isLiberal
      ? 'decreeLiberal'
      : 'decreeFascist';
  const medallionSrc = isChaos
    ? SH_MEDALLIONS.randomDraw
    : isLiberal
      ? SH_MEDALLIONS.eagle
      : SH_MEDALLIONS.skull;

  const powerCopy = isFascist
    ? getTriggeredPowerCopy(playerCount, fascistCount)
    : null;

  const remainingLiberal = Math.max(0, 5 - liberalCount);
  const displaySec = secondsLeft ?? 4;

  const countdownLabel = isChaos
    ? `العودة إلى الطاولة بعد ${displaySec} ث`
    : powerCopy
      ? `تبدأ صلاحية الرئيس بعد ${displaySec} ث`
      : `تعود الطاولة للاعب التالي بعد ${displaySec} ث`;

  return (
    <>
      <div
        className={`sh-ambient-tint sh-ambient-tint--visible sh-ambient-tint--${mode}`}
        aria-hidden="true"
      />
      <div
        className={`sh-scrim ${inline ? 'sh-scrim--inline' : ''}`.trim()}
        role="dialog"
        aria-modal={!inline}
        aria-label={
          isChaos
            ? 'حالة فوضى'
            : isLiberal
              ? 'تم إقرار سياسة ليبرالية'
              : 'تم إقرار سياسة فاشية'
        }
      >
        <div className="sh-ballot sh-rim">
          <div className="sh-ballot__inner-frame sh-rim">
            <SecretHitlerStamp
              key={`enact-${mode}-${animationKey}`}
              stamp={stampKey}
              angle={-4}
              startAngle={-8}
              opacity={0.88}
              slam
              width={isChaos ? 170 : 196}
            />

            <img
              src={medallionSrc}
              alt=""
              aria-hidden="true"
              className="sh-medallion-hero"
              draggable={false}
            />

            {isChaos ? (
              <>
                <span className="sh-ballot__kicker">مؤشر الفشل وصل إلى 3/3</span>
                <h2 className="sh-ballot__title">إقرار قانون عشوائي</h2>
                <p className="sh-ballot__subtitle">
                  سُحبت الورقة العليا تلقائياً من الكومة بعد فشل 3 انتخابات متتالية
                </p>
                <span
                  className={`sh-dossier-pill ${
                    enactedPolicy === 'liberal'
                      ? 'sh-dossier-pill--liberal'
                      : 'sh-dossier-pill--fascist'
                  }`.trim()}
                >
                  {enactedPolicy === 'liberal'
                    ? 'السياسة المُقرّة: ليبرالية'
                    : 'السياسة المُقرّة: فاشية'}
                </span>
                <div className="sh-chaos-badges">
                  <span className="sh-dossier-pill sh-dossier-pill--neutral">
                    لا توجد صلاحيات رئاسية
                  </span>
                  <span className="sh-dossier-pill sh-dossier-pill--neutral" dir="ltr">
                    {'مؤشر الفشل: 0/3'}
                  </span>
                </div>
              </>
            ) : isLiberal ? (
              <>
                <h2 className="sh-ballot__title">تم إقرار سياسة ليبرالية</h2>
                <p className="sh-ballot__subtitle">
                  {`أقرت حكومة ${presidentName} و${chancellorName} قانوناً ليبرالياً جديداً`}
                </p>
                <span className="sh-dossier-pill sh-dossier-pill--liberal">
                  {`سياسات ليبرالية: ${liberalCount}/5`}
                </span>
                <p className="sh-ballot__footnote">
                  {remainingLiberal === 1
                    ? 'متبقية سياسة واحدة لفوز الليبراليين'
                    : remainingLiberal === 2
                      ? 'متبقي سياستان لفوز الليبراليين'
                      : `متبقي ${remainingLiberal} سياسات لفوز الليبراليين`}
                </p>
              </>
            ) : (
              <>
                <h2 className="sh-ballot__title">تم إقرار سياسة فاشية</h2>
                <p className="sh-ballot__subtitle">
                  {`أقرت حكومة ${presidentName} و${chancellorName} قانوناً فاشياً جديداً`}
                </p>
                <span className="sh-dossier-pill sh-dossier-pill--fascist">
                  {`سياسات فاشية: ${fascistCount}/6`}
                </span>
                {powerCopy && (
                  <div className="sh-power-callout">
                    <div className="sh-power-callout__title">{powerCopy.title}</div>
                    <div className="sh-power-callout__desc">{powerCopy.desc}</div>
                  </div>
                )}
              </>
            )}

            <div className="sh-ballot__footer">
              <div className="sh-ballot__seal-divider" aria-hidden="true">
                <span className="sh-ballot__seal-line" />
                <img
                  src={SH_MEDALLIONS.sealCouncil}
                  alt=""
                  className="sh-ballot__seal"
                  draggable={false}
                />
                <span className="sh-ballot__seal-line" />
              </div>
              <div className="sh-countdown" aria-hidden="true">
                <div
                  key={`enact-cd-${mode}-${animationKey}`}
                  className="sh-countdown__fill"
                  style={{ '--sh-countdown-ms': '4000ms' } as CSSProperties}
                />
              </div>
              <span className="sh-ballot__countdown-label">{countdownLabel}</span>
              {canContinue && onContinue && (
                <button
                  type="button"
                  disabled={busy}
                  className="sh-btn-paper-secondary sh-rim"
                  onClick={onContinue}
                >
                  {busy ? 'جارٍ المتابعة...' : 'متابعة'}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
