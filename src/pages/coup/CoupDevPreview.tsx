import { useState } from 'react';
import { CoupCard } from '../../components/coup/CoupCard';
import { CoupCoinBadge } from '../../components/coup/CoupCoinBadge';
import {
  CoupTable,
  type CoupSeatPlayer,
} from '../../components/coup/CoupTable';
import { CoupQuickCheatSheet } from '../../components/coup/CoupQuickCheatSheet';
import { CoupRulesSheet } from '../../components/coup/CoupRulesSheet';

const MOCK_OPPONENTS: CoupSeatPlayer[] = [
  { id: 'p1', name: 'خالد', coins: 7, aliveCards: 2 },
  { id: 'p2', name: 'فهد', coins: 3, aliveCards: 2, isActiveTurn: true },
  { id: 'p3', name: 'نورة', coins: 5, aliveCards: 1, lostCards: ['duke'] },
  { id: 'p4', name: 'سعد', coins: 2, aliveCards: 2 },
  { id: 'p5', name: 'ريم', coins: 4, aliveCards: 1, lostCards: ['captain'] },
  { id: 'p6', name: 'عمر', coins: 1, aliveCards: 2, isDisconnected: true },
  { id: 'p7', name: 'لولوة', coins: 6, aliveCards: 2, isChallenged: true },
  { id: 'p8', name: 'يوسف', coins: 0, aliveCards: 0, lostCards: ['assassin', 'contessa'], isEliminated: true },
  { id: 'p9', name: 'سارة', coins: 8, aliveCards: 2 },
];

type PlayerCountMode = 2 | 5 | 10;

export function CoupDevPreview() {
  const [playerCount, setPlayerCount] = useState<PlayerCountMode>(5);
  const [targetingMode, setTargetingMode] = useState(false);
  const [deckInteractive, setDeckInteractive] = useState(false);
  const [selectedTargetId, setSelectedTargetId] = useState<string | null>(null);
  const [selectedCard, setSelectedCard] = useState<string | null>('duke');
  const [cheatOpen, setCheatOpen] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);

  const opponents = MOCK_OPPONENTS.slice(0, playerCount - 1);
  const deckCount = playerCount <= 6 ? 15 - playerCount * 2 : playerCount <= 8 ? 20 - playerCount * 2 : 25 - playerCount * 2;

  return (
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
          {([2, 5, 10] as PlayerCountMode[]).map((count) => {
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

      {/* Interactive Table */}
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

      {/* Controls */}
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
          style={{
            padding: '8px 14px',
            borderRadius: '14px',
            background: '#151515',
            color: targetingMode ? '#34d399' : '#f5f5f5',
            fontSize: '12px',
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          {targetingMode ? 'إيقاف تحديد الخصم' : 'تفعيل تحديد الخصم'}
        </button>

        <button
          type="button"
          className={deckInteractive ? 'rim-emerald' : 'rim-button'}
          onClick={() => setDeckInteractive((v) => !v)}
          style={{
            padding: '8px 14px',
            borderRadius: '14px',
            background: '#151515',
            color: deckInteractive ? '#34d399' : '#f5f5f5',
            fontSize: '12px',
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          {deckInteractive ? 'إيقاف توهج الكومة' : 'تفعيل توهج الكومة'}
        </button>

        <button
          type="button"
          className="rim-button"
          onClick={() => setCheatOpen(true)}
          style={{
            padding: '8px 14px',
            borderRadius: '14px',
            background: '#151515',
            color: '#f5f5f5',
            fontSize: '12px',
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          دليل الشخصيات السريع
        </button>

        <button
          type="button"
          className="rim-button"
          onClick={() => setRulesOpen(true)}
          style={{
            padding: '8px 14px',
            borderRadius: '14px',
            background: '#151515',
            color: '#f5f5f5',
            fontSize: '12px',
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          ورقة القواعد
        </button>
      </div>

      {/* Coin Badges */}
      <section
        style={{
          width: '100%',
          maxWidth: '720px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '10px',
        }}
      >
        <h2 style={{ margin: 0, fontSize: '13px', fontWeight: 700, color: '#9c9c9c' }}>
          شارات العملات
        </h2>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <CoupCoinBadge count={7} size="sm" />
          <CoupCoinBadge count={3} size="md" />
          <CoupCoinBadge count={4} suffix="عملات" size="lg" />
        </div>
      </section>

      {/* Cards Showcase */}
      <section
        style={{
          width: '100%',
          maxWidth: '720px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '12px',
        }}
      >
        <h2 style={{ margin: 0, fontSize: '13px', fontWeight: 700, color: '#9c9c9c' }}>
          أوراق الانقلاب (كابتن، الدوق، القاتل، السفير، الكونتيسة، الظهر)
        </h2>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'center',
            gap: '12px',
            paddingTop: '10px',
          }}
        >
          <CoupCard role="back" size="sm" />
          <CoupCard
            role="duke"
            size="sm"
            revealed
            selected={selectedCard === 'duke'}
            badge="✓ احتفاظ"
            onClick={() => setSelectedCard('duke')}
          />
          <CoupCard
            role="assassin"
            size="sm"
            revealed
            selected={selectedCard === 'assassin'}
            onClick={() => setSelectedCard('assassin')}
          />
          <CoupCard
            role="captain"
            size="sm"
            revealed
            selected={selectedCard === 'captain'}
            onClick={() => setSelectedCard('captain')}
          />
          <CoupCard
            role="ambassador"
            size="sm"
            revealed
            selected={selectedCard === 'ambassador'}
            onClick={() => setSelectedCard('ambassador')}
          />
          <CoupCard
            role="contessa"
            size="sm"
            dimmed
            badge="تُعاد للكومة"
            badgeTone="muted"
          />
        </div>
      </section>

      <CoupQuickCheatSheet open={cheatOpen} onClose={() => setCheatOpen(false)} />
      <CoupRulesSheet open={rulesOpen} onClose={() => setRulesOpen(false)} />
    </main>
  );
}

export default CoupDevPreview;
