import { useEffect, useState } from 'react';
import { PrimaryCTA } from '../PrimaryCTA';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import {
  formatCoupTimeoutLabel,
  getCoupDeckSize,
  type CoupResponseTimeoutSec,
} from '../../lib/coupAssets';
import {
  NARRATOR_VOICE_PACKS,
  SECRET_HITLER_TIMER_OPTIONS,
  formatSecretHitlerTimerLabel,
  type SecretHitlerTimerOption,
} from '../../data/games';
import closeAuthIcon from '../../assets/icons/close-auth.svg';
import '../../styles/coup.css';

export interface SpyGameSettings {
  category: string;
  spiesCount: number;
  questionRounds: number;
}

export interface CoupGameSettings {
  responseTimeoutSec: CoupResponseTimeoutSec;
}

export interface SecretHitlerGameSettings {
  timerSeconds: SecretHitlerTimerOption;
  narratorEnabled: boolean;
  narratorVoicePack: string;
}

export interface GameSettingsSheetProps {
  open: boolean;
  gameId?: 'spy' | 'coup' | 'secret-hitler';
  playerCount: number;
  initialSettings: SpyGameSettings;
  initialCoupSettings?: CoupGameSettings;
  initialSecretHitlerSettings?: SecretHitlerGameSettings;
  onClose: () => void;
  onSave: (settings: SpyGameSettings) => void;
  onSaveCoup?: (settings: CoupGameSettings) => void;
  onSaveSecretHitler?: (settings: SecretHitlerGameSettings) => void;
}

const SPY_CATEGORIES = [
  'الكل (عشوائي)',
  'أماكن',
  'أكلات',
  'مهن',
  'حيوانات',
  'مشاهير',
];

const COUP_TIMEOUT_OPTIONS: CoupResponseTimeoutSec[] = [null, 15, 20, 30];

