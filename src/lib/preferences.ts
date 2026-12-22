export const SOUND_KEY = 'suhbav1_sound_enabled';
export const HAPTICS_KEY = 'suhbav1_haptics_enabled';
export const NOTIF_INVITES_KEY = 'suhbav1_notif_invites';
export const NOTIF_UPDATES_KEY = 'suhbav1_notif_updates';

function readBoolPref(key: string, fallback: boolean): boolean {
  try {
    const raw = localStorage.getItem(key);
    if (raw === 'true') return true;
    if (raw === 'false') return false;
    return fallback;
  } catch {
    return fallback;
  }
}

function writeBoolPref(key: string, value: boolean): void {
  try {
    localStorage.setItem(key, String(value));
  } catch {
    // ignore storage errors
  }
}

export function isSoundEnabled(): boolean {
  return readBoolPref(SOUND_KEY, true);
}

export function isHapticsEnabled(): boolean {
  return readBoolPref(HAPTICS_KEY, true);
}

export function isSoundAndHapticsEnabled(): boolean {
  return isSoundEnabled() || isHapticsEnabled();
}

export function setSoundEnabledPref(enabled: boolean): void {
  writeBoolPref(SOUND_KEY, enabled);
}

export function setHapticsEnabledPref(enabled: boolean): void {
  writeBoolPref(HAPTICS_KEY, enabled);
}

export function setSoundAndHapticsEnabled(enabled: boolean): void {
  writeBoolPref(SOUND_KEY, enabled);
  writeBoolPref(HAPTICS_KEY, enabled);
}

export function isNotifInvitesEnabled(): boolean {
  return readBoolPref(NOTIF_INVITES_KEY, true);
}

export function isNotifUpdatesEnabled(): boolean {
  return readBoolPref(NOTIF_UPDATES_KEY, false);
}

export function setNotifInvitesEnabled(enabled: boolean): void {
  writeBoolPref(NOTIF_INVITES_KEY, enabled);
}

export function setNotifUpdatesEnabled(enabled: boolean): void {
  writeBoolPref(NOTIF_UPDATES_KEY, enabled);
}

export type FeedbackType = 'tap' | 'confirm' | 'warning' | 'success';

/**
 * Lightweight tactile feedback driven by `suhbav1_haptics_enabled`.
 * Safe no-op on browsers/devices without Vibration API support.
 */
export function playFeedback(type: FeedbackType = 'tap'): void {
  if (!isHapticsEnabled()) return;
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') {
    return;
  }
  try {
    if (type === 'tap') navigator.vibrate(12);
    else if (type === 'confirm') navigator.vibrate([15, 20, 15]);
    else if (type === 'warning') navigator.vibrate([25, 30, 25]);
    else if (type === 'success') navigator.vibrate(20);
  } catch {
    // ignore vibration errors
  }
}
