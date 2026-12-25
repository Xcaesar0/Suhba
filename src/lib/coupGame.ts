import type { RealtimeChannel } from '@supabase/supabase-js';
import { supabase, isSupabaseConfigured } from './supabase';
import type { CoupRole } from './coupAssets';

export type CoupPhase =
  | 'reveal'
  | 'action_select'
  | 'response_window'
  | 'card_swap_draw'
  | 'ambassador_exchange'
  | 'lose_influence'
  | 'turn_outcome'
  | 'results';

export type CoupActionType =
  | 'income'
  | 'foreign_aid'
  | 'coup'
  | 'tax'
  | 'assassinate'
  | 'steal'
  | 'exchange';

export type CoupRespondDecision = 'pass' | 'challenge' | 'block';

export interface CoupPublicPlayer {
  userId: string;
  displayName: string;
  avatarUrl: string | null;
  coins: number;
  aliveCount: number;
  revealedCards: CoupRole[];
  isReady: boolean;
  isEliminated: boolean;
}

export interface CoupPendingAction {
  type: CoupActionType;
  actorId: string;
  targetId: string | null;
  claimedRole: CoupRole | null;
  costPaid: number;
  resolved?: boolean;
  challengeResolved?: boolean;
  blockWaived?: boolean;
}

export interface CoupPendingBlock {
  blockerId: string;
  claimedRole: CoupRole;
}

export interface CoupLoseQueueItem {
  userId: string;
  reason: string;
  count: number;
}

export interface CoupCardSwapTarget {
  userId: string;
  roleToReplace: CoupRole;
  autoDrawAt: string;
}

export interface CoupStanding {
  userId: string;
  displayName: string;
  avatarUrl: string | null;
  coins: number;
  aliveCount: number;
  isWinner: boolean;
}

export interface CoupLogEntry {
  text: string;
  type: string;
  at: string;
}

export interface CoupPublicState {
  room_id: string;
  phase: CoupPhase;
  turn_order: string[];
  active_player_index: number;
  state_version: number;
  deck_count: number;
  pending_action: CoupPendingAction | null;
  pending_block: CoupPendingBlock | null;
  passed_user_ids: string[];
  lose_influence_queue: CoupLoseQueueItem[];
  card_swap_target: CoupCardSwapTarget | null;
  deadline_at: string | null;
  public_players: CoupPublicPlayer[];
  last_log: CoupLogEntry | null;
  winner_id: string | null;
  standings: CoupStanding[] | null;
  updated_at: string;
}

export interface CoupMyHand {
  cards: CoupRole[];
  exchangeDrawnCards: CoupRole[] | null;
}

export interface CoupRpcResult<T = unknown> {
  ok: boolean;
  data?: T;
  error?: string;
}

function mapCoupError(raw: string): string {
  const msg = raw.toLowerCase();
  if (msg.includes('coup round already in progress')) return 'الجولة جارية بالفعل';
  if (msg.includes('this action has already been challenged')) return 'تم تحدي هذا الادعاء بالفعل';
  if (msg.includes('not authenticated')) return 'يرجى تسجيل الدخول أولاً';
  if (msg.includes('only the host')) return 'هذا الإجراء متاح للمضيف فقط';
  if (msg.includes('not your turn')) return 'ليس دورك الآن';
  if (msg.includes('mandatory coup')) return 'لديك 10 عملات أو أكثر — الانقلاب (-7) إجباري';
  if (msg.includes('not enough coins')) return 'ليس لديك عملات كافية لهذا الإجراء';
  if (msg.includes('cannot switch game outside lobby')) return 'لا يمكن تغيير اللعبة أثناء الجولة';
  if (msg.includes('not in response_window')) return 'انتهت مهلة الرد بالفعل';
  if (msg.includes('cannot be challenged')) return 'لا يمكن تحدي هذا الفعل';
  if (msg.includes('cannot be blocked')) return 'لا يمكن صد هذا الفعل';
  if (msg.includes('only the target can block')) return 'اللاعب المستهدف فقط يمكنه الصد';
  if (msg.includes('2 to 10 players')) return 'تلزم غرفة من 2 إلى 10 لاعبين لبدء الانقلاب';
  return raw || 'حدث خطأ غير متوقع';
}

