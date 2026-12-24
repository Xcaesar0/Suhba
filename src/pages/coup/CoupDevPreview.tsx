import { useState } from 'react';
import { CoupCard } from '../../components/coup/CoupCard';
import { CoupCoinBadge } from '../../components/coup/CoupCoinBadge';
import {
  CoupTable,
  type CoupSeatPlayer,
} from '../../components/coup/CoupTable';
import { CoupQuickCheatSheet } from '../../components/coup/CoupQuickCheatSheet';
import { CoupRulesSheet } from '../../components/coup/CoupRulesSheet';
import { CoupReveal } from './CoupReveal';
import { CoupTableScreen } from './CoupTableScreen';
import { CoupExchange } from './CoupExchange';
import { CoupLoseInfluence } from './CoupLoseInfluence';
import { CoupResults } from './CoupResults';
import type { CoupRole } from '../../lib/coupAssets';
import { COUP_V2_BG_IMAGES } from '../../lib/coupV2Assets';
import type { CoupPublicPlayer, CoupPublicState, CoupStanding } from '../../lib/coupGame';
import '../../styles/coup-v2.css';

type PreviewScreen =
  | 'primitives'
  | 'reveal_idle'
  | 'reveal_holding'
  | 'table_my_turn'
  | 'table_waiting'
  | 'table_mandatory'
  | 'table_targeting'
  | 'resp_foreign_aid'
  | 'resp_steal'
  | 'resp_assassinate'
  | 'resp_observer'
  | 'resp_challenge_block'
  | 'card_swap_actor'
  | 'card_swap_observer'
  | 'ambassador_2'
  | 'ambassador_1'
  | 'lose_2'
  | 'lose_1'
  | 'eliminated'
  | 'results';

const TABS: { id: PreviewScreen; label: string }[] = [
  { id: 'primitives', label: 'الطاولة (2/5/10)' },
  { id: 'reveal_idle', label: 'كشف (مخفي)' },
  { id: 'reveal_holding', label: 'كشف (مكشوف)' },
  { id: 'table_my_turn', label: 'دوري' },
  { id: 'table_waiting', label: 'انتظار' },
  { id: 'table_mandatory', label: 'انقلاب 10+' },
  { id: 'table_targeting', label: 'تحديد هدف' },
  { id: 'resp_foreign_aid', label: 'مساعدة (صد فقط)' },
  { id: 'resp_steal', label: 'سرقة (4 أزرار)' },
  { id: 'resp_assassinate', label: 'اغتيال' },
  { id: 'resp_observer', label: 'مراقب' },
  { id: 'resp_challenge_block', label: 'تحدي الصد' },
  { id: 'card_swap_actor', label: 'استبدال (أنا)' },
  { id: 'card_swap_observer', label: 'استبدال (مراقب)' },
  { id: 'ambassador_2', label: 'السفير (2)' },
  { id: 'ambassador_1', label: 'السفير (1)' },
  { id: 'lose_2', label: 'خسارة (2)' },
  { id: 'lose_1', label: 'خسارة (1)' },
  { id: 'eliminated', label: 'مشاهد' },
  { id: 'results', label: 'النتائج' },
];

const ME_ID = 'me';

const MOCK_PLAYERS: CoupPublicPlayer[] = [
  { userId: ME_ID, displayName: 'أنت', avatarUrl: null, coins: 4, aliveCount: 2, revealedCards: [], isReady: true, isEliminated: false },
  { userId: 'p1', displayName: 'خالد', avatarUrl: null, coins: 7, aliveCount: 2, revealedCards: [], isReady: true, isEliminated: false },
  { userId: 'p2', displayName: 'فهد', avatarUrl: null, coins: 3, aliveCount: 2, revealedCards: [], isReady: true, isEliminated: false },
  { userId: 'p3', displayName: 'نورة', avatarUrl: null, coins: 5, aliveCount: 1, revealedCards: ['duke'], isReady: true, isEliminated: false },
  { userId: 'p4', displayName: 'سعد', avatarUrl: null, coins: 2, aliveCount: 2, revealedCards: [], isReady: true, isEliminated: false },
];

