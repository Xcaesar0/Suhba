import { useMemo, useState } from 'react'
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
import { LeaveRoomModal } from '../components/LeaveRoomModal'
import { LobbySettingsDrawer } from '../components/LobbySettingsDrawer'
import { Modal } from '../components/Modal'
import { PlayerContextMenu } from '../components/PlayerContextMenu'
import { ReconnectingOverlay } from '../components/ReconnectingOverlay'
import { useAuth } from '../context/AuthContext'
import { useLobbyRoom } from '../hooks/useLobbyRoom'
import { sendFriendRequestByTag } from '../lib/friendsApi'
import { SUHBA_GAMES } from '../lib/gamesCatalog'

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
  const { user } = useAuth()

  const {
    room,
    players,
    onlineIds,
    settings,
    loading,
    notFound,
    isHost,
    me,
    readyCount,
    minPlayers,
    canStart,
    reconnecting,
    reconnectAttempt,
    toggleReady,
    updateGameType,
    updateSettings,
    kickPlayer,
    transferHost,
    leaveRoom,
    startGame,
  } = useLobbyRoom(code)

  const [copiedCode, setCopiedCode] = useState(false)
  const [inviteCopied, setInviteCopied] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [rulesOpen, setRulesOpen] = useState(false)
  const [leaveOpen, setLeaveOpen] = useState(false)
  const [openMenuPlayerId, setOpenMenuPlayerId] = useState<string | null>(null)
  const [starting, setStarting] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  const activeGame = room?.game_type === 'coup' ? 'coup' : 'hitler'
  const onlineSet = useMemo(() => new Set(onlineIds), [onlineIds])

  const activeGameMeta = useMemo(
    () => SUHBA_GAMES.find((g) => g.id === activeGame) ?? SUHBA_GAMES[0],
    [activeGame]
  )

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

  const handleShareInvite = async () => {
    if (!room?.code) return
    const url = `${window.location.origin}/lobby/${room.code}`
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'انضم إلى غرفتي في صُحْبَة',
          text: `رمز الغرفة: ${room.code}`,
          url,
        })
        return
      } catch {
        // Fallback to clipboard
      }
    }
    await navigator.clipboard.writeText(url)
    setInviteCopied(true)
    showToast('تم نسخ رابط الدعوة!')
    setTimeout(() => setInviteCopied(false), 1800)
  }

  const handleConfirmLeave = async () => {
    await leaveRoom()
    setLeaveOpen(false)
    navigate('/', { replace: true })
  }

  const handleStartGame = async () => {
    if (!canStart) return
    setStarting(true)
    await startGame()
    setStarting(false)
  }

  const handleAddFriendFromMenu = async (tag: string) => {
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
      <div className="spotlight-mask pointer-events-none fixed inset-x-0 top-0 mx-auto h-[520px] w-full max-w-[390px] overflow-hidden">
        <img
          src={spotlightCone}
          alt=""
          className="h-full w-full scale-[1.22] object-cover object-top"
        />
      </div>

      <main className="relative mx-auto flex w-full max-w-[390px] flex-col gap-[14px] px-[20px] pt-[25px]">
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
          <div className="flex items-center gap-[8px]">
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
              onClick={handleShareInvite}
              aria-label="مشاركة الغرفة"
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
            {/* Pagination Dots */}
            <div className="flex items-center gap-[5px]">
              <span
                className={`h-[5px] rounded-full transition-all ${
                  activeGame === 'hitler'
                    ? 'w-[20px] bg-[#FBBF24]'
                    : 'w-[5px] bg-white/25'
                }`}
              />
              <span
                className={`h-[5px] rounded-full transition-all ${
                  activeGame === 'coup'
                    ? 'w-[20px] bg-[#FBBF24]'
                    : 'w-[5px] bg-white/25'
                }`}
              />
              <span className="h-[5px] w-[5px] rounded-full bg-white/20" />
            </div>

            <Link
              to="/games"
              className="figma-rim-pill flex items-center gap-[5px] rounded-full px-[10px] py-[5px] text-[10px] font-semibold leading-normal text-[#f4f4f5] shadow-[0_6px_7px_rgba(0,0,0,0.65)] backdrop-blur-[8px]"
              style={{
                backgroundImage:
                  'linear-gradient(90deg, rgba(255, 255, 255, 0.04) 0%, rgba(255, 255, 255, 0.04) 100%), linear-gradient(90deg, rgba(10, 10, 13, 0.8) 0%, rgba(10, 10, 13, 0.8) 100%)',
              }}
            >
              <LayoutGrid className="h-[11px] w-[11px] text-[#FBBF24]" />
              <span>كل الألعاب</span>
            </Link>
          </div>

          {/* Carousel_PeekingTrack (300px) */}
          <div className="relative h-[300px] w-full">
            {/* Peeking Left/Right Inactive Cards */}
            <button
              type="button"
              disabled={!isHost}
              onClick={() => updateGameType(activeGame === 'hitler' ? 'coup' : 'hitler')}
              className="absolute top-[16px] -right-[202px] flex h-[268px] w-[232px] flex-col justify-between overflow-hidden rounded-[24px] border border-[#ffffff42] bg-[#0a0a0deb] p-[14px] text-right opacity-70 shadow-[0_6px_7px_rgba(0,0,0,0.65)] transition hover:opacity-90 disabled:cursor-default"
            >
              <img
                src={activeGame === 'hitler' ? coupEnv : hitlerEnv}
                alt=""
                className="pointer-events-none absolute inset-0 h-full w-full object-cover"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-transparent via-[#05050759] to-[#050507d9]" />
              <span />
              <div className="relative">
                <p className="text-[18px] font-extrabold text-white">
                  {activeGame === 'hitler' ? 'انقلاب' : 'هتلر السري'}
                </p>
                <p className="text-[11px] text-[#e4e4e7]">
                  {activeGame === 'hitler'
                    ? 'نفوذ وخداع بلا أوراق'
                    : 'لعبة الخداع السياسي والشك'}
                </p>
              </div>
            </button>

            <div className="pointer-events-none absolute top-[16px] -left-[202px] flex h-[268px] w-[232px] flex-col justify-between overflow-hidden rounded-[24px] border border-[#ffffff42] bg-[#0a0a0deb] p-[14px] text-right opacity-55 shadow-[0_6px_7px_rgba(0,0,0,0.65)]">
              <img
                src={mafiaEnv}
                alt=""
                className="absolute inset-0 h-full w-full object-cover opacity-55"
              />
              <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[#05050759] to-[#050507d9]" />
              <div className="absolute top-[121px] left-1/2 flex -translate-x-1/2 items-center gap-[5px] rounded-full border border-[#f3da9973] bg-[#0a0a0ee6] px-[10px] py-[5px]">
                <Lock className="h-[11px] w-[11px] text-[#fde6b2]" />
                <span className="text-[11px] font-bold text-[#fde6b2]">قريباً</span>
              </div>
              <span />
              <div className="relative">
                <p className="text-[18px] font-extrabold text-white">مافيا</p>
                <p className="text-[11px] text-[#e4e4e7]">اكتشف القاتل قبل الفجر</p>
              </div>
            </div>

            {/* Center Active Game Card (264x300) */}
            <div className="figma-rim relative mx-auto flex h-[300px] w-[264px] flex-col justify-between overflow-hidden rounded-[24px] bg-[#0a0a0deb] p-[14px] shadow-[0_6px_7px_rgba(0,0,0,0.65)]">
              <img
                src={activeGame === 'hitler' ? hitlerEnv : coupEnv}
                alt={activeGameMeta.titleAr}
                className="pointer-events-none absolute inset-0 h-full w-full object-cover"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-transparent via-[#05050759] via-[45%] to-[#050507d9]" />

              <div className="relative flex w-full items-center justify-between">
                <span className="inline-flex items-center rounded-full border border-[#34d3998c] bg-[#10b98140] px-[10px] py-[4px] text-[9.5px] font-bold leading-normal text-[#6ee7b7] backdrop-blur-[6px]">
                  ✓ اللعبة الحالية
                </span>

                {isHost && (
                  <button
                    type="button"
                    onClick={() =>
                      updateGameType(activeGame === 'hitler' ? 'coup' : 'hitler')
                    }
                    className="rounded-full border border-white/20 bg-black/50 px-[8px] py-[3px] text-[9.5px] font-semibold text-slate-200 backdrop-blur-[6px] transition hover:border-white/40"
                  >
                    تبديل إلى {activeGame === 'hitler' ? 'انقلاب' : 'هتلر السري'}
                  </button>
                )}
              </div>

              <div className="relative flex w-full flex-col gap-[10px]">
                <div className="flex flex-col gap-[4px]">
                  <h1 className="text-[24px] font-extrabold leading-normal text-white">
                    {activeGameMeta.titleAr}
                  </h1>
                  <p className="text-[11px] font-normal leading-normal text-[#e4e4e7]">
                    {activeGame === 'hitler'
                      ? 'لعبة الخداع السياسي والشك'
                      : 'نفوذ وخداع بلا أوراق'}
                  </p>
                </div>

                {/* Btn_EmbeddedGameSettings */}
                <button
                  type="button"
                  onClick={() => setSettingsOpen(true)}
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
              </div>
            </div>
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

          <div className="flex w-full flex-col gap-[8px]">
            {players.map((player) => {
              const isPlayerHost = player.player_id === room.host_id
              const isSelf = player.player_id === user?.id
              const isReady = player.is_ready || isPlayerHost
              const isOnline = onlineSet.has(player.player_id)
              const menuOpen = openMenuPlayerId === player.player_id

              return (
                <div
                  key={player.id}
                  className={`figma-rim relative flex h-[52px] w-full items-center justify-between rounded-[15px] px-[12px] shadow-[0_6px_7px_rgba(0,0,0,0.65)] backdrop-blur-[8px] ${
                    menuOpen ? 'z-30' : 'z-10'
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
                    onClose={() => setOpenMenuPlayerId(null)}
                    onAddFriend={() => handleAddFriendFromMenu(player.profile.tag)}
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
            onClick={handleShareInvite}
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
                  {inviteCopied ? 'تم نسخ رابط الدعوة!' : 'ادعُ أصدقاءك للانضمام'}
                </p>
                <p className="text-[9.5px] font-normal leading-normal text-[#c7d2fe]">
                  دعوات بلمسة واحدة لأصدقائك، أو شارك الرمز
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
      <div className="fixed bottom-[14px] inset-x-0 z-30 mx-auto w-[calc(100%-32px)] max-w-[358px]">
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

      <Modal
        open={rulesOpen}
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

      <ReconnectingOverlay
        visible={reconnecting}
        attempt={reconnectAttempt}
        maxAttempts={5}
      />
    </div>
  )
}
