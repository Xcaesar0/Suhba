import { useEffect, useState } from 'react';
import { PrimaryCTA } from './components/PrimaryCTA';
import { BottomNav, type BottomNavTab } from './components/BottomNav';
import { InGameSideMenu } from './components/InGameSideMenu';
import { HoldToViewPill } from './components/HoldToViewPill';
import { Toast } from './components/Toast';
import { AuthModal, type AuthUser } from './components/AuthModal';
import { Home } from './pages/Home';
import { Games } from './pages/Games';
import { SpyGuidebook } from './pages/SpyGuidebook';
import { Lobby, type LobbyRole } from './pages/Lobby';
import { SpyReveal, type SpyRole } from './pages/spy/SpyReveal';
import {
  SpyQuestioning,
  type QuestioningView,
} from './pages/spy/SpyQuestioning';
import { SpyVote, type VoteStateMode } from './pages/spy/SpyVote';
import { SpyGuess, type GuessRoleView } from './pages/spy/SpyGuess';
import { SpyResults, type SpyWinner } from './pages/spy/SpyResults';
import { Profile } from './pages/Profile';
import { Shop } from './pages/Shop';
import { Friends } from './pages/Friends';
import { PublicProfile, type FriendshipState } from './pages/PublicProfile';

const AUTH_STORAGE_KEY = 'suhbav1_auth_user';

