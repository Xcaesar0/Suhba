import { useEffect, useState } from 'react';
import { CoupCard } from '../../components/coup/CoupCard';
import type { CoupRole } from '../../lib/coupAssets';
import { COUP_V2_BG_IMAGES } from '../../lib/coupV2Assets';
import { playCue } from '../../lib/feedback';
import soundLobbyIcon from '../../assets/icons/sound-lobby.svg';
import menuIcon from '../../assets/icons/menu.svg';
import '../../styles/coup-v2.css';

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
    <div className="coup-v2 coup-v2-screen" dir="rtl">
      <img
        src={COUP_V2_BG_IMAGES.tableOval}
        alt=""
        aria-hidden="true"
        className="coup-v2-oval-silhouette"
        draggable={false}
      />
      <div className="coup-v2-scrim-coral" aria-hidden="true" />

      <div className="coup-v2-screen__inner">
        <header className="coup-v2-topbar">
          <button
            type="button"
            className="coup-v2-icon-btn coup-v2-rim"
            onClick={onOpenMenu}
            aria-label="القائمة"
          >
            <img src={menuIcon} alt="" width={17} height={17} aria-hidden="true" />
          </button>

          <span className="coup-v2-phase-pill coup-v2-phase-pill--coral coup-v2-rim">
            خسارة ورقة
          </span>

          <button
            type="button"
            className={`coup-v2-icon-btn coup-v2-rim ${!soundEnabled ? 'is-muted' : ''}`}
            onClick={onToggleSound}
            aria-label={soundEnabled ? 'كتم الصوت' : 'تشغيل الصوت'}
            aria-pressed={!soundEnabled}
          >
            <img src={soundLobbyIcon} alt="" width={17} height={17} aria-hidden="true" />
          </button>
        </header>

        <main className="coup-v2-reveal__main">
          <div className="coup-v2-reveal__heading">
            <h1 className="coup-v2-reveal__title">اختر ورقة للتضحية بها</h1>
            <p className="coup-v2-reveal__subtitle">{reasonText}</p>
            {isLastCard && (
              <span className="coup-v2-warning-strip coup-v2-warning-strip--coral coup-v2-rim">
                تحذير: ستخرج من الجولة بعد كشف هذه الورقة
              </span>
            )}
          </div>

          <div className="coup-v2-lose__cards">
            {cards.map((role, idx) => {
              const isSelected = idx === selectedIdx;
              return (
                <CoupCard
                  key={`${role}-${idx}`}
                  variant="v2"
                  role={role}
                  size="lg"
                  revealed={isSelected}
                  selected={isSelected}
                  rimTone="coral"
                  badge={isSelected ? '× خسارة' : undefined}
                  badgeTone="muted"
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

        <footer className="coup-v2-footer">
          <button
            type="button"
            className="coup-v2-cta-coral coup-v2-rim"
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
