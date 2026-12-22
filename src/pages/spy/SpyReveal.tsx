import { useEffect, useState, type PointerEventHandler } from 'react';
import { PrimaryCTA } from '../../components/PrimaryCTA';
import { InGameSideMenu, type SideMenuPlayer } from '../../components/InGameSideMenu';
import type { SpyGameSettings } from '../../components/lobby/GameSettingsSheet';
import { Toast } from '../../components/Toast';
import { useWakeLock } from '../../hooks/useWakeLock';
import menuIcon from '../../assets/icons/menu.svg';
import soundLobbyIcon from '../../assets/icons/sound-lobby.svg';
import roleCitizenIcon from '../../assets/icons/role-citizen.svg';
import roleSpyIcon from '../../assets/icons/role-spy.svg';
import swipeUpIcon from '../../assets/icons/swipe-up.svg';

export type SpyRole = 'citizen' | 'spy';

export interface SpyRevealProps {
  role: SpyRole;
  isHost: boolean;
  category?: string;
  secretWord?: string;
  roomCode?: string;
  spiesCount?: number;
  sideMenuPlayers?: SideMenuPlayer[];
  liveSettings?: SpyGameSettings;
  onSaveSettings?: (settings: SpyGameSettings) => void;
  onKickPlayer?: (playerId: string) => Promise<{ ok: boolean; error?: string }> | void;
  liveReadyCount?: number;
  liveTotalCount?: number;
  isReadyOverride?: boolean;
  allPlayersReadyOverride?: boolean;
  onPlayerReadyOverride?: () => Promise<{ ok: boolean; error?: string }> | void;
  onReadyForQuestions: () => void;
  onLeaveRoom: () => void;
  onBackToLobby: () => void;
}

