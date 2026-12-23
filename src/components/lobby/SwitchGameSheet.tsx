import { useEffect, useState } from 'react';
import { COUP_HERO_IMAGE } from '../../lib/coupAssets';
import spyIllustration from '../../assets/images/spy-illustration.png';
import closeAuthIcon from '../../assets/icons/close-auth.svg';
import chevronLeftLobbyIcon from '../../assets/icons/chevron-left-lobby.svg';
import mafiaIcon from '../../assets/icons/game-mafia.svg';
import passwordIcon from '../../assets/icons/game-password.svg';
import whoamiIcon from '../../assets/icons/game-whoami.svg';
import '../../styles/coup.css';

export type PlayableGameId = 'spy' | 'coup';

export interface SwitchGameSheetProps {
  open: boolean;
  currentGameId: PlayableGameId;
  playerCount: number;
  onClose: () => void;
  onSelectGame: (gameId: PlayableGameId) => void;
}

const UPCOMING_GAMES_LIST = [
  { id: 'mafia', title: 'مافيا', icon: mafiaIcon },
  { id: 'password', title: 'كلمة السر', icon: passwordIcon },
  { id: 'whoami', title: 'مين أنا؟', icon: whoamiIcon },
];

export function SwitchGameSheet({
  open,
  currentGameId,
  playerCount,
  onClose,
  onSelectGame,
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
        </section>

        <div className="switch-game__hairline" aria-hidden="true" />

        {/* Upcoming Games — Dimmed & non-interactive */}
        <section className="switch-game__section" aria-label="قريباً في صحبة">
          <p className="switch-game__section-label">قريباً في صحبة</p>
          {UPCOMING_GAMES_LIST.map((game) => (
            <div
              key={game.id}
              className="switch-game__upcoming-row rim-subtle"
              aria-disabled="true"
            >
              <div className="switch-game__row-info">
                <div className="switch-game__upcoming-thumb rim-subtle" aria-hidden="true">
                  <img src={game.icon} alt="" width={20} height={20} />
                </div>
                <span className="switch-game__upcoming-name">{game.title}</span>
              </div>
              <span className="switch-game__soon-pill">قريباً</span>
            </div>
          ))}
        </section>

        <p className="switch-game__footer-hint">
          اضغط على أي لعبة لتبديلها فوراً في الغرفة
        </p>
      </div>
    </div>
  );
}

export default SwitchGameSheet;
