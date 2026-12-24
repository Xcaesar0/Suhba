import { useEffect, useState } from 'react';
import { CoupCard } from '../../components/coup/CoupCard';
import type { CoupRole } from '../../lib/coupAssets';
import { COUP_V2_BG_IMAGES, COUP_V2_ICONS } from '../../lib/coupV2Assets';
import { playCue } from '../../lib/feedback';
import soundLobbyIcon from '../../assets/icons/sound-lobby.svg';
import menuIcon from '../../assets/icons/menu.svg';
import '../../styles/coup-v2.css';

export interface CoupExchangeProps {
  /** Hand cards concatenated with drawn cards from exchange_pool */
  poolCards: CoupRole[];
  /** Number of cards player must keep (2 for 2-life, 1 for 1-life) */
  keepCount: number;
  stateKey?: string | number;
  busy?: boolean;
  soundEnabled?: boolean;
  onToggleSound?: () => void;
  onOpenMenu?: () => void;
  onConfirm: (keepIndices: number[]) => void;
}

export function CoupExchange({
  poolCards,
  keepCount,
  stateKey,
  busy = false,
  soundEnabled = true,
  onToggleSound,
  onOpenMenu,
  onConfirm,
}: CoupExchangeProps) {
  const [selected, setSelected] = useState<number[]>(() =>
    Array.from({ length: Math.min(keepCount, poolCards.length) }, (_, i) => i),
  );
  const [hidden, setHidden] = useState(false);

  // Guardrail 3: reset local selection whenever state_version or keepCount changes
  useEffect(() => {
    setSelected(
      Array.from({ length: Math.min(keepCount, poolCards.length) }, (_, i) => i),
    );
    setHidden(false);
  }, [stateKey, keepCount, poolCards.length]);

  const toggleCard = (idx: number) => {
    if (busy || hidden) return;
    playCue('tap');
    setSelected((prev) => {
      if (prev.includes(idx)) {
        return prev.filter((i) => i !== idx);
      }
      if (prev.length >= keepCount) {
        if (keepCount === 1) return [idx];
        return [...prev.slice(1), idx];
      }
      return [...prev, idx];
    });
  };

  const isOneLife = keepCount === 1;
  const canConfirm = selected.length === keepCount && !busy;

  return (
    <div className="coup-v2 coup-v2-screen" dir="rtl">
      <img
        src={COUP_V2_BG_IMAGES.tableOval}
        alt=""
        aria-hidden="true"
        className="coup-v2-oval-silhouette"
        draggable={false}
      />
      <div className="coup-v2-scrim-exchange" aria-hidden="true" />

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

          <span className="coup-v2-phase-pill coup-v2-phase-pill--emerald coup-v2-rim">
            تبادل الأوراق
          </span>

          <div className="coup-v2-topbar__group">
            <button
              type="button"
              className="coup-v2-privacy-pill coup-v2-rim"
              onClick={() => setHidden((v) => !v)}
              aria-pressed={hidden}
            >
              <img
                src={hidden ? COUP_V2_ICONS.eye : COUP_V2_ICONS.eyeOff}
                alt=""
                width={14}
                height={14}
                aria-hidden="true"
              />
              <span>{hidden ? 'إظهار' : 'إخفاء مؤقت'}</span>
            </button>
            <button
              type="button"
              className={`coup-v2-icon-btn coup-v2-rim ${!soundEnabled ? 'is-muted' : ''}`}
              onClick={onToggleSound}
              aria-label={soundEnabled ? 'كتم الصوت' : 'تشغيل الصوت'}
              aria-pressed={!soundEnabled}
            >
              <img src={soundLobbyIcon} alt="" width={17} height={17} aria-hidden="true" />
            </button>
          </div>
        </header>

        <main className="coup-v2-exchange__main">
          <div className="coup-v2-reveal__heading">
            <h1 className="coup-v2-reveal__title">
              {isOneLife ? 'اختر ورقة واحدة للاحتفاظ بها' : 'اختر ورقتين للاحتفاظ بهما'}
            </h1>
            <span className="coup-v2-exchange__counter coup-v2-rim">
              مختار <span dir="ltr">{`${selected.length} / ${keepCount}`}</span>
            </span>
            {isOneLife && (
              <p className="coup-v2-reveal__subtitle">
                لديك ورقة مكشوفة — اختر بطاقة واحدة فقط
              </p>
            )}
          </div>

          <div
            className={`coup-v2-exchange__grid ${
              isOneLife ? 'coup-v2-exchange__grid--three' : 'coup-v2-exchange__grid--four'
            }`}
          >
            {poolCards.map((role, idx) => {
              const isKept = selected.includes(idx);
              return (
                <div
                  key={`${role}-${idx}`}
                  className={
                    isOneLife && idx === 2 ? 'coup-v2-exchange__third-card' : ''
                  }
                >
                  <CoupCard
                    variant="v2"
                    role={hidden ? 'back' : role}
                    size="md"
                    revealed={!hidden && isKept}
                    selected={!hidden && isKept}
                    rimTone="emerald"
                    dimmed={!hidden && !isKept}
                    badge={hidden ? undefined : isKept ? '✓ احتفاظ' : 'تُعاد للكومة'}
                    badgeTone={isKept ? 'emerald' : 'muted'}
                    onClick={() => toggleCard(idx)}
                  />
                </div>
              );
            })}
          </div>
        </main>

        <footer className="coup-v2-footer">
          <button
            type="button"
            className="coup-v2-cta-gold coup-v2-rim"
            disabled={!canConfirm}
            onClick={() => onConfirm(selected)}
          >
            {busy ? 'جارٍ التأكيد...' : 'تأكيد التبادل'}
          </button>
        </footer>
      </div>
    </div>
  );
}

export default CoupExchange;
