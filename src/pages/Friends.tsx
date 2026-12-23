import { useEffect, useState, type FormEvent } from 'react';
import { Toast } from '../components/Toast';
import { useToast } from '../hooks/useToast';
import { isSupabaseConfigured } from '../lib/supabase';
import {
  fetchFriendsAndRequests,
  findProfileByFriendCode,
  respondToFriendRequest,
  subscribeToFriendships,
} from '../lib/social';
import arrowBackIcon from '../assets/icons/arrow-back-rtl.svg';
import declineXIcon from '../assets/icons/decline-x.svg';
import moreIcon from '../assets/icons/more.svg';

type FriendsTab = 'friends' | 'requests';

interface FriendRequest {
  id: string;
  name: string;
  initial: string;
  userId: string;
}

interface FriendItem {
  id: string;
  name: string;
  initial: string;
  userId: string;
  status: 'online' | 'in_room' | 'offline';
}

const INITIAL_REQUESTS: FriendRequest[] = [
  { id: 'fahad', name: 'فهد الحربي', initial: 'ف', userId: '814203' },
  { id: 'noura', name: 'نورة محمد', initial: 'ن', userId: '602914' },
];

const INITIAL_FRIENDS: FriendItem[] = [
  { id: 'saad', name: 'سعد', initial: 'س', userId: '492081', status: 'online' },
  { id: 'khalid', name: 'خالد', initial: 'خ', userId: '719204', status: 'in_room' },
  { id: 'reem', name: 'ريم', initial: 'ر', userId: '308415', status: 'online' },
  { id: 'abdullah', name: 'عبدالله', initial: 'ع', userId: '551920', status: 'offline' },
  { id: 'maha', name: 'مها', initial: 'م', userId: '923411', status: 'offline' },
];

const STATUS_LABEL: Record<FriendItem['status'], string> = {
  online: 'متصل الآن',
  in_room: 'في غرفة',
  offline: 'غير متصل',
};

export interface FriendsProps {
  currentUserId?: string;
  isGoogleVerified?: boolean;
  onOpenAuth?: () => void;
  onBack: () => void;
  onOpenPublicProfile: (userId: string, state: 'add' | 'sent' | 'friend') => void;
}

