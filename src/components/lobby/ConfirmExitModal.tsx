import { useEffect, useState } from 'react';
import leaveCoralIcon from '../../assets/icons/leave-coral.svg';

export interface ConfirmExitModalProps {
  open: boolean;
  title?: string;
  subtitle?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ConfirmExitModal({
  open,
  title = 'مغادرة الغرفة؟',
  subtitle = 'هل أنت متأكد من رغبتك في الخروج من غرفة الانتظار؟',
  confirmLabel = 'مغادرة',
  cancelLabel = 'إلغاء',
  onCancel,
  onConfirm,
}: ConfirmExitModalProps) {
  const [isClosing, setIsClosing] = useState(false);

  useEffect(() => {
    if (!open) return;
    setIsClosing(false);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        e.stopImmediatePropagation();
        requestClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [open]);

  if (!open) return null;

  const requestClose = () => {
    if (isClosing) return;
    setIsClosing(true);
    setTimeout(() => {
      setIsClosing(false);
      onCancel();
    }, 180);
  };

  return (
    <div
      className={`auth-backdrop confirm-exit-backdrop ${isClosing ? 'auth-backdrop--closing' : ''}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) requestClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={title}
      dir="rtl"
    >
      <div className={`confirm-exit-dialog rim-card ${isClosing ? 'auth-sheet--closing' : ''}`}>
        <span className="confirm-exit-badge" aria-hidden="true">
          <img src={leaveCoralIcon} alt="" width={24} height={24} />
        </span>

        <div className="confirm-exit-copy">
          <h2 className="confirm-exit-title">{title}</h2>
          <p className="confirm-exit-subtitle">{subtitle}</p>
        </div>

        <div className="confirm-exit-actions">
          <button
            type="button"
            className="confirm-exit-btn confirm-exit-btn--cancel rim-button"
            onClick={requestClose}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            className="confirm-exit-btn confirm-exit-btn--leave"
            onClick={() => {
              setIsClosing(false);
              onConfirm();
            }}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export default ConfirmExitModal;
