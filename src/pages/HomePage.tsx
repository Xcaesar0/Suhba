import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { ArrowLeft, Bell, Loader2, Lock, ScanLine, UserRound } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import coupIcon from '../assets/icons/coup-icon.png'
import hitlerIcon from '../assets/icons/hitler-icon.png'
import mafiaIcon from '../assets/icons/mafia-icon.png'
import passwordIcon from '../assets/icons/password-icon.png'
import spyIcon from '../assets/icons/spy-icon.png'
import spotlightCone from '../assets/spotlight-cone.svg'
import { CashPill } from '../components/CashPill'
import { Modal } from '../components/Modal'
import { QrScannerModal } from '../components/QrScannerModal'
import { useAuth } from '../context/AuthContext'
import { usePresence } from '../context/PresenceContext'
import { GAME_CATEGORIES, type GameCategory } from '../lib/gamesCatalog'
import { IS_DEBUG, withDebug } from '../lib/debugMode'
import { createRoom, joinRoomByCode } from '../lib/roomActions'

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
      'linear-gradient(126.87deg, rgba(20, 15, 28, 0.9) 0%, rgba(16, 13, 20, 0.9) 71.43%)',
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
      'linear-gradient(126.87deg, rgba(25, 13, 15, 0.9) 0%, rgba(18, 11, 10, 0.9) 71.43%)',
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
      'linear-gradient(123.5deg, rgba(13, 23, 25, 0.9) 0%, rgba(10, 16, 18, 0.9) 71.43%)',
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
      'linear-gradient(123.5deg, rgba(14, 23, 19, 0.9) 0%, rgba(10, 15, 13, 0.9) 71.43%)',
    badgeStyle: 'bg-[#22d3ee2e] border-[#22d3ee66] text-[#a5f3fc]',
  },
]

