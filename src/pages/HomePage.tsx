import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { Bell, ChevronLeft, Crown, Flame, Loader2, Lock, ScanLine } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import coupIcon from '../assets/icons/coup-icon.png'
import hitlerIcon from '../assets/icons/hitler-icon.png'
import mafiaIcon from '../assets/icons/mafia-icon.png'
import passwordIcon from '../assets/icons/password-icon.png'
import spyIcon from '../assets/icons/spy-icon.png'
import { Avatar } from '../components/Avatar'
import { CashPill } from '../components/CashPill'
import { JoinRoomModal } from '../components/JoinRoomModal'
import { Modal } from '../components/Modal'
import { useAuth } from '../context/AuthContext'
import { GAME_CATEGORIES, type GameCategory } from '../lib/gamesCatalog'
import { createRoom } from '../lib/roomActions'

interface HomeGridGame {
  id: 'coup' | 'mafia' | 'password' | 'spy'
  titleAr: string
  subtitle: string
  playersLabel: string
  category: Exclude<GameCategory, 'الكل'>
  active: boolean
  icon: string
  cardGradient: string
  badgeStyle: string
}

const HOME_GRID_GAMES: HomeGridGame[] = [
  {
    id: 'coup',
    titleAr: 'الانقلاب',
    subtitle: 'اجمع النفوذ واكشف خداع خصومك بذكاء',
    playersLabel: '2 - 8 لاعبين',
    category: 'أوراق',
    active: true,
    icon: coupIcon,
    cardGradient:
      'linear-gradient(127deg, rgba(20, 15, 28, 0.92) 0%, rgba(16, 13, 20, 0.92) 72%)',
    badgeStyle: 'bg-[#8b5cf62e] border-[#8b5cf666] text-[#e9d5ff]',
  },
  {
    id: 'mafia',
    titleAr: 'المافيا',
    subtitle: 'اكتشف القاتل وسط الشكوك قبل فوات الأوان',
    playersLabel: '6 - 24 لاعب',
    category: 'خداع واستنتاج',
    active: false,
    icon: mafiaIcon,
    cardGradient:
      'linear-gradient(127deg, rgba(25, 13, 15, 0.92) 0%, rgba(18, 11, 10, 0.92) 72%)',
    badgeStyle: 'bg-[#ef44442e] border-[#ef444466] text-[#fecaca]',
  },
  {
    id: 'spy',
    titleAr: 'الجاسوس',
    subtitle: 'اكشف الجاسوس بالأسئلة',
    playersLabel: '3 - 10 لاعبين',
    category: 'تحديات',
    active: false,
    icon: spyIcon,
    cardGradient:
      'linear-gradient(124deg, rgba(13, 23, 25, 0.92) 0%, rgba(10, 16, 18, 0.92) 72%)',
    badgeStyle: 'bg-[#10b9812e] border-[#10b98166] text-[#a7f3d0]',
  },
  {
    id: 'password',
    titleAr: 'كلمة السر',
    subtitle: 'اندماج في الكلمات',
    playersLabel: '4 - 12 لاعب',
    category: 'كلاسيكية',
    active: false,
    icon: passwordIcon,
    cardGradient:
      'linear-gradient(124deg, rgba(14, 23, 19, 0.92) 0%, rgba(10, 15, 13, 0.92) 72%)',
    badgeStyle: 'bg-[#22d3ee2e] border-[#22d3ee66] text-[#a5f3fc]',
  },
]

