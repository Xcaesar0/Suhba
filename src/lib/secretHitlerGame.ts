import type { RealtimeChannel } from '@supabase/supabase-js';
import { supabase, isSupabaseConfigured } from './supabase';

export type ShPhase =
  | 'reveal'
  | 'nomination'
  | 'voting'
  | 'vote_result'
  | 'legislative_president'
  | 'legislative_chancellor'
  | 'veto_pending'
  | 'policy_enacted'
  | 'chaos'
  | 'power_investigate'
  | 'power_investigate_result'
  | 'power_peek'
  | 'power_special_election'
  | 'power_execution'
  | 'results';

export type ShRole = 'liberal' | 'fascist' | 'leader';
export type ShPolicy = 'liberal' | 'fascist';
export type ShWinner = 'liberal' | 'fascist';

export interface ShPublicPlayer {
  userId: string;
  displayName: string;
  avatarUrl: string | null;
}

export interface ShVoteEntry {
  userId: string;
  approve: boolean;
}

export interface ShLogEntry {
  text: string;
  type: string;
  at: string;
}

export interface ShPublicState {
  room_id: string;
  state_version: number;
  phase: ShPhase;
  round_number: number;
  player_order: string[];
  public_players: ShPublicPlayer[];
  alive_player_ids: string[];
  president_id: string;
  chancellor_id: string | null;
  nominee_id: string | null;
  prev_president_id: string | null;
  prev_chancellor_id: string | null;
  special_next_president_id: string | null;
  liberal_policies: number;
  fascist_policies: number;
  election_tracker: number;
  draw_count: number;
  discard_count: number;
  ready_player_ids: string[];
  voted_player_ids: string[];
  last_votes: ShVoteEntry[] | null;
  last_policy: ShPolicy | null;
  last_log: ShLogEntry | null;
  veto_rejected: boolean;
  deadline_at: string | null;
  winner: ShWinner | null;
  win_reason: string | null;
  revealed_roles: Record<string, ShRole> | null;
  updated_at: string;
}

export interface ShKnownAlly {
  userId: string;
  role: Extract<ShRole, 'fascist' | 'leader'>;
}

export interface ShInvestigationResult {
  targetId: string;
  party: ShPolicy;
}

export interface ShPrivateState {
  role: ShRole | null;
  knownAllies: ShKnownAlly[];
  legislativeHand: ShPolicy[] | null;
  peekedCards: ShPolicy[] | null;
  investigationResult: ShInvestigationResult | null;
  myVote: boolean | null;
}

export interface ShRpcResult<T = unknown> {
  ok: boolean;
  data?: T;
  error?: string;
}

function mapSecretHitlerError(raw: string): string {
  const msg = raw.toLowerCase();
  if (msg.includes('not authenticated')) return 'يرجى تسجيل الدخول أولاً';
  if (msg.includes('not a room member')) return 'أنت لست عضواً في هذه الغرفة';
  if (msg.includes('only the host')) return 'هذا الإجراء متاح للمضيف فقط';
  if (msg.includes('cannot switch game outside lobby')) return 'لا يمكن تغيير اللعبة أثناء الجولة';
  if (msg.includes('5 to 10 players')) return 'تلزم غرفة من 5 إلى 10 لاعبين لبدء هتلر السري';
  if (msg.includes('already in progress')) return 'الجولة جارية بالفعل';
  if (msg.includes('room not found')) return 'الغرفة غير موجودة';
  if (msg.includes('invalid game_id')) return 'معرّف اللعبة غير صالح';
  return raw || 'حدث خطأ غير متوقع';
}

async function callShRpc<T = Record<string, unknown>>(
  fn: string,
  args: Record<string, unknown>,
): Promise<ShRpcResult<T>> {
  if (!isSupabaseConfigured || !supabase) {
    return { ok: false, error: 'الاتصال بـ Supabase غير مهيأ' };
  }
  const { data, error } = await supabase.rpc(fn, args);
  if (error) {
    return { ok: false, error: mapSecretHitlerError(error.message) };
  }
  return { ok: true, data: data as T };
}

export function startSecretHitlerRound(roomId: string) {
  return callShRpc<{ ok: boolean; player_count: number; draw_count: number }>(
    'start_secret_hitler_round',
    { p_room_id: roomId },
  );
}

export function shGetMyPrivateState(roomId: string) {
  return callShRpc<ShPrivateState>('sh_get_my_private_state', {
    p_room_id: roomId,
  });
}

export function shMarkReady(roomId: string) {
  return callShRpc<{ ok: boolean; phase: ShPhase; allReady: boolean }>(
    'sh_mark_ready',
    { p_room_id: roomId },
  );
}

export function shNominateChancellor(roomId: string, nomineeId: string) {
  return callShRpc<{ ok: boolean; phase: ShPhase; nominee_id: string }>(
    'sh_nominate_chancellor',
    { p_room_id: roomId, p_nominee_id: nomineeId },
  );
}

export function shCastVote(roomId: string, approve: boolean) {
  return callShRpc<{
    ok: boolean;
    phase: ShPhase;
    passed?: boolean;
    yes_count?: number;
    no_count?: number;
    voted_count?: number;
    total_alive?: number;
  }>('sh_cast_vote', { p_room_id: roomId, p_approve: approve });
}