export function HomePage() {
  const { user, profile, loading: authLoading } = useAuth()
  const { incomingRequests } = usePresence()
  const navigate = useNavigate()

  const [activeCategory, setActiveCategory] = useState<GameCategory>('الكل')
  const [roomCode, setRoomCode] = useState('')
  const [joiningRoom, setJoiningRoom] = useState(false)
  const [joinError, setJoinError] = useState<string | null>(null)
  const [qrOpen, setQrOpen] = useState(false)
  const [createPickerOpen, setCreatePickerOpen] = useState(false)
  const [creatingGame, setCreatingGame] = useState<'hitler' | 'coup' | null>(null)
  const [createError, setCreateError] = useState<string | null>(null)
  const pendingNotifCount = IS_DEBUG ? 0 : incomingRequests.length

  const effectiveAvatar =
    (IS_DEBUG ? window.localStorage.getItem('suhba_debug_avatar') : null) ??
    profile?.avatar_id
  const hasAvatarImg = Boolean(
    effectiveAvatar &&
      (effectiveAvatar.startsWith('http') ||
        effectiveAvatar.startsWith('data:image/') ||
        effectiveAvatar.startsWith('blob:'))
  )

  const handleDirectJoin = async (e?: React.FormEvent) => {
    e?.preventDefault()
    if (roomCode.length !== 6 || joiningRoom) return
    if (IS_DEBUG) {
      navigate(withDebug(`/lobby/${roomCode}`))
      return
    }
    if (!user) return
    setJoiningRoom(true)
    setJoinError(null)
    const res = await joinRoomByCode(user.id, roomCode)
    setJoiningRoom(false)
    if (!res.ok) {
      setJoinError(res.error)
      return
    }
    navigate(`/lobby/${res.code}`)
  }

  const handleCreateRoom = async (gameType: 'hitler' | 'coup') => {
    if (IS_DEBUG) {
      window.sessionStorage.setItem('suhba_debug_game', gameType)
      setCreatePickerOpen(false)
      navigate(withDebug('/lobby/999999'))
      return
    }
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
    <div
      className="relative min-h-dvh overflow-x-hidden bg-[#050507] pb-[112px]"
      style={{
        backgroundImage:
          'linear-gradient(180deg, #050507 0%, #08080A 50%, #050507 100%)',
      }}
    >
      {/* Exact Figma Overhead_Spotlight_Group (390x560) with progressive mask */}
      <div className="spotlight-mask pointer-events-none fixed inset-x-0 top-0 mx-auto h-[560px] w-full max-w-[390px] overflow-hidden md:max-w-[720px] lg:max-w-[860px]">
        <img
          src={spotlightCone}
          alt=""
          className="h-full w-full scale-[1.22] object-cover object-top"
        />
      </div>

      <main className="relative mx-auto flex w-full max-w-[390px] flex-col gap-[14px] px-[16px] pt-[25px] md:max-w-[720px] md:px-[24px] lg:max-w-[860px]">
        {/* 1. Header_PlayerBar */}
        <header className="flex w-full items-center justify-between">
          {/* Header_RightProfile */}
          <Link
            to={withDebug('/profile')}
            aria-label="حسابي"
            className="flex items-center gap-[8px] transition hover:opacity-90"
          >
            <div
              className="figma-rim-gold relative flex h-[44px] w-[44px] shrink-0 items-center justify-center overflow-hidden rounded-full shadow-[0_6px_7px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.22)]"
              style={{
                backgroundImage:
                  'linear-gradient(90deg, rgba(245, 158, 11, 0.1) 0%, rgba(245, 158, 11, 0.1) 100%), linear-gradient(90deg, rgba(16, 16, 20, 0.94) 0%, rgba(16, 16, 20, 0.94) 100%)',
              }}
            >
              {hasAvatarImg ? (
                <img
                  src={effectiveAvatar!}
                  alt={profile?.nickname ?? 'صورة اللاعب'}
                  className="h-full w-full object-cover"
                />
              ) : (
                <UserRound className="h-[22px] w-[22px] text-[#A1A1AA]" strokeWidth={1.8} />
              )}
            </div>

            <div className="flex flex-col items-start gap-[3px]">
              {authLoading && !profile ? (
                <div className="h-[18px] w-[108px] animate-pulse rounded-full bg-white/10" />
              ) : (
                <p className="text-[12px] font-bold leading-normal text-white">
                  أهلاً بك، {profile?.nickname ?? 'زائر'}
                </p>
              )}
              <span
                className="tabular-nums inline-flex items-center justify-center rounded-full border border-[#fbbf2473] px-[8px] py-[2px] text-[10px] font-semibold leading-normal text-[#fcd34d] shadow-[inset_0_1px_1px_rgba(254,243,199,0.28)]"
                style={{
                  backgroundImage:
                    'linear-gradient(180deg, rgba(245, 158, 11, 0.28) 0%, rgba(180, 83, 9, 0.14) 100%)',
                }}
              >
                المستوى {profile?.level ?? 1}
              </span>
            </div>
          </Link>

          {/* Header_LeftCluster */}
          <div className="flex items-center gap-[6px]">
            <CashPill />
            <Link
              to={withDebug('/friends?tab=requests')}
              aria-label="الإشعارات وطلبات الصداقة"
              className="figma-rim-pill relative flex h-[34px] w-[34px] items-center justify-center rounded-full bg-[#0A0A0D]/80 text-white shadow-[0_6px_7px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.22)] transition hover:brightness-110"
            >
              <Bell className="h-[15px] w-[15px]" />
              {pendingNotifCount > 0 && (
                <span className="absolute top-[7px] right-[7px] h-[5px] w-[5px] rounded-full bg-rose-500" />
              )}
            </Link>
          </div>
        </header>

        {/* 2. Section_PrivateRoomControls */}
        <div className="flex w-full flex-col gap-[12px]">
          {/* Row_RoomCodeAndQR */}
          <form onSubmit={handleDirectJoin} className="flex w-full flex-col gap-[6px]">
            <div className="flex w-full items-center gap-[10px]">
              <div
                className={`figma-rim-pill flex h-[46px] flex-1 items-center gap-[8px] rounded-full px-[16px] py-[12px] shadow-[0_6px_7px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.2)] backdrop-blur-[9px] transition ${
                  joinError ? 'ring-1 ring-[#ef4444cc]' : ''
                }`}
                style={{
                  backgroundImage:
                    'linear-gradient(90deg, rgba(255, 255, 255, 0.04) 0%, rgba(255, 255, 255, 0.04) 100%), linear-gradient(90deg, rgba(10, 10, 13, 0.78) 0%, rgba(10, 10, 13, 0.78) 100%)',
                }}
              >
                <span className="text-[14px] font-bold leading-normal text-[#a1a1aa]">#</span>
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  dir="ltr"
                  value={roomCode}
                  onChange={(e) => {
                    const digits = e.target.value.replace(/\D/g, '').slice(0, 6)
                    setRoomCode(digits)
                    if (joinError) setJoinError(null)
                  }}
                  placeholder="أدخل رمز الغرفة..."
                  aria-label="أدخل رمز الغرفة"
                  className="tabular-nums w-full bg-transparent text-right text-[13px] font-bold leading-normal text-white placeholder:font-normal placeholder:text-[12px] placeholder:text-[#71717a] focus:outline-none"
                />
                {roomCode.length === 6 && (
                  <button
                    type="submit"
                    disabled={joiningRoom}
                    aria-label="انضمام للغرفة"
                    className="btn-gold-3d flex h-[30px] w-[30px] shrink-0 items-center justify-center disabled:opacity-60"
                  >
                    {joiningRoom ? (
                      <Loader2 className="h-[14px] w-[14px] animate-spin" />
                    ) : (
                      <ArrowLeft className="h-[14px] w-[14px]" />
                    )}
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => setQrOpen(true)}
                aria-label="مسح رمز QR"
                className="flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-[14px] border border-[#22d3ee59] bg-[#0B171B]/90 text-[#22D3EE] shadow-[0_6px_7px_rgba(0,0,0,0.65),inset_0_1px_1px_rgba(255,255,255,0.16)] transition hover:bg-[#0E2026]"
              >
                <ScanLine className="h-[20px] w-[20px]" />
              </button>
            </div>

            {joinError && (
              <p className="px-[8px] text-[11px] font-medium text-[#fca5a5]">
                {joinError}
              </p>
            )}
          </form>

          {/* Card_HeroCreateRoom */}
          <motion.section
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
            className="figma-rim flex w-full items-center justify-between gap-[12px] rounded-[22px] p-[16px] shadow-[0_6px_7px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.22)] backdrop-blur-[11px]"
            style={{
              backgroundImage:
                'linear-gradient(90deg, rgba(245, 158, 11, 0.06) 0%, rgba(245, 158, 11, 0.06) 100%), linear-gradient(90deg, rgba(10, 10, 13, 0.78) 0%, rgba(10, 10, 13, 0.78) 100%)',
            }}
          >
            <div className="flex min-w-0 flex-1 flex-col gap-[3px]">
              <h1 className="text-[17px] font-extrabold leading-normal text-white">
                إنشاء غرفة
              </h1>
              <p className="text-[11px] font-normal leading-normal text-[#a1a1aa]">
                ابدأ جلسة خاصة مع أصحابك
              </p>
            </div>

            <button
              type="button"
              onClick={() => setCreatePickerOpen(true)}
              className="btn-gold-3d shrink-0 px-[18px] py-[10px] text-[12px] leading-normal"
            >
              ابدأ الآن
            </button>
          </motion.section>
        </div>

        {/* 3. Section_GamesLibrary */}
        <section className="flex w-full flex-col gap-[12px]">
          {/* Header_GamesLibrary */}
          <div className="flex w-full items-center justify-between">
            <h2 className="text-[17px] font-extrabold leading-normal text-white">
              الألعاب
            </h2>
            <Link
              to={withDebug('/games')}
              className="inline-flex items-center gap-[4px] text-[#fbbf24] hover:underline"
            >
              <span className="text-[12px] font-semibold leading-normal">عرض الكل</span>
              <span className="text-[14px] font-bold leading-normal">‹</span>
            </Link>
          </div>

          {/* Row_CategoryChips_RTL (extra vertical padding prevents glow clipping) */}
          <div className="-my-[8px] flex w-full items-center gap-[6px] overflow-x-auto py-[8px] [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {GAME_CATEGORIES.map((cat) => {
              const isActive = activeCategory === cat
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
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

          {/* Card_Featured_SecretHitler */}
          {showHitlerHero && (
            <div
              className="figma-rim-crimson flex w-full items-center justify-between gap-[10px] rounded-[22px] p-[16px] shadow-[0_6px_7px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.22)] backdrop-blur-[11px]"
              style={{
                backgroundImage:
                  'linear-gradient(150.74deg, rgba(26, 14, 16, 0.88) 0%, rgba(12, 10, 12, 0.86) 40.74%, rgba(23, 17, 11, 0.88) 74.07%)',
              }}
            >
              <div className="flex min-w-0 flex-1 items-center gap-[11px]">
                <div className="relative flex h-[84px] w-[84px] shrink-0 items-center justify-center overflow-hidden rounded-[18px] p-[4px] shadow-[0_6px_7px_rgba(0,0,0,0.65)]">
                  <img
                    src={hitlerIcon}
                    alt="هتلر السري"
                    className="h-full w-full scale-[1.32] object-contain mix-blend-lighten"
                  />
                </div>

                <div className="flex min-w-0 flex-1 flex-col items-start gap-[7px]">
                  <h3 className="text-[16px] font-extrabold leading-normal text-white">
                    هتلر السري
                  </h3>
                  <p className="text-[11px] font-normal leading-normal text-[#a1a1aa]">
                    لعبة الخداع السياسي والشك
                  </p>
                  <span className="tabular-nums inline-flex items-center justify-center rounded-full border border-[#fbbf2459] bg-[#f59e0b24] px-[9px] py-[3px] text-[10px] font-semibold leading-normal text-[#fde68a]">
                    5 - 10 لاعبين
                  </span>
                </div>
              </div>

              <button
                type="button"
                disabled={creatingGame !== null || !user}
                onClick={() => handleCreateRoom('hitler')}
                className="btn-crimson-3d shrink-0 px-[14px] py-[7px] text-[11px] leading-normal disabled:opacity-50"
              >
                {creatingGame === 'hitler' ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  'ابدأ اللعب'
                )}
              </button>
            </div>
          )}

          {/* Grid_LaunchGames */}
          <div className="grid w-full grid-cols-2 gap-[12px] lg:grid-cols-4">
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
                  className={`relative flex h-[173px] flex-col items-center justify-between rounded-[22px] p-[14px] text-center shadow-[0_6px_7px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.2)] backdrop-blur-[10px] transition ${
                    game.active
                      ? 'figma-rim-violet cursor-pointer hover:brightness-110 active:scale-[0.99]'
                      : 'figma-rim cursor-default'
                  }`}
                  style={{ backgroundImage: game.cardGradient }}
                >
                  {/* 3D Game Emblem */}
                  <div
                    className={`relative flex h-[72px] w-[72px] shrink-0 items-center justify-center overflow-hidden rounded-[16px] p-[4px] ${
                      isLocked ? 'opacity-58' : ''
                    }`}
                  >
                    <img
                      src={game.icon}
                      alt={game.titleAr}
                      className="h-full w-full scale-[1.3] object-contain mix-blend-lighten"
                    />
                  </div>

                  {/* Pill_ComingSoon centered over icon */}
                  {isLocked && (
                    <div className="absolute top-[33px] left-1/2 flex -translate-x-1/2 items-center gap-[5px] rounded-full border border-[#f3da9973] bg-[#0a0a0ee6] px-[10px] py-[5px] shadow-[0_4px_5px_rgba(0,0,0,0.7)]">
                      <Lock className="h-[11px] w-[11px] text-[#fde6b2]" />
                      <span className="text-[11px] font-bold leading-normal text-[#fde6b2]">
                        قريباً
                      </span>
                    </div>
                  )}

                  {/* Text Stack */}
                  <div
                    className={`flex w-full flex-col items-center gap-[5px] ${
                      isLocked ? 'opacity-58' : ''
                    }`}
                  >
                    <h3 className="text-[16px] font-extrabold leading-normal text-white">
                      {game.titleAr}
                    </h3>
                    <p className="line-clamp-2 text-[10px] font-normal leading-normal text-[#d4d4d8]">
                      {game.subtitle}
                    </p>
                    <span
                      className={`tabular-nums inline-flex items-center justify-center rounded-full border px-[9px] py-[3px] text-[8.5px] font-semibold leading-normal ${game.badgeStyle}`}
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

      {/* Real QR Scanner Modal */}
      <QrScannerModal open={qrOpen} onClose={() => setQrOpen(false)} />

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
              <div className="flex h-[52px] w-[52px] shrink-0 items-center justify-center overflow-hidden rounded-[14px] border border-rose-500/35 bg-[#1a0d10]">
                <img
                  src={hitlerIcon}
                  alt="هتلر السري"
                  className="h-full w-full scale-[1.2] object-contain"
                />
              </div>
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
              <div className="flex h-[52px] w-[52px] shrink-0 items-center justify-center overflow-hidden rounded-[14px] border border-[#a855f759] bg-[#14101e]">
                <img
                  src={coupIcon}
                  alt="الانقلاب"
                  className="h-full w-full scale-[1.2] object-contain"
                />
              </div>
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
