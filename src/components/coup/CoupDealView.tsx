import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Check, Clock, Coins, Fingerprint, Lock } from 'lucide-react'
import { COUP_ROLES, type CoupPublicPlayer, type CoupRole } from '../../lib/coupEngine'
import {
  COUP_CARD_BACK,
  COUP_CARD_IMAGES,
  COUP_WOOD_TABLETOP,
  getCoupCardCropClass,
} from './coupAssets'

interface CoupDealViewProps {
  hand: CoupRole[]
  players: CoupPublicPlayer[]
  myPlayerId: string
  dealConfirmed: boolean
  confirmedCount: number
  totalPlayers: number
  busy: boolean
  onConfirmDeal: () => void
  onDebugSwapHand?: (hand: CoupRole[]) => void
}

export function CoupDealView({
  hand,
  players,
  myPlayerId,
  dealConfirmed,
  confirmedCount,
  totalPlayers,
  busy,
  onConfirmDeal,
  onDebugSwapHand,
}: CoupDealViewProps) {
  const [isRevealed, setIsRevealed] = useState(false)
  const [hasRevealedOnce, setHasRevealedOnce] = useState(false)

  useEffect(() => {
    if (!isRevealed) return
    const hide = () => setIsRevealed(false)
    window.addEventListener('pointerup', hide)
    window.addEventListener('pointercancel', hide)
    window.addEventListener('blur', hide)
    return () => {
      window.removeEventListener('pointerup', hide)
      window.removeEventListener('pointercancel', hide)
      window.removeEventListener('blur', hide)
    }
  }, [isRevealed])

  const handleRevealStart = () => {
    setIsRevealed(true)
    setHasRevealedOnce(true)
  }

  const handleRevealEnd = () => {
    setIsRevealed(false)
  }

  const card1 = hand[0]
  const card2 = hand[1]

  return (
    <div
      dir="rtl"
      className="relative mx-auto min-h-dvh w-full max-w-[390px] overflow-hidden bg-[#050507]"
    >
      {/* Rotated Wood Tabletop Background */}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
        <div className="flex-none rotate-90">
          <div className="relative h-[390px] w-[844px]">
            <img
              alt=""
              src={COUP_WOOD_TABLETOP}
              className="absolute inset-0 block size-full max-w-none opacity-85"
            />
          </div>
        </div>
      </div>

      {/* Vignette_Outer_Darkness */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 56% 56% at 50% 53%, rgba(5,5,7,0.05) 0%, rgba(5,5,7,0.35) 48%, rgba(5,5,7,0.88) 100%)',
        }}
      />

      {/* Tabletop_Ambient_LightPool + Inner Card Glow */}
      <div
        className="pointer-events-none absolute left-[25px] top-[200px] h-[380px] w-[340px] rounded-full"
        style={{
          background:
            'radial-gradient(circle, rgba(126,34,206,0.22) 0%, rgba(168,85,247,0.08) 45%, rgba(5,5,7,0) 75%)',
        }}
      />
      <div
        className="pointer-events-none absolute left-[105px] top-[300px] size-[180px] rounded-full"
        style={{
          background:
            'radial-gradient(circle, rgba(251,191,36,0.14) 0%, rgba(126,34,206,0.12) 45%, transparent 75%)',
        }}
      />

      {/* UI_Content_Stack */}
      <div className="relative z-10 flex min-h-dvh w-full flex-col items-center justify-between px-[20px] pb-[20px] pt-[26px]">
        {/* Debug-only Role Swap Bar */}
        {onDebugSwapHand && (
          <div className="mb-2 flex w-full flex-wrap items-center justify-center gap-1.5 rounded-full border border-[#fbbf2459] bg-[#14110ad9] px-2.5 py-1.5">
            {(Object.values(COUP_ROLES)).map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => onDebugSwapHand([r.id, hand[1] ?? 'duke'])}
                className={`rounded-full px-2 py-0.5 text-[10px] font-bold transition ${
                  hand[0] === r.id
                    ? 'bg-[#fbbf24] text-[#050507]'
                    : 'bg-white/10 text-slate-200 hover:bg-white/20'
                }`}
              >
                {r.nameAr}
              </button>
            ))}
          </div>
        )}
        {/* Top_HUD_Header */}
        <div className="flex w-full flex-col items-center gap-[10px]">
          {isRevealed ? (
            <div className="flex items-center gap-[6px] rounded-full border border-[#fbbf24bf] bg-[#241420d9] px-[14px] py-[6px]">
              <Fingerprint className="h-[13px] w-[13px] text-[#fde68a]" />
              <span className="text-[11.5px] font-bold leading-normal text-[#fde68a]">
                ارفع إصبعك لإخفاء الأوراق فوراً
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-[6px] rounded-full border border-[#fde68aa6] bg-[#1c102ac7] px-[14px] py-[6px]">
              <Lock className="h-[11px] w-[11px] text-[#fde68a]" />
              <span className="text-[11.5px] font-bold leading-normal text-[#e9d5ff]">
                بداية الجولة • توزيع النفوذ السري
              </span>
            </div>
          )}

          <h1 className="w-full text-center text-[22px] font-bold leading-normal text-white">
            {isRevealed ? 'هويتك ونفوذك السري' : 'بطاقتا النفوذ الخاصتان بك'}
          </h1>

          {!isRevealed && (
            <p className="w-full text-center text-[13px] font-normal leading-normal text-[#c4c9d4]">
              تأكد أن لا أحد ينظر إلى شاشتك قبل كشف أوراقك.
            </p>
          )}
        </div>

        {/* Center_Card_Stage */}
        <div className="flex flex-col items-center gap-[18px]">
          {!isRevealed ? (
            <>
              {/* 01A_Coup_Deal_FaceDown: 2 tilted face-down cards */}
              <div className="flex items-center justify-center gap-[14px]">
                <motion.div
                  whileTap={{ scale: 0.97 }}
                  onPointerDown={handleRevealStart}
                  onPointerUp={handleRevealEnd}
                  onPointerLeave={handleRevealEnd}
                  onPointerCancel={handleRevealEnd}
                  onContextMenu={(e) => e.preventDefault()}
                  className="flex h-[225px] w-[157px] cursor-pointer items-center justify-center select-none touch-none"
                >
                  <div className="-rotate-3">
                    <div
                      className="relative h-[218px] w-[146px] rounded-[16px] border-[1.5px] border-[#fde68ad9]"
                      style={{
                        boxShadow:
                          '0px 14px 24px 0px rgba(0,0,0,0.85), 0px 0px 24px 1px rgba(126,34,206,0.32)',
                      }}
                    >
                      <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-[15px]">
                        <img
                          alt="بطاقة مقلوبة"
                          src={COUP_CARD_BACK}
                          className={getCoupCardCropClass()}
                        />
                      </div>
                    </div>
                  </div>
                </motion.div>

                <motion.div
                  whileTap={{ scale: 0.97 }}
                  onPointerDown={handleRevealStart}
                  onPointerUp={handleRevealEnd}
                  onPointerLeave={handleRevealEnd}
                  onPointerCancel={handleRevealEnd}
                  onContextMenu={(e) => e.preventDefault()}
                  className="flex h-[225px] w-[157px] cursor-pointer items-center justify-center select-none touch-none"
                >
                  <div className="rotate-3">
                    <div
                      className="relative h-[218px] w-[146px] rounded-[16px] border-[1.5px] border-[#fde68ad9]"
                      style={{
                        boxShadow:
                          '0px 14px 24px 0px rgba(0,0,0,0.85), 0px 0px 24px 1px rgba(126,34,206,0.32)',
                      }}
                    >
                      <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-[15px]">
                        <img
                          alt="بطاقة مقلوبة"
                          src={COUP_CARD_BACK}
                          className={getCoupCardCropClass()}
                        />
                      </div>
                    </div>
                  </div>
                </motion.div>
              </div>

              {/* Pill_HoldToReveal */}
              <button
                type="button"
                onPointerDown={handleRevealStart}
                onPointerUp={handleRevealEnd}
                onPointerLeave={handleRevealEnd}
                onPointerCancel={handleRevealEnd}
                onContextMenu={(e) => e.preventDefault()}
                className="flex items-center gap-[8px] rounded-full border border-white/45 bg-[#1c102adb] px-[18px] py-[10px] shadow-[0_4px_12px_rgba(126,34,206,0.35)] transition active:scale-95 select-none touch-none"
              >
                <span className="text-[13px] font-medium leading-normal text-[#f3e8ff]">
                  اضغط مطوّلاً لكشف أوراقك
                </span>
                <Fingerprint className="h-[14px] w-[14px] text-[#fde68a]" />
              </button>
            </>
          ) : (
            /* 01B_Coup_Deal_Flipped: 2 upright revealed role cards */
            <div className="flex items-center justify-center gap-[14px]">
              {[
                { role: card2, indexLabel: 'نفوذ 2' },
                { role: card1, indexLabel: 'نفوذ 1' },
              ].map((item, idx) => {
                const role = item.role
                const meta = role ? COUP_ROLES[role] : null
                return (
                  <motion.div
                    key={idx}
                    initial={{ rotateY: 90, opacity: 0.5, scale: 0.96 }}
                    animate={{ rotateY: 0, opacity: 1, scale: 1 }}
                    transition={{ duration: 0.28, ease: 'easeOut' }}
                    className="flex flex-col items-center gap-[10px]"
                  >
                    <div
                      className="relative h-[226px] w-[152px] rounded-[16px] border-[1.5px]"
                      style={{
                        borderColor: meta?.cardBorder ?? 'rgba(253,230,138,0.9)',
                        boxShadow:
                          meta?.cardGlow ??
                          '0px 14px 24px 0px rgba(0,0,0,0.85), 0px 0px 24px 1px rgba(168,85,247,0.38)',
                      }}
                    >
                      <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-[15px]">
                        <img
                          alt={meta?.nameAr ?? 'بطاقة نفوذ'}
                          src={role ? COUP_CARD_IMAGES[role] : COUP_CARD_BACK}
                          className={getCoupCardCropClass(role)}
                        />
                      </div>
                    </div>

                    <div
                      className="flex items-center rounded-full border px-[12px] py-[5px]"
                      style={{
                        backgroundColor: meta?.pillBg ?? 'rgba(30,18,46,0.88)',
                        borderColor: meta?.pillBorder ?? 'rgba(192,132,252,0.55)',
                      }}
                    >
                      <span
                        className="tabular-nums text-[11.5px] font-bold leading-normal"
                        style={{ color: meta?.pillText ?? '#e9d5ff' }}
                      >
                        {item.indexLabel} • {meta?.nameAr ?? '...'}
                      </span>
                    </div>
                  </motion.div>
                )
              })}
            </div>
          )}
        </div>

        {/* Bottom_Treasury_And_CTA */}
        <div className="flex w-full flex-col items-center gap-[12px]">
          {!isRevealed ? (
            <>
              {dealConfirmed ? (
                <div className="w-full rounded-[16px] border border-[#fde68a59] bg-[#121016e6] p-[12px]">
                  <div className="mb-[8px] flex items-center justify-between">
                    <span className="text-[12px] font-bold text-white">
                      حالة استعداد اللاعبين
                    </span>
                    <span className="tabular-nums rounded-full border border-[#34d39966] bg-[#10b98124] px-[8px] py-[2px] text-[10px] font-bold text-[#6ee7b7]">
                      {confirmedCount} / {totalPlayers}
                    </span>
                  </div>
                  <div className="grid max-h-[124px] grid-cols-2 gap-[6px] overflow-y-auto">
                    {players.map((p) => (
                      <div
                        key={p.playerId}
                        className={`flex items-center justify-between rounded-[10px] border px-[8px] py-[6px] ${
                          p.dealConfirmed
                            ? 'border-[#34d39959] bg-[#10b9811a]'
                            : 'border-white/10 bg-white/[0.03]'
                        }`}
                      >
                        <span className="max-w-[78px] truncate text-[11px] font-semibold text-white">
                          {p.nickname}
                          {p.playerId === myPlayerId ? ' (أنت)' : ''}
                        </span>
                        {p.dealConfirmed ? (
                          <span className="inline-flex items-center gap-[3px] text-[10px] font-bold text-[#6ee7b7]">
                            <Check className="h-[11px] w-[11px]" />
                            جاهز
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-[3px] text-[9.5px] font-medium text-[#9ca3af]">
                            <Clock className="h-[10px] w-[10px]" />
                            في الانتظار...
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="flex h-[52px] w-full items-center justify-between rounded-[16px] border border-[#fde68a80] bg-[#121016d1] px-[14px]">
                  <div className="flex items-center gap-[8px]">
                    <Coins className="h-[15px] w-[15px] text-[#fbbf24]" />
                    <span className="text-[13px] font-medium text-[#f3f4f6]">
                      رصيدك الابتدائي
                    </span>
                  </div>
                  <div className="rounded-full border border-[#fcd34d8c] bg-[#f59e0b33] px-[12px] py-[5px]">
                    <span className="text-[12px] font-bold text-[#fde68a]">
                      عملتان ذهبيتان
                    </span>
                  </div>
                </div>
              )}

              {hasRevealedOnce ? (
                <button
                  type="button"
                  disabled={dealConfirmed || busy}
                  onClick={onConfirmDeal}
                  className="relative flex h-[54px] w-full items-center justify-center rounded-full border border-[#fef08abf] px-[20px] shadow-[0_6px_7px_rgba(0,0,0,0.65)] transition active:scale-[0.99] disabled:opacity-65"
                  style={{
                    background:
                      'linear-gradient(180deg, #fde047 0%, #f59e0b 50%, #b45309 100%)',
                    boxShadow:
                      'inset 0px -2px 2px rgba(120,53,15,0.65), inset 0px 1px 1px rgba(255,255,255,0.55), 0px 6px 7px rgba(0,0,0,0.65)',
                  }}
                >
                  <span className="tabular-nums text-[15px] font-bold text-[#050507]">
                    {dealConfirmed
                      ? `بانتظار بقية اللاعبين (${confirmedCount} / ${totalPlayers})`
                      : 'فهمت، اخفِ الأوراق وابدأ'}
                  </span>
                </button>
              ) : (
                <div className="flex h-[52px] w-full items-center justify-center gap-[8px] rounded-full border border-white/14 bg-[#16161cb8]">
                  <Lock className="h-[13px] w-[13px] text-[#9ca3af]" />
                  <span className="text-[14px] font-semibold text-[#9ca3af]">
                    اكشف أوراقك أولاً للمتابعة
                  </span>
                </div>
              )}
            </>
          ) : (
            <>
              <div className="flex w-full flex-col items-start gap-[4px] rounded-[16px] border border-[#fde68a8c] bg-[#141218d6] px-[12px] py-[10px]">
                <div className="flex items-center gap-[7px]">
                  <Coins className="h-[14px] w-[14px] text-[#fbbf24]" />
                  <span className="text-[12px] font-bold text-[#fde68a]">
                    تبدأ بـ عملتين ذهبيتين
                  </span>
                </div>
                <p className="text-[11px] font-normal text-[#c4c9d4]">
                  تذكّر: يمكنك الادّعاء بأي شخصية، لكن احذر من التحدّي!
                </p>
              </div>

              <button
                type="button"
                disabled={dealConfirmed || busy}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={() => {
                  setIsRevealed(false)
                  onConfirmDeal()
                }}
                className="relative flex h-[54px] w-full items-center justify-center rounded-full border border-[#fef08abf] px-[20px] transition active:scale-[0.99] disabled:opacity-65"
                style={{
                  background:
                    'linear-gradient(180deg, #fde047 0%, #f59e0b 50%, #b45309 100%)',
                  boxShadow:
                    'inset 0px -2px 2px rgba(120,53,15,0.65), inset 0px 1px 1px rgba(255,255,255,0.55), 0px 6px 7px rgba(0,0,0,0.65)',
                }}
              >
                <span className="tabular-nums text-[15px] font-bold text-[#050507]">
                  {dealConfirmed
                    ? `بانتظار بقية اللاعبين (${confirmedCount} / ${totalPlayers})`
                    : 'فهمت، اخفِ الأوراق وابدأ'}
                </span>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
