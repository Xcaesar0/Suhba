import { PrimaryCTA } from '../PrimaryCTA';
import { formatRoomCode } from '../../lib/rooms';
import arrowBackIcon from '../../assets/icons/arrow-back-rtl.svg';

export type LobbyStatusMode = 'creating' | 'joining' | 'error';

export interface LobbyStatusScreenProps {
  mode: LobbyStatusMode;
  roomCode?: string;
  errorMessage?: string;
  onCancel?: () => void;
  onRetry?: () => void;
  onBackHome?: () => void;
}

export function LobbyStatusScreen({
  mode,
  roomCode,
  errorMessage,
  onCancel,
  onRetry,
  onBackHome,
}: LobbyStatusScreenProps) {
  const isError = mode === 'error';
  const isJoining = mode === 'joining';
  const formattedCode = roomCode ? formatRoomCode(roomCode) : '';

  const handleTopBack = () => {
    if (isError) {
      (onBackHome ?? onCancel)?.();
    } else {
      (onCancel ?? onBackHome)?.();
    }
  };

  return (
    <div className="lobby-status-shell" dir="rtl">
      <div className="lobby-status-page">
        {/* Minimal RTL Top Bar */}
        <header className="lobby-status__topbar">
          <button
            type="button"
            className="lobby-icon-btn rim-button"
            onClick={handleTopBack}
            aria-label={isError ? 'العودة إلى الرئيسية' : 'إلغاء'}
          >
            <img src={arrowBackIcon} alt="" width={18} height={18} aria-hidden="true" />
          </button>
        </header>

        {/* Vertically Centered Stage */}
        <main className="lobby-status__main">
          <div className="lobby-status__center lobby-status-enter">
            <span
              className={`lobby-status__glow ${
                isError ? 'lobby-status__glow--error' : 'lobby-status__glow--emerald'
              }`}
              aria-hidden="true"
            />

            {isError ? (
              <div className="lobby-status__error-badge" aria-hidden="true">
                <svg
                  width="34"
                  height="34"
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"
                    stroke="#F87171"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M12 9v4"
                    stroke="#F87171"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  />
                  <circle cx="12" cy="17" r="1" fill="#F87171" />
                </svg>
              </div>
            ) : (
              <div
                className="lobby-status__loader"
                role="status"
                aria-label={isJoining ? 'جارٍ الانضمام إلى الغرفة' : 'جارٍ إنشاء الغرفة'}
              >
                <span className="lobby-status__track" aria-hidden="true" />
                <svg
                  className="lobby-status__arc"
                  width="104"
                  height="104"
                  viewBox="0 0 104 104"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  aria-hidden="true"
                >
                  <path
                    d="M52 4 A48 48 0 0 1 93.57 76"
                    stroke="#34D399"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                  />
                </svg>
                <span className="lobby-status__disc rim-emerald" aria-hidden="true">
                  <span className="lobby-status__mark">ص</span>
                </span>
              </div>
            )}

            {isJoining && formattedCode && (
              <div className="lobby-status__code-pill rim-emerald">
                <span className="lobby-status__code-label">رمز الغرفة:</span>
                <span className="lobby-status__code-value" dir="ltr">
                  {formattedCode}
                </span>
              </div>
            )}

            <div className="lobby-status__copy">
              <h1 className="lobby-status__title">
                {isError
                  ? 'تعذر الانضمام إلى الغرفة'
                  : isJoining
                    ? (
                      <>
                        جارٍ الانضمام إلى الغرفة
                        <span className="lobby-status__ellipsis" aria-hidden="true">...</span>
                      </>
                    )
                    : (
                      <>
                        جارٍ إنشاء الغرفة
                        <span className="lobby-status__ellipsis" aria-hidden="true">...</span>
                      </>
                    )}
              </h1>
              <p className="lobby-status__subtitle">
                {isError
                  ? (errorMessage || 'تحقق من صحة رمز الغرفة أو من اتصالك بالإنترنت ثم حاول مجدداً.')
                  : isJoining
                    ? 'نتحقق من الاتصال ونحجز مكانك مع اللاعبين'
                    : 'نجهّز لك غرفة اللعب والرمز الخاص بك'}
              </p>
            </div>
          </div>
        </main>

        {/* Bottom Footer */}
        <footer className="lobby-status__footer">
          {isError ? (
            <div className="lobby-status__actions">
              <PrimaryCTA
                label="إعادة المحاولة"
                variant="default"
                onClick={onRetry}
              />
              <button
                type="button"
                className="results-secondary-btn rim-button"
                onClick={onBackHome ?? onCancel}
              >
                العودة إلى الرئيسية
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="lobby-status__cancel"
              onClick={onCancel ?? onBackHome}
            >
              إلغاء
            </button>
          )}
        </footer>
      </div>
    </div>
  );
}

export default LobbyStatusScreen;
