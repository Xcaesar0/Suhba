import { useEffect, useState } from 'react';
import { PrimaryCTA } from '../../components/PrimaryCTA';
import { CoupCard } from '../../components/coup/CoupCard';
import type { CoupRole } from '../../lib/coupAssets';
import { playCue } from '../../lib/feedback';
import eyeOffIcon from '../../assets/icons/eye-off.svg';
import eyeIcon from '../../assets/icons/eye.svg';
import soundLobbyIcon from '../../assets/icons/sound-lobby.svg';
import menuIcon from '../../assets/icons/menu.svg';
import '../../styles/coup.css';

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

          <span className="coup-phase-pill coup-phase-pill--emerald rim-emerald">
            تبادل الأوراق
          </span>

          <div className="coup-topbar__right-group">
            <button
              type="button"
              className="coup-privacy-pill rim-button"
              onClick={() => setHidden((v) => !v)}
              aria-pressed={hidden}
            >
              <img
                src={hidden ? eyeIcon : eyeOffIcon}
                alt=""
                width={13}
                height={13}
                aria-hidden="true"
              />
              <span>{hidden ? 'إظهار' : 'إخفاء مؤقت'}</span>
            </button>
            <button
              type="button"
              className={`coup-icon-btn rim-button ${!soundEnabled ? 'is-muted' : ''}`}
              onClick={onToggleSound}
              aria-label={soundEnabled ? 'كتم الصوت' : 'تشغيل الصوت'}
              aria-pressed={!soundEnabled}
            >
              <img src={soundLobbyIcon} alt="" width={17} height={17} aria-hidden="true" />
            </button>
          </div>
        </header>

        <main className="coup-exchange__main">
          <div className="coup-reveal__heading">
            <h1 className="coup-reveal__title">
              {isOneLife ? 'اختر ورقة واحدة للاحتفاظ بها' : 'اختر ورقتين للاحتفاظ بهما'}
            </h1>
            <span className="coup-exchange__counter rim-emerald">
              مختار <span dir="ltr">{`${selected.length} / ${keepCount}`}</span>
            </span>
            {isOneLife && (
              <p className="coup-reveal__subtitle">
                لديك ورقة مكشوفة — اختر بطاقة واحدة فقط
              </p>
            )}
          </div>

          <div
            className={`coup-exchange__grid ${
              isOneLife ? 'coup-exchange__grid--three' : 'coup-exchange__grid--four'
            }`}
          >
            {poolCards.map((role, idx) => {
              const isKept = selected.includes(idx);
              return (
                <div
                  key={`${role}-${idx}`}
                  className={
                    isOneLife && idx === 2 ? 'coup-exchange__third-card' : ''
                  }
                >
                  <CoupCard
                    role={hidden ? 'back' : role}
                    size="md"
                    revealed={!hidden && isKept}
                    selected={!hidden && isKept}
                    dimmed={!hidden && !isKept}
                    badge={hidden ? undefined : isKept ? 'احتفاظ' : 'تُعاد للكومة'}
                    badgeTone={isKept ? 'emerald' : 'muted'}
                    onClick={() => toggleCard(idx)}
                  />
                </div>
              );
            })}
          </div>
        </main>

        <footer className="coup-footer">
          <PrimaryCTA
            label={busy ? 'جارٍ التأكيد...' : 'تأكيد التبادل'}
            variant={canConfirm ? 'default' : 'waiting'}
            disabled={!canConfirm}
            onClick={() => onConfirm(selected)}
          />
        </footer>
      </div>
    </div>
  );
}

export default CoupExchange;
