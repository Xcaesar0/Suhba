import { useParams } from 'react-router-dom'
import { GlassCard } from '../components/GlassCard'

export function CoupMatchPage() {
  const { matchId } = useParams<{ matchId: string }>()

  return (
    <div className="mx-auto max-w-md space-y-4 px-4 pt-8 pb-10">
      <h1 className="text-xl font-bold text-white">انقلاب — Coup</h1>
      <GlassCard accent="gold">
        <p className="text-xs text-slate-400">معرّف المباراة</p>
        <code className="tabular-nums text-sm text-[#E5C158]">{matchId}</code>
      </GlassCard>
    </div>
  )
}
