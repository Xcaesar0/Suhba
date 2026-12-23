import { useEffect, useState } from 'react';
import { PrimaryCTA } from '../../components/PrimaryCTA';
import { PlayerAvatarImg } from '../../components/PlayerAvatarImg';
import { InGameSideMenu, type SideMenuPlayer } from '../../components/InGameSideMenu';
import { Toast } from '../../components/Toast';
import { useToast } from '../../hooks/useToast';
import { isSoundEnabled, setSoundEnabledPref } from '../../lib/preferences';
import { formatSpiesCount } from '../../lib/arabic';
import { playCue } from '../../lib/feedback';
import { useWakeLock } from '../../hooks/useWakeLock';
import type { LastElimination } from '../../lib/rooms';
import menuIcon from '../../assets/icons/menu.svg';
import soundLobbyIcon from '../../assets/icons/sound-lobby.svg';
import roleCitizenIcon from '../../assets/icons/role-citizen.svg';
import roleSpyIcon from '../../assets/icons/role-spy.svg';

export interface SpyVoteResultProps {
  elimination: LastElimination;
  eliminationAvatarUrl?: string | null;
  nextRoundNumber: number;
  isHost: boolean;
  category?: string;
  roomCode?: string;
  spiesCount?: number;
  sideMenuPlayers?: SideMenuPlayer[];
  currentUserId?: string;
  friendIds?: string[];
  isGuest?: boolean;
  onAddFriend?: (playerId: string, playerName: string) => Promise<{ ok: boolean; error?: string }> | void;
  onKickPlayer?: (playerId: string) => Promise<{ ok: boolean; error?: string }> | void;
  onContinue: () => Promise<{ ok: boolean; error?: string }> | void;
  onBackToLobby: () => void;
  onLeaveRoom: () => void;
}

export function SpyVoteResult({
  elimination,
  eliminationAvatarUrl,
  nextRoundNumber,
  isHost,
  category = 'مشاهير',
  roomCode = '482 910',
  spiesCount = 2,
  sideMenuPlayers,
  currentUserId,
  friendIds,
  isGuest,
  onAddFriend,
  onKickPlayer,
  onContinue,
  onBackToLobby,
  onLeaveRoom,
}: SpyVoteResultProps) {
  useWakeLock();
  const isSpyOut = elimination.role === 'spy';
  const initial = (elimination.playerName || 'ل').trim().charAt(0);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => isSoundEnabled());
  const [menuOpen, setMenuOpen] = useState(false);
  const [continuing, setContinuing] = useState(false);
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

          <h1 className="spy-topbar__title">نتيجة التصويت</h1>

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

        {/* Verdict Content */}
        <main className="guess-content">
          <div className="guess-header">
            <span
              className="guess-caught-glow"
              aria-hidden="true"
              style={
                isSpyOut
                  ? undefined
                  : {
                      background:
                        'radial-gradient(circle, rgba(245, 158, 11, 0.20) 0%, rgba(0, 0, 0, 0) 70%)',
                    }
              }
            />

            <span
              className={`results-role-badge ${
                isSpyOut
                  ? 'results-role-badge--spy'
                  : 'results-role-badge--citizen rim-emerald'
              }`}
              style={{ marginBottom: 14 }}
            >
              <img
                src={isSpyOut ? roleSpyIcon : roleCitizenIcon}
                alt=""
                width={13}
                height={13}
                aria-hidden="true"
              />
              <span>{isSpyOut ? 'كان جاسوساً!' : 'مواطن بريء'}</span>
            </span>

            <div className="guess-avatar-ring">
              <div className="guess-avatar">
                <PlayerAvatarImg
                  src={eliminationAvatarUrl}
                  alt={elimination.playerName}
                  fallback={<span className="guess-avatar__letter">{initial}</span>}
                />
              </div>
            </div>

            <h2 className="guess-player-name">{elimination.playerName}</h2>
          </div>

          <section className="guess-card rim-card">
            <h3 className="guess-card__title">
              {isSpyOut ? 'تم إقصاء أحد الجواسيس' : 'تم إقصاء مواطن بريء'}
            </h3>
            <p className="guess-card__desc">
              {isSpyOut
                ? `تبقى ${formatSpiesCount(elimination.remainingSpies)} لم يُكشف بعد. تستمر اللعبة للجولة التالية!`
                : `تبقى ${formatSpiesCount(elimination.remainingSpies)} في اللعبة. احذروا في الجولة القادمة!`}
            </p>
            <span className="q-round-pill rim-subtle">
              الجولة التالية: {nextRoundNumber}
            </span>
          </section>
        </main>

        {/* Bottom Footer */}
        <footer className="spy-footer">
          <div className="spy-footer__inner">
            {isHost ? (
              <PrimaryCTA
                label={continuing ? 'جارٍ البدء...' : `بدء الجولة ${nextRoundNumber}`}
                variant={continuing ? 'waiting' : 'default'}
                disabled={continuing}
                onClick={() => {
                  if (continuing) return;
                  setContinuing(true);
                  void (async () => {
                    try {
                      const res = await onContinue();
                      if (res && !res.ok) {
                        showToast(res.error || 'تعذر بدء الجولة التالية', 'error');
                      }
                    } finally {
                      setContinuing(false);
                    }
                  })();
                }}
              />
            ) : (
              <PrimaryCTA
                label="بانتظار المضيف لبدء الجولة التالية..."
                variant="waiting"
                onClick={() => {}}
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

export default SpyVoteResult;
