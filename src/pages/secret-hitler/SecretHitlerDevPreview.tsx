import { useEffect, useState } from 'react';
import {
  SecretHitlerBallotModal,
  SecretHitlerPolicyBoards,
  SecretHitlerPolicyCard,
  SecretHitlerRoleCard,
  SecretHitlerRulesSheet,
  SecretHitlerStamp,
  SecretHitlerTable,
  SecretHitlerTopBar,
  type BallotVoterRow,
  type SecretHitlerSeatPlayer,
} from '../../components/secret-hitler';
import {
  SH_BG_IMAGES,
  SH_ICONS,
  SH_MEDALLIONS,
  preloadSecretHitlerAssets,
  type SecretHitlerRole,
  type SecretHitlerStampKey,
} from '../../lib/secretHitlerAssets';
import type {
  ShPrivateState,
  ShPublicPlayer,
  ShPublicState,
  ShRole,
} from '../../lib/secretHitlerGame';
import { SecretHitlerReveal } from './SecretHitlerReveal';
import { SecretHitlerLegislative } from './SecretHitlerLegislative';
import { SecretHitlerDrawThree } from './SecretHitlerDrawThree';
import { SecretHitlerPowerGuard } from './SecretHitlerPowerGuard';
import { SecretHitlerPeekScreen } from './SecretHitlerPowerOverlays';
import { SecretHitlerTableScreen } from './SecretHitlerTableScreen';
import { SecretHitlerResults } from './SecretHitlerResults';
import '../../styles/secret-hitler.css';

type PreviewTab =
  | 'table_8'
  | 'table_5'
  | 'table_10'
  | 'reveal_envelope'
  | 'reveal_card'
  | 'policies'
  | 'ballot_vote'
  | 'ballot_pass'
  | 'ballot_reject'
  | 'gallery'
  | 'live_reveal'
  | 'live_nomination'
  | 'draw_3_ready'
  | 'draw_3_interactive'
  | 'leg_president'
  | 'leg_chancellor'
  | 'veto_popup'
  | 'enact_liberal'
  | 'enact_fascist'
  | 'enact_chaos'
  | 'power_guard_president'
  | 'power_guard_observer'
  | 'power_investigate'
  | 'power_peek'
  | 'power_execution'
  | 'results_liberal'
  | 'results_fascist'
  | 'rules_sheet';

const TABS: { id: PreviewTab; label: string }[] = [
  { id: 'live_reveal', label: 'Reveal حي' },
  { id: 'live_nomination', label: 'ترشيح' },
  { id: 'draw_3_ready', label: 'سحب 0/3' },
  { id: 'draw_3_interactive', label: 'سحب 1/3' },
  { id: 'leg_president', label: 'تشريع 3' },
  { id: 'leg_chancellor', label: 'تشريع 2 + نقض' },
  { id: 'veto_popup', label: 'طلب النقض' },
  { id: 'enact_liberal', label: 'إقرار ليبرالي' },
  { id: 'enact_fascist', label: 'إقرار فاشي' },
  { id: 'enact_chaos', label: 'فوضى' },
  { id: 'power_guard_president', label: 'حاجز الرئيس' },
  { id: 'power_guard_observer', label: 'حاجز المراقب' },
  { id: 'power_investigate', label: 'تحقيق' },
  { id: 'power_peek', label: 'كشف 3' },
  { id: 'power_execution', label: 'إعدام' },
  { id: 'results_liberal', label: 'فوز ليبرالي' },
  { id: 'results_fascist', label: 'فوز فاشي' },
  { id: 'rules_sheet', label: 'القواعد' },
  { id: 'table_8', label: 'طاولة 8' },
  { id: 'table_5', label: 'طاولة 5' },
  { id: 'table_10', label: 'طاولة 10' },
  { id: 'reveal_envelope', label: 'الظرف' },
  { id: 'reveal_card', label: 'كشف الدور' },
  { id: 'policies', label: 'السياسات' },
  { id: 'ballot_vote', label: 'اقتراع' },
  { id: 'ballot_pass', label: 'موافقة' },
  { id: 'ballot_reject', label: 'رفض' },
  { id: 'gallery', label: 'الأصول' },
];

