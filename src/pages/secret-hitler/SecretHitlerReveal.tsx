import { useMemo, useState } from 'react';
import {
  SecretHitlerRoleCard,
  SecretHitlerTopBar,
  type SecretHitlerAlly,
} from '../../components/secret-hitler';
import { SH_BG_IMAGES } from '../../lib/secretHitlerAssets';
import type { ShKnownAlly, ShPublicPlayer, ShRole } from '../../lib/secretHitlerGame';

export interface SecretHitlerRevealProps {
  role: ShRole;
  knownAllies: ShKnownAlly[];
  players: ShPublicPlayer[];
  isReady: boolean;
  readyCount: number;
  totalCount: number;
  busy?: boolean;
  soundEnabled: boolean;
  disconnectedTarget?: { id: string; name: string } | null;
  onToggleSound: () => void;
  onOpenMenu: () => void;
  onReady: () => void;
  onForceSkipDisconnected?: (targetId: string) => void;
}

export function SecretHitlerReveal({
  role,
  knownAllies,
  players,
  isReady,
  readyCount,
  totalCount,
  busy = false,
  soundEnabled,
  disconnectedTarget = null,
  onToggleSound,
  onOpenMenu,
  onReady,
  onForceSkipDisconnected,
}: SecretHitlerRevealProps) {
  const [envelopeOpened, setEnvelopeOpened] = useState(isReady);
  const [holding, setHolding] = useState(false);

  const allies: SecretHitlerAlly[] = useMemo(() => {
    const byId = new Map(players.map((p) => [p.userId, p.displayName]));
    return knownAllies.map((ally) => ({
      name: byId.get(ally.userId) || 'لاعب',
      isLeader: ally.role === 'leader',
    }));
  }, [knownAllies, players]);

  const title = envelopeOpened ? 'هويتك السرية جاهزة' : 'وصلك خطاب سرّي';
  const subtitle = envelopeOpened
    ? holding
      ? 'أفلت إصبعك لإخفاء البطاقة فوراً'
      : 'تأكد أن لا أحد ينظر إلى شاشتك'
    : 'من قيادة المجلس الأعلى — يُقرأ في الخفاء التام';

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

      <div className="sh-screen">
        <SecretHitlerTopBar
          phaseLabel="كشف الهوية"
          soundEnabled={soundEnabled}
          onToggleSound={onToggleSound}
          onOpenMenu={onOpenMenu}
        />

        <main className="sh-reveal-screen">
          <div className="sh-reveal-header">
            <h1 className="sh-reveal-header__title">{title}</h1>
            <p className="sh-reveal-header__subtitle">{subtitle}</p>
          </div>

          <SecretHitlerRoleCard
            role={role}
            envelopeOpened={envelopeOpened}
            onEnvelopeOpen={() => setEnvelopeOpened(true)}
            onHoldChange={setHolding}
            allies={allies}
          />

          <div className="sh-ready-dock">
            {(envelopeOpened || isReady) && (
              <div className="sh-ready-row">
                <button
                  type="button"
                  className="sh-btn-primary sh-rim"
                  disabled={isReady || busy}
                  onClick={onReady}
                >
                  {isReady
                    ? 'بانتظار باقي الأعضاء...'
                    : busy
                      ? 'جارٍ التأكيد...'
                      : 'فهمت وجاهز'}
                </button>
                <div className="sh-ready-pill sh-rim" aria-live="polite">
                  <span dir="ltr">{`${readyCount}/${totalCount}`}</span>
                  <span>جاهز</span>
                </div>
              </div>
            )}

            {disconnectedTarget && onForceSkipDisconnected && (
              <button
                type="button"
                className="sh-skip-btn sh-rim"
                disabled={busy}
                onClick={() => onForceSkipDisconnected(disconnectedTarget.id)}
              >
                {`تخطي ${disconnectedTarget.name} (منقطع)`}
              </button>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
