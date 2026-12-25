import { useEffect } from 'react';

export interface SecretHitlerRulesSheetProps {
  open: boolean;
  onClose: () => void;
  playerCount?: number;
}

interface PowerRuleRow {
  slot: string;
  label: string;
}

function getRulesBreakdown(playerCount: number): {
  numRange: string;
  fascists: number;
  liberals: number;
  knowledgeNote: string;
  powers: PowerRuleRow[];
} {
  if (playerCount <= 6) {
    return {
      numRange: '5–6',
      fascists: 1,
      liberals: Math.max(3, playerCount - 2),
      knowledgeNote: 'الفاشي والزعيم السري يعرفان بعضهما البعض.',
      powers: [
        { slot: '3', label: 'كشف أول 3 أوراق من الكومة' },
        { slot: '4 و 5', label: 'إعدام لاعب (وحق النقض عند 5)' },
      ],
    };
  }
  if (playerCount <= 8) {
    return {
      numRange: '7–8',
      fascists: 2,
      liberals: Math.max(4, playerCount - 3),
      knowledgeNote: 'الفاشيون يعرفون بعضهم والزعيم، والزعيم لا يعرفهم.',
      powers: [
        { slot: '2', label: 'التحقيق في ولاء لاعب' },
        { slot: '3', label: 'انتخاب استثنائي' },
        { slot: '4 و 5', label: 'إعدام لاعب (وحق النقض عند 5)' },
      ],
    };
  }
  return {
    numRange: '9–10',
    fascists: 3,
    liberals: Math.max(5, playerCount - 4),
    knowledgeNote: 'الفاشيون يعرفون بعضهم والزعيم، والزعيم لا يعرفهم.',
    powers: [
      { slot: '1 و 2', label: 'التحقيق في ولاء لاعب' },
      { slot: '3', label: 'انتخاب استثنائي' },
      { slot: '4 و 5', label: 'إعدام لاعب (وحق النقض عند 5)' },
    ],
  };
}

export function SecretHitlerRulesSheet({
  open,
  onClose,
  playerCount = 8,
}: SecretHitlerRulesSheetProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const safeCount = Math.max(5, Math.min(10, playerCount));
  const info = getRulesBreakdown(safeCount);

  return (
    <div className="sh-root" dir="rtl" style={{ minHeight: 0 }}>
      <div
        className="sh-rules-backdrop"
        role="dialog"
        aria-modal="true"
        aria-label="قواعد هتلر السري"
        onClick={onClose}
      >
        <div
          className="sh-rules-sheet sh-rim"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="sh-rules-sheet__handle" aria-hidden="true" />

          <div className="sh-rules-sheet__header">
            <h2 className="sh-rules-sheet__title">قواعد هتلر السري</h2>
            <button
              type="button"
              className="sh-rules-sheet__close"
              onClick={onClose}
              aria-label="إغلاق"
            >
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                <path
                  d="M3.5 3.5L10.5 10.5M10.5 3.5L3.5 10.5"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          </div>

          <section className="sh-rules-card">
            <h3 className="sh-rules-card__title">{`الأدوار (${safeCount} لاعبين)`}</h3>
            <div className="sh-rules-chips">
              <span className="sh-dossier-pill sh-dossier-pill--neutral">
                1 الزعيم السري
              </span>
              <span className="sh-dossier-pill sh-dossier-pill--fascist">
                {info.fascists === 1 ? '1 فاشي' : `${info.fascists} فاشيين`}
              </span>
              <span className="sh-dossier-pill sh-dossier-pill--liberal">
                {`${info.liberals} ليبراليين`}
              </span>
            </div>
            <p className="sh-rules-card__text">{info.knowledgeNote}</p>
          </section>

          <section className="sh-rules-card">
            <h3 className="sh-rules-card__title">شروط فوز الليبراليين</h3>
            <p className="sh-rules-card__text">
              إقرار 5 سياسات ليبرالية أو إعدام الزعيم السري.
            </p>
          </section>

          <section className="sh-rules-card">
            <h3 className="sh-rules-card__title">شروط فوز الفاشيين</h3>
            <p className="sh-rules-card__text">
              إقرار 6 سياسات فاشية أو تنصيب الزعيم السري مستشاراً بعد إقرار 3 سياسات فاشية.
            </p>
          </section>

          <section className="sh-rules-card">
            <h3 className="sh-rules-card__title">
              {'صلاحيات الرئيس ('}
              <span dir="ltr">{info.numRange}</span>
              {' لاعبين)'}
            </h3>
            {info.powers.map((row) => (
              <div key={row.slot} className="sh-rules-power-row">
                <span>{row.label}</span>
                <span className="sh-rules-power-badge">
                  {row.slot}
                </span>
              </div>
            ))}
          </section>

          <section className="sh-rules-card">
            <h3 className="sh-rules-card__title">مؤشر الفشل (3/3)</h3>
            <p className="sh-rules-card__text">
              بعد 3 انتخابات مرفوضة متتالية، يُقرّ قانون عشوائي تلقائياً وتُمسح قيود الترشح ويُصفَّر المؤشر إلى 0/3.
            </p>
          </section>

          <button
            type="button"
            className="sh-btn-primary sh-rim"
            onClick={onClose}
          >
            فهمت وإغلاق
          </button>
        </div>
      </div>
    </div>
  );
}

export default SecretHitlerRulesSheet;
