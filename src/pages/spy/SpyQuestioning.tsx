import { useEffect, useState } from 'react';
import { PrimaryCTA } from '../../components/PrimaryCTA';
import { HoldToViewPill } from '../../components/HoldToViewPill';
import { PlayerAvatarImg } from '../../components/PlayerAvatarImg';
import { InGameSideMenu, type SideMenuPlayer } from '../../components/InGameSideMenu';
import { Toast } from '../../components/Toast';
import { useToast } from '../../hooks/useToast';
import { isSoundEnabled, setSoundEnabledPref } from '../../lib/preferences';
import { formatSpiesCount } from '../../lib/arabic';
import { playCue } from '../../lib/feedback';
import { useWakeLock } from '../../hooks/useWakeLock';
import menuIcon from '../../assets/icons/menu.svg';
import soundLobbyIcon from '../../assets/icons/sound-lobby.svg';
import dotLiveIcon from '../../assets/icons/dot-live.svg';
import turnCheckIcon from '../../assets/icons/turn-check.svg';
import chevronLeftHostIcon from '../../assets/icons/chevron-left-host.svg';

export type QuestioningView = 'asker' | 'player';

export interface TurnPlayer {
  id: string;
  name: string;
  initial: string;
  avatarUrl?: string | null;
}

export interface SpyQuestioningProps {
  view: QuestioningView;
  isHost: boolean;
  totalRounds?: number;
  category?: string;
  secretWord?: string;
  roomCode?: string;
  spiesCount?: number;
  sideMenuPlayers?: SideMenuPlayer[];
  currentUserId?: string;
  friendIds?: string[];
  isGuest?: boolean;
  onAddFriend?: (playerId: string, playerName: string) => Promise<{ ok: boolean; error?: string }> | void;
  onKickPlayer?: (playerId: string) => Promise<{ ok: boolean; error?: string }> | void;
  liveTurnOrder?: TurnPlayer[];
  liveCurrentRound?: number;
  liveActiveIndex?: number;
  isCurrentPlayerSpy?: boolean;
  isCurrentPlayerEliminated?: boolean;
  onAdvanceTurnOverride?: () => Promise<{ ok: boolean; error?: string }> | void;
  onStartVoting: () => Promise<{ ok: boolean; error?: string }> | void;
  onLeaveRoom: () => void;
  onBackToLobby: () => void;
}

const TURN_ORDER: TurnPlayer[] = [
  { id: 'saad', name: 'سعد', initial: 'س' },
  { id: 'fahad', name: 'فهد', initial: 'ف' },
  { id: 'noura', name: 'نورة', initial: 'ن' },
  { id: 'khalid', name: 'خالد', initial: 'خ' },
];

