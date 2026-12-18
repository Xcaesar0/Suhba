export type SfxName =
  | 'ui-tap'
  | 'ui-toggle'
  | 'modal-open'
  | 'notify-ping'
  | 'ui-error'
  | 'card-flip'
  | 'card-swipe'
  | 'card-shuffle'
  | 'coin-clink'

const SFX_NAMES: SfxName[] = [
  'ui-tap',
  'ui-toggle',
  'modal-open',
  'notify-ping',
  'ui-error',
  'card-flip',
  'card-swipe',
  'card-shuffle',
  'coin-clink',
]

const DEFAULT_VOLUMES: Record<SfxName, number> = {
  'ui-tap': 0.45,
  'ui-toggle': 0.45,
  'modal-open': 0.35,
  'notify-ping': 0.5,
  'ui-error': 0.5,
  'card-flip': 0.55,
  'card-swipe': 0.55,
  'card-shuffle': 0.5,
  'coin-clink': 0.55,
}

let audioCtx: AudioContext | null = null
const bufferCache = new Map<SfxName, AudioBuffer>()
const loadingPromises = new Map<SfxName, Promise<AudioBuffer | null>>()
const htmlPool = new Map<SfxName, HTMLAudioElement[]>()
let listenersAttached = false
let preloaded = false

export function isSfxEnabled(): boolean {
  if (typeof window === 'undefined') return false
  try {
    return (
      window.localStorage.getItem('suhba_sfx') !== 'false' &&
      window.localStorage.getItem('suhba_sh_sfx') !== 'false'
    )
  } catch {
    return true
  }
}

export function setSfxEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem('suhba_sfx', String(enabled))
    window.localStorage.setItem('suhba_sh_sfx', String(enabled))
  } catch {
    // ignore storage errors
  }
}

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null
  if (audioCtx) return audioCtx
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext
  if (!Ctx) return null
  audioCtx = new Ctx()
  return audioCtx
}

async function loadBuffer(name: SfxName): Promise<AudioBuffer | null> {
  if (bufferCache.has(name)) return bufferCache.get(name) ?? null
  const existing = loadingPromises.get(name)
  if (existing) return existing

  const ctx = getAudioContext()
  if (!ctx) return null

  const promise = fetch(`/assets/sfx/${name}.mp3`)
    .then((res) => (res.ok ? res.arrayBuffer() : Promise.reject(new Error('HTTP'))))
    .then((arr) => ctx.decodeAudioData(arr))
    .then((decoded) => {
      bufferCache.set(name, decoded)
      return decoded
    })
    .catch(() => null)

  loadingPromises.set(name, promise)
  return promise
}

function playHtmlFallback(name: SfxName, volume: number): void {
  if (typeof window === 'undefined') return
  try {
    let pool = htmlPool.get(name)
    if (!pool) {
      pool = []
      htmlPool.set(name, pool)
    }
    let audio = pool.find((el) => el.paused || el.ended)
    if (!audio && pool.length < 4) {
      audio = new Audio(`/assets/sfx/${name}.mp3`)
      audio.preload = 'auto'
      pool.push(audio)
    }
    if (!audio) audio = pool[0]
    if (!audio) return
    audio.volume = volume
    audio.currentTime = 0
    void audio.play().catch(() => {
      // ignore autoplay blocks before user gesture
    })
  } catch {
    // ignore
  }
}

export function preloadAllSfx(): void {
  if (typeof window === 'undefined' || preloaded) return
  preloaded = true
  for (const name of SFX_NAMES) {
    void loadBuffer(name)
  }
}

export function attachSfxUnlock(): void {
  if (typeof window === 'undefined' || listenersAttached) return
  listenersAttached = true

  const unlock = () => {
    const ctx = getAudioContext()
    if (ctx && ctx.state === 'suspended') {
      void ctx.resume().catch(() => {})
    }
    preloadAllSfx()
  }

  window.addEventListener('pointerdown', unlock, { passive: true })
  window.addEventListener('keydown', unlock, { passive: true })
}

export function playSfx(name: SfxName, volumeOverride?: number): void {
  if (!isSfxEnabled()) return
  attachSfxUnlock()

  const volume = Math.min(
    1,
    Math.max(0, volumeOverride ?? DEFAULT_VOLUMES[name] ?? 0.5)
  )
  const ctx = getAudioContext()
  const buffered = bufferCache.get(name)

  if (ctx && buffered) {
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {})
    }
    try {
      const source = ctx.createBufferSource()
      source.buffer = buffered
      const gain = ctx.createGain()
      gain.gain.value = volume
      source.connect(gain)
      gain.connect(ctx.destination)
      source.start(0)
      return
    } catch {
      // fall back to HTMLAudioElement pool
    }
  }

  if (ctx && !buffered) {
    void loadBuffer(name)
  }
  playHtmlFallback(name, volume)
}

attachSfxUnlock()
