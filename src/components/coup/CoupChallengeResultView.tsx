import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Layers,
  RefreshCw,
  ShieldOff,
  UserRound,
  X,
} from 'lucide-react'
import {
  COUP_ROLES,
  type CoupChallengeResult,
  type CoupPublicState,
} from '../../lib/coupEngine'
import {
  COUP_CARD_BACK,
  COUP_CARD_IMAGES,
  getCoupCardCropClass,
} from './coupAssets'

interface CoupChallengeResultViewProps {
  result: CoupChallengeResult
  publicState: CoupPublicState
  myPlayerId: string
  initialStep?: 'verdict' | 'replace'
  disableAutoAdvance?: boolean
  onDismiss: () => void
}

export function CoupChallengeResultView({
  result,
  publicState,
  myPlayerId,
  initialStep = 'verdict',
  disableAutoAdvance = false,
  onDismiss,
}: CoupChallengeResultViewProps) {
  const [step, setStep] = useState<'verdict' | 'replace'>(initialStep)
  const [countdown, setCountdown] = useState(result.verdict === 'truth' ? 4 : 10)

  const claimant = publicState.players.find((p) => p.playerId === result.claimantId)
  const challenger = publicState.players.find((p) => p.playerId === result.challengerId)
  const loser = publicState.players.find((p) => p.playerId === result.loserId)

  const claimantName = claimant?.nickname ?? 'اللاعب'
  const challengerName = challenger?.nickname ?? 'المتحدّي'
  const loserName = loser?.nickname ?? 'اللاعب'
  const roleMeta = COUP_ROLES[result.claimedRole]

  const isClaimant = result.claimantId === myPlayerId
  const canShowReplace = result.verdict === 'truth' && result.needsReplacement && isClaimant

  useEffect(() => {
    setStep(initialStep)
    setCountdown(result.verdict === 'truth' ? 4 : 10)
  }, [initialStep, result.id, result.verdict])

  useEffect(() => {
    if (step !== 'verdict' || disableAutoAdvance) return
    const timer = window.setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer)
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => window.clearInterval(timer)
  }, [disableAutoAdvance, step, result.id])

  useEffect(() => {
    if (disableAutoAdvance) return
    if (step === 'verdict' && countdown === 0) {
      if (canShowReplace) {
        setStep('replace')
      } else {
        onDismiss()
      }
    }
  }, [canShowReplace, countdown, disableAutoAdvance, onDismiss, step])

  const handleContinue = () => {
    if (step === 'verdict' && canShowReplace) {
      setStep('replace')
      return
    }
    onDismiss()
  }

  // 04E_Coup_Replace_Card (131:12)
  if (step === 'replace') {
    return (
      <div
        dir="rtl"
        className="fixed inset-0 z-50 mx-auto flex w-full max-w-[390px] flex-col items-center justify-center bg-[#050507d6] px-[16px] backdrop-blur-[7px]"
      >
        <div
          className="pointer-events-none absolute left-[25px] top-[200px] h-[380px] w-[340px] rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(16,185,129,0.22) 0%, rgba(52,211,153,0.06) 45%, transparent 75%)',
          }}
        />

        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 8 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          className="relative flex w-full flex-col items-center gap-[16px] rounded-[26px] border border-[#34d3998c] bg-[#0d0d12f0] p-[20px] shadow-[0_18px_20px_rgba(0,0,0,0.88)] backdrop-blur-[13px]"
        >
          <div className="flex w-full flex-col items-center gap-[6px]">
            <div className="flex items-center gap-[6px] rounded-full border border-[#34d39973] bg-[#10b98129] px-[12px] py-[5px]">
              <RefreshCw className="h-[12px] w-[12px] text-[#6ee7b7]" />
              <span className="text-[11px] font-bold text-[#6ee7b7]">
                تبديل بعد إثبات الصدق
              </span>
            </div>

            <h2 className="w-full text-center text-[20px] font-bold text-[#f8fafc]">
              اسحب بطاقة بديلة جديدة
            </h2>
            <p className="w-full text-center text-[12px] text-[#c4c9d4]">
              أثبتّ امتلاكك لـ{roleMeta.nameAr}. ستُعاد للرزمة وتُخلط، ثم تسحب بطاقة جديدة سراً.
            </p>
          </div>

          {/* Swap_Stage */}
          <div className="flex h-[194px] w-full items-center justify-center gap-[14px]">
            {/* Returned Card */}
            <div className="flex flex-col items-center gap-[8px]">
              <div className="relative h-[158px] w-[108px] overflow-hidden rounded-[12px] border-[1.2px] border-white/22">
                <img
                  alt={roleMeta.nameAr}
                  src={COUP_CARD_IMAGES[result.claimedRole]}
                  className={`${getCoupCardCropClass(result.claimedRole)} opacity-65`}
                />
              </div>
              <div className="rounded-full border border-white/16 bg-white/[0.06] px-[10px] py-[4px]">
                <span className="text-[10px] font-medium text-[#cbd5e1]">
                  تعود للرزمة
                </span>
              </div>
            </div>

            {/* Swap Arrow */}
            <div className="flex pb-[26px]">
              <div className="flex size-[36px] items-center justify-center rounded-full border border-[#34d39999] bg-[#10b98129] shadow-[0_0_16px_rgba(16,185,129,0.45)]">
                <ArrowLeft className="h-[16px] w-[16px] text-[#6ee7b7]" />
              </div>
            </div>

            {/* New Secret Card */}
            <div className="flex flex-col items-center gap-[8px]">
              <div className="relative h-[158px] w-[108px] overflow-hidden rounded-[12px] border-2 border-[#34d399f2] shadow-[0_6px_18px_rgba(16,185,129,0.35)]">
                <img
                  alt="بطاقة بديلة جديدة"
                  src={COUP_CARD_BACK}
                  className={getCoupCardCropClass()}
                />
              </div>
              <div className="rounded-full border border-[#34d3998c] bg-[#10b9812e] px-[10px] py-[4px]">
                <span className="text-[10px] font-bold text-[#6ee7b7]">
                  بطاقة بديلة جديدة
                </span>
              </div>
            </div>
          </div>

          {/* Deck_Status_Strip */}
          <div className="flex h-[40px] w-full items-center justify-center gap-[8px] rounded-[12px] border border-[#34d3993d] bg-[#10b98114] px-[14px]">
            <Layers className="h-[13px] w-[13px] text-[#6ee7b7]" />
            <span className="tabular-nums text-[11px] font-medium text-[#bdf0db]">
              الرزمة: {publicState.deckCount} بطاقات • السحب سري لك فقط
            </span>
          </div>

          {/* Footer CTA */}
          <div className="flex w-full flex-col items-center gap-[8px]">
            <button
              type="button"
              onClick={handleContinue}
              className="flex h-[52px] w-full items-center justify-center rounded-full border border-[#fde68ae6] px-[20px] shadow-[0_8px_10px_rgba(16,185,129,0.38)] transition active:scale-[0.99]"
              style={{
                background:
                  'linear-gradient(180deg, #34d399 0%, #10b981 52%, #059669 100%)',
              }}
            >
              <span className="text-[13.5px] font-bold text-[#05140f]">
                اسحب بطاقتك الجديدة
              </span>
            </button>
            <p className="text-center text-[10px] text-[#9ca3af]">
              تأكد أن لا أحد ينظر إلى شاشتك قبل كشفها
            </p>
          </div>
        </motion.div>
      </div>
    )
  }

  // 04A_Coup_Challenge_Reveal (118:2) or 04D_Coup_Challenge_Truth (128:2)
  const isBluff = result.verdict === 'bluff'

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-50 mx-auto flex w-full max-w-[390px] flex-col items-center justify-center bg-[#050507d6] px-[16px] backdrop-blur-[7px]"
    >
      <div
        className="pointer-events-none absolute left-[25px] top-[200px] h-[380px] w-[340px] rounded-full"
        style={{
          background: isBluff
            ? 'radial-gradient(circle, rgba(220,38,38,0.22) 0%, rgba(251,191,36,0.06) 45%, transparent 75%)'
            : 'radial-gradient(circle, rgba(16,185,129,0.22) 0%, rgba(52,211,153,0.06) 45%, transparent 75%)',
        }}
      />

      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className={`relative flex w-full flex-col items-center gap-[16px] rounded-[26px] border bg-[#0d0d12f0] p-[20px] shadow-[0_18px_20px_rgba(0,0,0,0.88)] backdrop-blur-[13px] ${
          isBluff ? 'border-[#fcd34d8c]' : 'border-[#34d3998c]'
        }`}
      >
        {/* Modal_Header */}
        <div className="flex w-full flex-col items-center gap-[6px]">
          {isBluff ? (
            <div className="flex items-center gap-[6px] rounded-full border border-[#ef444499] bg-[#2a0e12d1] px-[12px] py-[5px]">
              <AlertCircle className="h-[11px] w-[11px] text-[#f87171]" />
              <span className="text-[11px] font-bold text-[#fecaca]">
                تم كشف الكذب! تحدٍّ ناجح
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-[6px] rounded-full border border-[#34d39973] bg-[#10b98129] px-[12px] py-[5px]">
              <Check className="h-[12px] w-[12px] text-[#6ee7b7]" />
              <span className="text-[11px] font-bold text-[#6ee7b7]">
                الادّعاء صحيح! فشل التحدّي
              </span>
            </div>
          )}

          <h2 className="w-full text-center text-[20px] font-bold text-white">
            {isBluff
              ? `${claimantName} لا يملك بطاقة ${roleMeta.nameAr}!`
              : `${claimantName} يملك بطاقة ${roleMeta.nameAr}!`}
          </h2>

          <p className="w-full text-center text-[12px] text-[#c4c9d4]">
            {isBluff
              ? result.refundedCoins
                ? `أُلغيت المحاولة واستُردّت ${result.refundedCoins} عملات إلى رصيد ${claimantName}.`
                : 'أُلغيت الحركة وفشل الادّعاء أمام الطاولة.'
              : `أثبت ${claimantName} صدقه وسيبدّل البطاقة بأخرى جديدة من الرزمة.`}
          </p>
        </div>

        {/* Versus_Row */}
        <div className="flex h-[54px] w-full items-center justify-between rounded-[14px] border border-white/14 bg-[#14141ab8] px-[10px]">
          <div className="flex items-center gap-[6px]">
            <div
              className={`flex size-[32px] items-center justify-center rounded-full border bg-[#12101a] ${
                isBluff ? 'border-[#34d399]' : 'border-[#34d399]'
              }`}
            >
              <UserRound className="h-[16px] w-[16px] text-white" />
            </div>
            <div className="flex flex-col items-start gap-[2px]">
              <span className="text-[11.5px] font-bold text-white">
                {isBluff ? challengerName : claimantName}
              </span>
              <span className="rounded-full border border-[#34d39973] bg-[#10b9812e] px-[6px] py-[2px] text-[8.5px] font-bold text-[#6ee7b7]">
                {isBluff ? 'نجح التحدّي' : 'صادق ✓'}
              </span>
            </div>
          </div>

          <span className="rounded-full bg-white/[0.08] px-[7px] py-[3px] text-[9.5px] font-medium text-[#9ca3af]">
            ضد
          </span>

          <div className="flex items-center gap-[6px]">
            <div className="flex flex-col items-end gap-[2px]">
              <span className="text-[11.5px] font-bold text-white">
                {isBluff ? claimantName : challengerName}
              </span>
              <span className="rounded-full border border-[#ef444473] bg-[#dc26262e] px-[6px] py-[2px] text-[8.5px] font-bold text-[#fca5a5]">
                يخسر نفوذاً
              </span>
            </div>
            <div className="flex size-[32px] items-center justify-center rounded-full border border-[#ef4444] bg-[#12101a]">
              <UserRound className="h-[16px] w-[16px] text-white" />
            </div>
          </div>
        </div>

        {/* Card_Reveal_Stage */}
        <div className="flex flex-col items-center gap-[8px]">
          <div className="flex flex-col items-center">
            <div className="relative mb-[-12px] h-[202px] w-[136px]">
              {isBluff ? (
                <>
                  <div className="relative h-[202px] w-[136px] overflow-hidden rounded-[14px] border-2 border-[#fde68af2] shadow-[0_12px_22px_rgba(0,0,0,0.8),0_0_22px_1px_rgba(220,38,38,0.38)]">
                    <img
                      alt="فشل الادّعاء"
                      src={COUP_CARD_BACK}
                      className={getCoupCardCropClass()}
                    />
                  </div>
                  <div className="absolute left-[46px] top-[79px] flex size-[44px] items-center justify-center rounded-full border-2 border-white bg-[#dc2626] shadow-[0_4px_14px_rgba(0,0,0,0.85)]">
                    <X className="h-[22px] w-[22px] stroke-[3] text-white" />
                  </div>
                </>
              ) : (
                <div className="relative h-[202px] w-[136px] overflow-hidden rounded-[14px] border-2 border-[#34d399f2] shadow-[0_8px_24px_rgba(16,185,129,0.35)]">
                  <img
                    alt={roleMeta.nameAr}
                    src={COUP_CARD_IMAGES[result.claimedRole]}
                    className={getCoupCardCropClass(result.claimedRole)}
                  />
                </div>
              )}
            </div>

            <div
              className={`relative z-10 rounded-full border px-[12px] py-[5px] shadow-[0_3px_5px_rgba(0,0,0,0.7)] ${
                isBluff
                  ? 'border-[#f87171bf] bg-[#2c0e12f0]'
                  : 'border-[#34d399a6] bg-[#0a241cf0]'
              }`}
            >
              <span
                className={`text-[10px] font-bold ${
                  isBluff ? 'text-[#fecaca]' : 'text-[#6ee7b7]'
                }`}
              >
                {isBluff
                  ? `لم يظهر ${roleMeta.nameAr} — فشل الادّعاء`
                  : 'مطابقة تامة للادّعاء'}
              </span>
            </div>
          </div>

          <p className="text-center text-[11px] font-medium text-[#9ca3af]">
            {isBluff
              ? `الادّعاء: ${roleMeta.nameAr}  •  الحقيقة: لا يملكه`
              : 'تُعاد البطاقة للرزمة وتُسحب بطاقة بديلة سراً'}
          </p>
        </div>

        {/* Penalty_Note */}
        <div
          className={`flex h-[44px] w-full items-center justify-center gap-[8px] rounded-[12px] border px-[12px] ${
            isBluff
              ? 'border-[#ef444473] bg-[#220e10c7]'
              : 'border-[#ef444447] bg-[#dc26261a]'
          }`}
        >
          <ShieldOff className="h-[13px] w-[13px] text-[#f87171]" />
          <span
            className={`text-[11.5px] font-medium ${
              isBluff ? 'text-[#fde68a]' : 'text-[#fcbfbf]'
            }`}
          >
            العقوبة: يخسر {loserName} بطاقة نفوذ واحدة الآن
          </span>
        </div>

        {/* Modal_Footer */}
        <div className="flex w-full flex-col items-center gap-[8px]">
          <button
            type="button"
            onClick={handleContinue}
            className="flex h-[50px] w-full items-center justify-center rounded-full border border-[#fef08abf] px-[20px] shadow-[0_6px_7px_rgba(0,0,0,0.65)] transition active:scale-[0.99]"
            style={{
              background:
                'linear-gradient(180deg, #fde047 0%, #f59e0b 50%, #b45309 100%)',
              boxShadow:
                'inset 0px -2px 2px rgba(120,53,15,0.65), inset 0px 1px 1px rgba(255,255,255,0.55), 0px 6px 7px rgba(0,0,0,0.65)',
            }}
          >
            <span className="text-[13.5px] font-bold text-[#050507]">
              متابعة إلى اختيار البطاقة المفقودة
            </span>
          </button>

          <p className="tabular-nums text-center text-[10px] text-[#9ca3af]">
            يُنتقل تلقائياً خلال {countdown} ثوانٍ
          </p>
        </div>
      </motion.div>
    </div>
  )
}
