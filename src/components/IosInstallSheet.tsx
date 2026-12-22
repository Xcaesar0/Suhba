import { useEffect } from 'react';
import { PrimaryCTA } from './PrimaryCTA';
import closeAuthIcon from '../assets/icons/close-auth.svg';

export interface IosInstallSheetProps {
  open: boolean;
  onClose: () => void;
}

export function IosInstallSheet({ open, onClose }: IosInstallSheetProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="auth-backdrop"
      dir="rtl"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="ios-install-title"
    >
      <div className="auth-sheet rim-card ios-install-sheet">
        <div className="auth-sheet__handle-wrap" aria-hidden="true">
          <span className="auth-sheet__handle" />
        </div>

        <header className="overlay-header">
          <h2 id="ios-install-title" className="overlay-title ios-install-title">
            تثبيت صحبة على شاشتك الرئيسية
          </h2>
          <button
            type="button"
            className="auth-icon-btn rim-button"
            onClick={onClose}
            aria-label="إغلاق"
          >
            <img src={closeAuthIcon} alt="" width={16} height={16} aria-hidden="true" />
          </button>
        </header>

        <ol className="ios-install-steps">
          <li className="ios-install-step rim-subtle">
            <span className="ios-install-num rim-emerald" aria-hidden="true">1</span>
            <p className="ios-install-text">
              اضغط على زر <strong>المشاركة (Share)</strong> في شريط Safari بالأسفل.
            </p>
          </li>
          <li className="ios-install-step rim-subtle">
            <span className="ios-install-num rim-emerald" aria-hidden="true">2</span>
            <p className="ios-install-text">
              اختر <strong>إضافة إلى الشاشة الرئيسية (Add to Home Screen)</strong>.
            </p>
          </li>
        </ol>

        <PrimaryCTA label="فهمت" variant="default" onClick={onClose} />
      </div>
    </div>
  );
}

export default IosInstallSheet;
