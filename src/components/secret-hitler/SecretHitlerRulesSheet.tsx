import { useEffect } from 'react';
import { SH_ICONS } from '../../lib/secretHitlerAssets';

export interface SecretHitlerRulesSheetProps {
  open: boolean;
  onClose: () => void;
  playerCount?: number;
}

interface PowerRuleRow {
  slot: string;
  label: string;
  highlightSuffix?: string;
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
        { slot: '4 و 5', label: 'إعدام لاعب', highlightSuffix: '(وحق النقض عند 5)' },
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
        { slot: '4 و 5', label: 'إعدام لاعب', highlightSuffix: '(وحق النقض عند 5)' },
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
      { slot: '4 و 5', label: 'إعدام لاعب', highlightSuffix: '(وحق النقض عند 5)' },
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
    <div className="sh-root sh-rules-root" dir="rtl">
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
              className="sh-rules-sheet__close sh-rim"
              onClick={onClose}
              aria-label="إغلاق"
            >
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                <path
                  d="M3.5 3.5L10.5 10.5M10.5 3.5L3.5 10.5"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          </div>

          <div className="sh-rules-divider sh-rules-divider--header" aria-hidden="true" />

          <div className="sh-rules-body">
            {/* 1. Roles Breakdown */}
            <section className="sh-rules-section">
              <h3 className="sh-rules-heading">{`الأدوار (${safeCount} لاعبين)`}</h3>
              <div className="sh-rules-chips">
                <span className="sh-rules-chip sh-rules-chip--liberal sh-rim">
                  {`${info.liberals} ليبراليين`}
                </span>
                <span className="sh-rules-chip sh-rules-chip--fascist sh-rim">
                  {info.fascists === 1 ? '1 فاشي' : `${info.fascists} فاشيين`}
                </span>
                <span className="sh-rules-chip sh-rules-chip--leader sh-rim">
                  1 الزعيم السري
                </span>
              </div>
              <p className="sh-rules-text">{info.knowledgeNote}</p>
            </section>

            <div className="sh-rules-divider" aria-hidden="true" />

            {/* 2. Liberal Win Conditions */}
            <section className="sh-rules-section">
              <h3 className="sh-rules-heading">
                <img
                  src={SH_ICONS.eagle}
                  alt=""
                  aria-hidden="true"
                  className="sh-rules-heading__icon sh-rules-heading__icon--liberal"
                  draggable={false}
                />
                <span>شروط فوز الليبراليين</span>
              </h3>
              <p className="sh-rules-text">
                إقرار <strong className="sh-rules-num">5</strong> سياسات ليبرالية أو إعدام الزعيم السري.
              </p>
            </section>

            <div className="sh-rules-divider" aria-hidden="true" />

            {/* 3. Fascist Win Conditions */}
            <section className="sh-rules-section">
              <h3 className="sh-rules-heading">
                <img
                  src={SH_ICONS.skull}
                  alt=""
                  aria-hidden="true"
                  className="sh-rules-heading__icon sh-rules-heading__icon--fascist"
                  draggable={false}
                />
                <span>شروط فوز الفاشيين</span>
              </h3>
              <p className="sh-rules-text">
                إقرار <strong className="sh-rules-num">6</strong> سياسات فاشية أو تنصيب الزعيم السري مستشاراً بعد إقرار <strong className="sh-rules-num">3</strong> سياسات فاشية.
              </p>
            </section>

            <div className="sh-rules-divider" aria-hidden="true" />

            {/* 4. Executive Powers */}
            <section className="sh-rules-section">
              <h3 className="sh-rules-heading">
                <span>
                  {'صلاحيات الرئيس ('}
                  <bdi dir="ltr">{info.numRange}</bdi>
                  {' لاعبين)'}
                </span>
              </h3>
              <div className="sh-rules-powers">
                {info.powers.map((row) => (
                  <div key={row.slot} className="sh-rules-power-row">
                    <span className="sh-rules-power-badge sh-rim">
                      <img
                        src={SH_ICONS.skull}
                        alt=""
                        aria-hidden="true"
                        className="sh-rules-power-badge__icon"
                        draggable={false}
                      />
                      <span>{row.slot}</span>
                    </span>
                    <span className="sh-rules-power-label">
                      {row.label}
                      {row.highlightSuffix && (
                        <>
                          {' '}
                          <strong className="sh-rules-num">
                            {row.highlightSuffix}
                          </strong>
                        </>
                      )}
                    </span>
                  </div>
                ))}
              </div>
            </section>

            <div className="sh-rules-divider" aria-hidden="true" />

            {/* 5. Election Failure Tracker */}
            <section className="sh-rules-section">
              <h3 className="sh-rules-heading">
                <span>
                  {'مؤشر الفشل ('}
                  <bdi dir="ltr">3/3</bdi>
                  {')'}
                </span>
              </h3>
              <p className="sh-rules-text">
                بعد <strong className="sh-rules-num">3</strong> انتخابات مرفوضة متتالية، يُقرّ قانون عشوائي تلقائياً ويُصفَّر المؤشر إلى <strong className="sh-rules-num" dir="ltr">0/3</strong>.
              </p>
            </section>
          </div>

          <div className="sh-rules-sheet__footer">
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
    </div>
  );
}

export default SecretHitlerRulesSheet;
