import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth, type Profile } from '../context/AuthContext'
import { IS_DEBUG } from '../lib/debugMode'
import { supabase } from '../lib/supabase'
import type { Json, Tables } from '../types/database'

export type RoomRow = Tables<'rooms'>

export interface LobbyPlayer {
  id: string
  room_id: string
  player_id: string
  seat_index: number | null
  is_ready: boolean
  joined_at: string
  profile: Pick<Profile, 'id' | 'nickname' | 'tag' | 'avatar_id' | 'level'>
}

export interface LobbySettings {
  discussionSeconds: number
  challengeSeconds: number
  turnSeconds: number
  sfx: boolean
  narrator: boolean
}

const DEFAULT_SETTINGS: LobbySettings = {
  discussionSeconds: 60,
  challengeSeconds: 10,
  turnSeconds: 45,
  sfx: true,
  narrator: true,
}

export function parseLobbySettings(raw: Json | undefined): LobbySettings {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return DEFAULT_SETTINGS
  }
  const obj = raw as Record<string, unknown>
  return {
    discussionSeconds:
      typeof obj.discussionSeconds === 'number' ? obj.discussionSeconds : 60,
    challengeSeconds:
      typeof obj.challengeSeconds === 'number' ? obj.challengeSeconds : 10,
    turnSeconds: typeof obj.turnSeconds === 'number' ? obj.turnSeconds : 45,
    sfx: typeof obj.sfx === 'boolean' ? obj.sfx : true,
    narrator: typeof obj.narrator === 'boolean' ? obj.narrator : true,
  }
}

