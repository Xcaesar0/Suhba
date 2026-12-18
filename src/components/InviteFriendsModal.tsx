import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Loader2, Search, UserRound, X } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { usePresence } from '../context/PresenceContext'
import { IS_DEBUG } from '../lib/debugMode'
import { fetchFriendsAndRequests } from '../lib/friendsApi'
import {
  DEBUG_MOCK_INVITE_FRIENDS,
  fetchPendingSentInviteReceiverIds,
  sendGameInvite,
  type InviteableFriend,
} from '../lib/gameInvitesApi'

interface InviteFriendsModalProps {
  open: boolean
  roomId: string
  roomCode: string
  gameType: 'coup' | 'hitler'
  roomPlayerIds: string[]
  onClose: () => void
  onInvited?: (nickname: string) => void
}

export function InviteFriendsModal({
  open,
  roomId,
  roomCode,
  gameType,
  roomPlayerIds,
  onClose,
  onInvited,
}: InviteFriendsModalProps) {
  const { user } = useAuth()
  const { onlinePlayerIds } = usePresence()

  const [loading, setLoading] = useState(false)
  const [friends, setFriends] = useState<InviteableFriend[]>([])
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<'online' | 'all'>('online')
  const [sentIds, setSentIds] = useState<string[]>([])
  const [sendingId, setSendingId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const prevRoomIdsRef = useRef<Set<string>>(new Set())

  const onlineSet = useMemo(() => new Set(onlinePlayerIds), [onlinePlayerIds])
  const roomSet = useMemo(() => new Set(roomPlayerIds), [roomPlayerIds])

  // Clear sent-invite state immediately when a player leaves the room
  useEffect(() => {
    const prev = prevRoomIdsRef.current
    const leftIds: string[] = []
    for (const id of prev) {
      if (!roomSet.has(id)) leftIds.push(id)
    }
    prevRoomIdsRef.current = new Set(roomSet)

    if (leftIds.length > 0) {
      const leftSet = new Set(leftIds)
      setSentIds((cur) => cur.filter((id) => !leftSet.has(id)))
      setFriends((cur) =>
        cur.map((f) =>
          leftSet.has(f.id)
            ? { ...f, inThisRoom: false, alreadyInvited: false }
            : f
        )
      )
    }
  }, [roomSet])

  useEffect(() => {
    if (!open) return
    setError(null)

    if (IS_DEBUG) {
      setFriends(
        DEBUG_MOCK_INVITE_FRIENDS.map((f) => ({
          ...f,
          inThisRoom: f.inThisRoom || roomSet.has(f.id),
        }))
      )
      return
    }

    if (!user) {
      setFriends([])
      return
    }

    let active = true
    setLoading(true)
    Promise.all([
      fetchFriendsAndRequests(user.id),
      fetchPendingSentInviteReceiverIds(roomId, user.id),
    ])
      .then(([res, pendingReceiverIds]) => {
        if (!active) return
        setSentIds(pendingReceiverIds.filter((id) => !roomSet.has(id)))
        setFriends(
          res.friends.map((f) => ({
            id: f.profile.id,
            nickname: f.profile.nickname,
            tag: f.profile.tag,
            avatarId: f.profile.avatar_id,
            online: onlineSet.has(f.profile.id),
            inThisRoom: roomSet.has(f.profile.id),
          }))
        )
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [open, user, onlineSet, roomId, roomSet])

  const onlineCount = useMemo(
    () => friends.filter((f) => f.online).length,
    [friends]
  )

  const visibleFriends = useMemo(() => {
    const q = search.trim().toLowerCase()
    return friends.filter((f) => {
      if (filter === 'online' && !f.online) return false
      if (!q) return true
      return (
        f.nickname.toLowerCase().includes(q) ||
        f.tag.toLowerCase().includes(q)
      )
    })
  }, [friends, filter, search])

  const handleInvite = async (friend: InviteableFriend) => {
    if (sendingId || friend.inThisRoom) return
    if (friend.alreadyInvited || sentIds.includes(friend.id)) return

    setError(null)
    if (IS_DEBUG) {
      setSentIds((prev) => [...prev, friend.id])
      onInvited?.(friend.nickname)
      return
    }

    if (!user) return
    setSendingId(friend.id)
    const res = await sendGameInvite({
      roomId,
      roomCode,
      gameType,
      senderId: user.id,
      receiverId: friend.id,
    })
    setSendingId(null)

    if (!res.ok) {
      setError(res.error)
      return
    }
    setSentIds((prev) => [...prev, friend.id])
    onInvited?.(friend.nickname)
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-[#050507]/[0.88] p-4 backdrop-blur-[8px]"
          onClick={onClose}
        >
          {/* Ambient radial light pool */}
          <div
            className="pointer-events-none fixed h-[340px] w-[340px] rounded-full"
            style={{
              background:
                'radial-gradient(circle, rgba(245,158,11,0.14) 0%, rgba(230,194,89,0.04) 60%, transparent 100%)',
            }}
          />

          <motion.div
            dir="rtl"
            role="dialog"
            aria-modal="true"
            aria-label="دعوة أصدقاء"
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.18 }}
            onClick={(e) => e.stopPropagation()}
            className="figma-rim-gold relative flex max-h-[90dvh] w-full max-w-[358px] flex-col gap-[14px] overflow-y-auto rounded-[26px] px-[18px] py-[20px] shadow-[0_20px_44px_rgba(0,0,0,0.9)] md:max-w-[440px]"
            style={{ backgroundColor: '#0E0E13' }}
          >
            {/* 1. Header */}
            <div className="flex w-full items-start justify-between gap-[10px]">
              <div className="flex flex-col gap-[3px]">
                <h2 className="text-[18px] font-bold leading-normal text-white">
                  دعوة أصدقاء
                </h2>
                <p className="text-[11px] font-normal leading-normal text-[#a1a1aa]">
                  اختر من قائمة أصدقائك للانضمام إلى الغرفة
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="إغلاق"
                className="flex size-[32px] shrink-0 items-center justify-center rounded-full border border-white/[0.14] bg-white/[0.06] text-[#d1d5db] transition hover:bg-white/[0.12]"
              >
                <X className="h-[15px] w-[15px]" />
              </button>
            </div>

            {/* 2. Search Bar (44px, r=14px) */}
            <div className="flex h-[44px] w-full shrink-0 items-center gap-[8px] rounded-[14px] border border-white/[0.12] bg-[#050507d9] px-[14px]">
              <Search className="h-[16px] w-[16px] shrink-0 text-[#a1a1aa]" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="ابحث باسم الصديق أو الرمز..."
                aria-label="ابحث باسم الصديق أو الرمز"
                className="w-full bg-transparent text-[12px] font-normal text-white placeholder:text-[#71717a] focus:outline-none"
              />
            </div>

            {/* 3. Filter Pills */}
            <div className="flex w-full items-center gap-[8px]">
              <button
                type="button"
                onClick={() => setFilter('online')}
                className={`tabular-nums rounded-full border px-[12px] py-[6px] text-[11px] leading-normal transition ${
                  filter === 'online'
                    ? 'border-[#f3da9980] bg-[#f59e0b2e] font-bold text-[#fde047]'
                    : 'border-white/[0.12] bg-white/[0.05] font-medium text-[#cbd5e1] hover:bg-white/[0.08]'
                }`}
              >
                المتصلون ({onlineCount})
              </button>
              <button
                type="button"
                onClick={() => setFilter('all')}
                className={`tabular-nums rounded-full border px-[12px] py-[6px] text-[11px] leading-normal transition ${
                  filter === 'all'
                    ? 'border-[#f3da9980] bg-[#f59e0b2e] font-bold text-[#fde047]'
                    : 'border-white/[0.12] bg-white/[0.05] font-medium text-[#cbd5e1] hover:bg-white/[0.08]'
                }`}
              >
                الكل ({friends.length})
              </button>
            </div>

            {/* 4. Friends Invite List */}
            <div className="flex max-h-[270px] flex-col gap-[8px] overflow-y-auto">
              {loading ? (
                <div className="flex h-[120px] items-center justify-center">
                  <Loader2 className="h-5 w-5 animate-spin text-[#FBBF24]" />
                </div>
              ) : visibleFriends.length === 0 ? (
                <div className="flex h-[100px] items-center justify-center rounded-[16px] border border-white/10 bg-white/[0.03] px-4 text-center text-[12px] text-[#9ca3af]">
                  {friends.length === 0
                    ? 'لا يوجد أصدقاء في قائمتك بعد.'
                    : 'لا يوجد أصدقاء مطابقون للبحث.'}
                </div>
              ) : (
                visibleFriends.map((f) => {
                  const isInRoom = Boolean(f.inThisRoom || roomSet.has(f.id))
                  const isSent = Boolean(f.alreadyInvited || sentIds.includes(f.id))
                  const isBusy = sendingId === f.id

                  const statusLabel = isInRoom
                    ? 'داخل الغرفة'
                    : f.inAnotherRoom
                      ? 'في غرفة أخرى'
                      : f.online
                        ? 'متصل الآن'
                        : 'غير متصل'

                  const dotColor = isInRoom
                    ? 'bg-[#71717a]'
                    : f.inAnotherRoom
                      ? 'bg-[#f59e0b]'
                      : f.online
                        ? 'bg-[#10b981]'
                        : 'bg-[#71717a]'

                  const statusTextColor = isInRoom
                    ? 'text-[#71717a]'
                    : f.inAnotherRoom
                      ? 'text-[#fcd34d]'
                      : f.online
                        ? 'text-[#34d399]'
                        : 'text-[#71717a]'

                  return (
                    <div
                      key={f.id}
                      className={`figma-rim relative flex h-[58px] shrink-0 items-center justify-between gap-[10px] rounded-[16px] px-[12px] py-[9px] ${
                        isInRoom ? 'bg-white/[0.025] opacity-75' : 'bg-white/[0.045]'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-[10px]">
                        <div className="relative h-[36px] w-[36px] shrink-0 overflow-visible">
                          <div className="flex h-[36px] w-[36px] items-center justify-center overflow-hidden rounded-full border border-white/15 bg-gradient-to-b from-[#1e1e26] to-[#0c0c10] text-[#a1a1aa]">
                            <UserRound className="h-[18px] w-[18px]" strokeWidth={1.75} />
                          </div>
                          <span
                            className={`absolute bottom-0 left-0 h-[10px] w-[10px] rounded-full border-2 border-[#0E0E13] ${dotColor}`}
                          />
                        </div>

                        <div className="min-w-0">
                          <p className="truncate text-[13px] font-bold leading-tight text-white">
                            {f.nickname}
                          </p>
                          <p className={`mt-[2px] text-[10.5px] leading-tight ${statusTextColor}`}>
                            {statusLabel}
                          </p>
                        </div>
                      </div>

                      {isInRoom ? (
                        <span className="shrink-0 rounded-full border border-white/10 bg-white/[0.05] px-[13px] py-[6px] text-[11px] font-medium text-[#7f848f]">
                          في الغرفة
                        </span>
                      ) : isSent ? (
                        <span className="shrink-0 rounded-full border border-[#34d39973] bg-[#10b98129] px-[13px] py-[6px] text-[11px] font-bold text-[#6ee7b7]">
                          تم الإرسال ✓
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleInvite(f)}
                          className="btn-gold-3d shrink-0 px-[15px] py-[6px] text-[11px] font-extrabold leading-normal disabled:opacity-60"
                        >
                          {isBusy ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            'دعوة'
                          )}
                        </button>
                      )}
                    </div>
                  )
                })
              )}
            </div>

            {error && (
              <p className="text-center text-[11px] font-medium text-rose-400">
                {error}
              </p>
            )}

            {/* 5. Footer Done Button */}
            <button
              type="button"
              onClick={onClose}
              className="flex h-[46px] w-full shrink-0 items-center justify-center rounded-full border border-white/[0.14] bg-white/[0.055] text-[14px] font-bold text-[#e2e8f0] transition hover:bg-white/[0.1]"
            >
              تم
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
