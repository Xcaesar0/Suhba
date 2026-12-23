import { useMemo, useState } from 'react';
import { Toast } from '../components/Toast';
import { useToast } from '../hooks/useToast';
import { playCue } from '../lib/feedback';
import {
  isSameLocalDay,
  type UnifiedNotificationItem,
} from '../lib/social';
import arrowBackRtlIcon from '../assets/icons/arrow-back-rtl.svg';
import bellOffIcon from '../assets/icons/bell-off.svg';
import declineXIcon from '../assets/icons/decline-x.svg';
import gamepadMiniIcon from '../assets/icons/gamepad-mini.svg';
import sparkleUpdatesIcon from '../assets/icons/sparkle-updates.svg';

type NotifFilter = 'all' | 'invites' | 'friends' | 'updates';

const FILTERS: { id: NotifFilter; label: string }[] = [
  { id: 'all', label: 'الكل' },
  { id: 'invites', label: 'الدعوات' },
  { id: 'friends', label: 'الأصدقاء' },
  { id: 'updates', label: 'التحديثات' },
];

export interface NotificationsProps {
  isGoogleVerified: boolean;
  items: UnifiedNotificationItem[];
  loading?: boolean;
  onBack: () => void;
  onMarkRead: (item: UnifiedNotificationItem) => void;
  onMarkAllRead: () => void;
  onAcceptInvite: (item: UnifiedNotificationItem) => Promise<void> | void;
  onDeclineInvite: (item: UnifiedNotificationItem) => Promise<void> | void;
  onRespondFriendRequest: (
    item: UnifiedNotificationItem,
    accept: boolean,
  ) => Promise<void> | void;
  onOpenAuth?: () => void;
}

