import { useState } from 'react';
import { PrimaryCTA } from '../components/PrimaryCTA';
import { Toast } from '../components/Toast';
import arrowBackIcon from '../assets/icons/arrow-back-rtl.svg';
import shareIcon from '../assets/icons/share.svg';
import copyIdIcon from '../assets/icons/copy-id.svg';
import trophyIcon from '../assets/icons/trophy.svg';
import gamepadStatIcon from '../assets/icons/gamepad-stat.svg';

export type FriendshipState = 'add' | 'sent' | 'friend';

export interface PublicProfileProps {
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
  initialState = 'add',
  name = 'فهد الحربي',
  initial = 'ف',
  userId = '814203',
  wins = 9,
  roundsPlayed = 18,
  isOnline = true,
  onBack,
}: PublicProfileProps) {
  const [friendshipState, setFriendshipState] = useState<FriendshipState>(initialState);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 2000);
  };

  const handleCopyId = async () => {
    try {
      await navigator.clipboard.writeText(userId);
    } catch {
      // ignore
    }
    showToast('تم نسخ المعرّف');
  };

  const handleShare = () => {
    showToast('تم نسخ رابط الملف الشخصي');
  };

  const handleFriendshipAction = () => {
    if (friendshipState === 'add') {
      setFriendshipState('sent');
      showToast('تم إرسال طلب الصداقة');
      return;
    }
    if (friendshipState === 'friend') {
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
                <span className="profile-avatar__letter">{initial}</span>
              </div>
              {isOnline && (
                <span className="public-online-ring-dot" aria-hidden="true" />
              )}
            </div>

            <div className="profile-identity">
              <h1 className="profile-name">{name}</h1>
              <div className="profile-badges">
                {isOnline && (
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
                  <span dir="ltr">ID: {userId}</span>
                  <img src={copyIdIcon} alt="" width={11} height={11} aria-hidden="true" />
                </button>
              </div>
            </div>
          </section>

          {/* Stats Bento Card (matching 60:420) */}
          <section className="profile-bento rim-card" aria-label="الإحصائيات">
            <div className="profile-bento__cell">
              <span className="profile-bento__value">{roundsPlayed}</span>
              <span className="profile-bento__label">
                <img src={gamepadStatIcon} alt="" width={13} height={13} aria-hidden="true" />
                <span>الجولات الملعوبة</span>
              </span>
            </div>

            <span className="profile-bento__divider" aria-hidden="true" />

            <div className="profile-bento__cell">
              <span className="profile-bento__value profile-bento__value--emerald">
                {wins}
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
