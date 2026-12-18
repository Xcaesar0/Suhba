import { useParams } from 'react-router-dom'
import { GlassCard } from '../components/GlassCard'

export function LobbyPage() {
  const { code } = useParams<{ code: string }>()

  return (
    <div className="mx-auto max-w-md space-y-4 px-4 pt-8 pb-28">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-white">صالة الانتظار</h1>
        <code className="tabular-nums rounded-xl border border-[#E5C158]/30 bg-[#E5C158]/10 px-3 py-1 text-sm font-bold text-[#E5C158]">
          {code ?? '------'}
        </code>
      </div>
      <GlassCard>
        <p className="text-sm text-slate-300">
          في انتظار انضمام اللاعبين واستعدادهم لبدء الجولة...
        </p>
      </GlassCard>
    </div>
  )
}
