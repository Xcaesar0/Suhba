import { useState } from 'react'
import { Crown, Scale, Shield, Skull, X } from 'lucide-react'

interface SecretHitlerRulebookModalProps {
  open: boolean
  onClose: () => void
}

type RuleTab = 'roles' | 'flow' | 'powers'

export function SecretHitlerRulebookModal({
  open,
  onClose,
}: SecretHitlerRulebookModalProps) {
  const [tab, setTab] = useState<RuleTab>('roles')

  if (!open) return null

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#050507]/[0.88] px-[16px] backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="figma-rim-gold relative flex max-h-[84dvh] w-full max-w-[376px] flex-col rounded-[26px] bg-[#0e0e13] p-[20px] shadow-[0_24px_60px_rgba(0,0,0,0.92)]"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-[10px]">
          <div>
            <span className="inline-block rounded-full border border-[#f5b8414d] bg-[#1a140bd9] px-[10px] py-[3px] text-[10.5px] font-bold text-[#fde68a]">
              دليل اللعبة
            </span>
            <h2 className="mt-[6px] text-[19px] font-extrabold text-white">
              قواعد هتلر السري
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="flex size-[32px] shrink-0 items-center justify-center rounded-full border border-white/12 bg-white/[0.06] text-white"
          >
            <X className="h-[15px] w-[15px]" />
          </button>
        </div>

        {/* 3 Tabs */}
        <div className="mt-[14px] grid grid-cols-3 gap-[6px] rounded-[14px] border border-white/10 bg-white/[0.03] p-[4px]">
          {(
            [
              { id: 'roles', label: 'الأدوار' },
              { id: 'flow', label: 'سير الجولة' },
              { id: 'powers', label: 'الصلاحيات' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`rounded-[10px] py-[7px] text-[12px] font-bold transition ${
                tab === item.id
                  ? 'bg-[#f5b841] text-[#110d05]'
                  : 'text-[#cbd5e1] hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Tab Body */}
        <div className="mt-[14px] min-h-0 flex-1 space-y-[10px] overflow-y-auto pl-[2px] text-[12.5px] leading-[1.65] text-[#d1d5db]">
          {tab === 'roles' && (
            <>
              <div className="rounded-[16px] border border-[#38bdf840] bg-[#091521] p-[12px]">
                <div className="flex items-center gap-[7px] font-bold text-[#7dd3fc]">
                  <Shield className="h-[15px] w-[15px]" />
                  الليبراليون (الأغلبية)
                </div>
                <p className="mt-[4px] text-[12px]">
                  لا يعرفون هوية بعضهم البعض. يفوزون بتمرير 5 قوانين ليبرالية أو
                  بإعدام الفوهر.
                </p>
              </div>

              <div className="rounded-[16px] border border-[#ef444440] bg-[#1b0b0d] p-[12px]">
                <div className="flex items-center gap-[7px] font-bold text-[#fca5a5]">
                  <Crown className="h-[15px] w-[15px]" />
                  الفاشيون والفوهر (الأقلية)
                </div>
                <p className="mt-[4px] text-[12px]">
                  في 5–6 لاعبين يعرف الفاشي والفوهر بعضهما. في 7–10 لاعبين يعرف
                  الفاشيون بعضهم والفوهر، لكن الفوهر لا يعرف الفاشيين. يفوزون
                  بتمرير 6 قوانين فاشية أو بانتخاب الفوهر مستشاراً بعد تمرير 3
                  قوانين فاشية.
                </p>
              </div>
            </>
          )}

          {tab === 'flow' && (
            <>
              <div className="rounded-[16px] border border-white/10 bg-white/[0.03] p-[12px]">
                <p className="font-bold text-white">1. الترشيح والتصويت</p>
                <p className="mt-[3px] text-[12px]">
                  يرشح الرئيس مستشاراً مؤهلاً (لا يجوز ترشيح آخر مستشار أو رئيس
                  سابق في الجلسات الكبيرة)، ثم يصوّت الجميع سراً بـ نعم أو لا.
                </p>
              </div>
              <div className="rounded-[16px] border border-white/10 bg-white/[0.03] p-[12px]">
                <p className="font-bold text-white">2. الجلسة التشريعية</p>
                <p className="mt-[3px] text-[12px]">
                  يسحب الرئيس 3 قوانين ويستبعد واحداً، ثم يختار المستشار واحداً
                  من الاثنين المتبقيين لتمريره.
                </p>
              </div>
              <div className="rounded-[16px] border border-white/10 bg-white/[0.03] p-[12px]">
                <p className="font-bold text-white">3. مؤشر الفوضى (3)</p>
                <p className="mt-[3px] text-[12px]">
                  إذا فشلت 3 حكومات متتالية، يُمرر أعلى قانون من الرزمة تلقائياً
                  بدون صلاحيات رئاسية.
                </p>
              </div>
            </>
          )}

          {tab === 'powers' && (
            <>
              <div className="rounded-[16px] border border-white/10 bg-white/[0.03] p-[12px]">
                <p className="font-bold text-[#fde68a]">كشف الهوية / الاطلاع / الانتخاب</p>
                <p className="mt-[3px] text-[12px]">
                  تُفعّل عند تمرير قوانين فاشية معينة حسب عدد اللاعبين (5–6،
                  7–8، 9–10).
                </p>
              </div>
              <div className="rounded-[16px] border border-[#ef444440] bg-[#1b0b0d] p-[12px]">
                <div className="flex items-center gap-[6px] font-bold text-[#fca5a5]">
                  <Skull className="h-[15px] w-[15px]" />
                  الإعدام (القانون الفاشي 4 و 5)
                </div>
                <p className="mt-[3px] text-[12px]">
                  يختار الرئيس لاعباً لإعدامه. إذا أُعدم الفوهر يفوز الليبراليون
                  فوراً!
                </p>
              </div>
              <div className="rounded-[16px] border border-white/10 bg-white/[0.03] p-[12px]">
                <div className="flex items-center gap-[6px] font-bold text-white">
                  <Scale className="h-[15px] w-[15px]" />
                  حق النقض (الفيتو)
                </div>
                <p className="mt-[3px] text-[12px]">
                  يُفتح بعد القانون الفاشي الخامس. يمكن للمستشار طلب نقض
                  البطاقتين بموافقة الرئيس.
                </p>
              </div>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="btn-gold-3d mt-[14px] w-full rounded-full py-[12px] text-[13.5px] font-extrabold text-[#110d05]"
        >
          فهمت
        </button>
      </div>
    </div>
  )
}
