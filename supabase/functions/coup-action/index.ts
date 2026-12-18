import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1'

type CoupRole = 'duke' | 'assassin' | 'captain' | 'ambassador' | 'contessa'
type CoupActionType =
  | 'income'
  | 'foreign_aid'
  | 'coup'
  | 'tax'
  | 'assassinate'
  | 'steal'
  | 'exchange'

interface CoupPublicPlayer {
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

interface CoupPendingAction {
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

interface CoupLogEntry {
  id: string
  text: string
  createdAt: string
}

interface CoupChallengeResult {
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

interface CoupPublicState {
  roomId: string
  phase:
    | 'deal'
    | 'turn_action'
    | 'challenge_window'
    | 'block_window'
    | 'block_challenge_window'
    | 'lose_influence'
    | 'exchange_select'
    | 'finished'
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

const ROLE_NAMES_AR: Record<CoupRole, string> = {
  duke: 'الدوق',
  assassin: 'القاتل',
  captain: 'القبطان',
  ambassador: 'السفير',
  contessa: 'الكونتيسا',
}

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

function addLog(state: CoupPublicState, text: string) {
  state.logs = [
    { id: crypto.randomUUID(), text, createdAt: new Date().toISOString() },
    ...state.logs,
  ].slice(0, 20)
}

function nextAlivePlayerId(players: CoupPublicPlayer[], currentId: string): string {
  const idx = players.findIndex((p) => p.playerId === currentId)
  if (idx === -1) return players.find((p) => p.alive)?.playerId ?? currentId
  for (let offset = 1; offset <= players.length; offset++) {
    const candidate = players[(idx + offset) % players.length]
    if (candidate.alive) return candidate.playerId
  }
  return currentId
}

function advanceTurn(state: CoupPublicState) {
  const alivePlayers = state.players.filter((p) => p.alive)
  if (alivePlayers.length <= 1) {
    state.phase = 'finished'
    state.winnerId = alivePlayers[0]?.playerId ?? null
    state.pendingAction = null
    return
  }
  const prevIdx = state.players.findIndex((p) => p.playerId === state.turnPlayerId)
  const nextId = nextAlivePlayerId(state.players, state.turnPlayerId)
  const nextIdx = state.players.findIndex((p) => p.playerId === nextId)
  if (nextIdx <= prevIdx) {
    state.round += 1
  }
  state.turnPlayerId = nextId
  state.phase = 'turn_action'
  state.pendingAction = null
}

function getNickname(state: CoupPublicState, playerId?: string): string {
  return state.players.find((p) => p.playerId === playerId)?.nickname ?? 'لاعب'
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const authHeader = req.headers.get('Authorization')

    if (!authHeader) return json({ error: 'غير مصرح.' }, 401)

    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    })
    const {
      data: { user },
      error: authError,
    } = await userClient.auth.getUser()

    if (authError || !user) return json({ error: 'جلسة غير صالحة.' }, 401)

    const admin = createClient(supabaseUrl, serviceKey)
    const body = await req.json()
    const command = body?.command as string
    const roomId = body?.roomId as string | undefined
    const matchId = body?.matchId as string | undefined

