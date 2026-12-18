import { useMemo, useState } from 'react'
import { ArrowUpDown, BookOpen, Loader2, Lock, Search, SlidersHorizontal } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import coupIcon from '../assets/icons/coup-icon.png'
import hitlerIcon from '../assets/icons/hitler-icon.png'
import mafiaIcon from '../assets/icons/mafia-icon.png'
import passwordIcon from '../assets/icons/password-icon.png'
import spyIcon from '../assets/icons/spy-icon.png'
import whoAmIIcon from '../assets/icons/who-am-i-icon.png'
import { CashPill } from '../components/CashPill'
import { Modal } from '../components/Modal'
import { useAuth } from '../context/AuthContext'
import {
  GAME_CATEGORIES,
  SUHBA_GAMES,
  type GameCategory,
  type SuhbaGameDef,
} from '../lib/gamesCatalog'
import { createRoom } from '../lib/roomActions'

const GAME_ICON_MAP: Record<SuhbaGameDef['id'], string> = {
  hitler: hitlerIcon,
  coup: coupIcon,
  mafia: mafiaIcon,
  spy: spyIcon,
  password: passwordIcon,
  who_am_i: whoAmIIcon,
}

const SHORT_SUBTITLE_MAP: Record<SuhbaGameDef['id'], string> = {
  hitler: 'خداع سياسي وسري',
  coup: 'نفوذ وخداع بلا أوراق',
  mafia: 'اكتشف القاتل قبل الفجر',
  spy: 'اكشف الجاسوس بالأسئلة',
  who_am_i: 'حرب الولاء والخيانة',
  password: 'اندماج في الكلمات',
}

const CARD_STYLE_MAP: Record<
  SuhbaGameDef['id'],
  { gradient: string; badge: string; btnClass?: string }
> = {
  hitler: {
    gradient:
      'linear-gradient(135deg, rgba(28, 13, 16, 0.94) 0%, rgba(13, 10, 12, 0.94) 76%)',
    badge: 'bg-rose-500/15 border-rose-500/40 text-rose-200',
    btnClass: 'btn-crimson-3d',
  },
  coup: {
    gradient:
      'linear-gradient(135deg, rgba(22, 15, 32, 0.94) 0%, rgba(14, 11, 20, 0.94) 76%)',
    badge: 'bg-violet-500/15 border-violet-500/40 text-violet-200',
    btnClass:
      'rounded-full border border-violet-300/50 bg-gradient-to-b from-violet-400 via-violet-600 to-violet-800 text-white font-extrabold shadow-[inset_0_1px_1px_rgba(255,255,255,0.4)] transition hover:brightness-105',
  },
  mafia: {
    gradient:
      'linear-gradient(135deg, rgba(24, 13, 14, 0.92) 0%, rgba(15, 10, 10, 0.92) 76%)',
    badge: 'bg-amber-500/15 border-amber-500/35 text-amber-200',
  },
  spy: {
    gradient:
      'linear-gradient(135deg, rgba(13, 23, 24, 0.92) 0%, rgba(10, 15, 16, 0.92) 76%)',
    badge: 'bg-emerald-500/15 border-emerald-500/35 text-emerald-200',
  },
  who_am_i: {
    gradient:
      'linear-gradient(135deg, rgba(20, 17, 25, 0.92) 0%, rgba(12, 11, 16, 0.92) 76%)',
    badge: 'bg-amber-500/15 border-amber-500/35 text-amber-200',
  },
  password: {
    gradient:
      'linear-gradient(135deg, rgba(13, 22, 18, 0.92) 0%, rgba(10, 15, 13, 0.92) 76%)',
    badge: 'bg-cyan-500/15 border-cyan-500/35 text-cyan-200',
  },
}

