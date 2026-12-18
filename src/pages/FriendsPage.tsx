import { useCallback, useEffect, useMemo, useState } from 'react'
import { ArrowRight, Search, UserPlus, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import { AddFriendModal } from '../components/AddFriendModal'
import { Avatar } from '../components/Avatar'
import { FriendProfileModal } from '../components/FriendProfileModal'
import { GlassCard } from '../components/GlassCard'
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

  return (
    <div className="relative min-h-dvh pb-28">
      <main className="mx-auto max-w-md space-y-4 px-4 pt-6">
        <header className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Link
              to="/profile"
              aria-label="العودة"
              className="rounded-xl border border-white/10 bg-[#0D0D12] p-2 text-slate-300 hover:text-white"
            >
              <ArrowRight className="h-4 w-4" />
            </Link>
            <h1 className="text-xl font-bold text-white">الأصدقاء</h1>
          </div>

          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="btn-gold-3d inline-flex items-center gap-1.5 px-3.5 py-2 text-xs"
          >
            <UserPlus className="h-3.5 w-3.5" />
            <span>إضافة صديق</span>
            {incoming.length > 0 && (
              <span className="tabular-nums rounded-full bg-black/25 px-1.5 py-0.5 text-[10px] font-bold">
                {incoming.length}
              </span>
            )}
          </button>
        </header>

        {/* Search */}
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ابحث بالاسم أو #SUH-XXXX..."
            className="w-full rounded-2xl border border-white/10 bg-[#0D0D12] py-2.5 pr-10 pl-4 text-sm text-white placeholder:text-slate-500 focus:border-[#E5C158]/50 focus:outline-none"
          />
        </div>

        {/* Segmented Tabs */}
        <div className="grid grid-cols-3 gap-1.5 rounded-2xl border border-white/10 bg-[#0D0D12] p-1">
          {(
            [
              { id: 'all', label: 'الكل' },
              { id: 'online', label: 'متصل الآن' },
              { id: 'offline', label: 'غير متصل' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`rounded-xl py-2 text-xs font-semibold transition ${
                tab === item.id
                  ? 'bg-[#E5C158]/15 text-[#E5C158]'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Friends List */}
        {filteredFriends.length === 0 ? (
          <GlassCard className="flex flex-col items-center py-10 text-center">
            <Users className="mb-3 h-8 w-8 text-slate-500" />
            <p className="text-sm font-semibold text-white">لا يوجد أصدقاء مطابقون</p>
            <p className="mt-1 text-xs text-slate-400">
              أضف أصدقاءك عبر وسم <code className="tabular-nums text-[#E5C158]">#SUH-XXXX</code>.
            </p>
          </GlassCard>
        ) : (
          <div className="space-y-2.5">
            {filteredFriends.map((item) => {
              const isOnline = onlineSet.has(item.profile.id)
              return (
                <button
                  key={item.friendshipId}
                  type="button"
                  onClick={() => setSelectedFriend(item)}
                  className="glass-card flex w-full items-center justify-between rounded-2xl p-3.5 text-right transition hover:border-white/20"
                >
                  <div className="flex items-center gap-3">
                    <Avatar
                      avatarId={item.profile.avatar_id}
                      size="md"
                      online={isOnline}
                    />
                    <div>
                      <p className="text-sm font-bold text-white">
                        {item.profile.nickname}
                      </p>
                      <code className="tabular-nums text-xs text-[#E5C158]">
                        {item.profile.tag}
                      </code>
                    </div>
                  </div>
                  <span
                    className={`text-xs font-semibold ${
                      isOnline ? 'text-emerald-400' : 'text-slate-500'
                    }`}
                  >
                    {isOnline ? 'متصل' : 'غير متصل'}
                  </span>
                </button>
              )
            })}
          </div>
        )}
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
