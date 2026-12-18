import { agreeVerb } from '../arabicGrammar'
import type {
  ExecutivePowerType,
  HitlerLogEntry,
  HitlerParty,
  HitlerPublicPlayer,
  HitlerPublicState,
  HitlerRole,
  HitlerSecretState,
  PolicyType,
  VoteChoice,
} from './types'

export interface HitlerServerState {
  roles: Record<string, HitlerRole>
  drawPile: PolicyType[]
  discardPile: PolicyType[]
  votes: Record<string, VoteChoice>
  legislativeCards: PolicyType[]
  peekedPolicies: PolicyType[]
  investigatedResults: Record<string, { playerId: string; nickname: string; party: HitlerParty }>
}

export interface HitlerFullState {
  publicState: HitlerPublicState
  server: HitlerServerState
}

export function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr]
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

export function getRoleDistribution(count: number): {
  liberals: number
  fascists: number
  fuhrer: number
} {
  const clamped = Math.max(5, Math.min(10, count))
  switch (clamped) {
    case 5:
      return { liberals: 3, fascists: 1, fuhrer: 1 }
    case 6:
      return { liberals: 4, fascists: 1, fuhrer: 1 }
    case 7:
      return { liberals: 4, fascists: 2, fuhrer: 1 }
    case 8:
      return { liberals: 5, fascists: 2, fuhrer: 1 }
    case 9:
      return { liberals: 5, fascists: 3, fuhrer: 1 }
    default:
      return { liberals: 6, fascists: 3, fuhrer: 1 }
  }
}

export function getExecutivePowerForSlot(
  playerCount: number,
  fascistCount: number
): ExecutivePowerType | null {
  if (fascistCount < 1 || fascistCount > 5) return null
  if (playerCount <= 6) {
    const slots: Array<ExecutivePowerType | null> = [
      null,
      null,
      'policy_peek',
      'execution',
      'execution',
    ]
    return slots[fascistCount - 1]
  }
  if (playerCount <= 8) {
    const slots: Array<ExecutivePowerType | null> = [
      null,
      'investigate_loyalty',
      'special_election',
      'execution',
      'execution',
    ]
    return slots[fascistCount - 1]
  }
  const slots: Array<ExecutivePowerType | null> = [
    'investigate_loyalty',
    'investigate_loyalty',
    'special_election',
    'execution',
    'execution',
  ]
  return slots[fascistCount - 1]
}

export function createPolicyDeck(): PolicyType[] {
  const cards: PolicyType[] = [
    ...Array.from({ length: 6 }, () => 'liberal' as const),
    ...Array.from({ length: 11 }, () => 'fascist' as const),
  ]
  return shuffle(cards)
}

export function ensureDrawPile(server: HitlerServerState, minCards = 3): void {
  if (server.drawPile.length < minCards && server.discardPile.length > 0) {
    server.drawPile = shuffle([...server.drawPile, ...server.discardPile])
    server.discardPile = []
  }
}

function addLog(state: HitlerPublicState, text: string): void {
  const entry: HitlerLogEntry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    text,
    createdAt: new Date().toISOString(),
  }
  state.logs = [entry, ...state.logs].slice(0, 40)
}

export function getNextLivingIndex(
  players: HitlerPublicPlayer[],
  fromIndex: number
): number {
  const len = players.length
  for (let offset = 1; offset <= len; offset += 1) {
    const idx = (fromIndex + offset) % len
    if (players[idx]?.alive) return idx
  }
  return fromIndex
}

export function getEligibleChancellors(state: HitlerPublicState): HitlerPublicPlayer[] {
  const president = state.players[state.presidentIndex]
  const aliveCount = state.players.filter((p) => p.alive).length
  return state.players.filter((p) => {
    if (!p.alive) return false
    if (president && p.playerId === president.playerId) return false
    if (state.lastChancellorId && p.playerId === state.lastChancellorId) return false
    if (aliveCount > 5 && state.lastPresidentId && p.playerId === state.lastPresidentId) {
      return false
    }
    return true
  })
}

