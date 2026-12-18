import { useMemo, useState } from 'react'
import { BookOpen, Crown, Flame, Loader2, Lock, Search } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { CashPill } from '../components/CashPill'
import { GlassCard } from '../components/GlassCard'
import { Modal } from '../components/Modal'
import { useAuth } from '../context/AuthContext'
import {
  GAME_CATEGORIES,
  SUHBA_GAMES,
  type GameCategory,
  type SuhbaGameDef,
} from '../lib/gamesCatalog'
import { createRoom } from '../lib/roomActions'

export function GamesPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState<GameCategory>('الكل')
  const [rulesGame, setRulesGame] = useState<SuhbaGameDef | null>(null)
  const [creatingId, setCreatingId] = useState<string | null>(null)

  const filteredGames = useMemo(() => {
    const q = search.trim().toLowerCase()
    return SUHBA_GAMES.filter((g) => {
      const matchesCat = category === 'الكل' || g.category === category
      const matchesQuery =
        !q ||
        g.titleAr.toLowerCase().includes(q) ||
        g.titleEn.toLowerCase().includes(q)
      return matchesCat && matchesQuery
    })
  }, [category, search])

  const handlePlay = async (game: SuhbaGameDef) => {
    if (!game.active || !user) return
    if (game.id !== 'hitler' && game.id !== 'coup') return
    setCreatingId(game.id)
    const res = await createRoom(user.id, game.id)
    setCreatingId(null)
    if (res.ok) {
      navigate(`/lobby/${res.code}`)
    }
  }

  return (
    <div className="relative min-h-dvh pb-28">
      <div className="pointer-events-none fixed inset-x-0 top-0 h-64 ambient-gold" />

      <main className="relative mx-auto max-w-md space-y-4 px-4 pt-6">
        {/* Header */}
        <header className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl font-bold text-white">مكتبة الألعاب</h1>
            <span className="tabular-nums rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[11px] font-semibold text-slate-300">
              {SUHBA_GAMES.length} ألعاب
            </span>
          </div>
          <CashPill />
        </header>

        {/* Search */}
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ابحث عن لعبة..."
            className="w-full rounded-2xl border border-white/10 bg-[#0D0D12] py-2.5 pr-10 pl-4 text-sm text-white placeholder:text-slate-500 focus:border-[#E5C158]/50 focus:outline-none"
          />
        </div>

        {/* Category Filter Chips */}
        <div className="flex gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {GAME_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                category === cat
                  ? 'border-[#E5C158]/50 bg-[#E5C158]/15 text-[#E5C158]'
                  : 'border-white/10 bg-[#0D0D12] text-slate-400 hover:text-slate-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* 2-Column Games Grid */}
        <div className="grid grid-cols-2 gap-3">
          {filteredGames.map((game) => (
            <GlassCard
              key={game.id}
              accent={game.active ? game.accent : 'none'}
              className={`flex flex-col justify-between p-4 ${
                game.active ? '' : 'opacity-55'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-1">
                  {game.id === 'hitler' ? (
                    <Flame className="h-5 w-5 text-rose-400" />
                  ) : game.id === 'coup' ? (
                    <Crown className="h-5 w-5 text-[#E5C158]" />
                  ) : (
                    <Lock className="h-4 w-4 text-slate-400" />
                  )}

                  {!game.active && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] font-semibold text-slate-300">
                      <Lock className="h-2.5 w-2.5" />
                      <span>قريباً</span>
                    </span>
                  )}
                </div>

                <h2 className="mt-3 text-sm font-bold text-white">
                  {game.titleAr}
                </h2>
                <p className="tabular-nums mt-0.5 text-[11px] font-medium text-slate-400">
                  {game.playersLabel}
                </p>
              </div>

              <div className="mt-4 space-y-2">
                {game.active ? (
                  <>
                    <button
                      type="button"
                      disabled={creatingId !== null}
                      onClick={() => handlePlay(game)}
                      className="btn-gold-3d flex w-full items-center justify-center py-2 text-xs"
                    >
                      {creatingId === game.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <span>العب</span>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setRulesGame(game)}
                      className="flex w-full items-center justify-center gap-1 rounded-xl border border-white/10 bg-white/5 py-1.5 text-[11px] font-medium text-slate-300 transition hover:bg-white/10"
                    >
                      <BookOpen className="h-3 w-3" />
                      <span>القوانين</span>
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    disabled
                    className="w-full cursor-not-allowed rounded-xl border border-white/10 bg-white/5 py-2 text-xs font-semibold text-slate-400"
                  >
                    قريباً
                  </button>
                )}
              </div>
            </GlassCard>
          ))}
        </div>
      </main>

      <Modal
        open={rulesGame !== null}
        onClose={() => setRulesGame(null)}
        title={rulesGame ? `قوانين ${rulesGame.titleAr}` : undefined}
      >
        {rulesGame && (
          <div className="space-y-3">
            <p className="text-xs text-slate-300">{rulesGame.tagline}</p>
            <ul className="space-y-2 text-xs leading-relaxed text-slate-300">
              {rulesGame.rulesSummary.map((rule, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2 rounded-xl border border-white/8 bg-[#08080C] p-3"
                >
                  <span className="tabular-nums font-bold text-[#E5C158]">
                    {idx + 1}.
                  </span>
                  <span>{rule}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </Modal>
    </div>
  )
}