export function shContinuePhase(roomId: string) {
  return callShRpc<{ ok: boolean; phase: ShPhase; winner?: ShWinner; noop?: boolean }>(
    'sh_continue_phase',
    { p_room_id: roomId },
  );
}

export function shPresidentDiscard(roomId: string, cardIndex: number) {
  return callShRpc<{ ok: boolean; phase: ShPhase }>('sh_president_discard', {
    p_room_id: roomId,
    p_card_index: cardIndex,
  });
}

export function shChancellorEnact(roomId: string, cardIndex: number) {
  return callShRpc<{
    ok: boolean;
    phase: ShPhase;
    policy?: ShPolicy;
    winner?: ShWinner;
  }>('sh_chancellor_enact', {
    p_room_id: roomId,
    p_card_index: cardIndex,
  });
}

export function shChancellorProposeVeto(roomId: string) {
  return callShRpc<{ ok: boolean; phase: ShPhase }>(
    'sh_chancellor_propose_veto',
    { p_room_id: roomId },
  );
}

export function shPresidentRespondVeto(roomId: string, approve: boolean) {
  return callShRpc<{ ok: boolean; approved: boolean; phase: ShPhase }>(
    'sh_president_respond_veto',
    { p_room_id: roomId, p_approve: approve },
  );
}

export function shExecutiveAction(roomId: string, targetId: string) {
  return callShRpc<{
    ok: boolean;
    phase: ShPhase;
    party?: ShPolicy;
    president_id?: string;
    executed_id?: string;
    winner?: ShWinner;
  }>('sh_executive_action', {
    p_room_id: roomId,
    p_target_id: targetId,
  });
}

export function shResolveTimeout(roomId: string) {
  return callShRpc<{ resolved: boolean; phase?: ShPhase; reason?: string }>(
    'sh_resolve_timeout',
    { p_room_id: roomId },
  );
}

export function forceShSkipDisconnected(roomId: string, targetId: string) {
  return callShRpc<{ ok: boolean; action: string }>(
    'force_sh_skip_disconnected',
    { p_room_id: roomId, p_target_id: targetId },
  );
}

export function switchRoomGameShRpc(
  roomId: string,
  gameId: 'spy' | 'coup' | 'secret-hitler',
) {
  return callShRpc<{ ok: boolean; game_id: 'spy' | 'coup' | 'secret-hitler' }>(
    'switch_room_game',
    { p_room_id: roomId, p_game_id: gameId },
  );
}

export async function fetchShPublicState(
  roomId: string,
): Promise<ShPublicState | null> {
  if (!isSupabaseConfigured || !supabase) return null;
  const { data, error } = await supabase
    .from('sh_public_state')
    .select('*')
    .eq('room_id', roomId)
    .maybeSingle();
  if (error || !data) return null;
  return data as ShPublicState;
}

export function subscribeToShRoom(
  roomId: string,
  onUpdate: (state: ShPublicState) => void,
): () => void {
  if (!isSupabaseConfigured || !supabase) {
    return () => {};
  }

  const channel: RealtimeChannel = supabase
    .channel(`suhbav1_sh_${roomId}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'sh_public_state',
        filter: `room_id=eq.${roomId}`,
      },
      (payload) => {
        if (payload.new && typeof payload.new === 'object') {
          onUpdate(payload.new as ShPublicState);
        }
      },
    )
    .subscribe();

  return () => {
    void supabase?.removeChannel(channel);
  };
}

export interface ShNominationPreviewPayload {
  presidentId: string;
  targetId: string | null;
}

export interface ShNominationPreviewHandle {
  sendPreview: (payload: ShNominationPreviewPayload) => void;
  unsubscribe: () => void;
}

/**
 * Ephemeral Realtime Broadcast channel for the public nomination candidate preview.
 * Strictly NEVER used for secret actions (votes, legislative cards, peek, investigations).
 */
export function subscribeToShNominationPreview(
  roomId: string,
  onPreview: (payload: ShNominationPreviewPayload) => void,
): ShNominationPreviewHandle {
  if (!isSupabaseConfigured || !supabase) {
    return {
      sendPreview: () => {},
      unsubscribe: () => {},
    };
  }

  let isSubscribed = false;
  const channel: RealtimeChannel = supabase
    .channel(`suhbav1_sh_preview_${roomId}`, {
      config: {
        broadcast: { self: false },
      },
    })
    .on(
      'broadcast',
      { event: 'sh_nomination_preview' },
      (msg: { payload?: unknown }) => {
        const raw = msg?.payload;
        if (!raw || typeof raw !== 'object') return;
        const { presidentId, targetId } = raw as {
          presidentId?: unknown;
          targetId?: unknown;
        };
        if (
          typeof presidentId !== 'string' ||
          !(targetId === null || typeof targetId === 'string')
        ) {
          return;
        }
        onPreview({ presidentId, targetId });
      },
    )
    .subscribe((status) => {
      isSubscribed = status === 'SUBSCRIBED';
    });

  return {
    sendPreview: (payload) => {
      if (!isSubscribed) return;
      void channel.send({
        type: 'broadcast',
        event: 'sh_nomination_preview',
        payload,
      });
    },
    unsubscribe: () => {
      isSubscribed = false;
      void supabase?.removeChannel(channel);
    },
  };
}
