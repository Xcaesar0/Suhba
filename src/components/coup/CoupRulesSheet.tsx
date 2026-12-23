import { useEffect } from 'react';
import { COUP_GUIDEBOOK } from '../../data/games';
import '../../styles/coup.css';

export interface CoupRulesSheetProps {
  open: boolean;
  onClose: () => void;
}

export function CoupRulesSheet({ open, onClose }: CoupRulesSheetProps) {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="coup-sheet-backdrop"
      dir="rtl"
      role="dialog"
      aria-modal="true"
      aria-label={COUP_GUIDEBOOK.headerTitle}
      onClick={onClose}
    >
      <div
        className="coup-sheet rim-emerald"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="coup-sheet__handle" aria-hidden="true" />

        <div className="coup-sheet__header">
          <h2 className="coup-sheet__title">{COUP_GUIDEBOOK.headerTitle}</h2>
          <button
            type="button"
            className="coup-sheet__close rim-button"
            onClick={onClose}
            aria-label="إغلاق"
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
              <path
                d="M3.5 3.5L10.5 10.5M10.5 3.5L3.5 10.5"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>

        <p className="coup-rules-sheet__meta">
          <span dir="ltr">{COUP_GUIDEBOOK.playerRange}</span>{' '}
          {COUP_GUIDEBOOK.playerRangeLabel}
          {'  •  '}
          {COUP_GUIDEBOOK.metaTail}
        </p>

        <div className="coup-rules-sheet__steps">
          {COUP_GUIDEBOOK.steps.map((step) => (
            <div key={step.numeral} className="coup-rules-sheet__step">
              <span className="coup-rules-sheet__num" aria-hidden="true">
                {step.numeral}
              </span>
              <div>
                <h3 className="coup-rules-sheet__step-title">{step.title}</h3>
                <p className="coup-rules-sheet__step-desc">{step.description}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="coup-cheat__hairline" aria-hidden="true" />

        <div className="coup-cheat__rows" role="table" aria-label={COUP_GUIDEBOOK.rolesTitle}>
          {COUP_GUIDEBOOK.roles.map((row, idx) => (
            <div key={row.role}>
              {idx > 0 && <div className="coup-cheat__hairline" aria-hidden="true" />}
              <div className="coup-cheat__row" role="row">
                <span className="coup-cheat__role-name" style={{ width: 84 }} role="cell">
                  {row.role}
                </span>
                <span
                  className={`coup-cheat__action${row.actionMuted ? ' is-muted' : ''}`}
                  role="cell"
                >
                  {row.action}
                </span>
                <span
                  className={`coup-cheat__block${row.blockMuted ? ' is-muted' : ''}`}
                  role="cell"
                >
                  {row.block}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default CoupRulesSheet;