    if (command === 'start_game') {
      if (!roomId) return json({ error: 'معرّف الغرفة مطلوب.' }, 400)

      const { data: room } = await admin
        .from('rooms')
        .select('*')
        .eq('id', roomId)
        .single()

      if (!room) return json({ error: 'الغرفة غير موجودة.' }, 404)
      if (room.host_id !== user.id) {
        return json({ error: 'المضيف فقط يمكنه بدء الجولة.' }, 403)
      }

      const { data: existingMatch } = await admin
        .from('game_matches')
        .select('*')
        .eq('room_id', roomId)
        .maybeSingle()

      if (existingMatch) {
        return json({ match: existingMatch })
      }

      const { data: rpRows } = await admin
        .from('room_players')
        .select('player_id, seat_index, joined_at, profiles(nickname, avatar_id)')
        .eq('room_id', roomId)
        .order('joined_at', { ascending: true })

      if (!rpRows || rpRows.length < 2) {
        return json({ error: 'تحتاج إلى لاعبين على الأقل للبدء.' }, 400)
      }

      const copiesPerRole = rpRows.length >= 7 ? 4 : 3
      const roles: CoupRole[] = ['duke', 'assassin', 'captain', 'ambassador', 'contessa']
      const deck: CoupRole[] = shuffle(
        roles.flatMap((r) => Array.from({ length: copiesPerRole }, () => r))
      )

      const players: CoupPublicPlayer[] = []
      const secretsToInsert: { playerId: string; hand: CoupRole[] }[] = []

      rpRows.forEach((rp, idx) => {
        const profile = Array.isArray(rp.profiles) ? rp.profiles[0] : rp.profiles
        const hand = [deck.pop()!, deck.pop()!]
        secretsToInsert.push({ playerId: rp.player_id, hand })
        players.push({
          playerId: rp.player_id,
          nickname: profile?.nickname ?? `لاعب ${idx + 1}`,
          avatarId: profile?.avatar_id ?? 'default',
          seatIndex: rp.seat_index ?? idx,
          coins: 2,
          alive: true,
          hiddenCount: 2,
          revealedCards: [],
          dealConfirmed: false,
        })
      })

      const publicState: CoupPublicState = {
        roomId,
        phase: 'deal',
        round: 1,
        turnPlayerId: players[0].playerId,
        treasury: 50 - players.length * 2,
        deckCount: deck.length,
        players,
        pendingAction: null,
        winnerId: null,
        logs: [
          {
            id: crypto.randomUUID(),
            text: `بدأت جولة انقلاب (${players.length} لاعبين).`,
            createdAt: new Date().toISOString(),
          },
        ],
      }

      const { data: match, error: matchErr } = await admin
        .from('game_matches')
        .insert({
          room_id: roomId,
          game_type: 'coup',
          phase: 'deal',
          round: 1,
          public_state: publicState,
        })
        .select('*')
        .single()

      if (matchErr || !match) {
        return json({ error: matchErr?.message ?? 'تعذر إنشاء المباراة.' }, 500)
      }

      await admin.from('game_secrets').insert(
        secretsToInsert.map((s) => ({
          match_id: match.id,
          player_id: s.playerId,
          secret_state: { hand: s.hand },
        }))
      )

      await admin.from('game_server_state').insert({
        match_id: match.id,
        server_state: { deck },
      })

      await admin.from('rooms').update({ status: 'playing' }).eq('id', roomId)

      return json({ match })
    }

    // All subsequent commands operate on an existing matchId
    if (!matchId) return json({ error: 'معرّف المباراة مطلوب.' }, 400)

    const { data: matchRow } = await admin
      .from('game_matches')
      .select('*')
      .eq('id', matchId)
      .single()

    if (!matchRow) return json({ error: 'المباراة غير موجودة.' }, 404)

    const state = matchRow.public_state as CoupPublicState
    const me = state.players.find((p) => p.playerId === user.id)
    if (!me) return json({ error: 'لست مشاركاً في هذه المباراة.' }, 403)

    const { data: serverRow } = await admin
      .from('game_server_state')
      .select('*')
      .eq('match_id', matchId)
      .single()

    const deck: CoupRole[] = (serverRow?.server_state?.deck as CoupRole[]) ?? []

    const saveAll = async () => {
      state.deckCount = deck.length
      await admin
        .from('game_matches')
        .update({
          phase: state.phase,
          round: state.round,
          public_state: state,
          updated_at: new Date().toISOString(),
        })
        .eq('id', matchId)

      await admin
        .from('game_server_state')
        .update({
          server_state: { deck },
          updated_at: new Date().toISOString(),
        })
        .eq('match_id', matchId)
    }

