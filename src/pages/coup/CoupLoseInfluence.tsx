import { useEffect, useState } from 'react';
import { CoupCard } from '../../components/coup/CoupCard';
import type { CoupRole } from '../../lib/coupAssets';
import { playCue } from '../../lib/feedback';
import soundLobbyIcon from '../../assets/icons/sound-lobby.svg';
import menuIcon from '../../assets/icons/menu.svg';
import '../../styles/coup.css';

export interface CoupLoseInfluenceProps {
  cards: CoupRole[];
  reasonText: string;
  stateKey?: string | number;
  busy?: boolean;
  soundEnabled?: boolean;
  onToggleSound?: () => void;
  onOpenMenu?: () => void;
  onConfirm: (cardIndex: number) => void;
}

export function CoupLoseInfluence({
  cards,
  reasonText,
  stateKey,
  busy = false,
  soundEnabled = true,
  onToggleSound,
  onOpenMenu,
  onConfirm,
}: CoupLoseInfluenceProps) {
  const [selectedIdx, setSelectedIdx] = useState<number>(0);

  // Guardrail 3: reset selected card index on state_version / phase changes
  useEffect(() => {
    setSelectedIdx(0);
  }, [stateKey, cards.length]);

  const isLastCard = cards.length <= 1;

  return (
    <div className="coup-screen" dir="rtl">
      <div className="coup-screen__inner">
        <header className="coup-topbar">
          <button
            type="button"
            className="coup-icon-btn rim-button"
            onClick={onOpenMenu}
            aria-label="القائمة"
          >
            <img src={menuIcon} alt="" width={17} height={17} aria-hidden="true" />
          </button>

          <span className="coup-phase-pill coup-phase-pill--coral">
            خسارة ورقة
          </span>

          <button
            type="button"
            className={`coup-icon-btn rim-button ${!soundEnabled ? 'is-muted' : ''}`}
            onClick={onToggleSound}
            aria-label={soundEnabled ? 'كتم الصوت' : 'تشغيل الصوت'}
            aria-pressed={!soundEnabled}
          >
            <img src={soundLobbyIcon} alt="" width={17} height={17} aria-hidden="true" />
          </button>
        </header>

        <main className="coup-reveal__main">
          <div className="coup-reveal__heading">
            <h1 className="coup-reveal__title">اختر ورقة للتضحية بها</h1>
            <p className="coup-reveal__subtitle">{reasonText}</p>
            {isLastCard && (
              <span className="coup-warning-strip coup-warning-strip--coral">
                تحذير: ستخرج من الجولة بعد كشف هذه الورقة
              </span>
            )}
          </div>

          <div className="coup-lose__cards">
            {cards.map((role, idx) => {
              const isSelected = idx === selectedIdx;
              return (
                <CoupCard
                  key={`${role}-${idx}`}
                  role={role}
                  size="lg"
                  revealed={isSelected}
                  selected={isSelected}
                  dimmed={!isSelected && cards.length > 1}
                  badge={isSelected ? '× خسارة' : undefined}
                  badgeTone="muted"
                  className={isSelected ? 'coup-card--coral-selected' : ''}
                  onClick={() => {
                    if (busy) return;
                    playCue('tap');
                    setSelectedIdx(idx);
                  }}
                />
              );
            })}
          </div>
        </main>

        <footer className="coup-footer">
          <button
            type="button"
            className="coup-coral-cta"
            disabled={busy || cards.length === 0}
            onClick={() => onConfirm(selectedIdx)}
          >
            {busy ? 'جارٍ الكشف...' : 'تأكيد كشف الورقة'}
          </button>
        </footer>
      </div>
    </div>
  );
}

export default CoupLoseInfluence;
