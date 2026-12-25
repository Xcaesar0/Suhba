import type { CSSProperties } from 'react';
import { SecretHitlerStamp } from '../../components/secret-hitler';
import {
  SH_ICONS,
  SH_MEDALLIONS,
  SH_POLICY_CARDS,
} from '../../lib/secretHitlerAssets';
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

type PowerIconKey = 'eye' | 'vote' | 'cross';

function getTriggeredPowerCopy(
  playerCount: number,
  fascistCount: number,
): { title: string; desc: string; icon: PowerIconKey } | null {
  if (playerCount <= 6) {
    if (fascistCount === 3) {
      return {
        title: 'صلاحية الرئيس مفعّلة',
        desc: 'كشف أول 3 أوراق من كومة السحب',
        icon: 'eye',
      };
    }
    if (fascistCount === 4 || fascistCount === 5) {
      return {
        title: 'صلاحية الرئيس مفعّلة',
        desc: 'إعدام أحد اللاعبين وإقصاؤه من المجلس',
        icon: 'cross',
      };
    }
    return null;
  }

  if (playerCount <= 8) {
    if (fascistCount === 2) {
      return {
        title: 'صلاحية الرئيس مفعّلة',
        desc: 'التحقيق السري في ولاء أحد اللاعبين',
        icon: 'eye',
      };
    }
    if (fascistCount === 3) {
      return {
        title: 'صلاحية الرئيس مفعّلة',
        desc: 'انتخاب استثنائي لاختيار الرئيس التالي',
        icon: 'vote',
      };
    }
    if (fascistCount === 4 || fascistCount === 5) {
      return {
        title: 'صلاحية الرئيس مفعّلة',
        desc: 'إعدام أحد اللاعبين وإقصاؤه من المجلس',
        icon: 'cross',
      };
    }
    return null;
  }

  if (fascistCount === 1 || fascistCount === 2) {
    return {
      title: 'صلاحية الرئيس مفعّلة',
      desc: 'التحقيق السري في ولاء أحد اللاعبين',
      icon: 'eye',
    };
  }
  if (fascistCount === 3) {
    return {
      title: 'صلاحية الرئيس مفعّلة',
      desc: 'انتخاب استثنائي لاختيار الرئيس التالي',
      icon: 'vote',
    };
  }
  if (fascistCount === 4 || fascistCount === 5) {
    return {
      title: 'صلاحية الرئيس مفعّلة',
      desc: 'إعدام أحد اللاعبين وإقصاؤه من المجلس',
      icon: 'cross',
    };
  }
  return null;
}