const MOCK_OPPONENTS: CoupSeatPlayer[] = [
  { id: 'p1', name: 'خالد', coins: 7, aliveCards: 2, seatTone: 'amber' },
  { id: 'p2', name: 'فهد', coins: 3, aliveCards: 2, isActiveTurn: true, seatTone: 'active' },
  { id: 'p3', name: 'نورة', coins: 5, aliveCards: 1, lostCards: ['duke'] },
  { id: 'p4', name: 'سعد', coins: 2, aliveCards: 2 },
  { id: 'p5', name: 'ريم', coins: 4, aliveCards: 1, lostCards: ['captain'] },
  { id: 'p6', name: 'عمر', coins: 1, aliveCards: 2, isDisconnected: true },
  { id: 'p7', name: 'لولوة', coins: 6, aliveCards: 2, isChallenged: true, seatTone: 'coral' },
  { id: 'p8', name: 'يوسف', coins: 0, aliveCards: 0, lostCards: ['assassin', 'contessa'], isEliminated: true },
  { id: 'p9', name: 'سارة', coins: 8, aliveCards: 2 },
];

const MOCK_STANDINGS: CoupStanding[] = [
  { userId: 'p2', displayName: 'فهد', avatarUrl: null, coins: 6, aliveCount: 1, isWinner: true },
  { userId: 'p3', displayName: 'نورة', avatarUrl: null, coins: 3, aliveCount: 0, isWinner: false },
  { userId: 'p4', displayName: 'سعد', avatarUrl: null, coins: 2, aliveCount: 0, isWinner: false },
  { userId: 'p1', displayName: 'خالد', avatarUrl: null, coins: 1, aliveCount: 0, isWinner: false },
  { userId: ME_ID, displayName: 'طارق', avatarUrl: null, coins: 0, aliveCount: 0, isWinner: false },
];

function makeBaseState(overrides: Partial<CoupPublicState> = {}): CoupPublicState {
  return {
    room_id: 'dev-coup',
    phase: 'action_select',
    turn_order: [ME_ID, 'p1', 'p2', 'p3', 'p4'],
    active_player_index: 0,
    state_version: 1,
    deck_count: 5,
    pending_action: null,
    pending_block: null,
    passed_user_ids: [],
    lose_influence_queue: [],
    card_swap_target: null,
    deadline_at: null,
    public_players: MOCK_PLAYERS,
    last_log: { text: 'أخذ فهد +3 (الدوق)', type: 'tax', at: new Date().toISOString() },
    winner_id: null,
    standings: null,
    updated_at: new Date().toISOString(),
    ...overrides,
  };
}

