import { useEffect } from 'react';
import { COUP_GUIDEBOOK } from '../../data/games';
import '../../styles/coup-v2.css';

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
    <div className="coup-v2" dir="rtl">
      <div
        className="coup-v2-sheet-backdrop"
        role="dialog"
        aria-modal="true"
        aria-label={COUP_GUIDEBOOK.headerTitle}
        onClick={onClose}
      >
        <div
          className="coup-v2-sheet coup-v2-rim"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="coup-v2-sheet-handle" aria-hidden="true" />

          <div className="coup-v2-sheet__header">
            <h2 className="coup-v2-sheet__title">{COUP_GUIDEBOOK.headerTitle}</h2>
            <button
              type="button"
              className="coup-v2-sheet__close coup-v2-rim"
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

          <p className="coup-v2-rules__meta">
            <span dir="ltr">{COUP_GUIDEBOOK.playerRange}</span>{' '}
            {COUP_GUIDEBOOK.playerRangeLabel}
            {'  •  '}
            {COUP_GUIDEBOOK.metaTail}
          </p>

          <div className="coup-v2-rules__steps">
            {COUP_GUIDEBOOK.steps.map((step) => (
              <div key={step.numeral} className="coup-v2-rules__step">
                <span className="coup-v2-rules__num" aria-hidden="true">
                  {step.numeral}
                </span>
                <div>
                  <h3 className="coup-v2-rules__step-title">{step.title}</h3>
                  <p className="coup-v2-rules__step-desc">{step.description}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="coup-v2-standings__hairline" aria-hidden="true" />

          <div role="table" aria-label={COUP_GUIDEBOOK.rolesTitle}>
            {COUP_GUIDEBOOK.roles.map((row, idx) => (
              <div key={row.role}>
                {idx > 0 && (
                  <div className="coup-v2-standings__hairline" aria-hidden="true" />
                )}
                <div className="coup-v2-cheat__row" role="row">
                  <span className="coup-v2-cheat__role-name" role="cell">
                    {row.role}
                  </span>
                  <span
                    className={`coup-v2-cheat__action${row.actionMuted ? ' is-muted' : ''}`}
                    role="cell"
                  >
                    {row.action}
                  </span>
                  <span
                    className={`coup-v2-cheat__block${row.blockMuted ? ' is-muted' : ''}`}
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
    </div>
  );
}

export default CoupRulesSheet;
