import type { HitlerPublicState } from '../../lib/secretHitler/types'
import { HITLER_POLICY_CARDS } from './hitlerAssets'

interface PolicyEnactedModalProps {
  open: boolean
  publicState: HitlerPublicState
  submitting: boolean
  onContinue: () => void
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

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#050507]/[0.88] px-[18px] backdrop-blur-sm"
    >
      <div className="figma-rim-gold relative w-full max-w-[346px] rounded-[26px] bg-[#0e0e13] p-[22px] text-center shadow-[0_24px_60px_rgba(0,0,0,0.9)]">
        <span
          className={`inline-block rounded-full border px-[12px] py-[4px] text-[11px] font-bold ${
            isChaos
              ? 'border-[#f59e0b4d] bg-[#1a140b] text-[#fde68a]'
              : isLiberal
                ? 'border-[#38bdf84d] bg-[#091b2a] text-[#7dd3fc]'
                : 'border-[#ef44444d] bg-[#220c0e] text-[#fca5a5]'
          }`}
        >
          {isChaos ? 'فوضى دستورية!' : 'قانون جديد'}
        </span>

        <h2 className="mt-[10px] text-[20px] font-extrabold text-white">
          {isLiberal ? 'تم تمرير قانون ليبرالي' : 'تم تمرير قانون فاشي'}
        </h2>

        <div className="mx-auto mt-[16px] w-[144px]">
          <div
            className={`aspect-[2/3] overflow-hidden rounded-[16px] border-2 ${
              isLiberal
                ? 'border-[#38bdf8] shadow-[0_0_26px_rgba(56,189,248,0.42)]'
                : 'border-[#ef4444] shadow-[0_0_26px_rgba(239,68,68,0.42)]'
            }`}
          >
            <img
              src={HITLER_POLICY_CARDS[publicState.lastEnactedPolicy]}
              alt={isLiberal ? 'قانون ليبرالي' : 'قانون فاشي'}
              className="h-full w-full object-cover"
            />
          </div>
        </div>

        <p className="tabular-nums mt-[14px] text-[12px] font-semibold text-[#cbd5e1]">
          الليبراليون: {publicState.liberalPolicies} / 5 • الفاشيون:{' '}
          {publicState.fascistPolicies} / 6
        </p>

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
