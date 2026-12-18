import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { IS_DEBUG } from '../lib/debugMode'
import { supabase } from '../lib/supabase'
import { isIosSafariBrowser, isRunningStandalone } from './usePwaInstall'

export interface PushPreferences {
  notifyFriendRequests: boolean
  notifyGameInvites: boolean
  notifyPromotions: boolean
}

const DEFAULT_PREFS: PushPreferences = {
  notifyFriendRequests: true,
  notifyGameInvites: true,
  notifyPromotions: true,
}

const DEBUG_PREFS_KEY = 'suhba_debug_push_prefs'

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4)
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/')
  const rawData = window.atob(base64)
  const buffer = new ArrayBuffer(rawData.length)
  const outputArray = new Uint8Array(buffer)
  for (let i = 0; i < rawData.length; i += 1) {
    outputArray[i] = rawData.charCodeAt(i)
  }
  return outputArray
}

function arrayBufferToBase64(buffer: ArrayBuffer | null): string {
  if (!buffer) return ''
  const bytes = new Uint8Array(buffer)
  let binary = ''
  for (let i = 0; i < bytes.byteLength; i += 1) {
    binary += String.fromCharCode(bytes[i])
  }
  return window.btoa(binary)
}

export function usePushNotifications() {
  const { user } = useAuth()

  const supported =
    typeof window !== 'undefined' &&
    'Notification' in window &&
    'serviceWorker' in navigator &&
    'PushManager' in window

  const requiresIosStandalone =
    typeof window !== 'undefined' &&
    isIosSafariBrowser() &&
    !isRunningStandalone()

  const [permission, setPermission] = useState<NotificationPermission>(() =>
    typeof window !== 'undefined' && 'Notification' in window
      ? Notification.permission
      : 'default'
  )
  const [isSubscribed, setIsSubscribed] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [prefs, setPrefs] = useState<PushPreferences>(() => {
    if (IS_DEBUG && typeof window !== 'undefined') {
      try {
        const raw = window.localStorage.getItem(DEBUG_PREFS_KEY)
        if (raw) return { ...DEFAULT_PREFS, ...JSON.parse(raw) }
      } catch {
        // ignore
      }
    }
    return DEFAULT_PREFS
  })

  useEffect(() => {
    if (IS_DEBUG || !supported || !user) return

    let active = true
    ;(async () => {
      try {
        const reg = await navigator.serviceWorker.getRegistration()
        const sub = await reg?.pushManager.getSubscription()
        if (!active) return

        if (sub) {
          setIsSubscribed(true)
          const { data } = await supabase
            .from('push_subscriptions')
            .select('notify_friend_requests, notify_game_invites, notify_promotions')
            .eq('user_id', user.id)
            .eq('endpoint', sub.endpoint)
            .maybeSingle()

          if (active && data) {
            setPrefs({
              notifyFriendRequests: data.notify_friend_requests,
              notifyGameInvites: data.notify_game_invites,
              notifyPromotions: data.notify_promotions,
            })
          }
        } else {
          setIsSubscribed(false)
        }
      } catch {
        // ignore
      }
    })()

    return () => {
      active = false
    }
  }, [supported, user])

  const enablePush = useCallback(async () => {
    setError(null)
    if (IS_DEBUG) {
      if ('Notification' in window && Notification.permission === 'default') {
        const res = await Notification.requestPermission()
        setPermission(res)
      } else {
        setPermission('granted')
      }
      setIsSubscribed(true)
      return { ok: true }
    }

    if (!supported) {
      return { ok: false, error: 'المتصفح لا يدعم إشعارات الدفع.' }
    }
    if (!user) {
      return { ok: false, error: 'سجّل الدخول أولاً لتفعيل الإشعارات.' }
    }

    const vapidPublicKey = import.meta.env.VITE_VAPID_PUBLIC_KEY as string | undefined
    if (!vapidPublicKey) {
      setError('مفتاح VAPID غير مضبوط في البيئة.')
      return { ok: false, error: 'مفتاح VAPID غير مضبوط.' }
    }

    setBusy(true)
    try {
      const perm = await Notification.requestPermission()
      setPermission(perm)
      if (perm !== 'granted') {
        setBusy(false)
        return { ok: false, error: 'لم يتم منح إذن الإشعارات.' }
      }

      const reg = await navigator.serviceWorker.ready
      let sub = await reg.pushManager.getSubscription()
      if (!sub) {
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(vapidPublicKey),
        })
      }

      const p256dh = arrayBufferToBase64(sub.getKey('p256dh'))
      const auth = arrayBufferToBase64(sub.getKey('auth'))

      const { error: dbErr } = await supabase.from('push_subscriptions').upsert(
        {
          user_id: user.id,
          endpoint: sub.endpoint,
          p256dh,
          auth,
          notify_friend_requests: prefs.notifyFriendRequests,
          notify_game_invites: prefs.notifyGameInvites,
          notify_promotions: prefs.notifyPromotions,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'endpoint' }
      )

      if (dbErr) {
        setError(dbErr.message)
        setBusy(false)
        return { ok: false, error: dbErr.message }
      }

      setIsSubscribed(true)
      setBusy(false)
      return { ok: true }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'تعذر تفعيل الإشعارات.'
      setError(msg)
      setBusy(false)
      return { ok: false, error: msg }
    }
  }, [prefs, supported, user])

  const updatePreference = useCallback(
    async (key: keyof PushPreferences, value: boolean) => {
      const next = { ...prefs, [key]: value }
      setPrefs(next)

      if (IS_DEBUG) {
        window.localStorage.setItem(DEBUG_PREFS_KEY, JSON.stringify(next))
        return
      }

      if (!user || !supported) return
      const reg = await navigator.serviceWorker.getRegistration()
      const sub = await reg?.pushManager.getSubscription()
      if (!sub) return

      await supabase
        .from('push_subscriptions')
        .update({
          notify_friend_requests: next.notifyFriendRequests,
          notify_game_invites: next.notifyGameInvites,
          notify_promotions: next.notifyPromotions,
          updated_at: new Date().toISOString(),
        })
        .eq('user_id', user.id)
        .eq('endpoint', sub.endpoint)
    },
    [prefs, supported, user]
  )

  const sendDebugTestNotification = useCallback(async () => {
    if (!IS_DEBUG) return
    if ('Notification' in window) {
      if (Notification.permission === 'default') {
        const perm = await Notification.requestPermission()
        setPermission(perm)
        if (perm !== 'granted') return
      }
      if (Notification.permission === 'granted') {
        new Notification('صُحْبَة — اختبار الإشعار', {
          body: 'خالد المنصور يدعوك للانضمام إلى غرفة انقلاب!',
          icon: '/icons/icon-192.png',
          dir: 'rtl',
          lang: 'ar',
        })
      }
    }
  }, [])

  return {
    supported,
    requiresIosStandalone,
    permission,
    isSubscribed,
    busy,
    error,
    prefs,
    enablePush,
    updatePreference,
    sendDebugTestNotification,
  }
}
