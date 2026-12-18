import { Crown, UserRound } from 'lucide-react'
import { COUP_ROLES, type CoupPublicState, type CoupRole } from '../../lib/coupEngine'
import { COUP_CARD_BACK, COUP_CARD_IMAGES, getCoupCardCropClass } from './coupAssets'

interface CoupVictoryViewProps {
  publicState: CoupPublicState
  myPlayerId: string
  myHand: CoupRole[]
  onReturnToLobby: () => void
  onReturnHome: () => void
}

export function CoupVictoryView({
  publicState,
  myPlayerId,
  myHand,
  onReturnToLobby,
  onReturnHome,
}: CoupVictoryViewProps) {
  const winner =
    publicState.players.find((p) => p.playerId === publicState.winnerId) ??
    publicState.players.find((p) => p.alive) ??
    publicState.players[0]

  const isMeWinner = winner?.playerId === myPlayerId
  const winnerCards: CoupRole[] = isMeWinner ? myHand : []
  const challengeCount = publicState.logs.filter(
    (l) => l.text.includes('كشف') || l.text.includes('تحدّ')
  ).length

  const standings = [...publicState.players].sort((a, b) => {
    if (a.playerId === winner?.playerId) return -1
    if (b.playerId === winner?.playerId) return 1
    if (a.alive !== b.alive) return a.alive ? -1 : 1
    return b.coins - a.coins
  })

  return (
    <div
      dir="rtl"
      className="relative mx-auto flex min-h-dvh w-full max-w-[390px] flex-col items-center justify-between overflow-hidden bg-[#050507] px-[16px] pb-[18px] pt-[16px] md:max-w-[640px] md:px-[24px]"
    >
      {/* Victory_Ambient_LightPool */}
      <div
        className="pointer-events-none absolute left-[15px] top-[50px] size-[360px] rounded-full"
        style={{
          background:
            'radial-gradient(circle, rgba(251,191,36,0.22) 0%, rgba(245,158,11,0.06) 45%, transparent 75%)',
        }}
      />

      {/* Victory_Hero */}
      <div className="relative z-10 flex w-full flex-col items-center gap-[8px]">
        <div className="flex items-center gap-[6px] rounded-full border border-[#fbbf2499] bg-[#22180cd1] px-[12px] py-[5px]">
          <Crown className="h-[12px] w-[12px] text-[#fbbf24]" />
          <span className="text-[11px] font-bold text-[#fde68a]">
            انتهت الجولة • انقلاب ناجح
          </span>
        </div>

        <div className="relative h-[84px] w-[76px]">
          <div className="absolute left-0 top-[8px] flex size-[76px] items-center justify-center rounded-full border-2 border-[#fbbf24] bg-[#16121b] shadow-[0_0_28px_rgba(251,191,36,0.35)]">
            <UserRound className="h-[34px] w-[34px] text-[#fde68a]" />
          </div>
          <div className="absolute left-[25px] top-[-2px] flex size-[26px] items-center justify-center rounded-full border border-[#fde68a] bg-[#b45309] shadow">
            <Crown className="h-[13px] w-[13px] text-[#fef3c7]" />
          </div>
        </div>

        <h1 className="text-center text-[24px] font-bold text-[#fef3c7]">
          فاز {winner?.nickname ?? 'البطل'}!
        </h1>

        <p className="tabular-nums text-center text-[11.5px] text-[#c4c9d4]">
          الناجي الوحيد على طاولة القصر برصيد {winner?.hiddenCount ?? 1} نفوذ و{' '}
          {winner?.coins ?? 0} عملات
        </p>
      </div>

      {/* Winning_Cards_Row */}
      <div className="relative z-10 flex items-center justify-center gap-[12px]">
        {Array.from({ length: Math.max(1, winner?.hiddenCount ?? 1) }).map((_, idx) => {
          const role = winnerCards[idx]
          const rotateClass = idx === 0 ? '-rotate-3' : 'rotate-3'
          return (
            <div key={idx} className={rotateClass}>
              <div className="relative h-[158px] w-[108px] overflow-hidden rounded-[12px] border-[1.5px] border-[#fde68ae6] shadow-[0_10px_18px_rgba(0,0,0,0.8)]">
                <img
                  alt={role ? COUP_ROLES[role].nameAr : 'بطاقة الفائز'}
                  src={role ? COUP_CARD_IMAGES[role] : COUP_CARD_BACK}
                  className={getCoupCardCropClass(role)}
                />
              </div>
            </div>
          )
        })}
      </div>

      {/* Stats_Bento_3 */}
      <div className="relative z-10 grid w-full grid-cols-3 gap-[10px] text-center">
        <div className="flex flex-col items-center gap-[2px] rounded-[14px] border border-white/25 bg-[#101016d1] px-[8px] py-[10px]">
          <span className="tabular-nums text-[16px] font-bold text-[#fde68a]">
            {publicState.round}
          </span>
          <span className="text-[10px] font-medium text-[#9ca3af]">الأدوار</span>
        </div>

        <div className="flex flex-col items-center gap-[2px] rounded-[14px] border border-white/25 bg-[#101016d1] px-[8px] py-[10px]">
          <span className="tabular-nums text-[16px] font-bold text-[#d8b4fe]">
            {challengeCount}
          </span>
          <span className="text-[10px] font-medium text-[#9ca3af]">التحدّيات</span>
        </div>

        <div className="flex flex-col items-center gap-[2px] rounded-[14px] border border-white/25 bg-[#101016d1] px-[8px] py-[10px]">
          <span className="tabular-nums text-[16px] font-bold text-[#6ee7b7]">
            {publicState.players.length}
          </span>
          <span className="text-[10px] font-medium text-[#9ca3af]">اللاعبون</span>
        </div>
      </div>

      {/* Final_Standings */}
      <div className="relative z-10 flex w-full flex-col gap-[6px]">
        <p className="text-right text-[12px] font-semibold text-[#b8ae98]">
          الترتيب النهائي للاعبين
        </p>

        {standings.slice(0, 4).map((player, idx) => {
          const isWinner = player.playerId === winner?.playerId
          return (
            <div
              key={player.playerId}
              className={`flex h-[42px] w-full items-center justify-between rounded-[12px] border px-[12px] ${
                isWinner
                  ? 'border-[#fbbf248c] bg-[#1e160ec7]'
                  : 'border-white/14 bg-[#121218c7]'
              }`}
            >
              <div className="flex items-center gap-[8px]">
                <span
                  className={`tabular-nums text-[11px] font-bold ${
                    isWinner ? 'text-[#fbbf24]' : 'text-[#9ca3af]'
                  }`}
                >
                  #{idx + 1}
                </span>
                <span className="text-[12px] font-bold text-[#f3f4f6]">
                  {player.nickname}
                  {player.playerId === myPlayerId ? ' (أنت)' : ''}
                </span>
              </div>

              <div className="flex items-center gap-[5px]">
                {isWinner && <Crown className="h-[11px] w-[11px] text-[#fbbf24]" />}
                <span
                  className={`tabular-nums text-[10.5px] font-bold ${
                    isWinner ? 'text-[#fde68a]' : 'text-[#9ca3af]'
                  }`}
                >
                  {isWinner
                    ? `فائز • ${player.coins} عملات`
                    : player.revealedCards.length > 0
                      ? player.revealedCards
                          .map((r) => COUP_ROLES[r].nameAr)
                          .join(' • ')
                      : 'خرج من الجولة'}
                </span>
              </div>
            </div>
          )
        })}
      </div>

      {/* Bottom_CTA_Dock */}
      <div className="relative z-10 flex w-full flex-col items-center gap-[8px]">
        <button
          type="button"
          onClick={onReturnToLobby}
          className="flex h-[52px] w-full items-center justify-center rounded-full border border-[#fef08abf] px-[20px] shadow-[0_6px_7px_rgba(0,0,0,0.65)] transition active:scale-[0.99]"
          style={{
            background:
              'linear-gradient(180deg, #fde047 0%, #f59e0b 50%, #b45309 100%)',
            boxShadow:
              'inset 0px -2px 2px rgba(120,53,15,0.65), inset 0px 1px 1px rgba(255,255,255,0.55), 0px 6px 7px rgba(0,0,0,0.65)',
          }}
        >
          <span className="text-[15px] font-bold text-[#050507]">
            العودة إلى الغرفة
          </span>
        </button>

        <button
          type="button"
          onClick={onReturnHome}
          className="flex h-[46px] w-full items-center justify-center rounded-full border border-white/16 bg-[#121319b8] text-[13px] font-semibold text-[#cbd5e1] transition hover:bg-white/10"
        >
          العودة إلى الرئيسية
        </button>
      </div>
    </div>
  )
}
