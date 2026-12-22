import { useEffect, useMemo, useState } from 'react';
import { PrimaryCTA } from '../PrimaryCTA';
import closeAuthIcon from '../../assets/icons/close-auth.svg';
import copyEmeraldIcon from '../../assets/icons/copy-emerald.svg';
import copyLobbyIcon from '../../assets/icons/copy-lobby.svg';
import shareIcon from '../../assets/icons/share.svg';

export interface RoomInviteModalProps {
  open: boolean;
  roomCode: string;
  gameTitle?: string;
  onClose: () => void;
  onCopyCode: () => void;
  onCopyLink: () => void;
  onShare: () => void;
}

/** Deterministic crisp black SVG QR-style matrix generated from the real join URL. */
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

  const rawCode = roomCode.replace(/\s+/g, '');
  const inviteUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/?join=${rawCode}`
      : `/?join=${rawCode}`;

  const modules = useMemo(() => buildQrModules(inviteUrl), [inviteUrl]);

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
      className={`auth-backdrop ${isClosing ? 'auth-backdrop--closing' : ''}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) requestClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="دعوة الأصدقاء"
      dir="rtl"
    >
      <div className={`invite-sheet rim-card ${isClosing ? 'auth-sheet--closing' : ''}`}>
        <div className="auth-sheet__handle-wrap" aria-hidden="true">
          <span className="auth-sheet__handle" />
        </div>

        <header className="invite-sheet__header">
          <div className="invite-sheet__titles">
            <h2 className="invite-sheet__title">دعوة الأصدقاء</h2>
            <p className="invite-sheet__subtitle">
              شارك الرمز أو امسحه للانضمام فوراً
            </p>
          </div>
          <button
            type="button"
            className="auth-icon-btn rim-button"
            onClick={requestClose}
            aria-label="إغلاق"
          >
            <img src={closeAuthIcon} alt="" width={16} height={16} aria-hidden="true" />
          </button>
        </header>

        <div
          className="invite-sheet__qr-outer rim-emerald"
          aria-label={`رمز QR لغرفة ${gameTitle} ${roomCode}`}
        >
          <div className="invite-sheet__qr-white">
            <svg
              viewBox="0 0 21 21"
              width={160}
              height={160}
              shapeRendering="crispEdges"
              className="invite-sheet__qr-svg"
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
                      rx={0.12}
                      fill="#000000"
                    />
                  ) : null,
                ),
              )}
            </svg>
          </div>
        </div>

        <div className="invite-sheet__code-pill rim-emerald">
          <div className="invite-sheet__code-meta">
            <span className="invite-sheet__code-label">رمز الغرفة</span>
            <span className="invite-sheet__code-value" dir="ltr">
              {roomCode}
            </span>
          </div>

          <button
            type="button"
            className="invite-sheet__copy-code rim-button"
            onClick={onCopyCode}
            aria-label={`نسخ رمز الغرفة ${roomCode}`}
          >
            <span>نسخ الرمز</span>
            <img src={copyEmeraldIcon} alt="" width={14} height={14} aria-hidden="true" />
          </button>
        </div>

        <div className="invite-sheet__actions">
          <PrimaryCTA
            label="مشاركة الرابط"
            variant="default"
            className="invite-sheet__cta"
            leadingIcon={
              <img
                src={shareIcon}
                alt=""
                width={17}
                height={17}
                aria-hidden="true"
                className="invite-sheet__share-icon"
              />
            }
            onClick={onShare}
          />
          <button
            type="button"
            className="invite-sheet__copy-link rim-button"
            onClick={onCopyLink}
          >
            <span>نسخ الرابط</span>
            <img src={copyLobbyIcon} alt="" width={16} height={16} aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}

export default RoomInviteModal;
