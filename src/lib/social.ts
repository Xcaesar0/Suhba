import type { RealtimeChannel } from '@supabase/supabase-js';
import { supabase, isSupabaseConfigured } from './supabase';

export function getGameDisplayName(gameId?: string | null): string {
  if (gameId === 'coup') return 'الانقلاب';
  if (gameId === 'secret-hitler') return 'هتلر السري';
  return 'الجاسوس';
}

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

  // Fire-and-forget background Web Push notification (only after row exists)
  if (data?.id) {
    void supabase.functions
      .invoke('send-push', {
        body: {
          type: 'friend_request',
          friendshipId: data.id,
        },
      })
      .catch(() => {
        // ignore push delivery errors
      });
  }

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
  read_at?: string | null;
}

export type FriendLobbyStatus = 'in_this_room' | 'in_other_room' | 'online' | 'offline';

export interface FriendLobbyPresence {
  friend_id: string;
  lobby_status: FriendLobbyStatus;
  has_pending_invite: boolean;
}

const LAST_SEEN_THROTTLE_MS = 2 * 60 * 1000;
let lastSeenPingAt = 0;

export async function touchProfileLastSeen(userId: string): Promise<void> {
  if (!isSupabaseConfigured || !supabase || !userId) return;
  const now = Date.now();
  if (now - lastSeenPingAt < LAST_SEEN_THROTTLE_MS) return;
  lastSeenPingAt = now;
  try {
    await supabase
      .from('profiles')
      .update({ last_seen_at: new Date(now).toISOString() })
      .eq('id', userId);
  } catch {
    // ignore non-fatal heartbeat failures
  }
}

export async function fetchFriendsLobbyPresence(
  currentRoomId?: string | null,
): Promise<Map<string, FriendLobbyPresence>> {
  const map = new Map<string, FriendLobbyPresence>();
  if (!isSupabaseConfigured || !supabase) return map;

  const { data, error } = await supabase.rpc('get_friends_lobby_presence', {
    p_current_room_id: currentRoomId ?? null,
  });

  if (error || !Array.isArray(data)) return map;
  for (const row of data as FriendLobbyPresence[]) {
    map.set(row.friend_id, row);
  }
  return map;
}

export function subscribeToRoomInviteSheetSync(
  roomId: string,
  onChange: () => void,
): () => void {
  if (!isSupabaseConfigured || !supabase || !roomId) return () => {};

  const topic = `suhbav1_invite_sheet_${roomId}_${++subSeq}`;
  const channel: RealtimeChannel = supabase
    .channel(topic)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'room_players',
        filter: `room_id=eq.${roomId}`,
      },
      onChange,
    )
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'room_invites',
        filter: `room_id=eq.${roomId}`,
      },
      onChange,
    )
    .subscribe();

  return () => {
    void supabase?.removeChannel(channel);
  };
}

export async function sendRoomInvite(params: {
  roomId: string;
  roomCode: string;
  inviteeId: string;
  gameId?: string;
  categoryName?: string | null;
  playerCount?: number;
}): Promise<{ inviteId: string | null; ok: boolean; alreadyInvited?: boolean; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { inviteId: null, ok: true };
  }

  const { data, error } = await supabase.rpc('send_room_invite', {
    p_room_id: params.roomId,
    p_invitee_id: params.inviteeId,
    p_game_id: params.gameId ?? 'spy',
    p_category_name: params.categoryName ?? 'عشوائي',
    p_player_count: Math.max(1, params.playerCount ?? 1),
  });

  if (error) {
    return { inviteId: null, ok: false, error: error.message };
  }

  const res = data as { ok?: boolean; already_invited?: boolean; invite_id?: string | null } | null;
  const alreadyInvited = Boolean(res?.already_invited);
  const realInviteId = typeof res?.invite_id === 'string' && res.invite_id.trim() ? res.invite_id : null;

  // Best-effort background push notification (only for fresh persisted invites)
  if (!alreadyInvited && realInviteId) {
    void supabase.functions
      .invoke('send-push', {
        body: {
          type: 'room_invite',
          inviteId: realInviteId,
        },
      })
      .catch(() => {
        // ignore push errors
      });
  }

  return {
    inviteId: realInviteId,
    ok: true,
    alreadyInvited,
  };
}

