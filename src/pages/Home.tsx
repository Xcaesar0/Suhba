import { useEffect, useRef, useState, type FormEvent } from 'react';
import { PrimaryCTA } from '../components/PrimaryCTA';
import { PlayerAvatarImg } from '../components/PlayerAvatarImg';
import bellIcon from '../assets/icons/bell.svg';
import bellOffIcon from '../assets/icons/bell-off.svg';
import coinIcon from '../assets/icons/coin.svg';
import userIcon from '../assets/icons/user.svg';
import bookOpenIcon from '../assets/icons/book-open.svg';
import bookOpenGoldIcon from '../assets/icons/book-open-gold.svg';
import arrowLeftIcon from '../assets/icons/arrow-left-submit.svg';
import qrIcon from '../assets/icons/qr.svg';
import plusIcon from '../assets/icons/plus.svg';
import {
  FEATURED_COUP_GAME,
  FEATURED_SECRET_HITLER_GAME,
  FEATURED_SPY_GAME,
  getLatestAddedGameId,
} from '../data/games';
import spyIllustration from '../assets/images/spy-hero-v2.webp';
import { COUP_HERO_IMAGE } from '../lib/coupAssets';
import { SH_COVER_IMAGE } from '../lib/secretHitlerAssets';
import footerAmbientGlow from '../assets/images/footer-ambient-glow.svg';
import footerSheen from '../assets/images/footer-sheen.svg';
import coupFooterAmbientGlow from '../assets/images/coup-footer-ambient-glow.svg';
import coupFooterSheen from '../assets/images/coup-footer-sheen.svg';

import chevronLeftIcon from '../assets/icons/chevron-left-rtl.svg';
import declineXIcon from '../assets/icons/decline-x.svg';
import type { UnifiedNotificationItem } from '../lib/social';

export type HomeNotificationItem = UnifiedNotificationItem;

export interface HomeProps {
  username?: string;
  avatarUrl?: string | null;
  notifications?: HomeNotificationItem[];
  onSelectNotification?: (item: HomeNotificationItem) => void;
  onAcceptInvite?: (item: HomeNotificationItem) => void;
  onDeclineInvite?: (item: HomeNotificationItem) => void;
  onRespondFriendRequest?: (item: HomeNotificationItem, accept: boolean) => void;
  onViewAllNotifications?: () => void;
  onOpenAuth?: () => void;
  onOpenNotifications?: () => void;
  onOpenGuide?: (gameId: string) => void;
  onScanQR?: () => void;
  onJoinRoom?: (code: string) => void;
  onCreateRoom?: (gameId: string) => void;
  isBusy?: boolean;
}

interface GameSlide {
  id: string;
  title: string;
  subtitle?: string;
  image?: string;
  imageAlt?: string;
  guideLabel?: string;
  comingSoon?: boolean;
  addedOrder?: number;
}

const GAMES: GameSlide[] = [
  {
    id: FEATURED_SPY_GAME.id,
    title: FEATURED_SPY_GAME.title,
    subtitle: 'اكتشف من الجاسوس بينكم',
    image: spyIllustration,
    imageAlt: 'شخصيات لعبة الجاسوس',
    guideLabel: 'دليل لعبة الجاسوس',
    addedOrder: FEATURED_SPY_GAME.addedOrder,
  },
  {
    id: FEATURED_COUP_GAME.id,
    title: FEATURED_COUP_GAME.title,
    subtitle: 'اخدع منافسيك',
    image: COUP_HERO_IMAGE,
    imageAlt: 'شخصيات لعبة الانقلاب',
    guideLabel: 'دليل لعبة الانقلاب',
    addedOrder: FEATURED_COUP_GAME.addedOrder,
  },
  {
    id: FEATURED_SECRET_HITLER_GAME.id,
    title: FEATURED_SECRET_HITLER_GAME.title,
    subtitle: FEATURED_SECRET_HITLER_GAME.subtitle,
    image: SH_COVER_IMAGE,
    imageAlt: 'غلاف لعبة هتلر السري',
    guideLabel: 'دليل لعبة هتلر السري',
    addedOrder: FEATURED_SECRET_HITLER_GAME.addedOrder,
  },
];

const LATEST_GAME_ID = getLatestAddedGameId([
  FEATURED_SPY_GAME,
  FEATURED_COUP_GAME,
  FEATURED_SECRET_HITLER_GAME,
]);
const REAL_GAME_COUNT = GAMES.length;
const INITIAL_REAL_INDEX = Math.max(
  0,
  GAMES.findIndex((g) => g.id === LATEST_GAME_ID),
);
const VIRTUAL_GAMES = [
  ...GAMES.map((game) => ({ game, copy: 0 })),
  ...GAMES.map((game) => ({ game, copy: 1 })),
  ...GAMES.map((game) => ({ game, copy: 2 })),
];
const INITIAL_VIRTUAL_INDEX = REAL_GAME_COUNT + INITIAL_REAL_INDEX;

