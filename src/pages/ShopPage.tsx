import { Lock, ShoppingBag, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import { CashPill } from '../components/CashPill'
import { GlassCard } from '../components/GlassCard'

export function ShopPage() {
  return (
    <div className="relative min-h-dvh pb-28">
      <div className="pointer-events-none fixed inset-x-0 top-0 h-64 ambient-gold" />

      <main className="relative mx-auto max-w-md space-y-6 px-4 pt-6">
        <header className="flex items-center justify-between">
          <h1 className="text-xl font-bold text-white">المتجر</h1>
          <CashPill />
        </header>

        <GlassCard
          accent="gold"
          className="flex flex-col items-center px-6 py-12 text-center"
        >
          <div className="relative mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-[#E5C158]/30 bg-[#E5C158]/10 text-[#E5C158]">
            <ShoppingBag className="h-8 w-8" />
            <span className="absolute -bottom-1 -left-1 flex h-6 w-6 items-center justify-center rounded-full border border-white/15 bg-[#0D0D12] text-slate-300">
              <Lock className="h-3 w-3" />
            </span>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E5C158]/30 bg-[#E5C158]/10 px-3 py-1 text-xs font-semibold text-[#E5C158]">
            <Sparkles className="h-3.5 w-3.5" />
            <span>قريباً</span>
          </span>

          <h2 className="mt-4 text-xl font-bold text-white">المتجر قيد التجهيز</h2>
          <p className="mt-2 max-w-xs text-xs leading-relaxed text-slate-400">
            نعمل حالياً على تجهيز المتجر، وسيكون متاحاً في تحديث قريب. يمكنك الاستمرار في اللعب مع أصدقائك!
          </p>

          <Link
            to="/games"
            className="btn-gold-3d mt-6 inline-flex items-center justify-center px-7 py-3 text-sm"
          >
            العودة إلى الألعاب
          </Link>
        </GlassCard>
      </main>
    </div>
  )
}
