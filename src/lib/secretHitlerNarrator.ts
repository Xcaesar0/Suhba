import { isSoundEnabled } from './preferences';
import type { NarratorVoicePackId } from './rooms';
import type { ShPublicState } from './secretHitlerGame';

export const SH_NARRATOR_PACK_KEY = 'suhbav1_sh_narrator_pack';

export type ShNarratorClip =
  | 'sh-chaos'
  | 'sh-leg-chancellor'
  | 'sh-leg-president'
  | 'sh-nomination'
  | 'sh-policy-fascist'
  | 'sh-policy-liberal'
  | 'sh-power-execution'
  | 'sh-power-investigate'
  | 'sh-power-peek'
  | 'sh-power-special'
  | 'sh-reveal'
  | 'sh-veto-request'
  | 'sh-vote-passed'
  | 'sh-vote-rejected'
  | 'sh-voting'
  | 'sh-win-fascist'
  | 'sh-win-liberal';

const VALID_PACK_IDS = new Set<NarratorVoicePackId>([
  'default',
  'ibnalbald',
  'original',
]);

let activeAudio: HTMLAudioElement | null = null;

export function normalizeShNarratorPack(
  packId?: string | null,
): NarratorVoicePackId {
  if (packId && VALID_PACK_IDS.has(packId as NarratorVoicePackId)) {
    return packId as NarratorVoicePackId;
  }
  return 'default';
}

export function getSavedShNarratorPack(): NarratorVoicePackId {
  try {
    return normalizeShNarratorPack(localStorage.getItem(SH_NARRATOR_PACK_KEY));
  } catch {
    return 'default';
  }
}

export function setSavedShNarratorPack(packId?: string | null): NarratorVoicePackId {
  const normalized = normalizeShNarratorPack(packId);
  try {
    localStorage.setItem(SH_NARRATOR_PACK_KEY, normalized);
  } catch {
    // ignore storage errors
  }
  return normalized;
}

export function getShNarratorClipUrl(
  packId: string | null | undefined,
  clip: ShNarratorClip,
): string {
  const resolvedPack = normalizeShNarratorPack(packId);
  return `/audio/secret-hitler/${resolvedPack}/${clip}.mp3`;
}

export function stopShNarrator(): void {
  if (!activeAudio) return;
  try {
    activeAudio.pause();
    activeAudio.currentTime = 0;
  } catch {
    // ignore audio teardown errors
  }
  activeAudio = null;
}

export interface PlayShNarratorOptions {
  packId?: string | null;
  volume?: number;
  narratorEnabled?: boolean;
  /** Used for instant pack previews inside GameSettingsSheet. */
  ignoreNarratorToggle?: boolean;
}

export function playShNarratorClip(
  clip: ShNarratorClip,
  options: PlayShNarratorOptions = {},
): void {
  if (typeof window === 'undefined' || typeof Audio === 'undefined') return;
  // Strictly gate narrator playback on global sound preference (suhbav1_sound_enabled).
  if (!isSoundEnabled()) return;
  if (!options.ignoreNarratorToggle && options.narratorEnabled === false) return;

  stopShNarrator();

  const packId = options.packId ?? getSavedShNarratorPack();
  const url = getShNarratorClipUrl(packId, clip);

  try {
    const audio = new Audio(url);
    audio.volume = options.volume ?? 0.9;
    audio.preload = 'auto';
    audio.addEventListener(
      'ended',
      () => {
        if (activeAudio === audio) activeAudio = null;
      },
      { once: true },
    );
    activeAudio = audio;
    void audio.play().catch(() => {
      if (activeAudio === audio) activeAudio = null;
    });
  } catch {
    activeAudio = null;
  }
}

export function resolveShPhaseNarratorClip(
  state: Pick<
    ShPublicState,
    'phase' | 'last_votes' | 'last_policy' | 'winner'
  >,
): ShNarratorClip | null {
  switch (state.phase) {
    case 'reveal':
      return 'sh-reveal';
    case 'nomination':
      return 'sh-nomination';
    case 'voting':
      return 'sh-voting';
    case 'vote_result': {
      const votes = state.last_votes ?? [];
      if (votes.length === 0) return null;
      const yesCount = votes.filter((v) => v.approve).length;
      const noCount = votes.length - yesCount;
      return yesCount > noCount ? 'sh-vote-passed' : 'sh-vote-rejected';
    }
    case 'legislative_president':
      return 'sh-leg-president';
    case 'legislative_chancellor':
      return 'sh-leg-chancellor';
    case 'veto_pending':
      return 'sh-veto-request';
    case 'policy_enacted':
      if (state.last_policy === 'fascist') return 'sh-policy-fascist';
      if (state.last_policy === 'liberal') return 'sh-policy-liberal';
      return null;
    case 'chaos':
      return 'sh-chaos';
    case 'power_investigate':
      return 'sh-power-investigate';
    case 'power_peek':
      return 'sh-power-peek';
    case 'power_special_election':
      return 'sh-power-special';
    case 'power_execution':
      return 'sh-power-execution';
    case 'results':
      if (state.winner === 'fascist') return 'sh-win-fascist';
      if (state.winner === 'liberal') return 'sh-win-liberal';
      return null;
    default:
      return null;
  }
}