export function SpyReveal({
  role,
  isHost,
  category = 'مشاهير',
  secretWord = 'محمد صلاح',
  roomCode = '482 910',
  spiesCount = 1,
  sideMenuPlayers,
  liveSettings,
  onSaveSettings,
  onKickPlayer,
  liveReadyCount,
  liveTotalCount,
  isReadyOverride,
  allPlayersReadyOverride,
  onPlayerReadyOverride,
  onReadyForQuestions,
  onLeaveRoom,
  onBackToLobby,
}: SpyRevealProps) {
  useWakeLock();
  const isSpy = role === 'spy';
  const [dragOffset, setDragOffset] = useState(0);
  const [dragStartY, setDragStartY] = useState<number | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const [playerReady, setPlayerReady] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const isPlayerReady = isReadyOverride ?? playerReady;
  const hostCanStart = allPlayersReadyOverride ?? true;
  const hasLiveProgress =
    typeof liveReadyCount === 'number' && typeof liveTotalCount === 'number';

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menuOpen]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 2000);
  };

  const handlePointerDown: PointerEventHandler<HTMLButtonElement> = (e) => {
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore if capture is unavailable
    }
    setDragStartY(e.clientY);
    setDragOffset(0);
  };

  const handlePointerMove: PointerEventHandler<HTMLButtonElement> = (e) => {
    if (dragStartY === null) return;
    const rawDelta = e.clientY - dragStartY;
    const maxLift = Math.round(e.currentTarget.offsetHeight * 0.65);
    const clampedUp = Math.min(0, Math.max(-maxLift, rawDelta));
    setDragOffset(clampedUp);
  };

  const handlePointerRelease = () => {
    if (dragStartY === null && dragOffset === 0) return;
    setDragStartY(null);
    setDragOffset(0);
  };

  const isDragging = dragStartY !== null;
  const isPeeking = dragOffset < -24;
  const curtainTranslate = `translateY(${dragOffset}px)`;

  return (
    <div className="spy-shell" dir="rtl">
      <div className="spy-page">
        {/* Top Bar */}
        <header className="spy-topbar">
          <button
            type="button"
            className="lobby-icon-btn rim-button"
            onClick={() => setMenuOpen(true)}
            aria-label="فتح القائمة الجانبية"
          >
            <img src={menuIcon} alt="" width={17} height={17} aria-hidden="true" />
          </button>

          <h1 className="spy-topbar__title">كشف الدور</h1>

          <button
            type="button"
            className={`lobby-icon-btn rim-button ${!soundEnabled ? 'lobby-icon-btn--muted' : ''}`}
            onClick={() => setSoundEnabled((prev) => !prev)}
            aria-label={soundEnabled ? 'كتم الصوت' : 'تشغيل الصوت'}
          >
            <img src={soundLobbyIcon} alt="" width={17} height={17} aria-hidden="true" />
          </button>
        </header>

        {/* Reveal Curtain Stage */}
        <main className="reveal-stage-wrap">
          <div className={`reveal-stage ${isSpy ? 'reveal-stage--spy' : 'reveal-stage--citizen'}`}>
            <span
              className={`reveal-glow ${isSpy ? 'reveal-glow--spy' : 'reveal-glow--citizen'}`}
              aria-hidden="true"
            />

            {/* Revealed Role Card Underneath */}
            <div className="reveal-card">
              <span
                className={`reveal-emblem ${isSpy ? 'reveal-emblem--spy' : 'reveal-emblem--citizen rim-emerald'}`}
                aria-hidden="true"
              >
                <img
                  src={isSpy ? roleSpyIcon : roleCitizenIcon}
                  alt=""
                  width={24}
                  height={24}
                />
              </span>

              {isSpy ? (
                <>
                  <h2 className="reveal-role-title reveal-role-title--spy">
                    أنت الجاسوس!
                  </h2>
                  <span className="reveal-category-pill reveal-category-pill--spy">
                    التصنيف: {category}
                  </span>
                  <p className="reveal-hint">
                    حاول معرفة الكلمة السرية من أسئلة وأجوبة الباقين.
                  </p>
                </>
              ) : (
                <>
                  <span className="reveal-category-pill reveal-category-pill--citizen rim-emerald">
                    التصنيف: {category}
                  </span>
                  <p className="reveal-role-label">أنت مواطن</p>
                  <h2 className="reveal-secret-word">{secretWord}</h2>
                  <p className="reveal-hint">
                    أفلت الستارة أو أخفِ شاشتك قبل أن ينظر أحد.
                  </p>
                </>
              )}
            </div>

            {/* Tactile Press-and-Drag-Up Curtain (Hold to Peek, Release to Snap Closed) */}
            <button
              type="button"
              className={`reveal-curtain rim-card ${isDragging ? 'reveal-curtain--dragging' : ''}`}
              style={{ transform: curtainTranslate }}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerRelease}
              onPointerCancel={handlePointerRelease}
              onLostPointerCapture={handlePointerRelease}
              aria-label="اسحب للأعلى مع الاستمرار لكشف دورك"
            >
              <span className="reveal-curtain__top-notch" aria-hidden="true" />
              <div className="reveal-curtain__prompt">
                {!isPeeking && (
                  <img
                    src={swipeUpIcon}
                    alt=""
                    width={20}
                    height={20}
                    aria-hidden="true"
                  />
                )}
                <span>
                  {isPeeking
                    ? 'أفلت للإخفاء'
                    : 'اسحب للأعلى مع الاستمرار لكشف دورك'}
                </span>
              </div>
              <span className="reveal-curtain__grip" aria-hidden="true">
                <span className="reveal-curtain__grip-bar" />
                <span className="reveal-curtain__grip-bar reveal-curtain__grip-bar--short" />
              </span>
            </button>
          </div>
        </main>

        {/* Bottom CTA Footer */}
        <footer className="spy-footer">
          <div className="spy-footer__inner">
            {isHost ? (
              <>
                <PrimaryCTA
                  label={
                    hostCanStart
                      ? 'بدء جولة الأسئلة'
                      : hasLiveProgress
                        ? `في انتظار جاهزية الجميع (${liveReadyCount}/${liveTotalCount})`
                        : 'في انتظار جاهزية الجميع...'
                  }
                  variant={hostCanStart ? 'default' : 'waiting'}
                  onClick={() => {
                    if (hostCanStart) onReadyForQuestions();
                  }}
                />
                {!hostCanStart && hasLiveProgress && (
                  <button
                    type="button"
                    className="vote-host-override rim-button"
                    onClick={onReadyForQuestions}
                  >
                    تخطي والبدء الآن
                  </button>
                )}
              </>
            ) : (
              <PrimaryCTA
                label={isPlayerReady ? 'بانتظار بدء جولة الأسئلة...' : 'جاهز للأسئلة'}
                variant={isPlayerReady ? 'waiting' : 'default'}
                onClick={() => {
                  if (isPlayerReady) return;
                  if (onPlayerReadyOverride) {
                    void (async () => {
                      const res = await onPlayerReadyOverride();
                      if (res && !res.ok) {
                        showToast(res.error || 'تعذر تسجيل الجاهزية، حاول مرة أخرى');
                      }
                    })();
                  } else {
                    setPlayerReady(true);
                  }
                }}
              />
            )}
          </div>
        </footer>
      </div>

      {/* In-Game Side Menu Overlay */}
      {menuOpen && (
        <div
          className="auth-backdrop spy-menu-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMenuOpen(false);
          }}
        >
          <InGameSideMenu
            role={isHost ? 'host' : 'player'}
            gameName="الجاسوس"
            gameSummary={`${category} • ${spiesCount} ${spiesCount === 1 ? 'جاسوس' : 'جواسيس'} • بدون مؤقت`}
            roomCode={roomCode}
            players={sideMenuPlayers}
            liveSettings={liveSettings}
            onSaveSettings={(next) => {
              onSaveSettings?.(next);
              showToast('تم حفظ الإعدادات');
            }}
            onKickPlayer={async (playerId) => {
              const res = await onKickPlayer?.(playerId);
              if (res && !res.ok) {
                showToast(res.error || 'تعذر طرد اللاعب، حاول مرة أخرى');
                return;
              }
              showToast('تم طرد اللاعب');
            }}
            soundEnabled={soundEnabled}
            onToggleSound={setSoundEnabled}
            onClose={() => setMenuOpen(false)}
            onCopyCode={async () => {
              try {
                await navigator.clipboard.writeText(roomCode.replace(/\s+/g, ''));
              } catch {
                // ignore
              }
              showToast('تم نسخ الرمز');
            }}
            onBackToLobby={() => {
              setMenuOpen(false);
              onBackToLobby();
            }}
            onEndRound={() => {
              setMenuOpen(false);
              onBackToLobby();
            }}
            onLeaveRoom={() => {
              setMenuOpen(false);
              onLeaveRoom();
            }}
          />
        </div>
      )}

      {toastMessage && (
        <div className="lobby-toast-wrap">
          <Toast type="success" message={toastMessage} />
        </div>
      )}
    </div>
  );
}

export default SpyReveal;