export function GameSettingsSheet({
  open,
  gameId = 'spy',
  playerCount,
  initialSettings,
  initialCoupSettings,
  initialSecretHitlerSettings,
  onClose,
  onSave,
  onSaveCoup,
  onSaveSecretHitler,
}: GameSettingsSheetProps) {
  const isCoup = gameId === 'coup';
  const isSecretHitler = gameId === 'secret-hitler';
  const [category, setCategory] = useState(initialSettings.category);
  const [categories, setCategories] = useState<string[]>(SPY_CATEGORIES);
  const [spiesCount, setSpiesCount] = useState(initialSettings.spiesCount);
  const [questionRounds, setQuestionRounds] = useState(initialSettings.questionRounds);
  const [responseTimeoutSec, setResponseTimeoutSec] = useState<CoupResponseTimeoutSec>(
    initialCoupSettings?.responseTimeoutSec ?? null,
  );
  const [shTimerSeconds, setShTimerSeconds] = useState<SecretHitlerTimerOption>(
    initialSecretHitlerSettings?.timerSeconds ?? null,
  );
  const [shNarratorEnabled, setShNarratorEnabled] = useState<boolean>(
    initialSecretHitlerSettings?.narratorEnabled ?? false,
  );
  const [shVoicePack, setShVoicePack] = useState<string>(
    initialSecretHitlerSettings?.narratorVoicePack || 'default',
  );
  const [isClosing, setIsClosing] = useState(false);

  const maxSpies = Math.max(1, Math.floor((playerCount - 1) / 2));
  const previewDeckSize = getCoupDeckSize(playerCount);

  useEffect(() => {
    if (!open || isCoup || isSecretHitler || !isSupabaseConfigured || !supabase) return;
    let active = true;
    void supabase
      .from('categories')
      .select('name_ar')
      .eq('is_active', true)
      .then(({ data }) => {
        if (!active || !data || data.length === 0) return;
        const dbNames = data
          .map((row: { name_ar?: string | null }) => (row.name_ar ?? '').trim())
          .filter(Boolean);
        if (dbNames.length === 0) return;
        const unique = Array.from(new Set(dbNames));
        setCategories(['الكل (عشوائي)', ...unique]);
      });
    return () => {
      active = false;
    };
  }, [open, isCoup, isSecretHitler]);

  useEffect(() => {
    if (!open) return;
    setCategory(initialSettings.category);
    const clampedSpies = Math.min(Math.max(1, initialSettings.spiesCount), maxSpies);
    setSpiesCount(clampedSpies);
    setQuestionRounds(Math.max(clampedSpies, initialSettings.questionRounds));
    setResponseTimeoutSec(initialCoupSettings?.responseTimeoutSec ?? null);
    setShTimerSeconds(initialSecretHitlerSettings?.timerSeconds ?? null);
    setShNarratorEnabled(Boolean(initialSecretHitlerSettings?.narratorEnabled));
    setShVoicePack(initialSecretHitlerSettings?.narratorVoicePack || 'default');
    setIsClosing(false);
  }, [open, initialSettings, initialCoupSettings, initialSecretHitlerSettings, maxSpies]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') requestClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  if (!open) return null;

  const requestClose = () => {
    if (isClosing) return;
    setIsClosing(true);
    setTimeout(() => {
      setIsClosing(false);
      onClose();
    }, 180);
  };

  const handleSpiesChange = (delta: number) => {
    setSpiesCount((prev) => {
      const next = Math.min(Math.max(1, prev + delta), maxSpies);
      setQuestionRounds((r) => Math.max(r, next));
      return next;
    });
  };

  const handleRoundsChange = (delta: number) => {
    setQuestionRounds((prev) => Math.max(spiesCount, prev + delta));
  };

  const handleSave = () => {
    if (isCoup) {
      onSaveCoup?.({ responseTimeoutSec });
    } else if (isSecretHitler) {
      onSaveSecretHitler?.({
        timerSeconds: shTimerSeconds,
        narratorEnabled: shNarratorEnabled,
        narratorVoicePack: shVoicePack,
      });
    } else {
      onSave({ category, spiesCount, questionRounds });
    }
    requestClose();
  };

  const sheetTitle = isCoup
    ? 'إعدادات الانقلاب'
    : isSecretHitler
      ? 'إعدادات هتلر السري'
      : 'إعدادات الجاسوس';

  return (
    <div
      className={`auth-backdrop ${isClosing ? 'auth-backdrop--closing' : ''}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) requestClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={sheetTitle}
      dir="rtl"
    >
      <div className={`auth-sheet rim-card ${isSecretHitler ? 'sh-settings-sheet' : ''} ${isClosing ? 'auth-sheet--closing' : ''}`}>
        <div className="auth-sheet__handle-wrap" aria-hidden="true">
          <span className="auth-sheet__handle" />
        </div>

        <header className="overlay-header">
          <h2 className="overlay-title">{sheetTitle}</h2>
          <button
            type="button"
            className="auth-icon-btn rim-button"
            onClick={requestClose}
            aria-label="إغلاق"
          >
            <img src={closeAuthIcon} alt="" width={16} height={16} aria-hidden="true" />
          </button>
        </header>

        {isSecretHitler ? (
          <>
            <div className="settings-section">
              <p className="settings-label">مدة التصويت/الدور</p>
              <p className="settings-stepper-hint" style={{ marginTop: -4 }}>
                افتراضياً بدون مؤقت — يمكنك تحديد وقت للتصويت أو الدور عند الحاجة
              </p>
              <div
                className="coup-settings-chips"
                role="radiogroup"
                aria-label="مدة التصويت أو الدور"
              >
                {SECRET_HITLER_TIMER_OPTIONS.map((opt) => {
                  const isSelected = opt === shTimerSeconds;
                  return (
                    <button
                      key={opt === null ? 'none' : String(opt)}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      className={`sh-settings-chip ${
                        isSelected ? 'sh-settings-chip--active' : 'rim-button'
                      }`}
                      onClick={() => setShTimerSeconds(opt)}
                    >
                      {formatSecretHitlerTimerLabel(opt)}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="overlay-hairline" aria-hidden="true" />

            <div className="settings-stepper-row">
              <div className="settings-stepper-info">
                <p className="settings-stepper-title">الراوي الصوتي</p>
                <p className="settings-stepper-hint">
                  إعلان مراحل اللعبة والنتائج بصوت الراوي داخل الغرفة
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={shNarratorEnabled}
                aria-label="الراوي الصوتي"
                className={`sh-toggle ${shNarratorEnabled ? 'sh-toggle--on' : ''}`}
                onClick={() => setShNarratorEnabled((prev) => !prev)}
              >
                <span className="sh-toggle__thumb" aria-hidden="true" />
              </button>
            </div>

            <div className="overlay-hairline" aria-hidden="true" />

            <div className="settings-section">
              <p className="settings-label">صوت الراوي</p>
              <div
                className="coup-settings-chips"
                role="radiogroup"
                aria-label="صوت الراوي"
              >
                {NARRATOR_VOICE_PACKS.map((pack) => {
                  const isSelected = pack.id === shVoicePack;
                  return (
                    <button
                      key={pack.id}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      disabled={!pack.available}
                      className={`sh-settings-chip ${
                        isSelected ? 'sh-settings-chip--active' : 'rim-button'
                      }`}
                      onClick={() => setShVoicePack(pack.id)}
                    >
                      {pack.label}
                    </button>
                  );
                })}
              </div>
              <p className="settings-stepper-hint">
                ستُضاف حزم أصوات جديدة لاحقاً من المتجر
              </p>
            </div>
          </>
        ) : isCoup ? (
          <>
            <div className="settings-section">
              <p className="settings-label">مدة الرد (التحدي والصد)</p>
              <p className="settings-stepper-hint" style={{ marginTop: -4 }}>
                عند انتهاء الوقت يُمرَّر القرار تلقائياً حتى لا تتوقف الجولة
              </p>
              <div
                className="coup-settings-chips"
                role="radiogroup"
                aria-label="مدة الرد"
              >
                {COUP_TIMEOUT_OPTIONS.map((opt) => {
                  const isSelected = opt === responseTimeoutSec;
                  return (
                    <button
                      key={opt === null ? 'none' : String(opt)}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      className={`coup-settings-chip ${
                        isSelected ? 'coup-settings-chip--active rim-emerald' : 'rim-button'
                      }`}
                      onClick={() => setResponseTimeoutSec(opt)}
                    >
                      {formatCoupTimeoutLabel(opt)}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="overlay-hairline" aria-hidden="true" />

            <div className="coup-settings-deck-row">
              <p className="coup-settings-deck-label">عدد الأوراق في الكومة</p>
              <p className="coup-settings-deck-value">
                تلقائي حسب عدد اللاعبين (<span dir="ltr">{previewDeckSize}</span>)
              </p>
            </div>
          </>
        ) : (
          <>
            <div className="settings-section">
              <p className="settings-label">التصنيف</p>
              <div className="settings-chips" role="radiogroup" aria-label="اختر التصنيف">
                {categories.map((cat) => {
                  const isSelected = cat === category;
                  return (
                    <button
                      key={cat}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      className={`settings-chip ${isSelected ? 'settings-chip--active' : 'rim-subtle'}`}
                      onClick={() => setCategory(cat)}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="overlay-hairline" aria-hidden="true" />

            <div className="settings-stepper-row">
              <div className="settings-stepper-info">
                <p className="settings-stepper-title">عدد الجواسيس</p>
                <p className="settings-stepper-hint">
                  الحد الأقصى: نصف اللاعبين (عدد الجواسيس لا يتجاوز المواطنين)
                </p>
              </div>
              <div className="settings-stepper" dir="ltr">
                <button
                  type="button"
                  className="settings-step-btn rim-button"
                  onClick={() => handleSpiesChange(-1)}
                  disabled={spiesCount <= 1}
                  aria-label="تقليل عدد الجواسيس"
                >
                  −
                </button>
                <span className="settings-step-value">{spiesCount}</span>
                <button
                  type="button"
                  className={`settings-step-btn ${spiesCount < maxSpies ? 'settings-step-btn--emerald rim-emerald' : 'rim-button'}`}
                  onClick={() => handleSpiesChange(1)}
                  disabled={spiesCount >= maxSpies}
                  aria-label="زيادة عدد الجواسيس"
                >
                  +
                </button>
              </div>
            </div>

            <div className="overlay-hairline" aria-hidden="true" />

            <div className="settings-stepper-row">
              <div className="settings-stepper-info">
                <p className="settings-stepper-title">عدد جولات الأسئلة</p>
                <p className="settings-stepper-hint">
                  الحد الأدنى = عدد الجواسيس (يمكنك الزيادة)
                </p>
              </div>
              <div className="settings-stepper" dir="ltr">
                <button
                  type="button"
                  className="settings-step-btn rim-button"
                  onClick={() => handleRoundsChange(-1)}
                  disabled={questionRounds <= spiesCount}
                  aria-label="تقليل عدد جولات الأسئلة"
                >
                  −
                </button>
                <span className="settings-step-value">{questionRounds}</span>
                <button
                  type="button"
                  className="settings-step-btn settings-step-btn--emerald rim-emerald"
                  onClick={() => handleRoundsChange(1)}
                  aria-label="زيادة عدد جولات الأسئلة"
                >
                  +
                </button>
              </div>
            </div>
          </>
        )}

        <PrimaryCTA
          label="حفظ التغييرات"
          variant="default"
          className="overlay-primary-cta"
          onClick={handleSave}
        />
      </div>
    </div>
  );
}

export default GameSettingsSheet;