    const resolvePendingAction = async () => {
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
        addLog(state, `${actor.nickname} ينفّذ اغتيالاً ضد ${target.nickname}!`)
      } else if (pending.type === 'exchange') {
        const { data: sec } = await admin
          .from('game_secrets')
          .select('*')
          .eq('match_id', matchId)
          .eq('player_id', actor.playerId)
          .single()
        const hand: CoupRole[] = sec?.secret_state?.hand ?? []
        const drawn: CoupRole[] = []
        if (deck.length > 0) drawn.push(deck.pop()!)
        if (deck.length > 0) drawn.push(deck.pop()!)
        const options = [...hand, ...drawn]
        await admin
          .from('game_secrets')
          .update({ secret_state: { hand, exchangeOptions: options } })
          .eq('match_id', matchId)
          .eq('player_id', actor.playerId)
        state.phase = 'exchange_select'
        addLog(state, `${actor.nickname} يبدّل أوراقه مع السفير.`)
      } else {
        advanceTurn(state)
      }
    }

    if (command === 'confirm_deal') {
      if (state.phase !== 'deal') return json({ match: matchRow })
      me.dealConfirmed = true
      if (state.players.every((p) => p.dealConfirmed)) {
        state.phase = 'turn_action'
        addLog(state, `اكتمل التوزيع — دور ${getNickname(state, state.turnPlayerId)}.`)
      }
      await saveAll()
      return json({ ok: true, publicState: state })
    }

    if (command === 'declare_action') {
      if (state.phase !== 'turn_action') {
        return json({ error: 'لا يمكن تنفيذ حركة في هذه المرحلة.' }, 400)
      }
      if (state.turnPlayerId !== user.id) {
        return json({ error: 'ليس دورك الآن.' }, 403)
      }

      const actionType = body?.actionType as CoupActionType
      const targetId = body?.targetId as string | undefined

      state.lastChallengeResult = null
      if (me.coins >= 10 && actionType !== 'coup') {
        return json({ error: 'لديك 10 عملات أو أكثر — الانقلاب إلزامي!' }, 400)
      }

      if (actionType === 'income') {
        const take = Math.min(1, state.treasury)
        me.coins += take
        state.treasury -= take
        addLog(state, `${me.nickname} أخذ دخل (+1).`)
        advanceTurn(state)
        await saveAll()
        return json({ ok: true, publicState: state })
      }

      if (actionType === 'coup') {
        if (me.coins < 7) return json({ error: 'تحتاج إلى 7 عملات للانقلاب.' }, 400)
        const target = state.players.find((p) => p.playerId === targetId && p.alive && p.playerId !== me.playerId)
        if (!target) return json({ error: 'اختر هدفاً صالحاً.' }, 400)
        me.coins -= 7
        state.treasury += 7
        state.phase = 'lose_influence'
        state.pendingAction = {
          type: 'coup',
          actorId: me.playerId,
          targetId: target.playerId,
          passedPlayerIds: [],
          loserId: target.playerId,
          loseReason: 'coup',
          afterLose: 'advance_turn',
        }
        addLog(state, `${me.nickname} نفّذ انقلاباً ضد ${target.nickname}!`)
        await saveAll()
        return json({ ok: true, publicState: state })
      }

      if (actionType === 'foreign_aid') {
        state.phase = 'block_window'
        state.pendingAction = {
          type: 'foreign_aid',
          actorId: me.playerId,
          passedPlayerIds: [],
        }
        addLog(state, `${me.nickname} يطلب مساعدة خارجية (+2).`)
        await saveAll()
        return json({ ok: true, publicState: state })
      }

      if (actionType === 'tax') {
        state.phase = 'challenge_window'
        state.pendingAction = {
          type: 'tax',
          actorId: me.playerId,
          claimedRole: 'duke',
          passedPlayerIds: [],
        }
        addLog(state, `${me.nickname} يدّعي الدوق لأخذ ضريبة (+3).`)
        await saveAll()
        return json({ ok: true, publicState: state })
      }

      if (actionType === 'assassinate') {
        if (me.coins < 3) return json({ error: 'تحتاج إلى 3 عملات للاغتيال.' }, 400)
        const target = state.players.find((p) => p.playerId === targetId && p.alive && p.playerId !== me.playerId)
        if (!target) return json({ error: 'اختر هدفاً صالحاً.' }, 400)
        me.coins -= 3
        state.treasury += 3
        state.phase = 'challenge_window'
        state.pendingAction = {
          type: 'assassinate',
          actorId: me.playerId,
          targetId: target.playerId,
          claimedRole: 'assassin',
          passedPlayerIds: [],
        }
        addLog(state, `${me.nickname} يدّعي القاتل لاغتيال ${target.nickname}.`)
        await saveAll()
        return json({ ok: true, publicState: state })
      }

      if (actionType === 'steal') {
        const target = state.players.find((p) => p.playerId === targetId && p.alive && p.playerId !== me.playerId)
        if (!target) return json({ error: 'اختر هدفاً صالحاً.' }, 400)
        state.phase = 'challenge_window'
        state.pendingAction = {
          type: 'steal',
          actorId: me.playerId,
          targetId: target.playerId,
          claimedRole: 'captain',
          passedPlayerIds: [],
        }
        addLog(state, `${me.nickname} يدّعي القبطان للسطو على ${target.nickname}.`)
        await saveAll()
        return json({ ok: true, publicState: state })
      }

      if (actionType === 'exchange') {
        state.phase = 'challenge_window'
        state.pendingAction = {
          type: 'exchange',
          actorId: me.playerId,
          claimedRole: 'ambassador',
          passedPlayerIds: [],
        }
        addLog(state, `${me.nickname} يدّعي السفير لتبادل الأوراق.`)
        await saveAll()
        return json({ ok: true, publicState: state })
      }

      return json({ error: 'حركة غير معروفة.' }, 400)
    }

