import { useCallback, useEffect, useState } from 'react'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

let deferredPrompt: BeforeInstallPromptEvent | null = null
const listeners = new Set<() => void>()

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    deferredPrompt = e as BeforeInstallPromptEvent
    listeners.forEach((fn) => fn())
  })

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null
    listeners.forEach((fn) => fn())
  })
}

export function isRunningStandalone(): boolean {
  if (typeof window === 'undefined') return false
  const nav = window.navigator as Navigator & { standalone?: boolean }
  return (
    window.matchMedia?.('(display-mode: standalone)')?.matches === true ||
    nav.standalone === true
  )
}

export function isIosSafariBrowser(): boolean {
  if (typeof window === 'undefined') return false
  const ua = window.navigator.userAgent
  const isIos = /iPad|iPhone|iPod/.test(ua)
  const isSafari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua)
  return isIos && isSafari
}

export function usePwaInstall() {
  const [hasPrompt, setHasPrompt] = useState(() => Boolean(deferredPrompt))
  const [isStandalone, setIsStandalone] = useState(() => isRunningStandalone())
  const isIosSafari = isIosSafariBrowser()

  useEffect(() => {
    const sync = () => {
      setHasPrompt(Boolean(deferredPrompt))
      setIsStandalone(isRunningStandalone())
    }
    listeners.add(sync)

    const mq = window.matchMedia?.('(display-mode: standalone)')
    mq?.addEventListener?.('change', sync)

    return () => {
      listeners.delete(sync)
      mq?.removeEventListener?.('change', sync)
    }
  }, [])

  const triggerInstall = useCallback(async (): Promise<'accepted' | 'dismissed' | 'unavailable'> => {
    if (!deferredPrompt) return 'unavailable'
    await deferredPrompt.prompt()
    const { outcome } = await deferredPrompt.userChoice
    if (outcome === 'accepted') {
      deferredPrompt = null
      setHasPrompt(false)
    }
    return outcome
  }, [])

  return {
    isStandalone,
    canPromptInstall: hasPrompt,
    isIosSafari,
    triggerInstall,
  }
}
