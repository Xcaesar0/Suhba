import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Check,
  ChevronLeft,
  Gamepad2,
  Heart,
  Loader2,
  LogOut,
  Pencil,
  ShieldCheck,
  Sparkles,
  Trophy,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { AccountLinkingModal } from '../components/AccountLinkingModal'
import { AddFriendModal } from '../components/AddFriendModal'
import { Avatar } from '../components/Avatar'
import { CashPill } from '../components/CashPill'
import { Modal } from '../components/Modal'
import { useAuth } from '../context/AuthContext'
import { usePresence } from '../context/PresenceContext'
import {
  fetchFriendsAndRequests,
  type FriendRecord,
  type PendingRequestRecord,
} from '../lib/friendsApi'
import { getArabicGameName } from '../lib/gamesCatalog'

export function ProfilePage() {
  const {
    user,
    profile,
    isGoogleLinked,
    updateNickname,
    signOut,
  } = useAuth()
  const { onlinePlayerIds } = usePresence()

  const [editingName, setEditingName] = useState(false)
  const [nameDraft, setNameDraft] = useState('')
  const [savingName, setSavingName] = useState(false)
  const [nameError, setNameError] = useState<string | null>(null)
  const [copiedTag, setCopiedTag] = useState(false)

  const [friends, setFriends] = useState<FriendRecord[]>([])
  const [incoming, setIncoming] = useState<PendingRequestRecord[]>([])
  const [addFriendOpen, setAddFriendOpen] = useState(false)
  const [linkingOpen, setLinkingOpen] = useState(false)
  const [inventoryOpen, setInventoryOpen] = useState(false)

  const [sfxEnabled, setSfxEnabled] = useState<boolean>(() => {
    return localStorage.getItem('suhba_sfx') !== 'false'
  })
  const [friendAlertsEnabled, setFriendAlertsEnabled] = useState<boolean>(() => {
    return localStorage.getItem('suhba_friend_alerts') !== 'false'
  })

  const loadFriends = useCallback(async () => {
    if (!user) return
    const res = await fetchFriendsAndRequests(user.id)
    setFriends(res.friends)
    setIncoming(res.incomingRequests)
  }, [user])

  useEffect(() => {
    loadFriends()
  }, [loadFriends])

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
    localStorage.setItem('suhba_sfx', String(next))
  }

  const toggleFriendAlerts = () => {
    const next = !friendAlertsEnabled
    setFriendAlertsEnabled(next)
    localStorage.setItem('suhba_friend_alerts', String(next))
  }

  const xp = profile?.xp ?? 0
  const xpProgress = Math.min(100, xp % 100)

  return (
    <div className="relative min-h-dvh bg-[#050507] pb-28">
      <div className="pointer-events-none fixed inset-x-0 top-0 mx-auto h-[420px] max-w-[430px] spotlight-white" />

      <main className="relative mx-auto max-w-[430px] space-y-3.5 px-4 pt-6">
        {/* Header */}
        <header className="flex items-center justify-between">
          <h1 className="text-xl font-extrabold text-white">حسابي</h1>
          <CashPill />
        </header>

        {/* Hero Identity Card */}
        <section
          className="rounded-[24px] border border-white/25 p-5 text-center shadow-xl"
          style={{
            backgroundImage:
              'linear-gradient(180deg, rgba(22, 20, 16, 0.92) 0%, rgba(11, 11, 15, 0.95) 100%)',
          }}
        >
          <div className="relative mx-auto inline-flex">
            <div className="rounded-full border-2 border-[#F59E0B]/55 p-[2px]">
              <Avatar avatarId={profile?.avatar_id} size="lg" />
            </div>
            <button
              type="button"
              onClick={startEditName}
              aria-label="تعديل الاسم"
              className="absolute bottom-0 left-0 flex h-6 w-6 items-center justify-center rounded-full border border-[#050507] bg-[#FBBF24] text-[#050507] shadow"
            >
              <Pencil className="h-3 w-3" />
            </button>
          </div>

          {editingName ? (
            <div className="mx-auto mt-3 max-w-xs space-y-1.5">
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  maxLength={16}
                  value={nameDraft}
                  onChange={(e) => setNameDraft(e.target.value)}
                  className="w-full rounded-xl border border-[#FBBF24]/50 bg-[#08080C] px-3 py-1.5 text-center text-sm text-white focus:outline-none"
                />
                <button
                  type="button"
                  disabled={savingName}
                  onClick={handleSaveName}
                  className="btn-gold-3d px-3.5 py-1.5 text-xs"
                >
                  {savingName ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : 'حفظ'}
                </button>
              </div>
              {nameError && <p className="text-[11px] text-rose-400">{nameError}</p>}
            </div>
          ) : (
            <h2 className="mt-3 text-lg font-extrabold text-white">
              {profile?.nickname ?? 'ضيف صُحْبَة'}
            </h2>
          )}

          <button
            type="button"
            onClick={handleCopyTag}
            className="tabular-nums mt-1.5 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-semibold text-slate-200 transition hover:border-white/30"
          >
            <span dir="ltr">{profile?.tag ?? '#SUH-0000'}</span>
            <span className="text-slate-500">•</span>
            {copiedTag ? (
              <span className="inline-flex items-center gap-1 text-emerald-400">
                <Check className="h-3 w-3" />
                تم
              </span>
            ) : (
              <span className="text-[#FBBF24]">نسخ</span>
            )}
          </button>

          {/* Level & XP Bar */}
          <div className="mt-4 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="tabular-nums rounded-full bg-gradient-to-b from-[#FDE047] to-[#F59E0B] px-3 py-0.5 text-[11px] font-extrabold text-[#050507]">
                المستوى {profile?.level ?? 1}
              </span>
              <span dir="ltr" className="tabular-nums text-[11px] text-slate-400">
                {xpProgress} / 100 XP
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-l from-[#FDE047] to-[#F59E0B]"
                style={{ width: `${xpProgress}%` }}
              />
            </div>
          </div>
        </section>

        {/* 3-Column Stats Bento */}
        <div className="grid grid-cols-3 gap-2.5 text-center">
          <div className="rounded-2xl border border-white/15 bg-[#0B0B10]/90 p-3">
            <Gamepad2 className="mx-auto h-4 w-4 text-cyan-400" />
            <p className="tabular-nums mt-1.5 text-base font-extrabold text-white">
              {profile?.games_played ?? 0}
            </p>
            <p className="text-[10px] text-slate-400">المباريات</p>
          </div>

          <div className="rounded-2xl border border-white/15 bg-[#0B0B10]/90 p-3">
            <Trophy className="mx-auto h-4 w-4 text-[#FBBF24]" />
            <p className="tabular-nums mt-1.5 text-base font-extrabold text-white">
              {profile?.wins ?? 0}
            </p>
            <p className="text-[10px] text-slate-400">الانتصارات</p>
          </div>

          <div className="rounded-2xl border border-white/15 bg-[#0B0B10]/90 p-3">
            <Heart className="mx-auto h-4 w-4 text-rose-400" />
            <p className="mt-1.5 truncate text-xs font-extrabold text-white">
              {getArabicGameName(profile?.favorite_game)}
            </p>
            <p className="mt-0.5 text-[10px] text-slate-400">المفضلة</p>
          </div>
        </div>

        {/* Connected Accounts Row */}
        <button
          type="button"
          onClick={() => setLinkingOpen(true)}
          className="flex w-full items-center justify-between rounded-2xl border border-white/15 bg-[#0B0B10]/90 px-4 py-3 text-right transition hover:border-white/30"
        >
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-cyan-400/30 bg-cyan-500/10 text-cyan-300">
              <ShieldCheck className="h-4 w-4" />
            </span>
            <span className="text-xs font-bold text-white">الحسابات المرتبطة</span>
          </div>

          <div className="flex items-center gap-1.5">
            <span
              className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                isGoogleLinked
                  ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                  : 'border-white/15 bg-white/5 text-slate-300'
              }`}
            >
              G {isGoogleLinked ? '✓' : ''}
            </span>
            <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] font-bold text-slate-500">
              f
            </span>
            <ChevronLeft className="h-4 w-4 text-slate-400" />
          </div>
        </button>

        {/* Inventory & Customization Row */}
        <button
          type="button"
          onClick={() => setInventoryOpen(true)}
          className="flex w-full items-center justify-between rounded-2xl border border-white/15 bg-[#0B0B10]/90 px-4 py-3 text-right transition hover:border-white/30"
        >
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-violet-400/30 bg-violet-500/10 text-violet-300">
              <Sparkles className="h-4 w-4" />
            </span>
            <span className="text-xs font-bold text-white">مقتنياتي وتخصيص الحساب</span>
          </div>
          <ChevronLeft className="h-4 w-4 text-slate-400" />
        </button>

        {/* Online Friends Section */}
        <section className="space-y-2.5 pt-1">
          <div className="flex items-center justify-between gap-1.5">
            <div className="flex items-center gap-1.5 whitespace-nowrap">
              <h2 className="text-xs font-extrabold text-white">الأصدقاء المتصلون</h2>
              <span className="tabular-nums rounded-full bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">
                {onlineFriends.length}
              </span>
              <button
                type="button"
                onClick={() => setAddFriendOpen(true)}
                className="tabular-nums rounded-full border border-rose-500/30 bg-rose-500/15 px-2 py-0.5 text-[10px] font-semibold text-rose-200"
              >
                طلبات الصداقة ({incoming.length})
              </button>
            </div>

            <Link
              to="/friends"
              className="tabular-nums inline-flex shrink-0 items-center gap-0.5 whitespace-nowrap text-[11px] font-semibold text-[#FBBF24] hover:underline"
            >
              <span>عرض الكل ({friends.length})</span>
              <ChevronLeft className="h-3.5 w-3.5" />
            </Link>
          </div>

          {onlineFriends.length === 0 ? (
            <div className="rounded-2xl border border-white/10 bg-[#0B0B10]/80 px-4 py-3 text-center text-xs text-slate-400">
              لا يوجد أصدقاء متصلون حالياً.
            </div>
          ) : (
            <div className="space-y-2">
              {onlineFriends.slice(0, 3).map((f) => (
                <Link
                  key={f.friendshipId}
                  to="/friends"
                  className="flex items-center justify-between rounded-2xl border border-white/15 bg-[#0B0B10]/90 px-3.5 py-2.5 transition hover:border-white/30"
                >
                  <div className="flex items-center gap-3">
                    <Avatar avatarId={f.profile.avatar_id} size="sm" online />
                    <div>
                      <p className="text-xs font-bold text-white">{f.profile.nickname}</p>
                      <p className="text-[10px] font-medium text-emerald-400">متصل الآن</p>
                    </div>
                  </div>
                  <ChevronLeft className="h-4 w-4 text-slate-500" />
                </Link>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={() => setAddFriendOpen(true)}
            className="flex w-full items-center justify-center rounded-2xl border border-dashed border-[#F59E0B]/45 bg-[#F59E0B]/5 py-3 text-xs font-bold text-[#FBBF24] transition hover:bg-[#F59E0B]/10"
          >
            + إضافة صديق
          </button>
        </section>

        {/* Toggles Card */}
        <section className="divide-y divide-white/10 rounded-2xl border border-white/15 bg-[#0B0B10]/90 px-4">
          <div className="flex items-center justify-between py-3">
            <span className="text-xs font-bold text-white">المؤثرات الصوتية</span>
            <button
              type="button"
              role="switch"
              aria-checked={sfxEnabled}
              onClick={toggleSfx}
              className={`relative h-6 w-11 rounded-full transition ${
                sfxEnabled ? 'bg-emerald-500' : 'bg-white/15'
              }`}
            >
              <span
                className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition ${
                  sfxEnabled ? 'left-0.5' : 'right-0.5'
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between py-3">
            <span className="text-xs font-bold text-white">إشعارات الأصدقاء</span>
            <button
              type="button"
              role="switch"
              aria-checked={friendAlertsEnabled}
              onClick={toggleFriendAlerts}
              className={`relative h-6 w-11 rounded-full transition ${
                friendAlertsEnabled ? 'bg-emerald-500' : 'bg-white/15'
              }`}
            >
              <span
                className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition ${
                  friendAlertsEnabled ? 'left-0.5' : 'right-0.5'
                }`}
              />
            </button>
          </div>
        </section>

        {/* Sign Out */}
        <button
          type="button"
          onClick={signOut}
          className="flex w-full items-center justify-center gap-2 rounded-2xl border border-rose-500/35 bg-rose-500/10 py-3.5 text-xs font-bold text-rose-300 transition hover:bg-rose-500/20"
        >
          <LogOut className="h-4 w-4" />
          <span>تسجيل الخروج</span>
        </button>
      </main>

      <AddFriendModal
        open={addFriendOpen}
        onClose={() => setAddFriendOpen(false)}
        incomingRequests={incoming}
        onChanged={loadFriends}
      />

      <AccountLinkingModal
        open={linkingOpen}
        onClose={() => setLinkingOpen(false)}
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
