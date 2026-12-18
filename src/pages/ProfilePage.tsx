import { useMemo, useState } from 'react'
import {
  Bell,
  Camera,
  Check,
  Download,
  Gamepad2,
  Heart,
  Loader2,
  LogOut,
  Pencil,
  ShieldCheck,
  Trophy,
  UserRound,
} from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import spotlightCone from '../assets/spotlight-cone.svg'
import { AccountLinkingModal } from '../components/AccountLinkingModal'
import { AddFriendModal } from '../components/AddFriendModal'
import { Avatar } from '../components/Avatar'
import { CashPill } from '../components/CashPill'
import { ChangeAvatarModal } from '../components/ChangeAvatarModal'
import { Modal } from '../components/Modal'
import { useAuth } from '../context/AuthContext'
import { isSfxEnabled, playSfx, setSfxEnabled as persistSfxEnabled } from '../lib/sfx'
import { usePresence } from '../context/PresenceContext'
import { usePushNotifications } from '../hooks/usePushNotifications'
import { usePwaInstall } from '../hooks/usePwaInstall'
import { IS_DEBUG, withDebug } from '../lib/debugMode'
import { supabase } from '../lib/supabase'
import { getArabicGameName } from '../lib/gamesCatalog'

export function ProfilePage() {
  const {
    user,
    profile,
    loading: authLoading,
    isGoogleLinked,
    updateNickname,
    updateAvatar,
    signOut,
  } = useAuth()
  const navigate = useNavigate()
  const {
    onlinePlayerIds,
    friends,
    incomingRequests: incoming,
    refreshFriends,
  } = usePresence()
  const { isStandalone, canPromptInstall, isIosSafari, triggerInstall } =
    usePwaInstall()
  const [iosInstallHint, setIosInstallHint] = useState(false)
  const push = usePushNotifications()

  const [editingName, setEditingName] = useState(false)
  const [nameDraft, setNameDraft] = useState('')
  const [savingName, setSavingName] = useState(false)
  const [nameError, setNameError] = useState<string | null>(null)
  const [copiedTag, setCopiedTag] = useState(false)
  const [avatarModalOpen, setAvatarModalOpen] = useState(false)
  const [localAvatarOverride, setLocalAvatarOverride] = useState<string | null>(() =>
    IS_DEBUG ? localStorage.getItem('suhba_debug_avatar') : null
  )

  const [addFriendOpen, setAddFriendOpen] = useState(false)
  const [linkingOpen, setLinkingOpen] = useState(false)
  const [inventoryOpen, setInventoryOpen] = useState(false)

  const [sfxEnabled, setSfxEnabled] = useState<boolean>(() => isSfxEnabled())
  const [friendAlertsEnabled, setFriendAlertsEnabled] = useState<boolean>(() => {
    return localStorage.getItem('suhba_friend_alerts') !== 'false'
  })

  const onlineSet = useMemo(() => new Set(onlinePlayerIds), [onlinePlayerIds])
  const onlineFriends = useMemo(
    () => friends.filter((f) => onlineSet.has(f.profile.id)),
    [friends, onlineSet]
  )

  const handleCopyTag = async () => {
    if (!profile?.tag) return
    await navigator.clipboard.writeText(profile.tag)
    setCopiedTag(true)
    setTimeout(() => setCopiedTag(false), 1800)
  }

  const startEditName = () => {
    setNameDraft(profile?.nickname ?? '')
    setNameError(null)
    setEditingName(true)
  }

  const handleSaveName = async () => {
    setSavingName(true)
    setNameError(null)
    const res = await updateNickname(nameDraft)
    setSavingName(false)
    if (!res.ok) {
      setNameError(res.error ?? 'تعذر حفظ الاسم.')
      return
    }
    setEditingName(false)
  }

  const toggleSfx = () => {
    const next = !sfxEnabled
    setSfxEnabled(next)
    persistSfxEnabled(next)
    if (next) playSfx('ui-toggle')
  }

  const toggleFriendAlerts = () => {
    const next = !friendAlertsEnabled
    setFriendAlertsEnabled(next)
    localStorage.setItem('suhba_friend_alerts', String(next))
  }

  const xp = profile?.xp ?? 0
  const xpProgress = Math.min(100, xp % 100)

  const googleAvatarUrl = useMemo(() => {
    const meta = user?.user_metadata as Record<string, unknown> | undefined
    const fromMeta = (meta?.avatar_url ?? meta?.picture) as string | undefined
    if (fromMeta) return fromMeta
    const googleIdentity = user?.identities?.find((i) => i.provider === 'google')
    const idData = googleIdentity?.identity_data as Record<string, unknown> | undefined
    return (idData?.avatar_url ?? idData?.picture) as string | undefined
  }, [user])

  const effectiveAvatar = localAvatarOverride ?? profile?.avatar_id
  const hasCustomAvatarImg = Boolean(
    effectiveAvatar &&
      (effectiveAvatar.startsWith('http') ||
        effectiveAvatar.startsWith('data:image/') ||
        effectiveAvatar.startsWith('blob:'))
  )

  const compressAvatarFile = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onerror = () => reject(new Error('تعذر قراءة الملف.'))
      reader.onload = () => {
        const img = new Image()
        img.onerror = () => reject(new Error('ملف الصورة غير صالح.'))
        img.onload = () => {
          const size = 192
          const canvas = document.createElement('canvas')
          canvas.width = size
          canvas.height = size
          const ctx = canvas.getContext('2d')
          if (!ctx) {
            resolve(String(reader.result))
            return
          }
          const minDim = Math.min(img.width, img.height)
          const sx = (img.width - minDim) / 2
          const sy = (img.height - minDim) / 2
          ctx.drawImage(img, sx, sy, minDim, minDim, 0, 0, size, size)
          resolve(canvas.toDataURL('image/jpeg', 0.82))
        }
        img.src = String(reader.result)
      }
      reader.readAsDataURL(file)
    })

  const handleUploadAvatarFile = async (file: File) => {
    try {
      const dataUrl = await compressAvatarFile(file)
      if (IS_DEBUG || !user) {
        localStorage.setItem('suhba_debug_avatar', dataUrl)
        setLocalAvatarOverride(dataUrl)
        return { ok: true }
      }
      // Try Supabase Storage avatars bucket first; fall back to saving dataUrl in profile
      const ext = file.type === 'image/png' ? 'png' : 'jpg'
      const path = `${user.id}/avatar-${Date.now()}.${ext}`
      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(path, file, { upsert: true })
      if (!uploadError) {
        const { data: pub } = supabase.storage.from('avatars').getPublicUrl(path)
        if (pub?.publicUrl) {
          return await updateAvatar(pub.publicUrl)
        }
      }
      return await updateAvatar(dataUrl)
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'تعذر رفع الصورة.',
      }
    }
  }

  const handleSyncGoogleAvatar = async () => {
    if (!googleAvatarUrl) {
      return { ok: false, error: 'لا توجد صورة شخصية في حساب Google.' }
    }
    if (IS_DEBUG || !user) {
      localStorage.setItem('suhba_debug_avatar', googleAvatarUrl)
      setLocalAvatarOverride(googleAvatarUrl)
      return { ok: true }
    }
    return await updateAvatar(googleAvatarUrl)
  }

  return (
    <div
      className="relative min-h-dvh overflow-x-hidden bg-[#050507] pb-[120px]"
      style={{
        backgroundImage:
          'linear-gradient(180deg, #050507 0%, #08080A 50%, #050507 100%)',
      }}
    >
      {/* Overhead_Spotlight_Group (390x520) */}
      <div className="spotlight-mask pointer-events-none fixed inset-x-0 top-0 mx-auto h-[520px] w-full max-w-[390px] overflow-hidden md:max-w-[680px]">
        <img
          src={spotlightCone}
          alt=""
          className="h-full w-full scale-[1.22] object-cover object-top"
        />
      </div>

      <main className="relative mx-auto flex w-full max-w-[390px] flex-col gap-[14px] px-[20px] pt-[25px] md:max-w-[680px] md:px-[24px]">
        {/* Header_ProfileBar (h-[44px]) */}
        <header className="flex h-[44px] w-full items-center justify-between">
          <h1 className="text-[20px] font-extrabold leading-normal text-white">
            حسابي
          </h1>
          <CashPill />
        </header>

        {/* Card_HeroPlayerIdentity */}
        <section
          className="figma-rim flex w-full flex-col gap-[14px] rounded-[22px] px-[18px] py-[16px] shadow-[0_6px_7px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.22)] backdrop-blur-[11px]"
          style={{
            backgroundImage:
              'linear-gradient(90deg, rgba(245, 158, 11, 0.04) 0%, rgba(245, 158, 11, 0.04) 100%), linear-gradient(90deg, rgba(10, 10, 13, 0.8) 0%, rgba(10, 10, 13, 0.8) 100%)',
          }}
        >
          {/* Horizontal RTL Identity Row */}
          <div className="flex w-full items-center gap-[14px]">
            {/* Avatar_WithEditBadge (68px) */}
            <div className="relative h-[68px] w-[68px] shrink-0 overflow-visible">
              <div
                className="flex h-[68px] w-[68px] items-center justify-center overflow-hidden rounded-full border-[1.5px] border-[#fbbf24a6] shadow-[0_6px_7px_rgba(0,0,0,0.65)]"
                style={{
                  backgroundImage:
                    'linear-gradient(90deg, rgba(245, 158, 11, 0.08) 0%, rgba(245, 158, 11, 0.08) 100%), linear-gradient(90deg, rgba(17, 17, 22, 0.95) 0%, rgba(17, 17, 22, 0.95) 100%)',
                }}
              >
                {hasCustomAvatarImg ? (
                  <img
                    src={effectiveAvatar!}
                    alt={profile?.nickname ?? 'صورة اللاعب'}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <UserRound className="h-[32px] w-[32px] text-[#A1A1AA]" strokeWidth={1.75} />
                )}
              </div>

              <button
                type="button"
                onClick={() => setAvatarModalOpen(true)}
                aria-label="تغيير الصورة الشخصية"
                className="absolute bottom-[-2px] left-[-2px] flex h-[28px] w-[28px] items-center justify-center rounded-full border border-[#f3da99b8] text-[#f3da99] shadow-[0_3px_8px_rgba(0,0,0,0.8)] transition hover:scale-105"
                style={{
                  backgroundImage:
                    'linear-gradient(180deg, rgba(56, 43, 20, 0.96) 0%, rgba(20, 18, 13, 0.98) 100%)',
                }}
              >
                <Camera className="h-[14px] w-[14px]" strokeWidth={1.75} />
              </button>
            </div>

            {/* Right-aligned Username + Pen + Tag Pill */}
            <div className="flex min-w-0 flex-1 flex-col items-start gap-[8px]">
              {authLoading && !profile ? (
                <div className="flex flex-col items-start gap-[8px]">
                  <div className="h-[22px] w-[124px] animate-pulse rounded-full bg-white/10" />
                  <div className="h-[20px] w-[96px] animate-pulse rounded-full bg-white/[0.06]" />
                </div>
              ) : editingName ? (
                <div className="w-full space-y-1.5">
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      maxLength={16}
                      value={nameDraft}
                      onChange={(e) => setNameDraft(e.target.value)}
                      className="min-w-0 flex-1 rounded-xl border border-[#FBBF24]/50 bg-[#08080C] px-2.5 py-1.5 text-right text-sm text-white focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={savingName}
                      onClick={handleSaveName}
                      className="btn-gold-3d shrink-0 px-2.5 py-1.5 text-xs"
                    >
                      {savingName ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : 'حفظ'}
                    </button>
                    <button
                      type="button"
                      disabled={savingName}
                      onClick={() => {
                        setEditingName(false)
                        setNameError(null)
                      }}
                      className="shrink-0 rounded-full border border-white/15 bg-white/[0.06] px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-white/12"
                    >
                      إلغاء
                    </button>
                  </div>
                  {nameError && <p className="text-[11px] text-rose-400">{nameError}</p>}
                </div>
              ) : (
                <div className="flex max-w-full items-center gap-[8px] overflow-visible">
                  <h2 className="truncate text-[18px] font-extrabold leading-normal text-white">
                    {profile?.nickname ?? 'ضيف صُحْبَة'}
                  </h2>
                  <button
                    type="button"
                    onClick={startEditName}
                    aria-label="تعديل الاسم"
                    className="flex h-[28px] w-[28px] shrink-0 items-center justify-center rounded-full border border-[#f3da994d] bg-white/[0.06] text-[#f3da99] shadow-[0_2px_6px_rgba(0,0,0,0.5)] transition hover:border-[#f3da998c] hover:bg-white/[0.12]"
                  >
                    <Pencil className="h-[13px] w-[13px]" strokeWidth={1.75} />
                  </button>
                </div>
              )}

              {/* Pill_CopyFriendID */}
              {!(authLoading && !profile && !IS_DEBUG) && (
                <button
                  type="button"
                  onClick={handleCopyTag}
                  className="tabular-nums inline-flex items-center justify-center gap-[6px] rounded-full border border-[#ffffff24] bg-[#ffffff0d] px-[10px] py-[4px] transition hover:border-white/30"
                >
                  <span dir="ltr" className="text-[10.5px] font-semibold leading-normal text-[#d4d4d8]">
                    {profile?.tag ?? '#SUH-0000'}
                  </span>
                  <span className="text-[9.5px] text-[#71717a]">•</span>
                  {copiedTag ? (
                    <span className="inline-flex items-center gap-1 text-[9.5px] font-semibold text-emerald-400">
                      <Check className="h-3 w-3" />
                      تم
                    </span>
                  ) : (
                    <span className="text-[9.5px] font-semibold leading-normal text-[#fbbf24]">
                      نسخ
                    </span>
                  )}
                </button>
              )}
            </div>
          </div>

          {/* Player_LevelAndXP */}
          <div className="flex w-full flex-col gap-[8px]">
            <div className="flex w-full items-center justify-between">
              <span className="tabular-nums inline-flex items-center justify-center rounded-full border border-[#fef08ab3] bg-gradient-to-b from-[#fde047] to-[#f59e0b] px-[10px] py-[3px] text-[10px] font-extrabold leading-normal text-[#050507] shadow-[inset_0_1px_1px_rgba(255,255,255,0.5)]">
                المستوى {profile?.level ?? 1}
              </span>
              <span dir="ltr" className="tabular-nums text-[10.5px] font-semibold leading-normal text-[#a1a1aa]">
                {xpProgress} / 100 XP
              </span>
            </div>

            <div className="h-[7px] w-full overflow-hidden rounded-full bg-[#ffffff14]">
              <div
                className="h-full rounded-full bg-gradient-to-l from-[#fde047] to-[#d97706] shadow-[inset_0_1px_1px_rgba(255,255,255,0.5)]"
                style={{ width: `${xpProgress}%` }}
              />
            </div>
          </div>
        </section>

        {/* Row_PlayerStats_3Col */}
        <div className="grid w-full grid-cols-3 gap-[7px] text-center">
          <div
            className="figma-rim flex flex-col items-center justify-center gap-[4px] rounded-[18px] px-[10px] py-[12px] shadow-[0_6px_7px_rgba(0,0,0,0.65)] backdrop-blur-[9px]"
            style={{
              backgroundImage:
                'linear-gradient(90deg, rgba(34, 211, 238, 0.05) 0%, rgba(34, 211, 238, 0.05) 100%), linear-gradient(90deg, rgba(10, 10, 13, 0.8) 0%, rgba(10, 10, 13, 0.8) 100%)',
            }}
          >
            <Gamepad2 className="h-[16px] w-[16px] text-cyan-400" />
            <p className="tabular-nums text-[16px] font-extrabold leading-normal text-white">
              {profile?.games_played ?? 0}
            </p>
            <p className="text-[10px] font-medium leading-normal text-[#a1a1aa]">
              المباريات
            </p>
          </div>

          <div
            className="figma-rim flex flex-col items-center justify-center gap-[4px] rounded-[18px] px-[10px] py-[12px] shadow-[0_6px_7px_rgba(0,0,0,0.65)] backdrop-blur-[9px]"
            style={{
              backgroundImage:
                'linear-gradient(90deg, rgba(245, 158, 11, 0.05) 0%, rgba(245, 158, 11, 0.05) 100%), linear-gradient(90deg, rgba(10, 10, 13, 0.8) 0%, rgba(10, 10, 13, 0.8) 100%)',
            }}
          >
            <Trophy className="h-[16px] w-[16px] text-[#FBBF24]" />
            <p className="tabular-nums text-[16px] font-extrabold leading-normal text-white">
              {profile?.wins ?? 0}
            </p>
            <p className="text-[10px] font-medium leading-normal text-[#a1a1aa]">
              الانتصارات
            </p>
          </div>

          <div
            className="figma-rim flex flex-col items-center justify-center gap-[4px] rounded-[18px] px-[10px] py-[12px] shadow-[0_6px_7px_rgba(0,0,0,0.65)] backdrop-blur-[9px]"
            style={{
              backgroundImage:
                'linear-gradient(90deg, rgba(239, 68, 68, 0.05) 0%, rgba(239, 68, 68, 0.05) 100%), linear-gradient(90deg, rgba(10, 10, 13, 0.8) 0%, rgba(10, 10, 13, 0.8) 100%)',
            }}
          >
            <Heart className="h-[16px] w-[16px] text-rose-400" />
            <p className="truncate text-[13px] font-extrabold leading-[22px] text-white">
              {getArabicGameName(profile?.favorite_game)}
            </p>
            <p className="text-[10px] font-medium leading-normal text-[#a1a1aa]">
              المفضلة
            </p>
          </div>
        </div>

        {/* Row_ConnectedAccounts */}
        <button
          type="button"
          onClick={() => setLinkingOpen(true)}
          className="figma-rim flex h-[54px] w-full items-center justify-between rounded-[16px] px-[14px] text-right shadow-[0_6px_7px_rgba(0,0,0,0.65)] backdrop-blur-[9px] transition hover:brightness-110"
          style={{
            backgroundImage:
              'linear-gradient(90deg, rgba(34, 211, 238, 0.04) 0%, rgba(34, 211, 238, 0.04) 100%), linear-gradient(90deg, rgba(10, 10, 13, 0.8) 0%, rgba(10, 10, 13, 0.8) 100%)',
          }}
        >
          <div className="flex items-center gap-[11px]">
            <span className="flex h-[36px] w-[36px] shrink-0 items-center justify-center rounded-[10px] border border-cyan-400/35 bg-cyan-500/12 text-cyan-300">
              <ShieldCheck className="h-[18px] w-[18px]" />
            </span>
            <span className="text-[13px] font-bold leading-normal text-white">
              الحسابات المرتبطة
            </span>
          </div>

          <div className="flex items-center gap-[6px]">
            <span
              className={`inline-flex items-center gap-[4px] rounded-full border px-[9px] py-[3.5px] text-[10px] font-extrabold ${
                isGoogleLinked
                  ? 'border-[#ffffff59] bg-[#ffffff1f] text-[#f4f4f5]'
                  : 'border-white/20 bg-white/[0.06] text-slate-300'
              }`}
            >
              <span>G</span>
              {isGoogleLinked && <span className="text-[9px] text-[#34d399]">✓</span>}
            </span>
            <span className="inline-flex items-center rounded-full border border-[#60a5fa38] bg-[#3b82f61c] px-[9px] py-[3.5px] text-[10px] font-extrabold text-[#93c5fd] opacity-55">
              f
            </span>
            <span className="text-[16px] font-bold leading-normal text-[#a1a1aa]">‹</span>
          </div>
        </button>

        {/* Row_MyInventory */}
        <button
          type="button"
          onClick={() => setInventoryOpen(true)}
          className="figma-rim flex h-[54px] w-full items-center justify-between rounded-[16px] px-[14px] text-right shadow-[0_6px_7px_rgba(0,0,0,0.65)] backdrop-blur-[9px] transition hover:brightness-110"
          style={{
            backgroundImage:
              'linear-gradient(90deg, rgba(139, 92, 246, 0.05) 0%, rgba(139, 92, 246, 0.05) 100%), linear-gradient(90deg, rgba(10, 10, 13, 0.8) 0%, rgba(10, 10, 13, 0.8) 100%)',
          }}
        >
          <div className="flex items-center gap-[11px]">
            <span className="flex h-[36px] w-[36px] shrink-0 items-center justify-center rounded-[10px] border border-[#a78bfa66] bg-[#8b5cf629] text-[14px] font-bold text-[#fde047]">
              ✦
            </span>
            <span className="text-[13px] font-bold leading-normal text-white">
              مقتنياتي وتخصيص الحساب
            </span>
          </div>
          <span className="text-[16px] font-bold leading-normal text-[#a1a1aa]">‹</span>
        </button>

        {/* Section_OnlineFriends */}
        <section className="flex w-full flex-col gap-[12px]">
          {/* Header_OnlineFriends (strictly single-line, zero wrapping) */}
          <div className="flex w-full items-center justify-between gap-[4px]">
            <div className="flex items-center gap-[5px] whitespace-nowrap">
              <h2 className="text-[13px] font-extrabold leading-normal text-white">
                الأصدقاء المتصلون
              </h2>
              <span className="tabular-nums rounded-full border border-[#10b98173] bg-[#10b9812e] px-[7px] py-[2px] text-[9.5px] font-bold leading-normal text-[#34d399]">
                {onlineFriends.length}
              </span>
              <button
                type="button"
                onClick={() => setAddFriendOpen(true)}
                className="tabular-nums whitespace-nowrap rounded-full border border-[#ef444466] bg-[#ef444429] px-[7px] py-[3px] text-[8.5px] font-semibold leading-normal text-[#fca5a5]"
              >
                طلبات الصداقة ({incoming.length})
              </button>
            </div>

            <Link
              to={withDebug('/friends')}
              className="tabular-nums inline-flex shrink-0 items-center gap-[3px] whitespace-nowrap text-[#fbbf24] hover:underline"
            >
              <span className="text-[10.5px] font-semibold leading-normal">
                عرض الكل ({friends.length})
              </span>
              <span className="text-[13px] font-bold leading-normal">‹</span>
            </Link>
          </div>

          {/* List_OnlineFriends */}
          {onlineFriends.length === 0 ? (
            <div
              className="figma-rim rounded-[16px] px-[16px] py-[12px] text-center text-[11px] text-[#a1a1aa] shadow-[0_6px_7px_rgba(0,0,0,0.65)]"
              style={{
                backgroundImage:
                  'linear-gradient(90deg, rgba(255, 255, 255, 0.03) 0%, rgba(255, 255, 255, 0.03) 100%), linear-gradient(90deg, rgba(10, 10, 13, 0.8) 0%, rgba(10, 10, 13, 0.8) 100%)',
              }}
            >
              لا يوجد أصدقاء متصلون حالياً.
            </div>
          ) : (
            <div className="flex flex-col gap-[10px]">
              {onlineFriends.slice(0, 3).map((f) => (
                <Link
                  key={f.friendshipId}
                  to="/friends"
                  className="figma-rim flex w-full items-center justify-between rounded-[16px] px-[16px] py-[10px] shadow-[0_6px_7px_rgba(0,0,0,0.65)] backdrop-blur-[9px] transition hover:brightness-110"
                  style={{
                    backgroundImage:
                      'linear-gradient(90deg, rgba(255, 255, 255, 0.03) 0%, rgba(255, 255, 255, 0.03) 100%), linear-gradient(90deg, rgba(10, 10, 13, 0.8) 0%, rgba(10, 10, 13, 0.8) 100%)',
                  }}
                >
                  <div className="flex items-center gap-[10px]">
                    <Avatar avatarId={f.profile.avatar_id} size="sm" online />
                    <div className="flex flex-col gap-[3px]">
                      <p className="text-[12.5px] font-bold leading-normal text-white">
                        {f.profile.nickname}
                      </p>
                      <p className="text-[10px] font-normal leading-normal text-[#6ee7b7]">
                        متصل الآن
                      </p>
                    </div>
                  </div>
                  <span className="flex h-[30px] w-[30px] items-center justify-center rounded-full border border-[#ffffff29] bg-[#ffffff0d] text-[15px] font-bold text-[#d4d4d8]">
                    ‹
                  </span>
                </Link>
              ))}
            </div>
          )}

          {/* Btn_AddFriend_Stroke */}
          <button
            type="button"
            onClick={() => setAddFriendOpen(true)}
            className="flex h-[46px] w-full items-center justify-center rounded-[16px] border-[1.5px] border-dashed border-[#fbbf247a] bg-[#0a0a0d73] px-[16px] text-[12px] font-bold leading-normal text-[#fcd34d] transition hover:bg-[#fbbf2414]"
          >
            + إضافة صديق
          </button>
        </section>

        {/* Card_QuickToggles */}
        <section
          className="figma-rim flex w-full flex-col rounded-[18px] px-[16px] py-[2px] shadow-[0_6px_7px_rgba(0,0,0,0.65)] backdrop-blur-[9px]"
          style={{
            backgroundImage:
              'linear-gradient(90deg, rgba(255, 255, 255, 0.03) 0%, rgba(255, 255, 255, 0.03) 100%), linear-gradient(90deg, rgba(10, 10, 13, 0.8) 0%, rgba(10, 10, 13, 0.8) 100%)',
          }}
        >
          <div className="flex h-[46px] w-full items-center justify-between">
            <span className="text-[12px] font-medium leading-normal text-[#e4e4e7]">
              المؤثرات الصوتية
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={sfxEnabled}
              onClick={toggleSfx}
              className={`relative h-[22px] w-[38px] rounded-full transition ${
                sfxEnabled ? 'bg-emerald-500' : 'bg-white/15'
              }`}
            >
              <span
                className={`absolute top-[2px] h-[18px] w-[18px] rounded-full bg-white transition ${
                  sfxEnabled ? 'left-[2px]' : 'right-[2px]'
                }`}
              />
            </button>
          </div>

          <div className="h-px w-full bg-[#ffffff14]" />

          <div className="flex h-[46px] w-full items-center justify-between">
            <span className="text-[12px] font-medium leading-normal text-[#e4e4e7]">
              إشعارات الأصدقاء
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={friendAlertsEnabled}
              onClick={toggleFriendAlerts}
              className={`relative h-[22px] w-[38px] rounded-full transition ${
                friendAlertsEnabled ? 'bg-emerald-500' : 'bg-white/15'
              }`}
            >
              <span
                className={`absolute top-[2px] h-[18px] w-[18px] rounded-full bg-white transition ${
                  friendAlertsEnabled ? 'left-[2px]' : 'right-[2px]'
                }`}
              />
            </button>
          </div>
        </section>

        {/* Browser Push Notifications Card */}
        <section
          className="figma-rim flex w-full flex-col gap-[10px] rounded-[18px] px-[16px] py-[12px] shadow-[0_6px_7px_rgba(0,0,0,0.65)] backdrop-blur-[9px]"
          style={{
            backgroundImage:
              'linear-gradient(90deg, rgba(255, 255, 255, 0.03) 0%, rgba(255, 255, 255, 0.03) 100%), linear-gradient(90deg, rgba(10, 10, 13, 0.8) 0%, rgba(10, 10, 13, 0.8) 100%)',
          }}
        >
          <div className="flex items-center justify-between gap-[8px]">
            <div className="flex items-center gap-[9px]">
              <span className="flex h-[32px] w-[32px] shrink-0 items-center justify-center rounded-[9px] border border-[#f3da994d] bg-[#f59e0b1a] text-[#fde047]">
                <Bell className="h-[15px] w-[15px]" />
              </span>
              <div>
                <h3 className="text-[12.5px] font-bold leading-tight text-white">
                  إشعارات المتصفح
                </h3>
                <p className="mt-[2px] text-[10px] text-[#a1a1aa]">
                  تنبيهات فورية للطلبات ودعوات اللعب
                </p>
              </div>
            </div>

            {push.permission === 'granted' || push.isSubscribed ? (
              <span className="rounded-full border border-[#34d39966] bg-[#10b98124] px-[10px] py-[4px] text-[10px] font-bold text-[#6ee7b7]">
                مفعّلة
              </span>
            ) : push.permission === 'denied' ? (
              <span className="rounded-full border border-rose-500/40 bg-rose-500/15 px-[9px] py-[4px] text-[9.5px] font-semibold text-rose-300">
                محظورة
              </span>
            ) : !push.requiresIosStandalone && (push.supported || IS_DEBUG) ? (
              <button
                type="button"
                disabled={push.busy}
                onClick={() => void push.enablePush()}
                className="btn-gold-3d shrink-0 px-[12px] py-[6px] text-[10.5px] font-extrabold disabled:opacity-60"
              >
                {push.busy ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  'تفعيل إشعارات المتصفح'
                )}
              </button>
            ) : null}
          </div>

          {push.requiresIosStandalone && (
            <p className="rounded-[12px] border border-[#f59e0b40] bg-[#f59e0b14] px-[10px] py-[8px] text-[10.5px] leading-relaxed text-[#fde68a]">
              على iPhone، أضف صُحْبَة للشاشة الرئيسية أولاً لتفعيل الإشعارات
            </p>
          )}

          {push.permission === 'denied' && (
            <p className="text-[10.5px] text-rose-300/90">
              تم الحظر من إعدادات المتصفح — يمكنك السماح بالإشعارات من أيقونة القفل في شريط العنوان.
            </p>
          )}

          {push.error && (
            <p className="text-[10.5px] text-rose-400">{push.error}</p>
          )}

          {(push.permission === 'granted' || push.isSubscribed || IS_DEBUG) && (
            <div className="mt-[2px] flex flex-col border-t border-[#ffffff14] pt-[6px]">
              {(
                [
                  { key: 'notifyFriendRequests', label: 'طلبات الصداقة' },
                  { key: 'notifyGameInvites', label: 'دعوات اللعب' },
                  { key: 'notifyPromotions', label: 'العروض والتحديثات' },
                ] as const
              ).map((item, idx) => {
                const checked = push.prefs[item.key]
                return (
                  <div key={item.key}>
                    {idx > 0 && <div className="h-px w-full bg-[#ffffff10]" />}
                    <div className="flex h-[40px] w-full items-center justify-between">
                      <span className="text-[11.5px] font-medium text-[#e4e4e7]">
                        {item.label}
                      </span>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={checked}
                        aria-label={item.label}
                        onClick={() => void push.updatePreference(item.key, !checked)}
                        className={`relative h-[22px] w-[38px] rounded-full transition ${
                          checked ? 'bg-emerald-500' : 'bg-white/15'
                        }`}
                      >
                        <span
                          className={`absolute top-[2px] h-[18px] w-[18px] rounded-full bg-white transition ${
                            checked ? 'left-[2px]' : 'right-[2px]'
                          }`}
                        />
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          {IS_DEBUG && (
            <button
              type="button"
              onClick={() => void push.sendDebugTestNotification()}
              className="mt-[2px] flex h-[36px] w-full items-center justify-center rounded-full border border-[#fbbf2459] bg-[#f59e0b1a] text-[11px] font-bold text-[#fde047] transition hover:bg-[#f59e0b26]"
            >
              اختبار الإشعار
            </button>
          )}
        </section>

        {/* Install App Button (hidden when already in standalone mode) */}
        {!isStandalone && (canPromptInstall || isIosSafari) && (
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={async () => {
                if (canPromptInstall) {
                  await triggerInstall()
                } else {
                  setIosInstallHint((prev) => !prev)
                }
              }}
              className="figma-rim-gold flex h-[46px] w-full items-center justify-center gap-[8px] rounded-[16px] bg-[#f59e0b1a] text-[12px] font-bold leading-normal text-[#fde047] transition hover:bg-[#f59e0b26]"
            >
              <Download className="h-[15px] w-[15px]" />
              <span>تثبيت التطبيق</span>
            </button>
            {iosInstallHint && (
              <p className="text-center text-[11px] text-[#a1a1aa]">
                على iOS: اضغط زر المشاركة ثم اختر «إضافة إلى الشاشة الرئيسية»
              </p>
            )}
          </div>
        )}

        {/* Sign Out Button */}
        <button
          type="button"
          onClick={async () => {
            await signOut()
            navigate('/')
          }}
          className="flex h-[46px] w-full items-center justify-center gap-[8px] rounded-[16px] border border-[#ef444459] bg-[#ef44441a] text-[12px] font-bold leading-normal text-[#fca5a5] transition hover:bg-[#ef44442b]"
        >
          <LogOut className="h-[15px] w-[15px]" />
          <span>تسجيل الخروج</span>
        </button>
      </main>

      <AddFriendModal
        open={addFriendOpen}
        onClose={() => setAddFriendOpen(false)}
        incomingRequests={incoming}
        onChanged={refreshFriends}
      />

      <AccountLinkingModal
        open={linkingOpen}
        onClose={() => setLinkingOpen(false)}
      />

      <ChangeAvatarModal
        open={avatarModalOpen}
        isGoogleLinked={isGoogleLinked}
        hasGoogleAvatar={Boolean(googleAvatarUrl)}
        onClose={() => setAvatarModalOpen(false)}
        onUploadFile={handleUploadAvatarFile}
        onSyncGoogle={handleSyncGoogleAvatar}
        onOpenAccountLinking={() => setLinkingOpen(true)}
      />

      <Modal
        open={inventoryOpen}
        onClose={() => setInventoryOpen(false)}
        title="مقتنياتي وتخصيص الحساب"
      >
        <p className="text-xs leading-relaxed text-slate-300">
          سيتم فتح تخصيص الإطارات والأفاتار فور افتتاح المتجر في التحديث القادم.
        </p>
      </Modal>
    </div>
  )
}
