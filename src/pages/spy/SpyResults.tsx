import { useEffect, useState } from 'react';
import { PrimaryCTA } from '../../components/PrimaryCTA';
import { PlayerAvatarImg } from '../../components/PlayerAvatarImg';
import { InGameSideMenu, type SideMenuPlayer } from '../../components/InGameSideMenu';
import { Toast } from '../../components/Toast';
import { useToast } from '../../hooks/useToast';
import { isSoundEnabled, setSoundEnabledPref } from '../../lib/preferences';
import { formatSpiesCount } from '../../lib/arabic';
import { playCue } from '../../lib/feedback';
import menuIcon from '../../assets/icons/menu.svg';
import soundLobbyIcon from '../../assets/icons/sound-lobby.svg';
import shieldWinIcon from '../../assets/icons/shield-win.svg';
import roleSpyIcon from '../../assets/icons/role-spy.svg';

export type SpyWinner = 'citizens' | 'spy';

export interface SummaryPlayer {
  id: string;
  name: string;
  initial: string;
  avatarUrl?: string | null;
  isSpy: boolean;
  isEliminated?: boolean;
}

export interface SpyResultsProps {
  winner: SpyWinner;
  isHost: boolean;
  category?: string;
  secretWord?: string;
  spyName?: string;
  winReason?: string | null;
  livePlayers?: SummaryPlayer[];
  roomCode?: string;
  spiesCount?: number;
  sideMenuPlayers?: SideMenuPlayer[];
  currentUserId?: string;
  friendIds?: string[];
  isGuest?: boolean;
  onAddFriend?: (playerId: string, playerName: string) => Promise<{ ok: boolean; error?: string }> | void;
  onKickPlayer?: (playerId: string) => Promise<{ ok: boolean; error?: string }> | void;
  onNewRound: () => Promise<{ ok: boolean; error?: string }> | void;
  onBackToLobby: () => void;
  onLeaveRoom: () => void;
}

const SUMMARY_PLAYERS: SummaryPlayer[] = [
  { id: 'saad', name: 'سعد', initial: 'س', isSpy: false },
  { id: 'fahad', name: 'فهد', initial: 'ف', isSpy: false },
  { id: 'noura', name: 'نورة', initial: 'ن', isSpy: false },
  { id: 'khalid', name: 'خالد', initial: 'خ', isSpy: true },
];

