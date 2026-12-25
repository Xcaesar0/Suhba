import { useCallback, useEffect, useRef, useState } from 'react';
import { SecretHitlerTopBar } from '../../components/secret-hitler';
import { playCue } from '../../lib/feedback';
import {
  SH_BG_IMAGES,
  SH_MEDALLIONS,
  SH_POLICY_CARDS,
} from '../../lib/secretHitlerAssets';
import type { ShPolicy } from '../../lib/secretHitlerGame';

export interface SecretHitlerDrawThreeProps {
  cards: ShPolicy[];
  roundNumber: number;
  stateVersion: number;
  soundEnabled: boolean;
  initialDrawnCount?: number;
  autoAdvanceOnComplete?: boolean;
  onToggleSound: () => void;
  onOpenMenu: () => void;
  onComplete: () => void;
}

const TOTAL_SLOTS = 3;
const DEAL_ANIM_MS = 230;
const COMPLETE_PAUSE_MS = 450;

export function SecretHitlerDrawThree({
  cards,
  roundNumber,
  stateVersion,
  soundEnabled,
  initialDrawnCount = 0,
  autoAdvanceOnComplete = true,
  onToggleSound,
  onOpenMenu,
  onComplete,
}: SecretHitlerDrawThreeProps) {
  const clampedInitial = Math.min(TOTAL_SLOTS, Math.max(0, initialDrawnCount));
  const [drawnCount, setDrawnCount] = useState(clampedInitial);
  const [dealing, setDealing] = useState(false);
  const [justLandedIdx, setJustLandedIdx] = useState<number | null>(null);

  const dealingRef = useRef(false);
  const drawnCountRef = useRef(clampedInitial);
  const pointerStartRef = useRef<{
    x: number;
    y: number;
    triggered: boolean;
  } | null>(null);
  const dealTimerRef = useRef<number | null>(null);
  const completeTimerRef = useRef<number | null>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    if (dealTimerRef.current !== null) {
      window.clearTimeout(dealTimerRef.current);
      dealTimerRef.current = null;
    }
    if (completeTimerRef.current !== null) {
      window.clearTimeout(completeTimerRef.current);
      completeTimerRef.current = null;
    }
    dealingRef.current = false;
    drawnCountRef.current = clampedInitial;
    setDrawnCount(clampedInitial);
    setDealing(false);
    setJustLandedIdx(null);
  }, [stateVersion, clampedInitial]);

  useEffect(() => {
    return () => {
      if (dealTimerRef.current !== null) {
        window.clearTimeout(dealTimerRef.current);
      }
      if (completeTimerRef.current !== null) {
        window.clearTimeout(completeTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (drawnCount < TOTAL_SLOTS || !autoAdvanceOnComplete) return;
    completeTimerRef.current = window.setTimeout(() => {
      completeTimerRef.current = null;
      onCompleteRef.current();
    }, COMPLETE_PAUSE_MS);
    return () => {
      if (completeTimerRef.current !== null) {
        window.clearTimeout(completeTimerRef.current);
        completeTimerRef.current = null;
      }
    };
  }, [drawnCount, autoAdvanceOnComplete]);

  const dealNextCard = useCallback(() => {
    if (dealingRef.current || drawnCountRef.current >= TOTAL_SLOTS) return;
    dealingRef.current = true;
    setDealing(true);
    playCue('turn-advance');

    dealTimerRef.current = window.setTimeout(() => {
      dealTimerRef.current = null;
      const next = Math.min(TOTAL_SLOTS, drawnCountRef.current + 1);
      drawnCountRef.current = next;
      setDrawnCount(next);
      setJustLandedIdx(next - 1);
      setDealing(false);
      dealingRef.current = false;
    }, DEAL_ANIM_MS);
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dealingRef.current || drawnCountRef.current >= TOTAL_SLOTS) return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore synthetic events without active pointer id
    }
    pointerStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      triggered: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const start = pointerStartRef.current;
    if (!start || start.triggered) return;
    const deltaY = e.clientY - start.y;
    if (deltaY <= -36) {
      start.triggered = true;
      dealNextCard();
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const start = pointerStartRef.current;
    pointerStartRef.current = null;
    if (!start || start.triggered) return;
    const dist = Math.hypot(e.clientX - start.x, e.clientY - start.y);
    if (dist < 18) {
      dealNextCard();
    }
  };

  const handlePointerCancel = () => {
    pointerStartRef.current = null;
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      dealNextCard();
    }
  };

  const isDone = drawnCount >= TOTAL_SLOTS;
  const remainingLayers = Math.max(0, TOTAL_SLOTS - drawnCount);

  return (
    <div className="sh-root" dir="rtl">
      <div className="sh-bg" aria-hidden="true">
        <img
          src={SH_BG_IMAGES.woodDesk}
          alt=""
          className="sh-bg__img"
          draggable={false}
        />
        <div className="sh-draw3-vignette" />
      </div>

      <div className="sh-screen">
        <SecretHitlerTopBar
          phaseLabel={`الجولة ${roundNumber} • دور الرئيس`}
          soundEnabled={soundEnabled}
          onToggleSound={onToggleSound}
          onOpenMenu={onOpenMenu}
        />

        <main className="sh-draw3 sh-zone">
          <header className="sh-draw3__header">
            <h1 className="sh-draw3__title">اسحب 3 قوانين من رزمة المجلس</h1>
            <p className="sh-draw3__subtitle">تأكد أن لا أحد ينظر إلى شاشتك</p>
          </header>

          <div className="sh-draw3__center">
            <div className="sh-draw3__deck-area">
              <div className="sh-draw3__deck-glow" aria-hidden="true" />

              <div
                className={`sh-draw3__deck ${isDone ? 'sh-draw3__deck--empty' : ''}`.trim()}
                role="button"
                tabIndex={isDone ? -1 : 0}
                aria-disabled={isDone || dealing}
                aria-label={`سحب قانون من الرزمة (${drawnCount} من 3)`}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerCancel}
                onKeyDown={handleKeyDown}
              >
                {remainingLayers >= 3 && (
                  <div
                    className="sh-draw3__layer sh-draw3__layer--4 sh-rim"
                    aria-hidden="true"
                  >
                    <img
                      src={SH_POLICY_CARDS.back}
                      alt=""
                      className="sh-draw3__back-img"
                      draggable={false}
                    />
                  </div>
                )}
                {remainingLayers >= 2 && (
                  <div
                    className="sh-draw3__layer sh-draw3__layer--3 sh-rim"
                    aria-hidden="true"
                  >
                    <img
                      src={SH_POLICY_CARDS.back}
                      alt=""
                      className="sh-draw3__back-img"
                      draggable={false}
                    />
                  </div>
                )}
                {remainingLayers >= 1 && (
                  <div
                    className="sh-draw3__layer sh-draw3__layer--2 sh-rim"
                    aria-hidden="true"
                  >
                    <img
                      src={SH_POLICY_CARDS.back}
                      alt=""
                      className="sh-draw3__back-img"
                      draggable={false}
                    />
                  </div>
                )}

                <div
                  className={`sh-draw3__top-card sh-rim ${dealing ? 'sh-draw3__top-card--dealing' : ''}`.trim()}
                >
                  <img
                    src={SH_POLICY_CARDS.back}
                    alt=""
                    className="sh-draw3__back-img"
                    draggable={false}
                  />
                  <div className="sh-draw3__crest-plate sh-rim">
                    <img
                      src={SH_MEDALLIONS.sealCouncil}
                      alt=""
                      className="sh-draw3__seal"
                      draggable={false}
                    />
                    <span className="sh-draw3__crest-label">قانون سري</span>
                  </div>
                </div>
              </div>
            </div>

            <button
              type="button"
              className="sh-draw3__cue-pill sh-rim"
              disabled={isDone || dealing}
              onClick={dealNextCard}
            >
              <span className="sh-draw3__cue-arrow" aria-hidden="true">
                ↑
              </span>
              <span>
                {isDone ? 'اكتمل السحب، جارٍ العرض...' : 'اضغط أو اسحب للسحب'}
              </span>
              <bdi className="sh-draw3__cue-count" dir="ltr">
                {`(${drawnCount} / 3)`}
              </bdi>
            </button>
          </div>

          <section
            className="sh-draw3__slots"
            aria-label="القوانين المسحوبة"
          >
            {[0, 1, 2].map((idx) => {
              const face = cards[idx];
              const isFilled = idx < drawnCount && Boolean(face);
              const isJustLanded = justLandedIdx === idx;

              if (isFilled) {
                return (
                  <div
                    key={idx}
                    className={`sh-draw3__slot sh-draw3__slot--filled sh-rim ${isJustLanded ? 'sh-draw3__slot--landed' : ''}`.trim()}
                  >
                    <img
                      src={SH_POLICY_CARDS[face]}
                      alt={face === 'liberal' ? 'قانون ليبرالي' : 'قانون فاشي'}
                      className="sh-draw3__slot-img"
                      draggable={false}
                    />
                  </div>
                );
              }

              return (
                <div key={idx} className="sh-draw3__slot sh-draw3__slot--empty">
                  <svg
                    className="sh-draw3__slot-dash"
                    viewBox="0 0 108 162"
                    fill="none"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                  >
                    <defs>
                      <linearGradient
                        id={`sh-dash-grad-${idx}`}
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                      >
                        <stop offset="0%" stopColor="rgba(217, 180, 102, 0.56)" />
                        <stop offset="100%" stopColor="rgba(217, 180, 102, 0.22)" />
                      </linearGradient>
                    </defs>
                    <rect
                      x="1"
                      y="1"
                      width="106"
                      height="160"
                      rx="10"
                      stroke={`url(#sh-dash-grad-${idx})`}
                      strokeWidth="1.25"
                      strokeDasharray="6 5"
                    />
                  </svg>
                  <span className="sh-draw3__slot-num">{idx + 1}</span>
                  <span className="sh-draw3__slot-wait">بانتظار السحب...</span>
                </div>
              );
            })}
          </section>

          <footer className="sh-draw3__footer">
            تُعرض القوانين المسحوبة لك فقط قبل تمريرها للمستشار
          </footer>
        </main>
      </div>
    </div>
  );
}
