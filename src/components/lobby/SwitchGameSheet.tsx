import { useEffect, useState } from 'react';
import { COUP_HERO_IMAGE } from '../../lib/coupAssets';
import spyIllustration from '../../assets/images/spy-hero-v2.webp';
import hubSecretHitlerIcon from '../../assets/images/hub-secret-hitler-icon.webp';
import closeAuthIcon from '../../assets/icons/close-auth.svg';
import chevronLeftLobbyIcon from '../../assets/icons/chevron-left-lobby.svg';

export type PlayableGameId = 'spy' | 'coup' | 'secret-hitler';

export interface SwitchGameSheetProps {
  open: boolean;
  currentGameId: PlayableGameId;
  playerCount: number;
  onClose: () => void;
  onSelectGame: (gameId: PlayableGameId) => void;
  onOpenGuide?: (gameId: PlayableGameId) => void;
}

export function SwitchGameSheet({
  open,
  currentGameId,
  playerCount,
  onClose,
  onSelectGame,
  onOpenGuide,
}: SwitchGameSheetProps) {
  const [isClosing, setIsClosing] = useState(false);

  useEffect(() => {
    if (!open) return;
    setIsClosing(false);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') requestClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  if (!open) return null;

  const requestClose = () => {
    if (isClosing) return;
    setIsClosing(true);
    setTimeout(() => {
      setIsClosing(false);
      onClose();
    }, 180);
  };

  const handlePick = (gameId: PlayableGameId) => {
    if (gameId !== currentGameId) {
      onSelectGame(gameId);
    }
    requestClose();
  };

  return (
    <div
      className={`auth-backdrop switch-game-backdrop ${isClosing ? 'auth-backdrop--closing' : ''}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) requestClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="تغيير اللعبة"
      dir="rtl"
    >
      <div
        className={`switch-game-sheet rim-card ${isClosing ? 'auth-sheet--closing' : ''}`}
      >
        <div className="auth-sheet__handle-wrap" aria-hidden="true">
          <span className="auth-sheet__handle" />
        </div>

        <header className="switch-game__header">
          <div className="switch-game__title-group">
            <h2 className="switch-game__title">تغيير اللعبة</h2>
            <p className="switch-game__subtitle">
              عدد اللاعبين في الغرفة الآن:{' '}
              <span dir="ltr">{playerCount}</span>
            </p>
          </div>
          <button
            type="button"
            className="auth-icon-btn rim-button"
            onClick={requestClose}
            aria-label="إغلاق"
          >
            <img src={closeAuthIcon} alt="" width={16} height={16} aria-hidden="true" />
          </button>
        </header>

        {/* Playable Games — Always allow switching regardless of player count (182:1021) */}
        <section className="switch-game__section" aria-label="متاح الآن">
          <p className="switch-game__section-label switch-game__section-label--live">
            متاح الآن
          </p>

          <button
            type="button"
            className={`switch-game__row ${
              currentGameId === 'coup'
                ? 'switch-game__row--active rim-emerald'
                : 'switch-game__row--idle rim-button'
            }`}
            onClick={() => handlePick('coup')}
            aria-pressed={currentGameId === 'coup'}
          >
            <div className="switch-game__row-info">
              <div
                className={`switch-game__thumb ${
                  currentGameId === 'coup' ? 'rim-emerald' : 'rim-button'
                }`}
              >
                <img src={COUP_HERO_IMAGE} alt="" className="switch-game__thumb-img" />
              </div>
              <div className="switch-game__copy">
                <span className="switch-game__name">الانقلاب</span>
                <span
                  className={`switch-game__meta ${
                    currentGameId === 'coup' ? 'switch-game__meta--active' : ''
                  }`}
                >
                  <span dir="ltr">2–10</span> لاعبين • خداع واستراتيجية
                </span>
              </div>
            </div>

            {currentGameId === 'coup' ? (
              <span className="switch-game__current-badge rim-emerald">الحالية ✓</span>
            ) : (
              <span className="switch-game__pick">
                <span>اختيار</span>
                <img
                  src={chevronLeftLobbyIcon}
                  alt=""
                  width={13}
                  height={13}
                  aria-hidden="true"
                />
              </span>
            )}
          </button>

          <button
            type="button"
            className={`switch-game__row ${
              currentGameId === 'spy'
                ? 'switch-game__row--active rim-emerald'
                : 'switch-game__row--idle rim-button'
            }`}
            onClick={() => handlePick('spy')}
            aria-pressed={currentGameId === 'spy'}
          >
            <div className="switch-game__row-info">
              <div
                className={`switch-game__thumb ${
                  currentGameId === 'spy' ? 'rim-emerald' : 'rim-button'
                }`}
              >
                <img src={spyIllustration} alt="" className="switch-game__thumb-img" />
              </div>
              <div className="switch-game__copy">
                <span className="switch-game__name">الجاسوس</span>
                <span
                  className={`switch-game__meta ${
                    currentGameId === 'spy' ? 'switch-game__meta--active' : ''
                  }`}
                >
                  <span dir="ltr">3+</span> لاعبين • استنتاج وأسئلة
                </span>
              </div>
            </div>

            {currentGameId === 'spy' ? (
              <span className="switch-game__current-badge rim-emerald">الحالية ✓</span>
            ) : (
              <span className="switch-game__pick">
                <span>اختيار</span>
                <img
                  src={chevronLeftLobbyIcon}
                  alt=""
                  width={13}
                  height={13}
                  aria-hidden="true"
                />
              </span>
            )}
          </button>

          <div
            className={`switch-game__row switch-game__row--composite ${
              currentGameId === 'secret-hitler'
                ? 'switch-game__row--sh-active'
                : 'switch-game__row--idle rim-button'
            }`}
          >
            <button
              type="button"
              className="switch-game__row-main"
              onClick={() => handlePick('secret-hitler')}
              aria-pressed={currentGameId === 'secret-hitler'}
            >
              <div className="switch-game__row-info">
                <div
                  className={`switch-game__thumb switch-game__thumb--sh ${
                    currentGameId === 'secret-hitler' ? 'rim-sh' : 'rim-button'
                  }`}
                >
                  <img
                    src={hubSecretHitlerIcon}
                    alt=""
                    className="switch-game__thumb-img switch-game__thumb-img--contain"
                  />
                </div>
                <div className="switch-game__copy">
                  <span className="switch-game__name">هتلر السري</span>
                  <span
                    className={`switch-game__meta ${
                      currentGameId === 'secret-hitler' ? 'switch-game__meta--sh-active' : ''
                    }`}
                  >
                    <span dir="ltr">5–10</span> لاعبين • خداع واستنتاج
                  </span>
                </div>
              </div>

              {currentGameId === 'secret-hitler' ? (
                <span className="switch-game__current-badge switch-game__current-badge--sh">
                  الحالية ✓
                </span>
              ) : (
                <span className="switch-game__pick">
                  <span>اختيار</span>
                  <img
                    src={chevronLeftLobbyIcon}
                    alt=""
                    width={13}
                    height={13}
                    aria-hidden="true"
                  />
                </span>
              )}
            </button>

            <a
              href="/games/secret-hitler"
              className="switch-game__guide-btn rim-button"
              aria-label="قواعد هتلر السري"
              onClick={(e) => {
                if (onOpenGuide) {
                  e.preventDefault();
                  onOpenGuide('secret-hitler');
                  requestClose();
                }
              }}
            >
              ؟
            </a>
          </div>
        </section>

        <p className="switch-game__footer-hint">
          اضغط على أي لعبة لتبديلها فوراً في الغرفة
        </p>
      </div>
    </div>
  );
}

export default SwitchGameSheet;
