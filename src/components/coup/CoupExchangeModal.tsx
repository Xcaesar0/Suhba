import { useState } from 'react'
import { Check, RefreshCw } from 'lucide-react'
import { COUP_ROLES, type CoupRole } from '../../lib/coupEngine'
import { COUP_CARD_IMAGES, getCoupCardCropClass } from './coupAssets'

interface CoupExchangeModalProps {
  options: CoupRole[]
  keepCount: number
  busy: boolean
  onConfirmExchange: (keepIndices: number[]) => Promise<{ ok: boolean; error?: string }>
}

export function CoupExchangeModal({
  options,
  keepCount,
  busy,
  onConfirmExchange,
}: CoupExchangeModalProps) {
  const [selectedIndices, setSelectedIndices] = useState<number[]>(() =>
    Array.from({ length: Math.min(keepCount, options.length) }, (_, i) => i)
  )
  const [error, setError] = useState<string | null>(null)

  const toggleIndex = (idx: number) => {
    setError(null)
    setSelectedIndices((prev) => {
      if (prev.includes(idx)) {
        return prev.filter((i) => i !== idx)
      }
      if (prev.length >= keepCount) {
        return [...prev.slice(1), idx]
      }
      return [...prev, idx]
    })
  }

  const returnCount = Math.max(0, options.length - selectedIndices.length)
  const canConfirm = selectedIndices.length === keepCount && !busy

  const handleConfirm = async () => {
    if (!canConfirm) return
    const res = await onConfirmExchange(selectedIndices)
    if (!res.ok && res.error) setError(res.error)
  }

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-50 mx-auto flex w-full max-w-[390px] flex-col items-center justify-center overflow-y-auto bg-[#050507d6] px-[16px] py-[16px] backdrop-blur-[7px] md:max-w-[640px]"
    >
      <div
        className="pointer-events-none absolute left-[25px] top-[210px] h-[380px] w-[340px] rounded-full"
        style={{
          background:
            'radial-gradient(circle, rgba(16,185,129,0.22) 0%, rgba(52,211,153,0.06) 45%, transparent 75%)',
        }}
      />

      <div className="relative flex w-full flex-col items-center gap-[13px] rounded-[26px] border border-[#6ee7b78c] bg-[#0d0d12f0] p-[18px] shadow-[0_18px_20px_rgba(0,0,0,0.88)] backdrop-blur-[13px]">
        {/* Modal_Header */}
        <div className="flex w-full flex-col items-center gap-[6px]">
          <div className="flex items-center gap-[6px] rounded-full border border-[#34d399a6] bg-[#0c201acc] px-[12px] py-[5px]">
            <RefreshCw className="h-[12px] w-[12px] text-[#a7f3d0]" />
            <span className="text-[11px] font-bold text-[#a7f3d0]">
              قدرة السفير • تبادل الأوراق
            </span>
          </div>

          <h2 className="w-full text-center text-[20px] font-bold text-white">
            {keepCount === 1
              ? 'اختر بطاقة واحدة للاحتفاظ بها'
              : 'اختر بطاقتين للاحتفاظ بهما'}
          </h2>
          <p className="w-full text-center text-[11.5px] text-[#c4c9d4]">
            ستُعاد البطاقات غير المختارة إلى الرزمة وتُخلط سراً.
          </p>
        </div>

        {/* Counter_Strip */}
        <div className="flex h-[40px] w-full items-center justify-between rounded-[12px] border border-[#10b98159] bg-[#0e1816b8] px-[12px]">
          <div className="flex items-center gap-[6px]">
            <span className="size-[7px] rounded-full bg-[#10b981] shadow-[0_0_8px_#10b981]" />
            <span className="tabular-nums text-[11.5px] font-bold text-[#a7f3d0]">
              المختار: {selectedIndices.length} / {keepCount} بطاقات
            </span>
          </div>
          <span className="tabular-nums text-[11px] font-medium text-[#9ca3af]">
            الرزمة: تعود {returnCount}
          </span>
        </div>

        {/* Exchange_Grid (2x2 or 3 cards) */}
        <div className="grid grid-cols-2 gap-x-[16px] gap-y-[12px]">
          {options.map((role, idx) => {
            const isSelected = selectedIndices.includes(idx)
            const meta = COUP_ROLES[role]

            return (
              <button
                key={`${role}-${idx}`}
                type="button"
                onClick={() => toggleIndex(idx)}
                className="relative h-[186px] w-[122px] text-center transition"
              >
                <div
                  className={`relative h-[178px] w-[122px] overflow-hidden rounded-[12px] transition ${
                    isSelected
                      ? 'border-[2.5px] border-[#10b981] shadow-[0_8px_18px_rgba(0,0,0,0.75),0_0_18px_1px_rgba(16,185,129,0.55)]'
                      : 'border border-white/16'
                  }`}
                >
                  <img
                    alt={meta.nameAr}
                    src={COUP_CARD_IMAGES[role]}
                    className={`${getCoupCardCropClass(role)} ${
                      isSelected ? '' : 'opacity-65'
                    }`}
                  />
                </div>

                {isSelected && (
                  <span className="absolute -right-[6px] -top-[6px] flex size-[24px] items-center justify-center rounded-full border-2 border-white bg-[#10b981] shadow-[0_4px_10px_rgba(0,0,0,0.7)]">
                    <Check className="h-[13px] w-[13px] stroke-[3] text-white" />
                  </span>
                )}

                <div
                  className={`absolute left-1/2 top-[166px] -translate-x-1/2 whitespace-nowrap rounded-full border px-[9px] py-[3px] ${
                    isSelected
                      ? 'border-[#34d399d9] bg-[#064e3bf0]'
                      : 'border-white/20 bg-[#121218e0]'
                  }`}
                >
                  <span
                    className={`text-[9.5px] ${
                      isSelected ? 'font-bold text-white' : 'font-medium text-[#9ca3af]'
                    }`}
                  >
                    {isSelected ? `احتفاظ • ${meta.nameAr}` : 'تعود للرزمة'}
                  </span>
                </div>
              </button>
            )
          })}
        </div>

        {error && <p className="text-[11px] font-semibold text-rose-400">{error}</p>}

        {/* Modal_Footer */}
        <div className="flex w-full flex-col items-center gap-[7px]">
          <button
            type="button"
            disabled={!canConfirm}
            onClick={() => void handleConfirm()}
            className="flex h-[52px] w-full items-center justify-center gap-[8px] rounded-full border border-[#fde68abf] px-[18px] shadow-[0_6px_8px_rgba(16,185,129,0.4)] transition active:scale-[0.99] disabled:opacity-50"
            style={{
              background:
                'linear-gradient(180deg, #34d399 0%, #10b981 45%, #065f46 100%)',
            }}
          >
            <RefreshCw className="h-[14px] w-[14px] text-white" />
            <span className="tabular-nums text-[14px] font-bold text-white">
              تأكيد التبادل وإرجاع {returnCount} للرزمة
            </span>
          </button>

          <p className="text-center text-[10px] text-[#9ca3af]">
            لا يرى باقي اللاعبين الأوراق التي سحبتها أو أعدتها
          </p>
        </div>
      </div>
    </div>
  )
}
