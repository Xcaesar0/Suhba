import { clientsClaim } from 'workbox-core'
import { ExpirationPlugin } from 'workbox-expiration'
import {
  cleanupOutdatedCaches,
  createHandlerBoundToURL,
  precacheAndRoute,
} from 'workbox-precaching'
import { NavigationRoute, registerRoute } from 'workbox-routing'
import {
  CacheFirst,
  NetworkOnly,
  StaleWhileRevalidate,
} from 'workbox-strategies'

interface SwGlobal {
  __WB_MANIFEST: Array<{ url: string; revision: string | null }>
  skipWaiting: () => Promise<void>
  registration: ServiceWorkerRegistration
  clients: {
    matchAll: (options?: {
      type?: 'window' | 'worker' | 'sharedworker' | 'all'
      includeUncontrolled?: boolean
    }) => Promise<
      Array<{
        url: string
        focus: () => Promise<unknown>
        navigate?: (url: string) => Promise<unknown>
        postMessage?: (message: unknown) => void
      }>
    >
    openWindow: (url: string) => Promise<unknown>
  }
  location: Location
  addEventListener: (type: string, listener: (event: unknown) => void) => void
}

declare const self: SwGlobal

self.skipWaiting()
clientsClaim()
cleanupOutdatedCaches()
precacheAndRoute(self.__WB_MANIFEST)

// SPA Navigation fallback (never intercept Supabase/API paths)
registerRoute(
  new NavigationRoute(createHandlerBoundToURL('/index.html'), {
    denylist: [/^\/rest\//, /^\/functions\//, /^\/auth\//, /^\/storage\//],
  })
)

// CRITICAL: Never cache live Supabase Auth, REST, Storage, Edge Functions, or Realtime
registerRoute(
  ({ url }) =>
    url.hostname.endsWith('.supabase.co') ||
    /^\/(rest|functions|auth|storage)\/v1\//i.test(url.pathname),
  new NetworkOnly()
)

// Cache static images (game icons, Coup cards, avatars)
registerRoute(
  ({ request, url }) =>
    request.destination === 'image' ||
    /\.(?:png|webp|jpg|jpeg|svg|avif)$/i.test(url.pathname),
  new CacheFirst({
    cacheName: 'suhba-images',
    plugins: [
      new ExpirationPlugin({
        maxEntries: 80,
        maxAgeSeconds: 60 * 60 * 24 * 14,
      }),
    ],
  })
)

// Cache Google Fonts if referenced
registerRoute(
  ({ url }) =>
    url.hostname === 'fonts.googleapis.com' ||
    url.hostname === 'fonts.gstatic.com',
  new StaleWhileRevalidate({
    cacheName: 'google-fonts',
    plugins: [
      new ExpirationPlugin({
        maxEntries: 20,
        maxAgeSeconds: 60 * 60 * 24 * 30,
      }),
    ],
  })
)

interface PushPayload {
  title?: string
  body?: string
  url?: string
  tag?: string
  icon?: string
}

self.addEventListener('push', (rawEvent) => {
  const event = rawEvent as {
    data?: { json: () => PushPayload; text: () => string }
    waitUntil: (p: Promise<unknown>) => void
  }

  let payload: PushPayload = {}
  if (event.data) {
    try {
      payload = event.data.json()
    } catch {
      payload = { body: event.data.text() }
    }
  }

  const title = payload.title ?? 'صُحْبَة'
  const options: NotificationOptions & { dir?: string; lang?: string } = {
    body: payload.body ?? 'لديك إشعار جديد في صُحْبَة',
    icon: payload.icon ?? '/icons/icon-192.png',
    badge: '/icons/icon-192.png',
    dir: 'rtl',
    lang: 'ar',
    tag: payload.tag ?? 'suhba-notification',
    data: { url: payload.url ?? '/' },
  }

  event.waitUntil(self.registration.showNotification(title, options))
})

self.addEventListener('notificationclick', (rawEvent) => {
  const event = rawEvent as {
    notification: Notification & { data?: { url?: string } }
    waitUntil: (p: Promise<unknown>) => void
  }

  event.notification.close()
  const rawUrl = event.notification.data?.url ?? '/'
  const targetUrl = new URL(rawUrl, self.location.origin).href

  event.waitUntil(
    self.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then(async (clientList) => {
        for (const client of clientList) {
          if (client.url.startsWith(self.location.origin)) {
            await client.focus()
            try {
              if (client.navigate) {
                await client.navigate(targetUrl)
              }
            } catch {
              // Fallback handled via postMessage below
            }
            client.postMessage?.({
              type: 'NOTIFICATION_CLICK',
              url: targetUrl,
            })
            return
          }
        }
        return self.clients.openWindow(targetUrl)
      })
  )
})
