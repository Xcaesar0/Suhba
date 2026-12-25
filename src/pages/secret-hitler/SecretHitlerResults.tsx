import { useMemo } from 'react';
import {
  SecretHitlerStamp,
  SecretHitlerTopBar,
} from '../../components/secret-hitler';
import { SH_BG_IMAGES } from '../../lib/secretHitlerAssets';
import type {
  ShPublicPlayer,
  ShRole,
  ShWinner,
} from '../../lib/secretHitlerGame';

export interface SecretHitlerResultsProps {
  winner: ShWinner;
  winReason: string | null;
  liberalPolicies: number;
  fascistPolicies: number;
  players: ShPublicPlayer[];
  alivePlayerIds: string[];
  revealedRoles: Record<string, ShRole> | null;
  currentUserId: string;
  isHost: boolean;
  busy?: boolean;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onOpenMenu: () => void;
  onPlayAgain: () => void;
  onBackToLobby: () => void;
  onLeaveRoom: () => void;
}

function mapWinReason(reason: string | null, winner: ShWinner): string {
  switch (reason) {
    case 'five_liberal_policies':
      return 'تم إقرار 5 سياسات ليبرالية';
    case 'leader_executed':
      return 'تم إعدام الزعيم السري';
    case 'six_fascist_policies':
      return 'تم إقرار 6 سياسات فاشية';
    case 'leader_elected_chancellor':
      return 'تم تعيين الزعيم السري مستشاراً بعد إقرار 3 سياسات فاشية';
    default:
      return winner === 'liberal'
        ? 'انتصر فريق الليبراليين'
        : 'انتصر فريق الفاشيين';
  }
}

function roleLabel(role: ShRole): string {
  if (role === 'liberal') return 'ليبرالي';
  if (role === 'fascist') return 'فاشي';
  return 'الزعيم السري';
}

export function SecretHitlerResults({
  winner,
  winReason,
  liberalPolicies,
  fascistPolicies,
  players,
  alivePlayerIds,
  revealedRoles,
  currentUserId,
  isHost,
  busy = false,
  soundEnabled,
  onToggleSound,
  onOpenMenu,
  onPlayAgain,
  onBackToLobby,
  onLeaveRoom,
}: SecretHitlerResultsProps) {
  const isLiberalWin = winner === 'liberal';
  const aliveSet = useMemo(() => new Set(alivePlayerIds), [alivePlayerIds]);

  const sortedPlayers = useMemo(() => {
    const order = { leader: 0, fascist: 1, liberal: 2 };
    return [...players].sort((a, b) => {
      const ra = revealedRoles?.[a.userId] ?? 'liberal';
      const rb = revealedRoles?.[b.userId] ?? 'liberal';
      return order[ra] - order[rb];
    });
  }, [players, revealedRoles]);

  return (
    <div className="sh-root" dir="rtl">
      <div className="sh-bg" aria-hidden="true">
        <img
          src={SH_BG_IMAGES.woodDesk}
          alt=""
          className="sh-bg__img"
          draggable={false}
        />
      </div>
      <div
        className={`sh-ambient-tint sh-ambient-tint--visible sh-ambient-tint--${isLiberalWin ? 'liberal' : 'fascist'}`}
        aria-hidden="true"
      />

      <div className="sh-screen">
        <SecretHitlerTopBar
          phaseLabel="نهاية الجلسة"
          soundEnabled={soundEnabled}
          onToggleSound={onToggleSound}
          onOpenMenu={onOpenMenu}
        />

        <main className="sh-results sh-zone">
          <section className="sh-results__hero sh-rim">
            <span className="sh-ballot__kicker">
              {isLiberalWin ? 'انتصار رسمي' : 'انقلاب ناجح'}
            </span>
            <div style={{ marginBlock: '14px 20px', display: 'flex', justifyContent: 'center' }}>
              <SecretHitlerStamp
                stamp={isLiberalWin ? 'winLiberal' : 'winFascist'}
                angle={-10}
                startAngle={-15}
                opacity={0.86}
                slam
                width={196}
              />
            </div>
            <h1 className="sh-results__title">
              {isLiberalWin ? 'فاز الليبراليون!' : 'فاز الفاشيون!'}
            </h1>
            <p className="sh-results__reason">
              {mapWinReason(winReason, winner)}
            </p>
            <div className="sh-results__scores">
              <span className="sh-dossier-pill sh-dossier-pill--liberal">
                {`ليبرالي: ${liberalPolicies}/5`}
              </span>
              <span className="sh-dossier-pill sh-dossier-pill--fascist">
                {`فاشي: ${fascistPolicies}/6`}
              </span>
            </div>
          </section>

          <section className="sh-results-list sh-rim" aria-label="كشف الأدوار">
            {sortedPlayers.map((p) => {
              const role = revealedRoles?.[p.userId] ?? 'liberal';
              const isElim = !aliveSet.has(p.userId);
              const isSelf = p.userId === currentUserId;
              const initial = p.displayName.trim().charAt(0) || '؟';

              return (
                <div key={p.userId} className="sh-results-row">
                  <div className="sh-results-row__left">
                    <span className="sh-results-row__avatar sh-rim">
                      {p.avatarUrl ? (
                        <img
                          src={p.avatarUrl}
                          alt={p.displayName}
                          className="sh-seat__avatar-img"
                          draggable={false}
                        />
                      ) : (
                        initial
                      )}
                    </span>
                    <span className="sh-results-row__name">
                      {isSelf && p.displayName !== 'أنت'
                        ? `${p.displayName} (أنت)`
                        : p.displayName}
                    </span>
                  </div>
                  <div className="sh-results-row__badges">
                    {isElim && (
                      <span className="sh-role-chip sh-role-chip--dead">مُعدم</span>
                    )}
                    <span className={`sh-role-chip sh-role-chip--${role}`}>
                      {roleLabel(role)}
                    </span>
                  </div>
                </div>
              );
            })}
          </section>

          <div className="sh-results__actions">
            {isHost ? (
              <>
                <button
                  type="button"
                  disabled={busy}
                  className="sh-btn-primary sh-rim"
                  onClick={onPlayAgain}
                >
                  {busy ? 'جارٍ بدء جولة جديدة...' : 'لعب جولة جديدة'}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  className="sh-btn-secondary sh-rim"
                  onClick={onBackToLobby}
                >
                  العودة إلى الغرفة
                </button>
              </>
            ) : (
              <>
                <div className="sh-observer-pill sh-rim">
                  بانتظار المضيف لبدء جولة جديدة أو العودة للغرفة
                </div>
                <button
                  type="button"
                  disabled={busy}
                  className="sh-btn-secondary sh-rim"
                  onClick={onLeaveRoom}
                >
                  مغادرة الغرفة
                </button>
              </>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
