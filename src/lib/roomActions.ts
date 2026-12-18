import { SUHBA_GAMES } from './gamesCatalog'
import { supabase } from './supabase'

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

export function generateRoomCode(): string {
  let code = ''
  for (let i = 0; i < 6; i += 1) {
    code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]
  }
  return code
}

export async function createRoom(
  hostId: string,
  gameType: 'hitler' | 'coup'
): Promise<{ ok: true; code: string } | { ok: false; error: string }> {
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const code = generateRoomCode()
    const { data: room, error } = await supabase
      .from('rooms')
      .insert({
        code,
        host_id: hostId,
        game_type: gameType,
        status: 'waiting',
        settings: { sfx: true },
      })
      .select('id, code')
      .single()

    if (!error && room) {
      const { error: playerError } = await supabase
        .from('room_players')
        .upsert(
          {
            room_id: room.id,
            player_id: hostId,
            seat_index: 0,
            is_ready: true,
          },
          { onConflict: 'room_id,player_id' }
        )

      if (playerError) {
        return { ok: false, error: playerError.message }
      }
      return { ok: true, code: room.code }
    }

    if (error?.code !== '23505') {
      return { ok: false, error: error?.message ?? 'تعذر إنشاء الغرفة.' }
    }
  }

  return { ok: false, error: 'تعذر توليد رمز غرفة فريد. حاول مرة أخرى.' }
}

export async function joinRoomByCode(
  playerId: string,
  rawCode: string
): Promise<{ ok: true; code: string } | { ok: false; error: string }> {
  const code = rawCode.trim().toUpperCase()
  const invalidMsg = 'رمز الغرفة غير صحيح أو الغرفة ممتلئة / بدأت الجولة بالفعل.'

  if (!/^[A-Z0-9]{6}$/.test(code)) {
    return { ok: false, error: invalidMsg }
  }

  const { data: room, error } = await supabase
    .from('rooms')
    .select('id, code, game_type, status')
    .eq('code', code)
    .maybeSingle()

  if (error || !room || room.status !== 'waiting') {
    return { ok: false, error: invalidMsg }
  }

  const { count } = await supabase
    .from('room_players')
    .select('id', { count: 'exact', head: true })
    .eq('room_id', room.id)

  const gameMeta = SUHBA_GAMES.find((g) => g.id === room.game_type)
  const maxPlayers = gameMeta?.maxPlayers ?? 10

  if ((count ?? 0) >= maxPlayers) {
    return { ok: false, error: invalidMsg }
  }

  const { error: joinError } = await supabase
    .from('room_players')
    .upsert(
      {
        room_id: room.id,
        player_id: playerId,
        is_ready: false,
      },
      { onConflict: 'room_id,player_id' }
    )

  if (joinError) {
    return { ok: false, error: invalidMsg }
  }

  return { ok: true, code: room.code }
}
