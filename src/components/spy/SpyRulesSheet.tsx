import { useEffect, useState } from 'react';
import { SPY_GUIDEBOOK } from '../../data/games';
import closeAuthIcon from '../../assets/icons/close-auth.svg';

export interface SpyRulesSheetProps {
  open: boolean;
  onClose: () => void;
}

export function SpyRulesSheet({ open, onClose }: SpyRulesSheetProps) {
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
      aria-label="قواعد اللعبة"
      dir="rtl"
    >
      <div className={`auth-sheet rim-card spy-rules-sheet ${isClosing ? 'auth-sheet--closing' : ''}`}>
        <div className="auth-sheet__handle-wrap" aria-hidden="true">
          <span className="auth-sheet__handle" />
        </div>

        <header className="overlay-header">
          <div className="invite-sheet__titles">
            <h2 className="overlay-title">{SPY_GUIDEBOOK.headerTitle}</h2>
            <p className="invite-sheet__subtitle">{SPY_GUIDEBOOK.meta}</p>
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

        <div className="spy-rules-sheet__body">
          {SPY_GUIDEBOOK.steps.map((step) => (
            <div key={step.numeral} className="guide-step">
              <span className="guide-step__badge" aria-hidden="true">
                {step.numeral}
              </span>
              <div className="guide-step__text">
                <h3 className="guide-step__title">{step.title}</h3>
                <p className="guide-step__desc">{step.description}</p>
                {step.note && (
                  <p className="guide-step__note">{step.note}</p>
                )}
              </div>
            </div>
          ))}

          <div className="guide-tip" style={{ marginTop: 8 }}>
            <span className="guide-tip__bar" aria-hidden="true" />
            <p className="guide-tip__text">{SPY_GUIDEBOOK.proTip}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default SpyRulesSheet;
