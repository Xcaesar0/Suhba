import { useEffect, useState } from 'react';
import { PrimaryCTA } from '../components/PrimaryCTA';
import { Toast } from '../components/Toast';
import { isSupabaseConfigured } from '../lib/supabase';
import {
  findProfileByFriendCode,
  getFriendshipStatus,
  removeFriend,
  sendFriendRequest,
} from '../lib/social';
import arrowBackIcon from '../assets/icons/arrow-back-rtl.svg';
import shareIcon from '../assets/icons/share.svg';
import copyIdIcon from '../assets/icons/copy-id.svg';
import trophyIcon from '../assets/icons/trophy.svg';
import gamepadStatIcon from '../assets/icons/gamepad-stat.svg';

export type FriendshipState = 'add' | 'sent' | 'friend';

export interface PublicProfileProps {
  profileLookupId?: string;
  currentUserId?: string;
  initialState?: FriendshipState;
  name?: string;
  initial?: string;
  userId?: string;
  wins?: number;
  roundsPlayed?: number;
  isOnline?: boolean;
  onBack: () => void;
}

export function PublicProfile({
  profileLookupId,
  currentUserId,
  initialState = 'add',
  name = 'فهد الحربي',
  initial = 'ف',
  userId = '814203',
  wins = 9,
  roundsPlayed = 18,
  isOnline = true,
  onBack,
}: PublicProfileProps) {
  const isLiveLookup = isSupabaseConfigured && Boolean(profileLookupId);
  const [liveData, setLiveData] = useState<{
    id: string;
    name: string;
    avatarUrl: string | null;
    friendCode: string;
    wins: number;
    roundsPlayed: number;
    isOnline: boolean;
  } | null>(null);
  const [friendshipId, setFriendshipId] = useState<string | null>(null);
  const [friendshipState, setFriendshipState] = useState<FriendshipState>(initialState);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!isLiveLookup || !profileLookupId) return;
    let active = true;

    const load = async () => {
      const { profile } = await findProfileByFriendCode(profileLookupId);
      if (!active || !profile) return;
      const lastSeenMs = profile.last_seen_at ? new Date(profile.last_seen_at).getTime() : 0;
      setLiveData({
        id: profile.id,
        name: profile.display_name || 'لاعب',
        avatarUrl: profile.avatar_url,
        friendCode: profile.friend_code || profile.id.slice(0, 6).toUpperCase(),
        wins: profile.wins ?? 0,
        roundsPlayed: profile.games_played ?? 0,
        isOnline: lastSeenMs > 0 && Date.now() - lastSeenMs < 5 * 60 * 1000,
      });

      if (currentUserId && currentUserId !== profile.id) {
        const rel = await getFriendshipStatus(currentUserId, profile.id);
        if (!active) return;
        setFriendshipId(rel.friendshipId);
        setFriendshipState(rel.state === 'incoming' ? 'add' : rel.state);
      }
    };

    void load();
    return () => {
      active = false;
    };
  }, [isLiveLookup, profileLookupId, currentUserId]);

  const displayName = liveData?.name ?? name;
  const displayInitial = liveData ? displayName.trim().charAt(0) : initial;
  const displayCode = liveData?.friendCode ?? userId;
  const displayWins = liveData ? liveData.wins : isLiveLookup ? 0 : wins;
  const displayRounds = liveData ? liveData.roundsPlayed : isLiveLookup ? 0 : roundsPlayed;
  const displayOnline = liveData ? liveData.isOnline : isLiveLookup ? false : isOnline;

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 2000);
  };

  const handleCopyId = async () => {
    try {
      await navigator.clipboard.writeText(displayCode);
    } catch {
      // ignore
    }
    showToast('تم نسخ المعرّف');
  };

  const handleShare = async () => {
    const url = `${window.location.origin}/profile/public?id=${encodeURIComponent(displayCode)}`;
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      // ignore
    }
    showToast('تم نسخ رابط الملف الشخصي');
  };

  const handleFriendshipAction = async () => {
    if (friendshipState === 'add') {
      if (isLiveLookup && liveData) {
        const res = await sendFriendRequest(liveData.id);
        if (!res.ok) {
          showToast(res.error || 'تعذر إرسال الطلب');
          return;
        }
        setFriendshipId(res.friendshipId);
      }
      setFriendshipState('sent');
      showToast('تم إرسال طلب الصداقة');
      return;
    }
    if (friendshipState === 'sent' && isLiveLookup && friendshipId) {
      const res = await removeFriend(friendshipId);
      if (!res.ok) {
        showToast(res.error || 'تعذر إلغاء الطلب');
        return;
      }
      setFriendshipId(null);
      setFriendshipState('add');
      showToast('تم إلغاء الطلب');
      return;
    }
    if (friendshipState === 'friend') {
      if (isLiveLookup && friendshipId) {
        const res = await removeFriend(friendshipId);
        if (!res.ok) {
          showToast(res.error || 'تعذرت إزالة الصديق');
          return;
        }
        setFriendshipId(null);
      }
      setFriendshipState('add');
      showToast('تمت إزالة الصديق');
    }
  };

  return (
    <div className="tab-shell" dir="rtl">
      <div className="profile-ambient-glow" aria-hidden="true" />

      <div className="tab-page public-profile-page">
        {/* Top Bar (60:384) */}
        <header className="public-topbar">
          <button
            type="button"
            className="lobby-icon-btn rim-button"
            onClick={onBack}
            aria-label="رجوع"
          >
            <img src={arrowBackIcon} alt="" width={17} height={17} aria-hidden="true" />
          </button>

          <button
            type="button"
            className="lobby-icon-btn rim-button"
            onClick={handleShare}
            aria-label="مشاركة الملف الشخصي"
          >
            <img src={shareIcon} alt="" width={16} height={16} aria-hidden="true" />
          </button>
        </header>

        <main className="public-content">
          {/* Identity Hero */}
          <section className="profile-hero">
            <div className="profile-avatar-ring profile-avatar-ring--signed">
              <div className="profile-avatar profile-avatar--signed">
                {liveData?.avatarUrl ? (
                  <img
                    src={liveData.avatarUrl}
                    alt=""
                    referrerPolicy="no-referrer"
                    style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }}
                  />
                ) : (
                  <span className="profile-avatar__letter">{displayInitial}</span>
                )}
              </div>
              {displayOnline && (
                <span className="public-online-ring-dot" aria-hidden="true" />
              )}
            </div>

            <div className="profile-identity">
              <h1 className="profile-name">{displayName}</h1>
              <div className="profile-badges">
                {displayOnline && (
                  <span className="public-online-pill rim-emerald">
                    <span className="public-online-dot" aria-hidden="true" />
                    <span>متصل الآن</span>
                  </span>
                )}
                <button
                  type="button"
                  className="profile-id-pill rim-subtle"
                  onClick={handleCopyId}
                >
                  <span dir="ltr">ID: {displayCode}</span>
                  <img src={copyIdIcon} alt="" width={11} height={11} aria-hidden="true" />
                </button>
              </div>
            </div>
          </section>

          {/* Stats Bento Card (matching 60:420) */}
          <section className="profile-bento rim-card" aria-label="الإحصائيات">
            <div className="profile-bento__cell">
              <span className="profile-bento__value">{displayRounds}</span>
              <span className="profile-bento__label">
                <img src={gamepadStatIcon} alt="" width={13} height={13} aria-hidden="true" />
                <span>الجولات الملعوبة</span>
              </span>
            </div>

            <span className="profile-bento__divider" aria-hidden="true" />

            <div className="profile-bento__cell">
              <span className="profile-bento__value profile-bento__value--emerald">
                {displayWins}
              </span>
              <span className="profile-bento__label profile-bento__label--emerald">
                <img src={trophyIcon} alt="" width={13} height={13} aria-hidden="true" />
                <span>مرات الفوز</span>
              </span>
            </div>
          </section>
        </main>

        {/* Friendship Action Footer (per note 60:439) */}
        <footer className="spy-footer">
          <div className="spy-footer__inner">
            {friendshipState === 'add' && (
              <PrimaryCTA
                label="إضافة صديق"
                variant="default"
                onClick={handleFriendshipAction}
              />
            )}
            {friendshipState === 'sent' && (
              <PrimaryCTA
                label="تم إرسال الطلب"
                variant="waiting"
                onClick={() => {}}
              />
            )}
            {friendshipState === 'friend' && (
              <button
                type="button"
                className="profile-logout-btn"
                onClick={handleFriendshipAction}
              >
                إزالة صديق
              </button>
            )}
          </div>
        </footer>
      </div>

      {toastMessage && (
        <div className="lobby-toast-wrap">
          <Toast type="success" message={toastMessage} />
        </div>
      )}
    </div>
  );
}

export default PublicProfile;
