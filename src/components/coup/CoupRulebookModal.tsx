import { useState } from 'react'
import { BookOpen, X } from 'lucide-react'
import { COUP_CARD_IMAGES, getCoupCardCropClass } from './coupAssets'

interface CoupRulebookModalProps {
  open: boolean
  onClose: () => void
}

type RuleTab = 'characters' | 'actions' | 'challenge'

const CHARACTER_ROWS = [
  {
    role: 'duke' as const,
    name: 'الدوق',
    action: 'ضريبة (+3 عملات)',
    block: 'يصدّ المساعدة',
    border: 'border-[#a855f740]',
    thumbBorder: 'border-[#a855f799]',
    actionText: 'text-[#d8b4fe]',
    pillBg: 'bg-[#a855f724] border-[#a855f759]',
    pillText: 'text-[#d8b4fe]',
  },
  {
    role: 'assassin' as const,
    name: 'القاتل',
    action: 'اغتيال (-3 عملات)',
    block: 'لا يصدّ',
    border: 'border-[#ef444440]',
    thumbBorder: 'border-[#ef444499]',
    actionText: 'text-[#9ca3af]',
    pillBg: 'bg-[#ef444424] border-[#ef444459]',
    pillText: 'text-[#9ca3af]',
  },
  {
    role: 'captain' as const,
    name: 'القبطان',
    action: 'سطو (+2 عملات)',
    block: 'يصدّ السطو',
    border: 'border-[#38bdf840]',
    thumbBorder: 'border-[#38bdf899]',
    actionText: 'text-[#7dd3fc]',
    pillBg: 'bg-[#38bdf824] border-[#38bdf859]',
    pillText: 'text-[#7dd3fc]',
  },
  {
    role: 'ambassador' as const,
    name: 'السفير',
    action: 'تبادل أوراق',
    block: 'يصدّ السطو',
    border: 'border-[#10b98140]',
    thumbBorder: 'border-[#10b98199]',
    actionText: 'text-[#6ee7b7]',
    pillBg: 'bg-[#10b98124] border-[#10b98159]',
    pillText: 'text-[#6ee7b7]',
  },
  {
    role: 'contessa' as const,
    name: 'الكونتيسا',
    action: 'دفاع فقط',
    block: 'تصدّ الاغتيال',
    border: 'border-[#f43f5e40]',
    thumbBorder: 'border-[#f43f5e99]',
    actionText: 'text-[#fda4af]',
    pillBg: 'bg-[#f43f5e24] border-[#f43f5e59]',
    pillText: 'text-[#fda4af]',
  },
] as const

