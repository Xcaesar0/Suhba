import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import { IS_DEBUG } from '../lib/debugMode'
import {
  fetchFriendsAndRequests,
  type FriendRecord,
  type PendingRequestRecord,
} from '../lib/friendsApi'
import { supabase } from '../lib/supabase'
import { useAuth } from './AuthContext'

interface PresenceContextValue {
  onlinePlayerIds: string[]
  friends: FriendRecord[]
  incomingRequests: PendingRequestRecord[]
  refreshFriends: () => Promise<void>
}

const PresenceContext = createContext<PresenceContextValue>({
  onlinePlayerIds: [],
  friends: [],
  incomingRequests: [],
  refreshFriends: async () => {},
})

export function PresenceProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const [onlinePlayerIds, setOnlinePlayerIds] = useState<string[]>([])
  const [friends, setFriends] = useState<FriendRecord[]>([])
  const [incomingRequests, setIncomingRequests] = useState<PendingRequestRecord[]>([])

  const refreshFriends = useCallback(async () => {
    if (IS_DEBUG || !user?.id) {
      setFriends([])
      setIncomingRequests([])
      return
    }
    const res = await fetchFriendsAndRequests(user.id)
    setFriends(res.friends)
    setIncomingRequests(res.incomingRequests)
  }, [user?.id])

  useEffect(() => {
    if (IS_DEBUG || !user) {
      setOnlinePlayerIds([])
      setFriends([])
      setIncomingRequests([])
      return
    }

    const userId = user.id
    void refreshFriends()

    const presenceChannel = supabase.channel('suhba:presence', {
      config: { presence: { key: userId } },
    })

    presenceChannel
      .on('presence', { event: 'sync' }, () => {
        const state = presenceChannel.presenceState()
        setOnlinePlayerIds(Object.keys(state))
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          await presenceChannel.track({ online_at: new Date().toISOString() })
        }
      })

    const friendsChannel = supabase
      .channel(`friendships:${userId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'friendships',
          filter: `addressee_id=eq.${userId}`,
        },
        () => {
          void refreshFriends()
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'friendships',
          filter: `requester_id=eq.${userId}`,
        },
        () => {
          void refreshFriends()
        }
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          void refreshFriends()
        }
      })

    return () => {
      void supabase.removeChannel(presenceChannel)
      void supabase.removeChannel(friendsChannel)
    }
  }, [refreshFriends, user])

  return (
    <PresenceContext.Provider
      value={{
        onlinePlayerIds,
        friends,
        incomingRequests,
        refreshFriends,
      }}
    >
      {children}
    </PresenceContext.Provider>
  )
}

export function usePresence() {
  return useContext(PresenceContext)
}
