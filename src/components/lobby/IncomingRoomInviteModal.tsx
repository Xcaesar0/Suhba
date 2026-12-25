import { useEffect } from 'react';
import { PrimaryCTA } from '../PrimaryCTA';
import { PlayerAvatarImg } from '../PlayerAvatarImg';
import { formatRoomCode } from '../../lib/rooms';
import { getGameDisplayName } from '../../lib/social';
import { COUP_HERO_IMAGE } from '../../lib/coupAssets';
import { SH_COVER_IMAGE } from '../../lib/secretHitlerAssets';
import spyIllustration from '../../assets/images/spy-hero-v2.webp';

export interface IncomingRoomInviteModalProps {
  open: boolean;
  gameId?: string | null;
  inviterName: string;
  inviterAvatarUrl?: string | null;
  roomCode: string;
  categoryName?: string | null;
  playerCount?: number;
  joining?: boolean;
  onAccept: () => void;
  onDecline: () => void;
}

export function IncomingRoomInviteModal({
  open,
  gameId = 'spy',
  inviterName,
  inviterAvatarUrl,
  roomCode,
  categoryName = 'عشوائي',
  playerCount = 1,
  joining = false,
  onAccept,
  onDecline,
}: IncomingRoomInviteModalProps) {
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !joining) {
        e.stopPropagation();
        e.stopImmediatePropagation();
        onDecline();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown, true);
    };
  }, [open, joining, onDecline]);

  if (!open) return null;

  const initial = (inviterName || 'ص').trim().charAt(0);
  const formattedCode = formatRoomCode(roomCode);
  const isCoup = gameId === 'coup';
  const isSecretHitler = gameId === 'secret-hitler';
  const gameTitle = getGameDisplayName(gameId);
  const gameArt = isCoup
    ? COUP_HERO_IMAGE
    : isSecretHitler
      ? SH_COVER_IMAGE
      : spyIllustration;
  const playersLabel =
    playerCount === 1
      ? 'لاعب واحد في الغرفة'
      : playerCount === 2
        ? 'لاعبان في الغرفة'
        : `${playerCount} لاعبين في الغرفة`;
  const gameMeta =
    isCoup || isSecretHitler
      ? playersLabel
      : `${categoryName || 'عشوائي'} • ${playersLabel}`;

  return (
    <div
      className="auth-backdrop incoming-invite-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`${inviterName} يدعوك للعب ${gameTitle}`}
      dir="rtl"
      onClick={(e) => {
        if (e.target === e.currentTarget && !joining) onDecline();
      }}
    >
      <div className="incoming-invite-card rim-emerald">
        {/* Sender Header */}
        <div className="incoming-invite__header">
          <div className="incoming-invite__avatar-ring rim-emerald">
            <div className="incoming-invite__avatar">
              <PlayerAvatarImg
                src={inviterAvatarUrl}
                alt=""
                className="incoming-invite__avatar-img"
                fallback={<span className="incoming-invite__avatar-initial">{initial}</span>}
              />
            </div>
            <span className="incoming-invite__online-dot" aria-hidden="true" />
          </div>

          <span className="incoming-invite__badge rim-emerald">دعوة إلى غرفة</span>

          <h2 className="incoming-invite__headline">
            {inviterName} يدعوك للعب {gameTitle}!
          </h2>
        </div>

        {/* Game & Room Preview Strip */}
        <div className="incoming-invite__strip rim-subtle">
          <div className="incoming-invite__game">
            <img
              src={gameArt}
              alt={gameTitle}
              className="incoming-invite__art"
            />
            <div className="incoming-invite__game-labels">
              <span className="incoming-invite__game-title">{gameTitle}</span>
              <span className="incoming-invite__game-meta">{gameMeta}</span>
            </div>
          </div>

          <span className="incoming-invite__code-pill rim-emerald" dir="ltr">
            {formattedCode}
          </span>
        </div>

        {/* Actions */}
        <div className="incoming-invite__actions">
          <PrimaryCTA
            label={joining ? 'جارٍ الانضمام...' : 'انضمام الآن'}
            variant={joining ? 'waiting' : 'default'}
            disabled={joining}
            className="incoming-invite__btn-accept"
            onClick={onAccept}
          />
          <button
            type="button"
            className="incoming-invite__btn-decline rim-button"
            disabled={joining}
            onClick={onDecline}
          >
            تجاهل
          </button>
        </div>
      </div>
    </div>
  );
}

export default IncomingRoomInviteModal;
