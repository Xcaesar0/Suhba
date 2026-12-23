import { useEffect } from 'react';
import {
  COUP_BASIC_ACTIONS_NOTE,
  COUP_CHEAT_SHEET_ROLES,
} from '../../lib/coupAssets';
import '../../styles/coup.css';

export interface CoupQuickCheatSheetProps {
  open: boolean;
  onClose: () => void;
}

export function CoupQuickCheatSheet({ open, onClose }: CoupQuickCheatSheetProps) {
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
      aria-label="دليل الشخصيات السريع"
      onClick={onClose}
    >
      <div
        className="coup-sheet rim-emerald"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="coup-sheet__handle" aria-hidden="true" />

        <div className="coup-sheet__header">
          <h2 className="coup-sheet__title">دليل الشخصيات السريع</h2>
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

        <div className="coup-cheat__rows" role="table" aria-label="الشخصيات الخمس">
          {COUP_CHEAT_SHEET_ROLES.map((row, idx) => (
            <div key={row.role}>
              {idx > 0 && <div className="coup-cheat__hairline" aria-hidden="true" />}
              <div className="coup-cheat__row" role="row">
                <div className="coup-cheat__role" role="cell">
                  <span
                    className="coup-cheat__dot"
                    style={{ backgroundColor: row.dotColor }}
                    aria-hidden="true"
                  />
                  <span className="coup-cheat__role-name">{row.name}</span>
                </div>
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

        <div className="coup-cheat__basic-strip rim-subtle">
          {COUP_BASIC_ACTIONS_NOTE}
        </div>
      </div>
    </div>
  );
}

export default CoupQuickCheatSheet;
