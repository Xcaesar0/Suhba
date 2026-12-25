import { useEffect, useState } from 'react';
import {
  SecretHitlerPolicyCard,
  SecretHitlerTopBar,
} from '../../components/secret-hitler';
import { SH_BG_IMAGES, SH_ICONS } from '../../lib/secretHitlerAssets';
import type { ShPolicy } from '../../lib/secretHitlerGame';

export interface SecretHitlerLegislativeProps {
  mode: 'president' | 'chancellor';
  cards: ShPolicy[];
  presidentName: string;
  fascistPolicies: number;
  vetoRejected: boolean;
  stateVersion: number;
  secondsLeft?: number | null;
  busy?: boolean;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onOpenMenu: () => void;
  onSubmitCard: (cardIndex: number) => void;
  onProposeVeto?: () => void;
}

export function SecretHitlerLegislative({
  mode,
  cards,
  presidentName,
  fascistPolicies,
  vetoRejected,
  stateVersion,
  secondsLeft = null,
  busy = false,
  soundEnabled,
  onToggleSound,
  onOpenMenu,
  onSubmitCard,
  onProposeVeto,
}: SecretHitlerLegislativeProps) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [cardsHidden, setCardsHidden] = useState(false);

  useEffect(() => {
    setSelectedIndex(null);
    setCardsHidden(false);
  }, [stateVersion, mode]);

  const isPresident = mode === 'president';
  const vetoUnlocked = !isPresident && fascistPolicies >= 5 && !vetoRejected;

  const kicker = isPresident
    ? 'دور الرئيس'
    : vetoUnlocked
      ? 'دور المستشار • حق النقض مفعّل'
      : 'دور المستشار';

  const title = isPresident
    ? 'اختر سياسة للاستبعاد'
    : vetoUnlocked
      ? 'اختر سياسة أو اطلب النقض'
      : 'اختر سياسة لإقرارها';

  const subtitle = isPresident
    ? 'اختر ورقة واحدة لإرسالها إلى المرفوضة، وتنتقل الورقتان المتبقيتان للمستشار'
    : vetoUnlocked
      ? 'يمكنك اقتراح استبعاد الورقتين معاً بموافقة الرئيس'
      : 'الورقة التي تختارها ستُقرّ فوراً على الطاولة، والأخرى تُستبعد سراً';

  const selectedFace =
    selectedIndex !== null ? cards[selectedIndex] ?? null : null;

  const primaryLabel = busy
    ? 'جارٍ التنفيذ...'
    : isPresident
      ? 'استبعاد الورقة وإرسال الباقي'
      : selectedFace === 'liberal'
        ? 'إقرار السياسة الليبرالية'
        : selectedFace === 'fascist'
          ? 'إقرار السياسة الفاشية'
          : 'إقرار السياسة المختارة';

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
          phaseLabel="الجلسة التشريعية"
          soundEnabled={soundEnabled}
          onToggleSound={onToggleSound}
          onOpenMenu={onOpenMenu}
        />

        <main className="sh-legislative sh-zone">
          <div className="sh-legislative__header">
            <span
              className={`sh-kicker-pill sh-rim ${vetoUnlocked ? 'sh-kicker-pill--crimson' : ''}`.trim()}
            >
              {kicker}
            </span>
            <h1 className="sh-legislative__title">{title}</h1>
            <p className="sh-legislative__subtitle">{subtitle}</p>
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
              {cards.map((face, idx) => {
                const isSelected = !cardsHidden && selectedIndex === idx;
                return (
                  <div key={`${idx}-${face}`} className="sh-policy-slot">
                    {isSelected && (
                      <span
                        className={`sh-policy-tag ${isPresident ? 'sh-policy-tag--discard' : 'sh-policy-tag--enact'}`.trim()}
                      >
                        {isPresident ? 'استبعاد' : 'إقرار'}
                      </span>
                    )}
                    <SecretHitlerPolicyCard
                      face={cardsHidden ? 'back' : face}
                      size={isPresident ? 'three' : 'two'}
                      selected={isSelected}
                      dimmed={!cardsHidden && selectedIndex !== null && !isSelected}
                      interactive={!cardsHidden && !busy}
                      onClick={() => setSelectedIndex(idx)}
                      ariaLabel={
                        cardsHidden
                          ? 'بطاقة مخفية مؤقتاً'
                          : isPresident
                            ? `اختيار بطاقة ${face === 'liberal' ? 'ليبرالية' : 'فاشية'} للاستبعاد`
                            : `اختيار بطاقة ${face === 'liberal' ? 'ليبرالية' : 'فاشية'} للإقرار`
                      }
                    />
                  </div>
                );
              })}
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
            {isPresident && (
              <p className="sh-legislative__note">المتبقي للمستشار: ورقتان</p>
            )}

            {!isPresident && fascistPolicies >= 5 && vetoRejected && (
              <p className="sh-legislative__note" style={{ color: '#f6bfb4' }}>
                رفض الرئيس طلب النقض — يجب إقرار إحدى الورقتين
              </p>
            )}

            <button
              type="button"
              className="sh-btn-primary sh-rim"
              disabled={selectedIndex === null || busy || cardsHidden}
              onClick={() => {
                if (selectedIndex !== null) onSubmitCard(selectedIndex);
              }}
            >
              {primaryLabel}
            </button>

            {vetoUnlocked && onProposeVeto && (
              <>
                <button
                  type="button"
                  className="sh-btn-danger sh-rim"
                  disabled={busy}
                  onClick={onProposeVeto}
                >
                  طلب النقض (استبعاد الورقتين)
                </button>
                <p className="sh-legislative__note">
                  {`يتطلب موافقة الرئيس ${presidentName}`}
                </p>
              </>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
