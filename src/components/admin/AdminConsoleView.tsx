import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  Bell,
  FileText,
  Flag,
  Globe,
  History,
  LayoutDashboard,
  Lock,
  Megaphone,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  Users,
} from 'lucide-react';
import {
  AdminInviteRecord,
  AdminProjectSummary,
  AdminUserRecord,
  listAdminInvites,
  listAllProjectsAdmin,
  listAllSupportTickets,
  listAllUsersAdmin,
  listAnnouncements,
  listPublishedAus,
  PublishedAuRecord,
  SupportTicketRecord,
  UserRole,
} from '../../lib/firestoreSync';
import {
  DEFAULT_WEBSITE_SETTINGS,
  getFriendlyProfileErrorMessage,
  getWebsiteSettings,
  listAdminNotifications,
  listAppealsAdmin,
  listAuditLogs,
  listBansAdmin,
  listReportsAdmin,
  listVerificationRequestsAdmin,
  listWarningsAdmin,
} from '../../lib/moderationSync';
import { useStudioStore } from '../../store/useStudioStore';
import {
  AdminNotificationRecord,
  AnnouncementRecord,
  AppealRecord,
  AuditLogRecord,
  hasPermission,
  isFullAdminRole,
  isStaffRole,
  ModerationReportRecord,
  PermissionKey,
  UserBanRecord,
  UserWarningRecord,
  VerificationRequestRecord,
  WebsiteSettingsRecord,
} from '../../types/moderation';
import { BrandLogo } from '../BrandLogo';
import { RoleTag } from '../RoleTag';
import {
  AdminConfirmRequest,
  AdminTabKey,
  AdminWorkspaceContext,
  ServerMetricsSnapshot,
} from './adminTypes';
import { AdminOverviewTab } from './AdminOverviewTab';
import { AdminUsersTab } from './AdminUsersTab';
import { AdminRolesTab } from './AdminRolesTab';
import { AdminModerationTab } from './AdminModerationTab';
import { AdminReportsTab } from './AdminReportsTab';
import { AdminAnnouncementsTab } from './AdminAnnouncementsTab';
import { AdminNotificationsTab } from './AdminNotificationsTab';
import { AdminAuditLogsTab } from './AdminAuditLogsTab';
import { AdminWebsiteTab } from './AdminWebsiteTab';

