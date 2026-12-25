import { Suspense, lazy, startTransition, useCallback, useEffect, useRef, useState } from 'react';
import { PrimaryCTA } from './components/PrimaryCTA';
import { BottomNav, type BottomNavTab } from './components/BottomNav';
import { InGameSideMenu } from './components/InGameSideMenu';
import { HoldToViewPill } from './components/HoldToViewPill';
import { Toast } from './components/Toast';
import { AuthModal, type AuthUser } from './components/AuthModal';
import {
  LobbyStatusScreen,
  type LobbyStatusMode,
} from './components/lobby/LobbyStatusScreen';
import { IncomingRoomInviteModal } from './components/lobby/IncomingRoomInviteModal';
import {
  fetchUnifiedNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  respondToFriendRequest,
  respondToRoomInvite,
  subscribeToFriendships,
  subscribeToIncomingRoomInvites,
  touchProfileLastSeen,
  type RoomInviteRecord,
  type UnifiedNotificationItem,
} from './lib/social';
import { Home, type HomeNotificationItem } from './pages/Home';
import { Games } from './pages/Games';
import { Shop } from './pages/Shop';
import { Profile } from './pages/Profile';
import type { LobbyRole } from './pages/Lobby';
import type { SpyRole } from './pages/spy/SpyReveal';
import type { QuestioningView } from './pages/spy/SpyQuestioning';
import type { VoteStateMode } from './pages/spy/SpyVote';
import type { GuessRoleView } from './pages/spy/SpyGuess';
import type { SpyWinner } from './pages/spy/SpyResults';
import type { FriendshipState } from './pages/PublicProfile';
import { supabase, isSupabaseConfigured } from './lib/supabase';
import { AUTH_STORAGE_KEY, signOut as supabaseSignOut } from './lib/auth';
import { initPwaInstallListeners } from './hooks/usePwaInstall';
import { initFeedbackListeners, playCue } from './lib/feedback';
import { isNotifInvitesEnabled } from './lib/preferences';
import {
  showBrowserNotification,
  unsubscribeFromWebPush,
} from './lib/notifications';
import {
  createRoom,
  joinRoomByCode,
  normalizeRoomCode,
  type RoomPlayerRecord,
  type RoomRecord,
} from './lib/rooms';

const LiveRoomRoute = lazy(() =>
  import('./components/LiveRoomRoute').then((m) => ({ default: m.LiveRoomRoute })),
);
const QrScannerModal = lazy(() =>
  import('./components/QrScannerModal').then((m) => ({ default: m.QrScannerModal })),
);
const SpyGuidebook = lazy(() =>
  import('./pages/SpyGuidebook').then((m) => ({ default: m.SpyGuidebook })),
);
const CoupGuidebook = lazy(() =>
  import('./pages/CoupGuidebook').then((m) => ({ default: m.CoupGuidebook })),
);
const SecretHitlerGuidebook = lazy(() =>
  import('./pages/SecretHitlerGuidebook').then((m) => ({
    default: m.SecretHitlerGuidebook,
  })),
);
const Lobby = lazy(() =>
  import('./pages/Lobby').then((m) => ({ default: m.Lobby })),
);
const SpyReveal = lazy(() =>
  import('./pages/spy/SpyReveal').then((m) => ({ default: m.SpyReveal })),
);
const SpyQuestioning = lazy(() =>
  import('./pages/spy/SpyQuestioning').then((m) => ({ default: m.SpyQuestioning })),
);
const SpyVote = lazy(() =>
  import('./pages/spy/SpyVote').then((m) => ({ default: m.SpyVote })),
);
const SpyGuess = lazy(() =>
  import('./pages/spy/SpyGuess').then((m) => ({ default: m.SpyGuess })),
);
const SpyVoteResult = lazy(() =>
  import('./pages/spy/SpyVoteResult').then((m) => ({ default: m.SpyVoteResult })),
);
const SpyResults = lazy(() =>
  import('./pages/spy/SpyResults').then((m) => ({ default: m.SpyResults })),
);
const Friends = lazy(() =>
  import('./pages/Friends').then((m) => ({ default: m.Friends })),
);
const PublicProfile = lazy(() =>
  import('./pages/PublicProfile').then((m) => ({ default: m.PublicProfile })),
);
const Notifications = lazy(() =>
  import('./pages/Notifications').then((m) => ({ default: m.Notifications })),
);
const CoupDevPreview = lazy(() =>
  import('./pages/coup/CoupDevPreview').then((m) => ({ default: m.CoupDevPreview })),
);
const SecretHitlerDevPreview = lazy(() =>
  import('./pages/secret-hitler/SecretHitlerDevPreview').then((m) => ({
    default: m.SecretHitlerDevPreview,
  })),
);

