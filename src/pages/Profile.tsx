import { useEffect, useRef, useState } from 'react';
import { PrimaryCTA } from '../components/PrimaryCTA';
import { EditPhotoSheet } from '../components/profile/EditPhotoSheet';
import { IosInstallSheet } from '../components/IosInstallSheet';
import { ConfirmExitModal } from '../components/lobby/ConfirmExitModal';
import { Toast } from '../components/Toast';
import { useToast } from '../hooks/useToast';
import { playCue } from '../lib/feedback';
import { linkOrSignInWithGoogle } from '../lib/auth';
import { usePwaInstall } from '../hooks/usePwaInstall';
import type { AuthUser } from '../components/AuthModal';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import {
  removeAvatar,
  syncGoogleAvatar,
  updateDisplayName,
  uploadAvatar,
} from '../lib/profile';
import {
  fetchFriendsAndRequests,
  subscribeToFriendships,
} from '../lib/social';
import {
  isNotifInvitesEnabled,
  isNotifUpdatesEnabled,
  setNotifInvitesEnabled,
  setNotifUpdatesEnabled,
} from '../lib/preferences';
import {
  getNotificationPermission,
  requestNotificationPermission,
  subscribeToWebPush,
  syncNotificationPrefsToProfile,
  unsubscribeFromWebPush,
} from '../lib/notifications';
import userIcon from '../assets/icons/user.svg';
import shareIcon from '../assets/icons/share.svg';
import cameraIcon from '../assets/icons/camera.svg';
import editPencilIcon from '../assets/icons/edit-pencil.svg';
import googleMonoIcon from '../assets/icons/google-mono.svg';
import copyIdIcon from '../assets/icons/copy-id.svg';
import checkToastIcon from '../assets/icons/check-toast.svg';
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

export interface ProfileProps {
  user: AuthUser | null;
  onOpenAuth: () => void;
  onSignOut: () => void;
  onUpdateUser?: (nextUser: AuthUser) => void;
  onOpenFriends: () => void;
}