const MOCK_PLAYERS: ShPublicPlayer[] = [
  { userId: 'me', displayName: 'فيصل', avatarUrl: null },
  { userId: 'p1', displayName: 'فهد', avatarUrl: null },
  { userId: 'p2', displayName: 'نورة', avatarUrl: null },
  { userId: 'p3', displayName: 'خالد', avatarUrl: null },
  { userId: 'p4', displayName: 'سعد', avatarUrl: null },
  { userId: 'p5', displayName: 'ريم', avatarUrl: null },
  { userId: 'p6', displayName: 'عمر', avatarUrl: null },
  { userId: 'p7', displayName: 'سارة', avatarUrl: null },
];

const MOCK_ROLES: Record<string, ShRole> = {
  me: 'liberal',
  p1: 'liberal',
  p2: 'liberal',
  p3: 'fascist',
  p4: 'leader',
  p5: 'liberal',
  p6: 'fascist',
  p7: 'liberal',
};

const OPPONENTS_8: SecretHitlerSeatPlayer[] = [
  { id: 'p1', name: 'فهد', state: 'president', roleLabel: 'الرئيس' },
  { id: 'p2', name: 'نورة', state: 'nominee', roleLabel: 'مستشار؟', selectable: true },
  { id: 'p3', name: 'خالد', state: 'eligible', selectable: true },
  { id: 'p4', name: 'سعد', state: 'default' },
  { id: 'p5', name: 'ريم', state: 'eligible-target', selectable: true },
  { id: 'p6', name: 'عمر', state: 'target', roleLabel: 'مُستهدف' },
  { id: 'p7', name: 'سارة', state: 'default', isEliminated: true, roleLabel: 'مُعدم' },
];

const OPPONENTS_5: SecretHitlerSeatPlayer[] = [
  { id: 'p1', name: 'فهد', state: 'president', roleLabel: 'الرئيس' },
  { id: 'p2', name: 'نورة', state: 'chancellor', roleLabel: 'المستشار' },
  { id: 'p3', name: 'خالد', state: 'eligible', selectable: true },
  { id: 'p4', name: 'سعد', state: 'default' },
];

const OPPONENTS_10: SecretHitlerSeatPlayer[] = [
  { id: 'p1', name: 'سارة', state: 'default' },
  { id: 'p2', name: 'عمر', state: 'default' },
  { id: 'p3', name: 'ريم', state: 'eligible', selectable: true },
  { id: 'p4', name: 'فهد', state: 'president', roleLabel: 'الرئيس' },
  { id: 'p5', name: 'نورة', state: 'nominee', roleLabel: 'مستشار؟', selectable: true },
  { id: 'p6', name: 'خالد', state: 'selected', roleLabel: 'مُختار' },
  { id: 'p7', name: 'سعد', state: 'selected-brass', roleLabel: 'خاصة' },
  { id: 'p8', name: 'لولوة', state: 'default' },
  { id: 'p9', name: 'يوسف', state: 'default' },
];

const MOCK_VOTERS_PASS: BallotVoterRow[] = [
  { id: 'v1', name: 'فهد', vote: 'yes' },
  { id: 'v2', name: 'نورة', vote: 'yes' },
  { id: 'v3', name: 'سارة', vote: 'yes' },
  { id: 'v4', name: 'عبدالرحمن', vote: 'yes' },
  { id: 'v5', name: 'فيصل', vote: 'yes' },
  { id: 'v6', name: 'عمر', vote: 'no' },
  { id: 'v7', name: 'سعد', vote: 'no' },
  { id: 'v8', name: 'ريم', vote: 'no' },
];

const MOCK_VOTERS_REJECT: BallotVoterRow[] = [
  { id: 'v1', name: 'فهد', vote: 'yes' },
  { id: 'v2', name: 'نورة', vote: 'yes' },
  { id: 'v3', name: 'عبدالرحمن', vote: 'yes' },
  { id: 'v4', name: 'عمر', vote: 'no' },
  { id: 'v5', name: 'سارة', vote: 'no' },
  { id: 'v6', name: 'سعد', vote: 'no' },
  { id: 'v7', name: 'ريم', vote: 'no' },
  { id: 'v8', name: 'فيصل', vote: 'no' },
];

const ALL_STAMPS: SecretHitlerStampKey[] = [
  'topSecret',
  'secretBallot',
  'govApproved',
  'govRejected',
  'decreeLiberal',
  'decreeFascist',
  'chaos',
  'secretFile',
  'winLiberal',
  'winFascist',
];