export function GamesPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState<GameCategory>('الكل')
  const [activeFirst, setActiveFirst] = useState(true)
  const [rulesGame, setRulesGame] = useState<SuhbaGameDef | null>(null)
  const [creatingId, setCreatingId] = useState<string | null>(null)

  const filteredGames = useMemo(() => {
    const q = search.trim().toLowerCase()
    const list = SUHBA_GAMES.filter((g) => {
      const matchesCat = category === 'الكل' || g.category === category
      const matchesQuery =
        !q ||
        g.titleAr.toLowerCase().includes(q) ||
        g.titleEn.toLowerCase().includes(q)
      return matchesCat && matchesQuery
    })
    return activeFirst
      ? [...list].sort((a, b) => Number(b.active) - Number(a.active))
      : [...list].reverse()
  }, [activeFirst, category, search])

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
    <div className="relative min-h-dvh bg-[#050507] pb-28">
      <div className="pointer-events-none fixed inset-x-0 top-0 mx-auto h-[420px] max-w-[430px] spotlight-white" />

      <main className="relative mx-auto max-w-[430px] space-y-3 px-4 pt-6">
        {/* Header */}
        <header className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-extrabold text-white">مكتبة الألعاب</h1>
            <span className="tabular-nums rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 text-[11px] font-semibold text-slate-300">
              {SUHBA_GAMES.length} ألعاب
            </span>
          </div>

          <div className="flex items-center gap-2">
            <CashPill />
            <button
              type="button"
              onClick={() => setActiveFirst((prev) => !prev)}
              aria-label="ترتيب الألعاب"
              className="flex h-[34px] w-[34px] items-center justify-center rounded-full border border-white/20 bg-[#0A0A0D]/80 text-slate-200 transition hover:border-white/40"
            >
              <ArrowUpDown className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Search Pill */}
        <div className="relative flex h-[44px] items-center rounded-full border border-white/25 bg-[#0A0A0D]/80 px-4">
          <Search className="h-4 w-4 shrink-0 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ابحث عن لعبة..."
            className="w-full bg-transparent px-3 text-xs text-white placeholder:text-[#71717A] focus:outline-none"
          />
          <SlidersHorizontal className="h-4 w-4 shrink-0 text-slate-500" />
        </div>

        {/* Category Chips */}
        <div className="flex gap-1.5 overflow-x-auto pb-0.5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {GAME_CATEGORIES.map((cat) => {
            const isActive = category === cat
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={
                  isActive
                    ? 'btn-gold-3d shrink-0 px-3 py-1.5 text-[11px]'
                    : 'shrink-0 rounded-full border border-white/25 bg-[#0A0A0D]/80 px-3 py-1.5 text-[11px] font-medium text-[#D4D4D8] transition hover:border-white/40'
                }
              >
                {cat}
              </button>
            )
          })}
        </div>

        {/* 2-Column Games Grid */}
        <div className="grid grid-cols-2 gap-2.5 pt-0.5">
          {filteredGames.map((game) => {
            const style = CARD_STYLE_MAP[game.id]
            const isLocked = !game.active

            return (
              <div
                key={game.id}
                className="relative flex flex-col items-center justify-between rounded-[22px] border border-white/30 p-3 text-center shadow-lg"
                style={{ backgroundImage: style.gradient }}
              >
                {/* 3D Game Icon */}
                <div
                  className={`relative flex h-[58px] w-[68px] items-center justify-center overflow-hidden rounded-2xl ${
                    isLocked ? 'opacity-55' : ''
                  }`}
                >
                  <img
                    src={GAME_ICON_MAP[game.id]}
                    alt={game.titleAr}
                    className="h-full w-full scale-[1.28] object-contain mix-blend-lighten"
                  />
                </div>

                {/* Centered Frosted Lock Pill */}
                {isLocked && (
                  <div className="absolute top-7 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-[#F3DA99]/45 bg-[#0A0A0E]/90 px-2.5 py-0.5 shadow-md">
                    <Lock className="h-3 w-3 text-[#FDE6B2]" />
                    <span className="text-[11px] font-bold text-[#FDE6B2]">قريباً</span>
                  </div>
                )}

                {/* Title, Subtitle & Players Pill */}
                <div className={`mt-1.5 flex w-full flex-col items-center gap-1 ${isLocked ? 'opacity-55' : ''}`}>
                  <h2 className="text-[14px] font-extrabold text-white">{game.titleAr}</h2>
                  <p className="text-[10px] text-[#A1A1AA]">{SHORT_SUBTITLE_MAP[game.id]}</p>
                  <span
                    className={`tabular-nums mt-0.5 inline-flex items-center rounded-full border px-2.5 py-0.5 text-[9px] font-semibold ${style.badge}`}
                  >
                    {game.playersLabel}
                  </span>
                </div>

                {/* Single-Row Bottom Action */}
                <div className="mt-2.5 w-full">
                  {game.active ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={creatingId !== null || !user}
                        onClick={() => handlePlay(game)}
                        className={`flex flex-1 items-center justify-center py-2 text-[11px] ${style.btnClass}`}
                      >
                        {creatingId === game.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          'العب'
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => setRulesGame(game)}
                        aria-label={`قوانين ${game.titleAr}`}
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/20 bg-white/8 text-slate-200 transition hover:border-white/40 hover:text-white"
                      >
                        <BookOpen className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled
                      className="flex w-full cursor-not-allowed items-center justify-center gap-1.5 rounded-full border border-white/15 bg-white/5 py-2 text-[11px] font-semibold text-slate-400 opacity-65"
                    >
                      <Lock className="h-3 w-3" />
                      <span>قريباً</span>
                    </button>
                  )}
                </div>
              </div>
            )
          })}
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
                  <span className="tabular-nums font-bold text-[#E5C158]">{idx + 1}.</span>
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
