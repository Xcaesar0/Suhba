import { useState } from 'react'
import { Ban, Check, X } from 'lucide-react'
import type { HitlerPublicState, HitlerSecretState } from '../../lib/secretHitler/types'
import { HITLER_POLICY_CARDS } from './hitlerAssets'

interface LegislativeViewProps {
  open: boolean
  publicState: HitlerPublicState
  secretState: HitlerSecretState
  myPlayerId: string
  submitting: boolean
  onPresidentDiscard: (index: number) => void
  onChancellorEnact: (index: number) => void
  onRequestVeto: () => void
  onRespondVeto: (accept: boolean) => void
  onClose?: () => void
}

export function LegislativeView({
  open,
  publicState,
  secretState,
  myPlayerId,
  submitting,
  onPresidentDiscard,
  onChancellorEnact,
  onRequestVeto,
  onRespondVeto,
  onClose,
}: LegislativeViewProps) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null)

  if (!open) return null

  const president = publicState.players[publicState.presidentIndex]
  const isMePresident = president?.playerId === myPlayerId
  const isMeChancellor = publicState.chancellorId === myPlayerId
  const isPresidentPhase = publicState.phase === 'legislative_president'
  const isChancellorPhase = publicState.phase === 'legislative_chancellor'

  // President responding to Veto request
  if (isChancellorPhase && publicState.vetoRequested && isMePresident) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        className="fixed inset-0 z-50 flex items-center justify-center bg-[#050507]/[0.88] px-[18px] backdrop-blur-sm"
      >
        <div className="figma-rim-gold w-full max-w-[360px] rounded-[26px] bg-[#0e0e13] p-[22px] text-center shadow-[0_24px_60px_rgba(0,0,0,0.9)]">
          <div className="mx-auto flex size-[48px] items-center justify-center rounded-full border border-[#f59e0b4d] bg-[#1a140bd9]">
            <Ban className="h-[22px] w-[22px] text-[#fbbf24]" />
          </div>
          <h2 className="mt-[12px] text-[18px] font-extrabold text-white">
            طلب حق النقض (الفيتو)
          </h2>
          <p className="mt-[6px] text-[12.5px] leading-[1.6] text-[#cbd5e1]">
            المستشار يطلب نقض البطاقتين المتبقيتين. إذا وافقت، تُستبعد البطاقتان
            ويرتفع مؤشر الفوضى بمقدار 1.
          </p>

          <div className="mt-[18px] grid grid-cols-2 gap-[10px]">
            <button
              type="button"
              disabled={submitting}
              onClick={() => onRespondVeto(true)}
              className="flex items-center justify-center gap-[6px] rounded-full border border-[#10b98180] bg-[#059669] py-[12px] text-[13.5px] font-extrabold text-white"
            >
              <Check className="h-[16px] w-[16px]" />
              موافقة على النقض
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => onRespondVeto(false)}
              className="flex items-center justify-center gap-[6px] rounded-full border border-[#ef444480] bg-[#dc2626] py-[12px] text-[13.5px] font-extrabold text-white"
            >
              <X className="h-[16px] w-[16px]" />
              رفض النقض
            </button>
          </div>
        </div>
      </div>
    )
  }

  const cards = secretState.legislativeCards
  const showCards =
    (isPresidentPhase && isMePresident && cards.length === 3) ||
    (isChancellorPhase && isMeChancellor && !publicState.vetoRequested && cards.length === 2)

  if (!showCards) return null

  const handleConfirm = () => {
    if (selectedIndex === null) return
    const idx = selectedIndex
    setSelectedIndex(null)
    if (isPresidentPhase) {
      onPresidentDiscard(idx)
    } else {
      onChancellorEnact(idx)
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#050507]/[0.88] px-[16px] backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="figma-rim-gold relative w-full max-w-[376px] rounded-[26px] bg-[#0e0e13] p-[20px] shadow-[0_24px_60px_rgba(0,0,0,0.9)]"
      >
        <div className="flex items-start justify-between gap-[10px]">
          <div>
            <span className="inline-block rounded-full border border-[#f5b8414d] bg-[#1a140bd9] px-[10px] py-[3px] text-[10.5px] font-bold text-[#fde68a]">
              {isPresidentPhase ? 'صلاحية الرئيس' : 'صلاحية المستشار'}
            </span>
            <h2 className="mt-[8px] text-[18px] font-extrabold text-white">
              {isPresidentPhase
                ? 'اختر بطاقة لاستبعادها سراً'
                : 'اختر القانون الذي تريد تمريره'}
            </h2>
            <p className="mt-[3px] text-[11.5px] text-[#9ca3af]">
              {isPresidentPhase
                ? 'ستُمرّر البطاقتان المتبقيتان إلى المستشار.'
                : 'البطاقة الأخرى ستُستبعد في كومة المستبعدات.'}
            </p>
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق"
              className="flex size-[32px] shrink-0 items-center justify-center rounded-full border border-white/12 bg-white/[0.06] text-white"
            >
              <X className="h-[15px] w-[15px]" />
            </button>
          )}
        </div>

        {/* Cards Row */}
        <div
          className={`mt-[18px] grid gap-[10px] ${
            cards.length === 3 ? 'grid-cols-3' : 'mx-auto max-w-[240px] grid-cols-2'
          }`}
        >
          {cards.map((policy, idx) => {
            const isSelected = selectedIndex === idx
            return (
              <button
                key={idx}
                type="button"
                onClick={() => setSelectedIndex(idx)}
                className={`group relative aspect-[2/3] overflow-hidden rounded-[14px] border-2 transition-all ${
                  isSelected
                    ? isPresidentPhase
                      ? 'scale-[1.03] border-[#ef4444] shadow-[0_0_20px_rgba(239,68,68,0.45)]'
                      : 'scale-[1.03] border-[#f5b841] shadow-[0_0_20px_rgba(245,184,65,0.45)]'
                    : 'border-white/15 opacity-90 hover:opacity-100'
                }`}
              >
                <img
                  src={HITLER_POLICY_CARDS[policy]}
                  alt={policy === 'liberal' ? 'قانون ليبرالي' : 'قانون فاشي'}
                  className="h-full w-full object-cover"
                />
                {isSelected && (
                  <span
                    className={`absolute inset-x-[6px] bottom-[6px] rounded-full py-[3px] text-[10px] font-extrabold text-white ${
                      isPresidentPhase ? 'bg-[#dc2626]' : 'bg-[#d97706]'
                    }`}
                  >
                    {isPresidentPhase ? 'استبعاد' : 'تمرير'}
                  </span>
                )}
              </button>
            )
          })}
        </div>

        <button
          type="button"
          disabled={selectedIndex === null || submitting}
          onClick={handleConfirm}
          className="btn-gold-3d mt-[18px] w-full rounded-full py-[13px] text-[14px] font-extrabold text-[#110d05] disabled:opacity-45"
        >
          {isPresidentPhase ? 'تأكيد الاستبعاد' : 'تأكيد تمرير القانون'}
        </button>

        {isChancellorPhase && publicState.vetoUnlocked && (
          <button
            type="button"
            disabled={submitting}
            onClick={() => {
              setSelectedIndex(null)
              onRequestVeto()
            }}
            className="mt-[10px] flex w-full items-center justify-center gap-[6px] rounded-full border border-[#ef44444d] bg-[#220c0e] py-[11px] text-[12.5px] font-bold text-[#fca5a5] transition hover:bg-[#311114]"
          >
            <Ban className="h-[14px] w-[14px]" />
            طلب حق النقض (الفيتو)
          </button>
        )}
      </div>
    </div>
  )
}
