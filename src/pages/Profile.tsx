import { useEffect, useState } from 'react';
import { BottomNav, type BottomNavTab } from '../components/BottomNav';
import { PrimaryCTA } from '../components/PrimaryCTA';
import { EditPhotoSheet } from '../components/profile/EditPhotoSheet';
import { Toast } from '../components/Toast';
import type { AuthUser } from '../components/AuthModal';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import userIcon from '../assets/icons/user.svg';
import shareIcon from '../assets/icons/share.svg';
import cameraIcon from '../assets/icons/camera.svg';
import editPencilIcon from '../assets/icons/edit-pencil.svg';
import googleMonoIcon from '../assets/icons/google-mono.svg';
import copyIdIcon from '../assets/icons/copy-id.svg';
import trophyIcon from '../assets/icons/trophy.svg';
import gamepadStatIcon from '../assets/icons/gamepad-stat.svg';
import chevronLeftIcon from '../assets/icons/chevron-left-rtl.svg';
import pwaDownloadIcon from '../assets/icons/pwa-download.svg';
import soundProfileIcon from '../assets/icons/sound-profile.svg';
import bellInviteIcon from '../assets/icons/bell-invite.svg';
import bellInviteMutedIcon from '../assets/icons/bell-invite-muted.svg';
import sparkleUpdatesIcon from '../assets/icons/sparkle-updates.svg';
import perkStatsIcon from '../assets/icons/perk-stats.svg';
import perkFriendsIcon from '../assets/icons/perk-friends.svg';
import perkIdIcon from '../assets/icons/perk-id.svg';
import logoutRtlIcon from '../assets/icons/logout-rtl.svg';

const SOUND_KEY = 'suhbav1_sound_enabled';
const HAPTICS_KEY = 'suhbav1_haptics_enabled';
const NOTIF_INVITES_KEY = 'suhbav1_notif_invites';
const NOTIF_UPDATES_KEY = 'suhbav1_notif_updates';

function readBoolPref(key: string, fallback: boolean): boolean {
  try {
    const raw = localStorage.getItem(key);
    if (raw === 'true') return true;
    if (raw === 'false') return false;
    return fallback;
  } catch {
    return fallback;
  }
}

