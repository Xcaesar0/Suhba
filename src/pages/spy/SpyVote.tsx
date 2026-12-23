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
import infoTieIcon from '../../assets/icons/info-tie.svg';
import checkVoteIcon from '../../assets/icons/check-vote.svg';

export type VoteStateMode = 'normal' | 'tie';

export interface VoteCandidate {
  id: string;
  name: string;
  initial: string;
  avatarUrl?: string | null;
  isSelf?: boolean;
  isTied?: boolean;
  isEliminated?: boolean;
  liveDots: number;
}

export interface SpyVoteProps {
  mode: VoteStateMode;
  isHost: boolean;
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
  liveCandidates?: VoteCandidate[];
  liveVotedCount?: number;
  liveTotalVoters?: number;
  hasVotedOverride?: boolean;
  isCurrentPlayerSpy?: boolean;
  isCurrentPlayerEliminated?: boolean;
  canForceTally?: boolean;
  onForceTallyVotes?: () => Promise<{ ok: boolean; error?: string }> | void;
  onCastVoteOverride?: (targetId: string) => Promise<{ ok: boolean; error?: string }> | void;
  onLeaveRoom: () => void;
  onBackToLobby: () => void;
}

const CANDIDATES: VoteCandidate[] = [
  { id: 'saad', name: 'سعد', initial: 'س', isTied: true, liveDots: 1 },
  { id: 'noura', name: 'نورة', initial: 'ن', isTied: false, liveDots: 0 },
  { id: 'khalid', name: 'خالد', initial: 'خ', isTied: true, liveDots: 2 },
  { id: 'fahad', name: 'فهد (أنت)', initial: 'ف', isSelf: true, isTied: false, liveDots: 0 },
];

