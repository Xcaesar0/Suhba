import { Users } from 'lucide-react'
import { GlassCard } from '../components/GlassCard'

export function FriendsPage() {
  return (
    <div className="mx-auto max-w-md space-y-4 px-4 pt-8 pb-28">
      <h1 className="text-2xl font-bold text-white">الأصدقاء</h1>
      <GlassCard className="flex flex-col items-center py-10 text-center">
        <Users className="mb-3 h-8 w-8 text-slate-400" />
        <p className="text-sm font-semibold text-white">قائمة الأصدقاء</p>
        <p className="mt-1 text-xs text-slate-400">
          أضف أصدقاءك عبر الوسم الخاص مثل <code className="tabular-nums text-[#E5C158]">#SUH-1234</code>.
        </p>
      </GlassCard>
    </div>
  )
}