export function createInitialHitlerMatch(
  roomId: string,
  participants: Array<{ playerId: string; nickname: string; avatarId: string }>
): HitlerFullState {
  const dist = getRoleDistribution(participants.length)
  const rolePool = shuffle<HitlerRole>([
    ...Array.from({ length: dist.liberals }, () => 'liberal' as const),
    ...Array.from({ length: dist.fascists }, () => 'fascist' as const),
    'fuhrer',
  ])

  const roles: Record<string, HitlerRole> = {}
  const players: HitlerPublicPlayer[] = participants.map((p, idx) => {
    roles[p.playerId] = rolePool[idx]
    return {
      playerId: p.playerId,
      nickname: p.nickname,
      avatarId: p.avatarId,
      seatIndex: idx,
      alive: true,
      roleConfirmed: false,
      hasVoted: false,
    }
  })

  const drawPile = createPolicyDeck()

  const publicState: HitlerPublicState = {
    roomId,
    phase: 'role_reveal',
    round: 1,
    liberalPolicies: 0,
    fascistPolicies: 0,
    electionTracker: 0,
    drawPileCount: drawPile.length,
    discardPileCount: 0,
    presidentIndex: 0,
    chancellorCandidateId: null,
    chancellorId: null,
    lastPresidentId: null,
    lastChancellorId: null,
    specialElectionReturnIndex: null,
    vetoRequested: false,
    vetoUnlocked: false,
    players,
    lastEnactedPolicy: null,
    lastEnactedWasChaos: false,
    activePower: null,
    investigatedPlayerIds: [],
    executedPlayerId: null,
    winner: null,
    winReason: null,
    logs: [],
  }

  addLog(publicState, 'بدأت جلسة هتلر السري وتم توزيع الهويات السرية.')

  return {
    publicState,
    server: {
      roles,
      drawPile,
      discardPile: [],
      votes: {},
      legislativeCards: [],
      peekedPolicies: [],
      investigatedResults: {},
    },
  }
}

export function getSecretStateForPlayer(
  full: HitlerFullState,
  playerId: string
): HitlerSecretState {
  const { publicState, server } = full
  const myRole = server.roles[playerId] ?? 'liberal'
  const myParty: HitlerParty = myRole === 'liberal' ? 'liberal' : 'fascist'

  const knownFascists: HitlerSecretState['knownFascists'] = []
  if (myRole === 'fascist') {
    for (const p of publicState.players) {
      if (p.playerId === playerId) continue
      const r = server.roles[p.playerId]
      if (r === 'fascist' || r === 'fuhrer') {
        knownFascists.push({ playerId: p.playerId, nickname: p.nickname, role: r })
      }
    }
  } else if (myRole === 'fuhrer' && publicState.players.length <= 6) {
    for (const p of publicState.players) {
      if (p.playerId === playerId) continue
      const r = server.roles[p.playerId]
      if (r === 'fascist') {
        knownFascists.push({ playerId: p.playerId, nickname: p.nickname, role: r })
      }
    }
  }

  const president = publicState.players[publicState.presidentIndex]
  const isLegislativeOwner =
    (publicState.phase === 'legislative_president' &&
      president?.playerId === playerId) ||
    (publicState.phase === 'legislative_chancellor' &&
      publicState.chancellorId === playerId)

  const isPeekOwner =
    publicState.phase === 'executive_power' &&
    publicState.activePower === 'policy_peek' &&
    president?.playerId === playerId

  const investigatedTarget =
    publicState.phase === 'executive_power' &&
    publicState.activePower === 'investigate_loyalty' &&
    president?.playerId === playerId
      ? server.investigatedResults[playerId]
      : undefined

  return {
    myRole,
    myParty,
    knownFascists,
    legislativeCards: isLegislativeOwner ? [...server.legislativeCards] : [],
    peekedPolicies: isPeekOwner ? [...server.peekedPolicies] : [],
    investigatedTarget,
  }
}

function advancePresidentTurn(publicState: HitlerPublicState): void {
  if (publicState.specialElectionReturnIndex !== null) {
    publicState.presidentIndex = getNextLivingIndex(
      publicState.players,
      publicState.specialElectionReturnIndex
    )
    publicState.specialElectionReturnIndex = null
  } else {
    publicState.presidentIndex = getNextLivingIndex(
      publicState.players,
      publicState.presidentIndex
    )
  }
  publicState.round += 1
  publicState.chancellorCandidateId = null
  publicState.chancellorId = null
  publicState.vetoRequested = false
  publicState.phase = 'nomination'
}

