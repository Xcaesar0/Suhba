import { useEffect, useRef, useState } from 'react';
import closeAuthIcon from '../assets/icons/close-auth.svg';

export interface QrScannerModalProps {
  open: boolean;
  onClose: () => void;
  onScanCode: (code: string) => void;
}

type BarcodeDetectorLike = {
  detect: (source: HTMLVideoElement) => Promise<Array<{ rawValue?: string }>>;
};

type BarcodeDetectorConstructor = new (options: {
  formats: string[];
}) => BarcodeDetectorLike;

function extractRoomCode(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  try {
    const url = new URL(trimmed);
    const joinParam = url.searchParams.get('join') ?? url.searchParams.get('code');
    if (joinParam) {
      const digits = joinParam.replace(/\D/g, '').slice(0, 6);
      if (digits.length === 6) return digits;
    }
  } catch {
    // not a full URL; fall through to bare 6-digit check
  }

  const queryMatch = trimmed.match(/[?&](?:join|code)=(\d{6})/i);
  if (queryMatch?.[1]) return queryMatch[1];

  const digits = trimmed.replace(/\D/g, '');
  if (digits.length === 6) return digits;

  return null;
}

export function QrScannerModal({
  open,
  onClose,
  onScanCode,
}: QrScannerModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [status, setStatus] = useState<
    'starting' | 'scanning' | 'unsupported' | 'denied' | 'error'
  >('starting');
  const [invalidHint, setInvalidHint] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const invalidTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (invalidTimerRef.current !== null) {
        window.clearTimeout(invalidTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!open) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);

    let stream: MediaStream | null = null;
    let rafId = 0;
    let cancelled = false;
    let handled = false;

    const stopStream = () => {
      if (rafId) cancelAnimationFrame(rafId);
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
        stream = null;
      }
    };

    const start = async () => {
      const DetectorCtor = (
        window as Window & { BarcodeDetector?: BarcodeDetectorConstructor }
      ).BarcodeDetector;

      if (!navigator.mediaDevices?.getUserMedia || !DetectorCtor) {
        if (!cancelled) setStatus('unsupported');
        return;
      }

      setStatus('starting');
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
          audio: false,
        });
      } catch (err) {
        if (cancelled) return;
        const name = err instanceof Error ? err.name : '';
        if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
          setStatus('denied');
        } else {
          setStatus('error');
        }
        return;
      }

      if (cancelled) {
        stopStream();
        return;
      }

      const video = videoRef.current;
      if (!video) {
        stopStream();
        return;
      }

      video.srcObject = stream;
      try {
        await video.play();
      } catch {
        if (!cancelled) setStatus('error');
        stopStream();
        return;
      }

      let detector: BarcodeDetectorLike;
      try {
        detector = new DetectorCtor({ formats: ['qr_code'] });
      } catch {
        if (!cancelled) setStatus('unsupported');
        stopStream();
        return;
      }

      setStatus('scanning');

      const tick = async () => {
        if (cancelled || handled) return;
        if (video.readyState >= 2) {
          try {
            const codes = await detector.detect(video);
            for (const c of codes) {
              if (!c.rawValue) continue;
              const extracted = extractRoomCode(c.rawValue);
              if (extracted) {
                handled = true;
                stopStream();
                onScanCode(extracted);
                onClose();
                return;
              }
              if (!cancelled) {
                setInvalidHint(true);
                if (invalidTimerRef.current !== null) {
                  window.clearTimeout(invalidTimerRef.current);
                }
                invalidTimerRef.current = window.setTimeout(() => {
                  setInvalidHint(false);
                  invalidTimerRef.current = null;
                }, 2500);
              }
            }
          } catch {
            // ignore transient frame decode errors
          }
        }
        rafId = requestAnimationFrame(() => {
          void tick();
        });
      };

      rafId = requestAnimationFrame(() => {
        void tick();
      });
    };

    void start();

    return () => {
      cancelled = true;
      stopStream();
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose, onScanCode, retryCount]);

  if (!open) return null;

  return (
    <div
      className="auth-backdrop invite-modal-backdrop"
      dir="rtl"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="qr-modal rim-card"
        role="dialog"
        aria-modal="true"
        aria-label="مسح رمز QR"
      >
        <div className="qr-modal__header">
          <h2 className="qr-modal__title">مسح رمز الغرفة</h2>
          <button
            type="button"
            className="auth-icon-btn rim-button"
            onClick={onClose}
            aria-label="إغلاق"
          >
            <img src={closeAuthIcon} alt="" width={16} height={16} aria-hidden="true" />
          </button>
        </div>

        <div className="qr-modal__viewport rim-emerald">
          {(status === 'starting' || status === 'scanning') && (
            <>
              <video
                ref={videoRef}
                className="qr-modal__video"
                playsInline
                muted
                autoPlay
              />
              <span className="qr-modal__reticle" aria-hidden="true" />
            </>
          )}

          {status === 'unsupported' && (
            <div className="qr-modal__message">
              <p className="qr-modal__message-title">المتصفح لا يدعم المسح المباشر</p>
              <p className="qr-modal__message-sub">
                يمكنك كتابة رمز الغرفة المكون من 6 أرقام يدوياً أو فتح رابط الدعوة مباشرة.
              </p>
            </div>
          )}

          {status === 'denied' && (
            <div className="qr-modal__message">
              <p className="qr-modal__message-title">تم رفض إذن الكاميرا</p>
              <p className="qr-modal__message-sub">
                فعّل صلاحية الكاميرا من إعدادات المتصفح ثم أعد المحاولة، أو أدخل رمز الغرفة يدوياً.
              </p>
              <button
                type="button"
                className="results-secondary-btn rim-button"
                style={{ marginTop: 12, padding: '8px 18px', fontSize: 13 }}
                onClick={() => setRetryCount((c) => c + 1)}
              >
                إعادة المحاولة
              </button>
            </div>
          )}

          {status === 'error' && (
            <div className="qr-modal__message">
              <p className="qr-modal__message-title">تعذر تشغيل الكاميرا</p>
              <p className="qr-modal__message-sub">
                تأكد من عدم استخدام الكاميرا في تطبيق آخر، أو أدخل رمز الغرفة يدوياً.
              </p>
              <button
                type="button"
                className="results-secondary-btn rim-button"
                style={{ marginTop: 12, padding: '8px 18px', fontSize: 13 }}
                onClick={() => setRetryCount((c) => c + 1)}
              >
                إعادة المحاولة
              </button>
            </div>
          )}
        </div>

        {status === 'scanning' && (
          <p className="qr-modal__hint" style={invalidHint ? { color: '#f87171' } : undefined}>
            {invalidHint
              ? 'رمز QR غير صالح لغرفة صحبة'
              : 'وجّه الكاميرا نحو رمز QR الخاص بالغرفة'}
          </p>
        )}
      </div>
    </div>
  );
}

export default QrScannerModal;
