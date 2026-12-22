export type NotificationPermissionState =
  | 'default'
  | 'granted'
  | 'denied'
  | 'unsupported';

export function getNotificationPermission(): NotificationPermissionState {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function requestNotificationPermission(): Promise<NotificationPermissionState> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission ?? 'denied';
  }
}

export async function showBrowserNotification(
  title: string,
  options?: NotificationOptions & { url?: string },
): Promise<boolean> {
  if (getNotificationPermission() !== 'granted') return false;

  const { url = '/', ...rest } = options ?? {};
  const notificationOptions: NotificationOptions = {
    icon: '/icon-192.png',
    badge: '/icon-192.png',
    dir: 'rtl',
    lang: 'ar',
    ...rest,
    data: {
      ...(rest.data as Record<string, unknown> | undefined),
      url,
    },
  };

  try {
    if ('serviceWorker' in navigator) {
      const registration = await Promise.race([
        navigator.serviceWorker.ready,
        new Promise<null>((resolve) => setTimeout(() => resolve(null), 1500)),
      ]);
      if (registration && typeof registration.showNotification === 'function') {
        await registration.showNotification(title, notificationOptions);
        return true;
      }
    }
  } catch {
    // fall through to window Notification fallback
  }

  try {
    const n = new Notification(title, notificationOptions);
    n.onclick = () => {
      window.focus();
      if (url && window.location.pathname !== url) {
        window.location.href = url;
      }
      n.close();
    };
    return true;
  } catch {
    return false;
  }
}