    if (command === 'pass') {
      const pending = state.pendingAction
      if (!pending || !me.alive) return json({ ok: true, publicState: state })

      if (!pending.passedPlayerIds.includes(me.playerId)) {
        pending.passedPlayerIds.push(me.playerId)
      }

      const requiredPassIds =
        state.phase === 'challenge_window'
          ? state.players.filter((p) => p.alive && p.playerId !== pending.actorId).map((p) => p.playerId)
          : state.phase === 'block_challenge_window'
            ? state.players.filter((p) => p.alive && p.playerId !== pending.blockerId).map((p) => p.playerId)
            : state.phase === 'block_window'
              ? pending.type === 'foreign_aid'
                ? state.players.filter((p) => p.alive && p.playerId !== pending.actorId).map((p) => p.playerId)
                : pending.targetId
                  ? [pending.targetId]
                  : []
              : []

      const allPassed = requiredPassIds.every((id) => pending.passedPlayerIds.includes(id))
      if (allPassed) {
        if (state.phase === 'challenge_window') {
          if (pending.type === 'assassinate' || pending.type === 'steal') {
            state.phase = 'block_window'
            pending.passedPlayerIds = []
          } else {
            await resolvePendingAction()
          }
        } else if (state.phase === 'block_window') {
          await resolvePendingAction()
        } else if (state.phase === 'block_challenge_window') {
          addLog(state, `نجح المنع — أُلغيت حركة ${getNickname(state, pending.actorId)}.`)
          advanceTurn(state)
        }
      }

      await saveAll()
      return json({ ok: true, publicState: state })
    }