export function applyConfirmRole(
  full: HitlerFullState,
  playerId: string
): void {
  const { publicState } = full
  if (publicState.phase !== 'role_reveal') return
  const p = publicState.players.find((x) => x.playerId === playerId)
  if (!p || p.roleConfirmed) return
  p.roleConfirmed = true

  if (publicState.players.every((x) => x.roleConfirmed)) {
    publicState.phase = 'nomination'
    const pres = publicState.players[publicState.presidentIndex]
    addLog(publicState, `تولّى ${pres?.nickname ?? 'الرئيس'} الرئاسة. بانتظار ترشيح المستشار.`)
  }
}

export function applyNominateChancellor(
  full: HitlerFullState,
  presidentPlayerId: string,
  candidateId: string
): { ok: boolean; error?: string } {
  const { publicState } = full
  if (publicState.phase !== 'nomination') {
    return { ok: false, error: 'ليس وقت ترشيح المستشار.' }
  }
  const pres = publicState.players[publicState.presidentIndex]
  if (!pres || pres.playerId !== presidentPlayerId) {
    return { ok: false, error: 'الرئيس فقط يرشح المستشار.' }
  }
  const eligible = getEligibleChancellors(publicState)
  const target = eligible.find((p) => p.playerId === candidateId)
  if (!target) {
    return { ok: false, error: 'هذا اللاعب غير مؤهل للترشيح في هذه الجولة.' }
  }

  publicState.chancellorCandidateId = candidateId
  publicState.phase = 'voting'
  for (const p of publicState.players) {
    p.hasVoted = false
    p.lastVote = undefined
  }
  full.server.votes = {}
  addLog(publicState, `${agreeVerb(pres.nickname, 'رشّح', 'رشّحت')} ${pres.nickname} ${target.nickname} لمنصب المستشار.`)
  return { ok: true }
}

export function applyCastVote(
  full: HitlerFullState,
  playerId: string,
  vote: VoteChoice
): { ok: boolean; error?: string } {
  const { publicState, server } = full
  if (publicState.phase !== 'voting') {
    return { ok: false, error: 'التصويت غير مفتوح حالياً.' }
  }
  const player = publicState.players.find((p) => p.playerId === playerId && p.alive)
  if (!player) {
    return { ok: false, error: 'لا يمكنك التصويت.' }
  }
  if (player.hasVoted) {
    return { ok: false, error: 'تم تسجيل صوتك بالفعل.' }
  }

  player.hasVoted = true
  server.votes[playerId] = vote

  const living = publicState.players.filter((p) => p.alive)
  if (living.every((p) => p.hasVoted)) {
    for (const p of living) {
      p.lastVote = server.votes[p.playerId]
    }
    publicState.phase = 'vote_results'
    const jaCount = living.filter((p) => p.lastVote === 'ja').length
    const neinCount = living.length - jaCount
    addLog(publicState, `نتيجة التصويت: ${jaCount} نعم مقابل ${neinCount} لا.`)
  }
  return { ok: true }
}