export async function respondToRoomInvite(
  inviteId: string,
  status: 'accepted' | 'declined',
): Promise<{ ok: boolean; error?: string }> {
  if (!isSupabaseConfigured || !supabase) return { ok: true };
  if (!inviteId) return { ok: false, error: 'معرّف الدعوة غير صالح' };

  const { error } = await supabase
    .from('room_invites')
    .update({ status, read_at: new Date().toISOString() })
    .eq('id', inviteId);

  return error ? { ok: false, error: error.message } : { ok: true };
}

// ============================================================================
// Persistent Unified Notifications History
// ============================================================================
export const NOTIF_READ_IDS_KEY = 'suhbav1_notif_read_ids';

export interface UnifiedNotificationItem {
  id: string;
  rawId: string;
  kind: 'room_invite' | 'friend_request' | 'friend_accepted' | 'update';
  title: string;
  subtitle: string;
  timestamp: string;
  isRead: boolean;
  isActionable: boolean;
  roomCode?: string;
  inviteStatus?: 'pending' | 'accepted' | 'declined' | 'expired';
  avatarUrl?: string | null;
  initial: string;
}

function readLocalNotifReadIds(): Set<string> {
  try {
    const raw = localStorage.getItem(NOTIF_READ_IDS_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? new Set(parsed.filter((v): v is string => typeof v === 'string')) : new Set();
  } catch {
    return new Set();
  }
}

function saveLocalNotifReadIds(ids: Set<string>): void {
  try {
    const trimmed = Array.from(ids).slice(-200);
    localStorage.setItem(NOTIF_READ_IDS_KEY, JSON.stringify(trimmed));
  } catch {
    // ignore storage errors
  }
}

export function formatRelativeArabicTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return 'الآن';
  if (diffMin < 60) return `منذ ${diffMin} د`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `منذ ${diffHr} س`;
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays === 1) return 'أمس';
  if (diffDays === 2) return 'قبل يومين';
  if (diffDays <= 10) return `قبل ${diffDays} أيام`;
  return `قبل ${diffDays} يوماً`;
}

export function isSameLocalDay(iso: string): boolean {
  const d = new Date(iso);
  const now = new Date();
  return (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  );
}

export function formatRoomCodeSpaced(code: string): string {
  const digits = code.replace(/\D/g, '').slice(0, 6);
  return digits.length === 6 ? `${digits.slice(0, 3)} ${digits.slice(3)}` : digits;
}

