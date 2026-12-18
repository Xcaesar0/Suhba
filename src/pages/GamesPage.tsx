import { Crown, Flame } from 'lucide-react'
import { GlassCard } from '../components/GlassCard'
import { COUP_GAME_META } from '../games/coup'
import { HITLER_GAME_META } from '../games/hitler'

export function GamesPage() {
  return (
    <div className="mx-auto max-w-md space-y-4 px-4 pt-8 pb-28">
      <h1 className="text-2xl font-bold text-white">الألعاب المتاحة</h1>
      <p className="text-sm text-slate-400">
        اختر لعبتك المفضلة وابدأ جلسة جديدة مع أصدقائك.
      </p>

      <GlassCard accent="gold" className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-2 text-lg font-bold text-white">
            <Crown className="h-5 w-5 text-[#E5C158]" />
            {COUP_GAME_META.titleAr} ({COUP_GAME_META.titleEn})
          </span>
          <span className="tabular-nums text-xs text-[#E5C158]">
            {COUP_GAME_META.minPlayers}-{COUP_GAME_META.maxPlayers} لاعبين
          </span>
        </div>
        <p className="text-xs text-slate-400">
          خداع، تحدٍ، ونفوذ سياسي — اكشف كذب خصومك وحافظ على أوراقك.
        </p>
      </GlassCard>

      <GlassCard accent="crimson" className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-2 text-lg font-bold text-white">
            <Flame className="h-5 w-5 text-rose-400" />
            {HITLER_GAME_META.titleAr} ({HITLER_GAME_META.titleEn})
          </span>
          <span className="tabular-nums text-xs text-rose-300">
            {HITLER_GAME_META.minPlayers}-{HITLER_GAME_META.maxPlayers} لاعبين
          </span>
        </div>
        <p className="text-xs text-slate-400">
          استنتاج سري وتحالفات مشبوهة — من يمرر القوانين ومن يخفي هويته؟
        </p>
      </GlassCard>
    </div>
  )
}
