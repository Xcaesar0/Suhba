import { useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { PrimaryCTA } from '../PrimaryCTA';
import closeAuthIcon from '../../assets/icons/close-auth.svg';
import copyEmeraldIcon from '../../assets/icons/copy-emerald.svg';
import copyLobbyIcon from '../../assets/icons/copy-lobby.svg';
import checkToastIcon from '../../assets/icons/check-toast.svg';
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
  const [codeCopied, setCodeCopied] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const codeTimerRef = useRef<number | null>(null);
  const linkTimerRef = useRef<number | null>(null);

  const clearCopyTimers = () => {
    if (codeTimerRef.current !== null) {
      window.clearTimeout(codeTimerRef.current);
      codeTimerRef.current = null;
    }
    if (linkTimerRef.current !== null) {
      window.clearTimeout(linkTimerRef.current);
      linkTimerRef.current = null;
    }
  };

  useEffect(() => {
    return clearCopyTimers;
  }, []);

  const rawCode = roomCode.replace(/\s+/g, '');
  const inviteUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/?join=${rawCode}`
      : `/?join=${rawCode}`;

  const qrMatrix = useMemo(() => {
    const qr = QRCode.create(inviteUrl, { errorCorrectionLevel: 'M' });
    const size = qr.modules.size;
    const data = qr.modules.data;
    const rects: { x: number; y: number }[] = [];
    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        if (data[y * size + x]) {
          rects.push({ x, y });
        }
      }
    }
    return { size, rects };
  }, [inviteUrl]);

  useEffect(() => {
    if (!open) {
      clearCopyTimers();
      setCodeCopied(false);
      setLinkCopied(false);
      return;
    }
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
              viewBox={`0 0 ${qrMatrix.size} ${qrMatrix.size}`}
              width={160}
              height={160}
              shapeRendering="crispEdges"
              className="invite-sheet__qr-svg"
              role="img"
              aria-label={`رمز QR للانضمام إلى الغرفة ${roomCode}`}
            >
              {qrMatrix.rects.map((cell) => (
                <rect
                  key={`${cell.y}-${cell.x}`}
                  x={cell.x}
                  y={cell.y}
                  width={1}
                  height={1}
                  fill="#000000"
                />
              ))}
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
            className={`invite-sheet__copy-code ${codeCopied ? 'rim-emerald' : 'rim-button'}`}
            data-copied={codeCopied ? 'true' : 'false'}
            onClick={() => {
              onCopyCode();
              setCodeCopied(true);
              if (codeTimerRef.current !== null) {
                window.clearTimeout(codeTimerRef.current);
              }
              codeTimerRef.current = window.setTimeout(() => {
                setCodeCopied(false);
                codeTimerRef.current = null;
              }, 1800);
            }}
            aria-label={`نسخ رمز الغرفة ${roomCode}`}
          >
            <span>نسخ الرمز</span>
            <img
              src={codeCopied ? checkToastIcon : copyEmeraldIcon}
              alt=""
              width={14}
              height={14}
              aria-hidden="true"
            />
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
            className={`invite-sheet__copy-link ${linkCopied ? 'rim-emerald' : 'rim-button'}`}
            data-copied={linkCopied ? 'true' : 'false'}
            onClick={() => {
              onCopyLink();
              setLinkCopied(true);
              if (linkTimerRef.current !== null) {
                window.clearTimeout(linkTimerRef.current);
              }
              linkTimerRef.current = window.setTimeout(() => {
                setLinkCopied(false);
                linkTimerRef.current = null;
              }, 1800);
            }}
          >
            <span>نسخ الرابط</span>
            <img
              src={linkCopied ? checkToastIcon : copyLobbyIcon}
              alt=""
              width={16}
              height={16}
              aria-hidden="true"
            />
          </button>
        </div>
      </div>
    </div>
  );
}

export default RoomInviteModal;
