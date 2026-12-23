import type { RealtimeChannel } from '@supabase/supabase-js';
import { supabase, isSupabaseConfigured } from './supabase';

export interface SocialProfile {
  id: string;
  display_name: string;
  avatar_url: string | null;
  friend_code: string | null;
  is_guest: boolean;
  games_played: number;
  wins: number;
  last_seen_at: string | null;
}

export interface FriendRecord {
  friendshipId: string;
  profile: SocialProfile;
  status: 'online' | 'in_room' | 'offline';
}

export interface FriendRequestRecord {
  friendshipId: string;
  profile: SocialProfile;
  direction: 'incoming' | 'outgoing';
}

export interface FriendshipStatusResult {
  friendshipId: string | null;
  state: 'add' | 'sent' | 'incoming' | 'friend';
}

function deriveStatus(lastSeenAt: string | null): 'online' | 'offline' {
  if (!lastSeenAt) return 'offline';
  const diffMs = Date.now() - new Date(lastSeenAt).getTime();
  return diffMs < 5 * 60 * 1000 ? 'online' : 'offline';
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function findProfileByFriendCode(
  codeOrId: string,
): Promise<{ profile: SocialProfile | null; error: string | null }> {
  if (!isSupabaseConfigured || !supabase) {
    return { profile: null, error: 'Supabase is not configured.' };
  }

  const trimmed = codeOrId.trim();
  if (!trimmed) return { profile: null, error: 'أدخل رقم المعرّف أولاً' };

  const query = supabase
    .from('profiles')
    .select('id, display_name, avatar_url, friend_code, is_guest, games_played, wins, last_seen_at')
    .eq('is_guest', false);

  const { data, error } = UUID_REGEX.test(trimmed)
    ? await query.eq('id', trimmed).maybeSingle()
    : await query.eq('friend_code', trimmed.replace(/\D/g, '')).maybeSingle();

  if (error) return { profile: null, error: error.message };
  if (!data) return { profile: null, error: 'لم يتم العثور على لاعب بهذا المعرّف' };

  return { profile: data as SocialProfile, error: null };
}

export async function getFriendshipStatus(
  currentUserId: string,
  targetUserId: string,
): Promise<FriendshipStatusResult> {
  if (!isSupabaseConfigured || !supabase || currentUserId === targetUserId) {
    return { friendshipId: null, state: 'add' };
  }

  const { data } = await supabase
    .from('friendships')
    .select('id, requester_id, addressee_id, status')
    .or(
      `and(requester_id.eq.${currentUserId},addressee_id.eq.${targetUserId}),and(requester_id.eq.${targetUserId},addressee_id.eq.${currentUserId})`,
    )
    .maybeSingle();

  if (!data) return { friendshipId: null, state: 'add' };
  if (data.status === 'accepted') return { friendshipId: data.id, state: 'friend' };
  if (data.requester_id === currentUserId) return { friendshipId: data.id, state: 'sent' };
  return { friendshipId: data.id, state: 'incoming' };
}

export async function sendFriendRequest(
  targetUserId: string,
): Promise<{ friendshipId: string | null; ok: boolean; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { friendshipId: null, ok: true };
  }

  const { data: authData } = await supabase.auth.getUser();
  const me = authData.user?.id;
  if (!me) return { friendshipId: null, ok: false, error: 'يجب تسجيل الدخول أولاً' };
  if (me === targetUserId) {
    return { friendshipId: null, ok: false, error: 'لا يمكنك إضافة نفسك' };
  }

  const { data, error } = await supabase
    .from('friendships')
    .insert({
      requester_id: me,
      addressee_id: targetUserId,
      status: 'pending',
    })
    .select('id')
    .single();

  if (error) {
    return { friendshipId: null, ok: false, error: error.message };
  }

  // Fire-and-forget background Web Push notification (never blocks friend request)
  void supabase.functions
    .invoke('send-push', {
      body: {
        userId: targetUserId,
        title: 'طلب صداقة جديد',
        body: 'وصلك طلب صداقة جديد في صحبة',
        url: '/profile/friends',
        tag: 'suhbav1-friend-request',
        type: 'invite',
      },
    })
    .catch(() => {
      // ignore push delivery errors
    });

  return { friendshipId: data?.id ?? null, ok: true };
}

