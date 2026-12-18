import { AlertTriangle, Check, Crown, Eye, RotateCcw, Search, Skull, Zap } from 'lucide-react'
import type { ExecutivePowerType, HitlerPublicState } from '../../lib/secretHitler/types'
import { HITLER_POLICY_CARDS } from './hitlerAssets'

interface PolicyEnactedModalProps {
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

export function PolicyEnactedModal({
  open,
  publicState,
  submitting,
  onContinue,
}: PolicyEnactedModalProps) {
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
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#050507]/[0.95] px-[18px] py-[20px]"
    >
      <div
        className="pointer-events-none fixed inset-x-0 top-0 h-[320px]"
        style={{
          background:
            'radial-gradient(ellipse 65% 55% at 50% 0%, rgba(255,255,255,0.08) 0%, rgba(5,5,7,0) 100%)',
        }}
      />

      <div className="relative z-10 flex w-full max-w-[366px] flex-col items-center text-center">
        {/* Top Eyebrow Pill */}
        <span
          className={`tabular-nums inline-flex items-center gap-[6px] rounded-full border px-[13px] py-[5px] text-[11px] font-bold ${
            isChaos
              ? 'border-[#f5b8414d] bg-[#1e1509] text-[#fde68a]'
              : isLiberal
                ? 'border-[#38bdf84d] bg-[#0b1b2a] text-[#7dd3fc]'
                : 'border-[#ef44444d] bg-[#240d10] text-[#fca5a5]'
          }`}
        >
          {isChaos ? (
            <>
              <AlertTriangle className="h-[13px] w-[13px]" />
              حالة فوضى • اكتمل مؤشر الفوضى (3 / 3)
            </>
          ) : isLiberal ? (
            <>
              <Check className="h-[13px] w-[13px]" />
              إقرار قانون جديد • الجولة {publicState.round}
            </>
          ) : (
            <>
              <AlertTriangle className="h-[13px] w-[13px]" />
              إقرار قانون جديد • الجولة {publicState.round}
            </>
          )}
        </span>

        {/* Title */}
        <h2
          className={`mt-[10px] text-[25px] font-extrabold leading-tight ${
            isChaos
              ? 'text-white'
              : isLiberal
                ? 'text-white'
                : 'text-[#f87171]'
          }`}
        >
          {isChaos
            ? 'أُقرّ قانون تلقائياً!'
            : isLiberal
              ? 'أُقرّ قانون ليبرالي!'
              : 'أُقرّ قانون فاشي!'}
        </h2>

        <p className="mt-[4px] text-[12px] leading-[1.5] text-[#cbd5e1]">
          {isChaos
            ? 'بعد رفض 3 حكومات متتالية، كُشفت البطاقة العليا من الرزمة وأُقرّت فوراً.'
            : `بواسطة حكومة الرئيس ${president?.nickname ?? ''} والمستشار ${chancellor?.nickname ?? ''}`}
        </p>

        {/* Card + Bottom Badge */}
        <div className="relative mt-[16px] flex flex-col items-center">
          <div
            className={`w-[152px] aspect-[2/3] overflow-hidden rounded-[16px] border-2 ${
              isLiberal
                ? 'border-[#38bdf8] shadow-[0_0_32px_rgba(56,189,248,0.4)]'
                : 'border-[#f5b841] shadow-[0_0_32px_rgba(239,68,68,0.42)]'
            }`}
          >
            <img
              src={HITLER_POLICY_CARDS[publicState.lastEnactedPolicy]}
              alt={isLiberal ? 'قانون ليبرالي' : 'قانون فاشي'}
              className="h-full w-full object-cover"
            />
          </div>

          <span
            className={`-mt-[12px] inline-flex items-center gap-[5px] rounded-full border px-[13px] py-[4px] text-[11px] font-bold shadow-lg ${
              isChaos
                ? 'border-[#f5b84166] bg-[#1e1509] text-[#fde68a]'
                : isLiberal
                  ? 'border-[#10b98166] bg-[#0a231c] text-[#6ee7b7]'
                  : 'border-[#ef444466] bg-[#290e12] text-[#fecaca]'
            }`}
          >
            {isChaos ? (
              <>
                <Zap className="h-[12px] w-[12px]" />
                سُحبت تلقائياً من أعلى الرزمة
              </>
            ) : isLiberal ? (
              <>
                <Check className="h-[12px] w-[12px]" />
                أُضيف إلى لوحة الليبراليين
              </>
            ) : (
              <>
                <AlertTriangle className="h-[12px] w-[12px]" />
                أُضيف إلى لوحة الفاشيين
              </>
            )}
          </span>
        </div>

        {/* Executive Power Trigger Banner (09B) */}
        {pendingPower && (
          <div className="mt-[14px] flex w-full items-center justify-between gap-[10px] rounded-[16px] border border-[#f5b8414d] bg-[#1a130b] px-[12px] py-[10px] text-right">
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
                <p className="text-[12.5px] font-extrabold text-white">
                  {POWER_DESC[pendingPower]}
                </p>
              </div>
            </div>
            <span className="shrink-0 rounded-full border border-[#f5b84140] bg-[#291d0b] px-[9px] py-[3px] text-[10px] font-bold text-[#fde68a]">
              للرئيس {president?.nickname}
            </span>
          </div>
        )}

        {/* Chaos Reset Banner (09C) OR Policy Progress Track (09A / 09B) */}
        {isChaos ? (
          <div className="mt-[14px] w-full space-y-[8px]">
            <div className="flex items-center gap-[10px] rounded-[16px] border border-[#f5b84140] bg-[#16110a] px-[12px] py-[10px] text-right">
              <span className="flex size-[32px] shrink-0 items-center justify-center rounded-full border border-[#f5b8414d] bg-[#241a0b]">
                <RotateCcw className="h-[15px] w-[15px] text-[#f5b841]" />
              </span>
              <div>
                <p className="text-[12px] font-extrabold text-white">
                  تصفير مؤشر الفوضى والقيود
                </p>
                <p className="tabular-nums text-[10.5px] text-[#9ca3af]">
                  عاد المؤشر إلى (0 / 3) ولا تُفعّل أي صلاحية رئاسية.
                </p>
              </div>
            </div>
          </div>
        ) : isLiberal ? (
          <div className="mt-[14px] w-full rounded-[16px] border border-[#38bdf840] bg-[#0b131d] p-[12px]">
            <div className="mb-[8px] flex items-center justify-between">
              <span className="text-[12px] font-extrabold text-white">
                تقدم القوانين الليبرالية
              </span>
              <span className="tabular-nums rounded-full border border-[#38bdf84d] bg-[#0f2234] px-[9px] py-[2px] text-[11px] font-extrabold text-[#7dd3fc]">
                {publicState.liberalPolicies} / 5
              </span>
            </div>
            <div className="grid grid-cols-5 gap-[6px]">
              {Array.from({ length: 5 }, (_, i) => (
                <div
                  key={i}
                  className={`h-[26px] rounded-[6px] ${
                    i < publicState.liberalPolicies
                      ? 'border border-[#7dd3fc] bg-[#38bdf8] shadow-[0_0_10px_rgba(56,189,248,0.45)]'
                      : 'border border-white/10 bg-white/[0.04]'
                  }`}
                />
              ))}
            </div>
          </div>
        ) : (
          <div className="mt-[14px] w-full rounded-[16px] border border-[#ef444440] bg-[#190c0e] p-[12px]">
            <div className="mb-[8px] flex items-center justify-between">
              <span className="text-[12px] font-extrabold text-white">
                تقدم القوانين الفاشية
              </span>
              <span className="tabular-nums rounded-full border border-[#ef44444d] bg-[#2c1014] px-[9px] py-[2px] text-[11px] font-extrabold text-[#fca5a5]">
                {publicState.fascistPolicies} / 6
              </span>
            </div>
            <div className="grid grid-cols-6 gap-[6px]">
              {Array.from({ length: 6 }, (_, i) => (
                <div
                  key={i}
                  className={`h-[26px] rounded-[6px] ${
                    i < publicState.fascistPolicies
                      ? 'border border-[#fca5a5] bg-[#dc2626] shadow-[0_0_10px_rgba(239,68,68,0.45)]'
                      : 'border border-white/10 bg-white/[0.04]'
                  }`}
                />
              ))}
            </div>
          </div>
        )}

        {/* Continue CTA */}
        <button
          type="button"
          disabled={submitting}
          onClick={onContinue}
          className="btn-gold-3d mt-[16px] w-full rounded-full py-[14px] text-[14.5px] font-extrabold text-[#110d05] disabled:opacity-60"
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
