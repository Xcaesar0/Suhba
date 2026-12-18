export type CoupRole =
  | 'duke'
  | 'assassin'
  | 'captain'
  | 'ambassador'
  | 'contessa'

export type CoupActionType =
  | 'income'
  | 'foreign_aid'
  | 'coup'
  | 'tax'
  | 'assassinate'
  | 'steal'
  | 'exchange'

export type CoupPhase =
  | 'deal'
  | 'turn_action'
  | 'challenge_window'
  | 'block_window'
  | 'block_challenge_window'
  | 'lose_influence'
  | 'exchange_select'
  | 'finished'

export interface CoupPublicPlayer {
  playerId: string
  nickname: string
  avatarId: string
  seatIndex: number
  coins: number
  alive: boolean
  hiddenCount: number
  revealedCards: CoupRole[]
  dealConfirmed: boolean
}

export interface CoupPendingAction {
  type: CoupActionType
  actorId: string
  targetId?: string
  claimedRole?: CoupRole
  passedPlayerIds: string[]
  blockerId?: string
  blockerRole?: CoupRole
  loserId?: string
  loseReason?: 'coup' | 'assassinate' | 'challenge_lost'
  afterLose?: 'resolve_action' | 'advance_turn'
}

export interface CoupLogEntry {
  id: string
  text: string
  createdAt: string
}

export interface CoupChallengeResult {
  id: string
  verdict: 'bluff' | 'truth'
  claimedRole: CoupRole
  claimantId: string
  challengerId: string
  loserId: string
  actionType: CoupActionType
  refundedCoins?: number
  needsReplacement: boolean
}

export interface CoupPublicState {
  roomId: string
  phase: CoupPhase
  round: number
  turnPlayerId: string
  treasury: number
  deckCount: number
  players: CoupPublicPlayer[]
  pendingAction: CoupPendingAction | null
  lastChallengeResult?: CoupChallengeResult | null
  winnerId: string | null
  logs: CoupLogEntry[]
}

export interface CoupSecretState {
  hand: CoupRole[]
  exchangeOptions?: CoupRole[]
}

export interface CoupRoleMeta {
  id: CoupRole
  nameAr: string
  abilityAr: string
  pillBg: string
  pillBorder: string
  pillText: string
  cardBorder: string
  cardGlow: string
}

export const COUP_ROLES: Record<CoupRole, CoupRoleMeta> = {
  duke: {
    id: 'duke',
    nameAr: 'الدوق',
    abilityAr: 'يأخذ 3 عملات • يمنع المساعدة',
    pillBg: 'rgba(30, 18, 46, 0.88)',
    pillBorder: 'rgba(192, 132, 252, 0.55)',
    pillText: '#e9d5ff',
    cardBorder: 'rgba(253, 230, 138, 0.95)',
    cardGlow: '0px 14px 24px 0px rgba(0,0,0,0.85), 0px 0px 24px 1px rgba(168,85,247,0.38)',
  },
  assassin: {
    id: 'assassin',
    nameAr: 'القاتل',
    abilityAr: 'اغتيال مقابل 3 عملات',
    pillBg: 'rgba(36, 12, 16, 0.88)',
    pillBorder: 'rgba(248, 113, 113, 0.55)',
    pillText: '#fecaca',
    cardBorder: 'rgba(254, 202, 202, 0.9)',
    cardGlow: '0px 14px 24px 0px rgba(0,0,0,0.85), 0px 0px 24px 1px rgba(220,38,38,0.35)',
  },
  captain: {
    id: 'captain',
    nameAr: 'القبطان',
    abilityAr: 'يسرق عملتين • يمنع السرقة',
    pillBg: 'rgba(12, 24, 36, 0.88)',
    pillBorder: 'rgba(56, 189, 248, 0.55)',
    pillText: '#bae6fd',
    cardBorder: 'rgba(186, 230, 253, 0.9)',
    cardGlow: '0px 14px 24px 0px rgba(0,0,0,0.85), 0px 0px 24px 1px rgba(56,189,248,0.35)',
  },
  ambassador: {
    id: 'ambassador',
    nameAr: 'السفير',
    abilityAr: 'تبادل أوراق • يمنع السرقة',
    pillBg: 'rgba(12, 28, 24, 0.88)',
    pillBorder: 'rgba(52, 211, 153, 0.55)',
    pillText: '#a7f3d0',
    cardBorder: 'rgba(167, 243, 208, 0.9)',
    cardGlow: '0px 14px 24px 0px rgba(0,0,0,0.85), 0px 0px 24px 1px rgba(16,185,129,0.35)',
  },
  contessa: {
    id: 'contessa',
    nameAr: 'الكونتيسا',
    abilityAr: 'تصد محاولة الاغتيال',
    pillBg: 'rgba(42, 18, 28, 0.88)',
    pillBorder: 'rgba(251, 113, 133, 0.55)',
    pillText: '#fecdd3',
    cardBorder: 'rgba(253, 164, 175, 0.9)',
    cardGlow: '0px 14px 24px 0px rgba(0,0,0,0.85), 0px 0px 24px 1px rgba(244,63,94,0.3)',
  },
}

export const COUP_ACTIONS_REQUIRING_TARGET: CoupActionType[] = [
  'coup',
  'assassinate',
  'steal',
]

export function canAffordAction(coins: number, action: CoupActionType): boolean {
  if (coins >= 10) return action === 'coup'
  if (action === 'coup') return coins >= 7
  if (action === 'assassinate') return coins >= 3
  return true
}
