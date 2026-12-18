import { useMemo, useState } from 'react'
import { ArrowUpDown, BookOpen, Loader2, Lock, Search, SlidersHorizontal } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import coupIcon from '../assets/icons/coup-icon.png'
import hitlerIcon from '../assets/icons/hitler-icon.png'
import mafiaIcon from '../assets/icons/mafia-icon.png'
import passwordIcon from '../assets/icons/password-icon.png'
import spyIcon from '../assets/icons/spy-icon.png'
import whoAmIIcon from '../assets/icons/who-am-i-icon.png'
import spotlightCone from '../assets/spotlight-cone.svg'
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
  { gradient: string; badge: string; rimClass: string; btnClass?: string }
> = {
  hitler: {
    gradient:
      'linear-gradient(123.5deg, rgba(27, 14, 16, 0.9) 0%, rgba(18, 11, 12, 0.9) 71.43%)',
    badge: 'bg-[#ef44442e] border-[#ef444466] text-[#fecaca]',
    rimClass: 'figma-rim-crimson',
    btnClass: 'btn-crimson-3d',
  },
  coup: {
    gradient:
      'linear-gradient(123.5deg, rgba(21, 16, 30, 0.9) 0%, rgba(15, 12, 20, 0.9) 71.43%)',
    badge: 'bg-[#8b5cf62e] border-[#8b5cf666] text-[#e9d5ff]',
    rimClass: 'figma-rim-violet',
    btnClass:
      'figma-rim-pill rounded-full bg-gradient-to-b from-[#a78bfa] via-[#7c3aed] to-[#5b21b6] text-white font-extrabold shadow-[inset_0_1px_1px_rgba(255,255,255,0.45),inset_0_-2px_2px_rgba(0,0,0,0.55),0_6px_7px_rgba(0,0,0,0.65)] transition hover:brightness-105',
  },
  mafia: {
    gradient:
      'linear-gradient(123.5deg, rgba(24, 13, 14, 0.9) 0%, rgba(15, 10, 10, 0.9) 71.43%)',
    badge: 'bg-[#f59e0b24] border-[#f59e0b59] text-[#fde68a]',
    rimClass: 'figma-rim',
  },
  spy: {
    gradient:
      'linear-gradient(123.5deg, rgba(13, 23, 25, 0.9) 0%, rgba(10, 16, 18, 0.9) 71.43%)',
    badge: 'bg-[#10b9812e] border-[#10b98166] text-[#a7f3d0]',
    rimClass: 'figma-rim',
  },
  who_am_i: {
    gradient:
      'linear-gradient(123.5deg, rgba(20, 17, 25, 0.9) 0%, rgba(12, 11, 16, 0.9) 71.43%)',
    badge: 'bg-[#f59e0b24] border-[#f59e0b59] text-[#fde68a]',
    rimClass: 'figma-rim',
  },
  password: {
    gradient:
      'linear-gradient(123.5deg, rgba(13, 22, 18, 0.9) 0%, rgba(10, 15, 13, 0.9) 71.43%)',
    badge: 'bg-[#22d3ee2e] border-[#22d3ee66] text-[#a5f3fc]',
    rimClass: 'figma-rim',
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
    <div
      className="relative min-h-dvh overflow-x-hidden bg-[#050507] pb-[120px]"
      style={{
        backgroundImage:
          'linear-gradient(180deg, #050507 0%, #08080A 50%, #050507 100%)',
      }}
    >
      {/* Overhead_Spotlight_Group */}
      <div className="spotlight-mask pointer-events-none fixed inset-x-0 top-0 mx-auto h-[560px] w-full max-w-[390px] overflow-hidden">
        <img
          src={spotlightCone}
          alt=""
          className="h-full w-full scale-[1.22] object-cover object-top"
        />
      </div>

      <main className="relative mx-auto flex w-full max-w-[390px] flex-col gap-[12px] px-[16px] pt-[25px]">
        {/* Header_GamesLibraryBar */}
        <header className="flex w-full items-center justify-between">
          <div className="flex items-center gap-[8px]">
            <h1 className="text-[20px] font-extrabold leading-normal text-white">
              مكتبة الألعاب
            </h1>
            <span className="tabular-nums rounded-full border border-[#ffffff24] bg-[#ffffff0f] px-[8px] py-[3px] text-[11px] font-semibold leading-normal text-[#cbd5e1]">
              {SUHBA_GAMES.length} ألعاب
            </span>
          </div>

          <div className="flex items-center gap-[6px]">
            <CashPill />
            <button
              type="button"
              onClick={() => setActiveFirst((prev) => !prev)}
              aria-label="ترتيب الألعاب"
              className="figma-rim-pill flex h-[34px] w-[34px] items-center justify-center rounded-full bg-[#0A0A0D]/80 text-slate-200 shadow-[0_6px_7px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.2)] transition hover:brightness-110"
            >
              <ArrowUpDown className="h-[15px] w-[15px]" />
            </button>
          </div>
        </header>

        {/* Section_SearchAndFilters */}
        <div className="flex w-full flex-col gap-[10px]">
          <div
            className="figma-rim-pill flex h-[44px] w-full items-center justify-between rounded-full px-[14px] py-[10px] shadow-[0_6px_7px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.2)] backdrop-blur-[9px]"
            style={{
              backgroundImage:
                'linear-gradient(90deg, rgba(255, 255, 255, 0.04) 0%, rgba(255, 255, 255, 0.04) 100%), linear-gradient(90deg, rgba(10, 10, 13, 0.8) 0%, rgba(10, 10, 13, 0.8) 100%)',
            }}
          >
            <Search className="h-[18px] w-[18px] shrink-0 text-[#a1a1aa]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ابحث عن لعبة..."
              className="w-full bg-transparent px-[8px] text-[12px] font-normal leading-normal text-white placeholder:text-[#71717a] focus:outline-none"
            />
            <SlidersHorizontal className="h-[18px] w-[18px] shrink-0 text-[#71717a]" />
          </div>

          {/* Row_CategoryChips_RTL (extra vertical padding prevents glow clipping) */}
          <div className="-my-[8px] flex w-full items-center gap-[6px] overflow-x-auto py-[8px] [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {GAME_CATEGORIES.map((cat) => {
              const isActive = category === cat
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={
                    isActive
                      ? 'btn-gold-3d shrink-0 px-[11px] py-[6px] text-[11px] leading-normal'
                      : 'figma-rim-pill shrink-0 rounded-full px-[11px] py-[6px] text-[11px] font-medium leading-normal text-[#d4d4d8] shadow-[0_6px_7px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.14)] backdrop-blur-[7px] transition hover:brightness-110'
                  }
                  style={
                    isActive
                      ? undefined
                      : {
                          backgroundImage:
                            'linear-gradient(90deg, rgba(255, 255, 255, 0.03) 0%, rgba(255, 255, 255, 0.03) 100%), linear-gradient(90deg, rgba(10, 10, 13, 0.8) 0%, rgba(10, 10, 13, 0.8) 100%)',
                        }
                  }
                >
                  {cat}
                </button>
              )
            })}
          </div>
        </div>

        {/* Grid_GamesLibrary_2Col */}
        <div className="grid w-full grid-cols-2 gap-x-[12px] gap-y-[10px]">
          {filteredGames.map((game) => {
            const style = CARD_STYLE_MAP[game.id]
            const isLocked = !game.active

            return (
              <div
                key={game.id}
                className={`${style.rimClass} relative flex h-[196px] flex-col items-center justify-between rounded-[22px] p-[11px] text-center shadow-[0_6px_7px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.2)] backdrop-blur-[10px]`}
                style={{ backgroundImage: style.gradient }}
              >
                {/* 3D Game Icon */}
                <div
                  className={`relative flex h-[74px] w-[74px] shrink-0 items-center justify-center overflow-hidden rounded-[16px] p-[4px] ${
                    isLocked ? 'opacity-56' : ''
                  }`}
                >
                  <img
                    src={GAME_ICON_MAP[game.id]}
                    alt={game.titleAr}
                    className="h-full w-full scale-[1.3] object-contain mix-blend-lighten"
                  />
                </div>

                {/* Centered Frosted Lock Pill */}
                {isLocked && (
                  <div className="absolute top-[34px] left-1/2 flex -translate-x-1/2 items-center gap-[5px] rounded-full border border-[#f3da9973] bg-[#0a0a0ee6] px-[10px] py-[4px] shadow-[0_4px_5px_rgba(0,0,0,0.7)]">
                    <Lock className="h-[11px] w-[11px] text-[#fde6b2]" />
                    <span className="text-[11px] font-bold leading-normal text-[#fde6b2]">
                      قريباً
                    </span>
                  </div>
                )}

                {/* Card_BottomStack */}
                <div className="flex w-full flex-col items-center gap-[6px]">
                  <div
                    className={`flex w-full flex-col items-center gap-[4px] ${
                      isLocked ? 'opacity-58' : ''
                    }`}
                  >
                    <h2 className="text-[14px] font-extrabold leading-normal text-white">
                      {game.titleAr}
                    </h2>
                    <p className="text-[9.5px] font-normal leading-normal text-[#d4d4d8]">
                      {SHORT_SUBTITLE_MAP[game.id]}
                    </p>
                    <span
                      className={`tabular-nums inline-flex items-center justify-center rounded-full border px-[7px] py-[3px] text-[8.5px] font-semibold leading-normal ${style.badge}`}
                    >
                      {game.playersLabel}
                    </span>
                  </div>

                  {game.active ? (
                    <div className="flex w-full items-center gap-[6px]">
                      <button
                        type="button"
                        disabled={creatingId !== null || !user}
                        onClick={() => handlePlay(game)}
                        className={`flex flex-1 items-center justify-center py-[6px] text-[10.5px] leading-normal ${style.btnClass}`}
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
                        className="figma-rim-pill flex h-[28px] w-[28px] shrink-0 items-center justify-center rounded-full bg-white/8 text-slate-200 transition hover:brightness-125"
                      >
                        <BookOpen className="h-[13px] w-[13px]" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled
                      className="flex w-full cursor-not-allowed items-center justify-center gap-[5px] rounded-full border border-[#ffffff24] bg-[#ffffff0f] px-[14px] py-[6px] text-[11px] font-semibold leading-normal text-[#cbd5e1] opacity-55"
                    >
                      <Lock className="h-[10px] w-[10px]" />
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
