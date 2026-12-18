export type HitlerRole = 'liberal' | 'fascist' | 'fuhrer'
export type HitlerParty = 'liberal' | 'fascist'
export type PolicyType = 'liberal' | 'fascist'
export type VoteChoice = 'ja' | 'nein'

export type ExecutivePowerType =
  | 'investigate_loyalty'
  | 'special_election'
  | 'policy_peek'
  | 'execution'

export type HitlerPhase =
  | 'role_reveal'
  | 'nomination'
  | 'voting'
  | 'vote_results'
  | 'legislative_president'
  | 'legislative_chancellor'
  | 'policy_enacted'
  | 'chaos_enacted'
  | 'executive_power'
  | 'game_over'

export interface HitlerPublicPlayer {
  playerId: string
  nickname: string
  avatarId: string
  seatIndex: number
  alive: boolean
  roleConfirmed: boolean
  hasVoted: boolean
  lastVote?: VoteChoice
}

export interface HitlerLogEntry {
  id: string
  text: string
  createdAt: string
}

export interface HitlerPublicState {
  roomId: string
  phase: HitlerPhase
  round: number
  liberalPolicies: number // 0..5
  fascistPolicies: number // 0..6
  electionTracker: number // 0..3
  drawPileCount: number
  discardPileCount: number
  presidentIndex: number
  chancellorCandidateId: string | null
  chancellorId: string | null
  lastPresidentId: string | null
  lastChancellorId: string | null
  specialElectionReturnIndex: number | null
  vetoRequested: boolean
  vetoUnlocked: boolean
  players: HitlerPublicPlayer[]
  lastEnactedPolicy: PolicyType | null
  lastEnactedWasChaos: boolean
  activePower: ExecutivePowerType | null
  investigatedPlayerIds: string[]
  executedPlayerId: string | null
  winner: HitlerParty | null
  winReason: string | null
  logs: HitlerLogEntry[]
}

export interface HitlerSecretState {
  myRole: HitlerRole
  myParty: HitlerParty
  knownFascists: Array<{ playerId: string; nickname: string; role: HitlerRole }>
  legislativeCards: PolicyType[]
  peekedPolicies: PolicyType[]
  investigatedTarget?: {
    playerId: string
    nickname: string
    party: HitlerParty
  }
}