const RouteFallback = (
  <div style={{ minHeight: '100dvh', backgroundColor: '#000000' }} />
);

const KICKED_TOAST_KEY = 'suhbav1_kicked_toast';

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
  const [qrOpen, setQrOpen] = useState(false);
  const [globalToast, setGlobalToast] = useState<string | null>(null);
  const [globalToastType, setGlobalToastType] = useState<'error' | 'success'>('error');
  const [roomActionPending, setRoomActionPending] = useState(false);
  const [roomActionState, setRoomActionState] = useState<{
    mode: 'creating' | 'joining';
    code?: string;
  } | null>(null);
  const [roomHandoff, setRoomHandoff] = useState<{
    code: string;
    room: RoomRecord;
    players: RoomPlayerRecord[];
  } | null>(null);
  const [incomingInvite, setIncomingInvite] = useState<{
    invite: RoomInviteRecord;
    inviterName: string;
    inviterAvatarUrl: string | null;
  } | null>(null);
  const [acceptingInvite, setAcceptingInvite] = useState(false);
  const [homeNotifications, setHomeNotifications] = useState<HomeNotificationItem[]>([]);
  const [notificationsLoading, setNotificationsLoading] = useState(false);
  const roomActionSeqRef = useRef(0);

  useEffect(() => {
    const cleanPwa = initPwaInstallListeners(() => {
      setGlobalToastType('success');
      setGlobalToast('تم تثبيت تطبيق صحبة بنجاح');
    });
    const cleanFeedback = initFeedbackListeners();
    return () => {
      cleanPwa();
      cleanFeedback();
    };
  }, []);

  // Throttled last_seen_at heartbeat for signed-in non-guest users (mount + visibility visible)
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase || !user?.id || user.mode !== 'google') {
      return;
    }
    const userId = user.id;
    void touchProfileLastSeen(userId);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        void touchProfileLastSeen(userId);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [user?.id, user?.mode]);

  // Global Realtime listener for incoming friend request browser notifications
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase || !user?.id || user.mode !== 'google') {
      return;
    }

    const userId = user.id;
    const channel = supabase
      .channel(`suhbav1_notif_friendships_${userId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'friendships',
          filter: `addressee_id=eq.${userId}`,
        },
        (payload) => {
          const row = payload.new as { status?: string } | null;
          if (row?.status !== 'pending') return;
          if (!isNotifInvitesEnabled()) return;
          void showBrowserNotification('طلب صداقة جديد', {
            body: 'وصلك طلب صداقة جديد في صحبة',
            tag: 'suhbav1-friend-request',
            url: '/profile/friends',
          });
        },
      )
      .subscribe();

    return () => {
      void supabase?.removeChannel(channel);
    };
  }, [user?.id, user?.mode]);

  // Load persistent unified notifications (all room invites + friendships) for Google-verified users
  const refreshHomeNotifications = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase || !user?.id || user.mode !== 'google') {
      setHomeNotifications([]);
      return;
    }
    setNotificationsLoading(true);
    try {
      const items = await fetchUnifiedNotifications(user.id);
      setHomeNotifications(items);
    } finally {
      setNotificationsLoading(false);
    }
  }, [user?.id, user?.mode]);

  const handleMarkNotificationRead = useCallback((item: UnifiedNotificationItem) => {
    setHomeNotifications((prev) =>
      prev.map((n) => (n.id === item.id ? { ...n, isRead: true } : n)),
    );
    void markNotificationRead(item);
  }, []);

  const handleMarkAllNotificationsRead = useCallback(() => {
    if (!user?.id) return;
    setHomeNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    void markAllNotificationsRead(user.id, homeNotifications);
  }, [user?.id, homeNotifications]);

  const handleDeclineInviteNotification = useCallback(
    async (item: UnifiedNotificationItem) => {
      await respondToRoomInvite(item.rawId, 'declined');
      void refreshHomeNotifications();
    },
    [refreshHomeNotifications],
  );

  const handleRespondFriendNotification = useCallback(
    async (item: UnifiedNotificationItem, accept: boolean) => {
      const res = await respondToFriendRequest(item.rawId, accept);
      if (!res.ok) {
        setGlobalToastType('error');
        setGlobalToast(res.error || 'تعذر تنفيذ الطلب');
        return;
      }
      void markNotificationRead(item);
      void refreshHomeNotifications();
    },
    [refreshHomeNotifications],
  );

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase || !user?.id || user.mode !== 'google') {
      setHomeNotifications([]);
      return;
    }
    void refreshHomeNotifications();
    const unsubFriends = subscribeToFriendships(user.id, () => {
      void refreshHomeNotifications();
    });
    return () => {
      unsubFriends();
    };
  }, [user?.id, user?.mode, refreshHomeNotifications]);

  // Global Realtime listener for incoming in-app room invites (Google-verified only)
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase || !user?.id || user.mode !== 'google') {
      return;
    }

    const userId = user.id;
    const unsub = subscribeToIncomingRoomInvites(userId, (invite) => {
      void refreshHomeNotifications();
      const currentCode = new URLSearchParams(window.location.search).get('code');
      if (currentCode && normalizeRoomCode(currentCode) === normalizeRoomCode(invite.room_code)) {
        return;
      }

      void (async () => {
        let inviterName = 'صديقك';
        let inviterAvatarUrl: string | null = null;
        const { data: inviter } = await supabase!
          .from('profiles')
          .select('display_name, avatar_url')
          .eq('id', invite.inviter_id)
          .maybeSingle();
        if (inviter) {
          inviterName = (inviter as { display_name?: string }).display_name || 'صديقك';
          inviterAvatarUrl = (inviter as { avatar_url?: string | null }).avatar_url ?? null;
        }
        playCue('join');
        setIncomingInvite({ invite, inviterName, inviterAvatarUrl });
      })();
    });

    return unsub;
  }, [user?.id, user?.mode, refreshHomeNotifications]);
  const [pendingAction, setPendingAction] = useState<
    | { type: 'create'; gameId: string }
    | { type: 'join'; code: string }
    | null
  >(null);

  const [pathname, search = ''] = locationUrl.split('?');

  const navigate = useCallback((to: string, options?: { replace?: boolean }) => {
    const current = `${window.location.pathname}${window.location.search}`;
    if (current === to) return;
    if (options?.replace) {
      window.history.replaceState({}, '', to);
    } else {
      window.history.pushState({}, '', to);
    }
    startTransition(() => {
      setLocationUrl(to);
    });
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  // Show one-shot Arabic error toast when redirected after being kicked
  useEffect(() => {
    if (pathname !== '/') return;
    try {
      const msg = sessionStorage.getItem(KICKED_TOAST_KEY);
      if (msg) {
        sessionStorage.removeItem(KICKED_TOAST_KEY);
        setGlobalToastType('error');
        setGlobalToast(msg);
      }
    } catch {
      // ignore storage errors
    }
  }, [pathname]);

  useEffect(() => {
    if (!globalToast) return;
    if (globalToastType === 'error') {
      playCue('error');
    }
    const t = setTimeout(() => setGlobalToast(null), 3000);
    return () => clearTimeout(t);
  }, [globalToast, globalToastType]);

  useEffect(() => {
    const onPopState = () => {
      const next = `${window.location.pathname}${window.location.search}`;
      startTransition(() => {
        setLocationUrl(next);
      });
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Sync Supabase auth session into React state & suhbav1_auth_user,
  // hydrating avatarUrl (including null) and display_name from public.profiles
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;

    let active = true;
    let hydrationSeq = 0;

    const mapBaseSupabaseUser = (u: {
      id: string;
      is_anonymous?: boolean;
      email?: string | null;
      user_metadata?: Record<string, unknown>;
    }): AuthUser => {
      const meta = u.user_metadata ?? {};
      const name =
        (typeof meta.display_name === 'string' && meta.display_name) ||
        (typeof meta.full_name === 'string' && meta.full_name) ||
        (typeof meta.name === 'string' && meta.name) ||
        (u.email ? u.email.split('@')[0] : 'لاعب');
      const avatarUrl =
        (typeof meta.avatar_url === 'string' && meta.avatar_url) ||
        (typeof meta.picture === 'string' && meta.picture) ||
        null;
      return {
        id: u.id,
        name,
        mode: u.is_anonymous ? 'guest' : 'google',
        avatarUrl,
      };
    };

    const persistUser = (nextUser: AuthUser) => {
      setUser(nextUser);
      try {
        localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(nextUser));
      } catch {
        // ignore
      }
    };

    const hydrateSupabaseUser = async (u: {
      id: string;
      is_anonymous?: boolean;
      email?: string | null;
      user_metadata?: Record<string, unknown>;
    }) => {
      const seq = ++hydrationSeq;
      const base = mapBaseSupabaseUser(u);

      try {
        const { data: profile, error } = await supabase!
          .from('profiles')
          .select('display_name, avatar_url')
          .eq('id', u.id)
          .maybeSingle();

        if (!active || seq !== hydrationSeq) return;

        if (!error && profile) {
          const profileName =
            typeof profile.display_name === 'string' && profile.display_name.trim()
              ? profile.display_name.trim()
              : base.name;
          persistUser({
            ...base,
            name: profileName,
            // Treat profiles.avatar_url (including explicit null) as single source of truth
            avatarUrl: profile.avatar_url ?? null,
          });
          return;
        }
      } catch {
        // fall through to base metadata fallback
      }

      if (!active || seq !== hydrationSeq) return;
      persistUser(base);
    };

    void supabase.auth.getSession().then(({ data }) => {
      if (data.session?.user) {
        void hydrateSupabaseUser(data.session.user);
      }
    });

    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') {
        hydrationSeq += 1;
        return;
      }
      if (session?.user) {
        void hydrateSupabaseUser(session.user);
      }
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const executeCreateRoom = useCallback(
    async (activeUser: AuthUser, gameId = 'spy') => {
      if (roomActionPending) return;
      if (!isSupabaseConfigured || !activeUser.id) {
        navigate('/lobby?role=host');
        return;
      }
      const seq = ++roomActionSeqRef.current;
      setRoomActionPending(true);
      setRoomActionState({ mode: 'creating' });
      try {
        const { room, error } = await createRoom(
          { id: activeUser.id, name: activeUser.name, avatarUrl: activeUser.avatarUrl },
          gameId,
        );
        if (roomActionSeqRef.current !== seq) return;
        if (room) {
          let handoffAvatarUrl: string | null = activeUser.avatarUrl ?? null;
          if (supabase) {
            try {
              const { data: profileRow, error: profileErr } = await supabase
                .from('profiles')
                .select('avatar_url')
                .eq('id', activeUser.id)
                .maybeSingle();
              if (!profileErr && profileRow && 'avatar_url' in profileRow) {
                handoffAvatarUrl = (profileRow.avatar_url as string | null) ?? null;
              }
            } catch {
              // keep hydrated activeUser.avatarUrl
            }
          }
          if (roomActionSeqRef.current !== seq) return;
          const initialHostPlayer: RoomPlayerRecord = {
            id: `handoff_${room.id}_${activeUser.id}`,
            room_id: room.id,
            user_id: activeUser.id,
            display_name: activeUser.name.trim() || 'لاعب',
            avatar_url: handoffAvatarUrl,
            is_host: true,
            is_ready: true,
            joined_at: new Date().toISOString(),
          };
          setRoomHandoff({ code: room.code, room, players: [initialHostPlayer] });
          setRoomActionPending(false);
          setRoomActionState(null);
          navigate(`/lobby?code=${room.code}`);
        } else {
          setGlobalToastType('error');
          setGlobalToast(error?.message || 'تعذر إنشاء الغرفة، حاول مرة أخرى');
        }
      } finally {
        if (roomActionSeqRef.current === seq) {
          setRoomActionPending(false);
          setRoomActionState(null);
        }
      }
    },
    [navigate, roomActionPending],
  );

  const executeJoinRoom = useCallback(
    async (activeUser: AuthUser, rawCode: string) => {
      const code = normalizeRoomCode(rawCode);
      if (code.length !== 6 || roomActionPending) return;
      if (!isSupabaseConfigured || !activeUser.id) {
        navigate('/lobby?role=player');
        return;
      }
      const seq = ++roomActionSeqRef.current;
      setRoomActionPending(true);
      setRoomActionState({ mode: 'joining', code });
      try {
        const { room, players: joinedPlayers, error } = await joinRoomByCode(code, {
          id: activeUser.id,
          name: activeUser.name,
          avatarUrl: activeUser.avatarUrl,
        });
        if (roomActionSeqRef.current !== seq) return;
        if (room) {
          setRoomHandoff({ code: room.code, room, players: joinedPlayers });
          setRoomActionPending(false);
          setRoomActionState(null);
          navigate(`/lobby?code=${room.code}`);
        } else {
          setGlobalToastType('error');
          setGlobalToast(error?.message || 'تعذر الانضمام إلى الغرفة، حاول مرة أخرى');
        }
      } finally {
        if (roomActionSeqRef.current === seq) {
          setRoomActionPending(false);
          setRoomActionState(null);
        }
      }
    },
    [navigate, roomActionPending],
  );

  const cancelPendingRoomAction = useCallback(() => {
    roomActionSeqRef.current += 1;
    setRoomActionPending(false);
    setRoomActionState(null);
    navigate('/');
  }, [navigate]);

  // Support ?join=XXXXXX invite links (QR & shared links)
  useEffect(() => {
    const params = new URLSearchParams(search);
    const joinParam = params.get('join');
    if (!joinParam) return;
    const code = normalizeRoomCode(joinParam);
    if (code.length !== 6) return;

    if (user?.id) {
      void executeJoinRoom(user, code);
    } else {
      setPendingAction({ type: 'join', code });
      setAuthOpen(true);
    }
  }, [search, user?.id, executeJoinRoom]);

  // Execute any queued action right after sign-in
  useEffect(() => {
    if (!user || !pendingAction) return;
    const action = pendingAction;
    setPendingAction(null);
    if (action.type === 'create') {
      void executeCreateRoom(user, action.gameId);
    } else if (action.type === 'join') {
      void executeJoinRoom(user, action.code);
    }
  }, [user, pendingAction, executeCreateRoom, executeJoinRoom]);

  const handleNavigateTab = (tab: BottomNavTab) => {
    if (tab === 'play') navigate('/');
    if (tab === 'games') navigate('/games');
    if (tab === 'shop') navigate('/shop');
    if (tab === 'profile') navigate('/profile');
  };

  if (import.meta.env.DEV && pathname === '/__dev/components') {
    return <ComponentsPreview />;
  }

  if (import.meta.env.DEV && pathname === '/__dev/coup') {
    return (
      <Suspense fallback={RouteFallback}>
        <CoupDevPreview />
      </Suspense>
    );
  }

  if (import.meta.env.DEV && pathname === '/__dev/secret-hitler') {
    return (
      <Suspense fallback={RouteFallback}>
        <SecretHitlerDevPreview />
      </Suspense>
    );
  }

  if (import.meta.env.DEV && pathname === '/lobby/status') {
    const params = new URLSearchParams(search);
    const rawMode = params.get('mode');
    const mode: LobbyStatusMode =
      rawMode === 'joining' || rawMode === 'error' ? rawMode : 'creating';
    const codeParam = params.get('code') ?? '482910';
    return (
      <LobbyStatusScreen
        mode={mode}
        roomCode={codeParam}
        onCancel={() => navigate('/')}
        onRetry={() => navigate(`/lobby/status?mode=joining&code=${codeParam}`)}
        onBackHome={() => navigate('/')}
      />
    );
  }

  if (import.meta.env.DEV && pathname === '/lobby/invite-preview') {
    return (
      <div style={{ minHeight: '100dvh', background: '#000000' }}>
        <IncomingRoomInviteModal
          open
          inviterName="سعد"
          roomCode="482910"
          categoryName="مشاهير"
          playerCount={4}
          onAccept={() => navigate('/lobby?role=player')}
          onDecline={() => navigate('/')}
        />
      </div>
    );
  }

  if (roomActionState) {
    return (
      <LobbyStatusScreen
        mode={roomActionState.mode}
        roomCode={roomActionState.code}
        onCancel={cancelPendingRoomAction}
        onBackHome={cancelPendingRoomAction}
      />
    );
  }

  const handleSignIn = (nextUser: AuthUser) => {
    setUser(nextUser);
    try {
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(nextUser));
    } catch {
      // ignore storage errors
    }
  };

  const handleSignOut = () => {
    try {
      localStorage.removeItem(AUTH_STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
    setUser(null);
    void unsubscribeFromWebPush();
    void supabaseSignOut();
  };

  // Live Supabase room routing whenever ?code=XXXXXX is present on lobby/spy routes
  const currentParams = new URLSearchParams(search);
  const liveCodeParam = currentParams.get('code');
  const liveCode = liveCodeParam ? normalizeRoomCode(liveCodeParam) : '';
  const isRoomRoute =
    pathname === '/lobby' ||
    pathname.startsWith('/game/spy/') ||
    pathname.startsWith('/game/coup') ||
    pathname.startsWith('/game/secret-hitler');

  if (isRoomRoute && liveCode.length === 6 && isSupabaseConfigured) {
    return (
      <>
        <Suspense fallback={RouteFallback}>
          <LiveRoomRoute
            roomCode={liveCode}
            currentPath={pathname}
            user={user}
            initialRoom={roomHandoff?.code === liveCode ? roomHandoff.room : null}
            initialPlayers={roomHandoff?.code === liveCode ? roomHandoff.players : null}
            onRequireAuth={(code) => {
              setPendingAction({ type: 'join', code });
              setAuthOpen(true);
            }}
            onNavigate={navigate}
          />
        </Suspense>
        <AuthModal
          open={authOpen}
          onClose={() => setAuthOpen(false)}
          onSignIn={handleSignIn}
        />
      </>
    );
  }

  if (pathname === '/game/spy/reveal') {
    const params = new URLSearchParams(search);
    const role: SpyRole = params.get('role') === 'spy' ? 'spy' : 'citizen';
    const isHost = params.get('host') !== 'false';
    return (
      <Suspense fallback={RouteFallback}>
        <SpyReveal
          role={role}
          isHost={isHost}
          onBackToLobby={() =>
            navigate(`/lobby?role=${isHost ? 'host' : 'player'}`)
          }
          onLeaveRoom={() => navigate('/')}
        />
      </Suspense>
    );
  }

  if (pathname === '/game/spy/play') {
    const params = new URLSearchParams(search);
    const view: QuestioningView =
      params.get('view') === 'player' ? 'player' : 'asker';
    const isHost = params.get('host') === 'true';
    const isEliminated = params.get('eliminated') === 'true';
    return (
      <Suspense fallback={RouteFallback}>
        <SpyQuestioning
          view={view}
          isHost={isHost}
          isCurrentPlayerEliminated={isEliminated}
          onStartVoting={() =>
            navigate(`/game/spy/vote?state=normal&host=${isHost ? 'true' : 'false'}`)
          }
          onBackToLobby={() =>
            navigate(`/lobby?role=${isHost ? 'host' : 'player'}`)
          }
          onLeaveRoom={() => navigate('/')}
        />
      </Suspense>
    );
  }

  if (pathname === '/game/spy/vote') {
    const params = new URLSearchParams(search);
    const mode: VoteStateMode = params.get('state') === 'tie' ? 'tie' : 'normal';
    const isHost = params.get('host') !== 'false';
    return (
      <Suspense fallback={RouteFallback}>
        <SpyVote
          mode={mode}
          isHost={isHost}
          onBackToLobby={() =>
            navigate(`/lobby?role=${isHost ? 'host' : 'player'}`)
          }
          onLeaveRoom={() => navigate('/')}
        />
      </Suspense>
    );
  }

  if (pathname === '/game/spy/guess') {
    const params = new URLSearchParams(search);
    const roleParam = params.get('role');
    const role: GuessRoleView =
      roleParam === 'spy' ? 'spy' : roleParam === 'player' ? 'player' : 'host';
    return (
      <Suspense fallback={RouteFallback}>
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
      </Suspense>
    );
  }

  if (pathname === '/game/spy/vote-result') {
    const params = new URLSearchParams(search);
    const role = params.get('role') === 'spy' ? 'spy' : 'innocent';
    const isHost = params.get('host') !== 'false';
    return (
      <Suspense fallback={RouteFallback}>
        <SpyVoteResult
          elimination={{
            playerId: 'preview-elim',
            playerName: role === 'spy' ? 'خالد' : 'نورة',
            role,
            reason: role === 'spy' ? 'guess_wrong' : 'voted_out',
            round: 1,
            remainingSpies: role === 'spy' ? 1 : 2,
            remainingCitizens: 2,
            at: new Date().toISOString(),
          }}
          nextRoundNumber={2}
          isHost={isHost}
          onContinue={() =>
            navigate(`/game/spy/play?view=asker&host=${isHost ? 'true' : 'false'}`)
          }
          onBackToLobby={() =>
            navigate(`/lobby?role=${isHost ? 'host' : 'player'}`)
          }
          onLeaveRoom={() => navigate('/')}
        />
      </Suspense>
    );
  }

  if (pathname === '/game/spy/results') {
    const params = new URLSearchParams(search);
    const winner: SpyWinner = params.get('winner') === 'spy' ? 'spy' : 'citizens';
    const isHost = params.get('host') !== 'false';
    return (
      <Suspense fallback={RouteFallback}>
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
      </Suspense>
    );
  }

  if (pathname === '/lobby') {
    const params = new URLSearchParams(search);
    const roleParam = params.get('role');
    const role: LobbyRole = roleParam === 'player' ? 'player' : 'host';
    const gameParam = params.get('game');
    const gameId =
      gameParam === 'coup'
        ? 'coup'
        : gameParam === 'secret-hitler'
          ? 'secret-hitler'
          : 'spy';
    return (
      <Suspense fallback={RouteFallback}>
        <Lobby
          role={role}
          gameId={gameId}
          onLeave={() => navigate('/')}
          onStartGame={() => navigate('/game/spy/reveal?role=citizen&host=true')}
          onOpenGuide={(targetGameId) => navigate(`/games/${targetGameId}`)}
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
      </Suspense>
    );
  }

  if (pathname === '/games/spy') {
    return (
      <Suspense fallback={RouteFallback}>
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
      </Suspense>
    );
  }

  if (pathname === '/games/coup') {
    return (
      <Suspense fallback={RouteFallback}>
        <CoupGuidebook
          onBack={() => {
            if (window.history.length > 1) {
              window.history.back();
            } else {
              navigate('/games');
            }
          }}
          onPlayNow={() => navigate('/')}
        />
      </Suspense>
    );
  }

  if (pathname === '/games/secret-hitler') {
    return (
      <Suspense fallback={RouteFallback}>
        <SecretHitlerGuidebook
          onBack={() => {
            if (window.history.length > 1) {
              window.history.back();
            } else {
              navigate('/games');
            }
          }}
          onPlayNow={() => navigate('/')}
        />
      </Suspense>
    );
  }

  if (pathname === '/notifications') {
    return (
      <Suspense fallback={RouteFallback}>
        <Notifications
          isGoogleVerified={user?.mode === 'google'}
          items={user?.mode === 'google' ? homeNotifications : []}
          loading={notificationsLoading && homeNotifications.length === 0}
          onBack={() => navigate('/')}
          onMarkRead={handleMarkNotificationRead}
          onMarkAllRead={handleMarkAllNotificationsRead}
          onAcceptInvite={async (item) => {
            if (!user || !item.roomCode) return;
            await respondToRoomInvite(item.rawId, 'accepted');
            void refreshHomeNotifications();
            await executeJoinRoom(user, item.roomCode);
          }}
          onDeclineInvite={handleDeclineInviteNotification}
          onRespondFriendRequest={handleRespondFriendNotification}
          onOpenAuth={() => setAuthOpen(true)}
        />
        <AuthModal
          open={authOpen}
          onClose={() => setAuthOpen(false)}
          onSignIn={handleSignIn}
        />
        {globalToast && (
          <div className="lobby-toast-wrap">
            <Toast type={globalToastType} message={globalToast} />
          </div>
        )}
      </Suspense>
    );
  }

  if (pathname === '/profile/friends') {
    return (
      <Suspense fallback={RouteFallback}>
        <Friends
          currentUserId={user?.id}
          isGoogleVerified={user?.mode === 'google'}
          onOpenAuth={() => setAuthOpen(true)}
          onBack={() => navigate('/profile')}
          onOpenPublicProfile={(targetId, state) =>
            navigate(
              isSupabaseConfigured && user?.id
                ? `/profile/public?id=${encodeURIComponent(targetId)}`
                : `/profile/public?state=${state}`,
            )
          }
        />
      </Suspense>
    );
  }

  if (pathname === '/profile/public') {
    const params = new URLSearchParams(search);
    const idParam = params.get('id') || undefined;
    const st = params.get('state');
    const initialState: FriendshipState =
      st === 'sent' ? 'sent' : st === 'friend' ? 'friend' : 'add';
    return (
      <Suspense fallback={RouteFallback}>
        <PublicProfile
          profileLookupId={idParam}
          currentUserId={user?.id}
          isGuestViewer={!user || user.mode !== 'google'}
          initialState={initialState}
          onBack={() => {
            if (window.history.length > 1) {
              window.history.back();
            } else {
              navigate('/profile/friends');
            }
          }}
        />
      </Suspense>
    );
  }

  const activeMainTab: BottomNavTab | null =
    pathname === '/games'
      ? 'games'
      : pathname === '/shop'
        ? 'shop'
        : pathname === '/profile'
          ? 'profile'
          : pathname === '/'
            ? 'play'
            : null;

  if (activeMainTab !== null) {
    const navClassName =
      activeMainTab === 'play'
        ? 'home-bottom-nav'
        : activeMainTab === 'games'
          ? 'games-bottom-nav'
          : undefined;

    return (
      <>
        {activeMainTab === 'profile' && (
          <Profile
            user={user}
            onOpenAuth={() => setAuthOpen(true)}
            onSignOut={handleSignOut}
            onUpdateUser={handleSignIn}
            onOpenFriends={() => navigate('/profile/friends')}
          />
        )}

        {activeMainTab === 'shop' && (
          <Shop onBackToPlay={() => navigate('/')} />
        )}

        {activeMainTab === 'games' && (
          <Games
            onOpenGuide={(gameId) => {
              if (gameId === 'spy') navigate('/games/spy');
              if (gameId === 'coup') navigate('/games/coup');
              if (gameId === 'secret-hitler') navigate('/games/secret-hitler');
            }}
          />
        )}

        {activeMainTab === 'play' && (
          <Home
            username={user?.name ?? 'زائر'}
            avatarUrl={user?.avatarUrl}
            notifications={user?.mode === 'google' ? homeNotifications : []}
            onSelectNotification={(item) => {
              handleMarkNotificationRead(item);
              if (item.kind === 'room_invite' && item.roomCode && item.isActionable && user) {
                void respondToRoomInvite(item.rawId, 'accepted');
                void executeJoinRoom(user, item.roomCode);
              } else if (item.kind === 'friend_request' || item.kind === 'friend_accepted') {
                navigate('/profile/friends');
              }
            }}
            onAcceptInvite={(item) => {
              if (!user || !item.roomCode) return;
              void respondToRoomInvite(item.rawId, 'accepted');
              void refreshHomeNotifications();
              void executeJoinRoom(user, item.roomCode);
            }}
            onDeclineInvite={(item) => {
              void handleDeclineInviteNotification(item);
            }}
            onRespondFriendRequest={(item, accept) => {
              void handleRespondFriendNotification(item, accept);
            }}
            onViewAllNotifications={() => navigate('/notifications')}
            isBusy={roomActionPending}
            onOpenAuth={() => {
              if (user) {
                navigate('/profile');
              } else {
                setAuthOpen(true);
              }
            }}
            onOpenNotifications={() => {
              void refreshHomeNotifications();
            }}
            onOpenGuide={(gameId) => {
              if (gameId === 'spy') navigate('/games/spy');
              if (gameId === 'coup') navigate('/games/coup');
              if (gameId === 'secret-hitler') navigate('/games/secret-hitler');
            }}
            onScanQR={() => setQrOpen(true)}
            onJoinRoom={(code) => {
              if (!user) {
                setPendingAction({ type: 'join', code });
                setAuthOpen(true);
                return;
              }
              void executeJoinRoom(user, code);
            }}
            onCreateRoom={(gameId) => {
              if (!user) {
                setPendingAction({ type: 'create', gameId });
                setAuthOpen(true);
                return;
              }
              void executeCreateRoom(user, gameId);
            }}
          />
        )}

        <BottomNav
          activeTab={activeMainTab}
          onTabChange={handleNavigateTab}
          fixed
          showHomeIndicator={false}
          className={navClassName}
        />

        {(activeMainTab === 'play' || activeMainTab === 'profile') && (
          <AuthModal
            open={authOpen}
            onClose={() => setAuthOpen(false)}
            onSignIn={handleSignIn}
          />
        )}

        {activeMainTab === 'play' && qrOpen && (
          <Suspense fallback={null}>
            <QrScannerModal
              open={qrOpen}
              onClose={() => setQrOpen(false)}
              onScanCode={(code) => {
                if (!user) {
                  setPendingAction({ type: 'join', code });
                  setAuthOpen(true);
                  return;
                }
                void executeJoinRoom(user, code);
              }}
            />
          </Suspense>
        )}

        {activeMainTab === 'play' && globalToast && (
          <div className="lobby-toast-wrap">
            <Toast type={globalToastType} message={globalToast} />
          </div>
        )}

        <IncomingRoomInviteModal
          open={Boolean(incomingInvite)}
          gameId={incomingInvite?.invite.game_id}
          inviterName={incomingInvite?.inviterName ?? 'صديقك'}
          inviterAvatarUrl={incomingInvite?.inviterAvatarUrl}
          roomCode={incomingInvite?.invite.room_code ?? ''}
          categoryName={incomingInvite?.invite.category_name}
          playerCount={incomingInvite?.invite.player_count ?? 1}
          joining={acceptingInvite}
          onAccept={() => {
            if (!incomingInvite || !user || acceptingInvite) return;
            const targetInvite = incomingInvite.invite;
            setAcceptingInvite(true);
            void (async () => {
              try {
                await respondToRoomInvite(targetInvite.id, 'accepted');
                setIncomingInvite(null);
                await executeJoinRoom(user, targetInvite.room_code);
              } finally {
                setAcceptingInvite(false);
              }
            })();
          }}
          onDecline={() => {
            if (!incomingInvite) return;
            const inviteId = incomingInvite.invite.id;
            setIncomingInvite(null);
            void respondToRoomInvite(inviteId, 'declined');
          }}
        />
      </>
    );
  }

  return (
    <>
      <Home
        username={user?.name ?? 'زائر'}
        avatarUrl={user?.avatarUrl}
        onOpenAuth={() => {
          if (user) {
            navigate('/profile');
          } else {
            setAuthOpen(true);
          }
        }}
        onOpenNotifications={() => {
          // Notifications trigger stub
        }}
        onOpenGuide={(gameId) => {
          if (gameId === 'spy') navigate('/games/spy');
          if (gameId === 'coup') navigate('/games/coup');
          if (gameId === 'secret-hitler') navigate('/games/secret-hitler');
        }}
        onScanQR={() => setQrOpen(true)}
        onJoinRoom={(code) => {
          if (!user) {
            setPendingAction({ type: 'join', code });
            setAuthOpen(true);
            return;
          }
          void executeJoinRoom(user, code);
        }}
        onCreateRoom={(gameId) => {
          if (!user) {
            setPendingAction({ type: 'create', gameId });
            setAuthOpen(true);
            return;
          }
          void executeCreateRoom(user, gameId);
        }}
      />

      <BottomNav
        activeTab="play"
        onTabChange={handleNavigateTab}
        fixed
        showHomeIndicator={false}
        className="home-bottom-nav"
      />

      <AuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        onSignIn={handleSignIn}
      />

      {qrOpen && (
        <Suspense fallback={null}>
          <QrScannerModal
            open={qrOpen}
            onClose={() => setQrOpen(false)}
            onScanCode={(code) => {
              if (!user) {
                setPendingAction({ type: 'join', code });
                setAuthOpen(true);
                return;
              }
              void executeJoinRoom(user, code);
            }}
          />
        </Suspense>
      )}

      {globalToast && (
        <div className="lobby-toast-wrap">
          <Toast type={globalToastType} message={globalToast} />
        </div>
      )}
    </>
  );
}