export function applyProceedFromVoteResults(full: HitlerFullState): void {
  const { publicState, server } = full
  if (publicState.phase !== 'vote_results') return

  const living = publicState.players.filter((p) => p.alive)
  const jaCount = living.filter((p) => p.lastVote === 'ja').length
  const passed = jaCount > living.length / 2

  if (passed && publicState.chancellorCandidateId) {
    const candidateId = publicState.chancellorCandidateId
    const candidate = publicState.players.find((p) => p.playerId === candidateId)
    const president = publicState.players[publicState.presidentIndex]

    // Check Fascist win by electing Fuhrer as Chancellor when >= 3 Fascist policies enacted
    if (publicState.fascistPolicies >= 3 && server.roles[candidateId] === 'fuhrer') {
      publicState.chancellorId = candidateId
      publicState.phase = 'game_over'
      publicState.winner = 'fascist'
      publicState.winReason = `تم انتخاب الفوهرر (${candidate?.nickname ?? ''}) مستشاراً بعد 3 سياسات فاشية!`
      addLog(publicState, publicState.winReason)
      return
    }

    publicState.chancellorId = candidateId
    publicState.lastPresidentId = president?.playerId ?? null
    publicState.lastChancellorId = candidateId
    publicState.electionTracker = 0
    publicState.vetoRequested = false

    ensureDrawPile(server, 3)
    server.legislativeCards = [
      server.drawPile.pop()!,
      server.drawPile.pop()!,
      server.drawPile.pop()!,
    ]
    publicState.drawPileCount = server.drawPile.length
    publicState.discardPileCount = server.discardPile.length
    publicState.phase = 'legislative_president'
    addLog(publicState, `تم اعتماد الحكومة! ${agreeVerb(president?.nickname, 'سحب', 'سحبت')} ${president?.nickname ?? 'الرئيس'} 3 سياسات.`)
    return
  }

  // Election failed -> advance Election Tracker
  publicState.electionTracker += 1
  addLog(publicState, `فشل التصويت (${publicState.electionTracker} / 3).`)

  if (publicState.electionTracker >= 3) {
    ensureDrawPile(server, 1)
    const topPolicy = server.drawPile.pop()!
    publicState.drawPileCount = server.drawPile.length
    publicState.electionTracker = 0
    publicState.lastPresidentId = null
    publicState.lastChancellorId = null
    publicState.lastEnactedPolicy = topPolicy
    publicState.lastEnactedWasChaos = true

    if (topPolicy === 'liberal') {
      publicState.liberalPolicies += 1
    } else {
      publicState.fascistPolicies += 1
    }
    if (publicState.fascistPolicies >= 5) {
      publicState.vetoUnlocked = true
    }

    addLog(
      publicState,
      `فوضى في المجلس (3/3)! تم إقرار سياسة ${topPolicy === 'liberal' ? 'ليبرالية' : 'فاشية'} عشوائياً.`
    )

    if (publicState.liberalPolicies >= 5) {
      publicState.phase = 'game_over'
      publicState.winner = 'liberal'
      publicState.winReason = 'أقرّ الليبراليون 5 سياسات ليبرالية!'
      return
    }
    if (publicState.fascistPolicies >= 6) {
      publicState.phase = 'game_over'
      publicState.winner = 'fascist'
      publicState.winReason = 'أقرّ الفاشيون 6 سياسات فاشية!'
      return
    }

    publicState.phase = 'chaos_enacted'
    return
  }

  advancePresidentTurn(publicState)
}

export function applyPresidentDiscard(
  full: HitlerFullState,
  presidentPlayerId: string,
  discardIndex: number
): { ok: boolean; error?: string } {
  const { publicState, server } = full
  if (publicState.phase !== 'legislative_president') {
    return { ok: false, error: 'ليس دور الرئيس في التشريع.' }
  }
  const pres = publicState.players[publicState.presidentIndex]
  if (!pres || pres.playerId !== presidentPlayerId) {
    return { ok: false, error: 'الرئيس فقط يستبعد سياسة.' }
  }
  if (discardIndex < 0 || discardIndex >= server.legislativeCards.length) {
    return { ok: false, error: 'بطاقة غير صالحة.' }
  }

  const [discarded] = server.legislativeCards.splice(discardIndex, 1)
  server.discardPile.push(discarded)
  publicState.discardPileCount = server.discardPile.length
  publicState.phase = 'legislative_chancellor'
  addLog(publicState, `${agreeVerb(pres.nickname, 'سلّم', 'سلّمت')} ${pres.nickname} سياستين إلى المستشار.`)
  return { ok: true }
}