function buildMockState(overrides: Partial<ShPublicState>): ShPublicState {
  return {
    room_id: 'dev-room',
    state_version: 5,
    phase: 'nomination',
    round_number: 3,
    player_order: MOCK_PLAYERS.map((p) => p.userId),
    public_players: MOCK_PLAYERS,
    alive_player_ids: MOCK_PLAYERS.filter((p) => p.userId !== 'p6').map((p) => p.userId),
    president_id: 'me',
    chancellor_id: 'p2',
    nominee_id: 'p2',
    prev_president_id: 'p1',
    prev_chancellor_id: 'p7',
    special_next_president_id: null,
    liberal_policies: 2,
    fascist_policies: 3,
    election_tracker: 1,
    draw_count: 11,
    discard_count: 1,
    ready_player_ids: ['me', 'p1', 'p2'],
    voted_player_ids: ['me', 'p1', 'p2', 'p3'],
    last_votes: null,
    last_policy: 'fascist',
    last_log: null,
    veto_rejected: false,
    deadline_at: null,
    winner: null,
    win_reason: null,
    revealed_roles: null,
    updated_at: new Date().toISOString(),
    ...overrides,
  };
}

const MOCK_PRIVATE_FASCIST: ShPrivateState = {
  role: 'fascist',
  knownAllies: [
    { userId: 'p4', role: 'leader' },
    { userId: 'p3', role: 'fascist' },
  ],
  legislativeHand: ['liberal', 'fascist', 'fascist'],
  peekedCards: ['liberal', 'fascist', 'fascist'],
  investigationResult: { targetId: 'p4', party: 'fascist' },
  myVote: null,
};

