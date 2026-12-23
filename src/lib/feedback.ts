import { isHapticsEnabled, isSoundEnabled } from './preferences';

export type FeedbackCue =
  | 'tap'
  | 'toggle-on'
  | 'toggle-off'
  | 'copy'
  | 'join'
  | 'leave'
  | 'ready'
  | 'curtain-peek'
  | 'role-citizen'
  | 'role-spy'
  | 'turn-advance'
  | 'vote-cast'
  | 'tie'
  | 'eliminated'
  | 'win-citizens'
  | 'win-spy'
  | 'error';

export const CUE_FILES: Record<FeedbackCue, string> = {
  tap: '/audio/tap.mp3',
  'toggle-on': '/audio/toggle-on.mp3',
  'toggle-off': '/audio/toggle-off.mp3',
  copy: '/audio/copy.mp3',
  join: '/audio/join.mp3',
  leave: '/audio/leave.mp3',
  ready: '/audio/ready.mp3',
  'curtain-peek': '/audio/curtain-peek.mp3',
  'role-citizen': '/audio/role-citizen.mp3',
  'role-spy': '/audio/role-spy.mp3',
  'turn-advance': '/audio/turn-advance.mp3',
  'vote-cast': '/audio/vote-cast.mp3',
  tie: '/audio/tie.mp3',
  eliminated: '/audio/eliminated.mp3',
  'win-citizens': '/audio/win-citizens.mp3',
  'win-spy': '/audio/win-spy.mp3',
  error: '/audio/error.mp3',
};

const CUE_VOLUMES: Record<FeedbackCue, number> = {
  tap: 0.28,
  'toggle-on': 0.34,
  'toggle-off': 0.3,
  copy: 0.36,
  join: 0.38,
  leave: 0.34,
  ready: 0.42,
  'curtain-peek': 0.28,
  'role-citizen': 0.42,
  'role-spy': 0.44,
  'turn-advance': 0.36,
  'vote-cast': 0.45,
  tie: 0.46,
  eliminated: 0.48,
  'win-citizens': 0.5,
  'win-spy': 0.48,
  error: 0.4,
};

const CUE_HAPTICS: Record<FeedbackCue, number | number[]> = {
  tap: 10,
  'toggle-on': 14,
  'toggle-off': 10,
  copy: 18,
  join: 16,
  leave: [16, 20, 12],
  ready: [14, 18, 16],
  'curtain-peek': 12,
  'role-citizen': [14, 24, 18],
  'role-spy': [28, 30, 28],
  'turn-advance': 14,
  'vote-cast': [20, 18, 22],
  tie: [24, 30, 24],
  eliminated: [36, 28, 24],
  'win-citizens': [16, 24, 16, 24, 28],
  'win-spy': [32, 24, 32],
  error: [26, 24, 26],
};

const CUE_COOLDOWNS_MS: Partial<Record<FeedbackCue, number>> = {
  tap: 55,
  'curtain-peek': 180,
  copy: 120,
  error: 180,
};

let audioCtx: AudioContext | null = null;
let unlocked = false;
let preloadStarted = false;
const bufferCache = new Map<FeedbackCue, AudioBuffer>();
const pendingDecodes = new Map<FeedbackCue, Promise<AudioBuffer | null>>();
const lastPlayedAt = new Map<FeedbackCue, number>();

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (audioCtx) return audioCtx;
  const Ctor =
    window.AudioContext ||
    (window as Window & { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctor) return null;
  try {
    audioCtx = new Ctor();
  } catch {
    audioCtx = null;
  }
  return audioCtx;
}

async function fetchAndDecode(cue: FeedbackCue): Promise<AudioBuffer | null> {
  const cached = bufferCache.get(cue);
  if (cached) return cached;

  const inflight = pendingDecodes.get(cue);
  if (inflight) return inflight;

  const ctx = getAudioContext();
  if (!ctx) return null;

  const task = fetch(CUE_FILES[cue])
    .then((res) => (res.ok ? res.arrayBuffer() : null))
    .then((arr) => (arr ? ctx.decodeAudioData(arr.slice(0)) : null))
    .then((buf) => {
      if (buf) bufferCache.set(cue, buf);
      return buf;
    })
    .catch(() => null)
    .finally(() => {
      pendingDecodes.delete(cue);
    });

  pendingDecodes.set(cue, task);
  return task;
}

export function preloadAllCues(): void {
  if (preloadStarted || typeof window === 'undefined') return;
  preloadStarted = true;
  const ctx = getAudioContext();
  if (!ctx) return;
  (Object.keys(CUE_FILES) as FeedbackCue[]).forEach((cue) => {
    void fetchAndDecode(cue);
  });
}

export function unlockAudio(): void {
  if (typeof window === 'undefined') return;
  const ctx = getAudioContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') {
    void ctx.resume().catch(() => {});
  }
  unlocked = true;
  preloadAllCues();
}

export function initFeedbackListeners(): () => void {
  if (typeof window === 'undefined') return () => {};
  const onFirstGesture = () => {
    unlockAudio();
  };
  window.addEventListener('pointerdown', onFirstGesture, { passive: true });
  window.addEventListener('keydown', onFirstGesture, { passive: true });
  return () => {
    window.removeEventListener('pointerdown', onFirstGesture);
    window.removeEventListener('keydown', onFirstGesture);
  };
}

function playHtmlAudioFallback(cue: FeedbackCue): void {
  if (typeof Audio === 'undefined') return;
  try {
    const el = new Audio(CUE_FILES[cue]);
    el.volume = CUE_VOLUMES[cue];
    el.preload = 'auto';
    void el.play().catch(() => {});
  } catch {
    // ignore autoplay / decode errors
  }
}

function vibrateForCue(cue: FeedbackCue): void {
  if (!isHapticsEnabled()) return;
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') {
    return;
  }
  try {
    navigator.vibrate(CUE_HAPTICS[cue]);
  } catch {
    // ignore unsupported vibration errors
  }
}

export interface PlayCueOptions {
  /** Force sound playback even when checking toggle-on right as preference flips. */
  skipSoundGate?: boolean;
  skipHaptics?: boolean;
}

export function playCue(cue: FeedbackCue, options: PlayCueOptions = {}): void {
  if (typeof window === 'undefined') return;

  const now = performance.now();
  const cooldown = CUE_COOLDOWNS_MS[cue] ?? 0;
  if (cooldown > 0) {
    const prev = lastPlayedAt.get(cue) ?? 0;
    if (now - prev < cooldown) return;
  }
  lastPlayedAt.set(cue, now);

  const shouldPlaySound = options.skipSoundGate || isSoundEnabled();
  const shouldVibrate = !options.skipHaptics && isHapticsEnabled();

  if (shouldPlaySound) {
    const ctx = getAudioContext();
    if (ctx) {
      if (ctx.state === 'suspended' && unlocked) {
        void ctx.resume().catch(() => {});
      }
      const cached = bufferCache.get(cue);
      if (cached && ctx.state === 'running') {
        try {
          const src = ctx.createBufferSource();
          const gain = ctx.createGain();
          src.buffer = cached;
          gain.gain.value = CUE_VOLUMES[cue];
          src.connect(gain);
          gain.connect(ctx.destination);
          src.start(0);
        } catch {
          playHtmlAudioFallback(cue);
        }
      } else {
        playHtmlAudioFallback(cue);
        void fetchAndDecode(cue);
      }
    } else {
      playHtmlAudioFallback(cue);
    }
  }

  if (shouldVibrate) {
    vibrateForCue(cue);
  }
}
