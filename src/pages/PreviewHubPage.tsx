import { ChevronLeft, Crown, Eye, Lock } from 'lucide-react'
import { Link } from 'react-router-dom'
import coupIcon from '../assets/icons/coup-icon.png'
import hitlerIcon from '../assets/icons/hitler-icon.png'

export function PreviewHubPage() {
  return (
    <div
      dir="rtl"
      className="relative mx-auto flex min-h-dvh w-full max-w-[390px] flex-col justify-between bg-[#050507] px-[18px] py-[28px]"
    >
      <div>
        <div className="mb-[18px] flex items-center justify-between">
          <div className="inline-flex items-center gap-[6px] rounded-full border border-[#fbbf2466] bg-[#22180cd1] px-[12px] py-[5px]">
            <Eye className="h-[13px] w-[13px] text-[#fbbf24]" />
            <span className="text-[11px] font-bold text-[#fde68a]">
              بيئة معاينة الواجهات
            </span>
          </div>

          <Link
            to="/"
            className="rounded-full border border-white/15 bg-white/[0.06] px-[12px] py-[5px] text-[11px] font-semibold text-slate-200 transition hover:bg-white/12"
          >
            الرئيسية
          </Link>
        </div>

        <h1 className="text-[22px] font-bold text-white">معاينة شاشات اللعب</h1>
        <p className="mt-[4px] text-[12px] text-[#98a2b3]">
          استعرض كل شاشات وحالات اللعب ببيانات محاكاة جاهزة بدون الحاجة للاعب ثانٍ.
        </p>

        <div className="mt-[22px] flex flex-col gap-[12px]">
          <Link
            to="/preview/coup"
            className="figma-rim-gold flex items-center justify-between rounded-[22px] bg-[#12101acc] p-[14px] transition hover:brightness-110"
          >
            <div className="flex items-center gap-[12px]">
              <img
                src={coupIcon}
                alt="انقلاب"
                className="h-[56px] w-[56px] rounded-[14px] object-contain"
              />
              <div className="flex flex-col gap-[3px]">
                <div className="flex items-center gap-[6px]">
                  <span className="text-[16px] font-bold text-white">انقلاب (Coup)</span>
                  <span className="tabular-nums rounded-full border border-[#34d39980] bg-[#10b98129] px-[8px] py-[2px] text-[9.5px] font-bold text-[#6ee7b7]">
                    17 شاشة
                  </span>
                </div>
                <span className="text-[11.5px] text-[#c4c9d4]">
                  التوزيع، الطاولة، التحدّي، الاستبعاد، التبادل والفوز
                </span>
              </div>
            </div>
            <ChevronLeft className="h-[18px] w-[18px] text-[#fbbf24]" />
          </Link>

          <div className="flex cursor-not-allowed items-center justify-between rounded-[22px] border border-white/10 bg-[#0d0d12] p-[14px] opacity-55">
            <div className="flex items-center gap-[12px]">
              <img
                src={hitlerIcon}
                alt="هتلر السري"
                className="h-[56px] w-[56px] rounded-[14px] object-contain"
              />
              <div className="flex flex-col gap-[3px]">
                <div className="flex items-center gap-[6px]">
                  <span className="text-[16px] font-bold text-white">هتلر السري</span>
                  <span className="inline-flex items-center gap-[3px] rounded-full border border-[#fde68a66] bg-[#09090e] px-[8px] py-[2px] text-[9.5px] font-bold text-[#fde68a]">
                    <Lock className="h-[9px] w-[9px]" />
                    قريباً
                  </span>
                </div>
                <span className="text-[11.5px] text-[#98a2b3]">
                  ستُضاف شاشات هتلر السري في المرحلة القادمة
                </span>
              </div>
            </div>
            <Crown className="h-[16px] w-[16px] text-white/25" />
          </div>
        </div>
      </div>

      <p className="text-center text-[11px] text-[#6b7280]">
        صُحْبَة • وضع المعاينة المباشر
      </p>
    </div>
  )
}