async function callCoupRpc<T = Record<string, unknown>>(
  fn: string,
  args: Record<string, unknown>,
): Promise<CoupRpcResult<T>> {
  if (!isSupabaseConfigured || !supabase) {
    return { ok: false, error: 'الاتصال بـ Supabase غير مهيأ' };
  }
  const { data, error } = await supabase.rpc(fn, args);
  if (error) {
    return { ok: false, error: mapCoupError(error.message) };
  }
  return { ok: true, data: data as T };
}

export function startCoupRound(roomId: string) {
  return callCoupRpc<{ ok: boolean; deck_count: number; player_count: number }>(
    'start_coup_round',
    { p_room_id: roomId },
  );
}

export function coupGetMyHand(roomId: string) {
  return callCoupRpc<CoupMyHand>('coup_get_my_hand', { p_room_id: roomId });
}

export function coupMarkReady(roomId: string) {
  return callCoupRpc<{ phase: CoupPhase; allReady: boolean }>(
    'coup_mark_ready',
    { p_room_id: roomId },
  );
}

export function coupDeclareAction(
  roomId: string,
  action: CoupActionType,
  targetId?: string | null,
) {
  return callCoupRpc<{ ok: boolean; phase: CoupPhase; deadline_at?: string | null }>(
    'coup_declare_action',
    {
      p_room_id: roomId,
      p_action: action,
      p_target_id: targetId ?? null,
    },
  );
}

export function coupRespond(
  roomId: string,
  decision: CoupRespondDecision,
  blockRole?: CoupRole | null,
) {
  return callCoupRpc<{ ok: boolean; outcome: string; claimedRole?: CoupRole }>(
    'coup_respond',
    {
      p_room_id: roomId,
      p_decision: decision,
      p_block_role: blockRole ?? null,
    },
  );
}

export function coupDrawReplacement(roomId: string) {
  return callCoupRpc<{ ok: boolean; outcome: string }>(
    'coup_draw_replacement',
    { p_room_id: roomId },
  );
}

export function coupConfirmExchange(roomId: string, keepIndices: number[]) {
  return callCoupRpc<{ ok: boolean; deck_count: number }>(
    'coup_confirm_exchange',
    {
      p_room_id: roomId,
      p_keep_indices: keepIndices,
    },
  );
}

export function coupLoseInfluence(roomId: string, cardIndex: number) {
  return callCoupRpc<{ ok: boolean; lostRole?: CoupRole; phase?: string }>(
    'coup_lose_influence',
    {
      p_room_id: roomId,
      p_card_index: cardIndex,
    },
  );
}

export function coupResolveTimeout(roomId: string) {
  return callCoupRpc<{ resolved: boolean; phase?: string; reason?: string }>(
    'coup_resolve_timeout',
    { p_room_id: roomId },
  );
}

export function forceCoupSkipDisconnected(roomId: string, targetUserId: string) {
  return callCoupRpc<{ ok: boolean; action: string }>(
    'force_coup_skip_disconnected',
    {
      p_room_id: roomId,
      p_target_user_id: targetUserId,
    },
  );
}

export function switchRoomGameRpc(roomId: string, gameId: 'spy' | 'coup') {
  return callCoupRpc<{ ok: boolean; game_id: 'spy' | 'coup' }>(
    'switch_room_game',
    {
      p_room_id: roomId,
      p_game_id: gameId,
    },
  );
}

export async function fetchCoupPublicState(
  roomId: string,
): Promise<CoupPublicState | null> {
  if (!isSupabaseConfigured || !supabase) return null;
  const { data, error } = await supabase
    .from('coup_public_state')
    .select('*')
    .eq('room_id', roomId)
    .maybeSingle();
  if (error || !data) return null;
  return data as CoupPublicState;
}

export function subscribeToCoupRoom(
  roomId: string,
  onUpdate: (state: CoupPublicState) => void,
): () => void {
  if (!isSupabaseConfigured || !supabase) {
    return () => {};
  }

  const channel: RealtimeChannel = supabase
    .channel(`suhbav1_coup_${roomId}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'coup_public_state',
        filter: `room_id=eq.${roomId}`,
      },
      (payload) => {
        if (payload.new && typeof payload.new === 'object') {
          onUpdate(payload.new as CoupPublicState);
        }
      },
    )
    .subscribe();

  return () => {
    void supabase?.removeChannel(channel);
  };
}
