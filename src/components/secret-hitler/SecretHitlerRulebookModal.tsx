import { useState } from 'react'
import { AlertTriangle, BookOpen, Crown, Info, Scale, Shield, Skull, X } from 'lucide-react'

interface SecretHitlerRulebookModalProps {
  open: boolean
  onClose: () => void
}

type RuleTab = 'roles' | 'laws' | 'powers'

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
      aria-label="دليل قوانين المجلس"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#050507]/[0.88] px-[16px] backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="figma-rim-gold relative flex max-h-[85dvh] w-full max-w-[358px] flex-col rounded-[26px] bg-[#0e0e13] p-[18px] shadow-[0_24px_60px_rgba(0,0,0,0.92)]"
      >
        {/* Header (12A_Rulebook_Modal) */}
        <div className="flex items-start justify-between gap-[10px]">
          <div className="flex items-center gap-[10px]">
            <span className="flex size-[38px] shrink-0 items-center justify-center rounded-[12px] border border-[#f5b8414d] bg-[#1e170b]">
              <BookOpen className="h-[18px] w-[18px] text-[#f5b841]" />
            </span>
            <div>
              <h2 className="text-[17.5px] font-extrabold text-white">
                دليل قوانين المجلس
              </h2>
              <p className="text-[11px] font-medium text-[#9ca3af]">
                هتلر السري • مرجع سريع أثناء اللعب
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="flex size-[34px] shrink-0 items-center justify-center rounded-full border border-white/12 bg-white/[0.06] text-white"
          >
            <X className="h-[15px] w-[15px]" />
          </button>
        </div>

        {/* 3 Tabs (12A) */}
        <div className="mt-[14px] grid grid-cols-3 gap-[6px] rounded-[14px] border border-white/10 bg-[#14141a] p-[4px]">
          {(
            [
              { id: 'roles', label: 'الأدوار' },
              { id: 'laws', label: 'القوانين' },
              { id: 'powers', label: 'الصلاحيات' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`rounded-[10px] py-[8px] text-[12px] font-extrabold transition ${
                tab === item.id
                  ? 'btn-gold-3d text-[#110d05]'
                  : 'text-[#cbd5e1] hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Tab Body */}
        <div className="mt-[14px] min-h-0 flex-1 space-y-[10px] overflow-y-auto pl-[2px]">
          {tab === 'roles' && (
            <>
              <div className="rounded-[16px] border border-[#38bdf840] bg-[#09121a] p-[12px]">
                <div className="flex items-center justify-between gap-[8px]">
                  <span className="inline-flex items-center gap-[6px] text-[13.5px] font-extrabold text-[#7dd3fc]">
                    <Shield className="h-[15px] w-[15px]" />
                    الليبراليون
                  </span>
                  <span className="rounded-full border border-[#38bdf84d] bg-[#0c2235] px-[9px] py-[2px] text-[10px] font-bold text-[#7dd3fc]">
                    أغلبية المجلس
                  </span>
                </div>
                <p className="mt-[6px] text-[11.5px] leading-[1.6] text-[#cbd5e1]">
                  لا يعرفون هويات بعضهم البعض. يفوزون عند إقرار 5 قوانين
                  ليبرالية أو عند إعدام الفوهرر.
                </p>
              </div>

              <div className="rounded-[16px] border border-[#ef444440] bg-[#180c0e] p-[12px]">
                <div className="flex items-center justify-between gap-[8px]">
                  <span className="inline-flex items-center gap-[6px] text-[13.5px] font-extrabold text-[#fca5a5]">
                    <AlertTriangle className="h-[15px] w-[15px]" />
                    الفاشيون
                  </span>
                  <span className="rounded-full border border-[#ef44444d] bg-[#2a1014] px-[9px] py-[2px] text-[10px] font-bold text-[#fca5a5]">
                    أقلية سرية
                  </span>
                </div>
                <p className="mt-[6px] text-[11.5px] leading-[1.6] text-[#cbd5e1]">
                  يعرفون هويات بعضهم وهوية الفوهرر. يفوزون عند إقرار 6 قوانين
                  فاشية أو انتخاب الفوهرر مستشاراً بعد 3 قوانين فاشية.
                </p>
              </div>

              <div className="rounded-[16px] border border-[#f5b84140] bg-[#171209] p-[12px]">
                <div className="flex items-center justify-between gap-[8px]">
                  <span className="inline-flex items-center gap-[6px] text-[13.5px] font-extrabold text-[#fde68a]">
                    <Crown className="h-[15px] w-[15px]" />
                    الفوهرر (الزعيم السري)
                  </span>
                  <span className="rounded-full border border-[#f5b8414d] bg-[#291e0b] px-[9px] py-[2px] text-[10px] font-bold text-[#fde68a]">
                    هدف الفوز
                  </span>
                </div>
                <p className="mt-[6px] text-[11.5px] leading-[1.6] text-[#cbd5e1]">
                  لا يعرف الفاشيين في الألعاب الكبيرة (7–10 لاعبين)، وعليه كسب
                  ثقة المجلس لتولي منصب المستشار أو تمرير القوانين الفاشية.
                </p>
              </div>

              <div className="flex items-center gap-[8px] rounded-[14px] border border-white/10 bg-[#14141a] px-[12px] py-[9px] text-[11px] text-[#cbd5e1]">
                <Info className="h-[14px] w-[14px] shrink-0 text-[#f5b841]" />
                <span>
                  ترتيب الجولة: ترشيح المستشار ← تصويت ← سحب وإقرار ← صلاحية رئاسية.
                </span>
              </div>
            </>
          )}

          {tab === 'laws' && (
            <>
              <div className="rounded-[16px] border border-white/10 bg-[#14141a] p-[12px]">
                <p className="text-[13px] font-extrabold text-white">
                  1. الترشيح والتصويت
                </p>
                <p className="mt-[4px] text-[11.5px] leading-[1.6] text-[#cbd5e1]">
                  يرشح الرئيس مستشاراً مؤهلاً (لا يجوز ترشيح آخر مستشار أو رئيس
                  سابق في الجلسات الكبيرة)، ثم يصوّت الجميع سراً بـ نعم أو لا.
                </p>
              </div>
              <div className="rounded-[16px] border border-white/10 bg-[#14141a] p-[12px]">
                <p className="text-[13px] font-extrabold text-white">
                  2. الجلسة التشريعية
                </p>
                <p className="mt-[4px] text-[11.5px] leading-[1.6] text-[#cbd5e1]">
                  يسحب الرئيس 3 قوانين ويستبعد واحداً، ثم يختار المستشار واحداً
                  من الاثنين المتبقيين لتمريره.
                </p>
              </div>
              <div className="rounded-[16px] border border-[#f5b84140] bg-[#171209] p-[12px]">
                <p className="text-[13px] font-extrabold text-[#fde68a]">
                  3. مؤشر الفوضى (3)
                </p>
                <p className="mt-[4px] text-[11.5px] leading-[1.6] text-[#cbd5e1]">
                  إذا فشلت 3 حكومات متتالية، يُمرر أعلى قانون من الرزمة تلقائياً
                  بدون تفعيل صلاحية رئاسية.
                </p>
              </div>
            </>
          )}

          {tab === 'powers' && (
            <>
              <div className="rounded-[16px] border border-white/10 bg-[#14141a] p-[12px]">
                <p className="text-[13px] font-extrabold text-[#fde68a]">
                  كشف الهوية / الاطلاع / الانتخاب
                </p>
                <p className="mt-[4px] text-[11.5px] leading-[1.6] text-[#cbd5e1]">
                  تُفعّل عند تمرير قوانين فاشية معينة حسب عدد اللاعبين (5–6،
                  7–8، 9–10).
                </p>
              </div>
              <div className="rounded-[16px] border border-[#ef444440] bg-[#180c0e] p-[12px]">
                <div className="flex items-center gap-[6px] text-[13px] font-extrabold text-[#fca5a5]">
                  <Skull className="h-[15px] w-[15px]" />
                  الإعدام (القانون الفاشي 4 و 5)
                </div>
                <p className="mt-[4px] text-[11.5px] leading-[1.6] text-[#cbd5e1]">
                  يختار الرئيس لاعباً لإعدامه. إذا أُعدم الفوهرر يفوز الليبراليون
                  فوراً!
                </p>
              </div>
              <div className="rounded-[16px] border border-white/10 bg-[#14141a] p-[12px]">
                <div className="flex items-center gap-[6px] text-[13px] font-extrabold text-white">
                  <Scale className="h-[15px] w-[15px]" />
                  حق النقض (الفيتو)
                </div>
                <p className="mt-[4px] text-[11.5px] leading-[1.6] text-[#cbd5e1]">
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
          className="btn-gold-3d mt-[14px] w-full rounded-full py-[13px] text-[14px] font-extrabold text-[#110d05]"
        >
          فهمت، العودة إلى الطاولة
        </button>
      </div>
    </div>
  )
}