export function Friends({
  currentUserId,
  isGoogleVerified = true,
  onOpenAuth,
  onBack,
  onOpenPublicProfile,
}: FriendsProps) {
  const isLive = isSupabaseConfigured && Boolean(currentUserId);
  const [activeTab, setActiveTab] = useState<FriendsTab>('friends');
  const [idQuery, setIdQuery] = useState('');
  const [requests, setRequests] = useState<FriendRequest[]>(isLive ? [] : INITIAL_REQUESTS);
  const [friends, setFriends] = useState<FriendItem[]>(isLive ? [] : INITIAL_FRIENDS);
  const [searchingById, setSearchingById] = useState(false);
  const [busyRequestId, setBusyRequestId] = useState<string | null>(null);
  const { toast, showToast } = useToast(2400);

  useEffect(() => {
    if (!isLive || !currentUserId) return;
    let active = true;

    const load = async () => {
      const data = await fetchFriendsAndRequests(currentUserId);
      if (!active) return;
      setRequests(
        data.incomingRequests.map((r) => ({
          id: r.friendshipId,
          name: r.profile.display_name || 'لاعب',
          initial: (r.profile.display_name || 'ل').trim().charAt(0),
          userId: r.profile.friend_code || r.profile.id,
        })),
      );
      setFriends(
        data.friends.map((f) => ({
          id: f.friendshipId,
          name: f.profile.display_name || 'لاعب',
          initial: (f.profile.display_name || 'ل').trim().charAt(0),
          userId: f.profile.friend_code || f.profile.id,
          status: f.status,
        })),
      );
    };

    void load();
    const unsub = subscribeToFriendships(currentUserId, () => {
      void load();
    });

    return () => {
      active = false;
      unsub();
    };
  }, [isLive, currentUserId]);

  const handleAddById = async (e: FormEvent) => {
    e.preventDefault();
    if (searchingById) return;
    const cleaned = idQuery.replace(/\D/g, '').trim();
    if (!cleaned) {
      showToast('أدخل رقم المعرّف أولاً', 'error');
      return;
    }

    if (isLive) {
      setSearchingById(true);
      try {
        const { profile, error } = await findProfileByFriendCode(cleaned);
        if (error || !profile) {
          showToast(error || 'لم يتم العثور على لاعب بهذا المعرّف', 'error');
          return;
        }
        setIdQuery('');
        onOpenPublicProfile(profile.friend_code || profile.id, 'add');
      } finally {
        setSearchingById(false);
      }
      return;
    }

    setIdQuery('');
    showToast(`تم إرسال طلب صداقة إلى ${cleaned}`, 'success');
  };

  const handleAccept = async (req: FriendRequest) => {
    if (busyRequestId) return;
    setBusyRequestId(req.id);
    try {
      if (isLive) {
        const res = await respondToFriendRequest(req.id, true);
        if (!res.ok) {
          showToast(res.error || 'تعذر قبول الطلب', 'error');
          return;
        }
      }
      setRequests((prev) => prev.filter((r) => r.id !== req.id));
      setFriends((prev) => [
        { id: req.id, name: req.name, initial: req.initial, userId: req.userId, status: 'online' },
        ...prev,
      ]);
      showToast(`تم قبول صداقة ${req.name}`, 'success');
    } finally {
      setBusyRequestId(null);
    }
  };

  const handleDecline = async (req: FriendRequest) => {
    if (busyRequestId) return;
    setBusyRequestId(req.id);
    try {
      if (isLive) {
        const res = await respondToFriendRequest(req.id, false);
        if (!res.ok) {
          showToast(res.error || 'تعذر رفض الطلب', 'error');
          return;
        }
      }
      setRequests((prev) => prev.filter((r) => r.id !== req.id));
      showToast('تم رفض الطلب', 'success');
    } finally {
      setBusyRequestId(null);
    }
  };

  if (!isGoogleVerified) {
    return (
      <div className="tab-shell" dir="rtl">
        <div className="tab-page friends-page">
          <header className="friends-topbar">
            <button
              type="button"
              className="lobby-icon-btn rim-button"
              onClick={onBack}
              aria-label="رجوع"
            >
              <img src={arrowBackIcon} alt="" width={17} height={17} aria-hidden="true" />
            </button>
            <h1 className="friends-topbar__title">الأصدقاء</h1>
            <span className="friends-topbar__spacer" aria-hidden="true" />
          </header>

          <main
            className="friends-page-content"
            style={{ alignItems: 'center', justifyContent: 'center', textAlign: 'center', gap: 14, padding: 24 }}
          >
            <h2 className="profile-upgrade-title">ميزة الأصدقاء لحسابات Google</h2>
            <p className="profile-upgrade-desc" style={{ maxWidth: 290 }}>
              اربط حسابك بـ Google لإضافة الأصدقاء، إرسال الدعوات، وحفظ بياناتك وإحصائياتك.
            </p>
            {onOpenAuth && (
              <button
                type="button"
                className="suhba-cta suhba-cta--default"
                style={{ maxWidth: 280, marginTop: 8 }}
                onClick={onOpenAuth}
              >
                المتابعة باستخدام Google
              </button>
            )}
          </main>
        </div>
      </div>
    );
  }

  const showRequestsSection = activeTab === 'requests' || requests.length > 0;
  const showFriendsSection = activeTab === 'friends';

  return (
    <div className="tab-shell" dir="rtl">
      <div className="tab-page friends-page">
        {/* Top Bar (60:255) */}
        <header className="friends-topbar">
          <button
            type="button"
            className="lobby-icon-btn rim-button"
            onClick={onBack}
            aria-label="رجوع"
          >
            <img src={arrowBackIcon} alt="" width={17} height={17} aria-hidden="true" />
          </button>

          <h1 className="friends-topbar__title">الأصدقاء</h1>

          <span className="friends-topbar__spacer" aria-hidden="true" />
        </header>

        <main className="friends-page-content">
          {/* Add Friend by ID Bar */}
          <form className="friends-id-bar rim-card" onSubmit={handleAddById}>
            <input
              type="text"
              inputMode="numeric"
              className="friends-id-bar__input"
              placeholder="أضف صديقاً عبر المعرّف (ID)"
              value={idQuery}
              onChange={(e) => setIdQuery(e.target.value.replace(/\D/g, '').slice(0, 8))}
            />
            <button type="submit" className="friends-id-bar__btn" disabled={searchingById}>
              {searchingById ? 'جارٍ...' : 'إضافة'}
            </button>
          </form>

          {/* Segmented Filter Tabs */}
          <div className="friends-tabs rim-subtle" role="tablist" aria-label="تصفية الأصدقاء">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'friends'}
              className={`friends-tab ${activeTab === 'friends' ? 'friends-tab--active' : ''}`}
              onClick={() => setActiveTab('friends')}
            >
              الأصدقاء ({friends.length})
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'requests'}
              className={`friends-tab ${activeTab === 'requests' ? 'friends-tab--active' : ''}`}
              onClick={() => setActiveTab('requests')}
            >
              <span>الطلبات ({requests.length})</span>
              {requests.length > 0 && activeTab !== 'requests' && (
                <span className="friends-tab__dot" aria-hidden="true" />
              )}
            </button>
          </div>

          {/* Pending Requests Section */}
          {showRequestsSection && requests.length > 0 && (
            <section className="friends-section" aria-label="طلبات الصداقة">
              <h2 className="friends-section__label friends-section__label--emerald">
                طلبات الصداقة ({requests.length})
              </h2>
              <div className="friends-section__list">
                {requests.map((req, idx) => (
                  <div key={req.id}>
                    <div className="friends-page-row">
                      <button
                        type="button"
                        className="friends-page-row__info"
                        onClick={() => onOpenPublicProfile(req.userId, 'add')}
                      >
                        <span className="friends-page-avatar friends-page-avatar--req rim-emerald">
                          {req.initial}
                        </span>
                        <span className="friends-page-meta">
                          <span className="friends-page-name">{req.name}</span>
                          <span className="friends-page-id" dir="ltr">
                            ID: {req.userId}
                          </span>
                        </span>
                      </button>

                      <div className="friends-req-actions">
                        <button
                          type="button"
                          className="friends-accept-btn"
                          disabled={busyRequestId === req.id}
                          onClick={() => {
                            void handleAccept(req);
                          }}
                        >
                          {busyRequestId === req.id ? '...' : 'قبول'}
                        </button>
                        <button
                          type="button"
                          className="friends-decline-btn"
                          disabled={busyRequestId === req.id}
                          onClick={() => {
                            void handleDecline(req);
                          }}
                          aria-label={`رفض ${req.name}`}
                        >
                          <img src={declineXIcon} alt="" width={12} height={12} aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                    {idx < requests.length - 1 && (
                      <div className="vote-hairline" aria-hidden="true" />
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {showRequestsSection && requests.length > 0 && showFriendsSection && (
            <div className="friends-divider" aria-hidden="true" />
          )}

          {/* Friends List Section */}
          {showFriendsSection && (
            <section className="friends-section" aria-label="قائمة الأصدقاء">
              <h2 className="friends-section__label">قائمة الأصدقاء</h2>
              <div className="friends-section__list">
                {friends.length === 0 ? (
                  <p className="friends-empty-note" style={{ marginTop: 12 }}>
                    لا يوجد أصدقاء مضافون بعد. أضف أصدقاءك عبر المعرّف!
                  </p>
                ) : (
                  friends.map((friend, idx) => (
                  <div key={friend.id}>
                    <div className="friends-page-row">
                      <button
                        type="button"
                        className="friends-page-row__info"
                        onClick={() => onOpenPublicProfile(friend.userId, 'friend')}
                      >
                        <span className="friends-page-avatar rim-subtle">
                          <span>{friend.initial}</span>
                          <span
                            className={`friends-status-dot friends-status-dot--${friend.status}`}
                            aria-hidden="true"
                          />
                        </span>
                        <span className="friends-page-meta">
                          <span className="friends-page-name friends-page-name--regular">
                            {friend.name}
                          </span>
                          <span className={`friends-page-status friends-page-status--${friend.status}`}>
                            {STATUS_LABEL[friend.status]}
                          </span>
                        </span>
                      </button>

                      <button
                        type="button"
                        className="friends-more-btn rim-button"
                        onClick={() => onOpenPublicProfile(friend.userId, 'friend')}
                        aria-label={`خيارات ${friend.name}`}
                      >
                        <img src={moreIcon} alt="" width={14} height={14} aria-hidden="true" />
                      </button>
                    </div>
                    {idx < friends.length - 1 && (
                      <div className="vote-hairline" aria-hidden="true" />
                    )}
                  </div>
                  ))
                )}
              </div>
            </section>
          )}

          {activeTab === 'requests' && requests.length === 0 && (
            <p className="friends-empty-note">لا توجد طلبات صداقة حالياً.</p>
          )}
        </main>
      </div>

      {toast && (
        <div className="lobby-toast-wrap">
          <Toast type={toast.type} message={toast.message} />
        </div>
      )}
    </div>
  );
}

export default Friends;