export function applyChancellorEnact(
  full: HitlerFullState,
  chancellorPlayerId: string,
  enactIndex: number
): { ok: boolean; error?: string } {
  const { publicState, server } = full
  if (publicState.phase !== 'legislative_chancellor') {
    return { ok: false, error: 'ليس دور المستشار في التشريع.' }
  }
  if (publicState.chancellorId !== chancellorPlayerId) {
    return { ok: false, error: 'المستشار فقط يقرّ السياسة.' }
  }
  if (enactIndex < 0 || enactIndex >= server.legislativeCards.length) {
    return { ok: false, error: 'بطاقة غير صالحة.' }
  }

  const [enacted] = server.legislativeCards.splice(enactIndex, 1)
  server.discardPile.push(...server.legislativeCards)
  server.legislativeCards = []
  publicState.discardPileCount = server.discardPile.length

  if (enacted === 'liberal') {
    publicState.liberalPolicies += 1
  } else {
    publicState.fascistPolicies += 1
  }
  if (publicState.fascistPolicies >= 5) {
    publicState.vetoUnlocked = true
  }

  publicState.lastEnactedPolicy = enacted
  publicState.lastEnactedWasChaos = false
  publicState.activePower =
    enacted === 'fascist'
      ? getExecutivePowerForSlot(
          publicState.players.length,
          publicState.fascistPolicies
        )
      : null

  addLog(
    publicState,
    `تم إقرار سياسة ${enacted === 'liberal' ? 'ليبرالية' : 'فاشية'}.`
  )

  if (publicState.liberalPolicies >= 5) {
    publicState.phase = 'game_over'
    publicState.winner = 'liberal'
    publicState.winReason = 'أقرّ الليبراليون 5 سياسات ليبرالية!'
    return { ok: true }
  }
  if (publicState.fascistPolicies >= 6) {
    publicState.phase = 'game_over'
    publicState.winner = 'fascist'
    publicState.winReason = 'أقرّ الفاشيون 6 سياسات فاشية!'
    return { ok: true }
  }

  publicState.phase = 'policy_enacted'
  return { ok: true }
}

export function applyRequestVeto(
  full: HitlerFullState,
  chancellorPlayerId: string
): { ok: boolean; error?: string } {
  const { publicState } = full
  if (
    publicState.phase !== 'legislative_chancellor' ||
    !publicState.vetoUnlocked ||
    publicState.chancellorId !== chancellorPlayerId
  ) {
    return { ok: false, error: 'حق النقض غير متاح.' }
  }
  publicState.vetoRequested = true
  addLog(publicState, 'طلب المستشار استخدام حق النقض (الفيتو).')
  return { ok: true }
}

export function applyRespondVeto(
  full: HitlerFullState,
  presidentPlayerId: string,
  accept: boolean
): { ok: boolean; error?: string } {
  const { publicState, server } = full
  const pres = publicState.players[publicState.presidentIndex]
  if (
    publicState.phase !== 'legislative_chancellor' ||
    !publicState.vetoRequested ||
    pres?.playerId !== presidentPlayerId
  ) {
    return { ok: false, error: 'لا يوجد طلب نقض قائم.' }
  }

  if (!accept) {
    publicState.vetoRequested = false
    addLog(publicState, 'رفض الرئيس طلب النقض — يجب على المستشار إقرار سياسة.')
    return { ok: true }
  }

  server.discardPile.push(...server.legislativeCards)
  server.legislativeCards = []
  publicState.discardPileCount = server.discardPile.length
  publicState.vetoRequested = false
  publicState.electionTracker += 1
  addLog(publicState, `وافق الرئيس على النقض! ارتفع مؤشر الفوضى (${publicState.electionTracker} / 3).`)

  if (publicState.electionTracker >= 3) {
    ensureDrawPile(server, 1)
    const topPolicy = server.drawPile.pop()!
    publicState.drawPileCount = server.drawPile.length
    publicState.electionTracker = 0
    publicState.lastPresidentId = null
    publicState.lastChancellorId = null
    publicState.lastEnactedPolicy = topPolicy
    publicState.lastEnactedWasChaos = true
    if (topPolicy === 'liberal') publicState.liberalPolicies += 1
    else publicState.fascistPolicies += 1
    if (publicState.liberalPolicies >= 5) {
      publicState.phase = 'game_over'
      publicState.winner = 'liberal'
      publicState.winReason = 'أقرّ الليبراليون 5 سياسات ليبرالية!'
      return { ok: true }
    }
    if (publicState.fascistPolicies >= 6) {
      publicState.phase = 'game_over'
      publicState.winner = 'fascist'
      publicState.winReason = 'أقرّ الفاشيون 6 سياسات فاشية!'
      return { ok: true }
    }
    publicState.phase = 'chaos_enacted'
    return { ok: true }
  }

  advancePresidentTurn(publicState)
  return { ok: true }
}

