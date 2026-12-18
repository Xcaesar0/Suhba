import { Clock, LayoutGrid, Lock, ShoppingBag } from 'lucide-react'
import { Link } from 'react-router-dom'
import { CashPill } from '../components/CashPill'

export function ShopPage() {
  return (
    <div className="relative min-h-dvh bg-[#050507] pb-28">
      <div className="pointer-events-none fixed inset-x-0 top-0 mx-auto h-[420px] max-w-[430px] spotlight-white" />

      <main className="relative mx-auto flex max-w-[430px] flex-col px-4 pt-6">
        <header className="flex items-center justify-between">
          <h1 className="text-xl font-extrabold text-white">المتجر</h1>
          <CashPill />
        </header>

        <div className="mt-16 rounded-[28px] border border-[#F3DA99]/25 bg-[#0B0B10]/90 px-6 py-10 text-center shadow-2xl">
          <div className="relative mx-auto flex h-[74px] w-[74px] items-center justify-center rounded-full border border-[#F59E0B]/40 bg-gradient-to-b from-[#F59E0B]/15 to-transparent text-[#FBBF24]">
            <ShoppingBag className="h-8 w-8" strokeWidth={1.75} />
            <span className="absolute -bottom-1 -left-1 flex h-7 w-7 items-center justify-center rounded-full border border-[#F59E0B]/50 bg-[#0A0A0E] text-[#FBBF24] shadow">
              <Lock className="h-3.5 w-3.5" />
            </span>
          </div>

          <div className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-[#F59E0B]/40 bg-[#F59E0B]/10 px-3.5 py-1 text-xs font-bold text-[#FCD34D]">
            <Clock className="h-3.5 w-3.5" />
            <span>قريباً</span>
          </div>

          <h2 className="mt-4 text-xl font-extrabold text-white">المتجر قيد التجهيز</h2>
          <p className="mt-2 text-xs leading-relaxed text-[#A1A1AA]">
            نعمل حالياً على تجهيز المتجر، وسيكون متاحاً في تحديث قريب. يمكنك الاستمرار في اللعب مع أصدقائك!
          </p>

          <Link
            to="/games"
            className="btn-gold-3d mt-6 flex w-full items-center justify-center gap-2 py-3.5 text-sm"
          >
            <LayoutGrid className="h-4 w-4" />
            <span>العودة إلى الألعاب</span>
          </Link>
        </div>
      </main>
    </div>
  )
}
