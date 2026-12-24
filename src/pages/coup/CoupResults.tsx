import { PrimaryCTA } from '../../components/PrimaryCTA';
import { CoupCoinBadge } from '../../components/coup/CoupCoinBadge';
import { COUP_ROLE_LABELS } from '../../lib/coupAssets';
import type { CoupPublicPlayer, CoupStanding } from '../../lib/coupGame';
import crownIcon from '../../assets/icons/crown.svg';
import soundLobbyIcon from '../../assets/icons/sound-lobby.svg';
import menuIcon from '../../assets/icons/menu.svg';
import '../../styles/coup.css';

export interface CoupResultsProps {
  standings: CoupStanding[];
  players: CoupPublicPlayer[];
  currentUserId: string;
  isHost: boolean;
  busy?: boolean;
  soundEnabled?: boolean;
  onToggleSound?: () => void;
  onOpenMenu?: () => void;
  onPlayAgain: () => void;
  onBackToLobby: () => void;
}

export function CoupResults({
  standings,
  players,
  currentUserId,
  isHost,
  busy = false,
  soundEnabled = true,
  onToggleSound,
  onOpenMenu,
  onPlayAgain,
  onBackToLobby,
}: CoupResultsProps) {
  const winner = standings.find((s) => s.isWinner) ?? standings[0];
  const winnerName = winner?.userId === currentUserId ? 'أنت' : (winner?.displayName ?? 'لاعب');

  return (
    <div className="coup-screen" dir="rtl">
      <div className="coup-screen__inner">
        <header className="coup-topbar">
          <button
            type="button"
            className="coup-icon-btn rim-button"
            onClick={onOpenMenu}
            aria-label="القائمة"
          >
            <img src={menuIcon} alt="" width={17} height={17} aria-hidden="true" />
          </button>

          <span className="coup-phase-pill rim-subtle">النتائج</span>

          <button
            type="button"
            className={`coup-icon-btn rim-button ${!soundEnabled ? 'is-muted' : ''}`}
            onClick={onToggleSound}
            aria-label={soundEnabled ? 'كتم الصوت' : 'تشغيل الصوت'}
            aria-pressed={!soundEnabled}
          >
            <img src={soundLobbyIcon} alt="" width={17} height={17} aria-hidden="true" />
          </button>
        </header>

        <main className="coup-results__main">
          {/* Winner Hero */}
          <section className="coup-results__hero rim-emerald">
            <div className="coup-results__crown-circle rim-emerald" aria-hidden="true">
              <img src={crownIcon} alt="" width={28} height={28} />
            </div>
            <h1 className="coup-results__winner-title">
              {winner?.userId === currentUserId ? 'مبروك! فزت بالجولة' : `فاز ${winnerName}!`}
            </h1>
            <p className="coup-results__winner-sub">آخر لاعب صامد على الطاولة</p>
          </section>

          {/* Ranked Standings */}
          <section className="coup-results__list" aria-label="الترتيب النهائي">
            {standings.map((row, idx) => {
              const rank = idx + 1;
              const isYou = row.userId === currentUserId;
              const pubPlayer = players.find((p) => p.userId === row.userId);
              const revealedLabel =
                pubPlayer && pubPlayer.revealedCards.length > 0
                  ? pubPlayer.revealedCards.map((r) => COUP_ROLE_LABELS[r]).join('، ')
                  : null;

              return (
                <div
                  key={row.userId}
                  className={`coup-results__row ${
                    row.isWinner ? 'coup-results__row--winner rim-emerald' : ''
                  }`}
                >
                  <div className="coup-results__row-right">
                    <span
                      className={`coup-results__rank ${
                        row.isWinner ? 'is-winner rim-emerald' : 'rim-subtle'
                      }`}
                    >
                      <span dir="ltr">{rank}</span>
                    </span>
                    <span className="coup-results__name">
                      {isYou ? `${row.displayName} (أنت)` : row.displayName}
                    </span>
                  </div>

                  <div className="coup-results__row-left">
                    {row.isWinner ? (
                      <>
                        {revealedLabel && (
                          <span className="coup-results__meta">{revealedLabel}</span>
                        )}
                        <CoupCoinBadge count={row.coins} size="sm" />
                      </>
                    ) : (
                      <span className="coup-results__meta">
                        المركز <span dir="ltr">{rank}</span>
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </section>
        </main>

        <footer className="coup-footer">
          {isHost ? (
            <PrimaryCTA
              label={busy ? 'جارٍ البدء...' : 'لعب جولة جديدة'}
              variant={busy ? 'waiting' : 'default'}
              disabled={busy}
              onClick={onPlayAgain}
            />
          ) : (
            <p className="coup-footer__counter">في انتظار المضيف لبدء جولة جديدة...</p>
          )}
          <button
            type="button"
            className="coup-secondary-cta rim-button"
            disabled={busy}
            onClick={onBackToLobby}
          >
            العودة إلى الغرفة
          </button>
        </footer>
      </div>
    </div>
  );
}

export default CoupResults;
