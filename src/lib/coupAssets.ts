import backCardImg from '../assets/images/coup-back.webp';
import dukeCardImg from '../assets/images/coup-duke.webp';
import assassinCardImg from '../assets/images/coup-assassin.webp';
import captainCardImg from '../assets/images/coup-captain.webp';
import ambassadorCardImg from '../assets/images/coup-ambassador.webp';
import contessaCardImg from '../assets/images/coup-contessa.webp';
import deckStackImg from '../assets/images/coup-deck-stack.webp';
import heroBannerImg from '../assets/images/coup-hero.webp';
import coinIconSvg from '../assets/icons/coup-coin.svg';

export type CoupRole = 'duke' | 'assassin' | 'captain' | 'ambassador' | 'contessa';
export type CoupCardFace = CoupRole | 'back';
export type CoupResponseTimeoutSec = null | 15 | 20 | 30;

export const COUP_ROLE_LABELS: Record<CoupRole, string> = {
  duke: 'الدوق',
  assassin: 'القاتل',
  captain: 'كابتن',
  ambassador: 'السفير',
  contessa: 'الكونتيسة',
};

export const COUP_CARD_IMAGES: Record<CoupCardFace, string> = {
  back: backCardImg,
  duke: dukeCardImg,
  assassin: assassinCardImg,
  captain: captainCardImg,
  ambassador: ambassadorCardImg,
  contessa: contessaCardImg,
};

export const COUP_DECK_STACK_IMAGE = deckStackImg;
export const COUP_HERO_IMAGE = heroBannerImg;
export const COUP_COIN_ICON = coinIconSvg;

export function getCoupDeckSize(playerCount: number): number {
  const safe = Math.max(2, playerCount);
  if (safe <= 6) return 15;
  if (safe <= 8) return 20;
  return 25;
}

export function formatCoupTimeoutLabel(timeoutSec: CoupResponseTimeoutSec | undefined): string {
  if (timeoutSec === 15 || timeoutSec === 20 || timeoutSec === 30) {
    return `${timeoutSec} ثانية`;
  }
  return 'بدون مؤقت';
}

/**
 * Exact Figma 142:8 (Coup / Card) framing offsets so each 1664×2496 PNG
 * fills the 2:3 card container cleanly without excess outer padding.
 */
export const COUP_CARD_CROP: Record<
  CoupCardFace,
  { width: string; height: string; left: string; top: string }
> = {
  back: { width: '142.17%', height: '133.1%', left: '-21.09%', top: '-16.55%' },
  duke: { width: '132.16%', height: '129.43%', left: '-16.08%', top: '-14.71%' },
  assassin: { width: '124.54%', height: '124.61%', left: '-12.27%', top: '-12.31%' },
  captain: { width: '124.75%', height: '119.97%', left: '-12.29%', top: '-9.93%' },
  ambassador: { width: '124.54%', height: '129.78%', left: '-12.27%', top: '-14.89%' },
  contessa: { width: '123.46%', height: '119.28%', left: '-11.24%', top: '-9.75%' },
};

export const COUP_DECK_STACK_CROP = {
  width: '132.76%',
  height: '138.74%',
  left: '-16.38%',
  top: '-19.82%',
};

export interface CoupCheatSheetRole {
  role: CoupRole;
  name: string;
  dotColor: string;
  action: string;
  block: string;
  actionMuted?: boolean;
  blockMuted?: boolean;
}

export const COUP_CHEAT_SHEET_ROLES: CoupCheatSheetRole[] = [
  {
    role: 'duke',
    name: 'الدوق',
    dotColor: '#A855F7',
    action: '+3 عملات',
    block: 'يصد المساعدة',
  },
  {
    role: 'assassin',
    name: 'القاتل',
    dotColor: '#F87171',
    action: '-3 لاغتيال',
    block: '—',
    blockMuted: true,
  },
  {
    role: 'captain',
    name: 'كابتن',
    dotColor: '#60A5FA',
    action: 'سرقة +2',
    block: 'يصد السرقة',
  },
  {
    role: 'ambassador',
    name: 'السفير',
    dotColor: '#34D399',
    action: 'تبادل ورقتين',
    block: 'يصد السرقة',
  },
  {
    role: 'contessa',
    name: 'الكونتيسة',
    dotColor: '#F59E8B',
    action: '—',
    block: 'تصد الاغتيال',
    actionMuted: true,
  },
];

export const COUP_BASIC_ACTIONS_NOTE =
  'دخل: +1  •  مساعدة: +2  •  انقلاب: -7 (إجباري عند 10+)';
