import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { DEBUG_BOTS } from '../data/debugBots'
import {
  applyCastVote,
  applyChancellorEnact,
  applyConfirmRole,
  applyContinueAfterEnacted,
  applyExecutivePower,
  applyFinishInvestigate,
  applyNominateChancellor,
  applyPresidentDiscard,
  applyProceedFromVoteResults,
  applyRequestVeto,
  applyRespondVeto,
  createInitialHitlerMatch,
  ensureDrawPile,
  getEligibleChancellors,
  getSecretStateForPlayer,
  type HitlerFullState,
} from '../lib/secretHitler/engine'
import type { ExecutivePowerType, HitlerParty, VoteChoice } from '../lib/secretHitler/types'

const EXTRA_BOTS = [
  { id: 'bot-8', nickname: 'مها', avatar_id: 'default' },
  { id: 'bot-9', nickname: 'عمر', avatar_id: 'default' },
]

function getInitialTotalPlayers(): number {
  if (typeof window === 'undefined') return 6
  const raw = Number(window.sessionStorage.getItem('suhba_sh_debug_players') ?? '6')
  if (Number.isFinite(raw) && raw >= 5 && raw <= 10) return raw
  return 6
}

function buildParticipants(humanId: string, humanNickname: string, totalPlayers: number) {
  const clamped = Math.min(10, Math.max(5, totalPlayers))
  const allBots = [
    ...DEBUG_BOTS.map((b) => ({
      playerId: b.id,
      nickname: b.nickname,
      avatarId: b.avatar_id,
    })),
    ...EXTRA_BOTS.map((b) => ({
      playerId: b.id,
      nickname: b.nickname,
      avatarId: b.avatar_id,
    })),
  ]

  return [
    { playerId: humanId, nickname: humanNickname, avatarId: 'default' },
    ...allBots.slice(0, clamped - 1),
  ]
}

function applyDraft(
  prev: HitlerFullState,
  fn: (draft: HitlerFullState) => { ok: boolean; error?: string } | void
): { next: HitlerFullState; error?: string } {
  const draft = structuredClone(prev)
  const res = fn(draft)
  if (res && !res.ok) {
    return { next: prev, error: res.error }
  }
  return { next: draft }
}