export function SpyResults({
  winner,
  isHost,
  category = 'مشاهير',
  secretWord = 'محمد صلاح',
  spyName = 'خالد',
  winReason,
  livePlayers,
  roomCode = '482 910',
  spiesCount = 1,
  sideMenuPlayers,
  currentUserId,
  friendIds,
  isGuest,
  onAddFriend,
  onKickPlayer,
  onNewRound,
  onBackToLobby,
  onLeaveRoom,
}: SpyResultsProps) {
  const isCitizensWin = winner === 'citizens';
  const displayedPlayers = livePlayers && livePlayers.length > 0 ? livePlayers : SUMMARY_PLAYERS;
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => isSoundEnabled());
  const [menuOpen, setMenuOpen] = useState(false);
  const [startingRound, setStartingRound] = useState(false);
  const { toast, showToast } = useToast(2200);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menuOpen]);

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

          <h1 className="spy-topbar__title">النتائج</h1>

          <button
            type="button"
            className={`lobby-icon-btn rim-button ${!soundEnabled ? 'lobby-icon-btn--muted' : ''}`}
            onClick={() => {
              setSoundEnabled((prev) => {
                const next = !prev;
                setSoundEnabledPref(next);
                playCue(next ? 'toggle-on' : 'toggle-off', { skipSoundGate: next });
                return next;
              });
            }}
            aria-label={soundEnabled ? 'كتم الصوت' : 'تشغيل الصوت'}
          >
            <img src={soundLobbyIcon} alt="" width={17} height={17} aria-hidden="true" />
          </button>
        </header>

        {/* Results Content */}
        <main className="results-content">
          <div className="results-hero">
            <span
              className={`results-ambient-glow ${
                isCitizensWin ? 'results-ambient-glow--citizens' : 'results-ambient-glow--spy'
              }`}
              aria-hidden="true"
            />

            <div
              className={`results-badge ${
                isCitizensWin ? 'results-badge--citizens rim-emerald' : 'results-badge--spy'
              }`}
              aria-hidden="true"
            >
              <img
                src={isCitizensWin ? shieldWinIcon : roleSpyIcon}
                alt=""
                width={26}
                height={26}
              />
            </div>

            <h2 className="results-headline">
              {isCitizensWin ? 'فاز المواطنون!' : 'فاز الجاسوس!'}
            </h2>
            <p
              className={`results-reason ${
                isCitizensWin ? 'results-reason--citizens' : 'results-reason--spy'
              }`}
            >
              {winReason ||
                (isCitizensWin
                  ? 'تم كشف جميع الجواسيس وفشل التخمين الأخير'
                  : 'نجح الجاسوس في تخمين الكلمة السرية الصحيحة!')}
            </p>
          </div>

          {/* Round Recap Strip */}
          <section className="results-recap rim-card" aria-label="ملخص الجولة">
            <div className="results-recap__col">
              <span className="results-recap__label">التصنيف</span>
              <span className="results-recap__value">{category}</span>
            </div>
            <span className="results-recap__divider" aria-hidden="true" />
            <div className="results-recap__col">
              <span className="results-recap__label">الكلمة السرية</span>
              <span className="results-recap__value results-recap__value--emerald">
                {secretWord}
              </span>
            </div>
            <span className="results-recap__divider" aria-hidden="true" />
            <div className="results-recap__col">
              <span className="results-recap__label">الجاسوس</span>
              <span className="results-recap__value results-recap__value--coral">
                {spyName}
              </span>
            </div>
          </section>

          {/* Player Role Summary */}
          <section className="results-players" aria-label="أدوار اللاعبين">
            <h3 className="results-section-label">أدوار اللاعبين</h3>
            <div className="results-players__list">
              {displayedPlayers.map((player, idx) => (
                <div key={player.id} className="results-player-wrap">
                  <div className="results-player-row">
                    <div className="results-player-info">
                      <span
                        className={`results-player-avatar ${
                          player.isSpy ? 'results-player-avatar--spy' : 'rim-subtle'
                        }`}
                      >
                        <PlayerAvatarImg
                          src={player.avatarUrl}
                          alt={player.name}
                          fallback={player.initial}
                        />
                      </span>
                      <span
                        className={`results-player-name ${
                          player.isSpy ? 'results-player-name--spy' : ''
                        }`}
                      >
                        {player.name}
                      </span>
                      {player.isEliminated && (
                        <span
                          style={{
                            fontSize: 11,
                            color: '#fcd34d',
                            opacity: 0.9,
                            marginRight: 6,
                          }}
                        >
                          تم إقصاؤه
                        </span>
                      )}
                    </div>

                    <span
                      className={`results-role-badge ${
                        player.isSpy
                          ? 'results-role-badge--spy'
                          : 'results-role-badge--citizen rim-emerald'
                      }`}
                    >
                      {player.isSpy ? 'جاسوس' : 'مواطن'}
                    </span>
                  </div>
                  {idx < displayedPlayers.length - 1 && (
                    <div className="vote-hairline" aria-hidden="true" />
                  )}
                </div>
              ))}
            </div>
          </section>
        </main>

        {/* Bottom Footer */}
        <footer className="spy-footer">
          <div className="spy-footer__inner">
            {isHost ? (
              <PrimaryCTA
                label={startingRound ? 'جارٍ البدء...' : 'لعب جولة جديدة'}
                variant={startingRound ? 'waiting' : 'default'}
                disabled={startingRound}
                onClick={() => {
                  if (startingRound) return;
                  setStartingRound(true);
                  void (async () => {
                    try {
                      const res = await onNewRound();
                      if (res && !res.ok) {
                        showToast(res.error || 'تعذر بدء جولة جديدة', 'error');
                      }
                    } finally {
                      setStartingRound(false);
                    }
                  })();
                }}
              />
            ) : (
              <PrimaryCTA
                label="بانتظار بدء المضيف جولة جديدة..."
                variant="waiting"
                onClick={() => {}}
              />
            )}

            <button
              type="button"
              className="results-secondary-btn rim-button"
              onClick={onBackToLobby}
            >
              العودة إلى الغرفة
            </button>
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
            gameSummary={`${category} • ${formatSpiesCount(spiesCount)} • بدون مؤقت`}
            roomCode={roomCode}
            players={sideMenuPlayers}
            currentUserId={currentUserId}
            friendIds={friendIds}
            isGuest={isGuest}
            onAddFriend={async (playerId, playerName) => {
              const res = await onAddFriend?.(playerId, playerName);
              if (res && !res.ok) {
                showToast(res.error || 'تعذر إرسال طلب الصداقة', 'error');
                return;
              }
              showToast(`تم إرسال طلب صداقة إلى ${playerName}`, 'success');
            }}
            onKickPlayer={async (playerId) => {
              const res = await onKickPlayer?.(playerId);
              if (res && !res.ok) {
                showToast(res.error || 'تعذر طرد اللاعب، حاول مرة أخرى', 'error');
                return;
              }
              showToast('تم طرد اللاعب', 'success');
            }}
            soundEnabled={soundEnabled}
            onToggleSound={(next) => {
              setSoundEnabledPref(next);
              setSoundEnabled(next);
            }}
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
            onLeaveRoom={() => {
              setMenuOpen(false);
              onLeaveRoom();
            }}
          />
        </div>
      )}

      {toast && (
        <div className="lobby-toast-wrap">
          <Toast type={toast.type} message={toast.message} />
        </div>
      )}
    </div>
  );
}

export default SpyResults;
