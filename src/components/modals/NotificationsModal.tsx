import React, { useCallback, useEffect, useState } from 'react';
import { Bell, CheckCheck, ShieldAlert, X } from 'lucide-react';
import { useStudioStore } from '../../store/useStudioStore';
import {
  listAllAppealsStaff,
  listAllReportsStaff,
  listMyNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../../lib/moderationSync';
import { UserNotificationRecord } from '../../types/moderation';
import { BrandLogo } from '../BrandLogo';

export function NotificationsModal({
  authUser,
  isStaff,
  onOpenAdminPanel,
}: {
  authUser: { uid: string };
  isStaff: boolean;
  onOpenAdminPanel: () => void;
}) {
  const {
    isNotificationsModalOpen,
    setNotificationsModalOpen,
    setAppealsModalOpen,
    setReportModalTarget,
  } = useStudioStore();

  const [items, setItems] = useState<UserNotificationRecord[]>([]);
  const [staffSummary, setStaffSummary] = useState<{
    pendingReports: number;
    highPriority: number;
    repeatedTargets: number;
    pendingAppeals: number;
  } | null>(null);
  const [loading, setLoading] = useState(false);

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const list = await listMyNotifications(authUser.uid);
      setItems(list);
      if (isStaff) {
        const [reports, appeals] = await Promise.all([
          listAllReportsStaff().catch(() => []),
          listAllAppealsStaff().catch(() => []),
        ]);
        const openReports = reports.filter(
          (r) => r.status === 'submitted' || r.status === 'under_review' || r.status === 'needs_info'
        );
        const highPri = openReports.filter(
          (r) => r.priority === 'high' || r.priority === 'critical'
        ).length;
        const targetCounts = new Map<string, number>();
        for (const r of openReports) {
          targetCounts.set(r.reportedContentId, (targetCounts.get(r.reportedContentId) || 0) + 1);
        }
        const repeated = Array.from(targetCounts.values()).filter((c) => c >= 2).length;
        const openAppeals = appeals.filter(
          (a) => a.status === 'submitted' || a.status === 'under_review'
        ).length;
        setStaffSummary({
          pendingReports: openReports.length,
          highPriority: highPri,
          repeatedTargets: repeated,
          pendingAppeals: openAppeals,
        });
      }
    } catch {
      // Ignore quietly
    } finally {
      setLoading(false);
    }
  }, [authUser.uid, isStaff]);

  useEffect(() => {
    if (isNotificationsModalOpen) {
      loadNotifications();
    }
  }, [isNotificationsModalOpen, loadNotifications]);

  if (!isNotificationsModalOpen) return null;

  const handleMarkRead = async (n: UserNotificationRecord) => {
    if (!n.read) {
      await markNotificationRead(authUser.uid, n.id).catch(() => undefined);
      setItems((prev) => prev.map((x) => (x.id === n.id ? { ...x, read: true } : x)));
    }
    if (n.type === 'report_update') {
      setNotificationsModalOpen(false);
      setReportModalTarget({
        contentId: 'my_reports',
        contentType: 'au',
        contentTitle: 'My Reports',
        reportedUserId: authUser.uid,
        reportedUserName: '',
      });
    } else if (
      n.type === 'warning' ||
      n.type === 'restriction' ||
      n.type === 'suspension' ||
      n.type === 'ban' ||
      n.type === 'content_removed' ||
      n.type === 'appeal_update'
    ) {
      setNotificationsModalOpen(false);
      setAppealsModalOpen(true);
    } else if (n.type === 'moderator_alert' && isStaff) {
      setNotificationsModalOpen(false);
      onOpenAdminPanel();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-3 sm:p-4"
      onClick={() => setNotificationsModalOpen(false)}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-w-xl w-full max-h-[86vh] rounded-[24px] bg-white dark:bg-[#0A101F] border border-slate-200 dark:border-white/15 shadow-2xl flex flex-col overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-slate-200 dark:border-white/10 flex items-center justify-between gap-3 shrink-0">
          <BrandLogo size={28} subtitle="Notifications & Moderation Alerts" />
          <div className="flex items-center gap-2">
            {items.some((n) => !n.read) && (
              <button
                onClick={async () => {
                  await markAllNotificationsRead(authUser.uid, items);
                  setItems((prev) => prev.map((x) => ({ ...x, read: true })));
                }}
                className="px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-medium flex items-center gap-1 hover:border-sky-400"
              >
                <CheckCheck className="w-3.5 h-3.5 text-sky-400" />
                Mark all read
              </button>
            )}
            <button
              onClick={() => setNotificationsModalOpen(false)}
              className="p-1.5 rounded-xl text-slate-400 hover:text-slate-900 dark:hover:text-white"
              aria-label="Close Notifications"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {isStaff && staffSummary && (
            <div className="p-3.5 rounded-2xl bg-sky-500/10 border border-sky-500/25 flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-0.5">
                <div className="text-xs font-bold text-sky-600 dark:text-sky-300 flex items-center gap-1.5">
                  <ShieldAlert className="w-3.5 h-3.5" />
                  Live Moderation Queue Summary
                </div>
                <div className="text-[11px] font-mono-nums text-slate-600 dark:text-slate-300">
                  {staffSummary.pendingReports} awaiting review · {staffSummary.highPriority} high priority ·{' '}
                  {staffSummary.repeatedTargets} repeat targets · {staffSummary.pendingAppeals} open appeals
                </div>
              </div>
              <button
                onClick={() => {
                  setNotificationsModalOpen(false);
                  onOpenAdminPanel();
                }}
                className="px-3 py-1.5 rounded-xl bg-sky-500 text-slate-950 text-xs font-semibold shrink-0"
              >
                Open Queue
              </button>
            </div>
          )}

          {loading ? (
            <div className="p-8 text-center text-xs text-slate-400">Loading notifications...</div>
          ) : items.length === 0 ? (
            <div className="p-10 rounded-2xl border border-dashed border-slate-200 dark:border-white/10 text-center space-y-2">
              <Bell className="w-6 h-6 text-slate-400 mx-auto" />
              <div className="text-xs text-slate-500 dark:text-slate-400">
                You&apos;re all caught up. Updates on reports, warnings, or appeals appear here.
              </div>
            </div>
          ) : (
            <div className="space-y-2.5">
              {items.map((n) => (
                <button
                  key={n.id}
                  onClick={() => handleMarkRead(n)}
                  className={`w-full text-left p-3.5 rounded-2xl border transition-colors space-y-1 ${
                    n.read
                      ? 'bg-slate-50/70 dark:bg-[#0D1424]/70 border-slate-200 dark:border-white/10 opacity-80'
                      : 'bg-white dark:bg-[#0D1424] border-sky-500/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900 dark:text-white">
                      {n.title}
                    </span>
                    <span className="text-[11px] font-mono-nums text-slate-400 shrink-0">
                      {new Date(n.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {n.message}
                  </p>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