export function SecretHitlerDevPreview() {
  const [tab, setTab] = useState<PreviewTab>(() => {
    const q = new URLSearchParams(window.location.search).get('tab') as PreviewTab | null;
    return q && TABS.some((t) => t.id === q) ? q : 'table_8';
  });
  const [sound, setSound] = useState(true);
  const [role, setRole] = useState<SecretHitlerRole>('fascist');
  const [selectedPolicy3, setSelectedPolicy3] = useState<number | null>(1);
  const [selectedPolicy2, setSelectedPolicy2] = useState<number | null>(0);
  const [myVote, setMyVote] = useState<'yes' | 'no' | null>(null);
  const [stampReplay, setStampReplay] = useState(0);
  const [libCount, setLibCount] = useState(2);
  const [fasCount, setFasCount] = useState(2);
  const [tracker, setTracker] = useState(1);
  const [pulseTarget, setPulseTarget] = useState<{
    track: 'liberal' | 'fascist';
    index: number;
  } | null>(null);
  const [liveReady, setLiveReady] = useState(false);
  const [draw3PreviewVersion, setDraw3PreviewVersion] = useState(1);
  const [switcherOpen, setSwitcherOpen] = useState(false);

  useEffect(() => {
    void preloadSecretHitlerAssets();
  }, []);

  const noop = () => {};

  const switcherBar = (
    <div
      style={{
        position: 'fixed',
        bottom: 8,
        left: 8,
        zIndex: 100,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-start',
        gap: 6,
      }}
    >
      {switcherOpen && (
        <nav
          aria-label="تبديل معاينات هتلر السري"
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'center',
            gap: 4,
            padding: '8px',
            borderRadius: 12,
            background: 'rgba(10, 8, 6, 0.94)',
            maxWidth: 'min(92vw, 520px)',
            maxHeight: '42dvh',
            overflowY: 'auto',
            boxShadow: '0 8px 28px rgba(0, 0, 0, 0.78)',
          }}
        >
          {TABS.map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setTab(t.id);
                  setSwitcherOpen(false);
                  if (t.id === 'draw_3_ready' || t.id === 'draw_3_interactive') {
                    setDraw3PreviewVersion((v) => v + 1);
                  }
                  const u = new URL(window.location.href);
                  u.searchParams.set('tab', t.id);
                  window.history.replaceState({}, '', u.toString());
                  if (t.id === 'ballot_pass' || t.id === 'ballot_reject') {
                    setStampReplay((k) => k + 1);
                  }
                }}
                style={{
                  border: 0,
                  borderRadius: 99,
                  padding: '5px 9px',
                  fontSize: 10.5,
                  fontWeight: 700,
                  cursor: 'pointer',
                  background: active
                    ? 'linear-gradient(180deg, #ebd9a8 0%, #b98a3f 100%)'
                    : 'rgba(28, 22, 16, 0.9)',
                  color: active ? '#1d1408' : '#e6d8b4',
                }}
              >
                {t.label}
              </button>
            );
          })}
        </nav>
      )}
      <button
        type="button"
        onClick={() => setSwitcherOpen((o) => !o)}
        style={{
          border: 0,
          borderRadius: 99,
          padding: '4px 10px',
          fontSize: 10,
          fontWeight: 700,
          cursor: 'pointer',
          background: 'rgba(14, 11, 8, 0.72)',
          color: '#e0bc73',
          backdropFilter: 'blur(8px)',
          WebkitBackdropFilter: 'blur(8px)',
        }}
      >
        {switcherOpen ? 'إغلاق ▾' : 'معاينة ▴'}
      </button>
    </div>
  );

  // --- Full Slice 4 Screen Previews ---
  if (tab === 'live_reveal') {
    return (
      <>
        <SecretHitlerReveal
          role="fascist"
          knownAllies={MOCK_PRIVATE_FASCIST.knownAllies}
          players={MOCK_PLAYERS}
          isReady={liveReady}
          readyCount={liveReady ? 3 : 2}
          totalCount={8}
          soundEnabled={sound}
          onToggleSound={() => setSound((s) => !s)}
          onOpenMenu={() => setTab('rules_sheet')}
          onReady={() => setLiveReady(true)}
        />
        {switcherBar}
      </>
    );
  }

  if (tab === 'live_nomination') {
    return (
      <>
        <SecretHitlerTableScreen
          state={buildMockState({ phase: 'nomination', chancellor_id: null })}
          privateState={MOCK_PRIVATE_FASCIST}
          currentUserId="me"
          onlineUserIds={new Set(['me', 'p1', 'p2', 'p3', 'p4', 'p5', 'p7'])}
          presenceSynced
          isHost
          secondsLeft={null}
          soundEnabled={sound}
          onToggleSound={() => setSound((s) => !s)}
          onOpenMenu={() => setTab('rules_sheet')}
          onNominate={noop}
          onVote={noop}
          onContinuePhase={noop}
          onRespondVeto={noop}
          onExecutiveAction={noop}
        />
        {switcherBar}
      </>
    );
  }

  if (tab === 'draw_3_ready') {
    return (
      <>
        <SecretHitlerDrawThree
          cards={['fascist', 'liberal', 'fascist']}
          roundNumber={4}
          stateVersion={draw3PreviewVersion}
          initialDrawnCount={0}
          autoAdvanceOnComplete={false}
          soundEnabled={sound}
          onToggleSound={() => setSound((s) => !s)}
          onOpenMenu={() => setTab('rules_sheet')}
          onComplete={noop}
        />
        {switcherBar}
      </>
    );
  }

  if (tab === 'draw_3_interactive') {
    return (
      <>
        <SecretHitlerDrawThree
          cards={['fascist', 'liberal', 'fascist']}
          roundNumber={4}
          stateVersion={draw3PreviewVersion}
          initialDrawnCount={1}
          autoAdvanceOnComplete
          soundEnabled={sound}
          onToggleSound={() => setSound((s) => !s)}
          onOpenMenu={() => setTab('rules_sheet')}
          onComplete={() => setTab('leg_president')}
        />
        {switcherBar}
      </>
    );
  }

  if (tab === 'power_guard_president') {
    return (
      <>
        <SecretHitlerPowerGuard
          powerPhase="power_peek"
          soundEnabled={sound}
          onToggleSound={() => setSound((s) => !s)}
          onOpenMenu={() => setTab('rules_sheet')}
          onActivate={() => setTab('power_peek')}
        />
        {switcherBar}
      </>
    );
  }

  if (tab === 'power_guard_observer') {
    return (
      <>
        <SecretHitlerTableScreen
          state={buildMockState({
            phase: 'power_peek',
            president_id: 'p1',
            chancellor_id: 'p2',
            nominee_id: 'p2',
            liberal_policies: 2,
            fascist_policies: 2,
            election_tracker: 1,
            draw_count: 11,
            discard_count: 2,
          })}
          privateState={MOCK_PRIVATE_FASCIST}
          currentUserId="me"
          onlineUserIds={new Set(MOCK_PLAYERS.map((p) => p.userId))}
          secondsLeft={null}
          isHost={false}
          isPowerGuardObserver
          soundEnabled={sound}
          onToggleSound={() => setSound((s) => !s)}
          onOpenMenu={() => setTab('rules_sheet')}
          onNominate={noop}
          onVote={noop}
          onContinuePhase={noop}
          onRespondVeto={noop}
          onExecutiveAction={noop}
        />
        {switcherBar}
      </>
    );
  }

  if (tab === 'leg_president') {
    return (
      <>
        <SecretHitlerLegislative
          mode="president"
          cards={['liberal', 'fascist', 'fascist']}
          presidentName="أنت"
          fascistPolicies={2}
          vetoRejected={false}
          stateVersion={1}
          soundEnabled={sound}
          onToggleSound={() => setSound((s) => !s)}
          onOpenMenu={() => setTab('rules_sheet')}
          onSubmitCard={noop}
        />
        {switcherBar}
      </>
    );
  }

  if (tab === 'leg_chancellor') {
    return (
      <>
        <SecretHitlerLegislative
          mode="chancellor"
          cards={['fascist', 'fascist']}
          presidentName="فهد"
          fascistPolicies={5}
          vetoRejected={false}
          stateVersion={2}
          soundEnabled={sound}
          onToggleSound={() => setSound((s) => !s)}
          onOpenMenu={() => setTab('rules_sheet')}
          onSubmitCard={noop}
          onProposeVeto={noop}
        />
        {switcherBar}
      </>
    );
  }

  if (tab === 'veto_popup') {
    return (
      <>
        <SecretHitlerTableScreen
          state={buildMockState({
            phase: 'veto_pending',
            fascist_policies: 5,
            election_tracker: 1,
          })}
          privateState={MOCK_PRIVATE_FASCIST}
          currentUserId="me"
          onlineUserIds={new Set(MOCK_PLAYERS.map((p) => p.userId))}
          secondsLeft={null}
          isHost
          soundEnabled={sound}
          onToggleSound={() => setSound((s) => !s)}
          onOpenMenu={() => setTab('rules_sheet')}
          onNominate={noop}
          onVote={noop}
          onContinuePhase={noop}
          onRespondVeto={noop}
          onExecutiveAction={noop}
        />
        {switcherBar}
      </>
    );
  }

  if (tab === 'enact_liberal' || tab === 'enact_fascist' || tab === 'enact_chaos') {
    return (
      <>
        <SecretHitlerTableScreen
          state={buildMockState({
            phase: tab === 'enact_chaos' ? 'chaos' : 'policy_enacted',
            last_policy: tab === 'enact_liberal' ? 'liberal' : 'fascist',
            liberal_policies: tab === 'enact_liberal' ? 3 : 2,
            fascist_policies: tab === 'enact_fascist' ? 3 : 2,
            election_tracker: tab === 'enact_chaos' ? 0 : 1,
          })}
          privateState={MOCK_PRIVATE_FASCIST}
          currentUserId="me"
          onlineUserIds={new Set(MOCK_PLAYERS.map((p) => p.userId))}
          secondsLeft={3}
          isHost
          soundEnabled={sound}
          onToggleSound={() => setSound((s) => !s)}
          onOpenMenu={() => setTab('rules_sheet')}
          onNominate={noop}
          onVote={noop}
          onContinuePhase={noop}
          onRespondVeto={noop}
          onExecutiveAction={noop}
        />
        {switcherBar}
      </>
    );
  }

  if (tab === 'power_investigate') {
    return (
      <>
        <SecretHitlerTableScreen
          state={buildMockState({ phase: 'power_investigate_result' })}
          privateState={MOCK_PRIVATE_FASCIST}
          currentUserId="me"
          onlineUserIds={new Set(MOCK_PLAYERS.map((p) => p.userId))}
          secondsLeft={null}
          isHost
          soundEnabled={sound}
          onToggleSound={() => setSound((s) => !s)}
          onOpenMenu={() => setTab('rules_sheet')}
          onNominate={noop}
          onVote={noop}
          onContinuePhase={noop}
          onRespondVeto={noop}
          onExecutiveAction={noop}
        />
        {switcherBar}
      </>
    );
  }

  if (tab === 'power_peek') {
    return (
      <>
        <SecretHitlerPeekScreen
          cards={['liberal', 'fascist', 'fascist']}
          soundEnabled={sound}
          onToggleSound={() => setSound((s) => !s)}
          onOpenMenu={() => setTab('rules_sheet')}
          onContinue={noop}
        />
        {switcherBar}
      </>
    );
  }

  if (tab === 'power_execution') {
    return (
      <>
        <SecretHitlerTableScreen
          state={buildMockState({
            phase: 'power_execution',
            fascist_policies: 4,
            chancellor_id: null,
          })}
          privateState={MOCK_PRIVATE_FASCIST}
          currentUserId="me"
          onlineUserIds={new Set(MOCK_PLAYERS.map((p) => p.userId))}
          secondsLeft={null}
          isHost
          soundEnabled={sound}
          onToggleSound={() => setSound((s) => !s)}
          onOpenMenu={() => setTab('rules_sheet')}
          onNominate={noop}
          onVote={noop}
          onContinuePhase={noop}
          onRespondVeto={noop}
          onExecutiveAction={noop}
        />
        {switcherBar}
      </>
    );
  }

  if (tab === 'results_liberal' || tab === 'results_fascist') {
    const isLib = tab === 'results_liberal';
    return (
      <>
        <SecretHitlerResults
          winner={isLib ? 'liberal' : 'fascist'}
          winReason={isLib ? 'five_liberal_policies' : 'leader_elected_chancellor'}
          liberalPolicies={isLib ? 5 : 2}
          fascistPolicies={isLib ? 3 : 4}
          players={MOCK_PLAYERS}
          alivePlayerIds={MOCK_PLAYERS.filter((p) => p.userId !== 'p6').map((p) => p.userId)}
          revealedRoles={MOCK_ROLES}
          currentUserId="me"
          isHost
          soundEnabled={sound}
          onToggleSound={() => setSound((s) => !s)}
          onOpenMenu={() => setTab('rules_sheet')}
          onPlayAgain={noop}
          onBackToLobby={noop}
          onLeaveRoom={noop}
        />
        {switcherBar}
      </>
    );
  }

  if (tab === 'rules_sheet') {
    return (
      <>
        <SecretHitlerTableScreen
          state={buildMockState({ phase: 'nomination', chancellor_id: null })}
          privateState={MOCK_PRIVATE_FASCIST}
          currentUserId="me"
          onlineUserIds={new Set(MOCK_PLAYERS.map((p) => p.userId))}
          secondsLeft={null}
          isHost
          soundEnabled={sound}
          onToggleSound={() => setSound((s) => !s)}
          onOpenMenu={noop}
          onNominate={noop}
          onVote={noop}
          onContinuePhase={noop}
          onRespondVeto={noop}
          onExecutiveAction={noop}
        />
        <SecretHitlerRulesSheet
          open
          playerCount={8}
          onClose={() => setTab('live_nomination')}
        />
        {switcherBar}
      </>
    );
  }

  // --- Original Slice 1 Primitive Previews ---
  const isDeskBg =
    tab === 'reveal_envelope' ||
    tab === 'reveal_card' ||
    tab === 'policies' ||
    tab === 'gallery';

  const bgSrc = isDeskBg ? SH_BG_IMAGES.woodDesk : SH_BG_IMAGES.chamber;

  const phaseLabel =
    tab === 'table_8' || tab === 'table_5' || tab === 'table_10'
      ? 'اختيار المستشار'
      : tab === 'reveal_envelope' || tab === 'reveal_card'
        ? 'كشف الدور السري'
        : tab === 'policies'
          ? 'الجلسة التشريعية'
          : tab === 'gallery'
            ? 'معرض الأصول'
            : 'التصويت على الحكومة';

  const handleSelectPolicyBoard = (track: 'liberal' | 'fascist') => {
    if (track === 'liberal') {
      const next = (libCount + 1) % 6;
      setLibCount(next);
      setPulseTarget(next > 0 ? { track: 'liberal', index: next - 1 } : null);
    } else {
      const next = (fasCount + 1) % 7;
      setFasCount(next);
      setPulseTarget(next > 0 ? { track: 'fascist', index: next - 1 } : null);
    }
  };

  return (
    <div
      className={`sh-root ${tab === 'gallery' ? 'sh-root--scrollable' : ''}`.trim()}
      dir="rtl"
    >
      <div className="sh-bg" aria-hidden="true">
        <img src={bgSrc} alt="" className="sh-bg__img" draggable={false} />
      </div>

      <div className="sh-screen">
        <SecretHitlerTopBar
          phaseLabel={phaseLabel}
          soundEnabled={sound}
          onToggleSound={() => setSound((s) => !s)}
          onOpenMenu={() => setTab('gallery')}
        />

        {(tab === 'table_8' || tab === 'table_5' || tab === 'table_10') && (
          <>
            <SecretHitlerTable
              opponents={
                tab === 'table_5'
                  ? OPPONENTS_5
                  : tab === 'table_10'
                    ? OPPONENTS_10
                    : OPPONENTS_8
              }
              selfPlayer={{ id: 'me', name: 'أنت', state: 'you' }}
              highlightRailSegment={tab === 'table_8'}
              centerContent={
                <SecretHitlerPolicyBoards
                  liberalCount={libCount}
                  fascistCount={fasCount}
                  playerCount={tab === 'table_5' ? 5 : tab === 'table_10' ? 10 : 8}
                  electionTracker={tracker}
                  newlyFilled={pulseTarget}
                />
              }
            />
            <div
              className="sh-zone"
              style={{ display: 'flex', justifyContent: 'center', gap: 8, paddingTop: 4 }}
            >
              <button
                type="button"
                className="sh-icon-btn sh-rim"
                style={{ width: 'auto', paddingInline: 12, fontSize: 11, fontWeight: 700 }}
                onClick={() => handleSelectPolicyBoard('liberal')}
              >
                {`+ ليبرالي (${libCount}/5)`}
              </button>
              <button
                type="button"
                className="sh-icon-btn sh-rim"
                style={{ width: 'auto', paddingInline: 12, fontSize: 11, fontWeight: 700 }}
                onClick={() => handleSelectPolicyBoard('fascist')}
              >
                {`+ فاشي (${fasCount}/6)`}
              </button>
              <button
                type="button"
                className="sh-icon-btn sh-rim"
                style={{ width: 'auto', paddingInline: 12, fontSize: 11, fontWeight: 700 }}
                onClick={() => setTracker((v) => (v + 1) % 4)}
              >
                {`فشل (${tracker}/3)`}
              </button>
            </div>
          </>
        )}

        {tab === 'reveal_envelope' && (
          <main style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 18 }}>
            <div style={{ textAlign: 'center', paddingInline: 20 }}>
              <h1 style={{ margin: 0, fontSize: 22, fontWeight: 700 }}>ملفك السري جاهز</h1>
              <p style={{ margin: '6px 0 0', fontSize: 13, color: 'var(--sh-text-subtitle)' }}>
                لا تسمح لأحد بالنظر إلى شاشتك قبل الفتح
              </p>
            </div>
            <SecretHitlerRoleCard
              role={role}
              allies={[
                { name: 'سعد', isLeader: true },
                { name: 'خالد' },
              ]}
              onEnvelopeOpen={() => setTab('reveal_card')}
            />
          </main>
        )}

        {tab === 'reveal_card' && (
          <main style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 28, paddingBlock: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'center', gap: 8 }}>
              {(['liberal', 'fascist', 'leader'] as SecretHitlerRole[]).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRole(r)}
                  className="sh-icon-btn sh-rim"
                  style={{
                    width: 'auto',
                    height: 34,
                    paddingInline: 14,
                    fontSize: 12,
                    fontWeight: 700,
                    color: role === r ? '#ffe3a3' : 'var(--sh-text-subtitle)',
                  }}
                >
                  {r === 'liberal' ? 'ليبرالي' : r === 'fascist' ? 'فاشي' : 'الزعيم السري'}
                </button>
              ))}
            </div>
            <SecretHitlerRoleCard
              role={role}
              envelopeOpened
              allies={
                role === 'fascist'
                  ? [
                      { name: 'سعد', isLeader: true },
                      { name: 'خالد' },
                    ]
                  : []
              }
            />
          </main>
        )}

        {tab === 'policies' && (
          <main
            className="sh-zone"
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 28,
              paddingBlock: 16,
            }}
          >
            <div style={{ width: '100%', textAlign: 'center' }}>
              <p style={{ margin: '0 0 28px', fontSize: 14, fontWeight: 700, color: 'var(--sh-text-title)' }}>
                الرئيس يختار بطاقة لاستبعادها (3 ← 2)
              </p>
              <div className="sh-policy-row">
                {(['liberal', 'fascist', 'liberal'] as const).map((face, i) => (
                  <SecretHitlerPolicyCard
                    key={i}
                    face={face}
                    size="three"
                    selected={selectedPolicy3 === i}
                    dimmed={selectedPolicy3 !== null && selectedPolicy3 !== i}
                    onClick={() => setSelectedPolicy3(i)}
                  />
                ))}
              </div>
            </div>

            <div style={{ width: '100%', textAlign: 'center' }}>
              <p style={{ margin: '0 0 28px', fontSize: 14, fontWeight: 700, color: 'var(--sh-text-title)' }}>
                المستشار يختار بطاقة لإقرارها (2 ← 1)
              </p>
              <div className="sh-policy-row">
                {(['fascist', 'liberal'] as const).map((face, i) => (
                  <SecretHitlerPolicyCard
                    key={i}
                    face={face}
                    size="two"
                    selected={selectedPolicy2 === i}
                    dimmed={selectedPolicy2 !== null && selectedPolicy2 !== i}
                    onClick={() => setSelectedPolicy2(i)}
                  />
                ))}
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <SecretHitlerPolicyCard face="back" size="back-sm" interactive={false} />
              <span style={{ fontSize: 12, color: 'var(--sh-text-subtitle)' }}>
                ظهر بطاقة السياسة (60×88)
              </span>
            </div>
          </main>
        )}

        {tab === 'ballot_vote' && (
          <main className="sh-zone" style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <SecretHitlerBallotModal
              inline
              mode="voting"
              presidentName="فهد"
              chancellorName="نورة"
              votedCount={myVote ? 5 : 4}
              totalPlayers={8}
              myVote={myVote}
              onVote={setMyVote}
            />
          </main>
        )}

        {tab === 'ballot_pass' && (
          <main className="sh-zone" style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12 }}>
            <SecretHitlerBallotModal
              inline
              mode="passed"
              presidentName="فهد"
              chancellorName="نورة"
              voters={MOCK_VOTERS_PASS}
              yesCount={5}
              noCount={3}
              animationKey={stampReplay}
            />
            <button
              type="button"
              className="sh-btn-primary sh-rim"
              style={{ maxWidth: 260, minHeight: 44, fontSize: 13 }}
              onClick={() => setStampReplay((k) => k + 1)}
            >
              إعادة تشغيل حركة الختم (-4deg)
            </button>
          </main>
        )}

        {tab === 'ballot_reject' && (
          <main className="sh-zone" style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12 }}>
            <SecretHitlerBallotModal
              inline
              mode="rejected"
              presidentName="فهد"
              chancellorName="نورة"
              voters={MOCK_VOTERS_REJECT}
              yesCount={3}
              noCount={5}
              failureTracker={2}
              animationKey={stampReplay}
            />
            <button
              type="button"
              className="sh-btn-primary sh-rim"
              style={{ maxWidth: 260, minHeight: 44, fontSize: 13 }}
              onClick={() => setStampReplay((k) => k + 1)}
            >
              إعادة تشغيل حركة الختم (-4deg)
            </button>
          </main>
        )}

        {tab === 'gallery' && (
          <main className="sh-zone" style={{ paddingBlock: 16, display: 'flex', flexDirection: 'column', gap: 22 }}>
            <section>
              <h2 style={{ margin: '0 0 10px', fontSize: 15, color: 'var(--sh-text-title)' }}>
                الأختام (10)
              </h2>
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 16,
                  padding: 18,
                  borderRadius: 12,
                  background: 'var(--sh-modal-paper-bg)',
                }}
              >
                {ALL_STAMPS.map((key) => (
                  <SecretHitlerStamp key={key} stamp={key} width={key === 'secretBallot' || key === 'topSecret' ? 96 : 160} />
                ))}
              </div>
            </section>

            <section>
              <h2 style={{ margin: '0 0 10px', fontSize: 15, color: 'var(--sh-text-title)' }}>
                الميداليات والشعارات (6)
              </h2>
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 14 }}>
                {Object.entries(SH_MEDALLIONS).map(([name, src]) => (
                  <img
                    key={name}
                    src={src}
                    alt={name}
                    style={{ height: 78, width: 'auto', objectFit: 'contain' }}
                  />
                ))}
              </div>
            </section>

            <section>
              <h2 style={{ margin: '0 0 10px', fontSize: 15, color: 'var(--sh-text-title)' }}>
                الأيقونات المسطحة SVG (7)
              </h2>
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 18, alignItems: 'center' }}>
                {Object.entries(SH_ICONS).map(([name, src]) => (
                  <div key={name} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
                    <img src={src} alt={name} style={{ width: 40, height: 40, objectFit: 'contain' }} />
                    <span style={{ fontSize: 10.5, color: 'var(--sh-text-subtitle)' }}>{name}</span>
                  </div>
                ))}
              </div>
            </section>
          </main>
        )}
      </div>

      {switcherBar}
    </div>
  );
}
