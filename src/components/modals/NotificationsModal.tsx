import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  BadgeCheck,
  Bell,
  Check,
  CheckCheck,
  ExternalLink,
  Megaphone,
  MessageSquare,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  UserPlus,
  Wrench,
  X,
} from 'lucide-react';
import { markUserNotification } from '../../lib/moderationSync';
import { useStudioStore } from '../../store/useStudioStore';
import {
  AnnouncementRecord,
  sanitizeSafeHttpUrl,
  UserNotificationRecord,
} from '../../types/moderation';

type NotifTab = 'all' | 'important' | 'unread' | 'archived';

export function isImportantNotification(n: UserNotificationRecord): boolean {
  return (
    n.type === 'announcement' ||
    n.type === 'maintenance' ||
    n.targetType === 'announcement' ||
    n.type === 'warning' ||
    n.type === 'role_update' ||
    n.type === 'role_invite' ||
    n.type === 'verification'
  );
}

export function NotificationsModal({
  notifications,
  announcements = [],
  onReload,
  onOpenAuById,
  onViewProfile,
  onOpenAppeals,
  onRespondRoleInvite,
}: {
  notifications: UserNotificationRecord[];
  announcements?: AnnouncementRecord[];
  onReload: () => void;
  onOpenAuById: (publishId: string) => void;
  onViewProfile: (uid: string) => void;
  onOpenAppeals: () => void;
  onRespondRoleInvite?: (
    notification: UserNotificationRecord,
    decision: 'accept' | 'decline'
  ) => Promise<void>;
}) {
  const { isNotificationsModalOpen, setNotificationsModalOpen, pushToast } = useStudioStore();
  const [tab, setTab] = useState<NotifTab>('all');
  const [busy, setBusy] = useState(false);
  const [respondingId, setRespondingId] = useState<string | null>(null);

  const announcementMap = useMemo(() => {
    const map: Record<string, AnnouncementRecord> = {};
    for (const ann of announcements) {
      map[ann.id] = ann;
    }
    return map;
  }, [announcements]);

  const sortedNotifications = useMemo(() => {
    return [...notifications].sort((a, b) => {
      // Surface unread important notices cleanly at top when unread, then newest first
      const aImpUnread = !a.read && !a.archived && isImportantNotification(a);
      const bImpUnread = !b.read && !b.archived && isImportantNotification(b);
      if (aImpUnread !== bImpUnread) return aImpUnread ? -1 : 1;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [notifications]);

  const filtered = useMemo(() => {
    return sortedNotifications.filter((n) => {
      if (tab === 'archived') return n.archived;
      if (n.archived) return false;
      if (tab === 'important') return isImportantNotification(n);
      if (tab === 'unread') return !n.read;
      return true;
    });
  }, [sortedNotifications, tab]);

  if (!isNotificationsModalOpen) return null;

  const unreadCount = notifications.filter((n) => !n.read && !n.archived).length;
  const importantCount = notifications.filter(
    (n) => !n.archived && isImportantNotification(n)
  ).length;
  const unreadImportantCount = notifications.filter(
    (n) => !n.read && !n.archived && isImportantNotification(n)
  ).length;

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

  const getTypeIcon = (n: UserNotificationRecord) => {
    const linkedAnn =
      n.targetType === 'announcement' && n.targetId
        ? announcementMap[n.targetId]
        : undefined;
    if (linkedAnn?.emergency || n.title.includes('Emergency')) {
      return <AlertTriangle className="w-4 h-4 text-rose-400" />;
    }
    switch (n.type) {
      case 'follow':
        return <UserPlus className="w-4 h-4 text-sky-400" />;
      case 'comment':
      case 'reply':
        return <MessageSquare className="w-4 h-4 text-indigo-400" />;
      case 'warning':
      case 'appeal_update':
      case 'report_update':
        return <ShieldAlert className="w-4 h-4 text-amber-400" />;
      case 'role_invite':
      case 'role_invite_response':
      case 'role_update':
        return <ShieldCheck className="w-4 h-4 text-sky-400" />;
      case 'verification':
        return <BadgeCheck className="w-4 h-4 text-sky-400" />;
      case 'maintenance':
        return <Wrench className="w-4 h-4 text-amber-400" />;
      case 'announcement':
        return <Megaphone className="w-4 h-4 text-sky-400" />;
      default:
        return <Sparkles className="w-4 h-4 text-emerald-400" />;
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-end sm:items-center justify-center sm:p-4"
      onClick={() => setNotificationsModalOpen(false)}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-w-2xl w-full max-h-[90vh] sm:max-h-[86vh] rounded-t-[24px] sm:rounded-[24px] bg-white dark:bg-[#0A101F] border border-slate-200 dark:border-white/15 shadow-2xl flex flex-col overflow-hidden au-sheet-up"
      >
        <div className="px-5 py-4 border-b border-slate-200 dark:border-white/10 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <Bell className="w-5 h-5 text-sky-400" />
            <div>
              <h2 className="text-sm font-bold font-display">Notification Center</h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {unreadCount} unread updates
                {unreadImportantCount > 0 ? ` · ${unreadImportantCount} important` : ''}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {unreadCount > 0 && (
              <button
                onClick={handleMarkAllRead}
                disabled={busy}
                className="min-h-[38px] px-3 py-1.5 rounded-xl bg-sky-500/15 text-sky-600 dark:text-sky-300 text-xs font-semibold flex items-center gap-1.5 hover:bg-sky-500/25 transition-colors active:scale-[0.97]"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                Mark all read
              </button>
            )}
            <button
              onClick={() => setNotificationsModalOpen(false)}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-900 dark:hover:text-white"
              aria-label="Close Notifications"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="px-5 pt-3 flex items-center gap-4 border-b border-slate-200 dark:border-white/10 text-xs font-semibold shrink-0 overflow-x-auto">
          {(
            [
              ['all', 'All'],
              [
                'important',
                importantCount > 0 ? `Important (${importantCount})` : 'Important',
              ],
              ['unread', `Unread (${unreadCount})`],
              ['archived', 'Archived'],
            ] as [NotifTab, string][]
          ).map(([k, label]) => (
            <button
              key={k}
              onClick={() => setTab(k)}
              className={`pb-2.5 border-b-2 transition-colors whitespace-nowrap flex items-center gap-1.5 ${
                tab === k
                  ? 'border-sky-500 text-slate-900 dark:text-white'
                  : 'border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <span>{label}</span>
              {k === 'important' && unreadImportantCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-md bg-rose-500/20 text-rose-500 dark:text-rose-300 text-[10px] font-bold font-mono-nums">
                  {unreadImportantCount}
                </span>
              )}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {filtered.length === 0 ? (
            <div className="py-14 text-center text-xs text-slate-500 dark:text-slate-400">
              {tab === 'important'
                ? 'No important announcements or notices right now.'
                : 'No notifications in this view.'}
            </div>
          ) : (
            filtered.map((n) => {
              const important = isImportantNotification(n);
              const linkedAnn =
                n.targetType === 'announcement' && n.targetId
                  ? announcementMap[n.targetId]
                  : undefined;
              const isEmergency = Boolean(
                linkedAnn?.emergency || n.title.includes('Emergency')
              );
              const safeActionUrl = sanitizeSafeHttpUrl(linkedAnn?.actionUrl);

              return (
                <div
                  key={n.id}
                  className={`p-3.5 rounded-2xl border transition-colors flex items-start justify-between gap-3 ${
                    isEmergency && !n.read
                      ? 'border-rose-500/50 bg-rose-500/10'
                      : important && !n.read
                        ? 'border-sky-400/55 bg-sky-500/15 shadow-sm'
                        : !n.read
                          ? 'border-sky-500/35 bg-sky-500/10'
                          : important
                            ? 'border-sky-500/20 bg-sky-500/[0.04] dark:bg-sky-500/[0.06]'
                            : 'border-slate-200 dark:border-white/10 bg-slate-50/60 dark:bg-white/[0.02]'
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <div
                      className={`mt-0.5 p-2 rounded-xl shrink-0 ${
                        isEmergency
                          ? 'bg-rose-500/15'
                          : important
                            ? 'bg-sky-500/15'
                            : 'bg-slate-200/60 dark:bg-white/5'
                      }`}
                    >
                      {getTypeIcon(n)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        {important && (
                          <span
                            className={`text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-md ${
                              isEmergency
                                ? 'bg-rose-500/20 text-rose-500 dark:text-rose-300'
                                : 'bg-sky-500/20 text-sky-600 dark:text-sky-300'
                            }`}
                          >
                            {isEmergency
                              ? 'Emergency Important'
                              : n.type === 'maintenance'
                                ? 'Maintenance'
                                : n.type === 'warning'
                                  ? 'Safety Notice'
                                  : n.type === 'role_invite'
                                    ? 'Role Invite'
                                    : n.type === 'role_invite_response'
                                      ? 'Invite Response'
                                      : n.type === 'role_update'
                                        ? 'Role Update'
                                        : n.type === 'verification'
                                          ? 'Verified Creator'
                                          : 'Important Announcement'}
                          </span>
                        )}
                        {n.type === 'role_invite' && n.inviteStatus === 'accepted' && (
                          <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-md bg-emerald-500/20 text-emerald-600 dark:text-emerald-300">
                            Accepted
                          </span>
                        )}
                        {n.type === 'role_invite' && n.inviteStatus === 'declined' && (
                          <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-md bg-rose-500/15 text-rose-500 dark:text-rose-300">
                            Declined
                          </span>
                        )}
                        {!n.read && (
                          <span className="text-[10px] font-bold uppercase text-sky-500 dark:text-sky-300">
                            · Unread
                          </span>
                        )}
                      </div>
                      <div className="text-xs font-bold text-slate-900 dark:text-white mt-1">
                        {n.title}
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 whitespace-pre-wrap leading-relaxed">
                        {n.type === 'role_invite' && (n.inviteStatus ?? 'pending') !== 'pending'
                          ? (linkedAnn?.body || n.message).replace(/\s*Accept or decline below\.?\s*$/i, '')
                          : linkedAnn?.body || n.message}
                      </p>
                      {n.type === 'role_invite' &&
                        (n.inviteStatus ?? 'pending') === 'pending' &&
                        onRespondRoleInvite && (
                          <div className="mt-2.5 flex items-center gap-2 flex-wrap">
                            <button
                              type="button"
                              disabled={respondingId === n.id}
                              onClick={async () => {
                                setRespondingId(n.id);
                                try {
                                  await onRespondRoleInvite(n, 'accept');
                                } finally {
                                  setRespondingId(null);
                                }
                              }}
                              className="min-h-[34px] px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 transition-colors disabled:opacity-50 active:scale-[0.97]"
                            >
                              <Check className="w-3.5 h-3.5" />
                              {respondingId === n.id ? 'Processing...' : 'Accept Role'}
                            </button>
                            <button
                              type="button"
                              disabled={respondingId === n.id}
                              onClick={async () => {
                                setRespondingId(n.id);
                                try {
                                  await onRespondRoleInvite(n, 'decline');
                                } finally {
                                  setRespondingId(null);
                                }
                              }}
                              className="min-h-[34px] px-3 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-600 dark:text-rose-300 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors disabled:opacity-50 active:scale-[0.97]"
                            >
                              <X className="w-3.5 h-3.5" />
                              Decline
                            </button>
                          </div>
                        )}
                      <div className="flex items-center gap-3 mt-2 text-[11px] text-slate-400 flex-wrap">
                        <span>{new Date(n.createdAt).toLocaleString()}</span>
                        {n.actorName && <span>by {n.actorName}</span>}
                        {n.targetType && n.targetId && n.targetType !== 'announcement' && (
                          <button
                            onClick={() => handleOpenTarget(n)}
                            className="text-sky-500 dark:text-sky-400 hover:underline font-semibold inline-flex items-center gap-1"
                          >
                            Open <ExternalLink className="w-3 h-3" />
                          </button>
                        )}
                        {safeActionUrl && (
                          <a
                            href={safeActionUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => {
                              if (!n.read) {
                                markUserNotification(n.id, { read: true })
                                  .then(() => onReload())
                                  .catch(() => undefined);
                              }
                            }}
                            className="text-sky-500 dark:text-sky-400 hover:underline font-semibold inline-flex items-center gap-1"
                          >
                            {linkedAnn?.actionLabel || 'View Details'}{' '}
                            <ExternalLink className="w-3 h-3" />
                          </a>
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
                        className="p-2 rounded-lg text-slate-400 hover:text-emerald-400 hover:bg-emerald-500/10 transition-colors"
                        title="Mark read"
                      >
                        <Check className="w-4 h-4" />
                      </button>
                    )}
                    <button
                      onClick={async () => {
                        await markUserNotification(n.id, {
                          archived: !n.archived,
                          read: true,
                        });
                        onReload();
                      }}
                      className="p-2 rounded-lg text-slate-400 hover:text-amber-400 hover:bg-amber-500/10 transition-colors"
                      title={n.archived ? 'Unarchive' : 'Archive'}
                    >
                      <Archive className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
