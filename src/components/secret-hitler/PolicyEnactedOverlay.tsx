import { motion } from 'framer-motion'
import { AlertTriangle, Check, Crown, Eye, Search, Skull, Zap } from 'lucide-react'
import type { ExecutivePowerType, HitlerPublicState } from '../../lib/secretHitler/types'

interface PolicyEnactedOverlayProps {
  open: boolean
  publicState: HitlerPublicState
  submitting: boolean
  onContinue: () => void
}

const POWER_DESC: Record<ExecutivePowerType, string> = {
  investigate_loyalty: 'التحقق من انتماء أحد الأعضاء',
  special_election: 'اختيار الرئيس للجولة القادمة',
  policy_peek: 'كشف أعلى 3 سياسات في الرزمة',
  execution: 'إعدام أحد أعضاء المجلس',
}

export function PolicyEnactedOverlay({
  open,
  publicState,
  submitting,
  onContinue,
}: PolicyEnactedOverlayProps) {
  if (!open || !publicState.lastEnactedPolicy) return null

  const isLiberal = publicState.lastEnactedPolicy === 'liberal'
  const isChaos = publicState.lastEnactedWasChaos
  const president = publicState.players[publicState.presidentIndex]
  const pendingPower = !isChaos ? publicState.activePower : null

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="إقرار سياسة جديدة"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#050507]/[0.86] px-[16px] backdrop-blur-sm"
    >
      {/* Centered radial ambient glow (sapphire for Liberal, crimson-amber for Fascist) */}
      <div
        aria-hidden
        className="pointer-events-none fixed left-1/2 top-1/2 h-[400px] w-[400px] -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{
          background: isLiberal
            ? 'radial-gradient(circle, rgba(56,189,248,0.22) 0%, rgba(5,5,7,0) 70%)'
            : 'radial-gradient(circle, rgba(239,68,68,0.24) 0%, rgba(245,158,11,0.1) 42%, rgba(5,5,7,0) 72%)',
        }}
      />

      <div className="figma-rim-gold relative z-10 w-full max-w-[358px] overflow-visible rounded-[26px] bg-[#0e0e13] p-[20px] text-center shadow-[0_24px_60px_rgba(0,0,0,0.92)]">
        {/* Eyebrow Pill */}
        <span
          className={`tabular-nums inline-flex items-center gap-[6px] rounded-full border px-[12px] py-[4px] text-[10.5px] font-bold ${
            isChaos
              ? 'border-[#f5b8414d] bg-[#1e1509] text-[#fde68a]'
              : isLiberal
                ? 'border-[#38bdf84d] bg-[#0b1b2a] text-[#7dd3fc]'
                : 'border-[#ef44444d] bg-[#240d10] text-[#fca5a5]'
          }`}
        >
          {isChaos ? (
            <>
              <Zap className="h-[12px] w-[12px]" />
              فوضى دستورية • الجولة {publicState.round}
            </>
          ) : isLiberal ? (
            <>
              <Check className="h-[12px] w-[12px]" />
              نتيجة الجلسة التشريعية
            </>
          ) : (
            <>
              <AlertTriangle className="h-[12px] w-[12px]" />
              نتيجة الجلسة التشريعية
            </>
          )}
        </span>

        {/* Headline */}
        <h2
          className={`mt-[10px] text-[21px] font-extrabold ${
            isChaos
              ? 'text-[#fde68a]'
              : isLiberal
                ? 'text-[#7dd3fc]'
                : 'text-[#fca5a5]'
          }`}
        >
          {isChaos
            ? 'سياسة فوضى تلقائية!'
            : isLiberal
              ? 'تم إقرار سياسة ليبرالية!'
              : 'تم إقرار سياسة فاشية!'}
        </h2>

        {/* Animated Card Reveal */}
        <div
          className="mx-auto mt-[16px] w-[144px]"
          style={{ perspective: '1000px' }}
        >
          <motion.div
            initial={{ y: -48, rotateY: 90, scale: 0.78, opacity: 0.35 }}
            animate={{ y: 0, rotateY: 0, scale: 1, opacity: 1 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className={`aspect-[2/3] overflow-hidden rounded-[16px] border-2 ${
              isLiberal
                ? 'border-[#38bdf8] shadow-[0_0_28px_rgba(56,189,248,0.42)]'
                : 'border-[#f5b841] shadow-[0_0_28px_rgba(239,68,68,0.42)]'
            }`}
          >
            <img
              src={
                isLiberal
                  ? '/assets/secret-hitler/liberal-policy.png'
                  : '/assets/secret-hitler/fascist-policy.png'
              }
              alt={isLiberal ? 'سياسة ليبرالية' : 'سياسة فاشية'}
              className="size-full object-cover"
            />
          </motion.div>
        </div>

        {/* Progress Indicator */}
        <div
          className={`mt-[16px] rounded-[16px] border p-[12px] ${
            isLiberal
              ? 'border-[#38bdf840] bg-[#0b131d]'
              : 'border-[#ef444440] bg-[#190c0e]'
          }`}
        >
          <div className="mb-[8px] flex items-center justify-between">
            <span className="text-[12px] font-extrabold text-white">
              {isLiberal ? 'تقدم السياسات الليبرالية' : 'تقدم السياسات الفاشية'}
            </span>
            <span
              dir="ltr"
              className={`tabular-nums rounded-full border px-[9px] py-[2px] text-[10.5px] font-extrabold ${
                isLiberal
                  ? 'border-[#38bdf84d] bg-[#0f2234] text-[#7dd3fc]'
                  : 'border-[#ef44444d] bg-[#2c1014] text-[#fca5a5]'
              }`}
            >
              {isLiberal
                ? `${publicState.liberalPolicies} / 5`
                : `${publicState.fascistPolicies} / 6`}
            </span>
          </div>

          <div
            className={`grid gap-[6px] ${
              isLiberal ? 'grid-cols-5' : 'grid-cols-6'
            }`}
          >
            {Array.from({ length: isLiberal ? 5 : 6 }, (_, i) => {
              const active = i < (isLiberal ? publicState.liberalPolicies : publicState.fascistPolicies)
              return (
                <div
                  key={i}
                  className={`h-[20px] rounded-[6px] ${
                    active
                      ? isLiberal
                        ? 'border border-[#7dd3fc] bg-[#38bdf8]'
                        : 'border border-[#fca5a5] bg-[#dc2626]'
                      : 'border border-white/10 bg-white/[0.04]'
                  }`}
                />
              )
            })}
          </div>
        </div>

        {/* Unlocked Executive Power */}
        {pendingPower && (
          <div className="mt-[12px] flex items-center justify-between gap-[8px] rounded-[14px] border border-[#f5b8414d] bg-[#1a130b] px-[12px] py-[9px] text-right">
            <div className="flex items-center gap-[8px]">
              <span className="flex size-[30px] shrink-0 items-center justify-center rounded-full border border-[#f5b84166] bg-[#2b1e0c]">
                {pendingPower === 'policy_peek' && (
                  <Eye className="h-[14px] w-[14px] text-[#f5b841]" />
                )}
                {pendingPower === 'investigate_loyalty' && (
                  <Search className="h-[14px] w-[14px] text-[#f5b841]" />
                )}
                {pendingPower === 'special_election' && (
                  <Crown className="h-[14px] w-[14px] text-[#f5b841]" />
                )}
                {pendingPower === 'execution' && (
                  <Skull className="h-[14px] w-[14px] text-[#f87171]" />
                )}
              </span>
              <div>
                <p className="text-[10px] font-bold text-[#f5b841]">
                  صلاحية رئاسية مُفعّلة ({president?.nickname ?? ''})
                </p>
                <p className="text-[11.5px] font-extrabold text-white">
                  {POWER_DESC[pendingPower]}
                </p>
              </div>
            </div>
          </div>
        )}

        <button
          type="button"
          disabled={submitting}
          onClick={onContinue}
          className="btn-gold-3d mt-[16px] w-full rounded-full py-[13px] text-[14px] font-extrabold text-[#110d05] disabled:opacity-60"
        >
          متابعة
        </button>
      </div>
    </div>
  )
}
