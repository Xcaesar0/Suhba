// =============================================================================
// Secret Hitler (هتلر السري) — Typed Asset Registry & Seat Geometry Helpers
// All 40 game assets live under src/assets/secret-hitler/ (exported straight
// from Figma File Rgaq6M3saPuhIeXfzPtFg9, Page 220:2, Export Tray 275:887,
// plus split tablet assets 226:60 & 220:73 per 279:3705).
// Hub icon 319:8975 lives at src/assets/images/hub-secret-hitler-icon.webp
// (ready for Slice 2 without modifying Games.tsx in Slice 1).
// =============================================================================

// Approved cover artwork (3x composited WebP from Figma 319:9207 / 319:10035)
import shCoverImg from '../assets/images/secret-hitler-cover.webp';

// 1. Backgrounds & tablet split oval (3x full-bleed WebP, 3x alpha oval)
import bgCouncilTableImg from '../assets/secret-hitler/bg-council-table.webp';
import bgWoodDeskImg from '../assets/secret-hitler/bg-wood-desk.webp';
import bgChamberImg from '../assets/secret-hitler/bg-chamber.webp';
import tableOvalImg from '../assets/secret-hitler/table-oval.webp';

// 2. Role reveal envelope layers (2x transparent WebP)
import envelopeSealedImg from '../assets/secret-hitler/reveal/envelope-sealed.webp';
import envelopeBaseImg from '../assets/secret-hitler/reveal/envelope-base.webp';
import envelopeFlapImg from '../assets/secret-hitler/reveal/envelope-flap.webp';
import waxSealImg from '../assets/secret-hitler/reveal/wax-seal.webp';

// 3. Role cards (3x transparent WebP, core 280x420 inside 340x480 bleed)
import cardBackImg from '../assets/secret-hitler/cards/back.webp';
import cardLiberalImg from '../assets/secret-hitler/cards/liberal.webp';
import cardFascistImg from '../assets/secret-hitler/cards/fascist.webp';
import cardSecretLeaderImg from '../assets/secret-hitler/cards/secret-leader.webp';

// 4. Policy cards (4x liberal/fascist, 2x back, transparent WebP)
import policyLiberalImg from '../assets/secret-hitler/policies/liberal.webp';
import policyFascistImg from '../assets/secret-hitler/policies/fascist.webp';
import policyBackImg from '../assets/secret-hitler/policies/back.webp';

// 5. Policy board papers (2x aged paper & stains only; slots/counts live HTML)
import boardPaperLiberalImg from '../assets/secret-hitler/boards/paper-liberal.webp';
import boardPaperFascistImg from '../assets/secret-hitler/boards/paper-fascist.webp';

// 6. Rubber stamps (top-secret SVG; 9 lossless WebP)
import stampTopSecretSvg from '../assets/secret-hitler/stamps/top-secret.svg';
import stampSecretBallotImg from '../assets/secret-hitler/stamps/secret-ballot.webp';
import stampGovApprovedImg from '../assets/secret-hitler/stamps/gov-approved.webp';
import stampGovRejectedImg from '../assets/secret-hitler/stamps/gov-rejected.webp';
import stampDecreeLiberalImg from '../assets/secret-hitler/stamps/decree-liberal.webp';
import stampDecreeFascistImg from '../assets/secret-hitler/stamps/decree-fascist.webp';
import stampChaosImg from '../assets/secret-hitler/stamps/chaos.webp';
import stampSecretFileImg from '../assets/secret-hitler/stamps/secret-file.webp';
import stampWinLiberalImg from '../assets/secret-hitler/stamps/win-liberal.webp';
import stampWinFascistImg from '../assets/secret-hitler/stamps/win-fascist.webp';

// 7. Medallions, crests & seals (2x transparent WebP)
import medallionEagleImg from '../assets/secret-hitler/medallions/eagle.webp';
import medallionSkullImg from '../assets/secret-hitler/medallions/skull.webp';
import medallionLeaderImg from '../assets/secret-hitler/medallions/leader.webp';
import crestCouncilImg from '../assets/secret-hitler/medallions/crest-council.webp';
import sealCouncilImg from '../assets/secret-hitler/medallions/seal-council.webp';
import emblemRandomDrawImg from '../assets/secret-hitler/medallions/random-draw.webp';

// 8. Flat vector icons (SVG)
import iconEagleSvg from '../assets/secret-hitler/icons/eagle.svg';
import iconSkullSvg from '../assets/secret-hitler/icons/skull.svg';
import iconCrownSvg from '../assets/secret-hitler/icons/crown.svg';
import iconCrossSvg from '../assets/secret-hitler/icons/cross.svg';
import iconVoteSvg from '../assets/secret-hitler/icons/vote.svg';
import iconEyeSvg from '../assets/secret-hitler/icons/eye.svg';
import iconEyeOffSvg from '../assets/secret-hitler/icons/eye-off.svg';

export type SecretHitlerRole = 'liberal' | 'fascist' | 'leader';
export type SecretHitlerPolicy = 'liberal' | 'fascist';
export type SecretHitlerStampKey = keyof typeof SH_STAMPS;

export const SH_COVER_IMAGE = shCoverImg;

export const SH_BG_IMAGES = {
  councilTableMobile: bgCouncilTableImg,
  woodDesk: bgWoodDeskImg,
  chamber: bgChamberImg,
  tableOval: tableOvalImg,
} as const;

