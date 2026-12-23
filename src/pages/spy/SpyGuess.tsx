import { useEffect, useState } from 'react';
import { PrimaryCTA } from '../../components/PrimaryCTA';
import { HoldToViewPill } from '../../components/HoldToViewPill';
import { PlayerAvatarImg } from '../../components/PlayerAvatarImg';
import { InGameSideMenu, type SideMenuPlayer } from '../../components/InGameSideMenu';
import { Toast } from '../../components/Toast';
import { ConfirmExitModal } from '../../components/lobby/ConfirmExitModal';
import { useToast } from '../../hooks/useToast';
import { isSoundEnabled, setSoundEnabledPref } from '../../lib/preferences';
import { formatSpiesCount } from '../../lib/arabic';
import { playCue } from '../../lib/feedback';
import { useWakeLock } from '../../hooks/useWakeLock';
import menuIcon from '../../assets/icons/menu.svg';
import soundLobbyIcon from '../../assets/icons/sound-lobby.svg';

export type GuessRoleView = 'host' | 'spy' | 'player';

export interface SpyGuessProps {
  role: GuessRoleView;
  caughtName?: string;
  caughtInitial?: string;
  caughtAvatarUrl?: string | null;
  category?: string;
  secretWord?: string;
  roomCode?: string;
  spiesCount?: number;
  sideMenuPlayers?: SideMenuPlayer[];
  currentUserId?: string;
  friendIds?: string[];
  isGuest?: boolean;
  isCurrentPlayerSpy?: boolean;
  isCurrentPlayerEliminated?: boolean;
  onAddFriend?: (playerId: string, playerName: string) => Promise<{ ok: boolean; error?: string }> | void;
  onKickPlayer?: (playerId: string) => Promise<{ ok: boolean; error?: string }> | void;
  onJudgeCorrect: () => Promise<{ ok: boolean; error?: string }> | void;
  onJudgeWrong: () => Promise<{ ok: boolean; error?: string }> | void;
  onLeaveRoom: () => void;
  onBackToLobby: () => void;
}

