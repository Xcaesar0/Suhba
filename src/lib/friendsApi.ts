import { supabase } from './supabase'
import type { Profile } from '../context/AuthContext'

export interface FriendRecord {
  friendshipId: string
  profile: Profile
}

export interface PendingRequestRecord {
  friendshipId: string
  requester: Profile
}

export async function fetchFriendsAndRequests(userId: string): Promise<{
  friends: FriendRecord[]
  incomingRequests: PendingRequestRecord[]
}> {
  const { data: rows, error } = await supabase
    .from('friendships')
    .select('id, requester_id, addressee_id, status')
    .or(`requester_id.eq.${userId},addressee_id.eq.${userId}`)

  if (error || !rows || rows.length === 0) {
    return { friends: [], incomingRequests: [] }
  }

  const otherIds = Array.from(
    new Set(
      rows.map((r) => (r.requester_id === userId ? r.addressee_id : r.requester_id))
    )
  )

  const { data: profiles } = await supabase
    .from('profiles')
    .select('*')
    .in('id', otherIds)

  const profileMap = new Map<string, Profile>()
  for (const p of profiles ?? []) {
    profileMap.set(p.id, p)
  }

  const friends: FriendRecord[] = []
  const incomingRequests: PendingRequestRecord[] = []

  for (const row of rows) {
    if (row.status === 'accepted') {
      const friendId =
        row.requester_id === userId ? row.addressee_id : row.requester_id
      const prof = profileMap.get(friendId)
      if (prof) {
        friends.push({ friendshipId: row.id, profile: prof })
      }
    } else if (row.status === 'pending' && row.addressee_id === userId) {
      const prof = profileMap.get(row.requester_id)
      if (prof) {
        incomingRequests.push({ friendshipId: row.id, requester: prof })
      }
    }
  }

  return { friends, incomingRequests }
}

export async function sendFriendRequestByTag(
  requesterId: string,
  rawTag: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  const normalized = rawTag.trim().toUpperCase()
  const tag = normalized.startsWith('#') ? normalized : `#${normalized}`

  if (!/^#SUH-[A-Z0-9]{4}$/.test(tag)) {
    return { ok: false, error: 'صيغة الوسم غير صحيحة. مثال: #SUH-1234' }
  }

  const { data: target, error: lookupError } = await supabase
    .from('profiles')
    .select('id')
    .eq('tag', tag)
    .maybeSingle()

  if (lookupError || !target) {
    return { ok: false, error: 'لم يتم العثور على لاعب بهذا الوسم.' }
  }

  if (target.id === requesterId) {
    return { ok: false, error: 'لا يمكنك إضافة نفسك.' }
  }

  const { error: insertError } = await supabase.from('friendships').insert({
    requester_id: requesterId,
    addressee_id: target.id,
    status: 'pending',
  })

  if (insertError) {
    if (insertError.code === '23505') {
      return { ok: false, error: 'يوجد طلب صداقة أو صداقة قائمة بالفعل.' }
    }
    return { ok: false, error: insertError.message }
  }

  // Fire-and-forget Web Push notification to recipient
  void supabase.functions.invoke('send-push', {
    body: {
      category: 'friend_request',
      targetUserId: target.id,
      title: 'طلب صداقة جديد',
      body: 'أرسل لك لاعب في صُحْبَة طلب صداقة جديد!',
      url: '/friends?tab=requests',
      tag: `friend-request-${requesterId}`,
    },
  })

  return { ok: true }
}

export async function acceptFriendRequest(friendshipId: string) {
  return supabase
    .from('friendships')
    .update({ status: 'accepted' })
    .eq('id', friendshipId)
}

export async function removeFriendship(friendshipId: string) {
  return supabase.from('friendships').delete().eq('id', friendshipId)
}
