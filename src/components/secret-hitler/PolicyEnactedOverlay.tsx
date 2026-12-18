import { useEffect } from 'react'
import { motion } from 'framer-motion'
import { AlertTriangle, Check, Crown, Eye, RotateCcw, Search, Skull, Zap } from 'lucide-react'
import type { ExecutivePowerType, HitlerPublicState } from '../../lib/secretHitler/types'
import { playSfx } from '../../lib/sfx'

interface PolicyEnactedOverlayProps {
  open: boolean
  publicState: HitlerPublicState
  submitting: boolean
  onContinue: () => void
}

const POWER_DESC: Record<ExecutivePowerType, string> = {
  investigate_loyalty: 'التحقق من انتماء أحد الأعضاء',
  special_election: 'اختيار الرئيس للجولة القادمة',
  policy_peek: 'كشف أعلى 3 قوانين في الرزمة',
  execution: 'إعدام أحد أعضاء المجلس',
}

export function PolicyEnactedOverlay({
  open,
  publicState,
  submitting,
  onContinue,
}: PolicyEnactedOverlayProps) {
  useEffect(() => {
    if (open && publicState.lastEnactedPolicy) {
      playSfx('card-flip')
    }
  }, [open, publicState.lastEnactedPolicy, publicState.round])

  if (!open || !publicState.lastEnactedPolicy) return null

  const isLiberal = publicState.lastEnactedPolicy === 'liberal'
  const isChaos = publicState.lastEnactedWasChaos
  const president = publicState.players[publicState.presidentIndex]
  const chancellor = publicState.players.find(
    (p) => p.playerId === publicState.chancellorId
  )
  const pendingPower = !isChaos ? publicState.activePower : null

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="إقرار قانون جديد"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#050507d6] px-[16px] backdrop-blur-[7px]"
    >
      {/* Centered Radial Burst (09A / 09B / 09C) */}
      <div
        aria-hidden
        className="pointer-events-none fixed left-1/2 top-1/2 h-[380px] w-[380px] -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{
          background: isLiberal
            ? 'radial-gradient(circle, rgba(56,189,248,0.26) 0%, rgba(245,184,65,0.08) 45%, rgba(5,5,7,0) 72%)'
            : 'radial-gradient(circle, rgba(239,68,68,0.26) 0%, rgba(245,184,65,0.1) 45%, rgba(5,5,7,0) 72%)',
        }}
      />

      <div className="relative z-10 flex w-full max-w-[358px] flex-col items-center gap-[16px] text-center">
        {/* Header_Proclamation */}
        <div className="flex w-full flex-col items-center gap-[10px]">
          <span
            className={`tabular-nums inline-flex items-center gap-[6px] rounded-full border px-[14px] py-[6px] text-[11.5px] font-bold ${
              isChaos
                ? 'border-[#f5b84180] bg-[#1e1509cc] text-[#fde68a]'
                : isLiberal
                  ? 'border-[#38bdf880] bg-[#0a1a2ac7] text-[#bae6fd]'
                  : 'border-[#ef444480] bg-[#240d10c7] text-[#fecaca]'
            }`}
          >
            {isChaos ? (
              <>
                <AlertTriangle className="h-[13px] w-[13px]" />
                حالة فوضى • اكتمل مؤشر الفوضى (3 / 3)
              </>
            ) : isLiberal ? (
              <>
                <Check className="h-[12px] w-[12px]" />
                إقرار قانون جديد • الجولة {publicState.round}
              </>
            ) : (
              <>
                <AlertTriangle className="h-[12px] w-[12px]" />
                إقرار قانون جديد • الجولة {publicState.round}
              </>
            )}
          </span>

          <h2
            className={`text-[24px] font-extrabold leading-tight ${
              isChaos
                ? 'text-white'
                : isLiberal
                  ? 'text-[#f0f9ff]'
                  : 'text-[#fca5a5]'
            }`}
          >
            {isChaos
              ? 'أُقرّ قانون تلقائياً!'
              : isLiberal
                ? 'أُقرّ قانون ليبرالي!'
                : 'أُقرّ قانون فاشي!'}
          </h2>

          <p className="text-[12.5px] leading-[1.5] text-[#c4c9d4]">
            {isChaos
              ? 'بعد رفض 3 حكومات متتالية، كُشفت البطاقة العليا من الرزمة وأُقرّت فوراً.'
              : `بواسطة حكومة الرئيس ${president?.nickname ?? ''} والمستشار ${chancellor?.nickname ?? ''}`}
          </p>
        </div>

        {/* Hero_Card_Wrapper (178 x 254 px + overlapping Stamp) */}
        <div
          className="flex flex-col items-center"
          style={{ perspective: '1000px' }}
        >
          <motion.div
            initial={{ y: -48, rotateY: 90, scale: 0.78, opacity: 0.35 }}
            animate={{ y: 0, rotateY: 0, scale: 1, opacity: 1 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className={`-mb-[14px] h-[238px] w-[166px] overflow-hidden rounded-[16px] border-2 ${
              isLiberal
                ? 'border-[#e0f2fe] shadow-[0_16px_28px_rgba(0,0,0,0.85),0_0_32px_2px_rgba(14,165,233,0.5)]'
                : 'border-[#f5b841] shadow-[0_16px_28px_rgba(0,0,0,0.85),0_0_32px_2px_rgba(239,68,68,0.5)]'
            }`}
          >
            <img
              src={
                isLiberal
                  ? '/assets/secret-hitler/liberal-policy.png'
                  : '/assets/secret-hitler/fascist-policy.png'
              }
              alt={isLiberal ? 'قانون ليبرالي' : 'قانون فاشي'}
              className="size-full object-cover"
            />
          </motion.div>

          <span
            className={`relative z-10 inline-flex items-center gap-[5px] rounded-full border px-[14px] py-[6px] text-[11px] font-bold drop-shadow-[0_4px_7px_rgba(0,0,0,0.7)] ${
              isChaos
                ? 'border-[#f5b841cc] bg-[#1e1509f0] text-[#fde68a]'
                : isLiberal
                  ? 'border-[#34d399cc] bg-[#0a262cf0] text-[#a7f3d0]'
                  : 'border-[#ef4444cc] bg-[#2a0e12f0] text-[#fecaca]'
            }`}
          >
            {isChaos ? (
              <>
                <Zap className="h-[12px] w-[12px]" />
                سُحبت تلقائياً من أعلى الرزمة
              </>
            ) : isLiberal ? (
              '✓ أُضيف إلى لوحة الليبراليين'
            ) : (
              '⚠ أُضيف إلى لوحة الفاشيين'
            )}
          </span>
        </div>

        {/* Executive Power Trigger Banner (09B) */}
        {pendingPower && (
          <div className="flex w-full items-center justify-between gap-[10px] rounded-[16px] border border-[#f5b84159] bg-[#1a130be0] px-[12px] py-[10px] text-right">
            <div className="flex items-center gap-[9px]">
              <span className="flex size-[34px] shrink-0 items-center justify-center rounded-full border border-[#f5b84166] bg-[#2b1e0c]">
                {pendingPower === 'policy_peek' && (
                  <Eye className="h-[16px] w-[16px] text-[#f5b841]" />
                )}
                {pendingPower === 'investigate_loyalty' && (
                  <Search className="h-[16px] w-[16px] text-[#f5b841]" />
                )}
                {pendingPower === 'special_election' && (
                  <Crown className="h-[16px] w-[16px] text-[#f5b841]" />
                )}
                {pendingPower === 'execution' && (
                  <Skull className="h-[16px] w-[16px] text-[#f87171]" />
                )}
              </span>
              <div>
                <p className="text-[10px] font-bold text-[#f5b841]">
                  صلاحية رئاسية مُفعّلة
                </p>
                <p className="text-[12px] font-extrabold text-white">
                  {POWER_DESC[pendingPower]}
                </p>
              </div>
            </div>
            <span className="shrink-0 rounded-full border border-[#f5b84140] bg-[#291d0b] px-[9px] py-[3px] text-[10px] font-bold text-[#fde68a]">
              للرئيس {president?.nickname}
            </span>
          </div>
        )}

        {/* Chaos Reset Card (09C) OR Track Snapshot (09A / 09B) */}
        {isChaos ? (
          <div className="flex w-full items-center gap-[10px] rounded-[18px] border border-[#f5b8414d] bg-[#16110ae0] p-[14px] text-right">
            <span className="flex size-[36px] shrink-0 items-center justify-center rounded-full border border-[#f5b8414d] bg-[#241a0b]">
              <RotateCcw className="h-[16px] w-[16px] text-[#f5b841]" />
            </span>
            <div>
              <p className="text-[12.5px] font-extrabold text-white">
                تصفير مؤشر الفوضى والقيود
              </p>
              <p className="tabular-nums mt-[2px] text-[11px] text-[#9ca3af]">
                عاد المؤشر إلى (0 / 3) ولا تُفعّل أي صلاحية رئاسية.
              </p>
            </div>
          </div>
        ) : (
          <div
            className={`w-full rounded-[18px] border p-[14px] drop-shadow-[0_8px_10px_rgba(0,0,0,0.6)] ${
              isLiberal
                ? 'border-[#38bdf88c] bg-[#0e121ae0]'
                : 'border-[#ef44448c] bg-[#190c0ee0]'
            }`}
          >
            <div className="mb-[10px] flex items-center justify-between">
              <span className="text-[13px] font-bold text-white">
                {isLiberal ? 'تقدم القوانين الليبرالية' : 'تقدم القوانين الفاشية'}
              </span>
              <span
                dir="ltr"
                className={`tabular-nums rounded-full border px-[10px] py-[3px] text-[11px] font-bold ${
                  isLiberal
                    ? 'border-[#38bdf873] bg-[#0ea5e92e] text-[#7dd3fc]'
                    : 'border-[#ef444473] bg-[#ef44442e] text-[#fca5a5]'
                }`}
              >
                {isLiberal
                  ? `${publicState.liberalPolicies} / 5`
                  : `${publicState.fascistPolicies} / 6`}
              </span>
            </div>

            <div
              className={`grid gap-[8px] ${
                isLiberal ? 'grid-cols-5' : 'grid-cols-6'
              }`}
            >
              {Array.from({ length: isLiberal ? 5 : 6 }, (_, i) => {
                const count = isLiberal
                  ? publicState.liberalPolicies
                  : publicState.fascistPolicies
                const active = i < count
                const isLatest = i === count - 1
                return (
                  <div
                    key={i}
                    className={`h-[22px] rounded-[8px] ${
                      isLatest
                        ? isLiberal
                          ? 'border-[1.5px] border-[#e0f2fee6] bg-gradient-to-b from-[#7dd3fc] to-[#0ea5e9] shadow-[0_0_12px_rgba(56,189,248,0.75)]'
                          : 'border-[1.5px] border-[#fecacae6] bg-gradient-to-b from-[#fca5a5] to-[#dc2626] shadow-[0_0_12px_rgba(239,68,68,0.75)]'
                        : active
                          ? isLiberal
                            ? 'border border-[#7dd3fc73] bg-[#0ea5e9d9]'
                            : 'border border-[#fca5a573] bg-[#dc2626d9]'
                          : 'border border-[#94a3b829] bg-[#090c12a6]'
                    }`}
                  />
                )
              })}
            </div>
          </div>
        )}

        {/* Bottom Continue CTA */}
        <button
          type="button"
          disabled={submitting}
          onClick={onContinue}
          className="btn-gold-3d h-[52px] w-full rounded-full text-[15px] font-bold text-[#050507] disabled:opacity-60"
        >
          {pendingPower
            ? 'تفعيل الصلاحية الرئاسية'
            : isChaos
              ? 'متابعة إلى الجولة التالية'
              : 'متابعة إلى طاولة المجلس'}
        </button>
      </div>
    </div>
  )
}
