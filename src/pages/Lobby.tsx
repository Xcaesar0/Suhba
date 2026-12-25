import { useEffect, useRef, useState } from 'react';
import { PrimaryCTA } from '../components/PrimaryCTA';
import { PlayerAvatarImg } from '../components/PlayerAvatarImg';
import { Toast } from '../components/Toast';
import { useToast } from '../hooks/useToast';
import { isSoundEnabled, setSoundEnabledPref } from '../lib/preferences';
import { formatRoundsCount, formatSpiesCount } from '../lib/arabic';
import { getGameDisplayName } from '../lib/social';
import { playCue } from '../lib/feedback';
import {
  GameSettingsSheet,
  type CoupGameSettings,
  type SecretHitlerGameSettings,
  type SpyGameSettings,
} from '../components/lobby/GameSettingsSheet';
import {
  SwitchGameSheet,
  type PlayableGameId,
} from '../components/lobby/SwitchGameSheet';
import {
  COUP_HERO_IMAGE,
  formatCoupTimeoutLabel,
} from '../lib/coupAssets';
import { SH_COVER_IMAGE } from '../lib/secretHitlerAssets';
import {
  getSavedShNarratorPack,
  setSavedShNarratorPack,
} from '../lib/secretHitlerNarrator';
import { RoomInviteModal } from '../components/lobby/RoomInviteModal';
import { ConfirmExitModal } from '../components/lobby/ConfirmExitModal';
import { InviteFriendsSheet } from '../components/lobby/InviteFriendsSheet';
import spyIllustration from '../assets/images/spy-hero-v2.webp';
import soundLobbyIcon from '../assets/icons/sound-lobby.svg';
import leaveRtlLightIcon from '../assets/icons/leave-rtl-light.svg';
import chevronLeftLobbyIcon from '../assets/icons/chevron-left-lobby.svg';
import shareIcon from '../assets/icons/share.svg';
import copyLobbyIcon from '../assets/icons/copy-lobby.svg';
import checkToastIcon from '../assets/icons/check-toast.svg';
import moreLobbyIcon from '../assets/icons/more-lobby.svg';
import waitingDotIcon from '../assets/icons/waiting-dot.svg';
import userPlusMenuIcon from '../assets/icons/user-plus-menu.svg';
import crownMenuIcon from '../assets/icons/crown-menu.svg';
import kickOutIcon from '../assets/icons/kick-out.svg';

export type LobbyRole = 'host' | 'player';

export interface LobbyPlayer {
  id: string;
  name: string;
  initial: string;
  avatarUrl?: string | null;
  isHost?: boolean;
  isYou?: boolean;
  isGuest?: boolean;
  isReconnecting?: boolean;
  ready?: boolean;
}

export interface LobbyProps {
  role: LobbyRole;
  gameId?: PlayableGameId;
  roomId?: string;
  roomCode?: string;
  gameTitle?: string;
  gameSummary?: string;
  /** Visible when signed in with Google (defaults true for Figma preview). */
  showInviteFriends?: boolean;
  /** Optional live Supabase user & social state. */
  currentUserId?: string;
  inviterName?: string;
  isGuest?: boolean;
  friendIds?: string[];
  /** Optional live Supabase players override (when code param is present). */
  livePlayers?: LobbyPlayer[];
  /** Optional live Supabase settings override. */
  liveSettings?: SpyGameSettings;
  liveCoupSettings?: CoupGameSettings;
  liveSecretHitlerSettings?: SecretHitlerGameSettings;
  onToggleReady?: (nextReady: boolean) => void;
  onAddFriend?: (playerId: string) => Promise<{ ok: boolean; error?: string }> | void;
  onKickPlayer?: (playerId: string) => Promise<{ ok: boolean; error?: string }> | void;
  onTransferHost?: (playerId: string) => Promise<{ ok: boolean; error?: string }> | void;
  onSaveSettings?: (settings: SpyGameSettings) => Promise<{ ok: boolean; error?: string }> | void;
  onSaveCoupSettings?: (settings: CoupGameSettings) => Promise<{ ok: boolean; error?: string }> | void;
  onSaveSecretHitlerSettings?: (
    settings: SecretHitlerGameSettings,
  ) => Promise<{ ok: boolean; error?: string }> | void;
  onSelectGame?: (gameId: PlayableGameId) => Promise<{ ok: boolean; error?: string }> | void;
  onLeave: () => void;
  onOpenSettings?: () => void;
  onChangeGame?: () => void;
  onOpenQR?: () => void;
  onShareRoom?: () => void;
  onInviteFriends?: () => void;
  onStartGame?: () => Promise<{ ok: boolean; error?: string }> | void;
}

