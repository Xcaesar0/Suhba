import { useEffect, useState } from 'react';
import { PrimaryCTA } from '../PrimaryCTA';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import closeAuthIcon from '../../assets/icons/close-auth.svg';

export interface SpyGameSettings {
  category: string;
  spiesCount: number;
  questionRounds: number;
}

export interface GameSettingsSheetProps {
  open: boolean;
  playerCount: number;
  initialSettings: SpyGameSettings;
  onClose: () => void;
  onSave: (settings: SpyGameSettings) => void;
}

const SPY_CATEGORIES = [
  'الكل (عشوائي)',
  'أماكن',
  'أكلات',
  'مهن',
  'حيوانات',
  'مشاهير',
];

export function GameSettingsSheet({
  open,
  playerCount,
  initialSettings,
  onClose,
  onSave,
}: GameSettingsSheetProps) {
  const [category, setCategory] = useState(initialSettings.category);
  const [categories, setCategories] = useState<string[]>(SPY_CATEGORIES);
  const [spiesCount, setSpiesCount] = useState(initialSettings.spiesCount);
  const [questionRounds, setQuestionRounds] = useState(initialSettings.questionRounds);
  const [isClosing, setIsClosing] = useState(false);

  const maxSpies = Math.max(1, Math.floor((playerCount - 1) / 2));

  useEffect(() => {
    if (!open || !isSupabaseConfigured || !supabase) return;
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
  }, [open]);

  useEffect(() => {
    if (!open) return;
    setCategory(initialSettings.category);
    const clampedSpies = Math.min(Math.max(1, initialSettings.spiesCount), maxSpies);
    setSpiesCount(clampedSpies);
    setQuestionRounds(Math.max(clampedSpies, initialSettings.questionRounds));
    setIsClosing(false);
  }, [open, initialSettings, maxSpies]);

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
    onSave({ category, spiesCount, questionRounds });
    requestClose();
  };

  return (
    <div
      className={`auth-backdrop ${isClosing ? 'auth-backdrop--closing' : ''}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) requestClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="إعدادات الجاسوس"
      dir="rtl"
    >
      <div className={`auth-sheet rim-card ${isClosing ? 'auth-sheet--closing' : ''}`}>
        <div className="auth-sheet__handle-wrap" aria-hidden="true">
          <span className="auth-sheet__handle" />
        </div>

        <header className="overlay-header">
          <h2 className="overlay-title">إعدادات الجاسوس</h2>
          <button
            type="button"
            className="auth-icon-btn rim-button"
            onClick={requestClose}
            aria-label="إغلاق"
          >
            <img src={closeAuthIcon} alt="" width={16} height={16} aria-hidden="true" />
          </button>
        </header>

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
