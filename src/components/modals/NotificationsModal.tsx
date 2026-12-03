import React, { useMemo, useState } from 'react';
import {
  Archive,
  Bell,
  Check,
  CheckCheck,
  ExternalLink,
  Megaphone,
  MessageSquare,
  ShieldAlert,
  Sparkles,
  UserPlus,
  X,
} from 'lucide-react';
import { markUserNotification } from '../../lib/moderationSync';
import { useStudioStore } from '../../store/useStudioStore';
import { UserNotificationRecord } from '../../types/moderation';

type NotifTab = 'all' | 'unread' | 'archived';

export function NotificationsModal({
  notifications,
  onReload,
  onOpenAuById,
  onViewProfile,
  onOpenAppeals,
}: {
  notifications: UserNotificationRecord[];
  onReload: () => void;
  onOpenAuById: (publishId: string) => void;
  onViewProfile: (uid: string) => void;
  onOpenAppeals: () => void;
}) {
  const { isNotificationsModalOpen, setNotificationsModalOpen, pushToast } = useStudioStore();
  const [tab, setTab] = useState<NotifTab>('all');
  const [busy, setBusy] = useState(false);

  const filtered = useMemo(() => {
    return notifications.filter((n) => {
      if (tab === 'archived') return n.archived;
      if (n.archived) return false;
      if (tab === 'unread') return !n.read;
      return true;
    });
  }, [notifications, tab]);

  if (!isNotificationsModalOpen) return null;

  const unreadCount = notifications.filter((n) => !n.read && !n.archived).length;

  const handleMarkAllRead = async () => {
    const unread = notifications.filter((n) => !n.read);
    if (unread.length === 0) return;
    setBusy(true);
    try {
      await Promise.all(unread.map((n) => markUserNotification(n.id, { read: true })));
      onReload();
      pushToast({ type: 'success', title: 'All notifications marked as read' });
    } finally {
      setBusy(false);
    }
  };

  const handleOpenTarget = async (n: UserNotificationRecord) => {
    if (!n.read) {
      await markUserNotification(n.id, { read: true }).catch(() => undefined);
      onReload();
    }
    if (n.targetType === 'au' && n.targetId) {
      setNotificationsModalOpen(false);
      onOpenAuById(n.targetId);
    } else if (n.targetType === 'profile' && n.targetId) {
      setNotificationsModalOpen(false);
      onViewProfile(n.targetId);
    } else if (n.targetType === 'appeal') {
      setNotificationsModalOpen(false);
      onOpenAppeals();
    }
  };

  const getTypeIcon = (type: UserNotificationRecord['type']) => {
    switch (type) {
      case 'follow':
        return <UserPlus className="w-4 h-4 text-sky-400" />;
      case 'comment':
      case 'reply':
        return <MessageSquare className="w-4 h-4 text-indigo-400" />;
      case 'warning':
      case 'appeal_update':
      case 'report_update':
        return <ShieldAlert className="w-4 h-4 text-amber-400" />;
      case 'announcement':
      case 'maintenance':
        return <Megaphone className="w-4 h-4 text-sky-400" />;
      default:
        return <Sparkles className="w-4 h-4 text-emerald-400" />;
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-3 sm:p-4"
      onClick={() => setNotificationsModalOpen(false)}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-w-2xl w-full max-h-[86vh] rounded-[24px] bg-white dark:bg-[#0A101F] border border-slate-200 dark:border-white/15 shadow-2xl flex flex-col overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-slate-200 dark:border-white/10 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <Bell className="w-5 h-5 text-sky-400" />
            <div>
              <h2 className="text-sm font-bold font-display">Notification Center</h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {unreadCount} unread updates
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {unreadCount > 0 && (
              <button
                onClick={handleMarkAllRead}
                disabled={busy}
                className="px-3 py-1.5 rounded-xl bg-sky-500/15 text-sky-500 dark:text-sky-300 text-xs font-semibold flex items-center gap-1.5 hover:bg-sky-500/25"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                Mark all read
              </button>
            )}
            <button
              onClick={() => setNotificationsModalOpen(false)}
              className="p-1.5 rounded-xl text-slate-400 hover:text-slate-900 dark:hover:text-white"
              aria-label="Close Notifications"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="px-5 pt-3 flex items-center gap-4 border-b border-slate-200 dark:border-white/10 text-xs font-semibold shrink-0">
          {(
            [
              ['all', 'All'],
              ['unread', `Unread (${unreadCount})`],
              ['archived', 'Archived'],
            ] as [NotifTab, string][]
          ).map(([k, label]) => (
            <button
              key={k}
              onClick={() => setTab(k)}
              className={`pb-2.5 border-b-2 transition-colors ${
                tab === k
                  ? 'border-sky-500 text-slate-900 dark:text-white'
                  : 'border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {filtered.length === 0 ? (
            <div className="py-14 text-center text-xs text-slate-500 dark:text-slate-400">
              No notifications in this view.
            </div>
          ) : (
            filtered.map((n) => (
              <div
                key={n.id}
                className={`p-3.5 rounded-2xl border transition-colors flex items-start justify-between gap-3 ${
                  n.read
                    ? 'border-slate-200 dark:border-white/10 bg-slate-50/60 dark:bg-white/[0.02]'
                    : 'border-sky-500/35 bg-sky-500/10'
                }`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className="mt-0.5 shrink-0">{getTypeIcon(n.type)}</div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900 dark:text-white">
                      {n.title}
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                      {n.message}
                    </p>
                    <div className="flex items-center gap-3 mt-1.5 text-[11px] text-slate-400">
                      <span>{new Date(n.createdAt).toLocaleString()}</span>
                      {n.targetType && n.targetId && (
                        <button
                          onClick={() => handleOpenTarget(n)}
                          className="text-sky-400 hover:underline font-semibold inline-flex items-center gap-1"
                        >
                          Open <ExternalLink className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {!n.read && (
                    <button
                      onClick={async () => {
                        await markUserNotification(n.id, { read: true });
                        onReload();
                      }}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-400"
                      title="Mark read"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    onClick={async () => {
                      await markUserNotification(n.id, { archived: !n.archived });
                      onReload();
                    }}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-amber-400"
                    title={n.archived ? 'Unarchive' : 'Archive'}
                  >
                    <Archive className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
