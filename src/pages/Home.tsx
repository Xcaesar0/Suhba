import { useEffect, useRef, useState, type FormEvent } from 'react';
import { PrimaryCTA } from '../components/PrimaryCTA';
import bellIcon from '../assets/icons/bell.svg';
import bellOffIcon from '../assets/icons/bell-off.svg';
import coinIcon from '../assets/icons/coin.svg';
import userIcon from '../assets/icons/user.svg';
import lockIcon from '../assets/icons/lock.svg';
import bookOpenIcon from '../assets/icons/book-open.svg';
import arrowLeftIcon from '../assets/icons/arrow-left-submit.svg';
import qrIcon from '../assets/icons/qr.svg';
import plusIcon from '../assets/icons/plus.svg';
import spyIllustration from '../assets/images/spy-illustration.png';
import footerAmbientGlow from '../assets/images/footer-ambient-glow.svg';
import footerSheen from '../assets/images/footer-sheen.svg';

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
  comingSoon?: boolean;
}

const GAMES: GameSlide[] = [
  {
    id: 'upcoming-1',
    title: 'قريباً',
    comingSoon: true,
  },
  {
    id: 'spy',
    title: 'الجاسوس',
    subtitle: 'اكتشف من الجاسوس بينكم',
  },
  {
    id: 'whoami',
    title: 'من أنا؟',
    comingSoon: true,
  },
];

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
  const [activeIndex, setActiveIndex] = useState(1);
  const [roomCode, setRoomCode] = useState('');
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const notificationsRef = useRef<HTMLDivElement | null>(null);
  const sliderRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const activeIndexRef = useRef(activeIndex);
  activeIndexRef.current = activeIndex;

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

  const activeGame = GAMES[activeIndex] ?? GAMES[1];
  const isComingSoonSelected = Boolean(activeGame.comingSoon);
  const isCodeComplete = roomCode.length === 6;

  // Keep the active card dead-center on mount and across viewport resizes
  useEffect(() => {
    const center = () => {
      const slider = sliderRef.current;
      const card = cardRefs.current[activeIndexRef.current];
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
      });
    };

    const rafId = requestAnimationFrame(center);
    window.addEventListener('resize', center);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', center);
    };
  }, []);

  const handleSliderScroll = () => {
    const slider = sliderRef.current;
    if (!slider) return;
    const sliderCenter = slider.scrollLeft + slider.clientWidth / 2;
    let closestIdx = activeIndex;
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

    if (closestIdx !== activeIndex) {
      setActiveIndex(closestIdx);
    }
  };

  const scrollToSlide = (idx: number) => {
    const slider = sliderRef.current;
    const card = cardRefs.current[idx];
    if (!slider || !card) return;
    const targetOffset =
      card.offsetLeft - (slider.clientWidth - card.offsetWidth) / 2;
    slider.scrollTo({ left: targetOffset, behavior: 'smooth' });
    setActiveIndex(idx);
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
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt=""
                  referrerPolicy="no-referrer"
                  style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }}
                />
              ) : (
                <img src={userIcon} alt="" width={24} height={24} />
              )}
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
                    <div
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 8,
                        padding: '10px 12px 10px',
                        maxHeight: 320,
                        overflowY: 'auto',
                      }}
                    >
                      {previewNotifications.map((item) => {
                        const isPendingInvite =
                          item.kind === 'room_invite' && item.isActionable;
                        const isPendingFriend =
                          item.kind === 'friend_request' && item.isActionable;
                        return (
                          <div
                            key={item.id}
                            className={!item.isRead ? 'rim-emerald' : 'rim-subtle'}
                            style={{
                              width: '100%',
                              padding: '10px 12px',
                              borderRadius: 14,
                              background: !item.isRead
                                ? 'linear-gradient(180deg, rgba(17, 32, 26, 0.96) 0%, rgba(11, 19, 16, 0.98) 100%)'
                                : 'rgba(255, 255, 255, 0.03)',
                              textAlign: 'right',
                              display: 'flex',
                              flexDirection: 'column',
                              gap: 8,
                            }}
                          >
                            <button
                              type="button"
                              onClick={() => {
                                if (!isPendingInvite && !isPendingFriend) {
                                  setNotificationsOpen(false);
                                  onSelectNotification?.(item);
                                }
                              }}
                              style={{
                                width: '100%',
                                background: 'transparent',
                                padding: 0,
                                textAlign: 'right',
                                display: 'flex',
                                alignItems: 'flex-start',
                                justifyContent: 'space-between',
                                gap: 8,
                                cursor: isPendingInvite || isPendingFriend ? 'default' : 'pointer',
                              }}
                            >
                              <div style={{ display: 'flex', flexDirection: 'column', gap: 2, flex: 1, minWidth: 0 }}>
                                <span
                                  style={{
                                    color: !item.isRead ? '#ffffff' : '#d1d5db',
                                    fontSize: 12,
                                    fontWeight: !item.isRead ? 700 : 500,
                                    lineHeight: 1.45,
                                  }}
                                >
                                  {item.title}
                                </span>
                                <span style={{ color: !item.isRead ? '#8ab5a2' : '#7b828d', fontSize: 10.5 }}>
                                  {item.subtitle}
                                </span>
                              </div>
                              {!item.isRead && (
                                <span
                                  aria-hidden="true"
                                  style={{
                                    width: 7,
                                    height: 7,
                                    marginTop: 5,
                                    borderRadius: '50%',
                                    backgroundColor: '#34d399',
                                    boxShadow: '0 0 8px rgba(52, 211, 153, 0.85)',
                                    flexShrink: 0,
                                  }}
                                />
                              )}
                            </button>

                            {isPendingInvite && (
                              <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-start' }}>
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
                              <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-start', alignItems: 'center' }}>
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
                        );
                      })}
                    </div>
                  )}

                  <div className="vote-hairline" aria-hidden="true" />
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
              {GAMES.map((game, idx) => {
                const isActive = idx === activeIndex;
                if (game.comingSoon) {
                  return (
                    <div
                      key={game.id}
                      ref={(el) => {
                        cardRefs.current[idx] = el;
                      }}
                      className={`game-card game-card--soon ${isActive ? 'game-card--active' : 'game-card--inactive'}`}
                      dir="rtl"
                      onClick={() => scrollToSlide(idx)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          scrollToSlide(idx);
                        }
                      }}
                    >
                      <div className="game-card__soon-top">
                        <span className="game-card__soon-badge">قريباً</span>
                      </div>
                      <div className="game-card__soon-art">
                        <span className="game-card__lock-tile" aria-hidden="true">
                          <img src={lockIcon} alt="" width={32} height={32} />
                        </span>
                      </div>
                      <p className="game-card__soon-title">{game.title}</p>
                    </div>
                  );
                }

                return (
                  <div
                    key={game.id}
                    ref={(el) => {
                      cardRefs.current[idx] = el;
                    }}
                    className={`game-card game-card--featured ${isActive ? 'game-card--active' : 'game-card--inactive'}`}
                    dir="rtl"
                    onClick={() => {
                      if (!isActive) scrollToSlide(idx);
                    }}
                  >
                    <img
                      src={footerAmbientGlow}
                      alt=""
                      aria-hidden="true"
                      className="game-card__ambient-glow"
                    />
                    <img
                      src={footerSheen}
                      alt=""
                      aria-hidden="true"
                      className="game-card__sheen"
                    />

                    <div className="game-card__stage">
                      <img
                        src={spyIllustration}
                        alt="شخصيات لعبة الجاسوس"
                        className="game-card__illustration"
                      />
                    </div>

                    <div className="game-card__footer">
                      <div className="game-card__title-group">
                        <h2 className="game-card__title">{game.title}</h2>
                        <p className="game-card__subtitle">{game.subtitle}</p>
                      </div>

                      <button
                        type="button"
                        className="game-card__guide-btn"
                        aria-label="دليل لعبة الجاسوس"
                        onClick={() => onOpenGuide?.(game.id)}
                      >
                        <img
                          src={bookOpenIcon}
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
