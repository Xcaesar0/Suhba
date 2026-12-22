import { useEffect, useMemo, useState } from 'react';
import { PrimaryCTA } from '../PrimaryCTA';
import closeAuthIcon from '../../assets/icons/close-auth.svg';
import copyLobbyIcon from '../../assets/icons/copy-lobby.svg';
import shareIcon from '../../assets/icons/share.svg';
import linkEmeraldIcon from '../../assets/icons/link-emerald.svg';

export interface RoomInviteModalProps {
  open: boolean;
  roomCode: string;
  gameTitle?: string;
  onClose: () => void;
  onCopyCode: () => void;
  onCopyLink: () => void;
  onShare: () => void;
}

/** Deterministic crisp SVG QR-style matrix generated from the 6-digit room code. */
function buildQrModules(seedStr: string): boolean[][] {
  const size = 21;
  const grid: boolean[][] = Array.from({ length: size }, () =>
    Array.from({ length: size }, () => false),
  );

  const drawFinder = (r0: number, c0: number) => {
    for (let r = 0; r < 7; r += 1) {
      for (let c = 0; c < 7; c += 1) {
        const isEdge = r === 0 || r === 6 || c === 0 || c === 6;
        const isCore = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        grid[r0 + r][c0 + c] = isEdge || isCore;
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  let hash = 2166136261;
  for (let i = 0; i < seedStr.length; i += 1) {
    hash ^= seedStr.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      const inTopLeft = r < 8 && c < 8;
      const inTopRight = r < 8 && c >= size - 8;
      const inBottomLeft = r >= size - 8 && c < 8;
      if (inTopLeft || inTopRight || inBottomLeft) continue;
      hash ^= (r * 31 + c * 17) & 0xff;
      hash = Math.imul(hash, 16777619);
      grid[r][c] = (hash & 1) === 1;
    }
  }

  return grid;
}

export function RoomInviteModal({
  open,
  roomCode,
  gameTitle = 'الجاسوس',
  onClose,
  onCopyCode,
  onCopyLink,
  onShare,
}: RoomInviteModalProps) {
  const [isClosing, setIsClosing] = useState(false);

  const modules = useMemo(
    () => buildQrModules(roomCode.replace(/\s+/g, '')),
    [roomCode],
  );

  useEffect(() => {
    if (!open) return;
    setIsClosing(false);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') requestClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  if (!open) return null;

  const requestClose = () => {
    if (isClosing) return;
    setIsClosing(true);
    setTimeout(() => {
      setIsClosing(false);
      onClose();
    }, 180);
  };

  return (
    <div
      className={`auth-backdrop invite-modal-backdrop ${isClosing ? 'auth-backdrop--closing' : ''}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) requestClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="دعوة إلى غرفة"
      dir="rtl"
    >
      <div className={`invite-modal rim-emerald ${isClosing ? 'auth-sheet--closing' : ''}`}>
        <button
          type="button"
          className="auth-icon-btn rim-button invite-modal__close"
          onClick={requestClose}
          aria-label="إغلاق"
        >
          <img src={closeAuthIcon} alt="" width={16} height={16} aria-hidden="true" />
        </button>

        <span className="invite-modal__badge rim-emerald">دعوة إلى غرفة</span>

        <h2 className="invite-modal__title">شارك غرفة {gameTitle}</h2>

        <div className="invite-modal__qr-frame rim-card" aria-label={`رمز QR للغرفة ${roomCode}`}>
          <svg
            viewBox="0 0 21 21"
            width={164}
            height={164}
            shapeRendering="crispEdges"
            className="invite-modal__qr-svg"
          >
            {modules.map((row, rIdx) =>
              row.map((filled, cIdx) =>
                filled ? (
                  <rect
                    key={`${rIdx}-${cIdx}`}
                    x={cIdx}
                    y={rIdx}
                    width={1}
                    height={1}
                    rx={0.18}
                    fill="#ecfdf5"
                  />
                ) : null,
              ),
            )}
          </svg>
        </div>

        <button
          type="button"
          className="invite-modal__code-pill rim-emerald"
          onClick={onCopyCode}
          aria-label={`نسخ رمز الغرفة ${roomCode}`}
        >
          <span className="invite-modal__code-label">رمز الغرفة</span>
          <span className="invite-modal__code-value" dir="ltr">
            {roomCode}
          </span>
          <img src={copyLobbyIcon} alt="" width={15} height={15} aria-hidden="true" />
        </button>

        <div className="invite-modal__actions">
          <PrimaryCTA
            label="مشاركة الرابط"
            variant="default"
            className="invite-modal__cta"
            leadingIcon={
              <img src={shareIcon} alt="" width={17} height={17} aria-hidden="true" className="invite-modal__share-icon" />
            }
            onClick={onShare}
          />
          <button
            type="button"
            className="invite-modal__copy-link rim-button"
            onClick={onCopyLink}
          >
            <img src={linkEmeraldIcon} alt="" width={15} height={15} aria-hidden="true" />
            <span>نسخ الرابط</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export default RoomInviteModal;
