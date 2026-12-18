import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Check,
  Copy,
  Link2,
  Loader2,
  Lock,
  LogOut,
  Pencil,
  UserPlus,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { AccountLinkingModal } from '../components/AccountLinkingModal'
import { AddFriendModal } from '../components/AddFriendModal'
import { Avatar } from '../components/Avatar'
import { CashPill } from '../components/CashPill'
import { GlassCard } from '../components/GlassCard'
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

  const [sfxEnabled, setSfxEnabled] = useState<boolean>(() => {
    return localStorage.getItem('suhba_sfx') !== 'false'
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

  const xp = profile?.xp ?? 0
  const xpProgress = Math.min(100, xp % 100)

  return (
    <div className="relative min-h-dvh pb-28">
      <div className="pointer-events-none fixed inset-x-0 top-0 h-64 ambient-gold" />

      <main className="relative mx-auto max-w-md space-y-4 px-4 pt-6">
        <header className="flex items-center justify-between">
          <h1 className="text-xl font-bold text-white">حسابي</h1>
          <CashPill />
        </header>

        {/* Hero Identity Card */}
        <GlassCard accent="gold" className="space-y-4">
          <div className="flex items-center gap-3.5">
            <Avatar avatarId={profile?.avatar_id} size="lg" online={Boolean(user)} />

            <div className="min-w-0 flex-1">
              {editingName ? (
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      maxLength={16}
                      value={nameDraft}
                      onChange={(e) => setNameDraft(e.target.value)}
                      className="w-full rounded-xl border border-[#E5C158]/50 bg-[#08080C] px-3 py-1.5 text-sm text-white focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={savingName}
                      onClick={handleSaveName}
                      className="btn-gold-3d px-3 py-1.5 text-xs"
                    >
                      {savingName ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : 'حفظ'}
                    </button>
                  </div>
                  {nameError && <p className="text-[11px] text-rose-400">{nameError}</p>}
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <p className="truncate text-base font-bold text-white">
                    {profile?.nickname ?? 'ضيف صُحْبَة'}
                  </p>
                  <button
                    type="button"
                    onClick={startEditName}
                    aria-label="تعديل الاسم"
                    className="rounded-lg p-1 text-slate-400 transition hover:bg-white/10 hover:text-white"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={handleCopyTag}
                className="tabular-nums mt-1.5 inline-flex items-center gap-1.5 rounded-full border border-[#E5C158]/25 bg-[#E5C158]/10 px-2.5 py-0.5 text-xs font-semibold text-[#E5C158] transition hover:bg-[#E5C158]/20"
              >
                <span>{profile?.tag ?? '#SUH-0000'}</span>
                <span>•</span>
                {copiedTag ? (
                  <>
                    <Check className="h-3 w-3 text-emerald-400" />
                    <span className="text-emerald-300">تم</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    <span>نسخ</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Level & XP Bar */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="tabular-nums font-bold text-white">
                المستوى {profile?.level ?? 1}
              </span>
              <span className="tabular-nums text-slate-400">{xpProgress} / 100 XP</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-l from-[#E5C158] to-[#C89B2B]"
                style={{ width: `${xpProgress}%` }}
              />
            </div>
          </div>
        </GlassCard>

        {/* 3-Column Stats Bento */}
        <div className="grid grid-cols-3 gap-2.5 text-center">
          <GlassCard className="p-3.5">
            <p className="tabular-nums text-lg font-bold text-white">
              {profile?.games_played ?? 0}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-400">المباريات</p>
          </GlassCard>
          <GlassCard className="p-3.5">
            <p className="tabular-nums text-lg font-bold text-emerald-400">
              {profile?.wins ?? 0}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-400">الانتصارات</p>
          </GlassCard>
          <GlassCard className="p-3.5">
            <p className="truncate text-xs font-bold text-[#E5C158]">
              {getArabicGameName(profile?.favorite_game)}
            </p>
            <p className="mt-1.5 text-[11px] text-slate-400">اللعبة المفضلة</p>
          </GlassCard>
        </div>

        {/* Friends Preview */}
        <GlassCard className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-white">الأصدقاء المتصلون</h2>
              <button
                type="button"
                onClick={() => setAddFriendOpen(true)}
                className="tabular-nums rounded-full border border-[#E5C158]/30 bg-[#E5C158]/10 px-2 py-0.5 text-[10px] font-semibold text-[#E5C158]"
              >
                طلبات الصداقة ({incoming.length})
              </button>
            </div>
            <Link to="/friends" className="text-xs font-semibold text-[#E5C158] hover:underline">
              عرض الكل
            </Link>
          </div>

          {onlineFriends.length === 0 ? (
            <p className="text-xs text-slate-400">لا يوجد أصدقاء متصلون حالياً.</p>
          ) : (
            <div className="flex gap-3 overflow-x-auto pb-1">
              {onlineFriends.slice(0, 6).map((f) => (
                <Link
                  key={f.friendshipId}
                  to="/friends"
                  className="flex shrink-0 flex-col items-center gap-1"
                >
                  <Avatar avatarId={f.profile.avatar_id} size="sm" online />
                  <span className="max-w-[56px] truncate text-[11px] text-slate-300">
                    {f.profile.nickname}
                  </span>
                </Link>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={() => setAddFriendOpen(true)}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-white/20 py-2.5 text-xs font-semibold text-slate-300 transition hover:border-[#E5C158]/50 hover:text-[#E5C158]"
          >
            <UserPlus className="h-4 w-4" />
            <span>+ إضافة صديق</span>
          </button>
        </GlassCard>

        {/* Connected Accounts & SFX */}
        <GlassCard className="space-y-3">
          <button
            type="button"
            onClick={() => setLinkingOpen(true)}
            className="flex w-full items-center justify-between rounded-xl border border-white/8 bg-[#08080C] px-3.5 py-3 text-right transition hover:border-white/20"
          >
            <div className="flex items-center gap-2.5">
              <Link2 className="h-4 w-4 text-[#E5C158]" />
              <div>
                <p className="text-xs font-bold text-white">الحسابات المرتبطة</p>
                <p className="text-[11px] text-slate-400">
                  {isGoogleLinked ? 'مرتبط بحساب Google' : 'حساب ضيف — اربط حسابك لحفظ التقدم'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-white">
                Google
              </span>
              <span className="inline-flex items-center gap-0.5 rounded-full bg-white/5 px-2 py-0.5 text-[10px] text-slate-400 opacity-55">
                <Lock className="h-2.5 w-2.5" />
                قريباً
              </span>
            </div>
          </button>

          <div className="flex items-center justify-between rounded-xl border border-white/8 bg-[#08080C] px-3.5 py-3">
            <div className="flex items-center gap-2.5">
              {sfxEnabled ? (
                <Volume2 className="h-4 w-4 text-emerald-400" />
              ) : (
                <VolumeX className="h-4 w-4 text-slate-500" />
              )}
              <span className="text-xs font-bold text-white">المؤثرات الصوتية (SFX)</span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={sfxEnabled}
              onClick={toggleSfx}
              className={`relative h-6 w-11 rounded-full transition ${
                sfxEnabled ? 'bg-emerald-500/80' : 'bg-white/15'
              }`}
            >
              <span
                className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition ${
                  sfxEnabled ? 'left-0.5' : 'right-0.5'
                }`}
              />
            </button>
          </div>
        </GlassCard>

        {/* Sign Out */}
        <button
          type="button"
          onClick={signOut}
          className="flex w-full items-center justify-center gap-2 rounded-2xl border border-rose-500/30 bg-rose-500/10 py-3.5 text-xs font-bold text-rose-300 transition hover:bg-rose-500/20"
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
    </div>
  )
}