function isStandalonePWA(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia?.('(display-mode: standalone)').matches ||
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

export interface ProfileProps {
  user: AuthUser | null;
  onOpenAuth: () => void;
  onSignOut: () => void;
  onOpenFriends: () => void;
  onNavigateTab: (tab: BottomNavTab) => void;
}

export function Profile({
  user,
  onOpenAuth,
  onSignOut,
  onOpenFriends,
  onNavigateTab,
}: ProfileProps) {
  const isSignedIn = Boolean(user);
  const [profileStats, setProfileStats] = useState<{
    displayName: string | null;
    gamesPlayed: number;
    wins: number;
  } | null>(null);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase || !user?.id) {
      setProfileStats(null);
      return;
    }
    let cancelled = false;
    supabase
      .from('profiles')
      .select('display_name, games_played, wins')
      .eq('id', user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (cancelled || !data) return;
        setProfileStats({
          displayName: data.display_name || null,
          gamesPlayed: data.games_played ?? 0,
          wins: data.wins ?? 0,
        });
      });
    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  const isLiveProfile = isSupabaseConfigured && Boolean(user?.id);
  const displayName = profileStats?.displayName?.trim() || user?.name?.trim() || 'زائر';
  const initial = displayName.charAt(0);
  const userId = user?.id ? user.id.replace(/-/g, '').slice(0, 6).toUpperCase() : '492081';
  const gamesPlayedValue = profileStats ? profileStats.gamesPlayed : isLiveProfile ? 0 : 24;
  const winsValue = profileStats ? profileStats.wins : isLiveProfile ? 0 : 11;

  const [photoSheetOpen, setPhotoSheetOpen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(() => readBoolPref(SOUND_KEY, true));
  const [hapticsEnabled, setHapticsEnabled] = useState(() => readBoolPref(HAPTICS_KEY, true));
  const [notifInvites, setNotifInvites] = useState(() => readBoolPref(NOTIF_INVITES_KEY, true));
  const [notifUpdates, setNotifUpdates] = useState(() => readBoolPref(NOTIF_UPDATES_KEY, false));
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showPwaBanner = !isStandalonePWA();

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 2000);
  };

  const togglePref = (key: string, setter: React.Dispatch<React.SetStateAction<boolean>>) => {
    setter((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(key, String(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const handleCopyId = async () => {
    try {
      await navigator.clipboard.writeText(userId);
    } catch {
      // ignore
    }
    showToast('تم نسخ المعرّف');
  };

  const handleShareProfile = () => {
    showToast('تم نسخ رابط الملف الشخصي');
  };

  const handleInstallPWA = () => {
    showToast('يمكنك التثبيت من قائمة المتصفح');
  };

  return (
    <div className="tab-shell" dir="rtl">
      <div className={isSignedIn ? 'profile-ambient-mist' : 'profile-guest-mist'} aria-hidden="true" />
      {isSignedIn && <div className="profile-core-glow" aria-hidden="true" />}

      <div className="tab-page profile-page">
        {/* Top Bar (56:268 / 56:390) */}
        <header className="tab-header">
          <h1 className="tab-header__title">حسابي</h1>

          {isSignedIn && (
            <button
              type="button"
              className="lobby-icon-btn rim-button"
              onClick={handleShareProfile}
              aria-label="مشاركة الملف الشخصي"
            >
              <img src={shareIcon} alt="" width={16} height={16} aria-hidden="true" />
            </button>
          )}
        </header>

        <main className="profile-content">
          {/* Identity Hero (56:274 / 56:393) */}
          <section className="profile-hero">
            <div className="profile-avatar-wrap">
              <button
                type="button"
                className={`profile-avatar-ring ${
                  isSignedIn ? 'profile-avatar-ring--signed' : 'rim-subtle'
                }`}
                onClick={() => setPhotoSheetOpen(true)}
                aria-label="تغيير الصورة"
              >
                <div className={`profile-avatar ${isSignedIn ? 'profile-avatar--signed' : ''}`}>
                  {isSignedIn ? (
                    <span className="profile-avatar__letter">{initial}</span>
                  ) : (
                    <img src={userIcon} alt="" width={34} height={34} aria-hidden="true" />
                  )}
                </div>
              </button>

              <button
                type="button"
                className={`profile-camera-badge ${
                  isSignedIn ? 'profile-camera-badge--signed' : 'rim-button'
                }`}
                onClick={() => setPhotoSheetOpen(true)}
                aria-label="تعديل الصورة"
              >
                <img src={cameraIcon} alt="" width={12} height={12} aria-hidden="true" />
              </button>
            </div>

            <div className="profile-identity">
              <div className="profile-name-row">
                <h2 className="profile-name">{displayName}</h2>
                <button
                  type="button"
                  className="profile-edit-btn rim-button"
                  onClick={() => showToast('تعديل الاسم قريباً')}
                  aria-label="تعديل الاسم"
                >
                  <img src={editPencilIcon} alt="" width={12} height={12} aria-hidden="true" />
                </button>
              </div>

              {isSignedIn ? (
                <div className="profile-badges">
                  <button
                    type="button"
                    className="profile-id-pill rim-subtle"
                    onClick={handleCopyId}
                  >
                    <span dir="ltr">ID: {userId}</span>
                    <img src={copyIdIcon} alt="" width={11} height={11} aria-hidden="true" />
                  </button>

                  <span className="profile-google-pill rim-subtle">
                    <img src={googleMonoIcon} alt="" width={11} height={11} aria-hidden="true" />
                    <span>Google</span>
                  </span>
                </div>
              ) : (
                <span className="profile-guest-pill rim-subtle">حساب ضيف</span>
              )}
            </div>
          </section>

          {isSignedIn ? (
            <>
              {/* Stats Bento Card (56:298) */}
              <section className="profile-bento rim-card" aria-label="الإحصائيات">
                <div className="profile-bento__cell">
                  <span className="profile-bento__value">{gamesPlayedValue}</span>
                  <span className="profile-bento__label">
                    <img src={gamepadStatIcon} alt="" width={13} height={13} aria-hidden="true" />
                    <span>الجولات الملعوبة</span>
                  </span>
                </div>

                <span className="profile-bento__divider" aria-hidden="true" />

                <div className="profile-bento__cell">
                  <span className="profile-bento__value profile-bento__value--emerald">{winsValue}</span>
                  <span className="profile-bento__label profile-bento__label--emerald">
                    <img src={trophyIcon} alt="" width={13} height={13} aria-hidden="true" />
                    <span>مرات الفوز</span>
                  </span>
                </div>
              </section>

              {/* Live Friends Card (56:313) */}
              <button
                type="button"
                className="profile-friends-card rim-emerald"
                onClick={onOpenFriends}
              >
                <div className="profile-friends-card__copy">
                  <span className="profile-friends-card__title">الأصدقاء</span>
                  <span className="profile-friends-card__sub">أضف أصدقاءك وادعهم لغرفتك</span>
                </div>

                <div className="profile-friends-card__preview">
                  <div className="profile-friends-card__meta">
                    <div className="profile-avatar-stack" aria-hidden="true">
                      <span className="profile-stack-avatar profile-stack-avatar--1">ف</span>
                      <span className="profile-stack-avatar profile-stack-avatar--2">ن</span>
                      <span className="profile-stack-avatar profile-stack-avatar--3">خ</span>
                    </div>
                    <span className="profile-requests-badge rim-emerald">2 طلبات</span>
                  </div>
                  <img
                    src={chevronLeftIcon}
                    alt=""
                    width={15}
                    height={15}
                    aria-hidden="true"
                  />
                </div>
              </button>
            </>
          ) : (
            /* Guest Upgrade Card (56:411) */
            <section className="profile-upgrade-card rim-emerald">
              <div className="profile-perks-row">
                <span className="profile-perk-pill rim-emerald">
                  <img src={perkIdIcon} alt="" width={11} height={11} aria-hidden="true" />
                  <span>معرّف خاص</span>
                </span>
                <span className="profile-perk-pill rim-emerald">
                  <img src={perkFriendsIcon} alt="" width={11} height={11} aria-hidden="true" />
                  <span>الأصدقاء</span>
                </span>
                <span className="profile-perk-pill rim-emerald">
                  <img src={perkStatsIcon} alt="" width={11} height={11} aria-hidden="true" />
                  <span>حفظ الإحصائيات</span>
                </span>
              </div>

              <div className="profile-upgrade-copy">
                <h3 className="profile-upgrade-title">احفظ بياناتك وافتح كامل المزايا</h3>
                <p className="profile-upgrade-desc">
                  سجّل الدخول بحساب Google حتى لا تفقد تقدمك.
                </p>
              </div>

              <PrimaryCTA
                label="المتابعة باستخدام Google"
                variant="default"
                onClick={onOpenAuth}
              />
            </section>
          )}

          {/* Conditional PWA Install Banner (per note 59:367) */}
          {showPwaBanner && (
            <section className="profile-pwa-card rim-emerald">
              <div className="profile-pwa-info">
                <span className="profile-pref-icon rim-emerald" aria-hidden="true">
                  <img src={pwaDownloadIcon} alt="" width={16} height={16} />
                </span>
                <div className="profile-pref-text">
                  <span className="profile-pwa-title">تثبيت تطبيق صحبة</span>
                  <span className="profile-pwa-sub">أضف المنصة لشاشتك الرئيسية لتجربة أسرع.</span>
                </div>
              </div>

              <button
                type="button"
                className="profile-pwa-btn"
                onClick={handleInstallPWA}
              >
                تثبيت
              </button>
            </section>
          )}

          {/* Sound Group (59:266 / 59:322) + Haptics (kept per user preference) */}
          <section className="profile-section" aria-label="الصوت">
            <h3 className="profile-section__label">الصوت</h3>
            <div className="profile-prefs-card rim-card">
              <button
                type="button"
                role="switch"
                aria-checked={soundEnabled}
                className="profile-pref-row"
                onClick={() => togglePref(SOUND_KEY, setSoundEnabled)}
              >
                <span className="profile-pref-main">
                  <span className="profile-pref-icon rim-emerald" aria-hidden="true">
                    <img src={soundProfileIcon} alt="" width={16} height={16} />
                  </span>
                  <span className="profile-pref-text">
                    <span className="profile-pref-title">المؤثرات الصوتية</span>
                    <span className="profile-pref-sub">أصوات الأزرار والأدوار</span>
                  </span>
                </span>
                <span
                  className={`suhba-switch ${soundEnabled ? 'suhba-switch--on' : 'suhba-switch--off'}`}
                  aria-hidden="true"
                >
                  <span className="suhba-switch__thumb" />
                </span>
              </button>

              <div className="vote-hairline" aria-hidden="true" />

              <button
                type="button"
                role="switch"
                aria-checked={hapticsEnabled}
                className="profile-pref-row"
                onClick={() => togglePref(HAPTICS_KEY, setHapticsEnabled)}
              >
                <span className="profile-pref-main">
                  <span className="profile-pref-icon rim-subtle" aria-hidden="true">
                    <span className="profile-haptics-dot" />
                  </span>
                  <span className="profile-pref-text">
                    <span className="profile-pref-title">الاهتزاز اللمسي</span>
                    <span className="profile-pref-sub">تفاعل خفيف عند الضغط</span>
                  </span>
                </span>
                <span
                  className={`suhba-switch ${hapticsEnabled ? 'suhba-switch--on' : 'suhba-switch--off'}`}
                  aria-hidden="true"
                >
                  <span className="suhba-switch__thumb" />
                </span>
              </button>
            </div>
          </section>

          {/* Notifications Group (59:280 / 59:336) */}
          <section className="profile-section" aria-label="الإشعارات">
            <div className="profile-section__head">
              <h3 className="profile-section__label">الإشعارات</h3>
              <span className="profile-section__meta">إشعارات المتصفح</span>
            </div>

            <div className="profile-prefs-card rim-card">
              {isSignedIn ? (
                <button
                  type="button"
                  role="switch"
                  aria-checked={notifInvites}
                  className="profile-pref-row"
                  onClick={() => togglePref(NOTIF_INVITES_KEY, setNotifInvites)}
                >
                  <span className="profile-pref-main">
                    <span className="profile-pref-icon rim-emerald" aria-hidden="true">
                      <img src={bellInviteIcon} alt="" width={16} height={16} />
                    </span>
                    <span className="profile-pref-text">
                      <span className="profile-pref-title">دعوات الأصدقاء</span>
                      <span className="profile-pref-sub">طلبات الصداقة ودعوات الغرف</span>
                    </span>
                  </span>
                  <span
                    className={`suhba-switch ${notifInvites ? 'suhba-switch--on' : 'suhba-switch--off'}`}
                    aria-hidden="true"
                  >
                    <span className="suhba-switch__thumb" />
                  </span>
                </button>
              ) : (
                <div className="profile-pref-row profile-pref-row--muted">
                  <span className="profile-pref-main">
                    <span className="profile-pref-icon profile-pref-icon--muted rim-subtle" aria-hidden="true">
                      <img src={bellInviteMutedIcon} alt="" width={16} height={16} />
                    </span>
                    <span className="profile-pref-text">
                      <span className="profile-pref-title profile-pref-title--muted">دعوات الأصدقاء</span>
                      <span className="profile-pref-sub profile-pref-sub--muted">طلبات الصداقة ودعوات الغرف</span>
                    </span>
                  </span>
                  <span className="profile-google-only-pill rim-subtle">لحسابات Google</span>
                </div>
              )}

              <div className="vote-hairline" aria-hidden="true" />

              <button
                type="button"
                role="switch"
                aria-checked={notifUpdates}
                className="profile-pref-row"
                onClick={() => togglePref(NOTIF_UPDATES_KEY, setNotifUpdates)}
              >
                <span className="profile-pref-main">
                  <span className="profile-pref-icon rim-emerald" aria-hidden="true">
                    <img src={sparkleUpdatesIcon} alt="" width={16} height={16} />
                  </span>
                  <span className="profile-pref-text">
                    <span className="profile-pref-title">العروض والتحديثات</span>
                    <span className="profile-pref-sub">ألعاب جديدة وتنبيهات المنصة</span>
                  </span>
                </span>
                <span
                  className={`suhba-switch ${notifUpdates ? 'suhba-switch--on' : 'suhba-switch--off'}`}
                  aria-hidden="true"
                >
                  <span className="suhba-switch__thumb" />
                </span>
              </button>
            </div>
          </section>

          {/* Logout Button (59:307 / 59:363) */}
          <button
            type="button"
            className="profile-logout-btn"
            onClick={() => {
              if (isSignedIn) {
                onSignOut();
              } else {
                showToast('تم تسجيل الخروج من جلسة الضيف');
              }
            }}
          >
            <img src={logoutRtlIcon} alt="" width={16} height={16} aria-hidden="true" />
            <span>تسجيل الخروج</span>
          </button>
        </main>
      </div>

      <BottomNav activeTab="profile" onTabChange={onNavigateTab} showHomeIndicator={false} />

      <EditPhotoSheet
        open={photoSheetOpen}
        isGuest={!isSignedIn}
        initial={initial}
        onClose={() => setPhotoSheetOpen(false)}
        onUploadDevice={() => {
          setPhotoSheetOpen(false);
          showToast('تم اختيار الصورة (تجريبي)');
        }}
        onSyncGoogle={() => {
          setPhotoSheetOpen(false);
          showToast('تمت المزامنة من Google');
        }}
        onRemovePhoto={() => {
          setPhotoSheetOpen(false);
          showToast('تم حذف الصورة');
        }}
      />

      {toastMessage && (
        <div className="lobby-toast-wrap">
          <Toast type="success" message={toastMessage} />
        </div>
      )}
    </div>
  );
}

export default Profile;
