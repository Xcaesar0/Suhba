import { useCallback, useEffect, useState } from 'react'
import { Route, Routes, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { BottomNav } from './components/BottomNav'
import { IncomingGameInviteModal } from './components/IncomingGameInviteModal'
import { PwaInstallPrompt } from './components/PwaInstallPrompt'
import { WelcomeNicknameModal } from './components/WelcomeNicknameModal'
import { AuthProvider, useAuth } from './context/AuthContext'
import { PresenceProvider } from './context/PresenceContext'
import { IS_DEBUG, withDebug } from './lib/debugMode'
import {
  createDebugIncomingInvite,
  fetchGameInviteById,
  fetchLatestPendingGameInvite,
  respondToGameInvite,
  type IncomingGameInvite,
} from './lib/gameInvitesApi'
import { joinRoomByCode } from './lib/roomActions'
import { supabase } from './lib/supabase'
import { CoupMatchPage } from './pages/CoupMatchPage'
import { FriendsPage } from './pages/FriendsPage'
import { GamesPage } from './pages/GamesPage'
import { HitlerMatchPage } from './pages/HitlerMatchPage'
import { HomePage } from './pages/HomePage'
import { LobbyPage } from './pages/LobbyPage'
import { ProfilePage } from './pages/ProfilePage'
import { SecretHitlerMatchPage } from './pages/SecretHitlerMatchPage'
import { ShopPage } from './pages/ShopPage'

function AppShell() {
  const { pathname } = useLocation()
  const [searchParams, setSearchParams] = useSearchParams()
  const navigate = useNavigate()
  const { user } = useAuth()

  const hideBottomNav =
    pathname.startsWith('/game/') || pathname.startsWith('/lobby/')

  const [incomingInvite, setIncomingInvite] = useState<IncomingGameInvite | null>(null)
  const [inviteBusy, setInviteBusy] = useState(false)
  const [inviteToast, setInviteToast] = useState<string | null>(null)

  const showInviteToast = useCallback((msg: string) => {
    setInviteToast(msg)
    window.setTimeout(() => setInviteToast(null), 2600)
  }, [])

  const loadInvite = useCallback(async () => {
    if (IS_DEBUG || !user || hideBottomNav) return
    const latest = await fetchLatestPendingGameInvite(user.id)
    setIncomingInvite(latest)
  }, [hideBottomNav, user])

  // Handle Service Worker NOTIFICATION_CLICK fallback messages
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return
    const onSwMessage = (event: MessageEvent) => {
      if (event.data?.type === 'NOTIFICATION_CLICK' && typeof event.data?.url === 'string') {
        try {
          const parsed = new URL(event.data.url, window.location.origin)
          navigate(parsed.pathname + parsed.search)
        } catch {
          // ignore malformed url
        }
      }
    }
    navigator.serviceWorker.addEventListener('message', onSwMessage)
    return () => {
      navigator.serviceWorker.removeEventListener('message', onSwMessage)
    }
  }, [navigate])

  // Handle ?invite=<inviteId> deep-links without auto-joining the lobby
  useEffect(() => {
    const inviteId = searchParams.get('invite')
    if (!inviteId) return

    const roomCode = searchParams.get('room') ?? '964301'
    const cleanParams = () => {
      const next = new URLSearchParams(searchParams)
      next.delete('invite')
      next.delete('room')
      setSearchParams(next, { replace: true })
    }

    if (IS_DEBUG) {
      setIncomingInvite(createDebugIncomingInvite(roomCode))
      cleanParams()
      return
    }

    if (!user) return
    let active = true
    fetchGameInviteById(inviteId).then((found) => {
      if (!active) return
      if (found) {
        setIncomingInvite(found)
      } else {
        showInviteToast('انتهت صلاحية الدعوة')
      }
      cleanParams()
    })

    return () => {
      active = false
    }
  }, [searchParams, setSearchParams, showInviteToast, user])

  useEffect(() => {
    if (IS_DEBUG || !user || hideBottomNav) {
      if (hideBottomNav && !IS_DEBUG) setIncomingInvite(null)
      return
    }

    void loadInvite()

    const channel = supabase
      .channel(`game_invites:${user.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'game_invites',
          filter: `receiver_id=eq.${user.id}`,
        },
        () => {
          void loadInvite()
        }
      )
      .subscribe()

    const onFocus = () => {
      if (document.visibilityState === 'visible') {
        void loadInvite()
      }
    }
    window.addEventListener('focus', onFocus)
    document.addEventListener('visibilitychange', onFocus)

    return () => {
      window.removeEventListener('focus', onFocus)
      document.removeEventListener('visibilitychange', onFocus)
      void supabase.removeChannel(channel)
    }
  }, [hideBottomNav, loadInvite, user])

  const handleAcceptInvite = async (invite: IncomingGameInvite) => {
    setInviteBusy(true)
    if (IS_DEBUG) {
      setIncomingInvite(null)
      setInviteBusy(false)
      navigate(withDebug(`/lobby/${invite.roomCode}`))
      return
    }

    if (user) {
      await respondToGameInvite(invite.id, 'accepted')
      const joined = await joinRoomByCode(user.id, invite.roomCode)
      setIncomingInvite(null)
      setInviteBusy(false)
      if (joined.ok) {
        navigate(`/lobby/${joined.code}`)
      } else {
        showInviteToast(joined.error)
      }
      return
    }
    setIncomingInvite(null)
    setInviteBusy(false)
  }

  const handleDeclineInvite = async (invite: IncomingGameInvite) => {
    if (!IS_DEBUG) {
      await respondToGameInvite(invite.id, 'declined')
    }
    setIncomingInvite(null)
  }

  const handleExpireInvite = async (invite: IncomingGameInvite) => {
    if (!IS_DEBUG) {
      await respondToGameInvite(invite.id, 'expired')
    }
    setIncomingInvite(null)
  }

  return (
    <div className="min-h-dvh bg-[#050507] text-slate-100">
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/games" element={<GamesPage />} />
        <Route path="/shop" element={<ShopPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/friends" element={<FriendsPage />} />
        <Route path="/lobby/:code" element={<LobbyPage />} />
        <Route path="/game/coup/:matchId" element={<CoupMatchPage />} />
        <Route path="/game/hitler/:matchId" element={<HitlerMatchPage />} />
        <Route path="/game/secret-hitler/:matchId" element={<SecretHitlerMatchPage />} />
      </Routes>

      {inviteToast && (
        <div className="fixed top-[24px] left-1/2 z-[80] -translate-x-1/2 rounded-full border border-[#fde68a66] bg-[#0d0d12f0] px-[16px] py-[8px] text-xs font-bold text-[#fde68a] shadow-lg backdrop-blur-md">
          {inviteToast}
        </div>
      )}

      {IS_DEBUG && !hideBottomNav && (
        <button
          type="button"
          onClick={() => setIncomingInvite(createDebugIncomingInvite())}
          className="fixed bottom-[98px] left-[16px] z-40 rounded-full border border-[#fbbf2466] bg-[#14110ad9] px-3 py-1.5 text-[10.5px] font-bold text-[#fde047] shadow-lg backdrop-blur-md transition hover:brightness-110"
        >
          محاكاة دعوة لعبة
        </button>
      )}

      <IncomingGameInviteModal
        invite={incomingInvite}
        busy={inviteBusy}
        onAccept={handleAcceptInvite}
        onDecline={handleDeclineInvite}
        onExpire={handleExpireInvite}
      />

      {!IS_DEBUG && <WelcomeNicknameModal />}
      {!hideBottomNav && <PwaInstallPrompt />}
      {!hideBottomNav && <BottomNav />}
    </div>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <PresenceProvider>
        <AppShell />
      </PresenceProvider>
    </AuthProvider>
  )
}
