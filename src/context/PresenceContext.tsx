import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from './AuthContext'

interface PresenceContextValue {
  onlinePlayerIds: string[]
}

const PresenceContext = createContext<PresenceContextValue>({
  onlinePlayerIds: [],
})

export function PresenceProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const [onlinePlayerIds, setOnlinePlayerIds] = useState<string[]>([])

  useEffect(() => {
    if (!user) {
      setOnlinePlayerIds([])
      return
    }

    const channel = supabase.channel('suhba:presence', {
      config: { presence: { key: user.id } },
    })

    channel
      .on('presence', { event: 'sync' }, () => {
        const state = channel.presenceState()
        setOnlinePlayerIds(Object.keys(state))
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          await channel.track({ online_at: new Date().toISOString() })
        }
      })

    return () => {
      supabase.removeChannel(channel)
    }
  }, [user])

  return (
    <PresenceContext.Provider value={{ onlinePlayerIds }}>
      {children}
    </PresenceContext.Provider>
  )
}

export function usePresence() {
  return useContext(PresenceContext)
}