export function useLobbyRoom(rawCode: string | undefined) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const code = (rawCode ?? '').trim().toUpperCase()

  const [room, setRoom] = useState<RoomRow | null>(null)
  const [players, setPlayers] = useState<LobbyPlayer[]>([])
  const [onlineIds, setOnlineIds] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [reconnecting, setReconnecting] = useState(false)
  const [reconnectAttempt, setReconnectAttempt] = useState(1)

  const retryTimerRef = useRef<number | null>(null)
  const attemptRef = useRef(0)
  const broadcastChannelRef = useRef<ReturnType<typeof supabase.channel> | null>(null)

  const fetchRoom = useCallback(async (roomId: string) => {
    const { data } = await supabase
      .from('rooms')
      .select('*')
      .eq('id', roomId)
      .maybeSingle()
    if (data) setRoom(data)
  }, [])

  const fetchPlayers = useCallback(async (roomId: string) => {
    const { data: rpRows } = await supabase
      .from('room_players')
      .select('*')
      .eq('room_id', roomId)
      .order('joined_at', { ascending: true })

    if (!rpRows || rpRows.length === 0) {
      setPlayers([])
      return
    }

    const playerIds = rpRows.map((r) => r.player_id)
    const { data: profiles } = await supabase
      .from('profiles')
      .select('id, nickname, tag, avatar_id, level')
      .in('id', playerIds)

    const profileMap = new Map<string, LobbyPlayer['profile']>()
    for (const p of profiles ?? []) {
      profileMap.set(p.id, p)
    }

    const merged: LobbyPlayer[] = rpRows
      .map((rp) => {
        const prof = profileMap.get(rp.player_id)
        if (!prof) return null
        return {
          ...rp,
          profile: prof,
        }
      })
      .filter((item): item is LobbyPlayer => item !== null)

    setPlayers(merged)
  }, [])

  const loadInitial = useCallback(async () => {
    if (IS_DEBUG || !code || !user) return
    setLoading(true)
    setNotFound(false)

    const { data: roomRow, error } = await supabase
      .from('rooms')
      .select('*')
      .eq('code', code)
      .maybeSingle()

    if (error || !roomRow) {
      setRoom(null)
      setNotFound(true)
      setLoading(false)
      return
    }

    setRoom(roomRow)

    // Ensure current user is seated in room_players when waiting
    if (roomRow.status === 'waiting') {
      const isHost = roomRow.host_id === user.id
      await supabase.from('room_players').upsert(
        {
          room_id: roomRow.id,
          player_id: user.id,
          is_ready: isHost,
        },
        { onConflict: 'room_id,player_id', ignoreDuplicates: true }
      )
      void broadcastChannelRef.current?.send({
        type: 'broadcast',
        event: 'player_sync',
        payload: { playerId: user.id },
      })
    }

    await fetchPlayers(roomRow.id)
    setLoading(false)
  }, [code, fetchPlayers, user])

  useEffect(() => {
    loadInitial()
  }, [loadInitial])

  // Redirect all participants when room transitions to playing
  useEffect(() => {
    if (room && room.status === 'playing') {
      navigate(`/game/${room.game_type}/${room.id}`, { replace: true })
    }
  }, [navigate, room])

  // Realtime Postgres Changes + Presence + Reconnect Watchdog
  useEffect(() => {
    if (IS_DEBUG || !room?.id || !user) return

    const roomId = room.id
    let disposed = false

    const scheduleRetry = () => {
      if (disposed) return
      setReconnecting(true)
      attemptRef.current = Math.min(5, attemptRef.current + 1)
      setReconnectAttempt(attemptRef.current)

      if (attemptRef.current >= 5) return
      const delay = Math.min(8000, 1200 * attemptRef.current)
      if (retryTimerRef.current) window.clearTimeout(retryTimerRef.current)
      retryTimerRef.current = window.setTimeout(() => {
        if (!disposed) {
          fetchPlayers(roomId)
        }
      }, delay)
    }

    const pgChannel = supabase
      .channel(`lobby-db:${roomId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'rooms',
          filter: `id=eq.${roomId}`,
        },
        (payload) => {
          if (payload.eventType === 'DELETE') {
            navigate('/games', { replace: true })
            return
          }
          const updated = payload.new as RoomRow
          setRoom(updated)
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'room_players',
          filter: `room_id=eq.${roomId}`,
        },
        () => {
          fetchPlayers(roomId)
        }
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          attemptRef.current = 0
          setReconnecting(false)
          setReconnectAttempt(1)
          void fetchPlayers(roomId)
        } else if (
          status === 'CHANNEL_ERROR' ||
          status === 'TIMED_OUT' ||
          status === 'CLOSED'
        ) {
          scheduleRetry()
        }
      })

    const presenceChannel = supabase
      .channel(`lobby:${code}`, {
        config: { presence: { key: user.id } },
      })
      .on('presence', { event: 'sync' }, () => {
        const state = presenceChannel.presenceState()
        setOnlineIds(Object.keys(state))
      })
      .on('broadcast', { event: 'player_sync' }, () => {
        void fetchRoom(roomId)
        void fetchPlayers(roomId)
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          await presenceChannel.track({ online_at: new Date().toISOString() })
          await presenceChannel.send({
            type: 'broadcast',
            event: 'player_sync',
            payload: { playerId: user.id },
          })
        }
      })

    broadcastChannelRef.current = presenceChannel

    const handleOffline = () => scheduleRetry()
    const handleOnline = () => {
      attemptRef.current = 0
      setReconnecting(false)
      void fetchPlayers(roomId)
    }
    const handleFocus = () => {
      if (document.visibilityState === 'visible') {
        void fetchPlayers(roomId)
      }
    }

    window.addEventListener('offline', handleOffline)
    window.addEventListener('online', handleOnline)
    window.addEventListener('focus', handleFocus)
    document.addEventListener('visibilitychange', handleFocus)

    return () => {
      disposed = true
      broadcastChannelRef.current = null
      if (retryTimerRef.current) window.clearTimeout(retryTimerRef.current)
      window.removeEventListener('offline', handleOffline)
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('focus', handleFocus)
      document.removeEventListener('visibilitychange', handleFocus)
      void supabase.removeChannel(pgChannel)
      void supabase.removeChannel(presenceChannel)
    }
  }, [code, fetchPlayers, fetchRoom, navigate, room?.id, user])

  const isHost = Boolean(room && user && room.host_id === user.id)
  const settings = useMemo(() => parseLobbySettings(room?.settings), [room?.settings])

  const me = useMemo(
    () => players.find((p) => p.player_id === user?.id) ?? null,
    [players, user?.id]
  )

  const readyCount = useMemo(
    () =>
      players.filter((p) => p.is_ready || p.player_id === room?.host_id).length,
    [players, room?.host_id]
  )

  const minPlayers = room?.game_type === 'coup' ? 2 : 5
  const canStart =
    isHost && players.length >= minPlayers && readyCount === players.length

  const toggleReady = useCallback(async () => {
    if (!room || !user || !me || isHost) return
    await supabase
      .from('room_players')
      .update({ is_ready: !me.is_ready })
      .eq('room_id', room.id)
      .eq('player_id', user.id)
  }, [isHost, me, room, user])

  const updateGameType = useCallback(
    async (gameType: 'hitler' | 'coup') => {
      if (!room || !isHost || room.game_type === gameType) return
      const { data } = await supabase
        .from('rooms')
        .update({ game_type: gameType })
        .eq('id', room.id)
        .select('*')
        .single()
      if (data) setRoom(data)
    },
    [isHost, room]
  )

  const updateSettings = useCallback(
    async (next: LobbySettings) => {
      if (!room || !isHost) return
      const { data } = await supabase
        .from('rooms')
        .update({ settings: next as unknown as NonNullable<Json> })
        .eq('id', room.id)
        .select('*')
        .single()
      if (data) setRoom(data)
    },
    [isHost, room]
  )

  const kickPlayer = useCallback(
    async (playerId: string) => {
      if (!room || !isHost || playerId === user?.id) return
      await supabase
        .from('room_players')
        .delete()
        .eq('room_id', room.id)
        .eq('player_id', playerId)
    },
    [isHost, room, user?.id]
  )

  const transferHost = useCallback(
    async (newHostId: string) => {
      if (!room || !isHost || newHostId === user?.id) return
      await supabase
        .from('rooms')
        .update({ host_id: newHostId })
        .eq('id', room.id)
      await supabase
        .from('room_players')
        .update({ is_ready: true })
        .eq('room_id', room.id)
        .eq('player_id', newHostId)
    },
    [isHost, room, user?.id]
  )

  const leaveRoom = useCallback(async () => {
    if (!room || !user) return
    await supabase.rpc('leave_room_and_transfer_host', {
      p_room_id: room.id,
    })
    await broadcastChannelRef.current?.send({
      type: 'broadcast',
      event: 'player_sync',
      payload: { playerId: user.id },
    })
  }, [room, user])

  const startGame = useCallback(async () => {
    if (!room || !canStart) return
    if (room.game_type === 'coup') {
      const { error } = await supabase.functions.invoke('coup-action', {
        body: { command: 'start_game', roomId: room.id },
      })
      if (!error) return
    }
    await supabase
      .from('rooms')
      .update({ status: 'playing' })
      .eq('id', room.id)
  }, [canStart, room])

  return {
    room,
    players,
    onlineIds,
    settings,
    loading,
    notFound,
    isHost,
    me,
    readyCount,
    minPlayers,
    canStart,
    reconnecting,
    reconnectAttempt,
    toggleReady,
    updateGameType,
    updateSettings,
    kickPlayer,
    transferHost,
    leaveRoom,
    startGame,
  }
}
