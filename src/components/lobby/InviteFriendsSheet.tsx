import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  fetchFriendsAndRequests,
  fetchFriendsLobbyPresence,
  sendRoomInvite,
  subscribeToRoomInviteSheetSync,
  type FriendLobbyStatus,
} from '../../lib/social';
import { playCue } from '../../lib/feedback';
import closeAuthIcon from '../../assets/icons/close-auth.svg';
import searchIcon from '../../assets/icons/search.svg';
import checkMutedIcon from '../../assets/icons/check-muted.svg';
import linkEmeraldIcon from '../../assets/icons/link-emerald.svg';
import chevronLeftInviteIcon from '../../assets/icons/chevron-left-invite.svg';

export type FriendStatus = FriendLobbyStatus | 'in_room';

export interface FriendItem {
  id: string;
  name: string;
  initial: string;
  status: FriendLobbyStatus;
  invited?: boolean;
}

export interface InviteFriendsSheetProps {
  open: boolean;
  gameId?: 'spy' | 'coup' | 'secret-hitler';
  gameTitle?: string;
  roomId?: string;
  roomCode: string;
  categoryName?: string;
  playerCount?: number;
  currentUserId?: string;
  inviterName?: string;
  onClose: () => void;
  onOpenShareModal: () => void;
  onInviteSent?: (friendName: string) => void;
  onInviteError?: (message: string) => void;
}

const INITIAL_FRIENDS: FriendItem[] = [
  { id: 'fahad', name: 'فهد', initial: 'ف', status: 'online', invited: false },
  { id: 'noura', name: 'نورة', initial: 'ن', status: 'online', invited: true },
  { id: 'khalid', name: 'خالد', initial: 'خ', status: 'in_other_room', invited: false },
  { id: 'reem', name: 'ريم', initial: 'ر', status: 'offline', invited: false },
];

const STATUS_LABEL: Record<FriendLobbyStatus, string> = {
  in_this_room: 'موجود في هذه الغرفة',
  in_other_room: 'في غرفة أخرى',
  online: 'متصل الآن',
  offline: 'غير متصل',
};

const DOT_CLASS: Record<FriendLobbyStatus, string> = {
  in_this_room: 'online',
  in_other_room: 'in_room',
  online: 'online',
  offline: 'offline',
};