export function SpyQuestioning({
  view,
  isHost,
  totalRounds = 2,
  category = 'مشاهير',
  secretWord = 'محمد صلاح',
  roomCode = '482 910',
  spiesCount = 1,
  sideMenuPlayers,
  currentUserId,
  friendIds,
  isGuest,
  onAddFriend,
  onKickPlayer,
  liveTurnOrder,
  liveCurrentRound,
  liveActiveIndex,
  isCurrentPlayerSpy = false,
  isCurrentPlayerEliminated = false,
  onAdvanceTurnOverride,
  onStartVoting,
  onLeaveRoom,
  onBackToLobby,
}: SpyQuestioningProps) {
  useWakeLock();
  const [currentRound, setCurrentRound] = useState(1);
  const [activeIndex, setActiveIndex] = useState(1); // فهد active initially matching Figma
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => isSoundEnabled());
  const [menuOpen, setMenuOpen] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);
  const { toast, showToast } = useToast(2200);

  const displayedOrder = liveTurnOrder && liveTurnOrder.length > 0 ? liveTurnOrder : TURN_ORDER;
  const displayedRound = liveCurrentRound ?? currentRound;
  const displayedActiveIndex = liveActiveIndex ?? activeIndex;

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menuOpen]);

  const isAskerView = view === 'asker';
  const activePlayer = displayedOrder[displayedActiveIndex] ?? displayedOrder[0];

  const handleAdvanceTurn = async () => {
    if (actionBusy) return;
    playCue('turn-advance');
    if (onAdvanceTurnOverride) {
      setActionBusy(true);
      try {
        const res = await onAdvanceTurnOverride();
        if (res && !res.ok) {
          showToast(res.error || 'تعذر الانتقال للدور التالي', 'error');
        }
      } finally {
        setActionBusy(false);
      }
      return;
    }
    if (activeIndex < displayedOrder.length - 1) {
      setActiveIndex((prev) => prev + 1);
      return;
    }
    if (currentRound < totalRounds) {
      setCurrentRound((r) => r + 1);
      setActiveIndex(0);
      showToast(`بدأت الجولة ${currentRound + 1}`, 'success');
      return;
    }
    showToast('انتهت جولات الأسئلة', 'success');
  };

  const handleStartVotingClick = async () => {
    if (actionBusy) return;
    setActionBusy(true);
    try {
      const res = await onStartVoting();
      if (res && !res.ok) {
        showToast(res.error || 'تعذر الانتقال للتصويت', 'error');
      }
    } finally {
      setActionBusy(false);
    }
  };

  return (
    <div className="spy-shell spy-shell--locked" dir="rtl">
      <div className="spy-page spy-page--locked">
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

          <h1 className="spy-topbar__title">جولة الأسئلة</h1>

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

        {/* Spotlight Content */}
        <main className="q-content">
          <div className="q-pills">
            <span className="q-round-pill rim-subtle">
              الجولة {displayedRound} من {totalRounds}
            </span>
            <span className="q-turn-pill rim-emerald">
              <img src={dotLiveIcon} alt="" width={6} height={6} aria-hidden="true" />
              <span>
                {isCurrentPlayerEliminated
                  ? `متابعة • دور ${activePlayer.name}`
                  : isAskerView
                    ? 'دورك في السؤال'
                    : `بانتظار سؤال ${activePlayer.name}`}
              </span>
            </span>
          </div>

          {isCurrentPlayerEliminated && (
            <div
              className="rim-subtle"
              role="status"
              style={{
                width: '100%',
                maxWidth: 340,
                padding: '10px 14px',
                borderRadius: 14,
                background: 'rgba(245, 158, 11, 0.08)',
                textAlign: 'center',
                display: 'flex',
                flexDirection: 'column',
                gap: 2,
                marginBottom: 8,
              }}
            >
              <span style={{ color: '#fcd34d', fontSize: 13, fontWeight: 700 }}>
                تم إقصاؤك من اللعبة — أنت الآن مشاهد
              </span>
              <span style={{ color: '#a1a1aa', fontSize: 11.5 }}>
                يمكنك متابعة الجولة حتى تنتهي دون طرح الأسئلة أو التصويت.
              </span>
            </div>
          )}

          {/* Double-Ring Emerald Spotlight Avatar */}
          <div className="q-spotlight">
            <span className="q-spotlight__glow" aria-hidden="true" />
            <div className="q-spotlight__outer-ring">
              <div className="q-spotlight__inner-ring">
                <PlayerAvatarImg
                  src={activePlayer.avatarUrl}
                  alt={activePlayer.name}
                  fallback={<span className="q-spotlight__letter">{activePlayer.initial}</span>}
                />
              </div>
            </div>
          </div>

          <div className="q-player-heading">
            <h2 className="q-player-name">{activePlayer.name}</h2>
            <p className="q-player-hint">
              {isCurrentPlayerEliminated
                ? 'متابعة بصفتك مشاهداً'
                : isAskerView
                  ? 'اختر أي لاعب واطرح عليه سؤالاً شفهياً.'
                  : `استمع لسؤال ${activePlayer.name} واستعد للإجابة.`}
            </p>
          </div>

          {/* Turn Order Strip */}
          <section className="q-order" aria-label="ترتيب الأدوار">
            <p className="q-order__label">ترتيب الأدوار</p>
            <div className="q-order__row">
              {displayedOrder.map((player, idx) => {
                const isDone = idx < displayedActiveIndex;
                const isCurrent = idx === displayedActiveIndex;
                return (
                  <div key={player.id} className="q-order__item">
                    <span
                      className={`q-order__avatar ${
                        isCurrent
                          ? 'q-order__avatar--active'
                          : isDone
                            ? 'q-order__avatar--done rim-emerald'
                            : 'q-order__avatar--upcoming rim-subtle'
                      }`}
                    >
                      <PlayerAvatarImg
                        src={player.avatarUrl}
                        alt={player.name}
                        fallback={<span>{player.initial}</span>}
                      />
                      {isDone && (
                        <span className="q-order__check" aria-hidden="true">
                          <img src={turnCheckIcon} alt="" width={9} height={9} />
                        </span>
                      )}
                    </span>
                    <span
                      className={`q-order__name ${isCurrent ? 'q-order__name--active' : ''}`}
                    >
                      {player.name}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Discreet Hold-to-View Secret Word Pill (hidden for eliminated spectators) */}
          {!isCurrentPlayerEliminated && (
            <div className="q-hold-wrap">
              <HoldToViewPill
                isSpy={isCurrentPlayerSpy}
                secretWord={isCurrentPlayerSpy ? `أنت الجاسوس • ${category}` : secretWord}
              />
            </div>
          )}
        </main>

        {/* Bottom Action Area */}
        <footer className={`spy-footer ${isHost ? 'spy-footer--host' : ''}`}>
          <div className="spy-footer__inner">
            {isHost && !isAskerView && (
              <p className="q-host-note">فعّال عند دورك في السؤال</p>
            )}

            <PrimaryCTA
              label={
                isCurrentPlayerEliminated
                  ? 'أنت مشاهد — بانتظار انتهاء الجولة'
                  : isAskerView
                    ? actionBusy
                      ? 'جارٍ...'
                      : 'انتهيت'
                    : `بانتظار انتهاء دور ${activePlayer.name}...`
              }
              variant={!isCurrentPlayerEliminated && isAskerView && !actionBusy ? 'default' : 'waiting'}
              disabled={isCurrentPlayerEliminated || !isAskerView || actionBusy}
              onClick={() => {
                if (!isCurrentPlayerEliminated && isAskerView) {
                  void handleAdvanceTurn();
                }
              }}
            />

            {isHost && (
              <div className="q-host-bar">
                <button
                  type="button"
                  className="q-host-next rim-button"
                  disabled={actionBusy}
                  onClick={() => {
                    void handleAdvanceTurn();
                  }}
                >
                  <span>التالي</span>
                  <img
                    src={chevronLeftHostIcon}
                    alt=""
                    width={14}
                    height={14}
                    aria-hidden="true"
                  />
                </button>

                <button
                  type="button"
                  className="q-host-vote"
                  disabled={actionBusy}
                  onClick={() => {
                    void handleStartVotingClick();
                  }}
                >
                  <span className="q-host-vote__dot" aria-hidden="true" />
                  <span>الانتقال للتصويت</span>
                </button>
              </div>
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

export default SpyQuestioning;