const INITIAL_HOST_PLAYERS: LobbyPlayer[] = [
  { id: 'saad', name: 'سعد', initial: 'س', isHost: true, ready: true },
  { id: 'fahad', name: 'فهد', initial: 'ف', ready: true },
  { id: 'noura', name: 'نورة', initial: 'ن', ready: true },
  { id: 'khalid', name: 'خالد', initial: 'خ', ready: false },
];

const INITIAL_PLAYER_PLAYERS: LobbyPlayer[] = [
  { id: 'saad', name: 'سعد', initial: 'س', isHost: true, ready: true },
  { id: 'khalid', name: 'خالد', initial: 'خ', isYou: true, ready: false },
  { id: 'fahad', name: 'فهد', initial: 'ف', ready: true },
  { id: 'noura', name: 'نورة', initial: 'ن', ready: true },
];

export function Lobby({
  role,
  gameId = 'spy',
  roomId,
  roomCode = '482 910',
  gameTitle = 'الجاسوس',
  gameSummary = 'عشوائي • 1 جاسوس • بدون مؤقت',
  showInviteFriends = true,
  currentUserId,
  inviterName,
  isGuest = false,
  friendIds = [],
  livePlayers,
  liveSettings,
  liveCoupSettings,
  liveSecretHitlerSettings,
  onToggleReady,
  onAddFriend,
  onKickPlayer,
  onTransferHost,
  onSaveSettings,
  onSaveCoupSettings,
  onSaveSecretHitlerSettings,
  onSelectGame,
  onLeave,
  onOpenSettings,
  onChangeGame,
  onOpenQR,
  onShareRoom,
  onInviteFriends,
  onStartGame,
}: LobbyProps) {
  const isHost = role === 'host';
  const [players, setPlayers] = useState<LobbyPlayer[]>(() =>
    livePlayers ?? (isHost ? INITIAL_HOST_PLAYERS : INITIAL_PLAYER_PLAYERS),
  );
  const [localGameId, setLocalGameId] = useState<PlayableGameId>(gameId);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => isSoundEnabled());
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const { toast, showToast } = useToast(2400);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [switchGameOpen, setSwitchGameOpen] = useState(false);
  const [inviteModalOpen, setInviteModalOpen] = useState(false);
  const [friendsOpen, setFriendsOpen] = useState(false);
  const [exitConfirmOpen, setExitConfirmOpen] = useState(false);
  const [pendingKick, setPendingKick] = useState<LobbyPlayer | null>(null);
  const [kickingPlayer, setKickingPlayer] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);
  const [startingGame, setStartingGame] = useState(false);
  const [codeCopied, setCodeCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);
  const [settings, setSettings] = useState<SpyGameSettings>(
    () =>
      liveSettings ?? {
        category: 'الكل (عشوائي)',
        spiesCount: 1,
        questionRounds: 2,
      },
  );
  const [coupSettings, setCoupSettings] = useState<CoupGameSettings>(
    () => liveCoupSettings ?? { responseTimeoutSec: null },
  );
  const [shSettings, setShSettings] = useState<SecretHitlerGameSettings>(
    () =>
      liveSecretHitlerSettings ?? {
        narratorEnabled: false,
        narratorVoicePack: getSavedShNarratorPack(),
      },
  );

  useEffect(() => {
    setLocalGameId(gameId);
  }, [gameId]);

  const selectedGame: PlayableGameId = localGameId;
  const isCoup = selectedGame === 'coup';
  const isSecretHitler = selectedGame === 'secret-hitler';
  const displayedPlayers = livePlayers ?? players;
  const activeSettings = liveSettings ?? settings;
  const activeCoupSettings = liveCoupSettings ?? coupSettings;
  const activeShSettings = liveSecretHitlerSettings ?? shSettings;

  const shortCategory =
    activeSettings.category === 'الكل (عشوائي)' ? 'عشوائي' : activeSettings.category;
  const spyLabel = formatSpiesCount(activeSettings.spiesCount);
  const roundsLabel = formatRoundsCount(activeSettings.questionRounds);
  const computedSummary = `${shortCategory} • ${spyLabel} • ${roundsLabel}`;
  const displaySummary =
    activeSettings.category === 'الكل (عشوائي)' &&
    activeSettings.spiesCount === 1 &&
    activeSettings.questionRounds === 2
      ? gameSummary
      : computedSummary;

  const activeGameTitle = isCoup
    ? 'الانقلاب'
    : isSecretHitler
      ? 'هتلر السري'
      : gameTitle;
  const coupTimeoutLabel = formatCoupTimeoutLabel(activeCoupSettings.responseTimeoutSec);
  const shNarratorLabel = activeShSettings.narratorEnabled ? 'الراوي مفعّل' : 'الراوي معطّل';

  useEffect(() => {
    if (livePlayers) return;
    setPlayers(isHost ? INITIAL_HOST_PLAYERS : INITIAL_PLAYER_PLAYERS);
    setOpenMenuId(null);
  }, [isHost, livePlayers]);

  useEffect(() => {
    if (!openMenuId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenuId(null);
    };
    const onClickOutside = () => setOpenMenuId(null);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('click', onClickOutside);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('click', onClickOutside);
    };
  }, [openMenuId]);

  const nonHostPlayers = displayedPlayers.filter((p) => !p.isHost);
  const readyCount = nonHostPlayers.filter((p) => p.ready).length;
  const totalNonHost = nonHostPlayers.length;
  const allReady = totalNonHost > 0 && readyCount === totalNonHost;
  const minPlayers = isSecretHitler ? 5 : isCoup ? 2 : 3;
  const hasMinPlayers = displayedPlayers.length >= minPlayers;
  const canStartGame = hasMinPlayers && allReady;

  const currentPlayer = displayedPlayers.find((p) => p.isYou);
  const isPlayerReady = Boolean(currentPlayer?.ready);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const handleCopyCode = async () => {
    const raw = roomCode.replace(/\s+/g, '');
    try {
      await navigator.clipboard.writeText(raw);
    } catch {
      // ignore clipboard restrictions in headless/sandbox environments
    }
    setCodeCopied(true);
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      setCodeCopied(false);
      copyTimerRef.current = null;
    }, 1800);
    playCue('copy');
    showToast('تم نسخ الرمز');
  };

  const handleDirectShare = async () => {
    const raw = roomCode.replace(/\s+/g, '');
    const inviteUrl = `${window.location.origin}/?join=${raw}`;
    const inviterName = currentPlayer?.name?.trim() || 'صديقك';
    const shareGameName = getGameDisplayName(gameId);
    const shareText = `${inviterName} يدعوك للانضمام إلى الغرفة في صحبة! انضم الآن:\n${inviteUrl}`;

    if (navigator.share) {
      try {
        await navigator.share({
          title: `صحبة — ${shareGameName}`,
          text: shareText,
          url: inviteUrl,
        });
        return;
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') return;
        // fallback to clipboard copy below
      }
    }

    try {
      await navigator.clipboard.writeText(shareText);
    } catch {
      // ignore clipboard errors
    }
    playCue('copy');
    showToast('تم نسخ الرابط');
  };

  const handleToggleReady = () => {
    const next = !isPlayerReady;
    playCue(next ? 'ready' : 'toggle-off');
    if (onToggleReady) {
      onToggleReady(next);
      return;
    }
    setPlayers((prev) =>
      prev.map((p) => (p.isYou ? { ...p, ready: !p.ready } : p)),
    );
  };

  const handleKickPlayer = (player: LobbyPlayer) => {
    setOpenMenuId(null);
    setPendingKick(player);
  };

  const confirmKickPlayer = async () => {
    if (!pendingKick || kickingPlayer) return;
    const target = pendingKick;
    setKickingPlayer(true);
    try {
      if (onKickPlayer) {
        const result = await onKickPlayer(target.id);
        setPendingKick(null);
        if (result && !result.ok) {
          showToast(result.error || 'تعذر طرد اللاعب، حاول مرة أخرى', 'error');
          return;
        }
        showToast(`تم طرد ${target.name}`, 'success');
        playCue('leave');
        return;
      }
      setPendingKick(null);
      setPlayers((prev) => prev.filter((p) => p.id !== target.id));
      playCue('leave');
      showToast(`تم طرد ${target.name}`, 'success');
    } finally {
      setKickingPlayer(false);
    }
  };

  const handleTransferHost = async (player: LobbyPlayer) => {
    if (actionBusy) return;
    setOpenMenuId(null);
    setActionBusy(true);
    try {
      if (onTransferHost) {
        const result = await onTransferHost(player.id);
        if (result && !result.ok) {
          showToast(result.error || 'تعذر نقل الإشراف، حاول مرة أخرى', 'error');
          return;
        }
        showToast(`تم نقل الإشراف إلى ${player.name}`, 'success');
        return;
      }
      showToast(`نقل الإشراف إلى ${player.name}`, 'success');
    } finally {
      setActionBusy(false);
    }
  };

  const handleAddFriend = async (player: LobbyPlayer) => {
    if (actionBusy) return;
    setOpenMenuId(null);
    setActionBusy(true);
    try {
      if (onAddFriend) {
        const result = await onAddFriend(player.id);
        if (result && !result.ok) {
          showToast(result.error || 'تعذر إرسال طلب الصداقة', 'error');
          return;
        }
        showToast(`تم إرسال طلب صداقة إلى ${player.name}`, 'success');
        return;
      }
      showToast(`تم إرسال طلب صداقة إلى ${player.name}`, 'success');
    } finally {
      setActionBusy(false);
    }
  };

  const handleStartGameClick = async () => {
    if (!canStartGame || startingGame) return;
    setStartingGame(true);
    try {
      const res = await onStartGame?.();
      if (res && !res.ok) {
        showToast(res.error || 'تعذر بدء اللعبة، حاول مرة أخرى', 'error');
      }
    } finally {
      setStartingGame(false);
    }
  };

  return (
    <div className="lobby-shell" dir="rtl" data-game={selectedGame}>
      <div className="lobby-page">
        {/* Top Bar */}
        <header className="lobby-topbar">
          <button
            type="button"
            className="lobby-icon-btn"
            onClick={() => setExitConfirmOpen(true)}
            aria-label="مغادرة الغرفة"
          >
            <img
              src={leaveRtlLightIcon}
              alt=""
              width={17}
              height={17}
              aria-hidden="true"
              className="lobby-leave-icon"
            />
          </button>

          <h1 className="lobby-topbar__title">غرفة الانتظار</h1>

          <button
            type="button"
            className={`lobby-icon-btn ${!soundEnabled ? 'lobby-icon-btn--muted' : ''}`}
            onClick={() => {
              setSoundEnabled((prev) => {
                const next = !prev;
                setSoundEnabledPref(next);
                playCue(next ? 'toggle-on' : 'toggle-off', { skipSoundGate: next });
                return next;
              });
            }}
            aria-label={soundEnabled ? 'كتم الصوت' : 'تشغيل الصوت'}
            aria-pressed={!soundEnabled}
          >
            <img
              src={soundLobbyIcon}
              alt=""
              width={17}
              height={17}
              aria-hidden="true"
            />
          </button>
        </header>

        {/* Scrollable Content */}
        <main className="lobby-content">
          {/* Selected Game Hero Banner */}
          <section
            className={`lobby-hero ${isSecretHitler ? 'lobby-hero--secret-hitler' : ''}`}
            aria-label={`اللعبة الحالية: ${activeGameTitle}`}
          >
            <img
              src={
                isCoup
                  ? COUP_HERO_IMAGE
                  : isSecretHitler
                    ? SH_COVER_IMAGE
                    : spyIllustration
              }
              alt={`شخصيات لعبة ${activeGameTitle}`}
              className={`lobby-hero__art ${isSecretHitler ? 'lobby-hero__art--secret-hitler' : ''}`}
            />
            <span
              className={`lobby-hero__scrim ${isSecretHitler ? 'lobby-hero__scrim--sh' : ''}`}
              aria-hidden="true"
            />

            <span className="lobby-live-badge">
              <span className="lobby-live-badge__dot" aria-hidden="true" />
              <span>اللعبة الحالية</span>
            </span>

            <div className="lobby-hero__bottom">
              <div className="lobby-hero__title-group">
                <h2 className="lobby-hero__title">{activeGameTitle}</h2>
                <p className="lobby-hero__meta">
                  {isCoup ? (
                    <>
                      <span dir="ltr">2–10</span> لاعبين • {coupTimeoutLabel}
                    </>
                  ) : isSecretHitler ? (
                    <>
                      <span dir="ltr">5–10</span> لاعبين • {shNarratorLabel}
                    </>
                  ) : (
                    displaySummary
                  )}
                </p>
              </div>

              {isHost && (
                <div className="lobby-host-controls">
                  <button
                    type="button"
                    className="lobby-settings-btn"
                    onClick={() => {
                      setSettingsOpen(true);
                      onOpenSettings?.();
                    }}
                    aria-label="إعدادات اللعبة"
                  >
                    <svg
                      width="15"
                      height="15"
                      viewBox="0 0 15 15"
                      fill="none"
                      aria-hidden="true"
                      className="lobby-accent-icon--bright"
                    >
                      <path
                        d="M2.5 13.125V8.75M2.5 6.25V1.875M7.5 13.125V7.5M7.5 5V1.875M12.5 13.125V10M12.5 7.5V1.875M0.625 8.75H4.375M5.625 5H9.375M10.625 10H14.375"
                        stroke="currentColor"
                        strokeWidth="1.25"
                        strokeLinecap="round"
                      />
                    </svg>
                  </button>
                  <button
                    type="button"
                    className="lobby-change-btn"
                    onClick={() => {
                      setSwitchGameOpen(true);
                      onChangeGame?.();
                    }}
                  >
                    <span>تغيير</span>
                    <img
                      src={chevronLeftLobbyIcon}
                      alt=""
                      width={13}
                      height={13}
                      aria-hidden="true"
                    />
                  </button>
                </div>
              )}
            </div>
          </section>

          {/* Compact Room Code Strip */}
          <section className="lobby-code-strip" aria-label="رمز الغرفة">
            <button
              type="button"
              className="lobby-code-group"
              onClick={handleCopyCode}
              aria-label={`نسخ رمز الغرفة ${roomCode}`}
            >
              <span className="lobby-code-label">رمز الغرفة</span>
              <span className="lobby-code-value" dir="ltr">
                {roomCode}
              </span>
              <span className="lobby-code-hint">اضغط على الرقم للنسخ</span>
            </button>

            <div className="lobby-invite-btns">
              <button
                type="button"
                className={`lobby-mini-btn ${codeCopied ? 'lobby-mini-btn--emerald' : ''}`}
                onClick={handleCopyCode}
                aria-label="نسخ رمز الغرفة"
                data-copied={codeCopied ? 'true' : 'false'}
              >
                <img
                  src={codeCopied ? checkToastIcon : copyLobbyIcon}
                  alt=""
                  width={15}
                  height={15}
                  aria-hidden="true"
                />
              </button>
              <button
                type="button"
                className="lobby-mini-btn lobby-mini-btn--emerald"
                onClick={() => {
                  setInviteModalOpen(true);
                  onOpenQR?.();
                }}
                aria-label="عرض رمز QR"
              >
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 15 15"
                  fill="none"
                  aria-hidden="true"
                  className="lobby-accent-icon"
                >
                  <path
                    d="M2.8125 1.875H5.3125C5.83027 1.875 6.25 2.29473 6.25 2.8125V5.3125C6.25 5.83027 5.83027 6.25 5.3125 6.25H2.8125C2.29473 6.25 1.875 5.83027 1.875 5.3125V2.8125C1.875 2.29473 2.29473 1.875 2.8125 1.875Z"
                    stroke="currentColor"
                    strokeWidth="1.1875"
                  />
                  <path
                    d="M9.6875 1.875H12.1875C12.7053 1.875 13.125 2.29473 13.125 2.8125V5.3125C13.125 5.83027 12.7053 6.25 12.1875 6.25H9.6875C9.16973 6.25 8.75 5.83027 8.75 5.3125V2.8125C8.75 2.29473 9.16973 1.875 9.6875 1.875Z"
                    stroke="currentColor"
                    strokeWidth="1.1875"
                  />
                  <path
                    d="M2.8125 8.75H5.3125C5.83027 8.75 6.25 9.16973 6.25 9.6875V12.1875C6.25 12.7053 5.83027 13.125 5.3125 13.125H2.8125C2.29473 13.125 1.875 12.7053 1.875 12.1875V9.6875C1.875 9.16973 2.29473 8.75 2.8125 8.75Z"
                    stroke="currentColor"
                    strokeWidth="1.1875"
                  />
                  <path
                    d="M12.5 8.75V10.625M8.75 12.5H12.5M8.75 8.75H10.625V10.625H8.75V8.75Z"
                    stroke="currentColor"
                    strokeWidth="1.1875"
                    strokeLinecap="round"
                  />
                </svg>
              </button>
              <button
                type="button"
                className="lobby-mini-btn"
                onClick={() => {
                  void handleDirectShare();
                  onShareRoom?.();
                }}
                aria-label="مشاركة الغرفة"
              >
                <img src={shareIcon} alt="" width={15} height={15} aria-hidden="true" />
              </button>
            </div>
          </section>

          {/* Players List */}
          <section className="lobby-players" aria-label="قائمة اللاعبين">
            <div className="lobby-players__header">
              <h2 className="lobby-players__title">اللاعبون ({displayedPlayers.length})</h2>
              <span className="lobby-ready-pill">
                {readyCount}/{totalNonHost} جاهز
              </span>
            </div>

            <div className="lobby-players__list">
              {displayedPlayers.map((player, idx) => {
                const isMenuOpen = openMenuId === player.id;
                const showHairline = idx > 0 && !player.isYou && !displayedPlayers[idx - 1]?.isYou;
                return (
                  <div key={player.id} className="lobby-player-item">
                    {showHairline && <span className="lobby-hairline" aria-hidden="true" />}

                    <div
                      className={`lobby-player-row ${player.isYou ? 'lobby-player-row--you' : ''}`}
                    >
                      <div className="lobby-player-info">
                        <span
                          className={`lobby-avatar ${
                            player.isHost
                              ? 'lobby-avatar--host'
                              : player.isYou
                                ? 'lobby-avatar--you'
                                : ''
                          }`}
                          aria-hidden="true"
                        >
                          <PlayerAvatarImg
                            src={player.avatarUrl}
                            alt=""
                            fallback={player.initial}
                          />
                        </span>
                        <div className="lobby-player-meta">
                          <span
                            className={`lobby-player-name ${
                              player.isHost || player.isYou ? 'lobby-player-name--bold' : ''
                            }`}
                          >
                            {player.name}
                            {player.isYou ? ' (أنت)' : ''}
                          </span>
                          {player.isReconnecting ? (
                            <span
                              className="lobby-status"
                              style={{ color: '#fcd34d' }}
                            >
                              <span
                                aria-hidden="true"
                                style={{
                                  width: 6,
                                  height: 6,
                                  borderRadius: '50%',
                                  backgroundColor: '#f59e0b',
                                  display: 'inline-block',
                                }}
                              />
                              <span>يعيد الاتصال</span>
                            </span>
                          ) : !player.isHost ? (
                            <span
                              className={`lobby-status ${
                                player.ready ? 'lobby-status--ready' : 'lobby-status--waiting'
                              }`}
                            >
                              {player.ready ? (
                                <svg
                                  width="11"
                                  height="11"
                                  viewBox="0 0 11 11"
                                  fill="none"
                                  aria-hidden="true"
                                  className="lobby-ready-check-icon"
                                >
                                  <circle cx="5.5" cy="5.5" r="4.58333" fill="currentColor" />
                                  <path
                                    d="M3.4375 5.59167L4.8125 6.96667L7.5625 4.125"
                                    stroke="var(--game-accent-ink)"
                                    strokeWidth="1.19167"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                  />
                                </svg>
                              ) : (
                                <img
                                  src={waitingDotIcon}
                                  alt=""
                                  width={7}
                                  height={7}
                                  aria-hidden="true"
                                />
                              )}
                              <span>{player.ready ? 'جاهز' : 'غير جاهز'}</span>
                            </span>
                          ) : null}
                        </div>
                      </div>

                      <div className="lobby-player-actions" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        {player.isHost && (
                          <span className="lobby-host-badge">
                            <svg
                              width="11"
                              height="11"
                              viewBox="0 0 11 11"
                              fill="none"
                              aria-hidden="true"
                            >
                              <path
                                d="M1.375 8.25L2.29167 3.20833L4.58333 5.04167L5.5 2.75L6.41667 5.04167L8.70833 3.20833L9.625 8.25H1.375Z"
                                fill="currentColor"
                              />
                            </svg>
                            <span>المضيف</span>
                          </span>
                        )}

                        {(() => {
                          const isSelf = Boolean(player.isYou || (isHost && player.isHost));
                          const canAddFriend =
                            !isGuest &&
                            !isSelf &&
                            !player.isGuest &&
                            !friendIds.includes(player.id);
                          const canManageHost = isHost && !isSelf && !player.isHost;
                          const showMoreMenu = !isSelf && (canAddFriend || canManageHost);

                          if (!showMoreMenu) {
                            return player.isHost ? null : (
                              <span className="lobby-row-spacer" aria-hidden="true" />
                            );
                          }

                          return (
                            <div
                              className="lobby-menu-anchor"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <button
                                type="button"
                                className={`lobby-more-btn ${isMenuOpen ? 'lobby-more-btn--open' : ''}`}
                                aria-label={`خيارات ${player.name}`}
                                aria-expanded={isMenuOpen}
                                onClick={() =>
                                  setOpenMenuId((prev) => (prev === player.id ? null : player.id))
                                }
                              >
                                <img
                                  src={moreLobbyIcon}
                                  alt=""
                                  width={16}
                                  height={16}
                                  aria-hidden="true"
                                />
                              </button>

                              {isMenuOpen && (
                                <div className="lobby-popover" role="menu">
                                  {canAddFriend && (
                                    <button
                                      type="button"
                                      role="menuitem"
                                      className="lobby-popover__item"
                                      onClick={() => {
                                        void handleAddFriend(player);
                                      }}
                                    >
                                      <img
                                        src={userPlusMenuIcon}
                                        alt=""
                                        width={15}
                                        height={15}
                                        aria-hidden="true"
                                      />
                                      <span>إضافة صديق</span>
                                    </button>
                                  )}
                                  {canAddFriend && canManageHost && (
                                    <span className="lobby-popover__hairline" aria-hidden="true" />
                                  )}
                                  {canManageHost && (
                                    <>
                                      <button
                                        type="button"
                                        role="menuitem"
                                        className="lobby-popover__item"
                                        onClick={() => handleTransferHost(player)}
                                      >
                                        <img
                                          src={crownMenuIcon}
                                          alt=""
                                          width={15}
                                          height={15}
                                          aria-hidden="true"
                                        />
                                        <span>نقل الإشراف</span>
                                      </button>
                                      <span className="lobby-popover__hairline" aria-hidden="true" />
                                      <button
                                        type="button"
                                        role="menuitem"
                                        className="lobby-popover__item lobby-popover__item--danger"
                                        onClick={() => handleKickPlayer(player)}
                                      >
                                        <img
                                          src={kickOutIcon}
                                          alt=""
                                          width={15}
                                          height={15}
                                          aria-hidden="true"
                                        />
                                        <span>طرد</span>
                                      </button>
                                    </>
                                  )}
                                </div>
                              )}
                            </div>
                          );
                        })()}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Invite Friend Row */}
          {showInviteFriends && (
            <button
              type="button"
              className="lobby-invite-row"
              onClick={() => {
                setFriendsOpen(true);
                onInviteFriends?.();
              }}
            >
              <span className="lobby-invite-row__info">
                <span className="lobby-invite-row__badge" aria-hidden="true">
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 16 16"
                    fill="none"
                    aria-hidden="true"
                    className="lobby-accent-icon"
                  >
                    <path
                      d="M10.6667 14V12.6667C10.6667 11.9594 10.3857 11.2811 9.88562 10.781C9.38552 10.281 8.70724 10 8 10H3.33333C2.62609 10 1.94781 10.281 1.44772 10.781C0.947618 11.2811 0.666666 11.9594 0.666666 12.6667V14M13.3333 5.33333V9.33333M15.3333 7.33333H11.3333M5.66667 7.33333C6.37391 7.33333 7.05219 7.05238 7.55228 6.55228C8.05238 6.05219 8.33333 5.37391 8.33333 4.66667C8.33333 3.95942 8.05238 3.28115 7.55228 2.78105C7.05219 2.28095 6.37391 2 5.66667 2C4.95942 2 4.28115 2.28095 3.78105 2.78105C3.28095 3.28115 3 3.95942 3 4.66667C3 5.37391 3.28095 6.05219 3.78105 6.55228C4.28115 7.05238 4.95942 7.33333 5.66667 7.33333Z"
                      stroke="currentColor"
                      strokeWidth="1.26667"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>
                <span className="lobby-invite-row__labels">
                  <span className="lobby-invite-row__title">دعوة صديق</span>
                  <span className="lobby-invite-row__subtitle">
                    ادعُ أصدقاءك المتصلين إلى الغرفة
                  </span>
                </span>
              </span>
              <svg
                width="14"
                height="14"
                viewBox="0 0 14 14"
                fill="none"
                aria-hidden="true"
                className="lobby-invite-row__chevron"
              >
                <path
                  d="M8.75 10.5L5.25 7L8.75 3.5"
                  stroke="currentColor"
                  strokeWidth="1.34167"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          )}
        </main>

        {/* Sticky Bottom CTA Zone */}
        <footer className="lobby-footer">
          <div className="lobby-footer__inner">
            {isHost ? (
              <PrimaryCTA
                label={
                  startingGame
                    ? 'جارٍ البدء...'
                    : !hasMinPlayers
                      ? `يلزم ${minPlayers} لاعبين على الأقل للبدء`
                      : allReady
                        ? 'ابدأ اللعبة'
                        : `في انتظار جاهزية الجميع (${readyCount}/${totalNonHost})`
                }
                variant={canStartGame && !startingGame ? 'default' : 'waiting'}
                disabled={!canStartGame || startingGame}
                onClick={() => {
                  void handleStartGameClick();
                }}
              />
            ) : (
              <PrimaryCTA
                label={isPlayerReady ? 'جاهز' : 'أنا جاهز'}
                variant={isPlayerReady ? 'ready' : 'default'}
                onClick={handleToggleReady}
              />
            )}
          </div>
        </footer>
      </div>

      {/* Lobby Overlays */}
      {isHost && (
        <GameSettingsSheet
          open={settingsOpen}
          gameId={selectedGame}
          playerCount={displayedPlayers.length}
          initialSettings={activeSettings}
          initialCoupSettings={activeCoupSettings}
          initialSecretHitlerSettings={activeShSettings}
          onClose={() => setSettingsOpen(false)}
          onSave={(next) => {
            void (async () => {
              const res = await onSaveSettings?.(next);
              if (res && !res.ok) {
                showToast(res.error || 'تعذر حفظ الإعدادات، حاول مرة أخرى', 'error');
                return;
              }
              setSettings(next);
              showToast('تم حفظ الإعدادات', 'success');
            })();
          }}
          onSaveCoup={(next) => {
            void (async () => {
              const res = await onSaveCoupSettings?.(next);
              if (res && !res.ok) {
                showToast(res.error || 'تعذر حفظ الإعدادات، حاول مرة أخرى', 'error');
                return;
              }
              setCoupSettings(next);
              showToast('تم حفظ الإعدادات', 'success');
            })();
          }}
          onSaveSecretHitler={(next) => {
            void (async () => {
              const normalizedNext: SecretHitlerGameSettings = {
                narratorEnabled: next.narratorEnabled,
                narratorVoicePack: setSavedShNarratorPack(next.narratorVoicePack),
              };
              const res = await onSaveSecretHitlerSettings?.(normalizedNext);
              if (res && !res.ok) {
                showToast(res.error || 'تعذر حفظ الإعدادات، حاول مرة أخرى', 'error');
                return;
              }
              setShSettings(normalizedNext);
              showToast('تم حفظ الإعدادات', 'success');
            })();
          }}
        />
      )}

      {isHost && (
        <SwitchGameSheet
          open={switchGameOpen}
          currentGameId={selectedGame}
          playerCount={displayedPlayers.length}
          onClose={() => setSwitchGameOpen(false)}
          onSelectGame={(nextGame) => {
            void (async () => {
              const res = await onSelectGame?.(nextGame);
              if (res && !res.ok) {
                showToast(res.error || 'تعذر تغيير اللعبة، حاول مرة أخرى', 'error');
                return;
              }
              setLocalGameId(nextGame);
              showToast(
                nextGame === 'coup'
                  ? 'تم التبديل إلى الانقلاب'
                  : nextGame === 'secret-hitler'
                    ? 'تم التبديل إلى هتلر السري'
                    : 'تم التبديل إلى الجاسوس',
                'success',
              );
            })();
          }}
        />
      )}

      <RoomInviteModal
        open={inviteModalOpen}
        roomCode={roomCode}
        gameTitle={activeGameTitle}
        onClose={() => setInviteModalOpen(false)}
        onCopyCode={handleCopyCode}
        onCopyLink={async () => {
          const url = `${window.location.origin}/?join=${roomCode.replace(/\s+/g, '')}`;
          try {
            await navigator.clipboard.writeText(url);
          } catch {
            // ignore clipboard errors
          }
          playCue('copy');
    showToast('تم نسخ الرابط');
        }}
        onShare={() => {
          void handleDirectShare();
        }}
      />

      <InviteFriendsSheet
        open={friendsOpen}
        gameId={selectedGame}
        gameTitle={activeGameTitle}
        roomId={roomId}
        roomCode={roomCode}
        categoryName={shortCategory}
        playerCount={displayedPlayers.length}
        currentUserId={currentUserId}
        inviterName={inviterName || currentPlayer?.name}
        onClose={() => setFriendsOpen(false)}
        onOpenShareModal={() => setInviteModalOpen(true)}
        onInviteSent={(name) => showToast(`تم إرسال الدعوة إلى ${name}`, 'success')}
        onInviteError={(msg) => showToast(msg, 'error')}
      />

      <ConfirmExitModal
        open={exitConfirmOpen}
        onCancel={() => setExitConfirmOpen(false)}
        onConfirm={() => {
          setExitConfirmOpen(false);
          playCue('leave');
          onLeave();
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
        confirmLabel={kickingPlayer ? 'جارٍ الطرد...' : 'طرد'}
        cancelLabel="إلغاء"
        onCancel={() => {
          if (!kickingPlayer) setPendingKick(null);
        }}
        onConfirm={() => {
          void confirmKickPlayer();
        }}
      />

      {/* Floating Toast */}
      {toast && (
        <div className="lobby-toast-wrap">
          <Toast type={toast.type} message={toast.message} />
        </div>
      )}
    </div>
  );
}

export default Lobby;
