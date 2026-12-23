import { useEffect } from 'react';
import { PrimaryCTA } from '../PrimaryCTA';
import { formatRoomCode } from '../../lib/rooms';
import spyIllustration from '../../assets/images/spy-illustration.png';

export interface IncomingRoomInviteModalProps {
  open: boolean;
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
  const playersLabel =
    playerCount === 1
      ? 'لاعب واحد في الغرفة'
      : playerCount === 2
        ? 'لاعبان في الغرفة'
        : `${playerCount} لاعبين في الغرفة`;

  return (
    <div
      className="auth-backdrop incoming-invite-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`${inviterName} يدعوك للعب الجاسوس`}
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
              {inviterAvatarUrl ? (
                <img
                  src={inviterAvatarUrl}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="incoming-invite__avatar-img"
                />
              ) : (
                <span className="incoming-invite__avatar-initial">{initial}</span>
              )}
            </div>
            <span className="incoming-invite__online-dot" aria-hidden="true" />
          </div>

          <span className="incoming-invite__badge rim-emerald">دعوة إلى غرفة</span>

          <h2 className="incoming-invite__headline">
            {inviterName} يدعوك للعب الجاسوس!
          </h2>
        </div>

        {/* Game & Room Preview Strip */}
        <div className="incoming-invite__strip rim-subtle">
          <div className="incoming-invite__game">
            <img
              src={spyIllustration}
              alt="الجاسوس"
              className="incoming-invite__art"
            />
            <div className="incoming-invite__game-labels">
              <span className="incoming-invite__game-title">الجاسوس</span>
              <span className="incoming-invite__game-meta">
                {categoryName || 'عشوائي'} • {playersLabel}
              </span>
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
