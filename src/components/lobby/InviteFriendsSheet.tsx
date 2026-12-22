import { useEffect, useMemo, useState } from 'react';
import { fetchFriendsAndRequests } from '../../lib/social';
import closeAuthIcon from '../../assets/icons/close-auth.svg';
import searchIcon from '../../assets/icons/search.svg';
import checkMutedIcon from '../../assets/icons/check-muted.svg';
import linkEmeraldIcon from '../../assets/icons/link-emerald.svg';
import chevronLeftInviteIcon from '../../assets/icons/chevron-left-invite.svg';

export type FriendStatus = 'online' | 'in_room' | 'offline';

export interface FriendItem {
  id: string;
  name: string;
  initial: string;
  status: FriendStatus;
  invited?: boolean;
}

export interface InviteFriendsSheetProps {
  open: boolean;
  gameTitle?: string;
  roomCode: string;
  currentUserId?: string;
  inviterName?: string;
  onClose: () => void;
  onOpenShareModal: () => void;
  onInviteSent?: (friendName: string) => void;
}

const INITIAL_FRIENDS: FriendItem[] = [
  { id: 'fahad', name: 'فهد', initial: 'ف', status: 'online', invited: false },
  { id: 'noura', name: 'نورة', initial: 'ن', status: 'online', invited: true },
  { id: 'khalid', name: 'خالد', initial: 'خ', status: 'in_room', invited: false },
  { id: 'reem', name: 'ريم', initial: 'ر', status: 'offline', invited: false },
];

const STATUS_LABEL: Record<FriendStatus, string> = {
  online: 'متصل الآن',
  in_room: 'في غرفة أخرى',
  offline: 'غير متصل',
};

export function InviteFriendsSheet({
  open,
  gameTitle = 'الجاسوس',
  roomCode,
  currentUserId,
  inviterName,
  onClose,
  onOpenShareModal,
  onInviteSent,
}: InviteFriendsSheetProps) {
  const [friends, setFriends] = useState<FriendItem[]>(() =>
    currentUserId ? [] : INITIAL_FRIENDS,
  );
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState('');
  const [isClosing, setIsClosing] = useState(false);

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
    void fetchFriendsAndRequests(currentUserId).then(({ friends: accepted }) => {
      if (!active) return;
      setFriends(
        accepted.map((f) => ({
          id: f.profile.id,
          name: f.profile.display_name,
          initial: (f.profile.display_name || 'ل').trim().charAt(0),
          status: f.status,
          invited: false,
        })),
      );
      setLoading(false);
    });

    return () => {
      active = false;
    };
  }, [open, currentUserId]);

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
    if (friend.invited || friend.status === 'in_room') return;

    const rawCode = roomCode.replace(/\s+/g, '');
    const inviteUrl = `${window.location.origin}/?join=${rawCode}`;
    const displayName = inviterName?.trim() || 'صديقك';
    const shareText = `${displayName} يدعوك للانضمام إلى الغرفة في صحبة! انضم الآن:\n${inviteUrl}`;

    let shared = false;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `صحبة — ${gameTitle}`,
          text: shareText,
          url: inviteUrl,
        });
        shared = true;
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') return;
      }
    }

    if (!shared) {
      try {
        await navigator.clipboard.writeText(shareText);
      } catch {
        // ignore clipboard restrictions
      }
    }

    setFriends((prev) =>
      prev.map((f) => (f.id === friend.id ? { ...f, invited: true } : f)),
    );
    onInviteSent?.(friend.name);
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
                        className={`friends-status-dot friends-status-dot--${friend.status}`}
                      />
                    </span>
                    <div className="friends-row__text">
                      <span className="friends-name">{friend.name}</span>
                      <span
                        className={`friends-status friends-status--${friend.status}`}
                      >
                        {STATUS_LABEL[friend.status]}
                      </span>
                    </div>
                  </div>

                  {friend.invited ? (
                    <span className="friends-pill friends-pill--sent rim-emerald">
                      <img src={checkMutedIcon} alt="" width={12} height={12} aria-hidden="true" />
                      <span>تم الإرسال</span>
                    </span>
                  ) : friend.status === 'in_room' ? (
                    <span className="friends-pill friends-pill--busy">مشغول</span>
                  ) : friend.status === 'offline' ? (
                    <button
                      type="button"
                      className="friends-pill friends-pill--offline rim-subtle"
                      onClick={() => handleInvite(friend)}
                    >
                      دعوة
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="friends-pill friends-pill--invite"
                      onClick={() => handleInvite(friend)}
                    >
                      دعوة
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
