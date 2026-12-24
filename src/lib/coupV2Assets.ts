import type { CoupCardFace, CoupRole } from './coupAssets';

// 1. Role cards (2:3, transparent alpha preserved)
import cardBackImg from '../assets/coup-v2/cards/coup-v2-card-back.webp';
import cardDukeImg from '../assets/coup-v2/cards/coup-v2-card-duke.webp';
import cardAssassinImg from '../assets/coup-v2/cards/coup-v2-card-assassin.webp';
import cardCaptainImg from '../assets/coup-v2/cards/coup-v2-card-captain.webp';
import cardAmbassadorImg from '../assets/coup-v2/cards/coup-v2-card-ambassador.webp';
import cardContessaImg from '../assets/coup-v2/cards/coup-v2-card-contessa.webp';

// 2. Backgrounds & table ovals (4x full-bleed backgrounds, 2x transparent ovals)
import bgRoomImg from '../assets/coup-v2/bg/coup-v2-bg-room.webp';
import bgRosewoodIdleImg from '../assets/coup-v2/bg/coup-v2-bg-rosewood-idle.webp';
import bgRosewoodHoldingImg from '../assets/coup-v2/bg/coup-v2-bg-rosewood-holding.webp';
import tableOvalImg from '../assets/coup-v2/bg/coup-v2-table-oval.webp';
import tableOvalCompactImg from '../assets/coup-v2/bg/coup-v2-table-oval-compact.webp';

// 3. Deck stacks (transparent alpha preserved)
import deckStackImg from '../assets/coup-v2/coup-v2-deck-stack.webp';
import deckStackTiltedImg from '../assets/coup-v2/coup-v2-deck-stack-tilted.webp';

// 4. Seat pips & coin (SVG)
import pipHiddenSvg from '../assets/coup-v2/icons/coup-v2-pip-hidden.svg';
import pipLostSvg from '../assets/coup-v2/icons/coup-v2-pip-lost.svg';
import iconCoinSvg from '../assets/coup-v2/icons/coup-v2-icon-coin.svg';

// 5. Role artwork medallions (SVG)
import artDukeSvg from '../assets/coup-v2/icons/coup-v2-art-duke.svg';
import artAssassinSvg from '../assets/coup-v2/icons/coup-v2-art-assassin.svg';
import artCaptainSvg from '../assets/coup-v2/icons/coup-v2-art-captain.svg';
import artAmbassadorSvg from '../assets/coup-v2/icons/coup-v2-art-ambassador.svg';
import artContessaSvg from '../assets/coup-v2/icons/coup-v2-art-contessa.svg';

// 6. Button & utility icons (SVG)
import iconDukeSvg from '../assets/coup-v2/icons/coup-v2-icon-duke.svg';
import iconAssassinSvg from '../assets/coup-v2/icons/coup-v2-icon-assassin.svg';
import iconCaptainSvg from '../assets/coup-v2/icons/coup-v2-icon-captain.svg';
import iconAmbassadorSvg from '../assets/coup-v2/icons/coup-v2-icon-ambassador.svg';
import iconEyeSvg from '../assets/coup-v2/icons/coup-v2-icon-eye.svg';
import iconEyeOffSvg from '../assets/coup-v2/icons/coup-v2-icon-eye-off.svg';

export type CoupV2ActionRole = Exclude<CoupRole, 'contessa'>;

export const COUP_V2_CARD_IMAGES: Record<CoupCardFace, string> = {
  back: cardBackImg,
  duke: cardDukeImg,
  assassin: cardAssassinImg,
  captain: cardCaptainImg,
  ambassador: cardAmbassadorImg,
  contessa: cardContessaImg,
};

export const COUP_V2_BG_IMAGES = {
  room: bgRoomImg,
  rosewoodIdle: bgRosewoodIdleImg,
  rosewoodHolding: bgRosewoodHoldingImg,
  tableOval: tableOvalImg,
  tableOvalCompact: tableOvalCompactImg,
} as const;

export const COUP_V2_DECK_IMAGES = {
  stack: deckStackImg,
  stackTilted: deckStackTiltedImg,
} as const;

export const COUP_V2_ROLE_ART: Record<CoupRole, string> = {
  duke: artDukeSvg,
  assassin: artAssassinSvg,
  captain: artCaptainSvg,
  ambassador: artAmbassadorSvg,
  contessa: artContessaSvg,
};

export const COUP_V2_ACTION_ICONS: Record<CoupV2ActionRole, string> = {
  duke: iconDukeSvg,
  assassin: iconAssassinSvg,
  captain: iconCaptainSvg,
  ambassador: iconAmbassadorSvg,
};

export const COUP_V2_ICONS = {
  pipHidden: pipHiddenSvg,
  pipLost: pipLostSvg,
  coin: iconCoinSvg,
  eye: iconEyeSvg,
  eyeOff: iconEyeOffSvg,
  art: COUP_V2_ROLE_ART,
  action: COUP_V2_ACTION_ICONS,
} as const;

const ALL_COUP_V2_ASSET_URLS: readonly string[] = [
  ...Object.values(COUP_V2_CARD_IMAGES),
  ...Object.values(COUP_V2_BG_IMAGES),
  ...Object.values(COUP_V2_DECK_IMAGES),
  COUP_V2_ICONS.pipHidden,
  COUP_V2_ICONS.pipLost,
  COUP_V2_ICONS.coin,
  COUP_V2_ICONS.eye,
  COUP_V2_ICONS.eyeOff,
  ...Object.values(COUP_V2_ROLE_ART),
  ...Object.values(COUP_V2_ACTION_ICONS),
];

let preloadPromise: Promise<void> | null = null;

/**
 * Deduplicated client-side preloader for all 27 Coup V2 assets.
 * Safe to call repeatedly or in non-browser environments.
 */
export function preloadCoupV2Assets(): Promise<void> {
  if (typeof window === 'undefined' || typeof Image === 'undefined') {
    return Promise.resolve();
  }
  if (preloadPromise) {
    return preloadPromise;
  }

  preloadPromise = Promise.all(
    ALL_COUP_V2_ASSET_URLS.map(
      (src) =>
        new Promise<void>((resolve) => {
          const img = new Image();
          img.onload = () => resolve();
          img.onerror = () => resolve();
          img.src = src;
        }),
    ),
  ).then(() => undefined);

  return preloadPromise;
}
