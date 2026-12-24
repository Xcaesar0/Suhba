import { useEffect } from 'react';
import {
  COUP_BASIC_ACTIONS_NOTE,
  COUP_CHEAT_SHEET_ROLES,
} from '../../lib/coupAssets';
import { COUP_V2_ICONS } from '../../lib/coupV2Assets';
import '../../styles/coup-v2.css';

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
    <div className="coup-v2" dir="rtl">
      <div
        className="coup-v2-sheet-backdrop"
        role="dialog"
        aria-modal="true"
        aria-label="دليل الشخصيات السريع"
        onClick={onClose}
      >
        <div
          className="coup-v2-sheet coup-v2-rim"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="coup-v2-sheet-handle" aria-hidden="true" />

          <div className="coup-v2-sheet__header">
            <h2 className="coup-v2-sheet__title">دليل الشخصيات السريع</h2>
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

          <div role="table" aria-label="الشخصيات الخمس">
            {COUP_CHEAT_SHEET_ROLES.map((row, idx) => (
              <div key={row.role}>
                {idx > 0 && (
                  <div className="coup-v2-standings__hairline" aria-hidden="true" />
                )}
                <div className="coup-v2-cheat__row" role="row">
                  <div className="coup-v2-cheat__role" role="cell">
                    <img
                      src={COUP_V2_ICONS.art[row.role]}
                      alt=""
                      width={28}
                      height={28}
                      className="coup-v2-cheat__art"
                      aria-hidden="true"
                    />
                    <span className="coup-v2-cheat__role-name">{row.name}</span>
                  </div>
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

          <div className="coup-v2-cheat__basic-strip coup-v2-rim">
            {COUP_BASIC_ACTIONS_NOTE}
          </div>
        </div>
      </div>
    </div>
  );
}

export default CoupQuickCheatSheet;