    if (command === 'block') {
      const pending = state.pendingAction
      const canDirectTargetBlock =
        state.phase === 'challenge_window' &&
        pending &&
        (pending.type === 'assassinate' || pending.type === 'steal') &&
        me.playerId === pending.targetId

      if (
        (state.phase !== 'block_window' && !canDirectTargetBlock) ||
        !pending ||
        pending.blockerId ||
        !me.alive
      ) {
        return json({ error: 'لا يمكن المنع الآن.' }, 400)
      }
      const role = body?.role as CoupRole
      const validBlock =
        (pending.type === 'foreign_aid' && role === 'duke' && me.playerId !== pending.actorId) ||
        (pending.type === 'assassinate' && role === 'contessa' && me.playerId === pending.targetId) ||
        (pending.type === 'steal' &&
          (role === 'captain' || role === 'ambassador') &&
          me.playerId === pending.targetId)

      if (!validBlock) return json({ error: 'منع غير صالح.' }, 400)

      pending.blockerId = me.playerId
      pending.blockerRole = role
      pending.passedPlayerIds = []
      state.phase = 'block_challenge_window'
      addLog(state, `${me.nickname} منع الحركة بادّعاء ${ROLE_NAMES_AR[role]}!`)
      await saveAll()
      return json({ ok: true, publicState: state })
    }

    if (command === 'challenge') {
      const pending = state.pendingAction
      if (
        (state.phase !== 'challenge_window' && state.phase !== 'block_challenge_window') ||
        !pending ||
        !me.alive
      ) {
        return json({ error: 'لا يمكن التحدّي الآن.' }, 400)
      }

      const isBlockChallenge = state.phase === 'block_challenge_window'
      const suspectId = isBlockChallenge ? pending.blockerId! : pending.actorId
      const claimedRole = isBlockChallenge ? pending.blockerRole! : pending.claimedRole!
      if (me.playerId === suspectId) {
        return json({ error: 'لا يمكنك تحدّي نفسك.' }, 400)
      }

      const { data: secRow } = await admin
        .from('game_secrets')
        .select('*')
        .eq('match_id', matchId)
        .eq('player_id', suspectId)
        .single()

      const suspectHand: CoupRole[] = secRow?.secret_state?.hand ?? []
      const cardIdx = suspectHand.indexOf(claimedRole)

      if (cardIdx !== -1) {
        // Suspect actually had the card: swap with deck, challenger loses influence
        suspectHand.splice(cardIdx, 1)
        deck.unshift(claimedRole)
        const shuffledDeck = shuffle(deck)
        deck.splice(0, deck.length, ...shuffledDeck)
        if (deck.length > 0) suspectHand.push(deck.pop()!)

        await admin
          .from('game_secrets')
          .update({ secret_state: { hand: suspectHand } })
          .eq('match_id', matchId)
          .eq('player_id', suspectId)

        state.phase = 'lose_influence'
        pending.loserId = me.playerId
        pending.loseReason = 'challenge_lost'
        pending.afterLose = isBlockChallenge ? 'advance_turn' : 'resolve_action'
        state.lastChallengeResult = {
          id: crypto.randomUUID(),
          verdict: 'truth',
          claimedRole,
          claimantId: suspectId,
          challengerId: me.playerId,
          loserId: me.playerId,
          actionType: pending.type,
          needsReplacement: true,
        }
        addLog(state, `${getNickname(state, suspectId)} كشف ${ROLE_NAMES_AR[claimedRole]}! خسر ${me.nickname} التحدّي.`)
      } else {
        // Suspect bluffed: suspect loses influence, action/block fails
        let refundedCoins: number | undefined
        if (!isBlockChallenge && pending.type === 'assassinate') {
          const actor = state.players.find((p) => p.playerId === pending.actorId)
          if (actor) {
            actor.coins += 3
            state.treasury = Math.max(0, state.treasury - 3)
            refundedCoins = 3
          }
        }
        state.phase = 'lose_influence'
        pending.loserId = suspectId
        pending.loseReason = 'challenge_lost'
        pending.afterLose = isBlockChallenge ? 'resolve_action' : 'advance_turn'
        state.lastChallengeResult = {
          id: crypto.randomUUID(),
          verdict: 'bluff',
          claimedRole,
          claimantId: suspectId,
          challengerId: me.playerId,
          loserId: suspectId,
          actionType: pending.type,
          refundedCoins,
          needsReplacement: false,
        }
        addLog(state, `${me.nickname} كشف كذب ${getNickname(state, suspectId)} (${ROLE_NAMES_AR[claimedRole]})!`)
      }

      await saveAll()
      return json({ ok: true, publicState: state })
    }

