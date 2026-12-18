import { Route, Routes, useLocation } from 'react-router-dom'
import { BottomNav } from './components/BottomNav'
import { WelcomeNicknameModal } from './components/WelcomeNicknameModal'
import { AuthProvider } from './context/AuthContext'
import { PresenceProvider } from './context/PresenceContext'
import { CoupMatchPage } from './pages/CoupMatchPage'
import { CoupPreviewPage } from './pages/CoupPreviewPage'
import { FriendsPage } from './pages/FriendsPage'
import { GamesPage } from './pages/GamesPage'
import { HitlerMatchPage } from './pages/HitlerMatchPage'
import { HomePage } from './pages/HomePage'
import { LobbyPage } from './pages/LobbyPage'
import { PreviewHubPage } from './pages/PreviewHubPage'
import { ProfilePage } from './pages/ProfilePage'
import { ShopPage } from './pages/ShopPage'

function AppShell() {
  const { pathname } = useLocation()
  const isPreviewRoute = pathname.startsWith('/preview')
  const hideBottomNav =
    pathname.startsWith('/game/') ||
    pathname.startsWith('/lobby/') ||
    isPreviewRoute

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
        <Route path="/preview" element={<PreviewHubPage />} />
        <Route path="/preview/coup" element={<CoupPreviewPage />} />
      </Routes>
      {!isPreviewRoute && <WelcomeNicknameModal />}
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
