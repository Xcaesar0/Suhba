import { useEffect, useRef } from 'react';

interface WakeLockSentinelLike {
  released: boolean;
  release: () => Promise<void>;
}

interface NavigatorWithWakeLock {
  wakeLock?: {
    request: (type: 'screen') => Promise<WakeLockSentinelLike>;
  };
}

/**
 * Keeps the device screen awake while the host component is mounted.
 * Automatically re-acquires the lock when the tab becomes visible again.
 */
export function useWakeLock(enabled = true): void {
  const sentinelRef = useRef<WakeLockSentinelLike | null>(null);

  useEffect(() => {
    if (!enabled) return;

    const nav = navigator as NavigatorWithWakeLock;
    if (!nav.wakeLock) return;

    let isActive = true;

    const requestLock = async () => {
      if (!isActive || document.visibilityState !== 'visible') return;
      if (sentinelRef.current && !sentinelRef.current.released) return;

      try {
        sentinelRef.current = await nav.wakeLock!.request('screen');
      } catch {
        // Wake Lock may be rejected due to low battery, browser policy, or permissions
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void requestLock();
      }
    };

    void requestLock();
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      isActive = false;
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      const sentinel = sentinelRef.current;
      sentinelRef.current = null;
      if (sentinel && !sentinel.released) {
        void sentinel.release().catch(() => {
          // ignore release errors on unmount
        });
      }
    };
  }, [enabled]);
}
