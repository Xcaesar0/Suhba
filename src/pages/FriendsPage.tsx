import { useEffect, useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, Search, Users } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import spotlightCone from '../assets/spotlight-cone.svg'
import { AddFriendModal } from '../components/AddFriendModal'
import { Avatar } from '../components/Avatar'
import { FriendProfileModal } from '../components/FriendProfileModal'
import { usePresence } from '../context/PresenceContext'
import { withDebug } from '../lib/debugMode'
import { type FriendRecord } from '../lib/friendsApi'

type FilterTab = 'all' | 'online' | 'offline'

export function FriendsPage() {
  const { onlinePlayerIds, friends, incomingRequests: incoming, refreshFriends } = usePresence()
  const [searchParams, setSearchParams] = useSearchParams()
  const [search, setSearch] = useState('')
  const [tab, setTab] = useState<FilterTab>('all')
  const [addOpen, setAddOpen] = useState(false)
  const [selectedFriend, setSelectedFriend] = useState<FriendRecord | null>(null)

  useEffect(() => {
    const tabParam = searchParams.get('tab')
    if (tabParam === 'requests' || tabParam === 'notifications') {
      setAddOpen(true)
      const next = new URLSearchParams(searchParams)
      next.delete('tab')
      setSearchParams(next, { replace: true })
      return
    }
    const targetId = searchParams.get('friend')
    if (!targetId) return
    const match = friends.find((f) => f.profile.id === targetId)
    if (match) {
      setSelectedFriend(match)
      const next = new URLSearchParams(searchParams)
      next.delete('friend')
      setSearchParams(next, { replace: true })
    }
  }, [friends, searchParams, setSearchParams])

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
    <div
      className="relative min-h-dvh overflow-x-hidden bg-[#050507] pb-[120px]"
      style={{
        backgroundImage:
          'linear-gradient(180deg, #050507 0%, #08080A 50%, #050507 100%)',
      }}
    >
      {/* Overhead Spotlight */}
      <div className="spotlight-mask pointer-events-none fixed inset-x-0 top-0 mx-auto h-[520px] w-full max-w-[390px] overflow-hidden md:max-w-[680px]">
        <img
          src={spotlightCone}
          alt=""
          className="h-full w-full scale-[1.22] object-cover object-top"
        />
      </div>

      <main className="relative mx-auto flex w-full max-w-[390px] flex-col gap-[14px] px-[16px] pt-[25px] md:max-w-[680px] md:px-[24px]">
        {/* Header */}
        <header className="flex w-full items-center justify-between gap-[8px]">
          <div className="flex items-center gap-[8px]">
            <Link
              to={withDebug('/profile')}
              aria-label="العودة"
              className="figma-rim-pill flex h-[36px] w-[36px] items-center justify-center rounded-full bg-[#0A0A0D]/80 text-white shadow-[0_6px_7px_rgba(0,0,0,0.65)] transition hover:brightness-110"
            >
              <ChevronRight className="h-[16px] w-[16px]" />
            </Link>
            <h1 className="text-[20px] font-bold leading-normal text-white">
              الأصدقاء
            </h1>
            <span className="tabular-nums rounded-full border border-[#ffffff1f] bg-[#ffffff12] px-[9px] py-[3px] text-[12px] font-bold leading-normal text-[#a1a1aa]">
              {counts.all}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="tabular-nums inline-flex items-center gap-[6px] rounded-full border border-[#f59e0b66] bg-[#f59e0b1f] px-[11px] py-[5px] text-[12px] font-bold leading-normal text-[#fde68a] transition hover:bg-[#f59e0b33]"
          >
            <span className="h-[6px] w-[6px] rounded-full bg-[#FBBF24]" />
            <span>طلبات ({incoming.length})</span>
          </button>
        </header>

        {/* Search_Input */}
        <div className="flex h-[44px] w-full items-center rounded-full border border-[#ffffff1a] bg-[#0d0d12d9] px-[14px]">
          <Search className="h-[16px] w-[16px] shrink-0 text-[#71717a]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ابحث بالاسم أو الرمز #SUH..."
            className="w-full bg-transparent px-[10px] text-[12px] font-normal leading-normal text-white placeholder:text-[#71717a] focus:outline-none"
          />
        </div>

        {/* Segmented_Filters */}
        <div className="-my-[6px] flex items-center gap-[8px] py-[6px]">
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
                    ? 'btn-gold-3d tabular-nums px-[12px] py-[7px] text-[12px] leading-normal'
                    : 'tabular-nums rounded-full border border-[#ffffff1a] bg-[#0d0d12d9] px-[12px] py-[7px] text-[12px] font-medium leading-normal text-[#a1a1aa] transition hover:border-white/30'
                }
              >
                {item.label}
              </button>
            )
          })}
        </div>

        {/* Friends Sections */}
        {filteredFriends.length === 0 ? (
          <div className="figma-rim rounded-[22px] bg-[#0d0d12e0] px-[20px] py-[36px] text-center shadow-[0_6px_7px_rgba(0,0,0,0.45)]">
            <Users className="mx-auto mb-[10px] h-[30px] w-[30px] text-[#71717a]" />
            <p className="text-[14px] font-bold text-white">لا يوجد أصدقاء مطابقون</p>
            <p className="mt-[4px] text-[11px] text-[#a1a1aa]">
              أضف أصدقاءك عبر وسم{' '}
              <code dir="ltr" className="tabular-nums text-[#FBBF24]">#SUH-XXXX</code>
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-[12px]">
            {onlineList.length > 0 && (
              <div className="flex flex-col gap-[10px]">
                <p className="tabular-nums text-[12px] font-bold leading-normal text-[#10b981]">
                  متصل الآن • {onlineList.length}
                </p>
                {onlineList.map((item) => (
                  <button
                    key={item.friendshipId}
                    type="button"
                    onClick={() => setSelectedFriend(item)}
                    className="flex h-[62px] w-full items-center justify-between rounded-[16px] border border-[#ffffff1f] bg-[#0d0d12e0] px-[14px] py-[10px] text-right shadow-[0_6px_7px_rgba(0,0,0,0.45)] transition hover:border-white/30"
                  >
                    <div className="flex items-center gap-[12px]">
                      <Avatar avatarId={item.profile.avatar_id} size="md" online />
                      <div className="flex flex-col gap-[3px]">
                        <p className="text-[14px] font-bold leading-normal text-white">
                          {item.profile.nickname}
                        </p>
                        <p className="text-[11px] font-normal leading-normal text-[#6ee7b7]">
                          متصل الآن
                        </p>
                      </div>
                    </div>
                    <span className="flex h-[28px] w-[28px] items-center justify-center rounded-full border border-[#ffffff1f] bg-[#ffffff0a] text-[#a1a1aa]">
                      <ChevronLeft className="h-[14px] w-[14px]" />
                    </span>
                  </button>
                ))}
              </div>
            )}

            {offlineList.length > 0 && (
              <div className="flex flex-col gap-[10px]">
                <p className="text-[12px] font-bold leading-normal text-[#71717a]">
                  غير متصل
                </p>
                {offlineList.map((item) => (
                  <button
                    key={item.friendshipId}
                    type="button"
                    onClick={() => setSelectedFriend(item)}
                    className="flex h-[62px] w-full items-center justify-between rounded-[16px] border border-[#ffffff14] bg-[#0d0d12e0] px-[14px] py-[10px] text-right opacity-75 shadow-[0_6px_7px_rgba(0,0,0,0.45)] transition hover:opacity-100"
                  >
                    <div className="flex items-center gap-[12px]">
                      <Avatar
                        avatarId={item.profile.avatar_id}
                        size="md"
                        online={false}
                      />
                      <div className="flex flex-col gap-[3px]">
                        <p className="text-[14px] font-bold leading-normal text-white">
                          {item.profile.nickname}
                        </p>
                        <code dir="ltr" className="tabular-nums text-[11px] leading-normal text-[#71717a]">
                          {item.profile.tag}
                        </code>
                      </div>
                    </div>
                    <span className="flex h-[28px] w-[28px] items-center justify-center rounded-full border border-[#ffffff1f] bg-[#ffffff0a] text-[#a1a1aa]">
                      <ChevronLeft className="h-[14px] w-[14px]" />
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Bottom Add Friend CTA */}
        <button
          type="button"
          onClick={() => setAddOpen(true)}
          className="flex h-[48px] w-full items-center justify-center rounded-full border border-[#f59e0b80] bg-[#0a0a0d]/90 text-[13px] font-bold leading-normal text-[#fde68a] transition hover:bg-[#f59e0b14]"
        >
          + إضافة صديق
        </button>
      </main>

      <AddFriendModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        incomingRequests={incoming}
        onChanged={refreshFriends}
      />

      <FriendProfileModal
        friend={selectedFriend}
        online={selectedFriend ? onlineSet.has(selectedFriend.profile.id) : false}
        onClose={() => setSelectedFriend(null)}
        onRemoved={refreshFriends}
      />
    </div>
  )
}
