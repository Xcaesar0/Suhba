import { useMemo } from 'react';
import {
  SecretHitlerStamp,
  SecretHitlerTopBar,
} from '../../components/secret-hitler';
import {
  SH_BG_IMAGES,
  SH_ICONS,
  SH_MEDALLIONS,
} from '../../lib/secretHitlerAssets';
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

function getWinReasonCopy(
  reason: string | null,
  winner: ShWinner,
): { primary: string; alt: string | null } {
  switch (reason) {
    case 'five_liberal_policies':
      return {
        primary: 'تم إقرار 5 سياسات ليبرالية',
        alt: 'أو إعدام الزعيم السري',
      };
    case 'leader_executed':
      return {
        primary: 'تم إعدام الزعيم السري',
        alt: 'أو إقرار 5 سياسات ليبرالية',
      };
    case 'six_fascist_policies':
      return {
        primary: 'تم إقرار 6 سياسات فاشية',
        alt: 'أو تعيين الزعيم السري مستشاراً',
      };
    case 'leader_elected_chancellor':
      return {
        primary: 'تم تعيين الزعيم السري مستشاراً',
        alt: 'أو إقرار 6 سياسات فاشية',
      };
    default:
      return {
        primary:
          winner === 'liberal'
            ? 'انتصر فريق الليبراليين'
            : 'انتصر فريق الفاشيين',
        alt: null,
      };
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
  const reasonCopy = getWinReasonCopy(winReason, winner);

  // Match Figma 244:831 & 244:1006 order: Liberals first (self at top),
  // Fascists next (alive before eliminated), Secret Leader anchored at bottom.
  const sortedPlayers = useMemo(() => {
    const order: Record<ShRole, number> = { liberal: 0, fascist: 1, leader: 2 };
    return [...players].sort((a, b) => {
      const ra = revealedRoles?.[a.userId] ?? 'liberal';
      const rb = revealedRoles?.[b.userId] ?? 'liberal';
      if (order[ra] !== order[rb]) return order[ra] - order[rb];
      if (ra === 'liberal') {
        if (a.userId === currentUserId) return -1;
        if (b.userId === currentUserId) return 1;
      }
      const aElim = aliveSet.has(a.userId) ? 0 : 1;
      const bElim = aliveSet.has(b.userId) ? 0 : 1;
      return aElim - bElim;
    });
  }, [players, revealedRoles, currentUserId, aliveSet]);

  return (
    <div className="sh-root" dir="rtl">
      <div className="sh-bg" aria-hidden="true">
        <img
          src={SH_BG_IMAGES.chamber}
          alt=""
          className="sh-bg__img"
          draggable={false}
        />
        <div className="sh-results-sepia-shade" />
        <div
          className={`sh-results-ambient sh-results-ambient--${isLiberalWin ? 'liberal' : 'fascist'}`}
        />
      </div>

      <div className="sh-screen">
        <SecretHitlerTopBar
          phaseLabel="نهاية الجلسة"
          phaseVariant={isLiberalWin ? 'liberal' : 'fascist'}
          soundEnabled={soundEnabled}
          onToggleSound={onToggleSound}
          onOpenMenu={onOpenMenu}
        />

        <main className="sh-results sh-zone">
          {/* Hero Aged Parchment Card */}
          <section className="sh-results__hero sh-rim">
            <div className="sh-results__hero-frame sh-rim" aria-hidden="true" />

            <SecretHitlerStamp
              stamp={isLiberalWin ? 'winLiberal' : 'winFascist'}
              angle={-10}
              startAngle={-15}
              opacity={0.88}
              slam
              width={98}
              className="sh-results__stamp"
            />

            <img
              src={isLiberalWin ? SH_MEDALLIONS.eagle : SH_MEDALLIONS.skull}
              alt=""
              aria-hidden="true"
              className="sh-results__medallion"
              draggable={false}
            />

            <h1
              className={`sh-results__title sh-results__title--${isLiberalWin ? 'liberal' : 'fascist'}`}
            >
              {isLiberalWin ? 'فاز الليبراليون!' : 'فاز الفاشيون!'}
            </h1>

            <span
              className={`sh-results__reason-pill sh-results__reason-pill--${isLiberalWin ? 'liberal' : 'fascist'}`}
            >
              {reasonCopy.primary}
            </span>

            {reasonCopy.alt && (
              <p className="sh-results__alt-reason">{reasonCopy.alt}</p>
            )}
          </section>

          {/* Full-width 2-Column Split Score Bar (RTL: ليبرالي right, فاشي left) */}
          <div className="sh-results__score-bar" aria-label="النتيجة النهائية">
            <div className="sh-results__score-cell sh-results__score-cell--liberal sh-rim">
              {`ليبرالي: ${liberalPolicies}/5`}
            </div>
            <div className="sh-results__score-cell sh-results__score-cell--fascist sh-rim">
              {`فاشي: ${fascistPolicies}/6`}
            </div>
          </div>

          {/* Aged Parchment Player Roles List */}
          <section className="sh-results-list sh-rim" aria-label="كشف الأدوار">
            {sortedPlayers.map((p, idx) => {
              const role = revealedRoles?.[p.userId] ?? 'liberal';
              const isElim = !aliveSet.has(p.userId);
              const isLeader = role === 'leader';
              const isSelf = p.userId === currentUserId;
              const initial = p.displayName.trim().charAt(0) || '؟';
              const isLast = idx === sortedPlayers.length - 1;

              const rowClasses = [
                'sh-results-row',
                isElim && !isLeader ? 'sh-results-row--eliminated' : '',
                isLeader ? 'sh-results-row--leader sh-rim' : '',
                isLeader
                  ? isLiberalWin
                    ? 'sh-results-row--leader-liberal-win'
                    : 'sh-results-row--leader-fascist-win'
                  : '',
                !isLast && !isLeader ? 'sh-results-row--divider' : '',
              ]
                .filter(Boolean)
                .join(' ');

              return (
                <div key={p.userId} className={rowClasses}>
                  <div className="sh-results-row__left">
                    <span
                      className={`sh-results-row__avatar sh-rim ${isLeader ? 'sh-results-row__avatar--leader' : ''}`.trim()}
                    >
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
                    {isElim && (
                      <span className="sh-role-dead-tag sh-rim">مُعدم</span>
                    )}
                  </div>

                  <span
                    className={`sh-role-chip sh-role-chip--${role} ${isLeader ? 'sh-rim' : ''}`.trim()}
                  >
                    <img
                      src={role === 'liberal' ? SH_ICONS.eagle : SH_ICONS.skull}
                      alt=""
                      aria-hidden="true"
                      className={`sh-role-chip__icon ${isLeader ? 'sh-role-chip__icon--gold' : ''}`.trim()}
                      draggable={false}
                    />
                    <span>{roleLabel(role)}</span>
                  </span>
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
