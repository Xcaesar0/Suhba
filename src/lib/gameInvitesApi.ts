import { SUHBA_GAMES } from './gamesCatalog'
import { supabase } from './supabase'

export interface IncomingGameInvite {
  id: string
  roomId: string
  roomCode: string
  gameType: 'coup' | 'hitler'
  senderId: string
  senderNickname: string
  senderTag: string
  senderAvatarId: string
  playerCount: number
  maxPlayers: number
  expiresAt: string
}

export interface InviteableFriend {
  id: string
  nickname: string
  tag: string
  avatarId: string
  online: boolean
  inAnotherRoom?: boolean
  inThisRoom?: boolean
  alreadyInvited?: boolean
}

export const DEBUG_MOCK_INVITE_FRIENDS: InviteableFriend[] = [
  {
    id: 'debug-friend-khaled',
    nickname: 'خالد المنصور',
    tag: '#SUH-4821',
    avatarId: 'default',
    online: true,
  },
  {
    id: 'debug-friend-noura',
    nickname: 'نورة السالم',
    tag: '#SUH-3190',
    avatarId: 'default',
    online: true,
    alreadyInvited: true,
  },
  {
    id: 'debug-friend-faisal',
    nickname: 'فيصل الحربي',
    tag: '#SUH-7742',
    avatarId: 'default',
    online: true,
    inAnotherRoom: true,
  },
  {
    id: 'debug-friend-omar',
    nickname: 'عمر الدوسري',
    tag: '#SUH-5518',
    avatarId: 'default',
    online: false,
    inThisRoom: true,
  },
]

export function createDebugIncomingInvite(roomCode = '964301'): IncomingGameInvite {
  return {
    id: `debug-invite-${Date.now()}`,
    roomId: 'debug-room',
    roomCode,
    gameType: 'coup',
    senderId: 'debug-friend-khaled',
    senderNickname: 'خالد المنصور',
    senderTag: '#SUH-4821',
    senderAvatarId: 'default',
    playerCount: 3,
    maxPlayers: 6,
    expiresAt: new Date(Date.now() + 60_000).toISOString(),
  }
}

export async function sendGameInvite(params: {
  roomId: string
  roomCode: string
  gameType: 'coup' | 'hitler'
  senderId: string
  receiverId: string
}): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const expiresAt = new Date(Date.now() + 60_000).toISOString()
  const { data, error } = await supabase
    .from('game_invites')
    .insert({
      room_id: params.roomId,
      room_code: params.roomCode,
      game_type: params.gameType,
      sender_id: params.senderId,
      receiver_id: params.receiverId,
      status: 'pending',
      expires_at: expiresAt,
    })
    .select('id')
    .single()

  if (error || !data) {
    return { ok: false, error: error?.message ?? 'تعذر إرسال الدعوة.' }
  }

  const gameLabel = params.gameType === 'coup' ? 'انقلاب' : 'هتلر السري'
  void supabase.functions.invoke('send-push', {
    body: {
      category: 'game_invite',
      targetUserId: params.receiverId,
      title: `دعوة للعب ${gameLabel}`,
      body: `يدعوك صديق للانضمام إلى غرفة ${gameLabel} (${params.roomCode})`,
      url: `/?invite=${data.id}&room=${params.roomCode}`,
      tag: `game-invite-${params.roomCode}`,
    },
  })

  return { ok: true, id: data.id }
}

export async function fetchPendingSentInviteReceiverIds(
  roomId: string,
  senderId: string
): Promise<string[]> {
  const nowIso = new Date().toISOString()
  const { data, error } = await supabase
    .from('game_invites')
    .select('receiver_id')
    .eq('room_id', roomId)
    .eq('sender_id', senderId)
    .eq('status', 'pending')
    .gt('expires_at', nowIso)

  if (error || !data) return []
  return Array.from(new Set(data.map((r) => r.receiver_id)))
}

export async function fetchGameInviteById(
  inviteId: string
): Promise<IncomingGameInvite | null> {
  const nowIso = new Date().toISOString()
  const { data: invite, error } = await supabase
    .from('game_invites')
    .select('*')
    .eq('id', inviteId)
    .eq('status', 'pending')
    .gt('expires_at', nowIso)
    .maybeSingle()

  if (error || !invite) return null

  const [{ data: room }, { data: sender }, { count }] = await Promise.all([
    supabase
      .from('rooms')
      .select('id, status')
      .eq('id', invite.room_id)
      .maybeSingle(),
    supabase
      .from('profiles')
      .select('id, nickname, tag, avatar_id')
      .eq('id', invite.sender_id)
      .maybeSingle(),
    supabase
      .from('room_players')
      .select('id', { count: 'exact', head: true })
      .eq('room_id', invite.room_id),
  ])

  if (!room || room.status !== 'waiting') return null

  const gameType = invite.game_type === 'hitler' ? 'hitler' : 'coup'
  const gameMeta = SUHBA_GAMES.find((g) => g.id === gameType)

  return {
    id: invite.id,
    roomId: invite.room_id,
    roomCode: invite.room_code,
    gameType,
    senderId: invite.sender_id,
    senderNickname: sender?.nickname ?? 'صديق في صُحْبَة',
    senderTag: sender?.tag ?? '#SUH-0000',
    senderAvatarId: sender?.avatar_id ?? 'default',
    playerCount: count ?? 1,
    maxPlayers: gameMeta?.maxPlayers ?? (gameType === 'coup' ? 8 : 10),
    expiresAt: invite.expires_at,
  }
}

export async function fetchLatestPendingGameInvite(
  userId: string
): Promise<IncomingGameInvite | null> {
  const nowIso = new Date().toISOString()
  const { data: invite, error } = await supabase
    .from('game_invites')
    .select('*')
    .eq('receiver_id', userId)
    .eq('status', 'pending')
    .gt('expires_at', nowIso)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (error || !invite) return null

  const [{ data: sender }, { count }] = await Promise.all([
    supabase
      .from('profiles')
      .select('id, nickname, tag, avatar_id')
      .eq('id', invite.sender_id)
      .maybeSingle(),
    supabase
      .from('room_players')
      .select('id', { count: 'exact', head: true })
      .eq('room_id', invite.room_id),
  ])

  const gameType = invite.game_type === 'hitler' ? 'hitler' : 'coup'
  const gameMeta = SUHBA_GAMES.find((g) => g.id === gameType)

  return {
    id: invite.id,
    roomId: invite.room_id,
    roomCode: invite.room_code,
    gameType,
    senderId: invite.sender_id,
    senderNickname: sender?.nickname ?? 'صديق في صُحْبَة',
    senderTag: sender?.tag ?? '#SUH-0000',
    senderAvatarId: sender?.avatar_id ?? 'default',
    playerCount: count ?? 1,
    maxPlayers: gameMeta?.maxPlayers ?? (gameType === 'coup' ? 8 : 10),
    expiresAt: invite.expires_at,
  }
}

export async function respondToGameInvite(
  inviteId: string,
  status: 'accepted' | 'declined' | 'expired'
): Promise<void> {
  await supabase
    .from('game_invites')
    .update({ status })
    .eq('id', inviteId)
}