export function applyContinueAfterEnacted(full: HitlerFullState): void {
  const { publicState, server } = full
  if (publicState.phase !== 'policy_enacted' && publicState.phase !== 'chaos_enacted') {
    return
  }

  if (publicState.phase === 'policy_enacted' && publicState.activePower) {
    if (publicState.activePower === 'policy_peek') {
      ensureDrawPile(server, 3)
      const len = server.drawPile.length
      server.peekedPolicies = server.drawPile.slice(Math.max(0, len - 3)).reverse()
      publicState.drawPileCount = len
    }
    publicState.phase = 'executive_power'
    return
  }

  advancePresidentTurn(publicState)
}

export function applyExecutivePower(
  full: HitlerFullState,
  presidentPlayerId: string,
  targetId?: string
): { ok: boolean; error?: string } {
  const { publicState, server } = full
  if (publicState.phase !== 'executive_power' || !publicState.activePower) {
    return { ok: false, error: 'لا توجد صلاحية رئاسية فعّالة.' }
  }
  const pres = publicState.players[publicState.presidentIndex]
  if (!pres || pres.playerId !== presidentPlayerId) {
    return { ok: false, error: 'الرئيس فقط ينفّذ الصلاحية.' }
  }

  const power = publicState.activePower

  if (power === 'policy_peek') {
    server.peekedPolicies = []
    publicState.activePower = null
    addLog(publicState, `اطّلع ${pres.nickname} على أعلى 3 سياسات في الرزمة.`)
    advancePresidentTurn(publicState)
    return { ok: true }
  }

  if (!targetId) {
    return { ok: false, error: 'اختر لاعباً مستهدفاً.' }
  }
  const target = publicState.players.find(
    (p) => p.playerId === targetId && p.alive && p.playerId !== presidentPlayerId
  )
  if (!target) {
    return { ok: false, error: 'اللاعب المستهدف غير صالح.' }
  }

  if (power === 'investigate_loyalty') {
    if (publicState.investigatedPlayerIds.includes(targetId)) {
      return { ok: false, error: 'تم التحقيق مع هذا اللاعب مسبقاً.' }
    }
    const party: HitlerParty =
      server.roles[targetId] === 'liberal' ? 'liberal' : 'fascist'
    publicState.investigatedPlayerIds.push(targetId)
    server.investigatedResults[presidentPlayerId] = {
      playerId: targetId,
      nickname: target.nickname,
      party,
    }
    addLog(publicState, `${agreeVerb(pres.nickname, 'حقّق', 'حقّقت')} ${pres.nickname} في ولاء ${target.nickname}.`)
    return { ok: true }
  }

  if (power === 'special_election') {
    publicState.specialElectionReturnIndex = publicState.presidentIndex
    publicState.presidentIndex = target.seatIndex
    publicState.activePower = null
    publicState.round += 1
    publicState.chancellorCandidateId = null
    publicState.chancellorId = null
    publicState.phase = 'nomination'
    addLog(publicState, `${agreeVerb(pres.nickname, 'عيّن', 'عيّنت')} ${pres.nickname} ${target.nickname} رئيساً في انتخابات استثنائية!`)
    return { ok: true }
  }

  if (power === 'execution') {
    target.alive = false
    publicState.executedPlayerId = targetId
    publicState.activePower = null
    addLog(publicState, `${agreeVerb(pres.nickname, 'نفّذ', 'نفّذت')} ${pres.nickname} حكم الإعدام بحق ${target.nickname}!`)

    if (server.roles[targetId] === 'fuhrer') {
      publicState.phase = 'game_over'
      publicState.winner = 'liberal'
      publicState.winReason = `تم إعدام الفوهرر (${target.nickname})! انتصار الليبراليين.`
      return { ok: true }
    }

    advancePresidentTurn(publicState)
    return { ok: true }
  }

  return { ok: false, error: 'صلاحية غير معروفة.' }
}

export function applyFinishInvestigate(
  full: HitlerFullState,
  presidentPlayerId: string
): void {
  const { publicState, server } = full
  if (
    publicState.phase !== 'executive_power' ||
    publicState.activePower !== 'investigate_loyalty'
  ) {
    return
  }
  delete server.investigatedResults[presidentPlayerId]
  publicState.activePower = null
  advancePresidentTurn(publicState)
}