export function useLocalSecretHitlerGame(
  roomId: string,
  humanId: string,
  humanNickname: string
) {
  const [totalPlayers, setTotalPlayers] = useState<number>(getInitialTotalPlayers)
  const [fullState, setFullState] = useState<HitlerFullState>(() =>
    createInitialHitlerMatch(
      roomId || 'debug-match',
      buildParticipants(humanId, humanNickname, getInitialTotalPlayers())
    )
  )
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const timersRef = useRef<number[]>([])

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id))
    timersRef.current = []
  }, [])

  // Keep human nickname in sync if profile loads after mount
  useEffect(() => {
    setFullState((prev) => ({
      ...prev,
      publicState: {
        ...prev.publicState,
        players: prev.publicState.players.map((p) =>
          p.playerId === humanId ? { ...p, nickname: humanNickname } : p
        ),
      },
    }))
  }, [humanId, humanNickname])

  const resetMatch = useCallback(
    (nextTotalPlayers?: number) => {
      clearTimers()
      const targetCount =
        nextTotalPlayers !== undefined
          ? Math.min(10, Math.max(5, nextTotalPlayers))
          : totalPlayers
      if (typeof window !== 'undefined') {
        window.sessionStorage.setItem('suhba_sh_debug_players', String(targetCount))
      }
      setTotalPlayers(targetCount)
      setError(null)
      setFullState(
        createInitialHitlerMatch(
          roomId || 'debug-match',
          buildParticipants(humanId, humanNickname, targetCount)
        )
      )
    },
    [clearTimers, humanId, humanNickname, roomId, totalPlayers]
  )

  const runMutation = useCallback(
    (fn: (draft: HitlerFullState) => { ok: boolean; error?: string } | void) => {
      setSubmitting(true)
      setError(null)
      try {
        setFullState((prev) => {
          const { next, error: errMsg } = applyDraft(prev, fn)
          if (errMsg) setError(errMsg)
          return next
        })
      } catch (err) {
        setError(err instanceof Error ? err.message : 'حدث خطأ غير متوقع')
      } finally {
        setSubmitting(false)
      }
    },
    []
  )

  const confirmRole = useCallback(
    () => runMutation((draft) => applyConfirmRole(draft, humanId)),
    [humanId, runMutation]
  )

  const nominateChancellor = useCallback(
    (candidateId: string) =>
      runMutation((draft) => applyNominateChancellor(draft, humanId, candidateId)),
    [humanId, runMutation]
  )

  const castVote = useCallback(
    (vote: VoteChoice) => runMutation((draft) => applyCastVote(draft, humanId, vote)),
    [humanId, runMutation]
  )

  const proceedFromVoteResults = useCallback(
    () => runMutation((draft) => applyProceedFromVoteResults(draft)),
    [runMutation]
  )

  const presidentDiscard = useCallback(
    (discardIndex: number) =>
      runMutation((draft) => applyPresidentDiscard(draft, humanId, discardIndex)),
    [humanId, runMutation]
  )

  const chancellorEnact = useCallback(
    (enactIndex: number) =>
      runMutation((draft) => applyChancellorEnact(draft, humanId, enactIndex)),
    [humanId, runMutation]
  )

  const requestVeto = useCallback(
    () => runMutation((draft) => applyRequestVeto(draft, humanId)),
    [humanId, runMutation]
  )

  const respondVeto = useCallback(
    (accept: boolean) =>
      runMutation((draft) => applyRespondVeto(draft, humanId, accept)),
    [humanId, runMutation]
  )

  const continueAfterEnacted = useCallback(
    () => runMutation((draft) => applyContinueAfterEnacted(draft)),
    [runMutation]
  )

  const useExecutivePower = useCallback(
    (targetId?: string) =>
      runMutation((draft) => applyExecutivePower(draft, humanId, targetId)),
    [humanId, runMutation]
  )

  const finishInvestigate = useCallback(
    () => runMutation((draft) => applyFinishInvestigate(draft, humanId)),
    [humanId, runMutation]
  )

  const forceExecutivePower = useCallback(
    (power: ExecutivePowerType) => {
      clearTimers()
      runMutation((draft) => {
        const myIdx = Math.max(
          0,
          draft.publicState.players.findIndex((p) => p.playerId === humanId)
        )
        draft.publicState.players[myIdx].alive = true
        draft.publicState.players[myIdx].roleConfirmed = true
        draft.publicState.presidentIndex = myIdx
        draft.publicState.phase = 'executive_power'
        draft.publicState.activePower = power
        delete draft.server.investigatedResults[humanId]
        if (power === 'policy_peek') {
          ensureDrawPile(draft.server, 3)
          draft.server.peekedPolicies = draft.server.drawPile.slice(0, 3)
        }
      })
    },
    [clearTimers, humanId, runMutation]
  )

  const forceVictory = useCallback(
    (winner: HitlerParty) => {
      clearTimers()
      runMutation((draft) => {
        draft.publicState.phase = 'game_over'
        draft.publicState.winner = winner
        if (winner === 'liberal') {
          draft.publicState.liberalPolicies = 5
          draft.publicState.winReason = 'تم إقرار 5 قوانين ليبرالية!'
        } else {
          draft.publicState.fascistPolicies = 6
          draft.publicState.winReason = 'تم إقرار 6 قوانين فاشية!'
        }
      })
    },
    [clearTimers, runMutation]
  )

  // Bot automation loop
  useEffect(() => {
    clearTimers()
    const pub = fullState.publicState
    const srv = fullState.server
    const president = pub.players[pub.presidentIndex]
    const schedule = (ms: number, cb: () => void) => {
      const id = window.setTimeout(cb, ms)
      timersRef.current.push(id)
    }

    if (pub.phase === 'role_reveal') {
      const unconfirmedBots = pub.players.filter(
        (p) => p.playerId !== humanId && !p.roleConfirmed
      )
      unconfirmedBots.forEach((bot, idx) => {
        schedule(500 + idx * 280, () => {
          setFullState((prev) =>
            prev.publicState.phase === 'role_reveal'
              ? applyDraft(prev, (d) => applyConfirmRole(d, bot.playerId)).next
              : prev
          )
        })
      })
    } else if (pub.phase === 'nomination') {
      if (president && president.playerId !== humanId) {
        schedule(1000, () => {
          setFullState((prev) => {
            if (prev.publicState.phase !== 'nomination') return prev
            const curPres = prev.publicState.players[prev.publicState.presidentIndex]
            if (!curPres || curPres.playerId === humanId) return prev
            const eligible = getEligibleChancellors(prev.publicState)
            if (eligible.length === 0) return prev
            const presRole = prev.server.roles[curPres.playerId]
            let chosen = eligible[Math.floor(Math.random() * eligible.length)]
            if (
              presRole === 'fascist' &&
              prev.publicState.fascistPolicies >= 3
            ) {
              const fuhrer = eligible.find(
                (p) => prev.server.roles[p.playerId] === 'fuhrer'
              )
              if (fuhrer) chosen = fuhrer
            }
            return applyDraft(prev, (d) =>
              applyNominateChancellor(d, curPres.playerId, chosen.playerId)
            ).next
          })
        })
      }
    } else if (pub.phase === 'voting') {
      const unvotedBots = pub.players.filter(
        (p) => p.alive && p.playerId !== humanId && !p.hasVoted
      )
      unvotedBots.forEach((bot, idx) => {
        schedule(450 + idx * 240, () => {
          setFullState((prev) => {
            if (prev.publicState.phase !== 'voting') return prev
            const botRow = prev.publicState.players.find(
              (p) => p.playerId === bot.playerId
            )
            if (!botRow || !botRow.alive || botRow.hasVoted) return prev
            const role = prev.server.roles[bot.playerId]
            const pres = prev.publicState.players[prev.publicState.presidentIndex]
            const candId = prev.publicState.chancellorCandidateId
            let jaChance = 0.68
            if (
              role === 'fascist' &&
              ((pres && prev.server.roles[pres.playerId] !== 'liberal') ||
                (candId && prev.server.roles[candId] !== 'liberal'))
            ) {
              jaChance = 0.9
            }
            if (prev.publicState.electionTracker >= 2) {
              jaChance = 0.78
            }
            const vote: VoteChoice = Math.random() < jaChance ? 'ja' : 'nein'
            return applyDraft(prev, (d) => applyCastVote(d, bot.playerId, vote)).next
          })
        })
      })
    } else if (pub.phase === 'vote_results') {
      schedule(2400, () => {
        setFullState((prev) =>
          prev.publicState.phase === 'vote_results'
            ? applyDraft(prev, (d) => applyProceedFromVoteResults(d)).next
            : prev
        )
      })
    } else if (pub.phase === 'legislative_president') {
      if (president && president.playerId !== humanId) {
        schedule(1150, () => {
          setFullState((prev) => {
            if (prev.publicState.phase !== 'legislative_president') return prev
            const curPres = prev.publicState.players[prev.publicState.presidentIndex]
            if (!curPres || curPres.playerId === humanId) return prev
            const cards = prev.server.legislativeCards
            const role = prev.server.roles[curPres.playerId]
            let discardIdx = 0
            if (role === 'liberal') {
              const fIdx = cards.findIndex((c) => c === 'fascist')
              discardIdx = fIdx !== -1 ? fIdx : 0
            } else {
              const lIdx = cards.findIndex((c) => c === 'liberal')
              discardIdx = lIdx !== -1 ? lIdx : 0
            }
            return applyDraft(prev, (d) =>
              applyPresidentDiscard(d, curPres.playerId, discardIdx)
            ).next
          })
        })
      }
    } else if (pub.phase === 'legislative_chancellor') {
      const chancellorId = pub.chancellorId
      if (pub.vetoRequested && president && president.playerId !== humanId) {
        schedule(950, () => {
          setFullState((prev) => {
            if (
              prev.publicState.phase !== 'legislative_chancellor' ||
              !prev.publicState.vetoRequested
            ) {
              return prev
            }
            const curPres = prev.publicState.players[prev.publicState.presidentIndex]
            if (!curPres || curPres.playerId === humanId) return prev
            const role = prev.server.roles[curPres.playerId]
            const hasLiberal = prev.server.legislativeCards.includes('liberal')
            const accept = role === 'liberal' ? !hasLiberal : hasLiberal
            return applyDraft(prev, (d) =>
              applyRespondVeto(d, curPres.playerId, accept)
            ).next
          })
        })
      } else if (!pub.vetoRequested && chancellorId && chancellorId !== humanId) {
        schedule(1150, () => {
          setFullState((prev) => {
            if (
              prev.publicState.phase !== 'legislative_chancellor' ||
              prev.publicState.vetoRequested
            ) {
              return prev
            }
            const cid = prev.publicState.chancellorId
            if (!cid || cid === humanId) return prev
            const cards = prev.server.legislativeCards
            const role = prev.server.roles[cid]
            if (
              prev.publicState.vetoUnlocked &&
              role === 'liberal' &&
              cards.every((c) => c === 'fascist') &&
              Math.random() < 0.7
            ) {
              return applyDraft(prev, (d) => applyRequestVeto(d, cid)).next
            }
            let enactIdx = 0
            if (role === 'liberal') {
              const lIdx = cards.findIndex((c) => c === 'liberal')
              enactIdx = lIdx !== -1 ? lIdx : 0
            } else {
              const fIdx = cards.findIndex((c) => c === 'fascist')
              enactIdx = fIdx !== -1 ? fIdx : 0
            }
            return applyDraft(prev, (d) => applyChancellorEnact(d, cid, enactIdx)).next
          })
        })
      }
    } else if (pub.phase === 'policy_enacted' || pub.phase === 'chaos_enacted') {
      schedule(2400, () => {
        setFullState((prev) =>
          prev.publicState.phase === 'policy_enacted' ||
          prev.publicState.phase === 'chaos_enacted'
            ? applyDraft(prev, (d) => applyContinueAfterEnacted(d)).next
            : prev
        )
      })
    } else if (pub.phase === 'executive_power') {
      if (president && president.playerId !== humanId) {
        if (srv.investigatedResults[president.playerId]) {
          schedule(1000, () => {
            setFullState((prev) => {
              if (prev.publicState.phase !== 'executive_power') return prev
              const curPres = prev.publicState.players[prev.publicState.presidentIndex]
              if (!curPres || curPres.playerId === humanId) return prev
              return applyDraft(prev, (d) =>
                applyFinishInvestigate(d, curPres.playerId)
              ).next
            })
          })
        } else {
          schedule(1200, () => {
            setFullState((prev) => {
              if (prev.publicState.phase !== 'executive_power') return prev
              const curPres = prev.publicState.players[prev.publicState.presidentIndex]
              if (!curPres || curPres.playerId === humanId) return prev
              const power = prev.publicState.activePower
              if (power === 'policy_peek') {
                return applyDraft(prev, (d) =>
                  applyExecutivePower(d, curPres.playerId)
                ).next
              }
              const candidates = prev.publicState.players.filter(
                (p) =>
                  p.alive &&
                  p.playerId !== curPres.playerId &&
                  (power !== 'investigate_loyalty' ||
                    !prev.publicState.investigatedPlayerIds.includes(p.playerId))
              )
              if (candidates.length === 0) return prev
              const presRole = prev.server.roles[curPres.playerId]
              let target = candidates[Math.floor(Math.random() * candidates.length)]
              if (power === 'execution' && presRole !== 'liberal') {
                const libs = candidates.filter(
                  (c) => prev.server.roles[c.playerId] === 'liberal'
                )
                if (libs.length > 0) {
                  target = libs[Math.floor(Math.random() * libs.length)]
                }
              }
              return applyDraft(prev, (d) =>
                applyExecutivePower(d, curPres.playerId, target.playerId)
              ).next
            })
          })
        }
      }
    }

    return clearTimers
  }, [clearTimers, fullState, humanId])

  const secretState = useMemo(
    () => getSecretStateForPlayer(fullState, humanId),
    [fullState, humanId]
  )

  const eligibleChancellorIds = useMemo(
    () => getEligibleChancellors(fullState.publicState).map((p) => p.playerId),
    [fullState.publicState]
  )

  return {
    publicState: fullState.publicState,
    secretState,
    serverRoles: fullState.server.roles,
    eligibleChancellorIds,
    totalPlayers,
    loading: false,
    submitting,
    error,
    confirmRole,
    nominateChancellor,
    castVote,
    proceedFromVoteResults,
    presidentDiscard,
    chancellorEnact,
    requestVeto,
    respondVeto,
    continueAfterEnacted,
    useExecutivePower,
    finishInvestigate,
    resetMatch,
    forceExecutivePower,
    forceVictory,
  }
}
