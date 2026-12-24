import { useCallback, useEffect, useRef, useState } from 'react';
import { playCue } from '../lib/feedback';

export type ToastType = 'success' | 'info' | 'error';

export interface ToastState {
  type: ToastType;
  message: string;
}

export function useToast(durationMs = 2400) {
  const [toast, setToast] = useState<ToastState | null>(null);
  const timerRef = useRef<number | null>(null);

  const clearToast = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setToast(null);
  }, []);

  const showToast = useCallback(
    (message: string, type: ToastType = 'success') => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      setToast({ type, message });
      if (type === 'error') {
        playCue('error');
      }
      timerRef.current = window.setTimeout(() => {
        setToast(null);
        timerRef.current = null;
      }, durationMs);
    },
    [durationMs],
  );

  useEffect(() => clearToast, [clearToast]);

  return { toast, showToast, clearToast };
}
