import { useCallback, useEffect, useRef, useState } from 'react'
import { DEBUG_BOTS } from '../data/debugBots'
import { agreeVerb } from '../lib/arabicGrammar'
import type {
  CoupActionType,
  CoupPublicPlayer,
  CoupPublicState,
  CoupRole,
  CoupSecretState,
} from '../lib/coupEngine'

const ROLE_NAMES_AR: Record<CoupRole, string> = {
  duke: 'الدوق',
  assassin: 'القاتل',
  captain: 'القبطان',
  ambassador: 'السفير',
  contessa: 'الكونتيسا',
}

interface LocalServerState {
  deck: CoupRole[]
  hands: Record<string, CoupRole[]>
  exchangeOptions?: CoupRole[]
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

function getInitialBotCount(): number {
  if (typeof window === 'undefined') return 3
  const raw = Number(window.sessionStorage.getItem('suhba_debug_bot_count') ?? '3')
  if (Number.isFinite(raw) && raw >= 1 && raw <= 7) return raw
  return 3
}

function createInitialMatch(
  humanId: string,
  humanNickname: string,
  botCount: number
): { publicState: CoupPublicState; server: LocalServerState } {
  const totalPlayers = 1 + Math.min(7, Math.max(1, botCount))
  const copiesPerRole = totalPlayers >= 7 ? 4 : 3
  const roles: CoupRole[] = ['duke', 'assassin', 'captain', 'ambassador', 'contessa']
  const deck = shuffle(
    roles.flatMap((r) => Array.from({ length: copiesPerRole }, () => r))
  )

  const hands: Record<string, CoupRole[]> = {}
  const players: CoupPublicPlayer[] = []

  const humanHand = [deck.pop()!, deck.pop()!]
  hands[humanId] = humanHand
  players.push({
    playerId: humanId,
    nickname: humanNickname,
    avatarId: 'default',
    seatIndex: 0,
    coins: 2,
    alive: true,
    hiddenCount: 2,
    revealedCards: [],
    dealConfirmed: false,
  })

  DEBUG_BOTS.slice(0, totalPlayers - 1).forEach((bot, idx) => {
    hands[bot.id] = [deck.pop()!, deck.pop()!]
    players.push({
      playerId: bot.id,
      nickname: bot.nickname,
      avatarId: bot.avatar_id,
      seatIndex: idx + 1,
      coins: 2,
      alive: true,
      hiddenCount: 2,
      revealedCards: [],
      dealConfirmed: false,
    })
  })

  return {
    publicState: {
      roomId: 'debug-room',
      phase: 'deal',
      round: 1,
      turnPlayerId: humanId,
      treasury: 50 - players.length * 2,
      deckCount: deck.length,
      players,
      pendingAction: null,
      lastChallengeResult: null,
      winnerId: null,
      logs: [
        {
          id: crypto.randomUUID(),
          text: `بدأت جولة تجريبية (${players.length} لاعبين).`,
          createdAt: new Date().toISOString(),
        },
      ],
    },
    server: { deck, hands },
  }
}

function nextAliveId(players: CoupPublicPlayer[], currentId: string): string {
  const idx = players.findIndex((p) => p.playerId === currentId)
  if (idx === -1) return players.find((p) => p.alive)?.playerId ?? currentId
  for (let offset = 1; offset <= players.length; offset++) {
    const candidate = players[(idx + offset) % players.length]
    if (candidate.alive) return candidate.playerId
  }
  return currentId
}

export function useLocalCoupGame(humanId: string, humanNickname: string) {
  const [botCount, setBotCountState] = useState<number>(getInitialBotCount)
  const initialRef = useRef<{ publicState: CoupPublicState; server: LocalServerState } | null>(null)
  if (!initialRef.current) {
    initialRef.current = createInitialMatch(humanId, humanNickname, botCount)
  }

  const serverRef = useRef<LocalServerState>(initialRef.current.server)
  const [publicState, setPublicState] = useState<CoupPublicState>(initialRef.current.publicState)
  const [secretState, setSecretState] = useState<CoupSecretState>({
    hand: initialRef.current.server.hands[humanId] ?? [],
  })

  const stateRef = useRef(publicState)
  stateRef.current = publicState

  const syncSecret = useCallback(() => {
    const hand = [...(serverRef.current.hands[humanId] ?? [])]
    const exchangeOptions = serverRef.current.exchangeOptions
      ? [...serverRef.current.exchangeOptions]
      : undefined
    setSecretState({ hand, exchangeOptions })
  }, [humanId])

  const commitState = useCallback(
    (next: CoupPublicState) => {
      next.deckCount = serverRef.current.deck.length
      stateRef.current = next
      setPublicState(next)
      syncSecret()
    },
    [syncSecret]
  )

  const addLog = (state: CoupPublicState, text: string) => {
    state.logs = [
      { id: crypto.randomUUID(), text, createdAt: new Date().toISOString() },
      ...state.logs,
    ].slice(0, 20)
  }

  const advanceTurn = (state: CoupPublicState) => {
    const alive = state.players.filter((p) => p.alive)
    if (alive.length <= 1) {
      state.phase = 'finished'
      state.winnerId = alive[0]?.playerId ?? null
      state.pendingAction = null
      return
    }
    const prevIdx = state.players.findIndex((p) => p.playerId === state.turnPlayerId)
    const nextId = nextAliveId(state.players, state.turnPlayerId)
    const nextIdx = state.players.findIndex((p) => p.playerId === nextId)
    if (nextIdx <= prevIdx) state.round += 1
    state.turnPlayerId = nextId
    state.phase = 'turn_action'
    state.pendingAction = null
  }

  const resolvePendingAction = (state: CoupPublicState) => {
    const pending = state.pendingAction
    if (!pending) {
      advanceTurn(state)
      return
    }
    const actor = state.players.find((p) => p.playerId === pending.actorId)
    const target = state.players.find((p) => p.playerId === pending.targetId)
    if (!actor) {
      advanceTurn(state)
      return
    }

    if (pending.type === 'foreign_aid') {
      const take = Math.min(2, state.treasury)
      actor.coins += take
      state.treasury -= take
      addLog(state, `${actor.nickname} حصل على مساعدة خارجية (+${take}).`)
      advanceTurn(state)
    } else if (pending.type === 'tax') {
      const take = Math.min(3, state.treasury)
      actor.coins += take
      state.treasury -= take
      addLog(state, `${actor.nickname} أخذ ضريبة الدوق (+${take}).`)
      advanceTurn(state)
    } else if (pending.type === 'steal' && target) {
      const stolen = Math.min(2, target.coins)
      target.coins -= stolen
      actor.coins += stolen
      addLog(state, `${actor.nickname} سرق ${stolen} عملة من ${target.nickname}.`)
      advanceTurn(state)
    } else if (pending.type === 'assassinate' && target) {
      if (!target.alive) {
        advanceTurn(state)
        return
      }
      state.phase = 'lose_influence'
      pending.loserId = target.playerId
      pending.loseReason = 'assassinate'
      pending.afterLose = 'advance_turn'
      addLog(state, `${actor.nickname} ${agreeVerb(actor.nickname, 'ينفّذ', 'تنفّذ')} اغتيالاً ضد ${target.nickname}!`)
    } else if (pending.type === 'exchange') {
      const hand = serverRef.current.hands[actor.playerId] ?? []
      const deck = serverRef.current.deck
      const drawn: CoupRole[] = []
      if (deck.length > 0) drawn.push(deck.pop()!)
      if (deck.length > 0) drawn.push(deck.pop()!)
      serverRef.current.exchangeOptions = [...hand, ...drawn]
      state.phase = 'exchange_select'
      addLog(state, `${actor.nickname} يبدّل أوراقه مع السفير.`)
    } else {
      advanceTurn(state)
    }
  }

  const confirmDealFor = useCallback(
    (playerId: string) => {
      const next = structuredClone(stateRef.current)
      if (next.phase !== 'deal') return
      const p = next.players.find((x) => x.playerId === playerId)
      if (!p || p.dealConfirmed) return
      p.dealConfirmed = true
      if (next.players.every((x) => x.dealConfirmed)) {
        next.phase = 'turn_action'
        const turnName = next.players.find((x) => x.playerId === next.turnPlayerId)?.nickname ?? ''
        addLog(next, `اكتمل التوزيع — دور ${turnName}.`)
      }
      commitState(next)
    },
    [commitState]
  )

  const declareActionFor = useCallback(
    async (
      actorId: string,
      actionType: CoupActionType,
      targetId?: string
    ): Promise<{ ok: boolean; error?: string }> => {
      const next = structuredClone(stateRef.current)
      if (next.phase !== 'turn_action') return { ok: false, error: 'مرحلة غير صالحة.' }
      if (next.turnPlayerId !== actorId) return { ok: false, error: 'ليس دورك الآن.' }
      const actor = next.players.find((p) => p.playerId === actorId)
      if (!actor) return { ok: false, error: 'لاعب غير موجود.' }

      next.lastChallengeResult = null
      if (actor.coins >= 10 && actionType !== 'coup') {
        return { ok: false, error: 'لديك 10 عملات أو أكثر — الانقلاب إلزامي!' }
      }

      if (actionType === 'income') {
        const take = Math.min(1, next.treasury)
        actor.coins += take
        next.treasury -= take
        addLog(next, `${actor.nickname} أخذ دخل (+1).`)
        advanceTurn(next)
        commitState(next)
        return { ok: true }
      }

      if (actionType === 'coup') {
        if (actor.coins < 7) return { ok: false, error: 'تحتاج إلى 7 عملات للانقلاب.' }
        const target = next.players.find((p) => p.playerId === targetId && p.alive && p.playerId !== actorId)
        if (!target) return { ok: false, error: 'اختر هدفاً صالحاً.' }
        actor.coins -= 7
        next.treasury += 7
        next.phase = 'lose_influence'
        next.pendingAction = {
          type: 'coup',
          actorId,
          targetId: target.playerId,
          passedPlayerIds: [],
          loserId: target.playerId,
          loseReason: 'coup',
          afterLose: 'advance_turn',
        }
        addLog(next, `${actor.nickname} نفّذ انقلاباً ضد ${target.nickname}!`)
        commitState(next)
        return { ok: true }
      }

      if (actionType === 'foreign_aid') {
        next.phase = 'block_window'
        next.pendingAction = { type: 'foreign_aid', actorId, passedPlayerIds: [] }
        addLog(next, `${actor.nickname} يطلب مساعدة خارجية (+2).`)
        commitState(next)
        return { ok: true }
      }

      if (actionType === 'tax') {
        next.phase = 'challenge_window'
        next.pendingAction = {
          type: 'tax',
          actorId,
          claimedRole: 'duke',
          passedPlayerIds: [],
        }
        addLog(next, `${actor.nickname} ${agreeVerb(actor.nickname, 'يدّعي', 'تدّعي')} الدوق لأخذ ضريبة (+3).`)
        commitState(next)
        return { ok: true }
      }

      if (actionType === 'assassinate') {
        if (actor.coins < 3) return { ok: false, error: 'تحتاج إلى 3 عملات للاغتيال.' }
        const target = next.players.find((p) => p.playerId === targetId && p.alive && p.playerId !== actorId)
        if (!target) return { ok: false, error: 'اختر هدفاً صالحاً.' }
        actor.coins -= 3
        next.treasury += 3
        next.phase = 'challenge_window'
        next.pendingAction = {
          type: 'assassinate',
          actorId,
          targetId: target.playerId,
          claimedRole: 'assassin',
          passedPlayerIds: [],
        }
        addLog(next, `${actor.nickname} ${agreeVerb(actor.nickname, 'يدّعي', 'تدّعي')} القاتل لاغتيال ${target.nickname}.`)
        commitState(next)
        return { ok: true }
      }

      if (actionType === 'steal') {
        const target = next.players.find((p) => p.playerId === targetId && p.alive && p.playerId !== actorId)
        if (!target) return { ok: false, error: 'اختر هدفاً صالحاً.' }
        next.phase = 'challenge_window'
        next.pendingAction = {
          type: 'steal',
          actorId,
          targetId: target.playerId,
          claimedRole: 'captain',
          passedPlayerIds: [],
        }
        addLog(next, `${actor.nickname} ${agreeVerb(actor.nickname, 'يدّعي', 'تدّعي')} القبطان للسطو على ${target.nickname}.`)
        commitState(next)
        return { ok: true }
      }

      if (actionType === 'exchange') {
        next.phase = 'challenge_window'
        next.pendingAction = {
          type: 'exchange',
          actorId,
          claimedRole: 'ambassador',
          passedPlayerIds: [],
        }
        addLog(next, `${actor.nickname} ${agreeVerb(actor.nickname, 'يدّعي', 'تدّعي')} السفير لتبادل الأوراق.`)
        commitState(next)
        return { ok: true }
      }

      return { ok: false, error: 'حركة غير معروفة.' }
    },
    [commitState]
  )

  const passFor = useCallback(
    async (playerId: string): Promise<{ ok: boolean; error?: string }> => {
      const next = structuredClone(stateRef.current)
      const pending = next.pendingAction
      const player = next.players.find((p) => p.playerId === playerId)
      if (!pending || !player?.alive) return { ok: true }

      if (!pending.passedPlayerIds.includes(playerId)) {
        pending.passedPlayerIds.push(playerId)
      }

      const requiredPassIds =
        next.phase === 'challenge_window'
          ? next.players.filter((p) => p.alive && p.playerId !== pending.actorId).map((p) => p.playerId)
          : next.phase === 'block_challenge_window'
            ? next.players.filter((p) => p.alive && p.playerId !== pending.blockerId).map((p) => p.playerId)
            : next.phase === 'block_window'
              ? pending.type === 'foreign_aid'
                ? next.players.filter((p) => p.alive && p.playerId !== pending.actorId).map((p) => p.playerId)
                : pending.targetId
                  ? [pending.targetId]
                  : []
              : []

      if (requiredPassIds.every((id) => pending.passedPlayerIds.includes(id))) {
        if (next.phase === 'challenge_window') {
          if (pending.type === 'assassinate' || pending.type === 'steal') {
            next.phase = 'block_window'
            pending.passedPlayerIds = []
          } else {
            resolvePendingAction(next)
          }
        } else if (next.phase === 'block_window') {
          resolvePendingAction(next)
        } else if (next.phase === 'block_challenge_window') {
          const actorName = next.players.find((p) => p.playerId === pending.actorId)?.nickname ?? ''
          addLog(next, `نجح المنع — أُلغيت حركة ${actorName}.`)
          advanceTurn(next)
        }
      }

      commitState(next)
      return { ok: true }
    },
    [commitState]
  )

  const blockFor = useCallback(
    async (playerId: string, role: CoupRole): Promise<{ ok: boolean; error?: string }> => {
      const next = structuredClone(stateRef.current)
      const pending = next.pendingAction
      const player = next.players.find((p) => p.playerId === playerId)
      const canDirectTargetBlock =
        next.phase === 'challenge_window' &&
        pending &&
        (pending.type === 'assassinate' || pending.type === 'steal') &&
        playerId === pending.targetId

      if (
        (next.phase !== 'block_window' && !canDirectTargetBlock) ||
        !pending ||
        pending.blockerId ||
        !player?.alive
      ) {
        return { ok: false, error: 'لا يمكن المنع الآن.' }
      }

      const validBlock =
        (pending.type === 'foreign_aid' && role === 'duke' && playerId !== pending.actorId) ||
        (pending.type === 'assassinate' && role === 'contessa' && playerId === pending.targetId) ||
        (pending.type === 'steal' &&
          (role === 'captain' || role === 'ambassador') &&
          playerId === pending.targetId)

      if (!validBlock) {
        return { ok: false, error: 'منع غير صالح.' }
      }

      pending.blockerId = playerId
      pending.blockerRole = role
      pending.passedPlayerIds = []
      next.phase = 'block_challenge_window'
      addLog(next, `${player.nickname} منع الحركة بادّعاء ${ROLE_NAMES_AR[role]}!`)
      commitState(next)
      return { ok: true }
    },
    [commitState]
  )

  const challengeFor = useCallback(
    async (challengerId: string): Promise<{ ok: boolean; error?: string }> => {
      const next = structuredClone(stateRef.current)
      const pending = next.pendingAction
      const challenger = next.players.find((p) => p.playerId === challengerId)
      if (
        (next.phase !== 'challenge_window' && next.phase !== 'block_challenge_window') ||
        !pending ||
        !challenger?.alive
      ) {
        return { ok: false, error: 'لا يمكن التحدّي الآن.' }
      }

      const isBlockChallenge = next.phase === 'block_challenge_window'
      const suspectId = isBlockChallenge ? pending.blockerId! : pending.actorId
      const claimedRole = isBlockChallenge ? pending.blockerRole! : pending.claimedRole!
      const suspect = next.players.find((p) => p.playerId === suspectId)
      const suspectHand = serverRef.current.hands[suspectId] ?? []
      const cardIdx = suspectHand.indexOf(claimedRole)

      if (cardIdx !== -1) {
        suspectHand.splice(cardIdx, 1)
        const deck = serverRef.current.deck
        deck.unshift(claimedRole)
        serverRef.current.deck = shuffle(deck)
        if (serverRef.current.deck.length > 0) {
          suspectHand.push(serverRef.current.deck.pop()!)
        }

        next.phase = 'lose_influence'
        pending.loserId = challengerId
        pending.loseReason = 'challenge_lost'
        pending.afterLose = isBlockChallenge ? 'advance_turn' : 'resolve_action'
        next.lastChallengeResult = {
          id: crypto.randomUUID(),
          verdict: 'truth',
          claimedRole,
          claimantId: suspectId,
          challengerId,
          loserId: challengerId,
          actionType: pending.type,
          needsReplacement: true,
        }
        addLog(next, `${suspect?.nickname ?? ''} كشف ${ROLE_NAMES_AR[claimedRole]}! خسر ${challenger.nickname} التحدّي.`)
      } else {
        let refundedCoins: number | undefined
        if (!isBlockChallenge && pending.type === 'assassinate') {
          const actor = next.players.find((p) => p.playerId === pending.actorId)
          if (actor) {
            actor.coins += 3
            next.treasury = Math.max(0, next.treasury - 3)
            refundedCoins = 3
          }
        }
        next.phase = 'lose_influence'
        pending.loserId = suspectId
        pending.loseReason = 'challenge_lost'
        pending.afterLose = isBlockChallenge ? 'resolve_action' : 'advance_turn'
        next.lastChallengeResult = {
          id: crypto.randomUUID(),
          verdict: 'bluff',
          claimedRole,
          claimantId: suspectId,
          challengerId,
          loserId: suspectId,
          actionType: pending.type,
          refundedCoins,
          needsReplacement: false,
        }
        addLog(next, `${challenger.nickname} كشف كذب ${suspect?.nickname ?? ''} (${ROLE_NAMES_AR[claimedRole]})!`)
      }

      commitState(next)
      return { ok: true }
    },
    [commitState]
  )

  const loseInfluenceFor = useCallback(
    async (playerId: string, cardIndex: number): Promise<{ ok: boolean; error?: string }> => {
      const next = structuredClone(stateRef.current)
      const pending = next.pendingAction
      const player = next.players.find((p) => p.playerId === playerId)
      if (next.phase !== 'lose_influence' || !pending || pending.loserId !== playerId || !player) {
        return { ok: false, error: 'ليس مطلوباً منك خسارة بطاقة.' }
      }

      next.lastChallengeResult = null
      const hand = serverRef.current.hands[playerId] ?? []
      if (hand.length === 0) {
        advanceTurn(next)
        commitState(next)
        return { ok: true }
      }

      const safeIdx = cardIndex >= 0 && cardIndex < hand.length ? cardIndex : 0
      const [lostRole] = hand.splice(safeIdx, 1)
      player.revealedCards.push(lostRole)
      player.hiddenCount = hand.length
      if (player.hiddenCount === 0) {
        player.alive = false
        addLog(next, `خرج ${player.nickname} من اللعبة (${ROLE_NAMES_AR[lostRole]}).`)
      } else {
        addLog(next, `خسر ${player.nickname} بطاقة ${ROLE_NAMES_AR[lostRole]}.`)
      }

      const aliveCount = next.players.filter((p) => p.alive).length
      if (aliveCount <= 1) {
        advanceTurn(next)
      } else if (pending.afterLose === 'resolve_action') {
        if (!pending.blockerId && (pending.type === 'assassinate' || pending.type === 'steal')) {
          next.phase = 'block_window'
          pending.passedPlayerIds = []
        } else {
          resolvePendingAction(next)
        }
      } else {
        advanceTurn(next)
      }

      commitState(next)
      return { ok: true }
    },
    [commitState]
  )

  const exchangeSelectFor = useCallback(
    async (playerId: string, keepIndices: number[]): Promise<{ ok: boolean; error?: string }> => {
      const next = structuredClone(stateRef.current)
      if (next.phase !== 'exchange_select' || next.pendingAction?.actorId !== playerId) {
        return { ok: false, error: 'لا يمكنك اختيار أوراق التبادل الآن.' }
      }

      const hand = serverRef.current.hands[playerId] ?? []
      const options = serverRef.current.exchangeOptions ?? hand
      const needed = hand.length
      if (keepIndices.length !== needed) {
        return { ok: false, error: `اختر ${needed} بطاقة بالضبط.` }
      }

      const kept: CoupRole[] = []
      const returned: CoupRole[] = []
      options.forEach((role, idx) => {
        if (keepIndices.includes(idx) && kept.length < needed) {
          kept.push(role)
        } else {
          returned.push(role)
        }
      })

      serverRef.current.hands[playerId] = kept
      serverRef.current.exchangeOptions = undefined
      serverRef.current.deck = shuffle([...serverRef.current.deck, ...returned])

      const actorName = next.players.find((p) => p.playerId === playerId)?.nickname ?? ''
      addLog(next, `${actorName} أتمّ تبادل الأوراق.`)
      advanceTurn(next)
      commitState(next)
      return { ok: true }
    },
    [commitState]
  )

  // Simulated Bot AI (timer-driven with full cleanup)
  useEffect(() => {
    const timers: number[] = []
    const schedule = (fn: () => void, ms: number) => {
      const id = window.setTimeout(fn, ms)
      timers.push(id)
    }

    if (publicState.phase === 'deal') {
      const unconfirmedBots = publicState.players.filter(
        (p) => p.playerId !== humanId && !p.dealConfirmed
      )
      unconfirmedBots.forEach((bot, idx) => {
        schedule(() => confirmDealFor(bot.playerId), 2600 + idx * 900)
      })
    } else if (
      publicState.phase === 'turn_action' &&
      publicState.turnPlayerId !== humanId
    ) {
      const bot = publicState.players.find((p) => p.playerId === publicState.turnPlayerId)
      if (bot && bot.alive) {
        schedule(() => {
          const targets = publicState.players.filter(
            (p) => p.alive && p.playerId !== bot.playerId
          )
          const randomTarget = targets[Math.floor(Math.random() * targets.length)]
          if (!randomTarget) return

          if (bot.coins >= 10) {
            void declareActionFor(bot.playerId, 'coup', randomTarget.playerId)
            return
          }
          if (bot.coins >= 7 && Math.random() < 0.7) {
            void declareActionFor(bot.playerId, 'coup', randomTarget.playerId)
            return
          }
          const pool: CoupActionType[] = ['income', 'foreign_aid', 'tax', 'steal', 'exchange']
          if (bot.coins >= 3) pool.push('assassinate')
          const pick = pool[Math.floor(Math.random() * pool.length)]
          const needsTarget = pick === 'coup' || pick === 'assassinate' || pick === 'steal'
          void declareActionFor(bot.playerId, pick, needsTarget ? randomTarget.playerId : undefined)
        }, 1200)
      }
    } else if (
      (publicState.phase === 'challenge_window' ||
        publicState.phase === 'block_window' ||
        publicState.phase === 'block_challenge_window') &&
      publicState.pendingAction
    ) {
      const pending = publicState.pendingAction
      const humanPassed =
        pending.passedPlayerIds.includes(humanId) ||
        pending.actorId === humanId ||
        pending.blockerId === humanId

      const eligibleBots = publicState.players.filter((p) => {
        if (!p.alive || p.playerId === humanId) return false
        if (pending.passedPlayerIds.includes(p.playerId)) return false
        if (publicState.phase === 'challenge_window') return p.playerId !== pending.actorId
        if (publicState.phase === 'block_challenge_window') return p.playerId !== pending.blockerId
        return pending.type === 'foreign_aid'
          ? p.playerId !== pending.actorId
          : p.playerId === pending.targetId
      })

      eligibleBots.forEach((bot, idx) => {
        const delay = humanPassed ? 380 + idx * 220 : 900 + idx * 450
        schedule(() => {
          if (publicState.phase === 'block_window') {
            if (pending.type === 'assassinate' && pending.targetId === bot.playerId && Math.random() < 0.35) {
              void blockFor(bot.playerId, 'contessa')
              return
            }
            if (pending.type === 'steal' && pending.targetId === bot.playerId && Math.random() < 0.3) {
              void blockFor(bot.playerId, Math.random() < 0.5 ? 'captain' : 'ambassador')
              return
            }
            if (pending.type === 'foreign_aid' && Math.random() < 0.16) {
              void blockFor(bot.playerId, 'duke')
              return
            }
            void passFor(bot.playerId)
            return
          }

          if (Math.random() < 0.18) {
            void challengeFor(bot.playerId)
          } else {
            void passFor(bot.playerId)
          }
        }, delay)
      })
    } else if (
      publicState.phase === 'lose_influence' &&
      publicState.pendingAction?.loserId &&
      publicState.pendingAction.loserId !== humanId
    ) {
      const loserId = publicState.pendingAction.loserId
      schedule(() => {
        void loseInfluenceFor(loserId, 0)
      }, 1000)
    } else if (
      publicState.phase === 'exchange_select' &&
      publicState.pendingAction?.actorId &&
      publicState.pendingAction.actorId !== humanId
    ) {
      const actorId = publicState.pendingAction.actorId
      const needed = (serverRef.current.hands[actorId] ?? []).length
      schedule(() => {
        void exchangeSelectFor(
          actorId,
          Array.from({ length: needed }, (_, i) => i)
        )
      }, 1000)
    }

    return () => {
      timers.forEach((id) => window.clearTimeout(id))
    }
  }, [
    blockFor,
    challengeFor,
    confirmDealFor,
    declareActionFor,
    exchangeSelectFor,
    humanId,
    loseInfluenceFor,
    passFor,
    publicState,
  ])

  // Debug-only helper actions
  const forceHand = useCallback(
    (hand: CoupRole[]) => {
      serverRef.current.hands[humanId] = hand
      syncSecret()
    },
    [humanId, syncSecret]
  )

  const addCoins = useCallback(
    (delta: number) => {
      const next = structuredClone(stateRef.current)
      const me = next.players.find((p) => p.playerId === humanId)
      if (me) {
        me.coins = Math.max(0, me.coins + delta)
        commitState(next)
      }
    },
    [commitState, humanId]
  )

  const resetMatch = useCallback(
    (nextBotCount?: number) => {
      const count = nextBotCount ?? botCount
      if (typeof window !== 'undefined') {
        window.sessionStorage.setItem('suhba_debug_bot_count', String(count))
      }
      setBotCountState(count)
      const fresh = createInitialMatch(humanId, humanNickname, count)
      serverRef.current = fresh.server
      commitState(fresh.publicState)
    },
    [botCount, commitState, humanId, humanNickname]
  )

  return {
    matchId: 'debug-match',
    publicState,
    secretState,
    onlineIds: publicState.players.map((p) => p.playerId),
    loading: false,
    error: null,
    actionBusy: false,
    reconnecting: false,
    reconnectAttempt: 1,
    confirmDeal: async () => {
      confirmDealFor(humanId)
      return { ok: true }
    },
    declareAction: (actionType: CoupActionType, targetId?: string) =>
      declareActionFor(humanId, actionType, targetId),
    pass: () => passFor(humanId),
    block: (role: CoupRole) => blockFor(humanId, role),
    challenge: () => challengeFor(humanId),
    loseInfluence: (cardIndex: number) => loseInfluenceFor(humanId, cardIndex),
    exchangeSelect: (keepIndices: number[]) => exchangeSelectFor(humanId, keepIndices),
    // Debug-only controls
    botCount,
    forceHand,
    addCoins,
    setBotCount: (n: number) => resetMatch(n),
    resetMatch: () => resetMatch(),
  }
}
