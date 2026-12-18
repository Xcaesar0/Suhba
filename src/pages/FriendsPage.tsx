import { useCallback, useEffect, useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, Search, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import { AddFriendModal } from '../components/AddFriendModal'
import { Avatar } from '../components/Avatar'
import { FriendProfileModal } from '../components/FriendProfileModal'
import { useAuth } from '../context/AuthContext'
import { usePresence } from '../context/PresenceContext'
import {
  fetchFriendsAndRequests,
  type FriendRecord,
  type PendingRequestRecord,
} from '../lib/friendsApi'

type FilterTab = 'all' | 'online' | 'offline'

export function FriendsPage() {
  const { user } = useAuth()
  const { onlinePlayerIds } = usePresence()
  const [friends, setFriends] = useState<FriendRecord[]>([])
  const [incoming, setIncoming] = useState<PendingRequestRecord[]>([])
  const [search, setSearch] = useState('')
  const [tab, setTab] = useState<FilterTab>('all')
  const [addOpen, setAddOpen] = useState(false)
  const [selectedFriend, setSelectedFriend] = useState<FriendRecord | null>(null)

  const loadData = useCallback(async () => {
    if (!user) return
    const res = await fetchFriendsAndRequests(user.id)
    setFriends(res.friends)
    setIncoming(res.incomingRequests)
  }, [user])

  useEffect(() => {
    loadData()
  }, [loadData])

  const onlineSet = useMemo(() => new Set(onlinePlayerIds), [onlinePlayerIds])

  const counts = useMemo(() => {
    let online = 0
    for (const f of friends) {
      if (onlineSet.has(f.profile.id)) online += 1
    }
    return {
      all: friends.length,
      online,
      offline: friends.length - online,
    }
  }, [friends, onlineSet])

  const filteredFriends = useMemo(() => {
    const q = search.trim().toLowerCase()
    return friends.filter((item) => {
      const isOnline = onlineSet.has(item.profile.id)
      if (tab === 'online' && !isOnline) return false
      if (tab === 'offline' && isOnline) return false
      if (!q) return true
      return (
        item.profile.nickname.toLowerCase().includes(q) ||
        item.profile.tag.toLowerCase().includes(q)
      )
    })
  }, [friends, onlineSet, search, tab])

  const onlineList = useMemo(
    () => filteredFriends.filter((f) => onlineSet.has(f.profile.id)),
    [filteredFriends, onlineSet]
  )
  const offlineList = useMemo(
    () => filteredFriends.filter((f) => !onlineSet.has(f.profile.id)),
    [filteredFriends, onlineSet]
  )

  return (
    <div className="relative min-h-dvh bg-[#050507] pb-28">
      <div className="pointer-events-none fixed inset-x-0 top-0 mx-auto h-[420px] max-w-[430px] spotlight-white" />

      <main className="relative mx-auto max-w-[430px] space-y-3.5 px-4 pt-6">
        {/* Header */}
        <header className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Link
              to="/profile"
              aria-label="العودة"
              className="flex h-[34px] w-[34px] items-center justify-center rounded-full border border-white/20 bg-[#0A0A0D]/80 text-white transition hover:border-white/40"
            >
              <ChevronRight className="h-4 w-4" />
            </Link>
            <h1 className="text-xl font-extrabold text-white">الأصدقاء</h1>
            <span className="tabular-nums rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 text-[11px] font-semibold text-slate-300">
              {counts.all}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="tabular-nums inline-flex items-center gap-1.5 rounded-full border border-[#F59E0B]/45 bg-[#F59E0B]/10 px-3 py-1 text-xs font-bold text-[#FCD34D] transition hover:bg-[#F59E0B]/20"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-[#FBBF24]" />
            <span>طلبات ({incoming.length})</span>
          </button>
        </header>

        {/* Search Pill */}
        <div className="relative flex h-[46px] items-center rounded-full border border-white/25 bg-[#0A0A0D]/80 px-4">
          <Search className="h-4 w-4 shrink-0 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ابحث بالاسم أو الرمز #SUH..."
            className="w-full bg-transparent px-3 text-xs text-white placeholder:text-[#71717A] focus:outline-none"
          />
        </div>

        {/* Filter Chips */}
        <div className="flex items-center gap-2">
          {(
            [
              { id: 'all', label: `الكل (${counts.all})` },
              { id: 'online', label: `متصل الآن (${counts.online})` },
              { id: 'offline', label: `غير متصل (${counts.offline})` },
            ] as const
          ).map((item) => {
            const isActive = tab === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={
                  isActive
                    ? 'btn-gold-3d tabular-nums px-3.5 py-1.5 text-[11px]'
                    : 'tabular-nums rounded-full border border-white/20 bg-[#0A0A0D]/80 px-3.5 py-1.5 text-[11px] font-medium text-slate-300 transition hover:border-white/40'
                }
              >
                {item.label}
              </button>
            )
          })}
        </div>

        {/* Friends Sections */}
        {filteredFriends.length === 0 ? (
          <div className="rounded-[24px] border border-white/15 bg-[#0B0B10]/90 px-6 py-10 text-center">
            <Users className="mx-auto mb-3 h-8 w-8 text-slate-500" />
            <p className="text-sm font-bold text-white">لا يوجد أصدقاء مطابقون</p>
            <p className="mt-1 text-xs text-slate-400">
              أضف أصدقاءك عبر وسم{' '}
              <code dir="ltr" className="tabular-nums text-[#FBBF24]">#SUH-XXXX</code>
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {onlineList.length > 0 && (
              <div className="space-y-2">
                <p className="tabular-nums text-xs font-bold text-emerald-400">
                  متصل الآن • {onlineList.length}
                </p>
                {onlineList.map((item) => (
                  <button
                    key={item.friendshipId}
                    type="button"
                    onClick={() => setSelectedFriend(item)}
                    className="flex w-full items-center justify-between rounded-2xl border border-white/15 bg-[#0B0B10]/90 px-3.5 py-3 text-right transition hover:border-white/30"
                  >
                    <div className="flex items-center gap-3">
                      <Avatar avatarId={item.profile.avatar_id} size="md" online />
                      <div>
                        <p className="text-sm font-bold text-white">
                          {item.profile.nickname}
                        </p>
                        <p className="text-[11px] font-medium text-emerald-400">
                          متصل الآن
                        </p>
                      </div>
                    </div>
                    <span className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/5 text-slate-300">
                      <ChevronLeft className="h-4 w-4" />
                    </span>
                  </button>
                ))}
              </div>
            )}

            {offlineList.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-bold text-slate-400">غير متصل</p>
                {offlineList.map((item) => (
                  <button
                    key={item.friendshipId}
                    type="button"
                    onClick={() => setSelectedFriend(item)}
                    className="flex w-full items-center justify-between rounded-2xl border border-white/15 bg-[#0B0B10]/90 px-3.5 py-3 text-right transition hover:border-white/30"
                  >
                    <div className="flex items-center gap-3">
                      <Avatar
                        avatarId={item.profile.avatar_id}
                        size="md"
                        online={false}
                      />
                      <div>
                        <p className="text-sm font-bold text-white">
                          {item.profile.nickname}
                        </p>
                        <code className="tabular-nums text-[11px] text-slate-400">
                          {item.profile.tag}
                        </code>
                      </div>
                    </div>
                    <span className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/5 text-slate-300">
                      <ChevronLeft className="h-4 w-4" />
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Bottom Add Friend Button */}
        <button
          type="button"
          onClick={() => setAddOpen(true)}
          className="w-full rounded-full border border-[#F59E0B]/65 bg-[#0A0A0D]/90 py-3.5 text-sm font-bold text-[#FDE68A] transition hover:bg-[#F59E0B]/10"
        >
          + إضافة صديق
        </button>
      </main>

      <AddFriendModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        incomingRequests={incoming}
        onChanged={loadData}
      />

      <FriendProfileModal
        friend={selectedFriend}
        online={selectedFriend ? onlineSet.has(selectedFriend.profile.id) : false}
        onClose={() => setSelectedFriend(null)}
        onRemoved={loadData}
      />
    </div>
  )
}