export function SpyGuess({
  role,
  caughtName = 'خالد',
  caughtInitial = 'خ',
  caughtAvatarUrl,
  category = 'مشاهير',
  secretWord = 'محمد صلاح',
  roomCode = '482 910',
  spiesCount = 1,
  sideMenuPlayers,
  currentUserId,
  friendIds,
  isGuest,
  isCurrentPlayerSpy = false,
  isCurrentPlayerEliminated = false,
  onAddFriend,
  onKickPlayer,
  onJudgeCorrect,
  onJudgeWrong,
  onLeaveRoom,
  onBackToLobby,
}: SpyGuessProps) {
  useWakeLock();
  const isHost = role === 'host' && !isCurrentPlayerSpy;
  const isSpy = role === 'spy' || isCurrentPlayerSpy;
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => isSoundEnabled());
  const [menuOpen, setMenuOpen] = useState(false);
  const [pendingVerdict, setPendingVerdict] = useState<'correct' | 'wrong' | null>(null);
  const [judging, setJudging] = useState(false);
  const { toast, showToast } = useToast(2200);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menuOpen]);

  const confirmVerdict = async () => {
    if (!pendingVerdict || judging) return;
    playCue('vote-cast');
    const verdict = pendingVerdict;
    setJudging(true);
    try {
      const res = verdict === 'correct' ? await onJudgeCorrect() : await onJudgeWrong();
      setPendingVerdict(null);
      if (res && !res.ok) {
        showToast(res.error || 'تعذر تسجيل الحكم، حاول مرة أخرى', 'error');
      }
    } finally {
      setJudging(false);
    }
  };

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

          <h1 className="spy-topbar__title">التخمين الأخير</h1>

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

        {/* Final Verbal Guess Content (NO word list per V1 rules) */}
        <main className="guess-content">
          <div className="guess-header">
            <span className="guess-caught-glow" aria-hidden="true" />

            {isCurrentPlayerEliminated && !isSpy && !isHost && (
              <div
                className="rim-subtle"
                role="status"
                style={{
                  width: '100%',
                  maxWidth: 320,
                  padding: '9px 14px',
                  borderRadius: 14,
                  background: 'rgba(245, 158, 11, 0.08)',
                  textAlign: 'center',
                  marginBottom: 14,
                }}
              >
                <span style={{ color: '#fcd34d', fontSize: 12.5, fontWeight: 700 }}>
                  تم إقصاؤك من اللعبة — أنت الآن مشاهد
                </span>
              </div>
            )}

            <span className="guess-badge">
              {isSpy ? 'تم كشفك!' : 'تم كشف الجاسوس'}
            </span>

            <div className="guess-avatar-ring">
              <div className="guess-avatar">
                <PlayerAvatarImg
                  src={caughtAvatarUrl}
                  alt={caughtName}
                  fallback={<span className="guess-avatar__letter">{caughtInitial}</span>}
                />
              </div>
            </div>

            <h2 className="guess-player-name">{caughtName}</h2>
          </div>

          <section className="guess-card rim-card">
            {isSpy ? (
              <>
                <h3 className="guess-card__title">الفرصة الأخيرة</h3>
                <p className="guess-card__desc">
                  خمّن الكلمة السرية بصوت عالٍ الآن. إذا أصبت ستفوز بالجولة!
                </p>
                <span className="guess-category-pill">
                  التصنيف: {category}
                </span>
              </>
            ) : isHost ? (
              <>
                <h3 className="guess-card__title">الفرصة الأخيرة</h3>
                <p className="guess-card__desc">
                  على الجاسوس تخمين الكلمة السرية بصوت عالٍ الآن. هل كانت إجابته صحيحة؟
                </p>
                <HoldToViewPill secretWord={secretWord} />
              </>
            ) : (
              <>
                <h3 className="guess-card__title">بانتظار التخمين</h3>
                <p className="guess-card__desc">
                  تم كشف الجاسوس ({caughtName}). بانتظار تخمين الكلمة السرية بصوت عالٍ وحكم المضيف...
                </p>
                <HoldToViewPill secretWord={secretWord} />
              </>
            )}
          </section>
        </main>

        {/* Bottom Footer */}
        <footer className="spy-footer">
          <div className="spy-footer__inner">
            {isHost ? (
              <div className="guess-judge-row">
                <button
                  type="button"
                  className="guess-judge-btn guess-judge-btn--correct"
                  disabled={judging}
                  onClick={() => setPendingVerdict('correct')}
                >
                  <span className="guess-judge-btn__title">إجابة صحيحة</span>
                  <span className="guess-judge-btn__sub">فوز الجاسوس</span>
                </button>

                <button
                  type="button"
                  className="guess-judge-btn guess-judge-btn--wrong"
                  disabled={judging}
                  onClick={() => setPendingVerdict('wrong')}
                >
                  <span className="guess-judge-btn__title">إجابة خاطئة</span>
                  <span className="guess-judge-btn__sub">فوز المواطنين</span>
                </button>
              </div>
            ) : (
              <PrimaryCTA
                label="بانتظار حكم المضيف..."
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

      <ConfirmExitModal
        open={Boolean(pendingVerdict)}
        title={pendingVerdict === 'correct' ? 'تأكيد فوز الجاسوس؟' : 'تأكيد فوز المواطنين؟'}
        subtitle={
          pendingVerdict === 'correct'
            ? 'سيتم إنهاء الجولة واحتساب إجابة الجاسوس صحيحة.'
            : 'سيتم إنهاء الجولة واحتساب إجابة الجاسوس خاطئة.'
        }
        confirmLabel={judging ? 'جارٍ التأكيد...' : 'تأكيد'}
        cancelLabel="إلغاء"
        onCancel={() => {
          if (!judging) setPendingVerdict(null);
        }}
        onConfirm={() => {
          void confirmVerdict();
        }}
      />

      {toast && (
        <div className="lobby-toast-wrap">
          <Toast type={toast.type} message={toast.message} />
        </div>
      )}
    </div>
  );
}

export default SpyGuess;
