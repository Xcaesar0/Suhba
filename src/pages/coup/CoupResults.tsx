import { CoupCoinBadge } from '../../components/coup/CoupCoinBadge';
import { COUP_ROLE_LABELS } from '../../lib/coupAssets';
import { COUP_V2_CARD_IMAGES } from '../../lib/coupV2Assets';
import type { CoupPublicPlayer, CoupStanding } from '../../lib/coupGame';
import crownIcon from '../../assets/icons/crown.svg';
import soundLobbyIcon from '../../assets/icons/sound-lobby.svg';
import menuIcon from '../../assets/icons/menu.svg';
import '../../styles/coup-v2.css';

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
  const winnerName =
    winner?.userId === currentUserId ? 'أنت' : (winner?.displayName ?? 'لاعب');
  const winnerPub = winner
    ? players.find((p) => p.userId === winner.userId)
    : undefined;
  const winnerCardRole = winnerPub?.revealedCards[0] ?? null;

  return (
    <div className="coup-v2 coup-v2-screen coup-v2-screen--transparent" dir="rtl">
      <div className="coup-v2-screen__inner">
        <header className="coup-v2-topbar">
          <button
            type="button"
            className="coup-v2-icon-btn coup-v2-rim"
            onClick={onOpenMenu}
            aria-label="القائمة"
          >
            <img src={menuIcon} alt="" width={17} height={17} aria-hidden="true" />
          </button>

          <span className="coup-v2-phase-pill coup-v2-phase-pill--gold coup-v2-rim">
            النتائج
          </span>

          <button
            type="button"
            className={`coup-v2-icon-btn coup-v2-rim ${!soundEnabled ? 'is-muted' : ''}`}
            onClick={onToggleSound}
            aria-label={soundEnabled ? 'كتم الصوت' : 'تشغيل الصوت'}
            aria-pressed={!soundEnabled}
          >
            <img src={soundLobbyIcon} alt="" width={17} height={17} aria-hidden="true" />
          </button>
        </header>

        <main className="coup-v2-results__main">
          {/* Winner Hero Card */}
          <section className="coup-v2-winner-card coup-v2-rim">
            <img src={crownIcon} alt="" width={34} height={34} aria-hidden="true" />
            <div>
              <h1 className="coup-v2-winner-card__title">
                {winner?.userId === currentUserId
                  ? 'مبروك! فزت بالجولة'
                  : `فاز ${winnerName}!`}
              </h1>
              <p className="coup-v2-winner-card__sub">آخر لاعب صامد على الطاولة</p>
            </div>
            {winner && (
              <div className="coup-v2-winner-card__showcase">
                <CoupCoinBadge
                  variant="v2"
                  count={winner.coins}
                  suffix="عملات"
                  size="lg"
                />
                <img
                  src={
                    winnerCardRole
                      ? COUP_V2_CARD_IMAGES[winnerCardRole]
                      : COUP_V2_CARD_IMAGES.back
                  }
                  alt={winnerCardRole ? COUP_ROLE_LABELS[winnerCardRole] : 'ورقة الفائز'}
                  className="coup-v2-winner-card__thumb"
                  draggable={false}
                />
              </div>
            )}
          </section>

          {/* Scrollable Ranked Standings */}
          <section
            className="coup-v2-standings coup-v2-rim"
            aria-label="الترتيب النهائي"
          >
            {standings.map((row, idx) => {
              const rank = idx + 1;
              const isYou = row.userId === currentUserId;
              const pubPlayer = players.find((p) => p.userId === row.userId);
              const revealedLabel =
                pubPlayer && pubPlayer.revealedCards.length > 0
                  ? pubPlayer.revealedCards.map((r) => COUP_ROLE_LABELS[r]).join('، ')
                  : null;

              return (
                <div key={row.userId}>
                  {idx > 0 && (
                    <div className="coup-v2-standings__hairline" aria-hidden="true" />
                  )}
                  <div className="coup-v2-standings__row">
                    <div className="coup-v2-standings__right">
                      <span
                        className={`coup-v2-standings__rank coup-v2-rim ${
                          row.isWinner ? 'is-winner' : ''
                        }`}
                      >
                        <span dir="ltr">{rank}</span>
                      </span>
                      <span className="coup-v2-standings__name">
                        {isYou ? `${row.displayName} (أنت)` : row.displayName}
                      </span>
                    </div>

                    <div className="coup-v2-standings__left">
                      {row.isWinner ? (
                        <>
                          {revealedLabel && (
                            <span className="coup-v2-standings__meta">
                              {revealedLabel}
                            </span>
                          )}
                          <CoupCoinBadge variant="v2" count={row.coins} size="sm" />
                        </>
                      ) : (
                        <span className="coup-v2-standings__meta">
                          المركز <span dir="ltr">{rank}</span>
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </section>
        </main>

        <footer className="coup-v2-footer">
          {isHost ? (
            <button
              type="button"
              className="coup-v2-cta-gold coup-v2-rim"
              disabled={busy}
              onClick={onPlayAgain}
            >
              {busy ? 'جارٍ البدء...' : 'لعب جولة جديدة'}
            </button>
          ) : (
            <p className="coup-v2-footer__counter">
              في انتظار المضيف لبدء جولة جديدة...
            </p>
          )}
          <button
            type="button"
            className="coup-v2-cta-plum coup-v2-rim"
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
