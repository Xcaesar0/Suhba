import { useCallback, useEffect, useRef, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import type {
  CoupActionType,
  CoupPublicState,
  CoupRole,
  CoupSecretState,
} from '../lib/coupEngine'
import { supabase } from '../lib/supabase'

export function useCoupGame(matchOrRoomId: string | undefined) {
  const { user } = useAuth()
  const [matchId, setMatchId] = useState<string | null>(null)
  const [publicState, setPublicState] = useState<CoupPublicState | null>(null)
  const [secretState, setSecretState] = useState<CoupSecretState>({ hand: [] })
  const [onlineIds, setOnlineIds] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [actionBusy, setActionBusy] = useState(false)
  const [reconnecting, setReconnecting] = useState(false)
  const [reconnectAttempt, setReconnectAttempt] = useState(1)
  const retryTimerRef = useRef<number | null>(null)

  const loadMatch = useCallback(async () => {
    if (!matchOrRoomId || !user) return
    setLoading(true)
    setError(null)

    let { data: matchRow } = await supabase
      .from('game_matches')
      .select('*')
      .or(`id.eq.${matchOrRoomId},room_id.eq.${matchOrRoomId}`)
      .maybeSingle()

    if (!matchRow) {
      // Check if caller is host of the room and needs to initialize the match
      const { data: room } = await supabase
        .from('rooms')
        .select('*')
        .eq('id', matchOrRoomId)
        .maybeSingle()

      if (room && room.host_id === user.id) {
        const { data: fnData, error: fnErr } = await supabase.functions.invoke(
          'coup-action',
          { body: { command: 'start_game', roomId: room.id } }
        )
        if (fnErr) {
          setError('تعذر بدء جولة انقلاب.')
          setLoading(false)
          return
        }
        matchRow = fnData?.match ?? null
      }
    }

    if (!matchRow) {
      setError('لم يتم العثور على المباراة.')
      setLoading(false)
      return
    }

    setMatchId(matchRow.id)
    setPublicState(matchRow.public_state as unknown as CoupPublicState)

    const { data: secretRow } = await supabase
      .from('game_secrets')
      .select('*')
      .eq('match_id', matchRow.id)
      .eq('player_id', user.id)
      .maybeSingle()

    if (secretRow?.secret_state) {
      setSecretState(secretRow.secret_state as unknown as CoupSecretState)
    }

    setLoading(false)
  }, [matchOrRoomId, user])

  useEffect(() => {
    void loadMatch()
  }, [loadMatch])

  useEffect(() => {
    if (!matchId || !user) return

    const channel = supabase
      .channel(`coup:${matchId}`, {
        config: { presence: { key: user.id } },
      })
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'game_matches',
          filter: `id=eq.${matchId}`,
        },
        (payload) => {
          const next = payload.new as { public_state?: CoupPublicState }
          if (next?.public_state) {
            setPublicState(next.public_state)
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'game_secrets',
          filter: `match_id=eq.${matchId}`,
        },
        (payload) => {
          const row = payload.new as {
            player_id?: string
            secret_state?: CoupSecretState
          }
          if (row?.player_id === user.id && row.secret_state) {
            setSecretState(row.secret_state)
          }
        }
      )
      .on('presence', { event: 'sync' }, () => {
        const state = channel.presenceState()
        setOnlineIds(Object.keys(state))
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          setReconnecting(false)
          setReconnectAttempt(1)
          if (retryTimerRef.current) {
            window.clearTimeout(retryTimerRef.current)
            retryTimerRef.current = null
          }
          await channel.track({ online_at: new Date().toISOString() })
        } else if (
          status === 'CHANNEL_ERROR' ||
          status === 'TIMED_OUT' ||
          status === 'CLOSED'
        ) {
          setReconnecting(true)
          setReconnectAttempt((prev) => Math.min(5, prev + 1))
        }
      })

    const onOffline = () => setReconnecting(true)
    const onOnline = () => {
      setReconnecting(false)
      void loadMatch()
    }
    window.addEventListener('offline', onOffline)
    window.addEventListener('online', onOnline)

    return () => {
      window.removeEventListener('offline', onOffline)
      window.removeEventListener('online', onOnline)
      if (retryTimerRef.current) window.clearTimeout(retryTimerRef.current)
      void supabase.removeChannel(channel)
    }
  }, [loadMatch, matchId, user])

  const invokeCommand = useCallback(
    async (command: string, extra: Record<string, unknown> = {}) => {
      if (!matchId) return { ok: false, error: 'المباراة غير جاهزة.' }
      setActionBusy(true)
      try {
        const { data, error: fnErr } = await supabase.functions.invoke('coup-action', {
          body: { command, matchId, ...extra },
        })
        if (fnErr || data?.error) {
          return { ok: false, error: data?.error ?? fnErr?.message ?? 'تعذر تنفيذ الأمر.' }
        }
        if (data?.publicState) {
          setPublicState(data.publicState as CoupPublicState)
        }
        return { ok: true }
      } finally {
        setActionBusy(false)
      }
    },
    [matchId]
  )

  return {
    matchId,
    publicState,
    secretState,
    onlineIds,
    loading,
    error,
    actionBusy,
    reconnecting,
    reconnectAttempt,
    confirmDeal: () => invokeCommand('confirm_deal'),
    declareAction: (actionType: CoupActionType, targetId?: string) =>
      invokeCommand('declare_action', { actionType, targetId }),
    pass: () => invokeCommand('pass'),
    block: (role: CoupRole) => invokeCommand('block', { role }),
    challenge: () => invokeCommand('challenge'),
    loseInfluence: (cardIndex: number) => invokeCommand('lose_influence', { cardIndex }),
    exchangeSelect: (keepIndices: number[]) =>
      invokeCommand('exchange_select', { keepIndices }),
  }
}
