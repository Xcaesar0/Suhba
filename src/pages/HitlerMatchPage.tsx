import { useParams } from 'react-router-dom'
import { GlassCard } from '../components/GlassCard'

export function HitlerMatchPage() {
  const { matchId } = useParams<{ matchId: string }>()

  return (
    <div className="mx-auto max-w-md space-y-4 px-4 pt-8 pb-10">
      <h1 className="text-xl font-bold text-white">هتلر السري — Secret Hitler</h1>
      <GlassCard accent="crimson">
        <p className="text-xs text-slate-400">معرّف المباراة</p>
        <code className="tabular-nums text-sm text-rose-300">{matchId}</code>
      </GlassCard>
    </div>
  )
}
