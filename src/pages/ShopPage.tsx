import { ShoppingBag, Sparkles } from 'lucide-react'
import { GlassCard } from '../components/GlassCard'

export function ShopPage() {
  return (
    <div className="mx-auto max-w-md space-y-4 px-4 pt-8 pb-28">
      <h1 className="text-2xl font-bold text-white">المتجر</h1>
      <GlassCard accent="gold" className="flex flex-col items-center py-10 text-center">
        <div className="mb-3 rounded-2xl border border-[#E5C158]/25 bg-[#E5C158]/10 p-3 text-[#E5C158]">
          <ShoppingBag className="h-7 w-7" />
        </div>
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#E5C158]">
          <Sparkles className="h-3.5 w-3.5" />
          <span>قريباً</span>
        </div>
        <h2 className="mt-2 text-lg font-bold text-white">المتجر قيد التجهيز</h2>
        <p className="mt-1 max-w-xs text-xs text-slate-400">
          سيتم فتح متجر الإطارات والأفاتار والسمات الخاصة في التحديث القادم.
        </p>
      </GlassCard>
    </div>
  )
}
