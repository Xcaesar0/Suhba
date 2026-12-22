import { useEffect, useState } from 'react';
import { PrimaryCTA } from '../../components/PrimaryCTA';
import { HoldToViewPill } from '../../components/HoldToViewPill';
import { InGameSideMenu } from '../../components/InGameSideMenu';
import { Toast } from '../../components/Toast';
import { useWakeLock } from '../../hooks/useWakeLock';
import menuIcon from '../../assets/icons/menu.svg';
import soundLobbyIcon from '../../assets/icons/sound-lobby.svg';
import infoTieIcon from '../../assets/icons/info-tie.svg';
import checkVoteIcon from '../../assets/icons/check-vote.svg';

export type VoteStateMode = 'normal' | 'tie';

export interface SpyVoteProps {
  mode: VoteStateMode;
  isHost: boolean;
  category?: string;
  secretWord?: string;
  roomCode?: string;
  onRevealResults: () => void;
  onLeaveRoom: () => void;
  onBackToLobby: () => void;
}

interface Candidate {
  id: string;
  name: string;
  initial: string;
  isSelf?: boolean;
  isTied?: boolean;
  liveDots: number;
}

const CANDIDATES: Candidate[] = [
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
  onRevealResults,
  onLeaveRoom,
  onBackToLobby,
}: SpyVoteProps) {
  useWakeLock();
  const isTie = mode === 'tie';
  const [selectedId, setSelectedId] = useState<string>('khalid');
  const [submitted, setSubmitted] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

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

  const votedCount = submitted ? 4 : 3;

  const isCandidateSelectable = (c: Candidate) => {
    if (c.isSelf) return false;
    if (isTie && !c.isTied) return false;
    return true;
  };

  const handleSelect = (c: Candidate) => {
    if (submitted || !isCandidateSelectable(c)) return;
    setSelectedId(c.id);
  };

  const handleConfirmVote = () => {
    if (!selectedId || submitted) return;
    setSubmitted(true);
    showToast('تم تسجيل صوتك');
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
            onClick={() => setSoundEnabled((prev) => !prev)}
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
                {votedCount}/4 صوّتوا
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
            {CANDIDATES.map((candidate, idx) => {
              const selectable = isCandidateSelectable(candidate);
              const isSelected = selectable && selectedId === candidate.id;
              const disabledNote = candidate.isSelf
                ? 'لا يمكنك التصويت لنفسك'
                : isTie && !candidate.isTied
                  ? 'خارج التعادل'
                  : null;
              const showHairline =
                !isSelected &&
                idx < CANDIDATES.length - 1 &&
                selectedId !== CANDIDATES[idx + 1]?.id;

              return (
                <div key={candidate.id} className="vote-row-wrap">
                  <button
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    aria-disabled={!selectable || submitted}
                    disabled={!selectable || submitted}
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
                        {candidate.initial}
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

          <div className="vote-hold-wrap">
            <HoldToViewPill secretWord={secretWord} />
          </div>
        </main>

        {/* Bottom Sticky Footer */}
        <footer className="spy-footer">
          <div className="spy-footer__inner">
            <PrimaryCTA
              label={submitted ? 'بانتظار بقية الأصوات...' : 'تأكيد التصويت'}
              variant={submitted ? 'waiting' : 'default'}
              onClick={handleConfirmVote}
            />

            {isHost && (
              <button
                type="button"
                className="vote-host-override rim-button"
                onClick={onRevealResults}
              >
                كشف النتائج والانتقال للتخمين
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
            gameSummary={`${category} • 1 جاسوس • بدون مؤقت`}
            roomCode={roomCode}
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
              onRevealResults();
            }}
            onLeaveRoom={() => {
              setMenuOpen(false);
              onLeaveRoom();
            }}
          />
        </div>
      )}

      {toastMessage && (
        <div className="vote-toast-wrap">
          <Toast type="success" message={toastMessage} />
        </div>
      )}
    </div>
  );
}

export default SpyVote;