function getMiniFascistSlotIcon(
  playerCount: number,
  slotIndex: number,
): 'crown' | 'cross' | 'vote' | 'eye' | 'num' {
  if (slotIndex === 5) return 'crown';
  if (slotIndex === 3 || slotIndex === 4) return 'cross';
  if (slotIndex === 2) return playerCount <= 6 ? 'eye' : 'vote';
  if (slotIndex === 1) return playerCount >= 7 ? 'eye' : 'num';
  if (slotIndex === 0) return playerCount >= 9 ? 'eye' : 'num';
  return 'num';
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

  const safeLib = Math.max(0, Math.min(5, liberalCount));
  const safeFas = Math.max(0, Math.min(6, fascistCount));

  const stampKey = isChaos
    ? 'chaos'
    : isLiberal
      ? 'decreeLiberal'
      : 'decreeFascist';
  const stampWidth = isLiberal ? 168 : isFascist ? 148 : 144;

  const powerCopy = isFascist
    ? getTriggeredPowerCopy(playerCount, safeFas)
    : null;

  const remainingLiberal = Math.max(0, 5 - safeLib);
  const displaySec = secondsLeft ?? 3;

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
        <div className="sh-ballot sh-enact-card sh-rim">
          <div className="sh-ballot__inner-frame sh-enact-frame sh-rim">
            <div className="sh-enact-ink-hairline sh-rim" aria-hidden="true" />

            <SecretHitlerStamp
              key={`enact-${mode}-${animationKey}`}
              stamp={stampKey}
              angle={-4}
              startAngle={-8}
              opacity={0.9}
              slam
              width={stampWidth}
              className="sh-enact-stamp"
            />

            {isLiberal && (
              <>
                <img
                  src={SH_MEDALLIONS.eagle}
                  alt=""
                  aria-hidden="true"
                  className="sh-enact-medallion"
                  draggable={false}
                />

                <div className="sh-enact-heading-group">
                  <h2 className="sh-enact-title sh-enact-title--liberal">
                    تم إقرار سياسة ليبرالية
                  </h2>
                  <p className="sh-enact-subtitle">
                    {`أقرت حكومة ${presidentName} و${chancellorName} قانوناً ليبرالياً جديداً`}
                  </p>
                </div>

                <div className="sh-enact-divider" aria-hidden="true" />

                <div className="sh-enact-track">
                  <div className="sh-enact-track-label">
                    <span>سياسات ليبرالية: </span>
                    <bdi dir="ltr">{`${safeLib}/5`}</bdi>
                  </div>

                  <div
                    className="sh-enact-slots sh-enact-slots--5"
                    aria-label={`مسار السياسات الليبرالية ${safeLib} من 5`}
                  >
                    {Array.from({ length: 5 }, (_, i) => {
                      const filled = i < safeLib;
                      const isLatest = filled && i === safeLib - 1;
                      const isCrown = !filled && i === 4;
                      return (
                        <div
                          key={i}
                          className={[
                            'sh-enact-slot',
                            'sh-rim',
                            filled
                              ? 'sh-enact-slot--liberal-filled'
                              : 'sh-enact-slot--liberal-empty',
                            isLatest ? 'sh-enact-slot--latest' : '',
                          ]
                            .filter(Boolean)
                            .join(' ')}
                        >
                          {filled ? (
                            <img
                              src={SH_ICONS.eagle}
                              alt=""
                              aria-hidden="true"
                              className="sh-enact-slot__icon sh-enact-slot__icon--light"
                              draggable={false}
                            />
                          ) : isCrown ? (
                            <img
                              src={SH_ICONS.crown}
                              alt=""
                              aria-hidden="true"
                              className="sh-enact-slot__icon sh-enact-slot__icon--liberal"
                              draggable={false}
                            />
                          ) : (
                            <span className="sh-enact-slot__num">{i + 1}</span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="sh-enact-remaining-pill sh-rim">
                  {remainingLiberal === 0
                    ? 'اكتملت السياسات الليبرالية!'
                    : remainingLiberal === 1
                      ? 'متبقية سياسة واحدة لفوز الليبراليين'
                      : remainingLiberal === 2
                        ? 'متبقي سياستان لفوز الليبراليين'
                        : `متبقي ${remainingLiberal} سياسات لفوز الليبراليين`}
                </div>
              </>
            )}

            {isFascist && (
              <>
                <img
                  src={SH_MEDALLIONS.skull}
                  alt=""
                  aria-hidden="true"
                  className="sh-enact-medallion"
                  draggable={false}
                />

                <div className="sh-enact-heading-group">
                  <h2 className="sh-enact-title sh-enact-title--fascist">
                    تم إقرار سياسة فاشية
                  </h2>
                  <p className="sh-enact-subtitle">
                    {`أقرت حكومة ${presidentName} و${chancellorName} قانوناً فاشياً جديداً`}
                  </p>
                </div>

                <div className="sh-enact-divider" aria-hidden="true" />

                <div className="sh-enact-track">
                  <div className="sh-enact-track-label">
                    <span>سياسات فاشية: </span>
                    <bdi dir="ltr">{`${safeFas}/6`}</bdi>
                  </div>

                  <div
                    className="sh-enact-slots sh-enact-slots--6"
                    aria-label={`مسار السياسات الفاشية ${safeFas} من 6`}
                  >
                    {Array.from({ length: 6 }, (_, i) => {
                      const filled = i < safeFas;
                      const isLatest = filled && i === safeFas - 1;
                      const slotIcon = getMiniFascistSlotIcon(playerCount, i);
                      return (
                        <div
                          key={i}
                          className={[
                            'sh-enact-slot',
                            'sh-rim',
                            filled
                              ? 'sh-enact-slot--fascist-filled'
                              : 'sh-enact-slot--fascist-empty',
                            isLatest ? 'sh-enact-slot--latest' : '',
                          ]
                            .filter(Boolean)
                            .join(' ')}
                        >
                          {filled ? (
                            <img
                              src={SH_ICONS.skull}
                              alt=""
                              aria-hidden="true"
                              className="sh-enact-slot__icon sh-enact-slot__icon--light"
                              draggable={false}
                            />
                          ) : slotIcon === 'crown' ? (
                            <img
                              src={SH_ICONS.crown}
                              alt=""
                              aria-hidden="true"
                              className="sh-enact-slot__icon sh-enact-slot__icon--fascist"
                              draggable={false}
                            />
                          ) : slotIcon === 'cross' ? (
                            <img
                              src={SH_ICONS.cross}
                              alt=""
                              aria-hidden="true"
                              className="sh-enact-slot__icon sh-enact-slot__icon--fascist"
                              draggable={false}
                            />
                          ) : slotIcon === 'vote' ? (
                            <img
                              src={SH_ICONS.vote}
                              alt=""
                              aria-hidden="true"
                              className="sh-enact-slot__icon sh-enact-slot__icon--fascist"
                              draggable={false}
                            />
                          ) : slotIcon === 'eye' ? (
                            <img
                              src={SH_ICONS.eye}
                              alt=""
                              aria-hidden="true"
                              className="sh-enact-slot__icon sh-enact-slot__icon--fascist"
                              draggable={false}
                            />
                          ) : (
                            <span className="sh-enact-slot__num">{i + 1}</span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {powerCopy && (
                  <div className="sh-power-banner sh-rim">
                    <div className="sh-power-banner__text">
                      <div className="sh-power-banner__title">
                        {powerCopy.title}
                      </div>
                      <div className="sh-power-banner__desc">
                        {powerCopy.desc}
                      </div>
                    </div>
                    <div
                      className="sh-power-banner__icon-wrap sh-rim"
                      aria-hidden="true"
                    >
                      <img
                        src={SH_ICONS[powerCopy.icon]}
                        alt=""
                        className="sh-power-banner__icon"
                        draggable={false}
                      />
                    </div>
                  </div>
                )}
              </>
            )}

            {isChaos && (
              <>
                {enactedPolicy === 'fascist' ? (
                  <img
                    src={SH_MEDALLIONS.randomDraw}
                    alt=""
                    aria-hidden="true"
                    className="sh-enact-random-draw"
                    draggable={false}
                  />
                ) : (
                  <div className="sh-enact-random-draw-row" aria-hidden="true">
                    <div className="sh-enact-mini-deck sh-rim">
                      <img
                        src={SH_POLICY_CARDS.back}
                        alt=""
                        className="sh-enact-mini-deck__img"
                        draggable={false}
                      />
                    </div>
                    <span className="sh-enact-draw-arrow">←</span>
                    <img
                      src={SH_MEDALLIONS.eagle}
                      alt=""
                      className="sh-enact-medallion"
                      draggable={false}
                    />
                  </div>
                )}

                <div className="sh-chaos-alert-pill sh-rim">
                  <span>
                    {'مؤشر الفشل وصل إلى '}
                    <bdi dir="ltr">3/3</bdi>
                  </span>
                  <span className="sh-chaos-dots" aria-hidden="true">
                    <span className="sh-chaos-dot" />
                    <span className="sh-chaos-dot" />
                    <span className="sh-chaos-dot" />
                  </span>
                </div>

                <div className="sh-enact-heading-group">
                  <h2 className="sh-enact-title sh-enact-title--chaos">
                    إقرار قانون عشوائي
                  </h2>
                  <p className="sh-enact-subtitle sh-enact-subtitle--chaos">
                    سُحبت الورقة العليا تلقائياً من الكومة بعد فشل 3 انتخابات متتالية
                  </p>
                </div>

                <div className="sh-enact-divider" aria-hidden="true" />

                <div className="sh-chaos-reset-row">
                  <span className="sh-chaos-reset-pill sh-rim">
                    <span>
                      {'مؤشر الفشل: '}
                      <bdi dir="ltr">0/3</bdi>
                    </span>
                  </span>
                  <span className="sh-chaos-reset-pill sh-rim">
                    لا توجد صلاحيات رئاسية
                  </span>
                </div>
              </>
            )}

            <div className="sh-enact-footer">
              <div className="sh-countdown sh-countdown--thin" aria-hidden="true">
                <div
                  key={`enact-cd-${mode}-${animationKey}`}
                  className={`sh-countdown__fill sh-countdown__fill--${mode}`}
                  style={{ '--sh-countdown-ms': '3000ms' } as CSSProperties}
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