export const SH_REVEAL_IMAGES = {
  envelopeSealed: envelopeSealedImg,
  envelopeBase: envelopeBaseImg,
  envelopeFlap: envelopeFlapImg,
  waxSeal: waxSealImg,
} as const;

export const SH_ROLE_CARDS: Record<'back' | SecretHitlerRole, string> = {
  back: cardBackImg,
  liberal: cardLiberalImg,
  fascist: cardFascistImg,
  leader: cardSecretLeaderImg,
};

export const SH_POLICY_CARDS: Record<'back' | SecretHitlerPolicy, string> = {
  back: policyBackImg,
  liberal: policyLiberalImg,
  fascist: policyFascistImg,
};

export const SH_BOARD_PAPERS: Record<SecretHitlerPolicy, string> = {
  liberal: boardPaperLiberalImg,
  fascist: boardPaperFascistImg,
};

export const SH_STAMPS = {
  topSecret: stampTopSecretSvg,
  secretBallot: stampSecretBallotImg,
  govApproved: stampGovApprovedImg,
  govRejected: stampGovRejectedImg,
  decreeLiberal: stampDecreeLiberalImg,
  decreeFascist: stampDecreeFascistImg,
  chaos: stampChaosImg,
  secretFile: stampSecretFileImg,
  winLiberal: stampWinLiberalImg,
  winFascist: stampWinFascistImg,
} as const;

export const SH_MEDALLIONS = {
  eagle: medallionEagleImg,
  skull: medallionSkullImg,
  leader: medallionLeaderImg,
  crestCouncil: crestCouncilImg,
  sealCouncil: sealCouncilImg,
  randomDraw: emblemRandomDrawImg,
} as const;

export const SH_ICONS = {
  eagle: iconEagleSvg,
  skull: iconSkullSvg,
  crown: iconCrownSvg,
  cross: iconCrossSvg,
  vote: iconVoteSvg,
  eye: iconEyeSvg,
  eyeOff: iconEyeOffSvg,
} as const;

const ALL_SH_ASSET_URLS: readonly string[] = [
  ...Object.values(SH_BG_IMAGES),
  ...Object.values(SH_REVEAL_IMAGES),
  ...Object.values(SH_ROLE_CARDS),
  ...Object.values(SH_POLICY_CARDS),
  ...Object.values(SH_BOARD_PAPERS),
  ...Object.values(SH_STAMPS),
  ...Object.values(SH_MEDALLIONS),
  ...Object.values(SH_ICONS),
];

let preloadPromise: Promise<void> | null = null;

/**
 * Deduplicated client-side preloader for all 40 Secret Hitler assets.
 * Safe to invoke multiple times or in non-browser contexts.
 */
export function preloadSecretHitlerAssets(): Promise<void> {
  if (typeof window === 'undefined' || typeof Image === 'undefined') {
    return Promise.resolve();
  }
  if (preloadPromise) {
    return preloadPromise;
  }

  preloadPromise = Promise.all(
    ALL_SH_ASSET_URLS.map(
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

export interface SeatAnchor {
  left: number;
  top: number;
}

/** Drawn Figma anchors for 8 players (7 opponents clockwise from top + You at bottom). */
export const DRAWN_8_PLAYER_OPPONENT_ANCHORS: readonly SeatAnchor[] = [
  { left: 50, top: 0 },
  { left: 88.1, top: 11.2 },
  { left: 100, top: 38.4 },
  { left: 100, top: 65.2 },
  { left: 0, top: 65.2 },
  { left: 0, top: 38.4 },
  { left: 11.9, top: 11.2 },
] as const;

export const SELF_SEAT_ANCHOR: SeatAnchor = { left: 50, top: 100 };

/**
 * Returns percentage seat anchors along the oval rail (center of each avatar).
 * Uses the exact drawn anchors from Figma 279:3705 for 8 players; calculates
 * evenly distributed perimeter anchors for every other player count (5–10).
 * Opponents are ordered clockwise starting from top-left around the top arc
 * to match seat ordering cleanly (indices 0..n-2); caller places `You` at SELF_SEAT_ANCHOR.
 */
export function seatAnchors(
  totalPlayers: number,
  ratio = 310 / 500,
  maxStep = 0.204,
): SeatAnchor[] {
  if (totalPlayers === 8) {
    return DRAWN_8_PLAYER_OPPONENT_ANCHORS.map((a) => ({ ...a }));
  }

  const w = 1;
  const h = 1 / ratio;
  const r = w / 2;
  const arc = (Math.PI * r) / 2;
  const side = h - w;
  const half = 2 * arc + side; // top to bottom along one side
  const n = Math.max(1, totalPlayers - 1);
  const mid = (n - 1) / 2;
  const step = mid ? Math.min(maxStep * half, (0.8 * half) / mid) : 0;

  return Array.from({ length: n }, (_, i) => {
    const d = (i - mid) * step;
    const a = Math.abs(d);
    const s = Math.sign(d);
    let x: number;
    let y: number;
    if (a <= arc) {
      x = r * Math.sin(a / r);
      y = r - r * Math.cos(a / r);
    } else if (a <= arc + side) {
      x = r;
      y = r + a - arc;
    } else {
      const b = (a - arc - side) / r;
      x = r * Math.cos(b);
      y = h - r + r * Math.sin(b);
    }
    return {
      left: (r + s * x) * 100,
      top: (y / h) * 100,
    };
  });
}
