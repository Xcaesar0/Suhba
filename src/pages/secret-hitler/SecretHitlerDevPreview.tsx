import { useEffect, useState } from 'react';
import {
  SecretHitlerBallotModal,
  SecretHitlerPolicyBoards,
  SecretHitlerPolicyCard,
  SecretHitlerRoleCard,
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
  | 'gallery';

const TABS: { id: PreviewTab; label: string }[] = [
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

const OPPONENTS_8: SecretHitlerSeatPlayer[] = [
  { id: 'p1', name: 'فهد', state: 'president', roleLabel: 'الرئيس' },
  { id: 'p2', name: 'نورة', state: 'nominee', roleLabel: 'مستشار؟', selectable: true },
  { id: 'p3', name: 'خالد', state: 'eligible', selectable: true },
  { id: 'p4', name: 'سعد', state: 'default' },
  { id: 'p5', name: 'ريم', state: 'eligible-target', selectable: true },
  { id: 'p6', name: 'عمر', state: 'target', roleLabel: 'مُستهدف' },
  { id: 'p7', name: 'سارة', state: 'default', isEliminated: true, roleLabel: 'مُقصى' },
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
  { id: 'v4', name: 'خالد', vote: 'yes' },
  { id: 'v5', name: 'أنت', vote: 'yes' },
  { id: 'v6', name: 'عمر', vote: 'no' },
  { id: 'v7', name: 'سعد', vote: 'no' },
  { id: 'v8', name: 'ريم', vote: 'no' },
];

const MOCK_VOTERS_REJECT: BallotVoterRow[] = [
  { id: 'v1', name: 'فهد', vote: 'yes' },
  { id: 'v2', name: 'نورة', vote: 'yes' },
  { id: 'v3', name: 'خالد', vote: 'yes' },
  { id: 'v4', name: 'عمر', vote: 'no' },
  { id: 'v5', name: 'سارة', vote: 'no' },
  { id: 'v6', name: 'سعد', vote: 'no' },
  { id: 'v7', name: 'ريم', vote: 'no' },
  { id: 'v8', name: 'أنت', vote: 'no' },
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

  useEffect(() => {
    void preloadSecretHitlerAssets();
  }, []);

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
    <div className="sh-root" dir="rtl">
      {/* Full-bleed split background (279:3705) */}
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

        {/* Compact DEV-only switcher bar */}
        <nav
          aria-label="تبديل معاينات هتلر السري"
          style={{
            position: 'relative',
            zIndex: 30,
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'center',
            gap: 6,
            padding: '4px 12px 10px',
            maxWidth: 640,
            marginInline: 'auto',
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
                  if (t.id === 'ballot_pass' || t.id === 'ballot_reject') {
                    setStampReplay((k) => k + 1);
                  }
                }}
                style={{
                  border: 0,
                  borderRadius: 99,
                  padding: '5px 10px',
                  fontSize: 11,
                  fontWeight: 700,
                  cursor: 'pointer',
                  background: active
                    ? 'linear-gradient(180deg, #ebd9a8 0%, #b98a3f 100%)'
                    : 'rgba(20, 15, 11, 0.85)',
                  color: active ? '#1d1408' : '#e6d8b4',
                  boxShadow: active
                    ? '0 2px 10px rgba(224, 188, 115, 0.35)'
                    : 'inset 0 1px 0 rgba(255, 241, 204, 0.14)',
                }}
              >
                {t.label}
              </button>
            );
          })}
        </nav>

        {/* TABLE 8 / 5 / 10 */}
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

        {/* ENVELOPE STAGE */}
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

        {/* ROLE CARD HOLD-TO-REVEAL STAGE */}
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
              allies={[
                { name: 'سعد', isLeader: true },
                { name: 'خالد' },
              ]}
            />
          </main>
        )}

        {/* LEGISLATIVE POLICY CARDS */}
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

        {/* BALLOT MODALS */}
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

        {/* ASSETS & STAMPS GALLERY */}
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
    </div>
  );
}
