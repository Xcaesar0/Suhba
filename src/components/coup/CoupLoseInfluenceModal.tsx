import { useState } from 'react'
import { Info, ShieldOff, X } from 'lucide-react'
import { COUP_ROLES, type CoupRole } from '../../lib/coupEngine'
import { COUP_CARD_IMAGES, getCoupCardCropClass } from './coupAssets'

interface CoupLoseInfluenceModalProps {
  hand: CoupRole[]
  reason?: 'coup' | 'assassinate' | 'challenge_lost'
  busy: boolean
  onConfirmLose: (cardIndex: number) => Promise<{ ok: boolean; error?: string }>
}

const REASON_LABELS: Record<'coup' | 'assassinate' | 'challenge_lost', string> = {
  coup: 'خسارة نفوذ • انقلاب',
  assassinate: 'خسارة نفوذ • اغتيال',
  challenge_lost: 'خسارة نفوذ • نتيجة التحدّي',
}

export function CoupLoseInfluenceModal({
  hand,
  reason = 'challenge_lost',
  busy,
  onConfirmLose,
}: CoupLoseInfluenceModalProps) {
  const [selectedIdx, setSelectedIdx] = useState(0)
  const safeIdx = selectedIdx < hand.length ? selectedIdx : 0
  const selectedRole = hand[safeIdx]
  const remainingAfter = Math.max(0, hand.length - 1)

  if (hand.length === 0) return null

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-50 mx-auto flex w-full max-w-[390px] flex-col items-center justify-center overflow-y-auto bg-[#050507d6] px-[16px] py-[16px] backdrop-blur-[7px] md:max-w-[640px]"
    >
      <div
        className="pointer-events-none absolute left-[25px] top-[210px] h-[380px] w-[340px] rounded-full"
        style={{
          background:
            'radial-gradient(circle, rgba(220,38,38,0.22) 0%, rgba(251,191,36,0.06) 45%, transparent 75%)',
        }}
      />

      <div className="relative flex w-full flex-col items-center gap-[16px] rounded-[26px] border border-[#fcd34d80] bg-[#0d0d12f0] p-[20px] shadow-[0_18px_20px_rgba(0,0,0,0.88)] backdrop-blur-[13px]">
        {/* Modal_Header */}
        <div className="flex w-full flex-col items-center gap-[6px]">
          <div className="flex items-center gap-[6px] rounded-full border border-[#ef444499] bg-[#2a0e16d1] px-[12px] py-[5px]">
            <ShieldOff className="h-[12px] w-[12px] text-[#f87171]" />
            <span className="text-[11px] font-bold text-[#fecaca]">
              {REASON_LABELS[reason]}
            </span>
          </div>

          <h2 className="w-full text-center text-[20px] font-bold text-white">
            اختر بطاقة لتخسرها
          </h2>
          <p className="w-full text-center text-[12px] text-[#c4c9d4]">
            ستُكشف هذه البطاقة أمام جميع اللاعبين وتخرج من يدك حتى نهاية الجولة.
          </p>
        </div>

        {/* Card_Picker_Row */}
        <div className="flex items-center justify-center gap-[14px]">
          {hand.map((role, idx) => {
            const isSelected = idx === safeIdx
            const meta = COUP_ROLES[role]

            return (
              <button
                key={`${role}-${idx}`}
                type="button"
                onClick={() => setSelectedIdx(idx)}
                className="flex flex-col items-center gap-[8px] transition"
              >
                <div className="relative h-[216px] w-[146px]">
                  <div
                    className={`relative h-[216px] w-[146px] overflow-hidden rounded-[14px] transition ${
                      isSelected
                        ? 'border-[2.5px] border-[#ef4444] shadow-[0_12px_22px_rgba(0,0,0,0.8),0_0_22px_2px_rgba(239,68,68,0.65)]'
                        : 'border border-[#d8b4fe38] shadow-[0_8px_16px_rgba(0,0,0,0.65)]'
                    }`}
                  >
                    <img
                      alt={meta.nameAr}
                      src={COUP_CARD_IMAGES[role]}
                      className={`${getCoupCardCropClass(role)} ${
                        isSelected ? '' : 'opacity-78'
                      }`}
                    />
                  </div>

                  {isSelected && (
                    <span className="absolute -right-[8px] -top-[8px] flex size-[26px] items-center justify-center rounded-full border-2 border-white bg-[#ef4444] shadow-[0_4px_10px_rgba(0,0,0,0.75)]">
                      <X className="h-[14px] w-[14px] stroke-[3] text-white" />
                    </span>
                  )}
                </div>

                <div
                  className={`rounded-full border px-[10px] py-[4px] ${
                    isSelected
                      ? 'border-[#fca5a5bf] bg-[#991b1beb]'
                      : 'border-white/18 bg-[#16161cb8]'
                  }`}
                >
                  <span
                    className={`text-[10.5px] ${
                      isSelected
                        ? 'font-bold text-white'
                        : 'font-medium text-[#9ca3af]'
                    }`}
                  >
                    {isSelected
                      ? `محددة للاستبعاد • ${meta.nameAr}`
                      : `الاحتفاظ بها • ${meta.nameAr}`}
                  </span>
                </div>
              </button>
            )
          })}
        </div>

        {/* Status_Strip */}
        <div className="flex h-[44px] w-full items-center justify-center gap-[8px] rounded-[12px] border border-[#fde68a40] bg-[#161418bf] px-[12px]">
          <Info className="h-[13px] w-[13px] text-[#fde68a]" />
          <span className="tabular-nums text-[11.5px] font-medium text-[#fde68a]">
            {remainingAfter > 0
              ? `يتبقى لديك ${remainingAfter} نفوذ بعد كشف هذه البطاقة`
              : 'ستخرج من هذه الجولة بعد كشف هذه البطاقة'}
          </span>
        </div>

        {/* Modal_Footer */}
        <div className="flex w-full flex-col items-center gap-[8px]">
          <button
            type="button"
            disabled={busy}
            onClick={() => void onConfirmLose(safeIdx)}
            className="flex h-[52px] w-full items-center justify-center gap-[8px] rounded-full border border-[#fde68abf] px-[20px] shadow-[0_6px_8px_rgba(220,38,38,0.45)] transition active:scale-[0.99] disabled:opacity-55"
            style={{
              background:
                'linear-gradient(180deg, #f87171 0%, #dc2626 50%, #991b1b 100%)',
              boxShadow:
                'inset 0px -2px 3px rgba(69,10,10,0.7), inset 0px 1px 1px rgba(255,255,255,0.5), 0px 6px 8px rgba(220,38,38,0.45)',
            }}
          >
            <ShieldOff className="h-[15px] w-[15px] text-white" />
            <span className="text-[14.5px] font-bold text-white">
              تأكيد خسارة بطاقة {selectedRole ? COUP_ROLES[selectedRole].nameAr : ''}
            </span>
          </button>

          <p className="text-center text-[10px] text-[#9ca3af]">
            لا يمكن التراجع بعد تأكيد الاختيار
          </p>
        </div>
      </div>
    </div>
  )
}