export function InviteFriendsSheet({
  open,
  gameId = 'spy',
  gameTitle = 'الجاسوس',
  roomId,
  roomCode,
  categoryName,
  playerCount = 1,
  currentUserId,
  onClose,
  onOpenShareModal,
  onInviteSent,
  onInviteError,
}: InviteFriendsSheetProps) {
  const [friends, setFriends] = useState<FriendItem[]>(() =>
    currentUserId ? [] : INITIAL_FRIENDS,
  );
  const [loading, setLoading] = useState(false);
  const [sendingId, setSendingId] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [isClosing, setIsClosing] = useState(false);

  const loadFriendsWithPresence = useCallback(async () => {
    if (!currentUserId) return;
    const [{ friends: accepted }, presenceMap] = await Promise.all([
      fetchFriendsAndRequests(currentUserId),
      fetchFriendsLobbyPresence(roomId ?? null),
    ]);
    setFriends(
      accepted.map((f) => {
        const pres = presenceMap.get(f.profile.id);
        const derivedStatus: FriendLobbyStatus =
          pres?.lobby_status ?? (f.status === 'in_room' ? 'in_other_room' : f.status);
        return {
          id: f.profile.id,
          name: f.profile.display_name,
          initial: (f.profile.display_name || 'ل').trim().charAt(0),
          status: derivedStatus,
          invited: Boolean(pres?.has_pending_invite),
        };
      }),
    );
  }, [currentUserId, roomId]);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setIsClosing(false);

    if (!currentUserId) {
      setFriends(INITIAL_FRIENDS);
      return;
    }

    let active = true;
    setLoading(true);
    void loadFriendsWithPresence().finally(() => {
      if (active) setLoading(false);
    });

    const unsub = roomId
      ? subscribeToRoomInviteSheetSync(roomId, () => {
          if (active) void loadFriendsWithPresence();
        })
      : () => {};

    return () => {
      active = false;
      unsub();
    };
  }, [open, currentUserId, roomId, loadFriendsWithPresence]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') requestClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  const filteredFriends = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return friends;
    return friends.filter((f) => f.name.toLowerCase().includes(q));
  }, [friends, query]);

  if (!open) return null;

  const requestClose = () => {
    if (isClosing) return;
    setIsClosing(true);
    setTimeout(() => {
      setIsClosing(false);
      onClose();
    }, 180);
  };

  const handleInvite = async (friend: FriendItem) => {
    if (
      friend.invited ||
      friend.status === 'in_this_room' ||
      friend.status === 'in_other_room' ||
      sendingId
    ) {
      return;
    }

    if (!roomId) {
      setFriends((prev) =>
        prev.map((f) => (f.id === friend.id ? { ...f, invited: true } : f)),
      );
      playCue('copy');
      onInviteSent?.(friend.name);
      return;
    }

    setSendingId(friend.id);
    try {
      const res = await sendRoomInvite({
        roomId,
        roomCode,
        inviteeId: friend.id,
        gameId,
        categoryName: categoryName || 'عشوائي',
        playerCount,
      });

      if (!res.ok) {
        onInviteError?.(res.error || 'تعذر إرسال الدعوة، حاول مرة أخرى');
        void loadFriendsWithPresence();
        return;
      }

      setFriends((prev) =>
        prev.map((f) => (f.id === friend.id ? { ...f, invited: true } : f)),
      );
      playCue('copy');
      if (res.alreadyInvited) {
        onInviteSent?.(`${friend.name} (مُرسَلة مسبقاً)`);
      } else {
        onInviteSent?.(friend.name);
      }
    } finally {
      setSendingId(null);
    }
  };

  return (
    <div
      className={`auth-backdrop ${isClosing ? 'auth-backdrop--closing' : ''}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) requestClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="دعوة صديق"
      dir="rtl"
    >
      <div className={`auth-sheet rim-card ${isClosing ? 'auth-sheet--closing' : ''}`}>
        <div className="auth-sheet__handle-wrap" aria-hidden="true">
          <span className="auth-sheet__handle" />
        </div>

        <header className="overlay-header">
          <div className="friends-title-group">
            <h2 className="overlay-title">دعوة صديق</h2>
            <p className="friends-subtitle">
              غرفة {gameTitle} •{' '}
              <span dir="ltr" className="friends-subtitle__code">
                {roomCode}
              </span>
            </p>
          </div>
          <button
            type="button"
            className="auth-icon-btn rim-button"
            onClick={requestClose}
            aria-label="إغلاق"
          >
            <img src={closeAuthIcon} alt="" width={16} height={16} aria-hidden="true" />
          </button>
        </header>

        <div className="friends-search-bar rim-card">
          <img
            src={searchIcon}
            alt=""
            width={16}
            height={16}
            aria-hidden="true"
            className="friends-search-bar__icon"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ابحث عن صديق..."
            aria-label="ابحث عن صديق"
            className="friends-search-bar__input"
          />
        </div>

        <div className="friends-list">
          {loading ? (
            <p className="friends-empty">جارٍ تحميل الأصدقاء...</p>
          ) : filteredFriends.length === 0 ? (
            <p className="friends-empty">
              {friends.length === 0
                ? 'لا يوجد أصدقاء مضافون بعد'
                : 'لا يوجد صديق بهذا الاسم'}
            </p>
          ) : (
            filteredFriends.map((friend, idx) => (
              <div key={friend.id}>
                {idx > 0 && <div className="overlay-hairline" aria-hidden="true" />}
                <div className="friends-row">
                  <div className="friends-row__info">
                    <span className="friends-avatar rim-subtle" aria-hidden="true">
                      <span className="friends-avatar__letter">{friend.initial}</span>
                      <span
                        className={`friends-status-dot friends-status-dot--${DOT_CLASS[friend.status]}`}
                      />
                    </span>
                    <div className="friends-row__text">
                      <span className="friends-name">{friend.name}</span>
                      <span
                        className={`friends-status friends-status--${DOT_CLASS[friend.status]}`}
                      >
                        {STATUS_LABEL[friend.status]}
                      </span>
                    </div>
                  </div>

                  {friend.status === 'in_this_room' ? (
                    <span className="friends-pill friends-pill--busy">في الغرفة</span>
                  ) : friend.invited ? (
                    <span className="friends-pill friends-pill--sent rim-emerald">
                      <img src={checkMutedIcon} alt="" width={12} height={12} aria-hidden="true" />
                      <span>تم الإرسال</span>
                    </span>
                  ) : friend.status === 'in_other_room' ? (
                    <span className="friends-pill friends-pill--busy">مشغول</span>
                  ) : friend.status === 'offline' ? (
                    <button
                      type="button"
                      className="friends-pill friends-pill--offline rim-subtle"
                      disabled={sendingId === friend.id}
                      onClick={() => {
                        void handleInvite(friend);
                      }}
                    >
                      {sendingId === friend.id ? 'جارٍ...' : 'دعوة'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="friends-pill friends-pill--invite"
                      disabled={sendingId === friend.id}
                      onClick={() => {
                        void handleInvite(friend);
                      }}
                    >
                      {sendingId === friend.id ? 'جارٍ...' : 'دعوة'}
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        <div className="overlay-hairline" aria-hidden="true" />

        <button
          type="button"
          className="friends-share-row"
          onClick={() => {
            onClose();
            onOpenShareModal();
          }}
        >
          <span className="friends-share-row__main">
            <img src={linkEmeraldIcon} alt="" width={16} height={16} aria-hidden="true" />
            <span>مشاركة رابط الغرفة أو الرمز</span>
          </span>
          <img
            src={chevronLeftInviteIcon}
            alt=""
            width={14}
            height={14}
            aria-hidden="true"
          />
        </button>
      </div>
    </div>
  );
}

export default InviteFriendsSheet;