export async function fetchUnifiedNotifications(
  userId: string,
): Promise<UnifiedNotificationItem[]> {
  if (!isSupabaseConfigured || !supabase || !userId) return [];

  const [invitesRes, friendshipsRes] = await Promise.all([
    supabase
      .from('room_invites')
      .select('id, room_id, room_code, inviter_id, game_id, category_name, player_count, status, created_at, expires_at, read_at')
      .eq('invitee_id', userId)
      .order('created_at', { ascending: false })
      .limit(20),
    supabase
      .from('friendships')
      .select('id, requester_id, addressee_id, status, created_at, updated_at')
      .or(`addressee_id.eq.${userId},and(requester_id.eq.${userId},status.eq.accepted)`)
      .order('updated_at', { ascending: false })
      .limit(20),
  ]);

  const invites = (invitesRes.data ?? []) as RoomInviteRecord[];
  const friendships = (friendshipsRes.data ?? []) as Array<{
    id: string;
    requester_id: string;
    addressee_id: string;
    status: 'pending' | 'accepted';
    created_at: string;
    updated_at: string;
  }>;

  const senderIds = Array.from(
    new Set([
      ...invites.map((i) => i.inviter_id),
      ...friendships.map((f) => (f.requester_id === userId ? f.addressee_id : f.requester_id)),
    ]),
  );

  const profileMap = new Map<string, { display_name: string; avatar_url: string | null }>();
  if (senderIds.length > 0) {
    const { data: profiles } = await supabase
      .from('profiles')
      .select('id, display_name, avatar_url')
      .in('id', senderIds);
    for (const p of (profiles ?? []) as Array<{ id: string; display_name: string; avatar_url: string | null }>) {
      profileMap.set(p.id, { display_name: p.display_name, avatar_url: p.avatar_url });
    }
  }

  const localReadIds = readLocalNotifReadIds();
  const now = Date.now();
  const items: UnifiedNotificationItem[] = [];

  for (const inv of invites) {
    const sender = profileMap.get(inv.inviter_id);
    const senderName = sender?.display_name || 'صديقك';
    const isExpired =
      inv.status === 'expired' ||
      (inv.status === 'pending' && new Date(inv.expires_at).getTime() <= now);
    const effectiveStatus: 'pending' | 'accepted' | 'declined' | 'expired' = isExpired
      ? 'expired'
      : inv.status;
    const isActionable = effectiveStatus === 'pending';
    const relTime = formatRelativeArabicTime(inv.created_at);
    const spacedCode = formatRoomCodeSpaced(inv.room_code);

    const statusLabel =
      effectiveStatus === 'accepted'
        ? 'تم الانضمام'
        : effectiveStatus === 'declined'
          ? 'تم التجاهل'
          : effectiveStatus === 'expired'
            ? 'منتهية الصلاحية'
            : null;

    items.push({
      id: `inv_${inv.id}`,
      rawId: inv.id,
      kind: 'room_invite',
      title: `${senderName} يدعوك للعب ${getGameDisplayName(inv.game_id)}`,
      subtitle: statusLabel
        ? `${relTime} • ${statusLabel}`
        : `${relTime} • غرفة \u200E${spacedCode}\u200E`,
      timestamp: inv.created_at,
      isRead: Boolean(inv.read_at) || (!isActionable && localReadIds.has(`inv_${inv.id}`)),
      isActionable,
      roomCode: inv.room_code,
      inviteStatus: effectiveStatus,
      avatarUrl: sender?.avatar_url ?? null,
      initial: senderName.trim().charAt(0) || 'ل',
    });
  }

  for (const f of friendships) {
    const otherId = f.requester_id === userId ? f.addressee_id : f.requester_id;
    const other = profileMap.get(otherId);
    const otherName = other?.display_name || 'لاعب';

    if (f.status === 'pending' && f.addressee_id === userId) {
      const id = `fr_${f.id}`;
      items.push({
        id,
        rawId: f.id,
        kind: 'friend_request',
        title: `أرسل لك ${otherName} طلب صداقة`,
        subtitle: formatRelativeArabicTime(f.created_at),
        timestamp: f.created_at,
        isRead: localReadIds.has(id),
        isActionable: true,
        avatarUrl: other?.avatar_url ?? null,
        initial: otherName.trim().charAt(0) || 'ل',
      });
    } else if (f.status === 'accepted') {
      const id = `fa_${f.id}`;
      const ts = f.updated_at || f.created_at;
      items.push({
        id,
        rawId: f.id,
        kind: 'friend_accepted',
        title:
          f.requester_id === userId
            ? `قبل ${otherName} طلب الصداقة`
            : `أصبحت أنت و${otherName} أصدقاء`,
        subtitle: formatRelativeArabicTime(ts),
        timestamp: ts,
        isRead: localReadIds.has(id),
        isActionable: false,
        avatarUrl: other?.avatar_url ?? null,
        initial: otherName.trim().charAt(0) || 'ل',
      });
    }
  }

  items.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  return items.slice(0, 30);
}

export async function markNotificationRead(item: UnifiedNotificationItem): Promise<void> {
  const localReadIds = readLocalNotifReadIds();
  localReadIds.add(item.id);
  saveLocalNotifReadIds(localReadIds);

  if (item.kind === 'room_invite' && isSupabaseConfigured && supabase) {
    await supabase
      .from('room_invites')
      .update({ read_at: new Date().toISOString() })
      .eq('id', item.rawId)
      .is('read_at', null);
  }
}

export async function markAllNotificationsRead(
  userId: string,
  items: UnifiedNotificationItem[],
): Promise<void> {
  const localReadIds = readLocalNotifReadIds();
  for (const item of items) {
    localReadIds.add(item.id);
  }
  saveLocalNotifReadIds(localReadIds);

  if (isSupabaseConfigured && supabase && userId) {
    await supabase
      .from('room_invites')
      .update({ read_at: new Date().toISOString() })
      .eq('invitee_id', userId)
      .is('read_at', null);
  }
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