function readStoredUser(): AuthUser | null {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthUser;
    if (typeof parsed?.name === 'string' && parsed.name.trim()) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

const NAV_VARIANTS: { tab: BottomNavTab; label: string }[] = [
  { tab: 'play', label: 'Active Tab = Play' },
  { tab: 'games', label: 'Active Tab = Games' },
  { tab: 'shop', label: 'Active Tab = Shop' },
  { tab: 'profile', label: 'Active Tab = Profile' },
];

function ComponentsPreview() {
  const [hostSound, setHostSound] = useState(true);
  const [playerSound, setPlayerSound] = useState(true);

  return (
    <main className="dev-shell dev-shell--wide">
      {/* Prompt 2 Components */}
      <section className="dev-section">
        <h1 className="dev-heading">Toast</h1>
        <div className="dev-row">
          <Toast type="success" message="تم نسخ الرمز" />
        </div>
      </section>

      <section className="dev-section">
        <h2 className="dev-heading">Spy / Hold to View Pill</h2>
        <div className="dev-row">
          <HoldToViewPill state="idle" />
          <HoldToViewPill state="holding" secretWord="محمد صلاح" />
        </div>
      </section>

      <section className="dev-section">
        <h2 className="dev-heading">In-Game Side Menu (Host &amp; Player)</h2>
        <div className="dev-drawers-grid">
          <div>
            <p className="dev-nav-label">Role = Host</p>
            <InGameSideMenu
              role="host"
              embedded
              soundEnabled={hostSound}
              onToggleSound={setHostSound}
            />
          </div>
          <div>
            <p className="dev-nav-label">Role = Player</p>
            <InGameSideMenu
              role="player"
              embedded
              soundEnabled={playerSound}
              onToggleSound={setPlayerSound}
            />
          </div>
        </div>
      </section>

      {/* Prompt 1 Components */}
      <section className="dev-section" style={{ maxWidth: '390px', width: '100%' }}>
        <h2 className="dev-heading">Button / Primary CTA</h2>
        <div className="dev-stack">
          <PrimaryCTA variant="default" label="ابدأ اللعبة" />
          <PrimaryCTA variant="waiting" label="ابدأ اللعبة" />
          <PrimaryCTA variant="ready" label="ابدأ اللعبة" />
        </div>
      </section>

      <section className="dev-section" style={{ maxWidth: '430px', width: '100%' }}>
        <h2 className="dev-heading">Bottom Nav</h2>
        <div className="dev-stack">
          {NAV_VARIANTS.map(({ tab, label }) => (
            <div key={tab} className="dev-nav-frame">
              <p className="dev-nav-label">{label}</p>
              <BottomNav activeTab={tab} fixed={false} showHomeIndicator />
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}

export default function App() {
  const [locationUrl, setLocationUrl] = useState(
    () => `${window.location.pathname}${window.location.search}`,
  );
  const [user, setUser] = useState<AuthUser | null>(() => readStoredUser());
  const [authOpen, setAuthOpen] = useState(false);

  const [pathname, search = ''] = locationUrl.split('?');

  useEffect(() => {
    const onPopState = () =>
      setLocationUrl(`${window.location.pathname}${window.location.search}`);
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = (to: string) => {
    const current = `${window.location.pathname}${window.location.search}`;
    if (current === to) return;
    window.history.pushState({}, '', to);
    setLocationUrl(to);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleNavigateTab = (tab: BottomNavTab) => {
    if (tab === 'play') navigate('/');
    if (tab === 'games') navigate('/games');
    if (tab === 'shop') navigate('/shop');
    if (tab === 'profile') navigate('/profile');
  };

  if (pathname === '/__dev/components') {
    return <ComponentsPreview />;
  }

  const requireAuth = () => {
    if (!user) {
      setAuthOpen(true);
      return false;
    }
    return true;
  };

  const handleSignIn = (nextUser: AuthUser) => {
    setUser(nextUser);
    try {
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(nextUser));
    } catch {
      // ignore storage errors
    }
  };

  const handleSignOut = () => {
    setUser(null);
    try {
      localStorage.removeItem(AUTH_STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
  };

  if (pathname === '/game/spy/reveal') {
    const params = new URLSearchParams(search);
    const role: SpyRole = params.get('role') === 'spy' ? 'spy' : 'citizen';
    const isHost = params.get('host') !== 'false';
    return (
      <SpyReveal
        role={role}
        isHost={isHost}
        onReadyForQuestions={() =>
          navigate(`/game/spy/play?view=asker&host=${isHost ? 'true' : 'false'}`)
        }
        onBackToLobby={() =>
          navigate(`/lobby?role=${isHost ? 'host' : 'player'}`)
        }
        onLeaveRoom={() => navigate('/')}
      />
    );
  }

  if (pathname === '/game/spy/play') {
    const params = new URLSearchParams(search);
    const view: QuestioningView =
      params.get('view') === 'player' ? 'player' : 'asker';
    const isHost = params.get('host') === 'true';
    return (
      <SpyQuestioning
        view={view}
        isHost={isHost}
        onStartVoting={() =>
          navigate(`/game/spy/vote?state=normal&host=${isHost ? 'true' : 'false'}`)
        }
        onBackToLobby={() =>
          navigate(`/lobby?role=${isHost ? 'host' : 'player'}`)
        }
        onLeaveRoom={() => navigate('/')}
      />
    );
  }

  if (pathname === '/game/spy/vote') {
    const params = new URLSearchParams(search);
    const mode: VoteStateMode = params.get('state') === 'tie' ? 'tie' : 'normal';
    const isHost = params.get('host') !== 'false';
    return (
      <SpyVote
        mode={mode}
        isHost={isHost}
        onRevealResults={() =>
          navigate(`/game/spy/guess?role=${isHost ? 'host' : 'player'}`)
        }
        onBackToLobby={() =>
          navigate(`/lobby?role=${isHost ? 'host' : 'player'}`)
        }
        onLeaveRoom={() => navigate('/')}
      />
    );
  }

  if (pathname === '/game/spy/guess') {
    const params = new URLSearchParams(search);
    const roleParam = params.get('role');
    const role: GuessRoleView =
      roleParam === 'spy' ? 'spy' : roleParam === 'player' ? 'player' : 'host';
    return (
      <SpyGuess
        role={role}
        onJudgeCorrect={() =>
          navigate('/game/spy/results?winner=spy&host=true')
        }
        onJudgeWrong={() =>
          navigate('/game/spy/results?winner=citizens&host=true')
        }
        onBackToLobby={() =>
          navigate(`/lobby?role=${role === 'host' ? 'host' : 'player'}`)
        }
        onLeaveRoom={() => navigate('/')}
      />
    );
  }

  if (pathname === '/game/spy/results') {
    const params = new URLSearchParams(search);
    const winner: SpyWinner = params.get('winner') === 'spy' ? 'spy' : 'citizens';
    const isHost = params.get('host') !== 'false';
    return (
      <SpyResults
        winner={winner}
        isHost={isHost}
        onNewRound={() =>
          navigate(`/game/spy/reveal?role=citizen&host=${isHost ? 'true' : 'false'}`)
        }
        onBackToLobby={() =>
          navigate(`/lobby?role=${isHost ? 'host' : 'player'}`)
        }
        onLeaveRoom={() => navigate('/')}
      />
    );
  }

  if (pathname === '/lobby') {
    const params = new URLSearchParams(search);
    const roleParam = params.get('role');
    const role: LobbyRole = roleParam === 'player' ? 'player' : 'host';
    return (
      <Lobby
        role={role}
        onLeave={() => navigate('/')}
        onStartGame={() => navigate('/game/spy/reveal?role=citizen&host=true')}
        onOpenSettings={() => {
          // Game Settings Sheet handled inside Lobby
        }}
        onChangeGame={() => {
          // Game Settings Sheet handled inside Lobby
        }}
        onOpenQR={() => {
          // Room Invite Modal handled inside Lobby
        }}
        onShareRoom={() => {
          // Room Invite Modal handled inside Lobby
        }}
        onInviteFriends={() => {
          // Invite Friends Sheet handled inside Lobby
        }}
      />
    );
  }

  if (pathname === '/games/spy') {
    return (
      <SpyGuidebook
        onBack={() => {
          if (window.history.length > 1) {
            window.history.back();
          } else {
            navigate('/games');
          }
        }}
        onPlayNow={() => navigate('/')}
      />
    );
  }

  if (pathname === '/profile/friends') {
    return (
      <Friends
        onBack={() => navigate('/profile')}
        onOpenPublicProfile={(_userId, state) =>
          navigate(`/profile/public?state=${state}`)
        }
      />
    );
  }

  if (pathname === '/profile/public') {
    const params = new URLSearchParams(search);
    const st = params.get('state');
    const initialState: FriendshipState =
      st === 'sent' ? 'sent' : st === 'friend' ? 'friend' : 'add';
    return (
      <PublicProfile
        initialState={initialState}
        onBack={() => {
          if (window.history.length > 1) {
            window.history.back();
          } else {
            navigate('/profile/friends');
          }
        }}
      />
    );
  }

  if (pathname === '/profile') {
    return (
      <>
        <Profile
          user={user}
          onOpenAuth={() => setAuthOpen(true)}
          onSignOut={handleSignOut}
          onOpenFriends={() => navigate('/profile/friends')}
          onNavigateTab={handleNavigateTab}
        />

        <AuthModal
          open={authOpen}
          onClose={() => setAuthOpen(false)}
          onSignIn={handleSignIn}
        />
      </>
    );
  }

  if (pathname === '/shop') {
    return (
      <Shop
        onBackToPlay={() => navigate('/')}
        onNavigateTab={handleNavigateTab}
      />
    );
  }

  if (pathname === '/games') {
    return (
      <Games
        onOpenGuide={(gameId) => {
          if (gameId === 'spy') navigate('/games/spy');
        }}
        onNavigateTab={handleNavigateTab}
      />
    );
  }

  return (
    <>
      <Home
        username={user?.name ?? 'زائر'}
        onOpenAuth={() => setAuthOpen(true)}
        onOpenNotifications={() => {
          // Notifications trigger stub
        }}
        onOpenGuide={(gameId) => {
          if (gameId === 'spy') navigate('/games/spy');
        }}
        onScanQR={() => {
          // QR scanner trigger stub
        }}
        onJoinRoom={() => {
          if (requireAuth()) {
            navigate('/lobby?role=player');
          }
        }}
        onCreateRoom={() => {
          if (requireAuth()) {
            navigate('/lobby?role=host');
          }
        }}
        onNavigateTab={handleNavigateTab}
      />

      <AuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        onSignIn={handleSignIn}
      />
    </>
  );
}