export function CoupRulebookModal({ open, onClose }: CoupRulebookModalProps) {
  const [tab, setTab] = useState<RuleTab>('characters')

  if (!open) return null

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-50 mx-auto flex w-full max-w-[390px] flex-col items-center justify-center bg-[#050507d6] px-[16px] backdrop-blur-[7px] md:max-w-[640px]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="دليل قوانين انقلاب"
        className="relative flex max-h-[90dvh] w-full max-w-[390px] flex-col items-center gap-[14px] overflow-y-auto rounded-[26px] border border-[#fde68aa6] bg-[#0d0d12f5] p-[18px] shadow-[0_18px_20px_rgba(0,0,0,0.88)] backdrop-blur-[13px] md:max-w-[460px]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal_Header */}
        <div className="flex w-full items-center justify-between">
          <div className="flex items-center gap-[10px]">
            <div className="flex size-[32px] items-center justify-center rounded-full border border-[#fbbf2480] bg-[#f59e0b24]">
              <BookOpen className="h-[15px] w-[15px] text-[#fbbf24]" />
            </div>
            <h2 className="text-[18px] font-bold text-white">
              دليل قوانين انقلاب
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="flex size-[34px] items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-white/80 transition hover:bg-white/15"
          >
            <X className="h-[16px] w-[16px]" />
          </button>
        </div>

        {/* Rulebook_Tabs_3 */}
        <div className="flex h-[38px] w-full gap-[4px] rounded-[12px] border border-white/10 bg-white/[0.04] p-[4px]">
          {(
            [
              { id: 'characters', label: 'الشخصيات' },
              { id: 'actions', label: 'الحركات العامة' },
              { id: 'challenge', label: 'التحدّي' },
            ] as const
          ).map((item) => {
            const active = tab === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex h-full flex-1 items-center justify-center rounded-[9px] text-[11px] transition ${
                  active
                    ? 'bg-gradient-to-b from-[#fde047] to-[#d97706] font-bold text-[#141008] shadow-[0_2px_4px_rgba(245,158,11,0.35)]'
                    : 'font-medium text-[#9ca3af] hover:text-white'
                }`}
              >
                {item.label}
              </button>
            )
          })}
        </div>

        {/* Tab Content */}
        {tab === 'characters' && (
          <div className="flex w-full flex-col gap-[8px]">
            {CHARACTER_ROWS.map((row) => (
              <div
                key={row.role}
                className={`flex h-[58px] w-full items-center justify-between rounded-[12px] border bg-[#14151bc7] px-[10px] ${row.border}`}
              >
                <div className="flex items-center gap-[9px]">
                  <div
                    className={`relative h-[50px] w-[34px] shrink-0 overflow-hidden rounded-[6px] border ${row.thumbBorder}`}
                  >
                    <img
                      alt={row.name}
                      src={COUP_CARD_IMAGES[row.role]}
                      className={getCoupCardCropClass(row.role)}
                    />
                  </div>
                  <div className="flex flex-col items-start gap-[4px]">
                    <span className="text-[12.5px] font-bold text-white">
                      {row.name}
                    </span>
                    <span className={`tabular-nums text-[10.5px] font-medium ${row.actionText}`}>
                      {row.action}
                    </span>
                  </div>
                </div>

                <span
                  className={`rounded-full border px-[8px] py-[4px] text-[9.5px] font-semibold ${row.pillBg} ${row.pillText}`}
                >
                  {row.block}
                </span>
              </div>
            ))}
          </div>
        )}

        {tab === 'actions' && (
          <div className="flex w-full flex-col gap-[8px] text-right">
            <div className="rounded-[12px] border border-white/14 bg-[#14151bc7] p-[12px]">
              <p className="tabular-nums text-[12.5px] font-bold text-white">
                دخل (+1 عملة)
              </p>
              <p className="mt-0.5 text-[11px] text-[#9ca3af]">
                حركة آمنة لا يمكن لأحد منعها أو تحدّيها.
              </p>
            </div>
            <div className="rounded-[12px] border border-[#34d39940] bg-[#14151bc7] p-[12px]">
              <p className="tabular-nums text-[12.5px] font-bold text-[#a7f3d0]">
                مساعدة خارجية (+2 عملات)
              </p>
              <p className="mt-0.5 text-[11px] text-[#9ca3af]">
                لا يمكن تحدّيها، لكن يمكن لأي لاعب يملك (أو يدّعي) الدوق منعها.
              </p>
            </div>
            <div className="rounded-[12px] border border-[#ef444440] bg-[#14151bc7] p-[12px]">
              <p className="tabular-nums text-[12.5px] font-bold text-[#fca5a5]">
                انقلاب (-7 عملات)
              </p>
              <p className="mt-0.5 text-[11px] text-[#9ca3af]">
                يُسقط بطاقة نفوذ من الخصم مباشرة ولا يُمنع. إلزامي عند امتلاك 10 عملات أو أكثر.
              </p>
            </div>
          </div>
        )}

        {tab === 'challenge' && (
          <div className="flex w-full flex-col gap-[8px] text-right">
            <div className="rounded-[12px] border border-[#f59e0b40] bg-[#14151bc7] p-[12px]">
              <p className="text-[12.5px] font-bold text-[#fde68a]">
                الادّعاء والتحدّي
              </p>
              <p className="mt-0.5 text-[11px] leading-relaxed text-[#c4c9d4]">
                يمكنك الادّعاء بأي شخصية حتى لو لم تكن تملكها، لكن أي لاعب يحق له تحدّيك.
              </p>
            </div>
            <div className="rounded-[12px] border border-[#34d39940] bg-[#14151bc7] p-[12px]">
              <p className="text-[12.5px] font-bold text-[#6ee7b7]">
                إذا كان الادّعاء صحيحاً
              </p>
              <p className="mt-0.5 text-[11px] leading-relaxed text-[#c4c9d4]">
                يخسر المتحدّي بطاقة نفوذ، ويعيد المدّعي بطاقته للرزمة ويسحب بطاقة بديلة سراً.
              </p>
            </div>
            <div className="rounded-[12px] border border-[#ef444440] bg-[#14151bc7] p-[12px]">
              <p className="text-[12.5px] font-bold text-[#fca5a5]">
                إذا كان الادّعاء كاذباً
              </p>
              <p className="mt-0.5 text-[11px] leading-relaxed text-[#c4c9d4]">
                يفشل الإجراء ويخسر المدّعي بطاقة نفوذ فوراً.
              </p>
            </div>
          </div>
        )}

        <p className="text-center text-[11px] font-medium text-[#fde68a]">
          تذكّر: يمكنك الادّعاء بأي شخصية، لكن احذر من التحدّي!
        </p>

        <button
          type="button"
          onClick={onClose}
          className="flex h-[46px] w-full items-center justify-center rounded-full border border-white/18 bg-[#16161cb8] text-[13px] font-bold text-white transition hover:bg-white/12"
        >
          إغلاق الدليل
        </button>
      </div>
    </div>
  )
}
