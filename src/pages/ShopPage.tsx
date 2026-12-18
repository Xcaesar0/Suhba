import { Clock, LayoutGrid, Lock, ShoppingBag } from 'lucide-react'
import { Link } from 'react-router-dom'
import spotlightCone from '../assets/spotlight-cone.svg'
import { CashPill } from '../components/CashPill'
import { withDebug } from '../lib/debugMode'

export function ShopPage() {
  return (
    <div
      className="relative min-h-dvh overflow-x-hidden bg-[#050507] pb-[112px]"
      style={{
        backgroundImage:
          'linear-gradient(180deg, #050507 0%, #08080A 50%, #050507 100%)',
      }}
    >
      {/* Overhead Spotlight */}
      <div className="spotlight-mask pointer-events-none fixed inset-x-0 top-0 mx-auto h-[520px] w-full max-w-[390px] overflow-hidden md:max-w-[680px]">
        <img
          src={spotlightCone}
          alt=""
          className="h-full w-full scale-[1.22] object-cover object-top"
        />
      </div>

      {/* Ambient_Light_Pool behind center card */}
      <div
        className="pointer-events-none fixed top-[240px] left-1/2 h-[320px] w-[320px] -translate-x-1/2 rounded-full"
        style={{
          background:
            'radial-gradient(circle, rgba(245, 158, 11, 0.14) 0%, rgba(245, 158, 11, 0.03) 45%, transparent 72%)',
        }}
      />

      <main className="relative mx-auto flex w-full max-w-[390px] flex-col px-[20px] pt-[25px] md:max-w-[680px] md:px-[24px]">
        {/* Top_Header (h-[44px]) */}
        <header className="flex h-[44px] w-full items-center justify-between">
          <h1 className="text-[20px] font-bold leading-normal text-white">المتجر</h1>
          <CashPill />
        </header>

        {/* Shop_Center_Stage */}
        <div className="flex min-h-[calc(100dvh-190px)] items-center justify-center py-[24px]">
          <div className="figma-rim-gold relative flex w-full flex-col items-center justify-center gap-[16px] rounded-[26px] bg-[#0d0d12e6] px-[22px] py-[28px] text-center shadow-[0_20px_20px_rgba(0,0,0,0.75),inset_0_1px_1px_rgba(253,230,138,0.22)] backdrop-blur-[12px] md:mx-auto md:max-w-[460px]">
            {/* Icon_Medallion (76px) */}
            <div className="relative flex h-[76px] w-[76px] items-center justify-center rounded-full border border-[#f59e0b66] bg-gradient-to-b from-[#f59e0b24] to-transparent text-[#FBBF24] shadow-[0_0_28px_rgba(245,158,11,0.18)]">
              <ShoppingBag className="h-[32px] w-[32px]" strokeWidth={1.75} />
              <span className="absolute -bottom-[2px] -left-[2px] flex h-[28px] w-[28px] items-center justify-center rounded-full border border-[#f59e0b80] bg-[#0A0A0E] text-[#FBBF24] shadow">
                <Lock className="h-[13px] w-[13px]" />
              </span>
            </div>

            {/* Pill_Status_ComingSoon */}
            <div className="inline-flex items-center justify-center gap-[6px] rounded-full border border-[#f59e0b66] bg-[#f59e0b1f] px-[14px] py-[6px] text-[12px] font-bold leading-normal text-[#fcd34d]">
              <Clock className="h-[13px] w-[13px]" />
              <span>قريباً</span>
            </div>

            <h2 className="text-[22px] font-bold leading-normal text-white">
              المتجر قيد التجهيز
            </h2>

            <p className="text-[12px] font-normal leading-[20px] text-[#a1a1aa]">
              نعمل حالياً على تجهيز المتجر، وسيكون متاحاً في تحديث قريب. يمكنك الاستمرار في اللعب مع أصدقائك!
            </p>

            {/* Btn_ReturnToGames (50px height) */}
            <Link
              to={withDebug('/games')}
              className="btn-gold-3d flex h-[50px] w-full items-center justify-center gap-[8px] px-[20px] py-[12px] text-[15px] leading-normal"
            >
              <LayoutGrid className="h-[18px] w-[18px]" />
              <span>العودة إلى الألعاب</span>
            </Link>
          </div>
        </div>
      </main>
    </div>
  )
}
