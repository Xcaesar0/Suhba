import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  GameSettingsSheet,
  type SpyGameSettings,
} from './lobby/GameSettingsSheet';
import { ConfirmExitModal } from './lobby/ConfirmExitModal';
import { SpyRulesSheet } from './spy/SpyRulesSheet';
import {
  isSoundAndHapticsEnabled,
  playFeedback,
  setSoundAndHapticsEnabled,
} from '../lib/preferences';
import closeIcon from '../assets/icons/close.svg';
import copyIcon from '../assets/icons/copy.svg';
import checkToastIcon from '../assets/icons/check-toast.svg';
import chevronLeftIcon from '../assets/icons/chevron-left-rtl.svg';
import bookIcon from '../assets/icons/book.svg';
import soundIcon from '../assets/icons/sound.svg';
import slidersActiveIcon from '../assets/icons/sliders-active.svg';
import slidersMutedIcon from '../assets/icons/sliders-muted.svg';
import dotOnlineIcon from '../assets/icons/dot-online.svg';
import dotReconnectingIcon from '../assets/icons/dot-reconnecting.svg';
import moreIcon from '../assets/icons/more.svg';
import kickOutIcon from '../assets/icons/kick-out.svg';
import lobbyIcon from '../assets/icons/lobby.svg';
import stopIcon from '../assets/icons/stop.svg';
import leaveRtlIcon from '../assets/icons/leave-rtl.svg';

export type SideMenuRole = 'host' | 'player';

export interface SideMenuPlayer {
  id: string;
  name: string;
  initial: string;
  isHost?: boolean;
  status?: 'online' | 'reconnecting';
}

export interface InGameSideMenuProps {
  role: SideMenuRole;
  gameName?: string;
  gameSummary?: string;
  roomCode?: string;
  players?: SideMenuPlayer[];
  soundEnabled?: boolean;
  liveSettings?: SpyGameSettings;
  onToggleSound?: (enabled: boolean) => void;
  onCopyCode?: () => void;
  onClose?: () => void;
  onRules?: () => void;
  onSettings?: () => void;
  onSaveSettings?: (settings: SpyGameSettings) => void;
  onKickPlayer?: (playerId: string) => Promise<{ ok: boolean; error?: string } | void> | void;
  onBackToLobby?: () => void;
  onEndRound?: () => void;
  onLeaveRoom?: () => void;
  onPlayerMore?: (player: SideMenuPlayer) => void;
  /** Optional game-specific extra action rows inserted beneath Quick Actions. */
  extraActions?: ReactNode;
  /** Render inline inside showcases instead of fixed right-docked drawer positioning. */
  embedded?: boolean;
  className?: string;
}

const DEFAULT_PLAYERS: SideMenuPlayer[] = [
  { id: '1', name: 'سعد', initial: 'س', isHost: true, status: 'online' },
  { id: '2', name: 'فهد', initial: 'ف', status: 'online' },
  { id: '3', name: 'نورة', initial: 'ن', status: 'online' },
  { id: '4', name: 'خالد', initial: 'خ', status: 'reconnecting' },
];

