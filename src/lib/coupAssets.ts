import heroBannerImg from '../assets/images/coup-hero-v2.webp';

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

export const COUP_HERO_IMAGE = heroBannerImg;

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