export function Profile({
  user,
  onOpenAuth,
  onSignOut,
  onUpdateUser,
  onOpenFriends,
}: ProfileProps) {
  const isSignedIn = Boolean(user);
  const isGoogleVerified = user?.mode === 'google';
  const [linkingGoogle, setLinkingGoogle] = useState(false);
  const [profileStats, setProfileStats] = useState<{
    displayName: string | null;
    avatarUrl: string | null;
    friendCode: string | null;
    gamesPlayed: number;
    wins: number;
  } | null>(null);
  const [liveFriendsPreview, setLiveFriendsPreview] = useState<{
    initials: string[];
    requestsCount: number;
  } | null>(null);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase || !user?.id) {
      setProfileStats(null);
      setLiveFriendsPreview(null);
      return;
    }
    let cancelled = false;
    supabase
      .from('profiles')
      .select('display_name, avatar_url, friend_code, games_played, wins')
      .eq('id', user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (cancelled || !data) return;
        setProfileStats({
          displayName: data.display_name || null,
          avatarUrl: data.avatar_url || null,
          friendCode: data.friend_code || null,
          gamesPlayed: data.games_played ?? 0,
          wins: data.wins ?? 0,
        });
      });

    const loadSocial = async () => {
      const { friends, incomingRequests } = await fetchFriendsAndRequests(user.id!);
      if (cancelled) return;
      setLiveFriendsPreview({
        initials: friends.slice(0, 3).map((f) => (f.profile.display_name || 'ل').trim().charAt(0)),
        requestsCount: incomingRequests.length,
      });
    };

    void loadSocial();
    const unsub = subscribeToFriendships(user.id, () => {
      void loadSocial();
    });

    return () => {
      cancelled = true;
      unsub();
    };
  }, [user?.id]);

  const isLiveProfile = isSupabaseConfigured && Boolean(user?.id);
  const displayName = profileStats?.displayName?.trim() || user?.name?.trim() || 'زائر';
  const avatarUrl = profileStats?.avatarUrl ?? user?.avatarUrl ?? null;
  const initial = displayName.charAt(0);
  const userId = profileStats?.friendCode || (user?.id ? user.id.replace(/-/g, '').slice(0, 6).toUpperCase() : '492081');
  const gamesPlayedValue = profileStats ? profileStats.gamesPlayed : isLiveProfile ? 0 : 24;
  const winsValue = profileStats ? profileStats.wins : isLiveProfile ? 0 : 11;
  const previewInitials = isLiveProfile
    ? (liveFriendsPreview?.initials ?? [])
    : ['ف', 'ن', 'خ'];
  const previewRequestsCount = isLiveProfile
    ? (liveFriendsPreview?.requestsCount ?? 0)
    : 2;

  const [photoSheetOpen, setPhotoSheetOpen] = useState(false);
  const [editNameOpen, setEditNameOpen] = useState(false);
  const [nameDraft, setNameDraft] = useState('');
  const [savingName, setSavingName] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(() => readBoolPref(SOUND_KEY, true));
  const [hapticsEnabled, setHapticsEnabled] = useState(() => readBoolPref(HAPTICS_KEY, true));
  const [notifInvites, setNotifInvites] = useState(() => isNotifInvitesEnabled());
  const [notifUpdates, setNotifUpdates] = useState(() => isNotifUpdatesEnabled());
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const { toast, showToast } = useToast(2400);
  const [idCopied, setIdCopied] = useState(false);
  const idCopyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (idCopyTimerRef.current !== null) {
        window.clearTimeout(idCopyTimerRef.current);
      }
    };
  }, []);
  const { isInstalled, iosSheetOpen, setIosSheetOpen, promptInstall } =
    usePwaInstall();

  const showPwaBanner = !isInstalled;

  const handleToggleNotification = async (
    kind: 'invites' | 'updates',
    currentValue: boolean,
    setState: React.Dispatch<React.SetStateAction<boolean>>,
    persist: (enabled: boolean) => void,
  ) => {
    const nextInvites = kind === 'invites' ? !currentValue : notifInvites;
    const nextUpdates = kind === 'updates' ? !currentValue : notifUpdates;

    if (currentValue) {
      setState(false);
      persist(false);
      if (user?.id) {
        void syncNotificationPrefsToProfile(user.id, {
          invites: nextInvites,
          updates: nextUpdates,
        });
      }
      if (!nextInvites && !nextUpdates) {
        void unsubscribeFromWebPush();
      }
      return;
    }

    const perm = getNotificationPermission();
    if (perm === 'unsupported') {
      setState(false);
      persist(false);
      showToast('متصفحك لا يدعم الإشعارات', 'error');
      return;
    }
    if (perm === 'denied') {
      setState(false);
      persist(false);
      showToast('الإشعارات محظورة — فعّلها من إعدادات المتصفح', 'error');
      return;
    }
    if (perm === 'default') {
      const result = await requestNotificationPermission();
      if (result !== 'granted') {
        setState(false);
        persist(false);
        showToast(
          result === 'denied'
            ? 'الإشعارات محظورة — فعّلها من إعدادات المتصفح'
            : 'لم يتم منح إذن الإشعارات',
          'error',
        );
        return;
      }
    }

    setState(true);
    persist(true);
    if (user?.id) {
      void syncNotificationPrefsToProfile(user.id, {
        invites: nextInvites,
        updates: nextUpdates,
      });
      void subscribeToWebPush(user.id);
    }
    showToast('تم تفعيل إشعارات المتصفح');
  };
  const togglePref = (key: string, setter: React.Dispatch<React.SetStateAction<boolean>>) => {
    setter((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(key, String(next));
      } catch {
        // ignore
      }
      if (key === SOUND_KEY) {
        playCue(next ? 'toggle-on' : 'toggle-off', { skipSoundGate: next });
      } else if (key === HAPTICS_KEY) {
        playCue(next ? 'toggle-on' : 'toggle-off', { skipHaptics: !next });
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
    playCue('copy');
    setIdCopied(true);
    if (idCopyTimerRef.current !== null) {
      window.clearTimeout(idCopyTimerRef.current);
    }
    idCopyTimerRef.current = window.setTimeout(() => {
      setIdCopied(false);
      idCopyTimerRef.current = null;
    }, 1800);
    showToast('تم نسخ المعرّف');
  };

  const handleShareProfile = async () => {
    const profileId = profileStats?.friendCode || user?.id || userId;
    const url = `${window.location.origin}/profile/public?id=${encodeURIComponent(profileId)}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `صحبة — ${displayName}`,
          text: `شاهد ملف ${displayName} في صحبة`,
          url,
        });
        return;
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      // ignore
    }
    showToast('تم نسخ رابط الملف الشخصي');
  };

  const handleSaveName = async () => {
    const trimmed = nameDraft.trim();
    if (!trimmed || savingName) return;
    setSavingName(true);

    if (isSupabaseConfigured && supabase && user?.id) {
      const res = await updateDisplayName(user.id, trimmed);
      if (!res.ok) {
        setSavingName(false);
        showToast('تعذر تحديث الاسم، حاول مرة أخرى', 'error');
        return;
      }
    }

    setProfileStats((prev) =>
      prev
        ? { ...prev, displayName: trimmed }
        : {
            displayName: trimmed,
            avatarUrl,
            friendCode: null,
            gamesPlayed: gamesPlayedValue,
            wins: winsValue,
          },
    );

    if (user) {
      onUpdateUser?.({ ...user, name: trimmed });
    }

    setSavingName(false);
    setEditNameOpen(false);
    showToast('تم تحديث الاسم');
  };

  const handleInstallPWA = async () => {
    const outcome = await promptInstall();
    if (outcome === 'accepted') {
      showToast('تم تثبيت تطبيق صحبة بنجاح');
    } else if (outcome === 'unavailable') {
      showToast('للتثبيت، افتح قائمة المتصفح (⋮) واختر تثبيت التطبيق');
    }
  };

  const handleGoogleUpgrade = async () => {
    if (linkingGoogle) return;
    if (!isSupabaseConfigured) {
      onOpenAuth();
      return;
    }
    setLinkingGoogle(true);
    const { error } = await linkOrSignInWithGoogle();
    setLinkingGoogle(false);
    if (error) {
      showToast('تعذر ربط حساب Google، يرجى المحاولة مرة أخرى.', 'error');
    }
  };

  return (
    <div className="tab-shell" dir="rtl">
      <div className={isGoogleVerified ? 'profile-ambient-mist' : 'profile-guest-mist'} aria-hidden="true" />
      {isGoogleVerified && <div className="profile-core-glow" aria-hidden="true" />}

      <div className="tab-page profile-page">
        {/* Top Bar (56:268 / 56:390) */}
        <header className="tab-header">
          <h1 className="tab-header__title">حسابي</h1>

          {isGoogleVerified && (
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
                  isGoogleVerified ? 'profile-avatar-ring--signed' : 'rim-subtle'
                }`}
                onClick={() => setPhotoSheetOpen(true)}
                aria-label="تغيير الصورة"
              >
                <div className={`profile-avatar ${isGoogleVerified ? 'profile-avatar--signed' : ''}`}>
                  {avatarUrl ? (
                    <img
                      src={avatarUrl}
                      alt=""
                      referrerPolicy="no-referrer"
                      style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }}
                    />
                  ) : isGoogleVerified ? (
                    <span className="profile-avatar__letter">{initial}</span>
                  ) : (
                    <img src={userIcon} alt="" width={34} height={34} aria-hidden="true" />
                  )}
                </div>
              </button>

              <button
                type="button"
                className={`profile-camera-badge ${
                  isGoogleVerified ? 'profile-camera-badge--signed' : 'rim-button'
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
                  onClick={() => {
                    setNameDraft(displayName);
                    setEditNameOpen(true);
                  }}
                  aria-label="تعديل الاسم"
                >
                  <img src={editPencilIcon} alt="" width={12} height={12} aria-hidden="true" />
                </button>
              </div>

              {isGoogleVerified ? (
                <div className="profile-badges">
                  <button
                    type="button"
                    className={`profile-id-pill ${idCopied ? 'rim-emerald' : 'rim-subtle'}`}
                    data-copied={idCopied ? 'true' : 'false'}
                    onClick={handleCopyId}
                  >
                    <span dir="ltr">ID: {userId}</span>
                    <img
                      src={idCopied ? checkToastIcon : copyIdIcon}
                      alt=""
                      width={11}
                      height={11}
                      aria-hidden="true"
                    />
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

          {isGoogleVerified ? (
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
                    {previewInitials.length > 0 && (
                      <div className="profile-avatar-stack" aria-hidden="true">
                        {previewInitials.map((ch, idx) => (
                          <span
                            key={`${ch}-${idx}`}
                            className={`profile-stack-avatar profile-stack-avatar--${idx + 1}`}
                          >
                            {ch}
                          </span>
                        ))}
                      </div>
                    )}
                    {previewRequestsCount > 0 && (
                      <span className="profile-requests-badge rim-emerald">
                        {previewRequestsCount} {previewRequestsCount === 1 ? 'طلب' : 'طلبات'}
                      </span>
                    )}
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
                label={linkingGoogle ? 'جارٍ التحويل...' : 'ربط / المتابعة باستخدام Google'}
                variant={linkingGoogle ? 'waiting' : 'default'}
                disabled={linkingGoogle}
                onClick={() => {
                  void handleGoogleUpgrade();
                }}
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
                onClick={() => {
                  void handleInstallPWA();
                }}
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
              {isSignedIn && user?.mode === 'google' ? (
                <button
                  type="button"
                  role="switch"
                  aria-checked={notifInvites}
                  className="profile-pref-row"
                  onClick={() => {
                    void handleToggleNotification(
                      'invites',
                      notifInvites,
                      setNotifInvites,
                      setNotifInvitesEnabled,
                    );
                  }}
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
                onClick={() => {
                  void handleToggleNotification(
                    'updates',
                    notifUpdates,
                    setNotifUpdates,
                    setNotifUpdatesEnabled,
                  );
                }}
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
              setLogoutConfirmOpen(true);
            }}
          >
            <img src={logoutRtlIcon} alt="" width={16} height={16} aria-hidden="true" />
            <span>تسجيل الخروج</span>
          </button>
        </main>
      </div>

      <EditPhotoSheet
        open={photoSheetOpen}
        isGuest={!isSignedIn || user?.mode === 'guest'}
        initial={initial}
        avatarUrl={avatarUrl}
        uploading={uploadingPhoto}
        onClose={() => {
          if (!uploadingPhoto) setPhotoSheetOpen(false);
        }}
        onUploadDevice={() => {
          setPhotoSheetOpen(false);
          showToast('تم اختيار الصورة (تجريبي)', 'success');
        }}
        onFileSelected={(file) => {
          if (uploadingPhoto) return;
          if (file.size > 5 * 1024 * 1024) {
            showToast('حجم الصورة يجب ألا يتجاوز 5 ميجابايت', 'error');
            return;
          }
          if (!isLiveProfile || !user?.id) {
            setPhotoSheetOpen(false);
            showToast('تم اختيار الصورة (تجريبي)', 'success');
            return;
          }
          setUploadingPhoto(true);
          void (async () => {
            try {
              const res = await uploadAvatar(user.id!, file);
              if (!res.ok || !res.url) {
                showToast(res.error || 'تعذر رفع الصورة', 'error');
                return;
              }
              setProfileStats((prev) =>
                prev
                  ? { ...prev, avatarUrl: res.url }
                  : { displayName, avatarUrl: res.url, friendCode: null, gamesPlayed: gamesPlayedValue, wins: winsValue },
              );
              onUpdateUser?.({ ...user, avatarUrl: res.url });
              setPhotoSheetOpen(false);
              showToast('تم تحديث الصورة', 'success');
            } finally {
              setUploadingPhoto(false);
            }
          })();
        }}
        onSyncGoogle={() => {
          if (uploadingPhoto) return;
          if (!isLiveProfile || !user?.id) {
            setPhotoSheetOpen(false);
            showToast('تمت المزامنة من Google', 'success');
            return;
          }
          setUploadingPhoto(true);
          void (async () => {
            try {
              const res = await syncGoogleAvatar(user.id!);
              if (!res.ok || !res.url) {
                showToast(res.error || 'تعذرت المزامنة من Google', 'error');
                return;
              }
              setProfileStats((prev) =>
                prev
                  ? { ...prev, avatarUrl: res.url }
                  : { displayName, avatarUrl: res.url, friendCode: null, gamesPlayed: gamesPlayedValue, wins: winsValue },
              );
              onUpdateUser?.({ ...user, avatarUrl: res.url });
              setPhotoSheetOpen(false);
              showToast('تمت المزامنة من Google', 'success');
            } finally {
              setUploadingPhoto(false);
            }
          })();
        }}
        onRemovePhoto={() => {
          if (uploadingPhoto) return;
          if (!isLiveProfile || !user?.id) {
            setPhotoSheetOpen(false);
            showToast('تم حذف الصورة', 'success');
            return;
          }
          setUploadingPhoto(true);
          void (async () => {
            try {
              const res = await removeAvatar(user.id!);
              if (!res.ok) {
                showToast(res.error || 'تعذر حذف الصورة', 'error');
                return;
              }
              setProfileStats((prev) =>
                prev
                  ? { ...prev, avatarUrl: null }
                  : { displayName, avatarUrl: null, friendCode: null, gamesPlayed: gamesPlayedValue, wins: winsValue },
              );
              onUpdateUser?.({ ...user, avatarUrl: null });
              setPhotoSheetOpen(false);
              showToast('تم حذف الصورة', 'success');
            } finally {
              setUploadingPhoto(false);
            }
          })();
        }}
      />

      {editNameOpen && (
        <div
          className="auth-backdrop confirm-exit-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditNameOpen(false);
          }}
          role="dialog"
          aria-modal="true"
          aria-label="تعديل الاسم"
          dir="rtl"
        >
          <div className="confirm-exit-dialog rim-card">
            <div className="confirm-exit-copy" style={{ width: '100%' }}>
              <h2 className="confirm-exit-title">تعديل الاسم</h2>
              <p className="confirm-exit-subtitle">
                أدخل الاسم الذي سيظهر للاعبين داخل الغرفة
              </p>
            </div>

            <div className="auth-input-wrap" style={{ width: '100%' }}>
              <input
                type="text"
                maxLength={24}
                value={nameDraft}
                onChange={(e) => setNameDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') void handleSaveName();
                  if (e.key === 'Escape') setEditNameOpen(false);
                }}
                placeholder="أدخل اسمك"
                aria-label="أدخل اسمك"
                className="auth-input"
                autoFocus
                style={{ paddingRight: 16 }}
              />
            </div>

            <div className="confirm-exit-actions">
              <button
                type="button"
                className="confirm-exit-btn confirm-exit-btn--cancel rim-button"
                onClick={() => setEditNameOpen(false)}
              >
                إلغاء
              </button>
              <button
                type="button"
                className="confirm-exit-btn rim-emerald"
                style={{
                  background: 'linear-gradient(180deg, #34d399 0%, #10b981 55%, #059669 100%)',
                  color: '#052e16',
                  fontWeight: 700,
                }}
                disabled={!nameDraft.trim() || savingName}
                onClick={() => {
                  void handleSaveName();
                }}
              >
                حفظ
              </button>
            </div>
          </div>
        </div>
      )}

      <IosInstallSheet
        open={iosSheetOpen}
        onClose={() => setIosSheetOpen(false)}
      />

      <ConfirmExitModal
        open={logoutConfirmOpen}
        title="تسجيل الخروج؟"
        subtitle="هل أنت متأكد من رغبتك في تسجيل الخروج من حسابك؟"
        confirmLabel="تسجيل الخروج"
        cancelLabel="إلغاء"
        onCancel={() => setLogoutConfirmOpen(false)}
        onConfirm={() => {
          setLogoutConfirmOpen(false);
          if (isSignedIn) {
            onSignOut();
          } else {
            showToast('تم تسجيل الخروج من جلسة الضيف', 'success');
          }
        }}
      />

      {toast && (
        <div className="lobby-toast-wrap">
          <Toast type={toast.type} message={toast.message} />
        </div>
      )}
    </div>
  );
}

export default Profile;