export function Home({
  username = 'زائر',
  avatarUrl,
  notifications = [],
  onSelectNotification,
  onAcceptInvite,
  onDeclineInvite,
  onRespondFriendRequest,
  onViewAllNotifications,
  onOpenAuth,
  onOpenNotifications,
  onOpenGuide,
  onScanQR,
  onJoinRoom,
  onCreateRoom,
  isBusy = false,
}: HomeProps) {
  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const previewNotifications = notifications.slice(0, 5);
  const [activeVirtualIndex, setActiveVirtualIndex] = useState(INITIAL_VIRTUAL_INDEX);
  const [roomCode, setRoomCode] = useState('');
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const notificationsRef = useRef<HTMLDivElement | null>(null);
  const sliderRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const activeVirtualRef = useRef(activeVirtualIndex);
  const settleTimerRef = useRef<number | null>(null);
  const isNormalizingRef = useRef(false);
  activeVirtualRef.current = activeVirtualIndex;

  const activeIndex =
    ((activeVirtualIndex % REAL_GAME_COUNT) + REAL_GAME_COUNT) % REAL_GAME_COUNT;

  useEffect(() => {
    if (!notificationsOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setNotificationsOpen(false);
    };
    const onPointerDown = (e: MouseEvent) => {
      if (
        notificationsRef.current &&
        !notificationsRef.current.contains(e.target as Node)
      ) {
        setNotificationsOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onPointerDown);
    };
  }, [notificationsOpen]);

  const activeGame = GAMES[activeIndex] ?? GAMES[0];
  const isComingSoonSelected = false;
  const isCodeComplete = roomCode.length === 6;

  const centerVirtualSlide = (vIdx: number) => {
    const slider = sliderRef.current;
    const card = cardRefs.current[vIdx];
    if (!slider || !card) return;
    const targetOffset =
      card.offsetLeft - (slider.clientWidth - card.offsetWidth) / 2;
    const prevSnap = slider.style.scrollSnapType;
    slider.style.scrollSnapType = 'none';
    slider.scrollLeft = targetOffset;
    requestAnimationFrame(() => {
      if (sliderRef.current) {
        sliderRef.current.style.scrollSnapType = prevSnap;
      }
      isNormalizingRef.current = false;
    });
  };

  // Keep the active card dead-center on mount and across viewport resizes
  useEffect(() => {
    const center = () => {
      centerVirtualSlide(activeVirtualRef.current);
    };

    const rafId = requestAnimationFrame(center);
    window.addEventListener('resize', center);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', center);
      if (settleTimerRef.current !== null) {
        window.clearTimeout(settleTimerRef.current);
      }
    };
  }, []);

  const normalizeVirtualLoop = () => {
    const vIdx = activeVirtualRef.current;
    if (vIdx >= REAL_GAME_COUNT && vIdx < REAL_GAME_COUNT * 2) return;
    const realIdx = ((vIdx % REAL_GAME_COUNT) + REAL_GAME_COUNT) % REAL_GAME_COUNT;
    const targetVirtual = REAL_GAME_COUNT + realIdx;
    isNormalizingRef.current = true;
    activeVirtualRef.current = targetVirtual;
    setActiveVirtualIndex(targetVirtual);
    centerVirtualSlide(targetVirtual);
  };

  const handleSliderScroll = () => {
    if (isNormalizingRef.current) return;
    const slider = sliderRef.current;
    if (!slider) return;
    const sliderCenter = slider.scrollLeft + slider.clientWidth / 2;
    let closestIdx = activeVirtualRef.current;
    let closestDist = Number.POSITIVE_INFINITY;

    cardRefs.current.forEach((card, idx) => {
      if (!card) return;
      const cardCenter = card.offsetLeft + card.offsetWidth / 2;
      const dist = Math.abs(cardCenter - sliderCenter);
      if (dist < closestDist) {
        closestDist = dist;
        closestIdx = idx;
      }
    });

    if (closestIdx !== activeVirtualRef.current) {
      activeVirtualRef.current = closestIdx;
      setActiveVirtualIndex(closestIdx);
    }

    if (settleTimerRef.current !== null) {
      window.clearTimeout(settleTimerRef.current);
    }
    settleTimerRef.current = window.setTimeout(() => {
      settleTimerRef.current = null;
      normalizeVirtualLoop();
    }, 140);
  };

  const scrollToVirtualSlide = (vIdx: number) => {
    const slider = sliderRef.current;
    const card = cardRefs.current[vIdx];
    if (!slider || !card) return;
    const targetOffset =
      card.offsetLeft - (slider.clientWidth - card.offsetWidth) / 2;
    slider.scrollTo({ left: targetOffset, behavior: 'smooth' });
    activeVirtualRef.current = vIdx;
    setActiveVirtualIndex(vIdx);
  };

  const scrollToSlide = (realIdx: number) => {
    scrollToVirtualSlide(REAL_GAME_COUNT + realIdx);
  };

  const handleCodeChange = (raw: string) => {
    const digitsOnly = raw.replace(/\D/g, '').slice(0, 6);
    setRoomCode(digitsOnly);
  };

  const handleJoinSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!isCodeComplete || isBusy) return;
    onJoinRoom?.(roomCode);
  };

  return (
    <div className="home-shell" dir="rtl">
      <main className="home-page">
        {/* Top Header Bar */}
        <header className="home-header">
          <button
            type="button"
            className="home-profile-trigger"
            onClick={() => onOpenAuth?.()}
            aria-label="تسجيل الدخول أو عرض الحساب"
          >
            <span className="home-avatar" aria-hidden="true">
              <PlayerAvatarImg
                src={avatarUrl}
                alt=""
                fallback={<img src={userIcon} alt="" width={24} height={24} />}
              />
            </span>
            <span className="home-user-info">
              <span className="home-username">{username}</span>
              <span className="home-level">المستوى 1</span>
            </span>
          </button>

          <div className="home-header-actions">
            <div className="home-coin-pill" aria-label="الرصيد 0">
              <span className="home-coin-wrap" aria-hidden="true">
                <img src={coinIcon} alt="" className="home-coin-img" />
              </span>
              <span className="home-coin-value">0</span>
            </div>

            <div className="home-notif-anchor" ref={notificationsRef}>
              <button
                type="button"
                className="home-bell-btn"
                onClick={() => {
                  setNotificationsOpen((prev) => !prev);
                  onOpenNotifications?.();
                }}
                aria-expanded={notificationsOpen}
                aria-label="الإشعارات"
                style={{ position: 'relative' }}
              >
                <img src={bellIcon} alt="" width={20} height={20} aria-hidden="true" />
                {unreadCount > 0 && (
                  <span
                    aria-hidden="true"
                    style={{
                      position: 'absolute',
                      top: 7,
                      right: 7,
                      width: 8,
                      height: 8,
                      borderRadius: '50%',
                      backgroundColor: '#34d399',
                      boxShadow: '0 0 8px rgba(52, 211, 153, 0.85)',
                    }}
                  />
                )}
              </button>

              {notificationsOpen && (
                <div
                  className="home-notif-popover rim-card"
                  role="dialog"
                  aria-label="الإشعارات"
                >
                  <div className="home-notif-popover__head">
                    <span className="home-notif-popover__title">الإشعارات</span>
                    {unreadCount > 0 && (
                      <span className="home-notif-popover__badge rim-emerald">
                        {unreadCount}
                      </span>
                    )}
                  </div>

                  {previewNotifications.length === 0 ? (
                    <div className="home-notif-popover__body">
                      <span className="home-notif-popover__icon rim-emerald" aria-hidden="true">
                        <img src={bellOffIcon} alt="" width={22} height={22} />
                      </span>
                      <p className="home-notif-popover__empty">لا توجد إشعارات حالياً</p>
                      <p className="home-notif-popover__hint">
                        ستظهر هنا دعوات الغرف وطلبات الصداقة الجديدة.
                      </p>
                    </div>
                  ) : (
                    <div className="home-notif-popover__list">
                      {previewNotifications.map((item, idx) => {
                        const isPendingInvite =
                          item.kind === 'room_invite' && item.isActionable;
                        const isPendingFriend =
                          item.kind === 'friend_request' && item.isActionable;
                        return (
                          <div key={item.id}>
                            {idx > 0 && (
                              <div className="home-notif-popover__divider" aria-hidden="true" />
                            )}
                            <div
                              className={`home-notif-row ${!item.isRead ? 'home-notif-row--unread' : ''}`}
                            >
                              <button
                                type="button"
                                className="home-notif-row__main"
                                onClick={() => {
                                  if (!isPendingInvite && !isPendingFriend) {
                                    setNotificationsOpen(false);
                                    onSelectNotification?.(item);
                                  }
                                }}
                              >
                                <span
                                  className={`home-notif-row__avatar ${!item.isRead ? 'home-notif-row__avatar--unread' : ''}`}
                                  aria-hidden="true"
                                >
                                  <PlayerAvatarImg
                                    src={item.avatarUrl}
                                    alt=""
                                    className="notif-avatar__img"
                                    fallback={<span>{item.initial}</span>}
                                  />
                                </span>

                                <span className="home-notif-row__copy">
                                  <span
                                    className={`home-notif-row__title ${!item.isRead ? 'home-notif-row__title--unread' : ''}`}
                                  >
                                    {item.title}
                                  </span>
                                  <span className="home-notif-row__time">
                                    {item.subtitle}
                                  </span>
                                </span>

                                {!item.isRead && (
                                  <span className="home-notif-row__dot" aria-hidden="true" />
                                )}
                              </button>

                              {isPendingInvite && (
                                <div className="home-notif-row__actions">
                                  <button
                                    type="button"
                                    className="notif-action-btn notif-action-btn--primary"
                                    onClick={() => {
                                      setNotificationsOpen(false);
                                      onAcceptInvite?.(item);
                                    }}
                                  >
                                    انضمام
                                  </button>
                                  <button
                                    type="button"
                                    className="notif-action-btn notif-action-btn--ghost rim-subtle"
                                    onClick={() => onDeclineInvite?.(item)}
                                  >
                                    تجاهل
                                  </button>
                                </div>
                              )}

                              {isPendingFriend && (
                                <div className="home-notif-row__actions">
                                  <button
                                    type="button"
                                    className="notif-action-btn notif-action-btn--primary"
                                    onClick={() => onRespondFriendRequest?.(item, true)}
                                  >
                                    قبول
                                  </button>
                                  <button
                                    type="button"
                                    className="notif-decline-icon-btn"
                                    aria-label="رفض طلب الصداقة"
                                    onClick={() => onRespondFriendRequest?.(item, false)}
                                  >
                                    <img src={declineXIcon} alt="" width={10} height={10} aria-hidden="true" />
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <div className="home-notif-popover__divider" aria-hidden="true" />
                  <button
                    type="button"
                    className="home-notif-popover__footer"
                    onClick={() => {
                      setNotificationsOpen(false);
                      onViewAllNotifications?.();
                    }}
                  >
                    <span>عرض كل الإشعارات</span>
                    <img src={chevronLeftIcon} alt="" width={13} height={13} aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main Content */}
        <div className="home-content">
          {/* Game Carousel Section */}
          <section className="home-selector" aria-label="اختر لعبتك">
            <div className="home-section-head">
              <h1 className="home-section-title">اختر لعبتك</h1>
            </div>

            <div
              ref={sliderRef}
              className="home-slider"
              dir="ltr"
              onScroll={handleSliderScroll}
            >
              <div className="home-slider__spacer" aria-hidden="true" />
              {VIRTUAL_GAMES.map(({ game, copy }, vIdx) => {
                const isActive = vIdx === activeVirtualIndex;
                const isCoupCard = game.id === 'coup';
                const isShCard = game.id === 'secret-hitler';
                const isLatest = game.id === LATEST_GAME_ID;
                const useGoldBook = isCoupCard || isShCard;
                return (
                  <div
                    key={`${copy}-${game.id}`}
                    ref={(el) => {
                      cardRefs.current[vIdx] = el;
                    }}
                    className={`game-card game-card--featured ${isCoupCard ? 'game-card--coup' : ''} ${isShCard ? 'game-card--secret-hitler' : ''} ${isActive ? 'game-card--active' : 'game-card--inactive'}`}
                    dir="rtl"
                    aria-hidden={copy !== 1 && !isActive ? true : undefined}
                    onClick={() => {
                      if (!isActive) scrollToVirtualSlide(vIdx);
                    }}
                  >
                    {isShCard ? (
                      <>
                        <span
                          className="game-card__sh-ambient-glow"
                          aria-hidden="true"
                        />
                        <span
                          className="game-card__sh-sheen"
                          aria-hidden="true"
                        />
                      </>
                    ) : (
                      <>
                        <img
                          src={isCoupCard ? coupFooterAmbientGlow : footerAmbientGlow}
                          alt=""
                          aria-hidden="true"
                          className="game-card__ambient-glow"
                        />
                        <img
                          src={isCoupCard ? coupFooterSheen : footerSheen}
                          alt=""
                          aria-hidden="true"
                          className="game-card__sheen"
                        />
                      </>
                    )}

                    <div
                      className={`game-card__stage ${isShCard ? 'game-card__stage--secret-hitler' : ''}`}
                    >
                      {isLatest && (
                        <span className="game-card__new-badge">أُضيفت حديثاً</span>
                      )}
                      <img
                        src={game.image ?? spyIllustration}
                        alt={game.imageAlt ?? `شخصيات لعبة ${game.title}`}
                        className={`game-card__illustration ${isShCard ? 'game-card__illustration--secret-hitler' : ''}`}
                        style={
                          isCoupCard || isShCard
                            ? { objectFit: 'cover', width: '100%', height: '100%' }
                            : undefined
                        }
                      />
                    </div>

                    <div className="game-card__footer">
                      <div className="game-card__title-group">
                        <h2 className="game-card__title">{game.title}</h2>
                        <p className="game-card__subtitle">
                          {isCoupCard ? (
                            <>
                              {game.subtitle} • <span dir="ltr">2–10</span> لاعبين
                            </>
                          ) : isShCard ? (
                            <>
                              {game.subtitle} • <span dir="ltr">5–10</span> لاعبين
                            </>
                          ) : (
                            game.subtitle
                          )}
                        </p>
                      </div>

                      <button
                        type="button"
                        className="game-card__guide-btn"
                        tabIndex={copy === 1 || isActive ? 0 : -1}
                        aria-label={game.guideLabel ?? `دليل لعبة ${game.title}`}
                        onClick={() => onOpenGuide?.(game.id)}
                      >
                        <img
                          src={useGoldBook ? bookOpenGoldIcon : bookOpenIcon}
                          alt=""
                          width={19}
                          height={19}
                          aria-hidden="true"
                        />
                      </button>
                    </div>
                    <span className="game-card__inner-rim" aria-hidden="true" />
                  </div>
                );
              })}
              <div className="home-slider__spacer" aria-hidden="true" />
            </div>

            <div className="home-pagination" role="tablist" aria-label="الألعاب">
              {GAMES.map((game, idx) => (
                <button
                  key={game.id}
                  type="button"
                  role="tab"
                  aria-selected={idx === activeIndex}
                  aria-label={game.title}
                  className={`home-dot ${idx === activeIndex ? 'home-dot--active' : ''}`}
                  onClick={() => scrollToSlide(idx)}
                />
              ))}
            </div>
          </section>

          {/* Join / Create Controls */}
          <section className="home-actions" aria-label="الانضمام أو إنشاء غرفة">
            <form className="home-code-bar" onSubmit={handleJoinSubmit}>
              <button
                type="button"
                className="home-qr-btn"
                onClick={() => onScanQR?.()}
                aria-label="مسح رمز QR"
              >
                <img src={qrIcon} alt="" width={22} height={22} aria-hidden="true" />
              </button>

              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                autoComplete="one-time-code"
                value={roomCode}
                onChange={(e) => handleCodeChange(e.target.value)}
                onPaste={(e) => {
                  const pasted = e.clipboardData.getData('text');
                  if (pasted) {
                    e.preventDefault();
                    handleCodeChange(pasted);
                  }
                }}
                placeholder="أدخل رمز الغرفة (6 أرقام)"
                aria-label="أدخل رمز الغرفة (6 أرقام)"
                dir={roomCode.length > 0 ? 'ltr' : 'rtl'}
                className={`home-code-input ${roomCode.length > 0 ? 'home-code-input--has-value' : ''}`}
              />

              <button
                type="submit"
                disabled={!isCodeComplete || isBusy}
                aria-busy={isBusy || undefined}
                aria-label="الانضمام للغرفة"
                className={`home-submit-btn ${isCodeComplete && !isBusy ? 'home-submit-btn--active' : ''}`}
              >
                <img
                  src={arrowLeftIcon}
                  alt=""
                  width={20}
                  height={20}
                  aria-hidden="true"
                  className="home-submit-icon"
                />
              </button>
            </form>

            <PrimaryCTA
              label={
                isComingSoonSelected
                  ? 'قريباً'
                  : isBusy
                    ? 'جارٍ...'
                    : 'إنشاء غرفة'
              }
              variant={isComingSoonSelected || isBusy ? 'waiting' : 'default'}
              disabled={isComingSoonSelected || isBusy}
              aria-busy={isBusy || undefined}
              className="suhba-cta--home"
              leadingIcon={
                !isComingSoonSelected && !isBusy ? (
                  <img
                    src={plusIcon}
                    alt=""
                    width={22}
                    height={22}
                    aria-hidden="true"
                    className="suhba-cta__plus-icon"
                  />
                ) : undefined
              }
              onClick={() => {
                if (isComingSoonSelected || isBusy) return;
                onCreateRoom?.(activeGame.id);
              }}
            />
          </section>
        </div>
      </main>
    </div>
  );
}

export default Home;
