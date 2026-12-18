import { useEffect, useMemo, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import {
  BookOpen,
  Check,
  ChevronRight,
  Copy,
  LayoutGrid,
  Loader2,
  Lock,
  MoreVertical,
  QrCode,
  SlidersHorizontal,
  UserPlus,
  UserRound,
} from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import coupEnv from '../assets/lobby/coup-env.png'
import hitlerEnv from '../assets/lobby/hitler-env.png'
import mafiaEnv from '../assets/lobby/mafia-env.png'
import spotlightCone from '../assets/spotlight-cone.svg'
import { FriendProfileModal } from '../components/FriendProfileModal'
import { LeaveRoomModal } from '../components/LeaveRoomModal'
import { InviteFriendsModal } from '../components/InviteFriendsModal'
import { LobbyAllGamesDrawer } from '../components/LobbyAllGamesDrawer'
import { LobbySettingsDrawer } from '../components/LobbySettingsDrawer'
import { Modal } from '../components/Modal'
import { CoupRulebookModal } from '../components/coup/CoupRulebookModal'
import { SecretHitlerRulebookModal } from '../components/secret-hitler/SecretHitlerRulebookModal'
import { PlayerContextMenu } from '../components/PlayerContextMenu'
import { ReconnectingOverlay } from '../components/ReconnectingOverlay'
import { RoomQrModal } from '../components/RoomQrModal'
import { useAuth } from '../context/AuthContext'
import { usePresence } from '../context/PresenceContext'
import { DEBUG_BOTS } from '../data/debugBots'
import { useLobbyRoom } from '../hooks/useLobbyRoom'
import { IS_DEBUG, withDebug } from '../lib/debugMode'
import { playSfx } from '../lib/sfx'
import { sendFriendRequestByTag, type FriendRecord } from '../lib/friendsApi'
import { SUHBA_GAMES } from '../lib/gamesCatalog'

const CAROUSEL_SLIDES = [
  {
    id: 'hitler' as const,
    titleAr: 'هتلر السري',
    tagline: 'لعبة الخداع السياسي والشك',
    env: hitlerEnv,
    active: true,
  },
  {
    id: 'coup' as const,
    titleAr: 'انقلاب',
    tagline: 'نفوذ وخداع بلا أوراق',
    env: coupEnv,
    active: true,
  },
  {
    id: 'mafia' as const,
    titleAr: 'مافيا',
    tagline: 'اكتشف القاتل قبل الفجر',
    env: mafiaEnv,
    active: false,
  },
] as const

type CarouselSlideId = (typeof CAROUSEL_SLIDES)[number]['id']

function formatRoomCode(code: string): string {
  const clean = code.trim().toUpperCase()
  if (clean.length === 6) {
    return `${clean.slice(0, 3)} ${clean.slice(3)}`
  }
  return clean
}

export function LobbyPage() {
  const { code } = useParams<{ code: string }>()
  const navigate = useNavigate()
  const { user, profile } = useAuth()
  const { friends } = usePresence()
  const friendIdSet = useMemo(
    () => new Set(friends.map((f) => f.profile.id)),
    [friends]
  )

  const liveLobby = useLobbyRoom(IS_DEBUG ? undefined : code)

  const [debugGameType, setDebugGameType] = useState<'hitler' | 'coup'>(() => {
    if (typeof window === 'undefined') return 'coup'
    return window.sessionStorage.getItem('suhba_debug_game') === 'hitler' ? 'hitler' : 'coup'
  })
  const [debugBotCount, setDebugBotCount] = useState<number>(() => {
    if (typeof window === 'undefined') return 3
    const raw = Number(window.sessionStorage.getItem('suhba_debug_bot_count') ?? '3')
    return Number.isFinite(raw) && raw >= 1 && raw <= 7 ? raw : 3
  })
  const [debugKickedIds, setDebugKickedIds] = useState<string[]>([])
  const [debugHostId, setDebugHostId] = useState<string | null>(null)
  const [debugSettings, setDebugSettings] = useState({
    discussionSeconds: 60,
    challengeSeconds: 10,
    turnSeconds: 45,
    sfx: true,
    narrator: true,
  })

  const humanId = user?.id ?? 'debug-me'
  const effectiveDebugHostId = debugHostId ?? humanId
  const debugPlayers = useMemo(() => {
    const mePlayer = {
      id: 'debug-rp-me',
      room_id: 'debug-room',
      player_id: humanId,
      seat_index: 0,
      is_ready: true,
      joined_at: '',
      profile: {
        id: humanId,
        nickname: profile?.nickname ?? 'أنت',
        tag: profile?.tag ?? '#SUH-0001',
        avatar_id: profile?.avatar_id ?? 'default',
        level: profile?.level ?? 1,
      },
    }
    const bots = DEBUG_BOTS.filter((b) => !debugKickedIds.includes(b.id))
      .slice(0, debugBotCount)
      .map((b, idx) => ({
        id: `debug-rp-${b.id}`,
        room_id: 'debug-room',
        player_id: b.id,
        seat_index: idx + 1,
        is_ready: true,
        joined_at: '',
        profile: {
          id: b.id,
          nickname: b.nickname,
          tag: b.tag,
          avatar_id: b.avatar_id,
          level: b.level,
        },
      }))
    return [mePlayer, ...bots]
  }, [debugBotCount, debugKickedIds, humanId, profile?.avatar_id, profile?.level, profile?.nickname, profile?.tag])

  const room = IS_DEBUG
    ? {
        id: 'debug-room',
        code: code ?? '999999',
        host_id: effectiveDebugHostId,
        game_type: debugGameType,
        status: 'waiting' as const,
        settings: debugSettings,
        created_at: '',
      }
    : liveLobby.room
  const players = IS_DEBUG ? debugPlayers : liveLobby.players
  const onlineIds = IS_DEBUG ? debugPlayers.map((p) => p.player_id) : liveLobby.onlineIds
  const settings = IS_DEBUG ? debugSettings : liveLobby.settings
  const loading = IS_DEBUG ? false : liveLobby.loading
  const notFound = IS_DEBUG ? false : liveLobby.notFound
  const isHost = IS_DEBUG ? effectiveDebugHostId === humanId : liveLobby.isHost
  const me = IS_DEBUG ? debugPlayers[0] : liveLobby.me
  const readyCount = IS_DEBUG ? debugPlayers.length : liveLobby.readyCount
  const minPlayers = IS_DEBUG ? (debugGameType === 'coup' ? 2 : 5) : liveLobby.minPlayers
  const canStart = IS_DEBUG
    ? debugPlayers.length >= (debugGameType === 'coup' ? 2 : 5)
    : liveLobby.canStart
  const reconnecting = IS_DEBUG ? false : liveLobby.reconnecting
  const reconnectAttempt = IS_DEBUG ? 1 : liveLobby.reconnectAttempt
  const toggleReady = async () => {
    playSfx('ui-toggle')
    return liveLobby.toggleReady()
  }

  const prevPlayersCountRef = useRef(players.length)
  useEffect(() => {
    if (players.length > prevPlayersCountRef.current) {
      playSfx('notify-ping')
    }
    prevPlayersCountRef.current = players.length
  }, [players.length])
  const updateGameType = IS_DEBUG
    ? async (next: 'hitler' | 'coup') => {
        setDebugGameType(next)
        window.sessionStorage.setItem('suhba_debug_game', next)
      }
    : liveLobby.updateGameType
  const updateSettings = IS_DEBUG
    ? async (next: typeof debugSettings) => setDebugSettings(next)
    : liveLobby.updateSettings
  const kickPlayer = IS_DEBUG
    ? async (playerId: string) => {
        setDebugKickedIds((prev) => [...prev, playerId])
        showToast('تمت إزالة اللاعب من الغرفة')
      }
    : liveLobby.kickPlayer
  const transferHost = IS_DEBUG
    ? async (playerId: string) => {
        setDebugHostId(playerId)
        const target = debugPlayers.find((p) => p.player_id === playerId)
        showToast(`تم نقل القيادة إلى ${target?.profile.nickname ?? 'اللاعب'}`)
      }
    : liveLobby.transferHost
  const leaveRoom = IS_DEBUG
    ? async () => {
        if (isHost) {
          const next = debugPlayers.find((p) => p.player_id !== humanId)
          if (next) setDebugHostId(next.player_id)
        }
      }
    : liveLobby.leaveRoom
  const startGame = IS_DEBUG
    ? async () => {
        navigate(withDebug(`/game/${debugGameType}/debug-match`))
      }
    : liveLobby.startGame

  const [copiedCode, setCopiedCode] = useState(false)
  const [inviteModalOpen, setInviteModalOpen] = useState(false)
  const [qrModalOpen, setQrModalOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [allGamesOpen, setAllGamesOpen] = useState(false)
  const [rulesOpen, setRulesOpen] = useState(false)
  const [leaveOpen, setLeaveOpen] = useState(false)
  const [openMenuPlayerId, setOpenMenuPlayerId] = useState<string | null>(null)
  const [viewedFriend, setViewedFriend] = useState<FriendRecord | null>(null)
  const [starting, setStarting] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  const activeGame = room?.game_type === 'coup' ? 'coup' : 'hitler'
  const [carouselSlide, setCarouselSlide] = useState<CarouselSlideId>(activeGame)

  useEffect(() => {
    setCarouselSlide(activeGame)
  }, [activeGame])

  const onlineSet = useMemo(() => new Set(onlineIds), [onlineIds])

  const activeGameMeta = useMemo(
    () => SUHBA_GAMES.find((g) => g.id === activeGame) ?? SUHBA_GAMES[0],
    [activeGame]
  )

  const selectSlide = (slideId: CarouselSlideId) => {
    setCarouselSlide(slideId)
    if (slideId === 'hitler' || slideId === 'coup') {
      if (isHost && slideId !== activeGame) {
        void updateGameType(slideId)
      } else if (!isHost && slideId !== activeGame) {
        showToast('يمكن للمضيف فقط تغيير لعبة الغرفة')
      }
    }
  }

  const showToast = (msg: string) => {
    setToast(msg)
    window.setTimeout(() => setToast(null), 2200)
  }

  const handleCopyCode = async () => {
    if (!room?.code) return
    await navigator.clipboard.writeText(room.code)
    setCopiedCode(true)
    setTimeout(() => setCopiedCode(false), 1800)
  }

  const handleConfirmLeave = async () => {
    await leaveRoom()
    setLeaveOpen(false)
    navigate(withDebug('/'), { replace: true })
  }

  const handleStartGame = async () => {
    if (!canStart) return
    setStarting(true)
    await startGame()
    setStarting(false)
  }

  const handleAddFriendFromMenu = async (tag: string) => {
    if (IS_DEBUG) {
      showToast(`تم إرسال طلب الصداقة (${tag})`)
      return
    }
    if (!user) return
    const res = await sendFriendRequestByTag(user.id, tag)
    showToast(res.ok ? 'تم إرسال طلب الصداقة.' : res.error)
  }

  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#050507]">
        <Loader2 className="h-7 w-7 animate-spin text-[#FBBF24]" />
      </div>
    )
  }

  if (notFound || !room) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center bg-[#050507] px-6 text-center">
        <p className="text-lg font-extrabold text-white">الغرفة غير موجودة</p>
        <p className="mt-1 text-xs text-[#a1a1aa]">
          تأكد من صحة الرمز أو أنشئ غرفة جديدة من الصفحة الرئيسية.
        </p>
        <Link to="/" className="btn-gold-3d mt-5 px-6 py-3 text-sm">
          العودة إلى الرئيسية
        </Link>
      </div>
    )
  }

  const settingsSummary =
    activeGame === 'hitler'
      ? `${Math.max(5, players.length)} أدوار • ${settings.discussionSeconds} ث`
      : `تحدّي ${settings.challengeSeconds} ث • قرار ${settings.turnSeconds} ث`

  return (
    <div
      className="relative min-h-dvh overflow-x-hidden bg-[#050507] pb-[106px]"
      style={{
        backgroundImage:
          'linear-gradient(180deg, #050507 0%, #08080A 50%, #050507 100%)',
      }}
    >
      {/* Overhead_Spotlight_Group */}
      <div className="spotlight-mask pointer-events-none fixed inset-x-0 top-0 mx-auto h-[520px] w-full max-w-[390px] overflow-hidden md:max-w-[720px]">
        <img
          src={spotlightCone}
          alt=""
          className="h-full w-full scale-[1.22] object-cover object-top"
        />
      </div>

      <main className="relative mx-auto flex w-full max-w-[390px] flex-col gap-[14px] px-[20px] pt-[25px] md:max-w-[720px] md:px-[24px]">
        {/* 1. Banner_TopRoomCode */}
        <header
          className="figma-rim flex h-[68px] w-full items-center justify-between rounded-[20px] px-[12px] shadow-[0_6px_7px_rgba(0,0,0,0.65)] backdrop-blur-[11px]"
          style={{
            backgroundImage:
              'linear-gradient(90deg, rgba(245, 158, 11, 0.04) 0%, rgba(245, 158, 11, 0.04) 100%), linear-gradient(90deg, rgba(10, 10, 13, 0.8) 0%, rgba(10, 10, 13, 0.8) 100%)',
          }}
        >
          {/* Right: Leave Lobby */}
          <button
            type="button"
            onClick={() => setLeaveOpen(true)}
            aria-label="مغادرة الغرفة"
            className="flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-full border border-[#ffffff24] bg-[#ffffff0a] text-white transition hover:bg-white/15"
          >
            <ChevronRight className="h-[18px] w-[18px]" />
          </button>

          {/* Center: Copy + Room Code + Share QR */}
          <div className="relative flex items-center gap-[8px]">
            <button
              type="button"
              onClick={handleCopyCode}
              aria-label="نسخ رمز الغرفة"
              className="flex h-[30px] w-[30px] items-center justify-center rounded-full border border-[#fbbf246b] bg-[#f59e0b24] text-[#fbbf24] transition hover:bg-[#f59e0b38]"
            >
              {copiedCode ? (
                <Check className="h-[13px] w-[13px] text-emerald-400" />
              ) : (
                <Copy className="h-[12px] w-[12px]" />
              )}
            </button>
            {copiedCode && (
              <span
                role="status"
                className="pointer-events-none absolute -bottom-[22px] right-0 z-30 whitespace-nowrap rounded-full border border-emerald-400/40 bg-[#0d1f18] px-[8px] py-[2px] text-[9.5px] font-bold text-emerald-300 shadow-md"
              >
                تم النسخ ✓
              </span>
            )}

            <div className="flex flex-col items-center justify-center text-center">
              <span className="text-[8.5px] font-medium leading-normal text-[#a1a1aa]">
                رمز الغرفة
              </span>
              <code
                dir="ltr"
                className="tabular-nums text-[20px] font-bold leading-normal text-white"
              >
                {formatRoomCode(room.code)}
              </code>
            </div>

            <button
              type="button"
              onClick={() => setQrModalOpen(true)}
              aria-label="عرض رمز QR"
              className="flex h-[30px] w-[30px] items-center justify-center rounded-full border border-[#22d3ee59] bg-[#0B171B] text-[#22D3EE] transition hover:bg-[#11242A]"
            >
              <QrCode className="h-[14px] w-[14px]" />
            </button>
          </div>

          {/* Left: Rulebook */}
          <button
            type="button"
            onClick={() => setRulesOpen(true)}
            className="flex h-[40px] shrink-0 items-center justify-center gap-[5px] rounded-full border border-[#ffffff2e] bg-[#ffffff0f] px-[10px] text-[10.5px] font-bold leading-normal text-[#f4f4f5] transition hover:bg-white/15"
          >
            <BookOpen className="h-[13px] w-[13px] text-[#FBBF24]" />
            <span>القوانين</span>
          </button>
        </header>

        {/* 2. Section_GameCarousel */}
        <section className="flex w-full flex-col gap-[8px]">
          <div className="flex w-full items-center justify-between">
            {/* Clickable Pagination Dots */}
            <div className="flex items-center gap-[5px]">
              {CAROUSEL_SLIDES.map((slide) => (
                <button
                  key={slide.id}
                  type="button"
                  aria-label={slide.titleAr}
                  onClick={() => selectSlide(slide.id)}
                  className={`h-[5px] rounded-full transition-all ${
                    carouselSlide === slide.id
                      ? 'w-[20px] bg-[#FBBF24]'
                      : 'w-[5px] bg-white/25 hover:bg-white/45'
                  }`}
                />
              ))}
            </div>

            <button
              type="button"
              onClick={() => setAllGamesOpen(true)}
              className="figma-rim-pill flex items-center gap-[5px] rounded-full px-[10px] py-[5px] text-[10px] font-semibold leading-normal text-[#f4f4f5] shadow-[0_6px_7px_rgba(0,0,0,0.65)] backdrop-blur-[8px] transition hover:brightness-110"
              style={{
                backgroundImage:
                  'linear-gradient(90deg, rgba(255, 255, 255, 0.04) 0%, rgba(255, 255, 255, 0.04) 100%), linear-gradient(90deg, rgba(10, 10, 13, 0.8) 0%, rgba(10, 10, 13, 0.8) 100%)',
              }}
            >
              <LayoutGrid className="h-[11px] w-[11px] text-[#FBBF24]" />
              <span>كل الألعاب</span>
            </button>
          </div>

          {/* Carousel_PeekingTrack (300px) isolated in dir="ltr" */}
          <div
            dir="ltr"
            className="relative -mx-[16px] w-[calc(100%+32px)] overflow-hidden py-[8px]"
          >
            <motion.div
              className="relative h-[300px] w-full cursor-grab active:cursor-grabbing"
              drag="x"
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.22}
              onDragEnd={(_, info) => {
                const currentIdx = CAROUSEL_SLIDES.findIndex((s) => s.id === carouselSlide)
                if (info.offset.x < -45 || info.velocity.x < -300) {
                  const nextIdx = (currentIdx + 1) % CAROUSEL_SLIDES.length
                  selectSlide(CAROUSEL_SLIDES[nextIdx].id)
                } else if (info.offset.x > 45 || info.velocity.x > 300) {
                  const prevIdx =
                    (currentIdx + CAROUSEL_SLIDES.length - 1) % CAROUSEL_SLIDES.length
                  selectSlide(CAROUSEL_SLIDES[prevIdx].id)
                }
              }}
            >
              {CAROUSEL_SLIDES.map((slide, index) => {
                const currentIdx = CAROUSEL_SLIDES.findIndex((s) => s.id === carouselSlide)
                const rawDiff = index - currentIdx
                const slot =
                  rawDiff === 0
                    ? 0
                    : rawDiff === 1 || rawDiff === -2
                      ? 1
                      : -1
                const isCenter = slot === 0
                const isOfficial = slide.id === activeGame
                const targetX = slot * 264

                return (
                  <motion.div
                    key={slide.id}
                    dir="rtl"
                    initial={false}
                    animate={{
                      x: targetX,
                      scale: isCenter ? 1 : 0.89,
                      opacity: isCenter
                        ? slide.active
                          ? 1
                          : 0.92
                        : slide.active
                          ? 0.72
                          : 0.55,
                    }}
                    transition={{ type: 'spring', stiffness: 320, damping: 30 }}
                    style={{
                      position: 'absolute',
                      left: '50%',
                      top: 0,
                      marginLeft: '-132px',
                      zIndex: isCenter ? 20 : 10,
                    }}
                    onClick={() => {
                      if (!isCenter) selectSlide(slide.id)
                    }}
                    className={`figma-rim absolute flex h-[300px] w-[264px] shrink-0 flex-col justify-between overflow-hidden rounded-[24px] bg-[#0a0a0deb] p-[14px] text-right shadow-[0_6px_7px_rgba(0,0,0,0.65)] ${
                      !isCenter ? 'cursor-pointer' : ''
                    }`}
                  >
                  <img
                    src={slide.env}
                    alt={slide.titleAr}
                    draggable={false}
                    className={`pointer-events-none absolute inset-0 h-full w-full object-cover ${
                      !slide.active ? 'opacity-55' : ''
                    }`}
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-transparent via-[#05050759] via-[45%] to-[#050507d9]" />

                  {!slide.active && (
                    <div className="pointer-events-none absolute top-[121px] left-1/2 z-10 flex -translate-x-1/2 items-center gap-[5px] rounded-full border border-[#f3da9973] bg-[#0a0a0ee6] px-[10px] py-[5px]">
                      <Lock className="h-[11px] w-[11px] text-[#fde6b2]" />
                      <span className="text-[11px] font-bold text-[#fde6b2]">قريباً</span>
                    </div>
                  )}

                  <div className="relative flex w-full items-center justify-between">
                    {isCenter && slide.active ? (
                      <span
                        className={`inline-flex items-center rounded-full border px-[10px] py-[4px] text-[9.5px] font-bold leading-normal backdrop-blur-[6px] ${
                          isOfficial
                            ? 'border-[#34d3998c] bg-[#10b98140] text-[#6ee7b7]'
                            : 'border-white/20 bg-black/55 text-slate-200'
                        }`}
                      >
                        {isOfficial ? '✓ اللعبة الحالية' : 'معاينة'}
                      </span>
                    ) : (
                      <span />
                    )}

                    {isCenter && !slide.active && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          setCarouselSlide(activeGame)
                        }}
                        className="rounded-full border border-white/20 bg-black/60 px-[10px] py-[4px] text-[9.5px] font-semibold text-slate-200 backdrop-blur-[6px] transition hover:border-white/40"
                      >
                        العودة للعبة الحالية
                      </button>
                    )}
                  </div>

                  <div className="relative flex w-full flex-col gap-[10px]">
                    <div className="flex flex-col gap-[4px]">
                      <h1 className="text-[24px] font-extrabold leading-normal text-white">
                        {slide.titleAr}
                      </h1>
                      <p className="text-[11px] font-normal leading-normal text-[#e4e4e7]">
                        {slide.tagline}
                      </p>
                    </div>

                    {isCenter && slide.active && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          setSettingsOpen(true)
                        }}
                        className="flex h-[44px] w-full items-center justify-between gap-[6px] whitespace-nowrap rounded-[14px] border border-[#ffffff38] bg-[#121217d9] px-[12px] backdrop-blur-[8px] transition hover:border-white/40"
                      >
                        <span className="flex items-center gap-[6px]">
                          <SlidersHorizontal className="h-[13px] w-[13px] text-[#FBBF24]" />
                          <span className="text-[10.5px] font-bold leading-normal text-white">
                            إعدادات اللعبة
                          </span>
                        </span>

                        <span className="tabular-nums flex items-center gap-[6px] text-[#fde68a]">
                          <span className="text-[9.5px] font-semibold leading-normal">
                            {settingsSummary}
                          </span>
                          <span className="text-[15px] font-bold leading-normal text-[#fbbf24]">
                            ‹
                          </span>
                        </span>
                      </button>
                    )}
                  </div>
                </motion.div>
              )
            })}
            </motion.div>
          </div>
        </section>

        {/* 3. Section_LobbyPlayers */}
        <section className="flex w-full flex-col gap-[8px]">
          <div className="flex w-full items-center justify-between">
            <h2 className="tabular-nums text-[14px] font-extrabold leading-normal text-white">
              اللاعبون في الغرفة ({players.length})
            </h2>
            <span className="tabular-nums rounded-full border border-[#34d39966] bg-[#10b98129] px-[9px] py-[3px] text-[9.5px] font-bold leading-normal text-[#6ee7b7]">
              {readyCount} / {players.length} جاهزون
            </span>
          </div>

          {/* Debug-only Bot Count Pill */}
          {IS_DEBUG && (
            <div className="mb-1 flex items-center justify-between rounded-[14px] border border-[#fbbf2466] bg-[#1a150ad9] px-[12px] py-[7px]">
              <span className="text-[11px] font-bold text-[#fde68a]">
                وضع التجربة • عدد اللاعبين
              </span>
              <div className="flex items-center gap-[4px]">
                {[2, 4, 6, 8].map((total) => {
                  const bots = total - 1
                  const active = debugBotCount === bots
                  return (
                    <button
                      key={total}
                      type="button"
                      onClick={() => {
                        setDebugBotCount(bots)
                        window.sessionStorage.setItem('suhba_debug_bot_count', String(bots))
                      }}
                      className={`tabular-nums rounded-full px-[8px] py-[2px] text-[10.5px] font-bold transition ${
                        active
                          ? 'bg-[#fbbf24] text-[#050507]'
                          : 'bg-white/10 text-slate-300 hover:bg-white/20'
                      }`}
                    >
                      {total}
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          <div className="flex w-full flex-col gap-[8px]">
            {players.map((player, idx) => {
              const isPlayerHost = player.player_id === room.host_id
              const isSelf = player.player_id === humanId
              const isReady = player.is_ready || isPlayerHost
              const isOnline = onlineSet.has(player.player_id)
              const menuOpen = openMenuPlayerId === player.player_id
              const openUpward = players.length > 2 && idx >= players.length - 2

              return (
                <div
                  key={player.id}
                  className={`figma-rim relative flex h-[52px] w-full items-center justify-between rounded-[15px] px-[12px] shadow-[0_6px_7px_rgba(0,0,0,0.65)] backdrop-blur-[8px] ${
                    menuOpen ? 'z-50' : 'z-10'
                  }`}
                  style={{
                    backgroundImage: isPlayerHost
                      ? 'linear-gradient(90deg, rgba(245, 158, 11, 0.05) 0%, rgba(245, 158, 11, 0.05) 100%), linear-gradient(90deg, rgba(10, 10, 13, 0.8) 0%, rgba(10, 10, 13, 0.8) 100%)'
                      : 'linear-gradient(90deg, rgba(255, 255, 255, 0.03) 0%, rgba(255, 255, 255, 0.03) 100%), linear-gradient(90deg, rgba(10, 10, 13, 0.8) 0%, rgba(10, 10, 13, 0.8) 100%)',
                  }}
                >
                  {/* Right Identity */}
                  <div className="flex min-w-0 flex-1 items-center gap-[8px]">
                    <div
                      className={`relative flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full border bg-[#121217f0] ${
                        isPlayerHost ? 'border-[#fbbf2480]' : 'border-[#ffffff24]'
                      }`}
                    >
                      <UserRound className="h-[16px] w-[16px] text-[#A1A1AA]" />
                      <span
                        className={`absolute -bottom-[1px] -left-[1px] h-[9px] w-[9px] rounded-full border border-[#050507] ${
                          isOnline ? 'bg-emerald-500' : 'bg-slate-600'
                        }`}
                      />
                    </div>

                    <p className="truncate text-[11.5px] font-bold leading-normal text-white">
                      {player.profile.nickname}
                    </p>

                    {isPlayerHost && (
                      <span className="shrink-0 rounded-full border border-[#fbbf247a] bg-[#f59e0b33] px-[6px] py-[2px] text-[8px] font-bold leading-normal text-[#fde68a]">
                        المضيف
                      </span>
                    )}

                    {isSelf && (
                      <span className="shrink-0 rounded-full border border-[#60a5fa66] bg-[#3b82f62e] px-[6px] py-[2px] text-[8px] font-bold leading-normal text-[#93c5fd]">
                        أنت
                      </span>
                    )}
                  </div>

                  {/* Left Actions */}
                  <div className="flex shrink-0 items-center gap-[6px]">
                    {isReady ? (
                      <span className="rounded-full border border-[#34d39966] bg-[#10b98129] px-[8px] py-[3px] text-[9px] font-bold leading-normal text-[#6ee7b7]">
                        جاهز ✓
                      </span>
                    ) : (
                      <span className="rounded-full border border-[#ffffff1f] bg-[#ffffff0d] px-[8px] py-[3px] text-[9px] font-medium leading-normal text-[#71717a]">
                        غير جاهز
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={() =>
                        setOpenMenuPlayerId(menuOpen ? null : player.player_id)
                      }
                      aria-label={`خيارات ${player.profile.nickname}`}
                      className={`flex h-[28px] w-[28px] items-center justify-center rounded-full border transition ${
                        menuOpen
                          ? 'border-[#fbbf24] bg-[#f59e0b24] text-[#fcd34d]'
                          : 'border-[#ffffff1a] bg-[#ffffff0a] text-[#a1a1aa] hover:text-white'
                      }`}
                    >
                      <MoreVertical className="h-[13px] w-[13px]" />
                    </button>
                  </div>

                  <PlayerContextMenu
                    open={menuOpen}
                    isHost={isHost}
                    isSelf={isSelf}
                    isTargetHost={isPlayerHost}
                    isFriend={
                      friendIdSet.has(player.player_id) ||
                      (IS_DEBUG && player.seat_index === 1)
                    }
                    openUpward={openUpward}
                    onClose={() => setOpenMenuPlayerId(null)}
                    onAddFriend={() => handleAddFriendFromMenu(player.profile.tag)}
                    onViewProfile={() => {
                      const existing = friends.find(
                        (f) => f.profile.id === player.player_id
                      )
                      if (existing) {
                        setViewedFriend(existing)
                        return
                      }
                      setViewedFriend({
                        friendshipId: `debug-${player.player_id}`,
                        profile: {
                          id: player.player_id,
                          nickname: player.profile.nickname,
                          tag: player.profile.tag,
                          avatar_id: player.profile.avatar_id,
                          level: player.profile.level,
                          xp: 45,
                          cash: 0,
                          games_played: 14,
                          wins: 6,
                          favorite_game: 'coup',
                          created_at: '',
                        },
                      })
                    }}
                    onTransferHost={() => transferHost(player.player_id)}
                    onKickPlayer={() => kickPlayer(player.player_id)}
                  />
                </div>
              )
            })}
          </div>

          {/* Btn_InviteFriends_3D */}
          <button
            type="button"
            onClick={() => setInviteModalOpen(true)}
            className="figma-rim-gold mt-[4px] flex h-[54px] w-full items-center justify-between rounded-[18px] px-[16px] text-right shadow-[0_6px_7px_rgba(0,0,0,0.65),inset_0_1px_1px_rgba(255,255,255,0.3)] transition hover:brightness-110"
            style={{
              backgroundImage:
                'linear-gradient(160.86deg, rgba(49, 46, 129, 0.92) 0%, rgba(30, 27, 75, 0.92) 50%, rgba(41, 32, 20, 0.92) 76.92%)',
            }}
          >
            <div className="flex items-center gap-[12px]">
              <span className="flex h-[32px] w-[32px] items-center justify-center rounded-full border border-[#fde68a59] bg-[#f59e0b1a] text-[#fde68a]">
                <UserPlus className="h-[16px] w-[16px]" />
              </span>
              <div className="flex flex-col gap-[2px]">
                <p className="text-[12.5px] font-extrabold leading-normal text-white">
                  ادعُ أصدقاءك للانضمام
                </p>
                <p className="text-[9.5px] font-normal leading-normal text-[#c7d2fe]">
                  أرسل دعوة مباشرة لأصدقائك المتصلين
                </p>
              </div>
            </div>

            <span className="text-[16px] font-bold leading-normal text-[#fde68a]">
              ‹
            </span>
          </button>
        </section>
      </main>

      {/* Toast */}
      {toast && (
        <div className="fixed top-[24px] left-1/2 z-50 -translate-x-1/2 rounded-full border border-[#fde68a66] bg-[#0d0d12f0] px-[16px] py-[8px] text-xs font-bold text-[#fde68a] shadow-lg backdrop-blur-md">
          {toast}
        </div>
      )}

      {/* Sticky Bottom Bar (Bar_HostStartSticky) */}
      <div className="fixed bottom-[14px] inset-x-0 z-30 mx-auto w-[calc(100%-32px)] max-w-[358px] md:bottom-[20px] md:max-w-[672px]">
        <div
          className="figma-rim flex h-[68px] w-full items-center justify-center rounded-[24px] px-[14px] py-[10px] shadow-[0_6px_7px_rgba(0,0,0,0.65)] backdrop-blur-[13px]"
          style={{
            backgroundImage:
              'linear-gradient(90deg, rgba(255, 255, 255, 0.04) 0%, rgba(255, 255, 255, 0.04) 100%), linear-gradient(90deg, rgba(10, 10, 13, 0.8) 0%, rgba(10, 10, 13, 0.8) 100%)',
          }}
        >
          {isHost ? (
            canStart ? (
              <button
                type="button"
                disabled={starting}
                onClick={handleStartGame}
                className="btn-gold-3d flex h-[46px] w-full items-center justify-center gap-[8px] text-[13.5px] font-extrabold leading-normal disabled:opacity-60"
              >
                {starting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  'ابدأ اللعبة'
                )}
              </button>
            ) : (
              <button
                type="button"
                disabled
                className="tabular-nums flex h-[46px] w-full cursor-not-allowed items-center justify-center gap-[8px] rounded-full border border-[#f59e0b73] bg-gradient-to-b from-[#78350fb3] to-[#451a03cc] px-[20px] text-[12.5px] font-bold leading-normal text-[#fde68a] opacity-45"
              >
                <span>
                  {players.length < minPlayers
                    ? `بانتظار اكتمال العدد (${players.length} / ${minPlayers})`
                    : `في انتظار جاهزية الجميع (${readyCount} / ${players.length})`}
                </span>
                <Lock className="h-[13px] w-[13px]" />
              </button>
            )
          ) : (
            <button
              type="button"
              onClick={toggleReady}
              className={
                me?.is_ready
                  ? 'flex h-[46px] w-full items-center justify-center gap-[8px] rounded-full border border-[#34d39980] bg-[#10b98129] text-[13px] font-bold text-[#6ee7b7] transition hover:bg-[#10b9813d]'
                  : 'btn-gold-3d flex h-[46px] w-full items-center justify-center text-[13.5px] font-extrabold'
              }
            >
              {me?.is_ready ? 'جاهز ✓ (إلغاء)' : 'تأكيد الجاهزية'}
            </button>
          )}
        </div>
      </div>

      {/* Drawers & Modals */}
      <LobbySettingsDrawer
        open={settingsOpen}
        gameType={activeGame}
        playerCount={players.length}
        isHost={isHost}
        settings={settings}
        onClose={() => setSettingsOpen(false)}
        onSave={updateSettings}
      />

      <LeaveRoomModal
        open={leaveOpen}
        isHost={isHost}
        onStay={() => setLeaveOpen(false)}
        onConfirmLeave={handleConfirmLeave}
      />

      <CoupRulebookModal
        open={rulesOpen && activeGame === 'coup'}
        onClose={() => setRulesOpen(false)}
      />

      <SecretHitlerRulebookModal
        open={rulesOpen && activeGame === 'hitler'}
        onClose={() => setRulesOpen(false)}
      />

      <Modal
        open={rulesOpen && activeGame !== 'coup' && activeGame !== 'hitler'}
        onClose={() => setRulesOpen(false)}
        title={`قوانين ${activeGameMeta.titleAr}`}
      >
        <div className="space-y-3">
          <p className="text-xs text-slate-300">{activeGameMeta.tagline}</p>
          <ul className="space-y-2 text-xs leading-relaxed text-slate-300">
            {activeGameMeta.rulesSummary.map((rule, idx) => (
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
      </Modal>

      <LobbyAllGamesDrawer
        open={allGamesOpen}
        onClose={() => setAllGamesOpen(false)}
        selectedGame={activeGame}
        isHost={isHost}
        onSelectGame={(game) => {
          setCarouselSlide(game)
          void updateGameType(game)
        }}
      />

      <RoomQrModal
        open={qrModalOpen}
        roomCode={room.code}
        onClose={() => setQrModalOpen(false)}
      />

      <InviteFriendsModal
        open={inviteModalOpen}
        roomId={room.id}
        roomCode={room.code}
        gameType={activeGame}
        roomPlayerIds={players.map((p) => p.player_id)}
        onClose={() => setInviteModalOpen(false)}
        onInvited={(nickname) => showToast(`تم إرسال الدعوة إلى ${nickname}`)}
      />

      <FriendProfileModal
        friend={viewedFriend}
        online={viewedFriend ? onlineSet.has(viewedFriend.profile.id) : false}
        onClose={() => setViewedFriend(null)}
        onRemoved={() => setViewedFriend(null)}
      />

      <ReconnectingOverlay
        visible={reconnecting}
        attempt={reconnectAttempt}
        maxAttempts={5}
      />
    </div>
  )
}