    if (command === 'lose_influence') {
      const pending = state.pendingAction
      if (state.phase !== 'lose_influence' || !pending || pending.loserId !== me.playerId) {
        return json({ error: 'ليس مطلوباً منك خسارة بطاقة.' }, 400)
      }

      state.lastChallengeResult = null
      const cardIndex = Number(body?.cardIndex ?? 0)
      const { data: secRow } = await admin
        .from('game_secrets')
        .select('*')
        .eq('match_id', matchId)
        .eq('player_id', me.playerId)
        .single()

      const hand: CoupRole[] = secRow?.secret_state?.hand ?? []
      if (hand.length === 0) {
        advanceTurn(state)
        await saveAll()
        return json({ ok: true, publicState: state })
      }

      const safeIdx = cardIndex >= 0 && cardIndex < hand.length ? cardIndex : 0
      const [lostRole] = hand.splice(safeIdx, 1)

      await admin
        .from('game_secrets')
        .update({ secret_state: { hand } })
        .eq('match_id', matchId)
        .eq('player_id', me.playerId)

      me.revealedCards.push(lostRole)
      me.hiddenCount = hand.length
      if (me.hiddenCount === 0) {
        me.alive = false
        addLog(state, `خرج ${me.nickname} من اللعبة (${ROLE_NAMES_AR[lostRole]}).`)
      } else {
        addLog(state, `خسر ${me.nickname} بطاقة ${ROLE_NAMES_AR[lostRole]}.`)
      }

      const aliveCount = state.players.filter((p) => p.alive).length
      if (aliveCount <= 1) {
        advanceTurn(state)
      } else if (pending.afterLose === 'resolve_action') {
        if (!pending.blockerId && (pending.type === 'assassinate' || pending.type === 'steal')) {
          state.phase = 'block_window'
          pending.passedPlayerIds = []
        } else {
          await resolvePendingAction()
        }
      } else {
        advanceTurn(state)
      }

      await saveAll()
      return json({ ok: true, publicState: state })
    }

    if (command === 'exchange_select') {
      if (state.phase !== 'exchange_select' || state.pendingAction?.actorId !== me.playerId) {
        return json({ error: 'لا يمكنك اختيار أوراق التبادل الآن.' }, 400)
      }

      const keepIndices: number[] = Array.isArray(body?.keepIndices) ? body.keepIndices : []
      const { data: secRow } = await admin
        .from('game_secrets')
        .select('*')
        .eq('match_id', matchId)
        .eq('player_id', me.playerId)
        .single()

      const hand: CoupRole[] = secRow?.secret_state?.hand ?? []
      const options: CoupRole[] = secRow?.secret_state?.exchangeOptions ?? hand
      const needed = hand.length

      if (keepIndices.length !== needed) {
        return json({ error: `اختر ${needed} بطاقة بالضبط.` }, 400)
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

      const nextDeck = shuffle([...deck, ...returned])
      deck.splice(0, deck.length, ...nextDeck)

      await admin
        .from('game_secrets')
        .update({ secret_state: { hand: kept } })
        .eq('match_id', matchId)
        .eq('player_id', me.playerId)

      addLog(state, `${me.nickname} أتمّ تبادل الأوراق.`)
      advanceTurn(state)
      await saveAll()
      return json({ ok: true, publicState: state })
    }

    return json({ error: 'أمر غير مدعوم.' }, 400)
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : 'خطأ غير متوقع.' }, 500)
  }
})