export function CoupDevPreview() {
  const [designVersion, setDesignVersion] = useState<'v1' | 'v2'>('v2');
  const [screen, setScreen] = useState<PreviewScreen>('primitives');
  const [playerCount, setPlayerCount] = useState<2 | 5 | 6 | 10>(6);
  const [compactOval, setCompactOval] = useState(false);
  const [showRevealedChip, setShowRevealedChip] = useState(false);
  const [targetingMode, setTargetingMode] = useState(false);
  const [deckInteractive, setDeckInteractive] = useState(false);
  const [selectedTargetId, setSelectedTargetId] = useState<string | null>(null);
  const [selectedCard, setSelectedCard] = useState<CoupRole>('duke');
  const [cheatOpen, setCheatOpen] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);

  const noop = () => {};
  const myCards: CoupRole[] = ['duke', 'assassin'];
  const opponents = MOCK_OPPONENTS.slice(0, playerCount - 1);
  const deckCount =
    playerCount <= 6
      ? 15 - playerCount * 2
      : playerCount <= 8
        ? 20 - playerCount * 2
        : 25 - playerCount * 2;

  const switcher = (
    <nav
      dir="rtl"
      aria-label="حالات المعاينة"
      style={{
        width: '100%',
        background: '#090909',
        padding: '8px 10px',
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'center',
        alignItems: 'center',
        gap: '6px',
        position: 'relative',
        zIndex: 50,
      }}
    >
      <div
        role="group"
        aria-label="نسخة التصميم"
        style={{
          display: 'inline-flex',
          gap: '4px',
          padding: '2px',
          borderRadius: '99px',
          background: '#141414',
          marginInlineEnd: '6px',
        }}
      >
        {(['v1', 'v2'] as const).map((ver) => {
          const isVer = designVersion === ver;
          return (
            <button
              key={ver}
              type="button"
              className={isVer ? 'rim-emerald' : 'rim-subtle'}
              onClick={() => setDesignVersion(ver)}
              style={{
                padding: '4px 11px',
                borderRadius: '99px',
                background: isVer ? 'rgba(214,179,106,0.26)' : 'transparent',
                color: isVer ? '#ffdf9c' : '#a3a3a3',
                fontSize: '11px',
                fontWeight: 800,
                cursor: 'pointer',
                textTransform: 'uppercase',
              }}
            >
              {ver}
            </button>
          );
        })}
      </div>

      {TABS.map((t) => {
        const active = screen === t.id;
        return (
          <button
            key={t.id}
            type="button"
            className={active ? 'rim-emerald' : 'rim-subtle'}
            onClick={() => setScreen(t.id)}
            style={{
              padding: '5px 10px',
              borderRadius: '99px',
              background: active ? 'rgba(16,185,129,0.22)' : '#141414',
              color: active ? '#34d399' : '#d4d4d4',
              fontSize: '11px',
              fontWeight: 600,
              cursor: 'pointer',
              whiteSpace: 'nowrap',
            }}
          >
            {t.label}
          </button>
        );
      })}

      <button
        type="button"
        className="rim-subtle"
        onClick={() => setCheatOpen(true)}
        style={{
          padding: '5px 10px',
          borderRadius: '99px',
          background: '#1e1731',
          color: '#ffdf9c',
          fontSize: '11px',
          fontWeight: 700,
          cursor: 'pointer',
          whiteSpace: 'nowrap',
        }}
      >
        دليل الشخصيات
      </button>
    </nav>
  );

  let body: React.ReactNode = null;

  if (screen === 'reveal_idle' || screen === 'reveal_holding') {
    body = (
      <CoupReveal
        cards={myCards}
        coins={2}
        isReady={false}
        readyCount={2}
        totalCount={5}
        forceHolding={screen === 'reveal_holding' ? true : undefined}
        onOpenMenu={() => setCheatOpen(true)}
        onReady={noop}
      />
    );
  } else if (screen === 'table_my_turn') {
    body = (
      <CoupTableScreen
        state={makeBaseState()}
        myCards={myCards}
        currentUserId={ME_ID}
        secondsLeft={null}
        totalSeconds={null}
        onOpenMenu={() => setCheatOpen(true)}
        onDeclareAction={noop}
        onRespond={noop}
        onDrawReplacement={noop}
      />
    );
  } else if (screen === 'table_waiting') {
    body = (
      <CoupTableScreen
        state={makeBaseState({ active_player_index: 2 })}
        myCards={myCards}
        currentUserId={ME_ID}
        secondsLeft={null}
        totalSeconds={null}
        onOpenMenu={() => setCheatOpen(true)}
        onDeclareAction={noop}
        onRespond={noop}
        onDrawReplacement={noop}
      />
    );
  } else if (screen === 'table_mandatory') {
    body = (
      <CoupTableScreen
        state={makeBaseState({
          public_players: MOCK_PLAYERS.map((p) =>
            p.userId === ME_ID ? { ...p, coins: 10 } : p,
          ),
        })}
        myCards={myCards}
        currentUserId={ME_ID}
        secondsLeft={null}
        totalSeconds={null}
        onOpenMenu={() => setCheatOpen(true)}
        onDeclareAction={noop}
        onRespond={noop}
        onDrawReplacement={noop}
      />
    );
  } else if (screen === 'table_targeting') {
    body = (
      <CoupTableScreen
        state={makeBaseState({
          public_players: MOCK_PLAYERS.map((p) =>
            p.userId === ME_ID ? { ...p, coins: 8 } : p,
          ),
        })}
        myCards={myCards}
        currentUserId={ME_ID}
        secondsLeft={null}
        totalSeconds={null}
        forcePendingTargetAction="coup"
        onOpenMenu={() => setCheatOpen(true)}
        onDeclareAction={noop}
        onRespond={noop}
        onDrawReplacement={noop}
      />
    );
  } else if (screen === 'resp_foreign_aid') {
    body = (
      <CoupTableScreen
        state={makeBaseState({
          phase: 'response_window',
          active_player_index: 2,
          pending_action: { type: 'foreign_aid', actorId: 'p2', targetId: null, claimedRole: null, costPaid: 0 },
          passed_user_ids: ['p1'],
        })}
        myCards={myCards}
        currentUserId={ME_ID}
        secondsLeft={12}
        totalSeconds={20}
        onOpenMenu={() => setCheatOpen(true)}
        onDeclareAction={noop}
        onRespond={noop}
        onDrawReplacement={noop}
      />
    );
  } else if (screen === 'resp_steal') {
    body = (
      <CoupTableScreen
        state={makeBaseState({
          phase: 'response_window',
          active_player_index: 2,
          pending_action: { type: 'steal', actorId: 'p2', targetId: ME_ID, claimedRole: 'captain', costPaid: 0 },
          passed_user_ids: ['p1', 'p3'],
        })}
        myCards={myCards}
        currentUserId={ME_ID}
        secondsLeft={14}
        totalSeconds={20}
        onOpenMenu={() => setCheatOpen(true)}
        onDeclareAction={noop}
        onRespond={noop}
        onDrawReplacement={noop}
      />
    );
  } else if (screen === 'resp_assassinate') {
    body = (
      <CoupTableScreen
        state={makeBaseState({
          phase: 'response_window',
          active_player_index: 2,
          pending_action: { type: 'assassinate', actorId: 'p2', targetId: ME_ID, claimedRole: 'assassin', costPaid: 3 },
          passed_user_ids: ['p1'],
        })}
        myCards={myCards}
        currentUserId={ME_ID}
        secondsLeft={11}
        totalSeconds={20}
        onOpenMenu={() => setCheatOpen(true)}
        onDeclareAction={noop}
        onRespond={noop}
        onDrawReplacement={noop}
      />
    );
  } else if (screen === 'resp_observer') {
    body = (
      <CoupTableScreen
        state={makeBaseState({
          phase: 'response_window',
          active_player_index: 2,
          pending_action: { type: 'tax', actorId: 'p2', targetId: null, claimedRole: 'duke', costPaid: 0 },
          passed_user_ids: ['p4'],
        })}
        myCards={myCards}
        currentUserId={ME_ID}
        secondsLeft={9}
        totalSeconds={15}
        onOpenMenu={() => setCheatOpen(true)}
        onDeclareAction={noop}
        onRespond={noop}
        onDrawReplacement={noop}
      />
    );
  } else if (screen === 'resp_challenge_block') {
    body = (
      <CoupTableScreen
        state={makeBaseState({
          phase: 'response_window',
          active_player_index: 2,
          pending_action: { type: 'assassinate', actorId: 'p2', targetId: 'p3', claimedRole: 'assassin', costPaid: 3 },
          pending_block: { blockerId: 'p3', claimedRole: 'contessa' },
          passed_user_ids: ['p1', 'p4'],
        })}
        myCards={myCards}
        currentUserId={ME_ID}
        secondsLeft={10}
        totalSeconds={20}
        onOpenMenu={() => setCheatOpen(true)}
        onDeclareAction={noop}
        onRespond={noop}
        onDrawReplacement={noop}
      />
    );
  } else if (screen === 'card_swap_actor' || screen === 'card_swap_observer') {
    body = (
      <CoupTableScreen
        state={makeBaseState({
          phase: 'card_swap_draw',
          card_swap_target: {
            userId: screen === 'card_swap_actor' ? ME_ID : 'p2',
            roleToReplace: 'contessa',
            autoDrawAt: new Date(Date.now() + 4000).toISOString(),
          },
          lose_influence_queue:
            screen === 'card_swap_observer'
              ? [{ userId: 'p3', reason: 'failed_challenge', count: 1 }]
              : [],
          last_log: {
            text: 'أثبت فهد امتلاكه للكونتيسة ويخسر سالم ورقة',
            type: 'challenge_failed',
            at: new Date().toISOString(),
          },
        })}
        myCards={['contessa', 'duke']}
        currentUserId={ME_ID}
        secondsLeft={4}
        totalSeconds={10}
        onOpenMenu={() => setCheatOpen(true)}
        onDeclareAction={noop}
        onRespond={noop}
        onDrawReplacement={noop}
      />
    );
  } else if (screen === 'ambassador_2') {
    body = (
      <CoupExchange
        poolCards={['contessa', 'duke', 'captain', 'ambassador']}
        keepCount={2}
        onOpenMenu={() => setCheatOpen(true)}
        onConfirm={noop}
      />
    );
  } else if (screen === 'ambassador_1') {
    body = (
      <CoupExchange
        poolCards={['duke', 'contessa', 'ambassador']}
        keepCount={1}
        onOpenMenu={() => setCheatOpen(true)}
        onConfirm={noop}
      />
    );
  } else if (screen === 'lose_2') {
    body = (
      <CoupLoseInfluence
        cards={['assassin', 'duke']}
        reasonText="خسرت التحدي ضد فهد — ستُكشف هذه الورقة للجميع"
        onOpenMenu={() => setCheatOpen(true)}
        onConfirm={noop}
      />
    );
  } else if (screen === 'lose_1') {
    body = (
      <CoupLoseInfluence
        cards={['contessa']}
        reasonText="تعرّضت لانقلاب من فهد"
        onOpenMenu={() => setCheatOpen(true)}
        onConfirm={noop}
      />
    );
  } else if (screen === 'eliminated') {
    body = (
      <CoupTableScreen
        state={makeBaseState({
          active_player_index: 2,
          public_players: MOCK_PLAYERS.map((p) =>
            p.userId === ME_ID
              ? { ...p, aliveCount: 0, isEliminated: true, revealedCards: ['assassin', 'duke'] }
              : p,
          ),
        })}
        myCards={[]}
        currentUserId={ME_ID}
        secondsLeft={null}
        totalSeconds={null}
        onOpenMenu={() => setCheatOpen(true)}
        onDeclareAction={noop}
        onRespond={noop}
        onDrawReplacement={noop}
      />
    );
  } else if (screen === 'results') {
    body = (
      <CoupResults
        standings={MOCK_STANDINGS}
        players={MOCK_PLAYERS.map((p) =>
          p.userId === 'p2' ? { ...p, revealedCards: ['contessa'] } : p,
        )}
        currentUserId={ME_ID}
        isHost
        onOpenMenu={() => setCheatOpen(true)}
        onPlayAgain={noop}
        onBackToLobby={noop}
      />
    );
  } else if (designVersion === 'v2') {
    body = (
      <main
        dir="rtl"
        className="coup-v2"
        style={{
          position: 'relative',
          minHeight: '100dvh',
          background: 'linear-gradient(180deg, #0a0817 0%, #17102f 35%, #0a0716 100%)',
          color: '#ffffff',
          padding: '16px 12px 64px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '22px',
          overflowX: 'hidden',
        }}
      >
        <img
          src={COUP_V2_BG_IMAGES.room}
          alt=""
          aria-hidden="true"
          className="coup-v2-bg-layer"
          draggable={false}
        />
        <div className="coup-v2-bg-falloff" aria-hidden="true" />

        <div
          style={{
            position: 'relative',
            zIndex: 2,
            width: '100%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '22px',
          }}
        >
          <header
            style={{
              width: '100%',
              maxWidth: '640px',
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '10px',
              paddingInline: '4px',
            }}
          >
            <h1 style={{ margin: 0, fontSize: '15px', fontWeight: 700, color: '#ffdf9c' }}>
              معاينة الانقلاب V2 (<span dir="ltr">2–10</span> لاعبين)
            </h1>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
              {([2, 5, 6, 10] as const).map((count) => {
                const active = playerCount === count;
                return (
                  <button
                    key={count}
                    type="button"
                    className="coup-v2-rim"
                    onClick={() => setPlayerCount(count)}
                    style={{
                      ['--rim' as string]: active
                        ? 'linear-gradient(180deg, #fff4d6 0%, #94703a 100%)'
                        : 'linear-gradient(180deg, rgba(164,139,230,0.6) 0%, rgba(141,120,201,0.2) 100%)',
                      ['--rim-width' as string]: '1px',
                      padding: '5px 11px',
                      borderRadius: '99px',
                      background: active
                        ? 'linear-gradient(180deg, #ffe3a6 0%, #d09a47 100%)'
                        : 'linear-gradient(180deg, #2b2050 0%, #191132 100%)',
                      color: active ? '#1a1026' : '#e8def5',
                      fontSize: '12px',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    <span dir="ltr">{count}</span> لاعبين
                  </button>
                );
              })}
            </div>
          </header>

          <div style={{ width: '100%', display: 'flex', justifyContent: 'center' }}>
            <CoupTable
              variant="v2"
              compactOval={compactOval}
              opponents={opponents}
              deckCount={deckCount}
              lastActionText="أخذ فهد +3 (الدوق)"
              lastActionTone="emerald"
              revealedChip={
                showRevealedChip ? { role: 'contessa', label: 'الكونتيسة' } : null
              }
              targetingMode={targetingMode}
              selectedTargetId={selectedTargetId}
              onSelectTarget={setSelectedTargetId}
              deckInteractive={deckInteractive}
              onDeckClick={() => setDeckInteractive(false)}
            />
          </div>

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'center',
              gap: '8px',
              maxWidth: '640px',
            }}
          >
            {[
              {
                label: compactOval ? 'الطاولة: مدمجة' : 'الطاولة: رئيسية',
                active: compactOval,
                onClick: () => setCompactOval((v) => !v),
              },
              {
                label: targetingMode ? 'إيقاف تحديد الهدف' : 'تفعيل تحديد الهدف',
                active: targetingMode,
                onClick: () => setTargetingMode((v) => !v),
              },
              {
                label: deckInteractive ? 'إيقاف توهج الكومة' : 'تفعيل توهج الكومة',
                active: deckInteractive,
                onClick: () => setDeckInteractive((v) => !v),
              },
              {
                label: showRevealedChip ? 'إخفاء الورقة المكشوفة' : 'إظهار الورقة المكشوفة',
                active: showRevealedChip,
                onClick: () => setShowRevealedChip((v) => !v),
              },
            ].map((btn) => (
              <button
                key={btn.label}
                type="button"
                className="coup-v2-rim"
                onClick={btn.onClick}
                style={{
                  ['--rim' as string]: btn.active
                    ? 'linear-gradient(180deg, #34d399 0%, rgba(52,211,153,0.4) 100%)'
                    : 'linear-gradient(180deg, rgba(164,139,230,0.58) 0%, rgba(141,120,201,0.18) 100%)',
                  ['--rim-width' as string]: '1px',
                  padding: '7px 13px',
                  borderRadius: '14px',
                  background: btn.active
                    ? 'linear-gradient(180deg, #1b4238 0%, #10241f 100%)'
                    : 'linear-gradient(180deg, #2c2244 0%, #1e1731 100%)',
                  color: btn.active ? '#c5f7e1' : '#e8def5',
                  fontSize: '11.5px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                {btn.label}
              </button>
            ))}
          </div>

          <section style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px' }}>
            <h2 style={{ margin: 0, fontSize: '13px', fontWeight: 700, color: '#e8def5' }}>
              شارات العملات V2
            </h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', justifyContent: 'center' }}>
              <CoupCoinBadge count={7} size="sm" variant="v2" />
              <CoupCoinBadge count={3} size="md" variant="v2" />
              <CoupCoinBadge count={4} suffix="عملات" size="lg" variant="v2" />
            </div>
          </section>

          <section style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '14px', maxWidth: '640px' }}>
            <h2 style={{ margin: 0, fontSize: '13px', fontWeight: 700, color: '#e8def5', textAlign: 'center' }}>
              أوراق الانقلاب V2 (الدوق، القاتل، كابتن، السفير، الكونتيسة، الظهر)
            </h2>
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'center',
                gap: '14px',
                paddingTop: '12px',
              }}
            >
              <CoupCard variant="v2" role="back" size="sm" />
              {(['duke', 'assassin', 'captain', 'ambassador'] as CoupRole[]).map((role) => (
                <CoupCard
                  key={role}
                  variant="v2"
                  role={role}
                  size="sm"
                  revealed
                  selected={selectedCard === role}
                  rimTone={role === 'assassin' ? 'coral' : role === 'captain' ? 'gold' : 'emerald'}
                  badge={role === 'duke' ? '✓ احتفاظ' : undefined}
                  onClick={() => setSelectedCard(role)}
                />
              ))}
              <CoupCard
                variant="v2"
                role="contessa"
                size="sm"
                dimmed
                badge="تُعاد للكومة"
                badgeTone="muted"
              />
              <CoupCard
                variant="v2"
                role="captain"
                size="sm"
                revealed
                lost
                badge="مكشوفة"
                badgeTone="muted"
              />
            </div>
          </section>
        </div>
      </main>
    );
  } else {
    body = (
      <main
        dir="rtl"
        style={{
          minHeight: '100dvh',
          backgroundColor: '#000000',
          color: '#f5f5f5',
          padding: '16px 12px 48px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '20px',
        }}
      >
        <header
          style={{
            width: '100%',
            maxWidth: '720px',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
          }}
        >
          <h1 style={{ margin: 0, fontSize: '16px', fontWeight: 700 }}>
            معاينة الانقلاب (<span dir="ltr">2–10</span> لاعبين)
          </h1>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
            {([2, 5, 6, 10] as const).map((count) => {
              const active = playerCount === count;
              return (
                <button
                  key={count}
                  type="button"
                  className={active ? 'rim-emerald' : 'rim-button'}
                  onClick={() => setPlayerCount(count)}
                  style={{
                    padding: '6px 12px',
                    borderRadius: '99px',
                    background: active
                      ? 'linear-gradient(180deg, rgba(16,185,129,0.28) 0%, rgba(6,78,59,0.2) 100%)'
                      : 'linear-gradient(180deg, #242424 0%, #111111 100%)',
                    color: active ? '#34d399' : '#f5f5f5',
                    fontSize: '12px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  <span dir="ltr">{count}</span> لاعبين
                </button>
              );
            })}
          </div>
        </header>

        <div style={{ width: '100%', display: 'flex', justifyContent: 'center' }}>
          <CoupTable
            opponents={opponents}
            deckCount={deckCount}
            lastActionText="أخذ فهد +3 (الدوق)"
            targetingMode={targetingMode}
            selectedTargetId={selectedTargetId}
            onSelectTarget={setSelectedTargetId}
            deckInteractive={deckInteractive}
            onDeckClick={() => setDeckInteractive(false)}
          />
        </div>

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'center',
            gap: '8px',
            maxWidth: '720px',
          }}
        >
          <button
            type="button"
            className={targetingMode ? 'rim-emerald' : 'rim-button'}
            onClick={() => setTargetingMode((v) => !v)}
            style={{ padding: '8px 14px', borderRadius: '14px', background: '#151515', color: targetingMode ? '#34d399' : '#f5f5f5', fontSize: '12px', fontWeight: 600, cursor: 'pointer' }}
          >
            {targetingMode ? 'إيقاف تحديد الخصم' : 'تفعيل تحديد الخصم'}
          </button>
          <button
            type="button"
            className={deckInteractive ? 'rim-emerald' : 'rim-button'}
            onClick={() => setDeckInteractive((v) => !v)}
            style={{ padding: '8px 14px', borderRadius: '14px', background: '#151515', color: deckInteractive ? '#34d399' : '#f5f5f5', fontSize: '12px', fontWeight: 600, cursor: 'pointer' }}
          >
            {deckInteractive ? 'إيقاف توهج الكومة' : 'تفعيل توهج الكومة'}
          </button>
          <button
            type="button"
            className="rim-button"
            onClick={() => setCheatOpen(true)}
            style={{ padding: '8px 14px', borderRadius: '14px', background: '#151515', color: '#f5f5f5', fontSize: '12px', fontWeight: 600, cursor: 'pointer' }}
          >
            دليل الشخصيات السريع
          </button>
          <button
            type="button"
            className="rim-button"
            onClick={() => setRulesOpen(true)}
            style={{ padding: '8px 14px', borderRadius: '14px', background: '#151515', color: '#f5f5f5', fontSize: '12px', fontWeight: 600, cursor: 'pointer' }}
          >
            ورقة القواعد
          </button>
        </div>

        <section style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px' }}>
          <h2 style={{ margin: 0, fontSize: '13px', fontWeight: 700, color: '#9c9c9c' }}>شارات العملات</h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <CoupCoinBadge count={7} size="sm" />
            <CoupCoinBadge count={3} size="md" />
            <CoupCoinBadge count={4} suffix="عملات" size="lg" />
          </div>
        </section>

        <section style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' }}>
          <h2 style={{ margin: 0, fontSize: '13px', fontWeight: 700, color: '#9c9c9c' }}>
            أوراق الانقلاب (كابتن، الدوق، القاتل، السفير، الكونتيسة، الظهر)
          </h2>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '12px', paddingTop: '10px' }}>
            <CoupCard role="back" size="sm" />
            {(['duke', 'assassin', 'captain', 'ambassador'] as CoupRole[]).map((role) => (
              <CoupCard
                key={role}
                role={role}
                size="sm"
                revealed
                selected={selectedCard === role}
                badge={role === 'duke' ? '✓ احتفاظ' : undefined}
                onClick={() => setSelectedCard(role)}
              />
            ))}
            <CoupCard role="contessa" size="sm" dimmed badge="تُعاد للكومة" badgeTone="muted" />
          </div>
        </section>
      </main>
    );
  }

  return (
    <div style={{ minHeight: '100dvh', backgroundColor: '#000000' }}>
      {switcher}
      {designVersion === 'v2' ? (
        <div className="coup-v2 coup-v2-shell" dir="rtl">
          <img
            src={COUP_V2_BG_IMAGES.room}
            alt=""
            aria-hidden="true"
            className="coup-v2-bg-layer"
            draggable={false}
          />
          <div className="coup-v2-bg-falloff" aria-hidden="true" />
          {body}
        </div>
      ) : (
        body
      )}
      <CoupQuickCheatSheet open={cheatOpen} onClose={() => setCheatOpen(false)} />
      <CoupRulesSheet open={rulesOpen} onClose={() => setRulesOpen(false)} />
    </div>
  );
}

export default CoupDevPreview;