export async function respondToFriendRequest(
  friendshipId: string,
  accept: boolean,
): Promise<{ ok: boolean; error?: string }> {
  if (!isSupabaseConfigured || !supabase) return { ok: true };

  if (accept) {
    const { error } = await supabase
      .from('friendships')
      .update({ status: 'accepted' })
      .eq('id', friendshipId);
    return error ? { ok: false, error: error.message } : { ok: true };
  }

  const { error } = await supabase
    .from('friendships')
    .delete()
    .eq('id', friendshipId);
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function removeFriend(
  friendshipId: string,
): Promise<{ ok: boolean; error?: string }> {
  if (!isSupabaseConfigured || !supabase) return { ok: true };

  const { error } = await supabase
    .from('friendships')
    .delete()
    .eq('id', friendshipId);

  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function fetchFriendsAndRequests(userId: string): Promise<{
  friends: FriendRecord[];
  incomingRequests: FriendRequestRecord[];
  outgoingRequests: FriendRequestRecord[];
}> {
  if (!isSupabaseConfigured || !supabase || !userId) {
    return { friends: [], incomingRequests: [], outgoingRequests: [] };
  }

  const { data: rows } = await supabase
    .from('friendships')
    .select('id, requester_id, addressee_id, status')
    .or(`requester_id.eq.${userId},addressee_id.eq.${userId}`);

  if (!rows || rows.length === 0) {
    return { friends: [], incomingRequests: [], outgoingRequests: [] };
  }

  const otherIds = Array.from(
    new Set(
      rows.map((r) => (r.requester_id === userId ? r.addressee_id : r.requester_id)),
    ),
  );

  const { data: profiles } = await supabase
    .from('profiles')
    .select('id, display_name, avatar_url, friend_code, is_guest, games_played, wins, last_seen_at')
    .in('id', otherIds);

  const profileMap = new Map<string, SocialProfile>(
    ((profiles as SocialProfile[]) ?? []).map((p) => [p.id, p]),
  );

  const friends: FriendRecord[] = [];
  const incomingRequests: FriendRequestRecord[] = [];
  const outgoingRequests: FriendRequestRecord[] = [];

  for (const row of rows) {
    const otherId = row.requester_id === userId ? row.addressee_id : row.requester_id;
    const prof = profileMap.get(otherId);
    if (!prof) continue;

    if (row.status === 'accepted') {
      friends.push({
        friendshipId: row.id,
        profile: prof,
        status: deriveStatus(prof.last_seen_at),
      });
    } else if (row.addressee_id === userId) {
      incomingRequests.push({
        friendshipId: row.id,
        profile: prof,
        direction: 'incoming',
      });
    } else {
      outgoingRequests.push({
        friendshipId: row.id,
        profile: prof,
        direction: 'outgoing',
      });
    }
  }

  return { friends, incomingRequests, outgoingRequests };
}

let subSeq = 0;

export function subscribeToFriendships(
  userId: string,
  onChange: () => void,
): () => void {
  if (!isSupabaseConfigured || !supabase || !userId) return () => {};

  const topic = `suhbav1_friendships_${userId}_${++subSeq}`;
  const channel: RealtimeChannel = supabase
    .channel(topic)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'friendships',
        filter: `requester_id=eq.${userId}`,
      },
      onChange,
    )
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'friendships',
        filter: `addressee_id=eq.${userId}`,
      },
      onChange,
    )
    .subscribe();

  return () => {
    void supabase?.removeChannel(channel);
  };
}

// ============================================================================
// In-App Friend Room Invites (public.room_invites)
// ============================================================================
export interface RoomInviteRecord {
  id: string;
  room_id: string;
  room_code: string;
  inviter_id: string;
  invitee_id: string;
  game_id: string;
  category_name: string | null;
  player_count: number;
  status: 'pending' | 'accepted' | 'declined' | 'expired';
  created_at: string;
  expires_at: string;
}

export async function sendRoomInvite(params: {
  roomId: string;
  roomCode: string;
  inviteeId: string;
  gameId?: string;
  categoryName?: string | null;
  playerCount?: number;
}): Promise<{ inviteId: string | null; ok: boolean; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { inviteId: 'preview-invite', ok: true };
  }

  const { data: authData } = await supabase.auth.getUser();
  const inviterId = authData.user?.id;
  if (!inviterId) {
    return { inviteId: null, ok: false, error: 'يجب تسجيل الدخول أولاً' };
  }
  if (authData.user?.is_anonymous) {
    return { inviteId: null, ok: false, error: 'اربط حسابك بـ Google لإرسال الدعوات' };
  }

  const { data, error } = await supabase
    .from('room_invites')
    .insert({
      room_id: params.roomId,
      room_code: params.roomCode.replace(/\D/g, '').slice(0, 6),
      inviter_id: inviterId,
      invitee_id: params.inviteeId,
      game_id: params.gameId ?? 'spy',
      category_name: params.categoryName ?? 'عشوائي',
      player_count: Math.max(1, params.playerCount ?? 1),
      status: 'pending',
    })
    .select('id')
    .single();

  if (error) {
    return { inviteId: null, ok: false, error: error.message };
  }

  // Best-effort background push notification (never blocks in-app invite)
  void supabase.functions
    .invoke('send-push', {
      body: {
        userId: params.inviteeId,
        title: 'دعوة إلى غرفة',
        body: 'صديقك يدعوك للعب الجاسوس الآن!',
        url: `/?join=${params.roomCode.replace(/\D/g, '').slice(0, 6)}`,
        type: 'invite',
      },
    })
    .catch(() => {
      // ignore push errors
    });

  return { inviteId: (data as { id: string }).id, ok: true };
}

export async function respondToRoomInvite(
  inviteId: string,
  status: 'accepted' | 'declined',
): Promise<{ ok: boolean; error?: string }> {
  if (!isSupabaseConfigured || !supabase) return { ok: true };
  if (inviteId === 'preview-invite') return { ok: true };

  const { error } = await supabase
    .from('room_invites')
    .update({ status })
    .eq('id', inviteId);

  return error ? { ok: false, error: error.message } : { ok: true };
}

export function subscribeToIncomingRoomInvites(
  userId: string,
  onInvite: (invite: RoomInviteRecord) => void,
): () => void {
  if (!isSupabaseConfigured || !supabase || !userId) {
    return () => {};
  }

  const topic = `suhbav1_room_invites_${userId}_${++subSeq}`;
  const channel: RealtimeChannel = supabase
    .channel(topic)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'room_invites',
        filter: `invitee_id=eq.${userId}`,
      },
      (payload) => {
        const row = payload.new as RoomInviteRecord | null;
        if (!row || row.status !== 'pending') return;
        const expiresAtMs = new Date(row.expires_at).getTime();
        if (Number.isFinite(expiresAtMs) && expiresAtMs <= Date.now()) return;
        onInvite(row);
      },
    )
    .subscribe();

  return () => {
    void supabase?.removeChannel(channel);
  };
}