export function Notifications({
  isGoogleVerified,
  items,
  loading = false,
  onBack,
  onMarkRead,
  onMarkAllRead,
  onAcceptInvite,
  onDeclineInvite,
  onRespondFriendRequest,
  onOpenAuth,
}: NotificationsProps) {
  const [filter, setFilter] = useState<NotifFilter>('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const { toast, showToast } = useToast(2200);

  const hasUnreadInvites = useMemo(
    () => items.some((n) => n.kind === 'room_invite' && !n.isRead),
    [items],
  );
  const hasUnreadAny = useMemo(() => items.some((n) => !n.isRead), [items]);

  const filteredItems = useMemo(() => {
    if (filter === 'all') return items;
    if (filter === 'invites') return items.filter((n) => n.kind === 'room_invite');
    if (filter === 'friends') {
      return items.filter(
        (n) => n.kind === 'friend_request' || n.kind === 'friend_accepted',
      );
    }
    return items.filter((n) => n.kind === 'update');
  }, [items, filter]);

  const { todayItems, earlierItems } = useMemo(() => {
    const today: UnifiedNotificationItem[] = [];
    const earlier: UnifiedNotificationItem[] = [];
    for (const item of filteredItems) {
      if (isSameLocalDay(item.timestamp)) {
        today.push(item);
      } else {
        earlier.push(item);
      }
    }
    return { todayItems: today, earlierItems: earlier };
  }, [filteredItems]);

  const runAction = async (id: string, fn: () => Promise<void> | void) => {
    if (busyId) return;
    setBusyId(id);
    try {
      await fn();
    } finally {
      setBusyId(null);
    }
  };

  const renderItem = (item: UnifiedNotificationItem, idx: number, isEarlier: boolean) => {
    const isUnread = !item.isRead;
    const isBusy = busyId === item.id;
    const isPendingInvite = item.kind === 'room_invite' && item.isActionable;
    const isPendingFriend = item.kind === 'friend_request' && item.isActionable;

    if (isUnread || isPendingInvite || isPendingFriend) {
      return (
        <article
          key={item.id}
          className={`notif-card notif-card--unread ${isUnread ? 'rim-emerald' : 'rim-subtle'}`}
          onClick={() => {
            if (!isPendingInvite && !isPendingFriend && isUnread) {
              onMarkRead(item);
            }
          }}
        >
          <div className="notif-card__top">
            <div
              className={`notif-avatar ${
                item.kind === 'room_invite' ? 'notif-avatar--invite' : 'notif-avatar--friend'
              } rim-emerald`}
            >
              {item.avatarUrl ? (
                <img
                  src={item.avatarUrl}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="notif-avatar__img"
                />
              ) : (
                <span className="notif-avatar__letter">{item.initial}</span>
              )}
              {item.kind === 'room_invite' && (
                <span className="notif-mini-badge" aria-hidden="true">
                  <img src={gamepadMiniIcon} alt="" width={10} height={10} />
                </span>
              )}
            </div>

            <div className="notif-card__copy">
              <p className="notif-card__title">{item.title}</p>
              <p className="notif-card__time">{item.subtitle}</p>
            </div>

            {isUnread && <span className="notif-unread-dot" aria-label="غير مقروء" />}
          </div>

          {isPendingInvite && (
            <div className="notif-card__actions">
              <button
                type="button"
                className="notif-action-btn notif-action-btn--primary"
                disabled={isBusy}
                onClick={(e) => {
                  e.stopPropagation();
                  void runAction(item.id, () => onAcceptInvite(item));
                }}
              >
                {isBusy ? 'جارٍ...' : 'انضمام'}
              </button>
              <button
                type="button"
                className="notif-action-btn notif-action-btn--ghost rim-subtle"
                disabled={isBusy}
                onClick={(e) => {
                  e.stopPropagation();
                  void runAction(item.id, () => onDeclineInvite(item));
                }}
              >
                تجاهل
              </button>
            </div>
          )}

          {isPendingFriend && (
            <div className="notif-card__actions">
              <button
                type="button"
                className="notif-action-btn notif-action-btn--primary"
                disabled={isBusy}
                onClick={(e) => {
                  e.stopPropagation();
                  void runAction(item.id, () => onRespondFriendRequest(item, true));
                }}
              >
                {isBusy ? 'جارٍ...' : 'قبول'}
              </button>
              <button
                type="button"
                className="notif-decline-icon-btn"
                aria-label="رفض طلب الصداقة"
                disabled={isBusy}
                onClick={(e) => {
                  e.stopPropagation();
                  void runAction(item.id, () => onRespondFriendRequest(item, false));
                }}
              >
                <img src={declineXIcon} alt="" width={11} height={11} aria-hidden="true" />
              </button>
            </div>
          )}
        </article>
      );
    }

    return (
      <div key={item.id}>
        {idx > 0 && isEarlier && <div className="notif-hairline" aria-hidden="true" />}
        <article className="notif-row">
          {item.kind === 'update' ? (
            <span className="notif-row__badge rim-emerald" aria-hidden="true">
              <img src={sparkleUpdatesIcon} alt="" width={17} height={17} />
            </span>
          ) : (
            <span className="notif-row__avatar rim-subtle" aria-hidden="true">
              {item.avatarUrl ? (
                <img
                  src={item.avatarUrl}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="notif-avatar__img"
                />
              ) : (
                <span>{item.initial}</span>
              )}
            </span>
          )}

          <div className="notif-row__copy">
            <p className="notif-row__title">{item.title}</p>
            <p className="notif-row__time">{item.subtitle}</p>
          </div>
        </article>
      </div>
    );
  };

  const showEmpty = !isGoogleVerified || (!loading && filteredItems.length === 0);

  return (
    <div className="notif-shell" dir="rtl">
      <div className="notif-page">
        <header className="notif-topbar">
          <button
            type="button"
            className="lobby-icon-btn rim-button"
            onClick={() => {
              playCue('tap');
              onBack();
            }}
            aria-label="رجوع"
          >
            <img src={arrowBackRtlIcon} alt="" width={17} height={17} aria-hidden="true" />
          </button>

          <h1 className="notif-topbar__title">الإشعارات</h1>

          {isGoogleVerified && hasUnreadAny ? (
            <button
              type="button"
              className="notif-mark-all"
              onClick={() => {
                playCue('tap');
                onMarkAllRead();
                showToast('تم تعليم الكل كمقروء', 'success');
              }}
            >
              قراءة الكل
            </button>
          ) : (
            <span className="notif-topbar__spacer" aria-hidden="true" />
          )}
        </header>

        {isGoogleVerified && items.length > 0 && (
          <nav className="notif-filters" aria-label="تصفية الإشعارات">
            {FILTERS.map((f) => {
              const active = filter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  className={`notif-chip ${active ? 'notif-chip--active' : 'rim-subtle'}`}
                  aria-pressed={active}
                  onClick={() => {
                    playCue('tap');
                    setFilter(f.id);
                  }}
                >
                  {f.id === 'invites' && hasUnreadInvites && !active && (
                    <span className="notif-chip__dot" aria-hidden="true" />
                  )}
                  <span>{f.label}</span>
                </button>
              );
            })}
          </nav>
        )}

        {loading ? (
          <div className="notif-empty">
            <p className="notif-empty__sub">جارٍ تحميل الإشعارات...</p>
          </div>
        ) : showEmpty ? (
          <main className="notif-empty">
            <div className="notif-empty__glow" aria-hidden="true" />
            <span className="notif-empty__badge rim-emerald" aria-hidden="true">
              <img src={bellOffIcon} alt="" width={34} height={34} />
            </span>
            <div className="notif-empty__copy">
              <h2 className="notif-empty__title">لا توجد إشعارات حالياً</h2>
              <p className="notif-empty__sub">
                {isGoogleVerified
                  ? 'ستظهر هنا دعوات الغرف وطلبات الصداقة وآخر تحديثات صحبة.'
                  : 'سجّل الدخول بحساب Google لعرض دعوات الغرف وطلبات الصداقة.'}
              </p>
            </div>
            {!isGoogleVerified && onOpenAuth && (
              <button
                type="button"
                className="notif-action-btn notif-action-btn--primary"
                style={{ marginTop: 12, padding: '10px 20px', fontSize: 13 }}
                onClick={onOpenAuth}
              >
                المتابعة باستخدام Google
              </button>
            )}
          </main>
        ) : (
          <main className="notif-list">
            {todayItems.length > 0 && (
              <section className="notif-group" aria-label="اليوم">
                <h2 className="notif-group__label notif-group__label--today">اليوم</h2>
                {todayItems.map((item, idx) => renderItem(item, idx, false))}
              </section>
            )}

            {earlierItems.length > 0 && (
              <section className="notif-group" aria-label="سابقاً">
                <h2 className="notif-group__label">سابقاً</h2>
                {earlierItems.map((item, idx) => renderItem(item, idx, true))}
              </section>
            )}
          </main>
        )}
      </div>

      {toast && (
        <div className="lobby-toast-wrap">
          <Toast type={toast.type} message={toast.message} />
        </div>
      )}
    </div>
  );
}

export default Notifications;