export function SpyVote({
  mode,
  isHost,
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
  liveCandidates,
  liveVotedCount,
  liveTotalVoters,
  hasVotedOverride,
  isCurrentPlayerSpy = false,
  isCurrentPlayerEliminated = false,
  canForceTally = false,
  onForceTallyVotes,
  onCastVoteOverride,
  onLeaveRoom,
  onBackToLobby,
}: SpyVoteProps) {
  useWakeLock();
  const isTie = mode === 'tie';
  const displayedCandidates = liveCandidates && liveCandidates.length > 0 ? liveCandidates : CANDIDATES;
  const isLiveVote = Boolean(liveCandidates && liveCandidates.length > 0);
  const [selectedId, setSelectedId] = useState<string>(isLiveVote ? '' : 'khalid');
  const [submitted, setSubmitted] = useState(false);
  const isSubmitted = hasVotedOverride ?? submitted;
  const hasValidSelection = Boolean(
    selectedId &&
      displayedCandidates.some(
        (c) => c.id === selectedId && !c.isSelf && (!isTie || c.isTied),
      ),
  );
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => isSoundEnabled());
  const [menuOpen, setMenuOpen] = useState(false);
  const [submittingVote, setSubmittingVote] = useState(false);
  const [forcingTally, setForcingTally] = useState(false);
  const { toast, showToast } = useToast(2200);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menuOpen]);

  const votedCount = liveVotedCount ?? (isSubmitted ? 4 : 3);
  const totalVoters = liveTotalVoters ?? displayedCandidates.length;

  const isCandidateSelectable = (c: VoteCandidate) => {
    if (isCurrentPlayerEliminated) return false;
    if (c.isEliminated) return false;
    if (c.isSelf) return false;
    if (isTie && !c.isTied) return false;
    return true;
  };

  const handleSelect = (c: VoteCandidate) => {
    if (isSubmitted || !isCandidateSelectable(c)) return;
    playCue('tap');
    setSelectedId(c.id);
  };

  const handleConfirmVote = async () => {
    const selectedCandidate = displayedCandidates.find((c) => c.id === selectedId);
    if (!selectedCandidate || !isCandidateSelectable(selectedCandidate) || isSubmitted || submittingVote) return;
    playCue('vote-cast');
    if (onCastVoteOverride) {
      setSubmittingVote(true);
      try {
        const res = await onCastVoteOverride(selectedCandidate.id);
        if (res && !res.ok) {
          showToast(res.error || 'تعذر تسجيل صوتك، حاول مرة أخرى', 'error');
          return;
        }
        showToast('تم تسجيل صوتك', 'success');
      } finally {
        setSubmittingVote(false);
      }
      return;
    }
    setSubmitted(true);
    showToast('تم تسجيل صوتك', 'success');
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

          <h1 className="spy-topbar__title">التصويت</h1>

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

        {/* Voting Content */}
        <main className="vote-content">
          <div className="vote-header">
            <div className="vote-header__row">
              <h2 className="vote-heading">صوّتوا لكشف الجاسوس</h2>
              <span className="vote-progress-pill rim-emerald">
                {votedCount}/{totalVoters} صوّتوا
              </span>
            </div>

            {isTie && (
              <div className="vote-tie-pill" role="status">
                <img src={infoTieIcon} alt="" width={12} height={12} aria-hidden="true" />
                <span>إعادة تصويت بين المتعادلين فقط</span>
              </div>
            )}
          </div>

          <div className="vote-list" role="radiogroup" aria-label="اللاعبون">
            {displayedCandidates.map((candidate, idx) => {
              const selectable = isCandidateSelectable(candidate);
              const isSelected = selectable && selectedId === candidate.id;
              const disabledNote = candidate.isEliminated
                ? 'تم إقصاؤه — مشاهد'
                : candidate.isSelf
                  ? 'لا يمكنك التصويت لنفسك'
                  : isTie && !candidate.isTied
                    ? 'خارج التعادل'
                    : null;
              const showHairline =
                !isSelected &&
                idx < displayedCandidates.length - 1 &&
                selectedId !== displayedCandidates[idx + 1]?.id;

              return (
                <div key={candidate.id} className="vote-row-wrap">
                  <button
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    aria-disabled={!selectable || isSubmitted}
                    disabled={!selectable || isSubmitted}
                    className={`vote-card ${isSelected ? 'vote-card--selected' : ''} ${
                      !selectable ? 'vote-card--disabled' : ''
                    }`}
                    onClick={() => handleSelect(candidate)}
                  >
                    <div className="vote-card__player">
                      <span
                        className={`vote-avatar ${
                          isSelected
                            ? 'vote-avatar--selected'
                            : !selectable
                              ? 'vote-avatar--disabled'
                              : 'rim-subtle'
                        }`}
                      >
                        <PlayerAvatarImg
                          src={candidate.avatarUrl}
                          alt={candidate.name}
                          fallback={candidate.initial}
                        />
                      </span>
                      <span
                        className={`vote-name ${
                          isSelected
                            ? 'vote-name--selected'
                            : !selectable
                              ? 'vote-name--disabled'
                              : ''
                        }`}
                      >
                        {candidate.name}
                      </span>
                    </div>

                    <div className="vote-card__indicators">
                      {disabledNote ? (
                        <span className="vote-disabled-note">{disabledNote}</span>
                      ) : (
                        <>
                          {candidate.liveDots > 0 && (
                            <span className="vote-live-dots" aria-hidden="true">
                              {Array.from({ length: candidate.liveDots }).map((_, dotIdx) => (
                                <span key={dotIdx} className="vote-live-dot" />
                              ))}
                            </span>
                          )}
                          {isSelected ? (
                            <span className="vote-check" aria-hidden="true">
                              <img src={checkVoteIcon} alt="" width={13} height={13} />
                            </span>
                          ) : (
                            <span className="vote-radio" aria-hidden="true" />
                          )}
                        </>
                      )}
                    </div>
                  </button>
                  {showHairline && <div className="vote-hairline" aria-hidden="true" />}
                </div>
              );
            })}
          </div>

          {!isCurrentPlayerEliminated && (
            <div className="vote-hold-wrap">
              <HoldToViewPill
                isSpy={isCurrentPlayerSpy}
                secretWord={isCurrentPlayerSpy ? `أنت الجاسوس • ${category}` : secretWord}
              />
            </div>
          )}
        </main>

        {/* Bottom Sticky Footer */}
        <footer className="spy-footer">
          <div className="spy-footer__inner">
            <PrimaryCTA
              label={
                isCurrentPlayerEliminated
                  ? 'تم إقصاؤك — أنت الآن مشاهد'
                  : submittingVote
                    ? 'جارٍ تسجيل الصوت...'
                    : isSubmitted
                      ? `بانتظار بقية الأصوات (${votedCount}/${totalVoters})...`
                      : 'تأكيد التصويت'
              }
              variant={
                isCurrentPlayerEliminated || isSubmitted || submittingVote || (isLiveVote && !hasValidSelection)
                  ? 'waiting'
                  : 'default'
              }
              disabled={isCurrentPlayerEliminated || isSubmitted || submittingVote || (isLiveVote && !hasValidSelection)}
              onClick={() => {
                void handleConfirmVote();
              }}
            />

            {canForceTally && onForceTallyVotes && (
              <button
                type="button"
                className="results-secondary-btn rim-button"
                style={{ marginTop: 10, fontSize: 13 }}
                disabled={forcingTally}
                onClick={() => {
                  if (forcingTally) return;
                  setForcingTally(true);
                  void (async () => {
                    try {
                      const res = await onForceTallyVotes();
                      if (res && !res.ok) {
                        showToast(res.error || 'تعذر إنهاء التصويت', 'error');
                      }
                    } finally {
                      setForcingTally(false);
                    }
                  })();
                }}
              >
                {forcingTally ? 'جارٍ الفرز...' : 'إنهاء التصويت الآن'}
              </button>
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
        <div className="vote-toast-wrap">
          <Toast type={toast.type} message={toast.message} />
        </div>
      )}
    </div>
  );
}

export default SpyVote;
