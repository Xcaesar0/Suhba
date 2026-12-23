import { useEffect, useRef, useState, type FormEvent } from 'react';
import { PrimaryCTA } from './PrimaryCTA';
import { signInAsGuest, signInWithGoogle } from '../lib/auth';
import { isSupabaseConfigured } from '../lib/supabase';
import closeAuthIcon from '../assets/icons/close-auth.svg';
import googleIcon from '../assets/icons/google.svg';
import userAuthIcon from '../assets/icons/user-auth.svg';
import userInputIcon from '../assets/icons/user-input.svg';
import infoAmberIcon from '../assets/icons/info-amber.svg';
import arrowBackIcon from '../assets/icons/arrow-back-rtl.svg';

export type AuthModalStep = 'choices' | 'guest';

export interface AuthUser {
  id?: string;
  name: string;
  mode: 'google' | 'guest';
  avatarUrl?: string | null;
}

export interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  onSignIn: (user: AuthUser) => void;
}

export function AuthModal({ open, onClose, onSignIn }: AuthModalProps) {
  const [step, setStep] = useState<AuthModalStep>('choices');
  const [guestName, setGuestName] = useState('');
  const [isClosing, setIsClosing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submittingKind, setSubmittingKind] = useState<'google' | 'guest' | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const trimmedName = guestName.trim();
  const isNameValid = trimmedName.length > 0;

  useEffect(() => {
    if (!open) return;
    setStep('choices');
    setIsClosing(false);
    setGuestName('');
    setSubmitting(false);
    setSubmittingKind(null);
    setAuthError(null);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        e.stopImmediatePropagation();
        requestClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [open]);

  useEffect(() => {
    if (open && step === 'guest') {
      const timer = setTimeout(() => {
        inputRef.current?.focus();
      }, 120);
      return () => clearTimeout(timer);
    }
  }, [open, step]);

  if (!open) return null;

  const requestClose = () => {
    if (isClosing) return;
    setIsClosing(true);
    setTimeout(() => {
      setIsClosing(false);
      onClose();
    }, 180);
  };

  const handleGoogleStub = async () => {
    if (submitting) return;
    setAuthError(null);
    setSubmitting(true);
    setSubmittingKind('google');
    const { error } = await signInWithGoogle();
    setSubmitting(false);
    setSubmittingKind(null);
    if (error) {
      if (!isSupabaseConfigured) {
        // Fallback gracefully when Supabase isn't configured (local preview)
        onSignIn({ name: 'حساب Google', mode: 'google' });
        requestClose();
        return;
      }
      setAuthError('تعذر تسجيل الدخول بحساب Google، يرجى المحاولة مرة أخرى.');
    }
    // On real OAuth, Supabase redirects the browser back with a session.
  };

  const handleGuestSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!isNameValid || submitting) return;
    setAuthError(null);
    setSubmitting(true);
    setSubmittingKind('guest');
    const { user, error } = await signInAsGuest(trimmedName);
    setSubmitting(false);
    setSubmittingKind(null);
    if (error && isSupabaseConfigured) {
      setAuthError('تعذر الدخول كضيف حالياً، يرجى المحاولة مرة أخرى.');
      return;
    }
    onSignIn({
      id: user.id,
      name: user.name,
      mode: 'guest',
      avatarUrl: user.avatarUrl ?? null,
    });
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
      aria-label={step === 'choices' ? 'سجّل دخولك للمتابعة' : 'الدخول كضيف'}
      dir="rtl"
    >
      <div
        className={`auth-sheet ${isClosing ? 'auth-sheet--closing' : ''}`}
      >
        <div className="auth-sheet__handle-wrap" aria-hidden="true">
          <span className="auth-sheet__handle" />
        </div>

        {step === 'choices' ? (
          <div className="auth-sheet__content" key="step-choices">
            <header className="auth-sheet__header">
              <div className="auth-sheet__top-row">
                <h2 className="auth-sheet__title">سجّل دخولك للمتابعة</h2>
                <button
                  type="button"
                  className="auth-icon-btn"
                  onClick={requestClose}
                  aria-label="إغلاق"
                >
                  <img
                    src={closeAuthIcon}
                    alt=""
                    width={16}
                    height={16}
                    aria-hidden="true"
                  />
                </button>
              </div>
              <p className="auth-sheet__subtitle">
                اختر طريقة الدخول لإنشاء غرفة أو الانضمام إلى اللعب
              </p>
            </header>

            <div className="auth-actions">
              <div className="auth-google-group">
                <span className="auth-recommended-badge">مُوصى به</span>
                <PrimaryCTA
                  label={
                    submittingKind === 'google'
                      ? 'جارٍ التحويل...'
                      : 'المتابعة باستخدام Google'
                  }
                  variant={submitting ? 'waiting' : 'default'}
                  disabled={submitting}
                  className="auth-google-btn"
                  leadingIcon={
                    <img
                      src={googleIcon}
                      alt=""
                      width={20}
                      height={20}
                      aria-hidden="true"
                      className="auth-btn-icon"
                    />
                  }
                  onClick={handleGoogleStub}
                />
                {authError && (
                  <p
                    className="auth-warning-note"
                    role="alert"
                    style={{ color: '#f87171', marginTop: 8 }}
                  >
                    <span>{authError}</span>
                  </p>
                )}
              </div>

              <div className="auth-divider" aria-hidden="true">
                <span className="auth-divider__line" />
                <span className="auth-divider__text">أو</span>
                <span className="auth-divider__line" />
              </div>

              <div className="auth-guest-group">
                <button
                  type="button"
                  className="auth-guest-btn"
                  onClick={() => setStep('guest')}
                >
                  <img
                    src={userAuthIcon}
                    alt=""
                    width={18}
                    height={18}
                    aria-hidden="true"
                    className="auth-btn-icon"
                  />
                  <span>الدخول كضيف</span>
                </button>

                <p className="auth-warning-note">
                  <img
                    src={infoAmberIcon}
                    alt=""
                    width={14}
                    height={14}
                    aria-hidden="true"
                  />
                  <span>ملاحظة: بيانات الضيف وإحصائياته لا تُحفظ.</span>
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="auth-sheet__content" key="step-guest">
            <header className="auth-sheet__header">
              <div className="auth-sheet__top-row">
                <div className="auth-title-with-back">
                  <button
                    type="button"
                    className="auth-icon-btn"
                    onClick={() => setStep('choices')}
                    aria-label="رجوع"
                  >
                    <img
                      src={arrowBackIcon}
                      alt=""
                      width={18}
                      height={18}
                      aria-hidden="true"
                    />
                  </button>
                  <h2 className="auth-sheet__title">الدخول كضيف</h2>
                </div>
                <button
                  type="button"
                  className="auth-icon-btn"
                  onClick={requestClose}
                  aria-label="إغلاق"
                >
                  <img
                    src={closeAuthIcon}
                    alt=""
                    width={16}
                    height={16}
                    aria-hidden="true"
                  />
                </button>
              </div>
              <p className="auth-sheet__subtitle">
                اختر اسماً مستعاراً يظهر للاعبين داخل الغرفة
              </p>
            </header>

            <form className="auth-guest-form" onSubmit={handleGuestSubmit}>
              <div className="auth-input-wrap">
                <img
                  src={userInputIcon}
                  alt=""
                  width={18}
                  height={18}
                  aria-hidden="true"
                  className="auth-input-icon"
                />
                <input
                  ref={inputRef}
                  type="text"
                  maxLength={24}
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  placeholder="أدخل اسمك المستعار"
                  aria-label="أدخل اسمك المستعار"
                  className="auth-input"
                />
              </div>

              <PrimaryCTA
                type="submit"
                label={submittingKind === 'guest' ? 'جارٍ الدخول...' : 'دخول'}
                variant={isNameValid && !submitting ? 'default' : 'waiting'}
                disabled={!isNameValid || submitting}
                className="auth-submit-cta"
              />

              {authError && (
                <p
                  className="auth-warning-note"
                  role="alert"
                  style={{ color: '#f87171' }}
                >
                  <span>{authError}</span>
                </p>
              )}

              <p className="auth-warning-note">
                <img
                  src={infoAmberIcon}
                  alt=""
                  width={14}
                  height={14}
                  aria-hidden="true"
                />
                <span>ملاحظة: بيانات الضيف وإحصائياته لا تُحفظ.</span>
              </p>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}

export default AuthModal;
