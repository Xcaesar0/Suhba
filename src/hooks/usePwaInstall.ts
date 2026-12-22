import { useCallback, useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
  prompt: () => Promise<void>;
}

export type PwaInstallOutcome = 'accepted' | 'dismissed' | 'ios' | 'unavailable';

// Module-level store so beforeinstallprompt is never lost across lazy route mounts
let globalDeferredPrompt: BeforeInstallPromptEvent | null = null;
let globalIsInstalled = false;
const listeners = new Set<() => void>();

function notifyListeners() {
  listeners.forEach((cb) => cb());
}

function detectStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia?.('(display-mode: standalone)').matches ||
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function detectIosSafari(): boolean {
  if (typeof window === 'undefined' || detectStandalone()) return false;
  const ua = window.navigator.userAgent || '';
  const isIosDevice =
    /iPad|iPhone|iPod/i.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isWebKit = /WebKit/i.test(ua);
  const isOtherIosBrowser = /CriOS|FxiOS|OPiOS|EdgiOS/i.test(ua);
  return isIosDevice && isWebKit && !isOtherIosBrowser;
}

export function initPwaInstallListeners(onInstalled?: () => void): () => void {
  if (typeof window === 'undefined') return () => {};

  const handleBeforeInstallPrompt = (e: Event) => {
    e.preventDefault();
    globalDeferredPrompt = e as BeforeInstallPromptEvent;
    notifyListeners();
  };

  const handleAppInstalled = () => {
    globalDeferredPrompt = null;
    globalIsInstalled = true;
    notifyListeners();
    onInstalled?.();
  };

  window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
  window.addEventListener('appinstalled', handleAppInstalled);

  return () => {
    window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.removeEventListener('appinstalled', handleAppInstalled);
  };
}

export function usePwaInstall() {
  const [, forceUpdate] = useState(0);
  const [iosSheetOpen, setIosSheetOpen] = useState(false);

  useEffect(() => {
    const sync = () => forceUpdate((n) => n + 1);
    listeners.add(sync);
    return () => {
      listeners.delete(sync);
    };
  }, []);

  const isStandalone = detectStandalone();
  const isInstalled = globalIsInstalled || isStandalone;
  const canPromptInstall = Boolean(globalDeferredPrompt);
  const isIosSafari = detectIosSafari();

  const promptInstall = useCallback(async (): Promise<PwaInstallOutcome> => {
    if (globalDeferredPrompt) {
      const promptEvent = globalDeferredPrompt;
      globalDeferredPrompt = null;
      notifyListeners();
      try {
        await promptEvent.prompt();
        const choice = await promptEvent.userChoice;
        if (choice.outcome === 'accepted') {
          globalIsInstalled = true;
          notifyListeners();
          return 'accepted';
        }
        return 'dismissed';
      } catch {
        return 'unavailable';
      }
    }

    if (isIosSafari) {
      setIosSheetOpen(true);
      return 'ios';
    }

    return 'unavailable';
  }, [isIosSafari]);

  return {
    isStandalone,
    isInstalled,
    canPromptInstall,
    isIosSafari,
    iosSheetOpen,
    setIosSheetOpen,
    promptInstall,
  };
}