export function InGameSideMenu({
  role,
  gameName = 'الجاسوس',
  gameSummary = 'مشاهير • 1 جاسوس • بدون مؤقت',
  roomCode = '482 910',
  players = DEFAULT_PLAYERS,
  soundEnabled: soundEnabledProp,
  liveSettings,
  onToggleSound,
  onCopyCode,
  onClose,
  onRules,
  onSettings,
  onSaveSettings,
  onKickPlayer,
  onBackToLobby,
  onEndRound,
  onLeaveRoom,
  onPlayerMore,
  extraActions,
  embedded = false,
  className = '',
}: InGameSideMenuProps) {
  const isHost = role === 'host';
  const [persistedSound, setPersistedSound] = useState<boolean>(() =>
    isSoundAndHapticsEnabled(),
  );
  const [rulesOpen, setRulesOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [openPlayerMenuId, setOpenPlayerMenuId] = useState<string | null>(null);
  const [confirmEndOpen, setConfirmEndOpen] = useState(false);
  const [confirmLeaveOpen, setConfirmLeaveOpen] = useState(false);
  const [pendingKick, setPendingKick] = useState<SideMenuPlayer | null>(null);
  const [codeCopied, setCodeCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const effectiveSound = embedded && typeof soundEnabledProp === 'boolean'
    ? soundEnabledProp
    : persistedSound;

  const handleToggleSound = () => {
    const next = !effectiveSound;
    setSoundAndHapticsEnabled(next);
    setPersistedSound(next);
    onToggleSound?.(next);
    if (next) playFeedback('tap');
  };

  const drawerClasses = [
    'suhba-drawer',
    embedded ? 'suhba-drawer--embedded' : 'suhba-drawer--fixed',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <>
      <aside className={drawerClasses} aria-label={`قائمة ${gameName}`} dir="rtl">
        <div className="suhba-drawer__body">
          {/* Header */}
          <header className="suhba-drawer__header">
            <div className="suhba-drawer__title-row">
              <div className="suhba-drawer__game-info">
                <h2 className="suhba-drawer__title">{gameName}</h2>
                <p className="suhba-drawer__summary">{gameSummary}</p>
              </div>
              <button
                type="button"
                className="suhba-drawer__close"
                onClick={onClose}
                aria-label="إغلاق القائمة"
              >
                <img
                  src={closeIcon}
                  alt=""
                  width={14}
                  height={14}
                  aria-hidden="true"
                />
              </button>
            </div>

            <button
              type="button"
              className={`suhba-drawer__room-code ${codeCopied ? 'rim-emerald' : ''}`}
              data-copied={codeCopied ? 'true' : 'false'}
              onClick={() => {
                playFeedback('success');
                setCodeCopied(true);
                if (copyTimerRef.current !== null) {
                  window.clearTimeout(copyTimerRef.current);
                }
                copyTimerRef.current = window.setTimeout(() => {
                  setCodeCopied(false);
                  copyTimerRef.current = null;
                }, 1800);
                onCopyCode?.();
              }}
              aria-label={`نسخ رمز الغرفة ${roomCode}`}
            >
              <span className="suhba-drawer__code-group">
                <span className="suhba-drawer__code-label">رمز الغرفة:</span>
                <span className="suhba-drawer__code-value" dir="ltr">
                  {roomCode}
                </span>
              </span>
              <img
                src={codeCopied ? checkToastIcon : copyIcon}
                alt=""
                width={14}
                height={14}
                aria-hidden="true"
                className="suhba-drawer__copy-icon"
              />
            </button>
          </header>

          <div className="suhba-drawer__hairline" />

          {/* Quick Actions */}
          <div className="suhba-drawer__section">
            <button
              type="button"
              className="suhba-drawer__row"
              onClick={() => {
                playFeedback('tap');
                if (onRules) onRules();
                else setRulesOpen(true);
              }}
            >
              <span className="suhba-drawer__row-main">
                <img
                  src={bookIcon}
                  alt=""
                  width={17}
                  height={17}
                  aria-hidden="true"
                />
                <span className="suhba-drawer__row-label">قواعد اللعبة</span>
              </span>
              <img
                src={chevronLeftIcon}
                alt=""
                width={14}
                height={14}
                aria-hidden="true"
                className="suhba-drawer__chevron"
              />
            </button>

            <div className="suhba-drawer__hairline suhba-drawer__hairline--soft" />

            <div className="suhba-drawer__row suhba-drawer__row--static">
              <span className="suhba-drawer__row-main">
                <img
                  src={soundIcon}
                  alt=""
                  width={17}
                  height={17}
                  aria-hidden="true"
                />
                <span className="suhba-drawer__row-label">الصوت والاهتزاز</span>
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={effectiveSound}
                aria-label="تبديل الصوت والاهتزاز"
                className={`suhba-toggle ${effectiveSound ? 'suhba-toggle--on' : ''}`}
                onClick={handleToggleSound}
              >
                <span className="suhba-toggle__thumb" />
              </button>
            </div>

            <div className="suhba-drawer__hairline suhba-drawer__hairline--soft" />

            <button
              type="button"
              className="suhba-drawer__row"
              onClick={() => {
                if (!isHost) return;
                playFeedback('tap');
                if (onSettings) onSettings();
                else setSettingsOpen(true);
              }}
              disabled={!isHost}
            >
              <span className="suhba-drawer__row-main">
                <img
                  src={isHost ? slidersActiveIcon : slidersMutedIcon}
                  alt=""
                  width={17}
                  height={17}
                  aria-hidden="true"
                />
                <span
                  className={`suhba-drawer__row-label ${!isHost ? 'suhba-drawer__row-label--muted' : ''}`}
                >
                  إعدادات اللعبة
                </span>
              </span>
              <span
                className={`suhba-drawer__badge ${!isHost ? 'suhba-drawer__badge--muted' : ''}`}
              >
                للجولة القادمة
              </span>
            </button>
          </div>

          {extraActions}

          <div className="suhba-drawer__hairline" />

          {/* Players Section */}
          <section className="suhba-drawer__players" aria-label="قائمة اللاعبين">
            <h3 className="suhba-drawer__section-title">
              اللاعبون ({players.length})
            </h3>

            {players.map((player, index) => {
              const isMenuOpen = openPlayerMenuId === player.id;
              return (
                <div key={player.id}>
                  {index > 0 && (
                    <div className="suhba-drawer__hairline suhba-drawer__hairline--faint" />
                  )}
                  <div className="suhba-drawer__player-row">
                    <div className="suhba-drawer__player-info">
                      <span
                        className={`suhba-drawer__avatar ${player.isHost ? 'suhba-drawer__avatar--host' : ''}`}
                        aria-hidden="true"
                      >
                        {player.initial}
                      </span>
                      <span
                        className={`suhba-drawer__player-name ${player.isHost ? 'suhba-drawer__player-name--host' : ''}`}
                      >
                        {player.name}
                      </span>
                      <img
                        src={
                          player.status === 'reconnecting'
                            ? dotReconnectingIcon
                            : dotOnlineIcon
                        }
                        alt={player.status === 'reconnecting' ? 'يعيد الاتصال' : 'متصل'}
                        width={6}
                        height={6}
                        className="suhba-drawer__status-dot"
                      />
                    </div>

                    {player.isHost ? (
                      <span className="suhba-drawer__host-badge">المضيف</span>
                    ) : isHost ? (
                      <div className="lobby-menu-anchor">
                        <button
                          type="button"
                          className="suhba-drawer__more-btn"
                          onClick={() => {
                            if (onPlayerMore) {
                              onPlayerMore(player);
                              return;
                            }
                            setOpenPlayerMenuId((prev) =>
                              prev === player.id ? null : player.id,
                            );
                          }}
                          aria-label={`خيارات ${player.name}`}
                          aria-expanded={isMenuOpen}
                        >
                          <img
                            src={moreIcon}
                            alt=""
                            width={14}
                            height={14}
                            aria-hidden="true"
                          />
                        </button>

                        {isMenuOpen && (
                          <div className="lobby-popover" role="menu">
                            <button
                              type="button"
                              role="menuitem"
                              className="lobby-popover__item lobby-popover__item--danger"
                              onClick={() => {
                                setOpenPlayerMenuId(null);
                                playFeedback('warning');
                                setPendingKick(player);
                              }}
                            >
                              <img
                                src={kickOutIcon}
                                alt=""
                                width={15}
                                height={15}
                                aria-hidden="true"
                              />
                              <span>طرد اللاعب</span>
                            </button>
                          </div>
                        )}
                      </div>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </section>
        </div>

        {/* Footer */}
        <footer className="suhba-drawer__footer">
          <div className="suhba-drawer__hairline" />

          {isHost && (
            <>
              <button
                type="button"
                className="suhba-drawer__footer-row"
                onClick={() => {
                  playFeedback('tap');
                  onBackToLobby?.();
                }}
              >
                <img
                  src={lobbyIcon}
                  alt=""
                  width={16}
                  height={16}
                  aria-hidden="true"
                />
                <span className="suhba-drawer__footer-label">العودة إلى الغرفة</span>
              </button>

              <div className="suhba-drawer__hairline suhba-drawer__hairline--soft" />

              <button
                type="button"
                className="suhba-drawer__footer-row suhba-drawer__footer-row--split"
                onClick={() => {
                  playFeedback('warning');
                  if (embedded) onEndRound?.();
                  else setConfirmEndOpen(true);
                }}
              >
                <span className="suhba-drawer__row-main">
                  <img
                    src={stopIcon}
                    alt=""
                    width={16}
                    height={16}
                    aria-hidden="true"
                  />
                  <span className="suhba-drawer__footer-label suhba-drawer__footer-label--warn">
                    إنهاء الجولة
                  </span>
                </span>
                <span className="suhba-drawer__confirm-hint">تأكيد</span>
              </button>

              <div className="suhba-drawer__hairline suhba-drawer__hairline--soft" />
            </>
          )}

          <button
            type="button"
            className="suhba-drawer__footer-row suhba-drawer__footer-row--leave"
            onClick={() => {
              playFeedback('warning');
              if (embedded) onLeaveRoom?.();
              else setConfirmLeaveOpen(true);
            }}
          >
            <img
              src={leaveRtlIcon}
              alt=""
              width={16}
              height={16}
              aria-hidden="true"
            />
            <span className="suhba-drawer__footer-label suhba-drawer__footer-label--danger">
              مغادرة الغرفة
            </span>
          </button>
        </footer>
      </aside>

      {!embedded && (
        <>
          <SpyRulesSheet open={rulesOpen} onClose={() => setRulesOpen(false)} />

          <GameSettingsSheet
            open={settingsOpen}
            playerCount={players.length}
            initialSettings={
              liveSettings ?? {
                category: 'الكل (عشوائي)',
                spiesCount: 1,
                questionRounds: 1,
              }
            }
            onClose={() => setSettingsOpen(false)}
            onSave={(next) => {
              playFeedback('success');
              onSaveSettings?.(next);
            }}
          />

          <ConfirmExitModal
            open={confirmEndOpen}
            title="إنهاء الجولة الحالية؟"
            subtitle="سيتم إنهاء الجولة الحالية وإعادة جميع اللاعبين إلى غرفة الانتظار."
            confirmLabel="إنهاء"
            cancelLabel="إلغاء"
            onCancel={() => setConfirmEndOpen(false)}
            onConfirm={() => {
              setConfirmEndOpen(false);
              playFeedback('confirm');
              if (onEndRound) onEndRound();
              else onBackToLobby?.();
            }}
          />

          <ConfirmExitModal
            open={confirmLeaveOpen}
            onCancel={() => setConfirmLeaveOpen(false)}
            onConfirm={() => {
              setConfirmLeaveOpen(false);
              playFeedback('confirm');
              onLeaveRoom?.();
            }}
          />

          <ConfirmExitModal
            open={Boolean(pendingKick)}
            title="طرد اللاعب؟"
            subtitle={
              pendingKick
                ? `هل أنت متأكد من طرد ${pendingKick.name} من الغرفة؟`
                : 'هل أنت متأكد من طرد اللاعب من الغرفة؟'
            }
            confirmLabel="طرد"
            cancelLabel="إلغاء"
            onCancel={() => setPendingKick(null)}
            onConfirm={() => {
              if (!pendingKick) return;
              const targetId = pendingKick.id;
              setPendingKick(null);
              playFeedback('confirm');
              void onKickPlayer?.(targetId);
            }}
          />
        </>
      )}
    </>
  );
}

export default InGameSideMenu;