export function HomePage() {
  const { user, profile } = useAuth()
  const navigate = useNavigate()

  const [activeCategory, setActiveCategory] = useState<GameCategory>('الكل')
  const [joinOpen, setJoinOpen] = useState(false)
  const [createPickerOpen, setCreatePickerOpen] = useState(false)
  const [creatingGame, setCreatingGame] = useState<'hitler' | 'coup' | null>(null)
  const [createError, setCreateError] = useState<string | null>(null)

  const handleCreateRoom = async (gameType: 'hitler' | 'coup') => {
    if (!user) return
    setCreatingGame(gameType)
    setCreateError(null)
    const res = await createRoom(user.id, gameType)
    setCreatingGame(null)
    if (!res.ok) {
      setCreateError(res.error)
      return
    }
    setCreatePickerOpen(false)
    navigate(`/lobby/${res.code}`)
  }

  const showHitlerHero =
    activeCategory === 'الكل' || activeCategory === 'خداع واستنتاج'

  const visibleGridGames = useMemo(() => {
    if (activeCategory === 'الكل') return HOME_GRID_GAMES
    return HOME_GRID_GAMES.filter((g) => g.category === activeCategory)
  }, [activeCategory])

  return (
    <div className="relative min-h-dvh bg-[#050507] pb-28">
      {/* Pure white/neutral top-center volumetric spotlight cone */}
      <div className="pointer-events-none fixed inset-x-0 top-0 mx-auto h-[440px] max-w-[430px] spotlight-white" />

      <main className="relative mx-auto flex max-w-[430px] flex-col gap-3.5 px-4 pt-6">
        {/* 1. Top Header Row (RTL) */}
        <header className="flex items-center justify-between gap-2">
          {/* Right Cluster: Avatar + Greeting + Level Pill */}
          <div className="flex items-center gap-2.5">
            <div className="rounded-full border border-[#F59E0B]/55 p-[1px]">
              <Avatar avatarId={profile?.avatar_id} size="md" />
            </div>
            <div className="flex flex-col items-start gap-1">
              <p className="text-[13px] font-bold leading-tight text-white">
                أهلاً بك، {profile?.nickname ?? 'زائر'}
              </p>
              <span className="tabular-nums inline-flex items-center rounded-full border border-[#FBBF24]/45 bg-gradient-to-b from-[#F59E0B]/28 to-[#B45309]/15 px-2.5 py-0.5 text-[10px] font-semibold text-[#FCD34D]">
                المستوى {profile?.level ?? 1}
              </span>
            </div>
          </div>

          {/* Left Cluster: Cash Pill + Notification Bell */}
          <div className="flex items-center gap-2">
            <CashPill />
            <Link
              to="/friends"
              aria-label="الإشعارات وطلبات الصداقة"
              className="relative flex h-[34px] w-[34px] items-center justify-center rounded-full border border-white/25 bg-[#0A0A0D]/80 text-white shadow-md transition hover:border-white/40"
            >
              <Bell className="h-4 w-4" />
              <span className="absolute top-1.5 right-2 h-1.5 w-1.5 rounded-full bg-rose-500" />
            </Link>
          </div>
        </header>

        {/* 2. Quick Join Input Row */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setJoinOpen(true)}
            className="flex h-[46px] flex-1 items-center gap-2 rounded-full border border-white/35 bg-[#0A0A0D]/80 px-4 text-right shadow-md transition hover:border-white/50"
          >
            <span className="text-sm font-bold text-[#A1A1AA]">#</span>
            <span className="text-xs text-[#71717A]">أدخل رمز الغرفة...</span>
          </button>

          <button
            type="button"
            onClick={() => setJoinOpen(true)}
            aria-label="مسح رمز QR"
            className="flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-[14px] border border-cyan-400/35 bg-cyan-500/10 text-cyan-300 shadow-md transition hover:bg-cyan-500/15"
          >
            <ScanLine className="h-5 w-5" />
          </button>
        </div>

        {/* 3. Compact Create Room Banner */}
        <motion.section
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22 }}
          className="flex items-center justify-between gap-3 rounded-[22px] border border-white/35 px-4 py-3.5 shadow-lg"
          style={{
            backgroundImage:
              'linear-gradient(90deg, rgba(245, 158, 11, 0.06) 0%, rgba(245, 158, 11, 0.06) 100%), linear-gradient(90deg, rgba(10, 10, 13, 0.82) 0%, rgba(10, 10, 13, 0.82) 100%)',
          }}
        >
          <div className="min-w-0">
            <h1 className="text-[17px] font-extrabold leading-tight text-white">
              إنشاء غرفة
            </h1>
            <p className="mt-0.5 text-[11px] text-[#A1A1AA]">
              ابدأ جلسة خاصة مع أصحابك
            </p>
          </div>

          <button
            type="button"
            onClick={() => setCreatePickerOpen(true)}
            className="btn-gold-3d shrink-0 px-[18px] py-[10px] text-xs"
          >
            ابدأ الآن
          </button>
        </motion.section>

        {/* 4. Games Section */}
        <section className="space-y-3 pt-0.5">
          {/* Header Row */}
          <div className="flex items-center justify-between">
            <h2 className="text-[17px] font-extrabold text-white">الألعاب</h2>
            <Link
              to="/games"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#FBBF24] hover:underline"
            >
              <span>عرض الكل</span>
              <ChevronLeft className="h-3.5 w-3.5" />
            </Link>
          </div>

          {/* Horizontal Category Filter Chips */}
          <div className="flex gap-1.5 overflow-x-auto pb-0.5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {GAME_CATEGORIES.map((cat) => {
              const isActive = activeCategory === cat
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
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

          {/* Featured Hero Card: Secret Hitler */}
          {showHitlerHero && (
            <div
              className="flex items-center justify-between gap-2.5 rounded-[22px] border border-white/35 p-4 shadow-lg"
              style={{
                backgroundImage:
                  'linear-gradient(150deg, rgba(26, 14, 16, 0.9) 0%, rgba(12, 10, 12, 0.88) 42%, rgba(23, 17, 11, 0.9) 76%)',
              }}
            >
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <div className="relative flex h-[74px] w-[74px] shrink-0 items-center justify-center overflow-hidden rounded-[18px]">
                  <img
                    src={hitlerIcon}
                    alt="هتلر السري"
                    className="h-full w-full scale-[1.3] object-contain mix-blend-lighten"
                  />
                </div>

                <div className="min-w-0 space-y-1.5">
                  <h3 className="text-base font-extrabold leading-tight text-white">
                    هتلر السري
                  </h3>
                  <p className="text-[11px] leading-snug text-[#A1A1AA]">
                    لعبة الخداع السياسي والشك
                  </p>
                  <span className="tabular-nums inline-flex items-center rounded-full border border-[#FBBF24]/35 bg-[#F59E0B]/15 px-2.5 py-0.5 text-[10px] font-semibold text-[#FDE68A]">
                    5 - 10 لاعبين
                  </span>
                </div>
              </div>

              <button
                type="button"
                disabled={creatingGame !== null || !user}
                onClick={() => handleCreateRoom('hitler')}
                className="btn-crimson-3d shrink-0 px-3.5 py-2 text-[11px] disabled:opacity-50"
              >
                {creatingGame === 'hitler' ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  'ابدأ اللعب'
                )}
              </button>
            </div>
          )}

          {/* 2-Column Game Grid */}
          <div className="grid grid-cols-2 gap-3">
            {visibleGridGames.map((game) => {
              const isLocked = !game.active
              return (
                <div
                  key={game.id}
                  onClick={() => {
                    if (game.active && !creatingGame && user) {
                      handleCreateRoom('coup')
                    }
                  }}
                  role={game.active ? 'button' : undefined}
                  tabIndex={game.active ? 0 : undefined}
                  onKeyDown={(e) => {
                    if (game.active && (e.key === 'Enter' || e.key === ' ') && user) {
                      e.preventDefault()
                      handleCreateRoom('coup')
                    }
                  }}
                  className={`relative flex h-[176px] flex-col items-center justify-between rounded-[22px] border border-white/30 p-3.5 text-center shadow-lg transition ${
                    game.active
                      ? 'cursor-pointer hover:border-[#8B5CF6]/60 active:scale-[0.99]'
                      : 'cursor-default'
                  }`}
                  style={{ backgroundImage: game.cardGradient }}
                >
                  {/* 3D Game Icon */}
                  <div
                    className={`relative flex h-[68px] w-[78px] items-center justify-center overflow-hidden rounded-2xl ${
                      isLocked ? 'opacity-55' : ''
                    }`}
                  >
                    <img
                      src={game.icon}
                      alt={game.titleAr}
                      className="h-full w-full scale-[1.28] object-contain mix-blend-lighten"
                    />
                  </div>

                  {/* Centered Frosted Lock Pill for Coming Soon */}
                  {isLocked && (
                    <div className="absolute top-9 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-[#F3DA99]/45 bg-[#0A0A0E]/90 px-2.5 py-1 shadow-md">
                      <Lock className="h-3 w-3 text-[#FDE6B2]" />
                      <span className="text-[11px] font-bold text-[#FDE6B2]">
                        قريباً
                      </span>
                    </div>
                  )}

                  {/* Bottom Text Stack */}
                  <div
                    className={`flex w-full flex-col items-center gap-1 ${
                      isLocked ? 'opacity-55' : ''
                    }`}
                  >
                    <h3 className="text-[15px] font-extrabold leading-tight text-white">
                      {game.titleAr}
                    </h3>
                    <p className="line-clamp-2 text-[10px] leading-tight text-[#D4D4D8]">
                      {game.subtitle}
                    </p>
                    <span
                      className={`tabular-nums mt-0.5 inline-flex items-center rounded-full border px-2.5 py-0.5 text-[9px] font-semibold ${game.badgeStyle}`}
                    >
                      {game.playersLabel}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        </section>
      </main>

      {/* Join Room Modal */}
      <JoinRoomModal open={joinOpen} onClose={() => setJoinOpen(false)} />

      {/* Create Room Game Picker Modal */}
      <Modal
        open={createPickerOpen}
        onClose={() => setCreatePickerOpen(false)}
        title="إنشاء غرفة جديدة"
      >
        <p className="mb-4 text-xs text-slate-400">
          اختر اللعبة لإنشاء غرفة ودعوة أصدقائك فوراً.
        </p>
        {createError && (
          <p className="mb-3 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
            {createError}
          </p>
        )}
        <div className="space-y-3">
          <button
            type="button"
            disabled={creatingGame !== null}
            onClick={() => handleCreateRoom('hitler')}
            className="glass-card ambient-crimson flex w-full items-center justify-between rounded-2xl p-4 text-right transition hover:border-rose-500/40"
          >
            <div className="flex items-center gap-3">
              <Flame className="h-6 w-6 text-rose-400" />
              <div>
                <p className="text-sm font-bold text-white">هتلر السري</p>
                <p className="tabular-nums text-xs text-slate-400">5 - 10 لاعبين</p>
              </div>
            </div>
            {creatingGame === 'hitler' && (
              <Loader2 className="h-4 w-4 animate-spin text-rose-400" />
            )}
          </button>

          <button
            type="button"
            disabled={creatingGame !== null}
            onClick={() => handleCreateRoom('coup')}
            className="glass-card ambient-gold flex w-full items-center justify-between rounded-2xl p-4 text-right transition hover:border-[#E5C158]/40"
          >
            <div className="flex items-center gap-3">
              <Crown className="h-6 w-6 text-[#E5C158]" />
              <div>
                <p className="text-sm font-bold text-white">الانقلاب</p>
                <p className="tabular-nums text-xs text-slate-400">2 - 8 لاعبين</p>
              </div>
            </div>
            {creatingGame === 'coup' && (
              <Loader2 className="h-4 w-4 animate-spin text-[#E5C158]" />
            )}
          </button>
        </div>
      </Modal>
    </div>
  )
}