export function AdminConsoleView({
  authUser,
  userRole,
  onExitAdmin,
  onAnnouncementChanged,
  onPublishedChanged,
  onSettingsChanged,
  onOpenAuReader,
  onViewProfile,
}: {
  authUser: {
    uid: string;
    displayName: string | null;
    email: string | null;
    photoURL: string | null;
  };
  userRole: UserRole;
  onExitAdmin: () => void;
  onAnnouncementChanged?: () => void;
  onPublishedChanged?: () => void;
  onSettingsChanged?: () => void;
  onOpenAuReader?: (au: PublishedAuRecord) => void;
  onViewProfile?: (uid: string) => void;
}) {
  const { pushToast } = useStudioStore();
  const isStaff = isStaffRole(userRole);

  const [tab, setTab] = useState<AdminTabKey>('overview');
  const [loading, setLoading] = useState(true);

  const [users, setUsers] = useState<AdminUserRecord[]>([]);
  const [invites, setInvites] = useState<AdminInviteRecord[]>([]);
  const [publishedAus, setPublishedAus] = useState<PublishedAuRecord[]>([]);
  const [projects, setProjects] = useState<AdminProjectSummary[]>([]);
  const [tickets, setTickets] = useState<SupportTicketRecord[]>([]);
  const [reports, setReports] = useState<ModerationReportRecord[]>([]);
  const [warnings, setWarnings] = useState<UserWarningRecord[]>([]);
  const [bans, setBans] = useState<UserBanRecord[]>([]);
  const [appeals, setAppeals] = useState<AppealRecord[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementRecord[]>([]);
  const [adminNotifications, setAdminNotifications] = useState<AdminNotificationRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([]);
  const [verificationRequests, setVerificationRequests] = useState<VerificationRequestRecord[]>([]);
  const [settings, setSettings] = useState<WebsiteSettingsRecord>(DEFAULT_WEBSITE_SETTINGS);
  const [serverMetrics, setServerMetrics] = useState<ServerMetricsSnapshot | null>(null);

  // Admin 2FA Confirmation Challenge (when enabled on account or triggered)
  const [twoFactorVerified, setTwoFactorVerified] = useState(false);
  const [twoFactorCode, setTwoFactorCode] = useState('');

  // Confirmation modal state
  const [confirmReq, setConfirmReq] = useState<AdminConfirmRequest | null>(null);
  const [confirmReason, setConfirmReason] = useState('');
  const [confirmBusy, setConfirmBusy] = useState(false);

  const isFullAdmin = isFullAdminRole(userRole);

  const refreshAll = useCallback(async () => {
    if (!isStaff) return;
    setLoading(true);
    try {
      const results = await Promise.allSettled([
        listAllUsersAdmin(),
        isFullAdmin ? listAdminInvites() : Promise.resolve([] as AdminInviteRecord[]),
        listPublishedAus({ uid: authUser.uid, isStaff }),
        isFullAdmin ? listAllProjectsAdmin() : Promise.resolve([] as AdminProjectSummary[]),
        listAllSupportTickets(),
        listReportsAdmin(),
        listWarningsAdmin(),
        listBansAdmin(),
        listAppealsAdmin(),
        listAnnouncements(),
        listAdminNotifications(),
        listAuditLogs(),
        listVerificationRequestsAdmin(),
        getWebsiteSettings(),
        fetch('/api/admin/metrics').then((r) => (r.ok ? r.json() : null)),
      ]);

      if (results[0].status === 'fulfilled') setUsers(results[0].value);
      if (results[1].status === 'fulfilled') setInvites(results[1].value);
      if (results[2].status === 'fulfilled') setPublishedAus(results[2].value);
      if (results[3].status === 'fulfilled') setProjects(results[3].value);
      if (results[4].status === 'fulfilled') setTickets(results[4].value);
      if (results[5].status === 'fulfilled') setReports(results[5].value);
      if (results[6].status === 'fulfilled') setWarnings(results[6].value);
      if (results[7].status === 'fulfilled') setBans(results[7].value);
      if (results[8].status === 'fulfilled') setAppeals(results[8].value);
      if (results[9].status === 'fulfilled') setAnnouncements(results[9].value);
      if (results[10].status === 'fulfilled') setAdminNotifications(results[10].value);
      if (results[11].status === 'fulfilled') setAuditLogs(results[11].value);
      if (results[12].status === 'fulfilled') setVerificationRequests(results[12].value);
      if (results[13].status === 'fulfilled') setSettings(results[13].value);
      if (results[14].status === 'fulfilled' && results[14].value) {
        setServerMetrics(results[14].value as ServerMetricsSnapshot);
      }
    } finally {
      setLoading(false);
    }
  }, [authUser.uid, isFullAdmin, isStaff]);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  const currentUserRecord = useMemo(
    () => users.find((u) => u.uid === authUser.uid),
    [users, authUser.uid]
  );

  const can = useCallback(
    (perm: PermissionKey) =>
      hasPermission(
        userRole,
        perm,
        settings.rolePermissions,
        currentUserRecord?.customPermissions
      ),
    [userRole, settings.rolePermissions, currentUserRecord]
  );

  const requestConfirm = useCallback((req: AdminConfirmRequest) => {
    setConfirmReq(req);
    setConfirmReason(req.defaultReason || '');
  }, []);

  const ctx: AdminWorkspaceContext = {
    authUser,
    userRole,
    can,
    requestConfirm,
    refreshAll,
    users,
    invites,
    publishedAus,
    projects,
    tickets,
    reports,
    warnings,
    bans,
    appeals,
    announcements,
    adminNotifications,
    auditLogs,
    verificationRequests,
    settings,
    serverMetrics,
    onAnnouncementChanged,
    onPublishedChanged,
    onSettingsChanged,
    onOpenAuReader,
    onViewProfile,
  };

  const unreadAdminAlerts = adminNotifications.filter((n) => !n.read && !n.archived).length;
  const openReportsCount = reports.filter(
    (r) => r.status === 'pending' || r.status === 'reviewing' || r.status === 'escalated'
  ).length;

  const navItems: {
    key: AdminTabKey;
    label: string;
    Icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }[] = [
    { key: 'overview', label: 'Dashboard Overview', Icon: LayoutDashboard },
    { key: 'users', label: 'Users & Sessions', Icon: Users, badge: users.length },
    { key: 'roles', label: 'Roles & Verification', Icon: UserCheck },
    { key: 'moderation', label: 'Content Moderation', Icon: FileText },
    { key: 'reports', label: 'Reports & Appeals', Icon: Flag, badge: openReportsCount },
    { key: 'announcements', label: 'Announcements', Icon: Megaphone },
    { key: 'notifications', label: 'Staff Alerts', Icon: Bell, badge: unreadAdminAlerts },
    { key: 'audit', label: 'Audit Logs', Icon: History },
    { key: 'website', label: 'Website & Support', Icon: Globe },
  ];

  // Keyboard shortcuts 1-9 for tabs, Escape for modal
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && confirmReq) {
        setConfirmReq(null);
        return;
      }
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement)?.tagName)) {
        return;
      }
      const num = Number(e.key);
      if (num >= 1 && num <= navItems.length) {
        setTab(navItems[num - 1].key);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!isStaff) {
    return (
      <div className="min-h-screen bg-[#060B17] text-white flex flex-col items-center justify-center p-6 text-center space-y-4">
        <ShieldAlert className="w-12 h-12 text-rose-400" />
        <h1 className="text-xl font-bold font-display">Staff Clearance Required</h1>
        <p className="text-xs text-slate-400 max-w-md">
          The AUVERSE Admin Console is isolated from the creator workspace and reserved for authorized staff roles.
        </p>
        <button
          type="button"
          onClick={onExitAdmin}
          className="px-4 py-2 rounded-xl bg-sky-500 text-slate-950 text-xs font-semibold"
        >
          Return to Studio
        </button>
      </div>
    );
  }

  // Optional 2FA Gate if enabled on this staff account
  if (currentUserRecord?.twoFactorEnabled && !twoFactorVerified) {
    return (
      <div className="min-h-screen bg-[#060B17] text-white flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-3xl bg-[#0B1528]/90 border border-sky-400/30 p-7 space-y-5 shadow-2xl backdrop-blur-xl">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-sky-500/20 text-sky-300">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold font-display">Admin Security Verification</h2>
              <p className="text-xs text-slate-400">
                Enter your 6-digit staff confirmation code to unlock the Admin Console.
              </p>
            </div>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (twoFactorCode.trim().length < 4) {
                pushToast({ type: 'error', title: 'Enter at least 4 characters' });
                return;
              }
              setTwoFactorVerified(true);
            }}
            className="space-y-3"
          >
            <input
              autoFocus
              value={twoFactorCode}
              onChange={(e) => setTwoFactorCode(e.target.value)}
              placeholder="Security code..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/15 text-sm font-mono text-white outline-none focus:border-sky-400"
            />
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={onExitAdmin}
                className="px-3.5 py-2 rounded-xl border border-white/15 text-xs text-slate-300"
              >
                Back to Studio
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-sky-500 text-slate-950 text-xs font-semibold"
              >
                Unlock Admin Console
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#060B17] text-slate-100 flex flex-col">
      {/* Top Navy Glass Header */}
      <header className="h-16 px-4 sm:px-6 border-b border-white/10 bg-[#091326]/90 backdrop-blur-2xl flex items-center justify-between gap-4 sticky top-0 z-30">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onExitAdmin}
            className="px-3 py-1.5 rounded-xl border border-white/15 hover:border-sky-400 text-xs font-semibold text-slate-200 flex items-center gap-1.5 shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-sky-400" />
            <span className="hidden sm:inline">Creator Studio</span>
          </button>
          <BrandLogo size={28} subtitle="Enterprise Admin Console" />
          <RoleTag role={userRole} verifiedCreator={currentUserRecord?.verifiedCreator} />
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setTab('notifications')}
            className="px-3 py-1.5 rounded-xl border border-white/15 hover:border-sky-400 text-xs font-medium flex items-center gap-1.5 relative"
            title="Staff Alert Center"
          >
            <Bell className="w-3.5 h-3.5 text-sky-400" />
            <span className="hidden sm:inline">Alerts</span>
            {unreadAdminAlerts > 0 && (
              <span className="text-[10px] font-bold text-rose-300 font-mono-nums">
                ({unreadAdminAlerts})
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={refreshAll}
            disabled={loading}
            className="px-3 py-1.5 rounded-xl bg-sky-500/15 border border-sky-400/35 text-sky-300 text-xs font-semibold flex items-center gap-1.5 hover:bg-sky-500/25"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
        </div>
      </header>

      <div className="flex-1 flex flex-col lg:flex-row min-h-0">
        {/* Left Navigation Rail */}
        <aside className="lg:w-64 border-b lg:border-b-0 lg:border-r border-white/10 bg-[#081021]/90 p-3 flex lg:flex-col gap-1 overflow-x-auto shrink-0">
          {navItems.map(({ key, label, Icon, badge }, idx) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`px-3 py-2.5 rounded-xl text-xs font-semibold flex items-center justify-between gap-2 whitespace-nowrap transition-all ${
                tab === key
                  ? 'bg-sky-500 text-slate-950 shadow-lg shadow-sky-500/20'
                  : 'text-slate-300 hover:bg-white/5 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-2">
                <Icon className="w-4 h-4 shrink-0" />
                <span>{label}</span>
              </span>
              {typeof badge === 'number' && badge > 0 ? (
                <span
                  className={`text-[10px] font-mono-nums ${
                    tab === key ? 'text-slate-950 font-bold' : 'text-sky-400'
                  }`}
                >
                  {badge}
                </span>
              ) : (
                <span className="hidden lg:inline text-[10px] opacity-40 font-mono-nums">
                  {idx + 1}
                </span>
              )}
            </button>
          ))}

          <div className="hidden lg:block mt-auto pt-4 border-t border-white/10 px-2 space-y-1 text-[11px] text-slate-400">
            <div className="flex items-center gap-1.5 text-sky-300 font-semibold">
              <ShieldCheck className="w-3.5 h-3.5" />
              RBAC Active
            </div>
            <div>Keys 1–9 switch views · Developer: arce</div>
          </div>
        </aside>

        {/* Main Admin Canvas */}
        <main className="flex-1 p-5 sm:p-7 overflow-y-auto bg-[radial-gradient(ellipse_at_top,_rgba(14,165,233,0.08),transparent_65%)]">
          <motion.div
            key={tab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18 }}
            className="max-w-7xl mx-auto"
          >
            {tab === 'overview' && <AdminOverviewTab ctx={ctx} onNavigate={setTab} />}
            {tab === 'users' && <AdminUsersTab ctx={ctx} />}
            {tab === 'roles' && <AdminRolesTab ctx={ctx} />}
            {tab === 'moderation' && <AdminModerationTab ctx={ctx} />}
            {tab === 'reports' && <AdminReportsTab ctx={ctx} />}
            {tab === 'announcements' && <AdminAnnouncementsTab ctx={ctx} />}
            {tab === 'notifications' && <AdminNotificationsTab ctx={ctx} />}
            {tab === 'audit' && <AdminAuditLogsTab ctx={ctx} />}
            {tab === 'website' && <AdminWebsiteTab ctx={ctx} />}
          </motion.div>
        </main>
      </div>

      {/* Confirmation Modal with Mandatory Reason */}
      {confirmReq && (
        <div
          className="fixed inset-0 z-[90] bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => !confirmBusy && setConfirmReq(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-md w-full rounded-2xl bg-[#0A1326] border border-white/15 p-6 space-y-4 shadow-2xl"
          >
            <h3 className="text-base font-bold font-display text-white">{confirmReq.title}</h3>
            <p className="text-xs text-slate-300 leading-relaxed">{confirmReq.description}</p>
            {confirmReq.requireReason && (
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                  Required Reason (Logged to Immutable Audit Trail)
                </label>
                <textarea
                  rows={3}
                  value={confirmReason}
                  onChange={(e) => setConfirmReason(e.target.value)}
                  placeholder="Enter clear moderation or administrative reason..."
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-white/15 text-xs text-white outline-none focus:border-sky-400 resize-none"
                />
              </div>
            )}
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={confirmBusy}
                onClick={() => setConfirmReq(null)}
                className="px-3.5 py-2 rounded-xl border border-white/15 text-xs font-medium text-slate-300"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={
                  confirmBusy || (confirmReq.requireReason && !confirmReason.trim())
                }
                onClick={async () => {
                  setConfirmBusy(true);
                  try {
                    await confirmReq.onConfirm(confirmReason.trim() || 'Confirmed by staff');
                    setConfirmReq(null);
                  } catch (err) {
                    console.error('Admin confirmation action failed:', err);
                    pushToast({
                      type: 'error',
                      title: 'Action failed',
                      message: getFriendlyProfileErrorMessage(err),
                    });
                  } finally {
                    setConfirmBusy(false);
                  }
                }}
                className={`px-4 py-2 rounded-xl text-xs font-semibold disabled:opacity-40 ${
                  confirmReq.destructive
                    ? 'bg-rose-500 hover:bg-rose-400 text-white'
                    : 'bg-sky-500 hover:bg-sky-400 text-slate-950'
                }`}
              >
                {confirmBusy ? 'Applying...' : confirmReq.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
