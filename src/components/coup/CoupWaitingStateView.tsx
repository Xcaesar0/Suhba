import { useState } from 'react'
import { EyeOff, RefreshCw, ShieldOff } from 'lucide-react'
import { agreeVerb } from '../../lib/arabicGrammar'
import { COUP_ROLES, type CoupPublicState, type CoupRole } from '../../lib/coupEngine'
import { COUP_CARD_BACK, COUP_CARD_IMAGES, getCoupCardCropClass } from './coupAssets'

interface CoupWaitingStateViewProps {
  publicState: CoupPublicState
  myHand: CoupRole[]
}

export function CoupWaitingStateView({
  publicState,
  myHand,
}: CoupWaitingStateViewProps) {
  const [peekingHand, setPeekingHand] = useState(false)

  const isExchange = publicState.phase === 'exchange_select'
  const isLoseInfluence = publicState.phase === 'lose_influence'

  const actingPlayerId = isExchange
    ? publicState.pendingAction?.actorId
    : isLoseInfluence
      ? publicState.pendingAction?.loserId
      : publicState.turnPlayerId

  const actingPlayer = publicState.players.find((p) => p.playerId === actingPlayerId)
  const actorName = actingPlayer?.nickname ?? 'اللاعب'

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-40 mx-auto flex w-full max-w-[390px] flex-col items-center justify-center overflow-y-auto bg-[#050507d6] px-[25px] py-[16px] backdrop-blur-[7px] md:max-w-[640px]"
    >
      <div
        className="pointer-events-none absolute left-[25px] top-[200px] h-[380px] w-[340px] rounded-full"
        style={{
          background:
            'radial-gradient(circle, rgba(16,185,129,0.18) 0%, rgba(52,211,153,0.05) 45%, transparent 75%)',
        }}
      />

      {/* Waiting_Status_Modal (340px) */}
      <div className="relative flex w-full flex-col items-center gap-[16px] rounded-[24px] border border-[#6ee7b78c] bg-[#0d0d12f0] px-[20px] py-[24px] shadow-[0_18px_20px_rgba(0,0,0,0.88)] backdrop-blur-[13px]">
        {/* Waiting_Cards_Stage */}
        <div className="relative h-[96px] w-[130px]">
          <div className="absolute left-[18px] top-0 -rotate-6">
            <div className="relative h-[84px] w-[56px] overflow-hidden rounded-[8px] border border-[#34d399b3]">
              <img alt="" src={COUP_CARD_BACK} className={getCoupCardCropClass()} />
            </div>
          </div>
          <div className="absolute left-[47px] top-[6px] rotate-6">
            <div className="relative h-[84px] w-[56px] overflow-hidden rounded-[8px] border border-[#fde68ab3]">
              <img alt="" src={COUP_CARD_BACK} className={getCoupCardCropClass()} />
            </div>
          </div>
          <div className="absolute left-[49px] top-[32px] flex size-[32px] items-center justify-center rounded-full border border-[#6ee7b7] bg-[#10b981] shadow-[0_0_16px_rgba(16,185,129,0.75)]">
            {isExchange ? (
              <RefreshCw className="h-[15px] w-[15px] animate-spin text-white" />
            ) : (
              <ShieldOff className="h-[15px] w-[15px] text-white" />
            )}
          </div>
        </div>

        <h2 className="w-full text-center text-[18px] font-bold text-white">
          {isExchange
            ? `${actorName} ${agreeVerb(actorName, 'يبدّل أوراقه', 'تبدّل أوراقها')} الآن`
            : `${actorName} ${agreeVerb(actorName, 'يختار بطاقة ليخسرها', 'تختار بطاقة لتخسرها')}`}
        </h2>

        <p className="w-full text-center text-[12px] text-[#c4c9d4]">
          {isExchange
            ? `${agreeVerb(actorName, 'يختار أوراقه للاحتفاظ بها', 'تختار أوراقها للاحتفاظ بها')} بقدرة السفير...`
            : `${agreeVerb(actorName, 'ينفّذ', 'تنفّذ')} اختيار البطاقة المفقودة الآن...`}
        </p>

        <div className="flex items-center gap-[8px] rounded-full border border-[#34d39973] bg-[#10b9812e] px-[14px] py-[6px]">
          <span className="text-[11px] font-semibold text-[#a7f3d0]">
            يرجى الانتظار
          </span>
          <span className="flex items-center gap-[4px]">
            <span className="size-[5px] animate-pulse rounded-full bg-[#34d399]" />
            <span className="size-[5px] animate-pulse rounded-full bg-[#34d399] [animation-delay:200ms]" />
            <span className="size-[5px] animate-pulse rounded-full bg-[#34d399] [animation-delay:400ms]" />
          </span>
        </div>
      </div>

      {/* Bottom Secret Hand Peek Strip */}
      <div className="fixed bottom-[20px] left-1/2 flex h-[52px] w-[358px] -translate-x-1/2 items-center justify-between rounded-[16px] border border-[#c084fc40] bg-[#161020db] px-[12px]">
        <button
          type="button"
          onPointerDown={() => setPeekingHand(true)}
          onPointerUp={() => setPeekingHand(false)}
          onPointerLeave={() => setPeekingHand(false)}
          onPointerCancel={() => setPeekingHand(false)}
          onContextMenu={(e) => e.preventDefault()}
          className="flex items-center gap-[5px] rounded-full border border-[#fbbf2473] bg-[#f59e0b33] px-[10px] py-[5px] select-none touch-none"
        >
          <EyeOff className="h-[12px] w-[12px] text-[#fde68a]" />
          <span className="text-[10.5px] font-semibold text-[#fde68a]">
            {peekingHand ? 'مكشوف' : 'اضغط مطوّلاً'}
          </span>
        </button>

        <span className="tabular-nums text-[12px] font-semibold text-[#f3f4f6]">
          تذكّر أوراقك السرية ({myHand.length})
        </span>

        <div className="flex items-start gap-[4px]">
          {myHand.map((role, idx) => (
            <div
              key={idx}
              className="relative h-[36px] w-[24px] overflow-hidden rounded-[4px] border border-[#fde68a99]"
            >
              <img
                alt={peekingHand ? COUP_ROLES[role].nameAr : 'بطاقة'}
                src={peekingHand ? COUP_CARD_IMAGES[role] : COUP_CARD_BACK}
                className={getCoupCardCropClass(peekingHand ? role : undefined)}
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
