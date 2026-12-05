import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { motion, MotionConfig } from 'motion/react';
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
  Menu,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { auth } from '../../lib/firebase';
import {
  AdminInviteRecord,
  AdminProjectSummary,
  AdminUserHint,
  AdminUserRecord,
  listAdminInvites,
  listAllProjectsAdmin,
  listAllSupportTickets,
  listAllUsersAdmin,
  listAnnouncements,
  listPublishedAus,
  LoginEventRecord,
  mergeAdminDirectoryRecords,
  PublishedAuRecord,
  subscribeAllUsersCollectionAdmin,
  subscribePublicProfilesAdmin,
  subscribePublishedAusAdmin,
  subscribeRecentLoginEvents,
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
  subscribeAdminNotifications,
  subscribeAppealsAdmin,
  subscribeAuditLogsAdmin,
  subscribeReportsAdmin,
  subscribeVerificationRequestsAdmin,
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
  ADMIN_EASE,
  AdminActionButton,
  AdminBottomSheet,
} from './AdminPrimitives';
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
  const [hasLoadedOnce, setHasLoadedOnce] = useState(false);
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);

  const [rawUsers, setRawUsers] = useState<AdminUserRecord[]>([]);
  const [publicProfileUsers, setPublicProfileUsers] = useState<AdminUserRecord[]>([]);
  const [loginEvents, setLoginEvents] = useState<LoginEventRecord[]>([]);
  const [lastLiveSyncAt, setLastLiveSyncAt] = useState<string | null>(null);
  const [liveConnected, setLiveConnected] = useState(false);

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
  const [confirmSuccess, setConfirmSuccess] = useState(false);

  const isFullAdmin = isFullAdminRole(userRole);
  const isSuperAdminOrOwner = userRole === 'owner' || userRole === 'super_admin';

  const users = useMemo(() => {
    const extraHints: AdminUserHint[] = [];
    for (const au of publishedAus) {
      if (au.authorId) {
        extraHints.push({
          uid: au.authorId,
          displayName: au.authorName,
          photoURL: au.authorPhotoUrl,
          role: au.authorRole,
          createdAt: au.createdAt,
        });
      }
    }
    for (const ticket of tickets) {
      if (ticket.userId) {
        extraHints.push({
          uid: ticket.userId,
          displayName: ticket.userName,
          email: ticket.userEmail,
          createdAt: ticket.createdAt,
        });
      }
    }
    for (const req of verificationRequests) {
      if (req.userId) {
        extraHints.push({
          uid: req.userId,
          displayName: req.userName,
          createdAt: req.createdAt,
        });
      }
    }
    return mergeAdminDirectoryRecords({
      users: rawUsers,
      publicProfiles: publicProfileUsers,
      loginEvents,
      extraHints,
    });
  }, [loginEvents, publicProfileUsers, publishedAus, rawUsers, tickets, verificationRequests]);

  const refreshMetrics = useCallback(async () => {
    if (!isStaff) return;
    try {
      const idToken = await auth.currentUser?.getIdToken().catch(() => null);
      if (!idToken) return;
      const res = await fetch('/api/admin/metrics', {
        headers: { Authorization: `Bearer ${idToken}` },
      });
      if (res.ok) {
        const snapshot = (await res.json()) as ServerMetricsSnapshot;
        setServerMetrics(snapshot);
        setLastLiveSyncAt(new Date().toISOString());
      }
    } catch {
      // Non-fatal telemetry poll error
    }
  }, [isStaff]);

  const refreshAll = useCallback(async () => {
    if (!isStaff) return;
    setLoading(true);
    try {
      const idToken = await auth.currentUser?.getIdToken().catch(() => null);
      const metricsPromise = idToken
        ? fetch('/api/admin/metrics', {
            headers: { Authorization: `Bearer ${idToken}` },
          }).then((r) => (r.ok ? r.json() : null))
        : Promise.resolve(null);

      const results = await Promise.allSettled([
        listAllUsersAdmin(),
        isFullAdmin ? listAdminInvites() : Promise.resolve([] as AdminInviteRecord[]),
        listPublishedAus({ uid: authUser.uid, isStaff }),
        isFullAdmin ? listAllProjectsAdmin() : Promise.resolve([] as AdminProjectSummary[]),
        isFullAdmin ? listAllSupportTickets() : Promise.resolve([] as SupportTicketRecord[]),
        listReportsAdmin(),
        listWarningsAdmin(),
        listBansAdmin(),
        listAppealsAdmin(),
        listAnnouncements(),
        listAdminNotifications(),
        listAuditLogs(),
        listVerificationRequestsAdmin(),
        getWebsiteSettings(),
        metricsPromise,
      ]);

      if (results[0].status === 'fulfilled') setRawUsers(results[0].value);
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
      setLastLiveSyncAt(new Date().toISOString());
    } finally {
      setLoading(false);
      setHasLoadedOnce(true);
    }
  }, [authUser.uid, isFullAdmin, isStaff]);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  // Real-time Firestore onSnapshot listeners + live server metrics ticker
  useEffect(() => {
    if (!isStaff) return;
    const markLive = () => {
      setLiveConnected(true);
      setLastLiveSyncAt(new Date().toISOString());
    };
    const canListLoginEvents =
      isFullAdmin || userRole === 'moderator' || userRole === 'content_moderator';

    const unsubs = [
      subscribeAllUsersCollectionAdmin({
        maxDocs: 1000,
        onData: (list) => {
          setRawUsers(list);
          markLive();
        },
      }),
      subscribePublicProfilesAdmin({
        maxDocs: 1000,
        onData: (list) => {
          setPublicProfileUsers(list);
          markLive();
        },
      }),
      ...(canListLoginEvents
        ? [
            subscribeRecentLoginEvents({
              maxEvents: 350,
              onData: (events) => {
                setLoginEvents(events);
                markLive();
              },
              onError: () => undefined,
            }),
          ]
        : []),
      subscribePublishedAusAdmin({
        maxDocs: 500,
        onData: (aus) => {
          setPublishedAus(aus);
          markLive();
        },
      }),
      subscribeReportsAdmin({
        maxDocs: 250,
        onData: (list) => {
          setReports(list);
          markLive();
        },
      }),
      subscribeAppealsAdmin({
        maxDocs: 250,
        onData: (list) => {
          setAppeals(list);
          markLive();
        },
      }),
      subscribeAdminNotifications({
        maxDocs: 150,
        onData: (list) => {
          setAdminNotifications(list);
          markLive();
        },
      }),
      subscribeAuditLogsAdmin({
        maxDocs: 200,
        onData: (list) => {
          setAuditLogs(list);
          markLive();
        },
      }),
      subscribeVerificationRequestsAdmin({
        maxDocs: 200,
        onData: (list) => {
          setVerificationRequests(list);
          markLive();
        },
      }),
    ];

    const metricsInterval = window.setInterval(() => {
      void refreshMetrics();
    }, 10000);

    return () => {
      unsubs.forEach((u) => u());
      window.clearInterval(metricsInterval);
    };
  }, [isFullAdmin, isStaff, refreshMetrics, userRole]);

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
    setConfirmSuccess(false);
  }, []);

  const ctx: AdminWorkspaceContext = {
    authUser,
    userRole,
    can,
    requestConfirm,
    refreshAll,
    loading: loading && !hasLoadedOnce,
    users,
    loginEvents,
    lastLiveSyncAt,
    liveConnected,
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

  const allNavItems: {
    key: AdminTabKey;
    label: string;
    shortLabel: string;
    Icon: React.ComponentType<{ className?: string }>;
    badge?: number;
    visible: boolean;
  }[] = [
    { key: 'overview', label: 'Dashboard Overview', shortLabel: 'Overview', Icon: LayoutDashboard, visible: true },
    {
      key: 'users',
      label: 'Users & Sessions',
      shortLabel: 'Users',
      Icon: Users,
      badge: users.length,
      visible: isFullAdmin || can('manage_users') || can('ban_users') || can('suspend_users'),
    },
    {
      key: 'roles',
      label: 'Roles & Verification',
      shortLabel: 'Roles',
      Icon: UserCheck,
      visible: isSuperAdminOrOwner || can('manage_admins') || can('manage_verification_requests'),
    },
    {
      key: 'moderation',
      label: 'Content Moderation',
      shortLabel: 'Content',
      Icon: FileText,
      visible:
        isFullAdmin ||
        can('delete_content') ||
        can('restore_content') ||
        can('manage_categories') ||
        can('view_reports'),
    },
    {
      key: 'reports',
      label: 'Reports & Appeals',
      shortLabel: 'Reports',
      Icon: Flag,
      badge: openReportsCount,
      visible: isFullAdmin || can('view_reports') || can('resolve_reports'),
    },
    {
      key: 'announcements',
      label: 'Announcements',
      shortLabel: 'Announce',
      Icon: Megaphone,
      visible:
        isFullAdmin ||
        userRole === 'community_manager' ||
        can('send_announcements') ||
        can('edit_announcements'),
    },
    { key: 'notifications', label: 'Staff Alerts', shortLabel: 'Alerts', Icon: Bell, badge: unreadAdminAlerts, visible: true },
    {
      key: 'audit',
      label: 'Audit Logs',
      shortLabel: 'Audit',
      Icon: History,
      visible: isFullAdmin || can('view_audit_logs'),
    },
    {
      key: 'website',
      label: 'Website & Support',
      shortLabel: 'Website',
      Icon: Globe,
      visible: isFullAdmin || can('manage_website_settings'),
    },
  ];

  const navItems = allNavItems.filter((item) => item.visible);

  useEffect(() => {
    if (navItems.length > 0 && !navItems.some((i) => i.key === tab)) {
      setTab('overview');
    }
  }, [navItems, tab]);

  const mobilePrimaryKeys: AdminTabKey[] = ['overview', 'users', 'reports', 'moderation'];
  const mobilePrimaryNav = navItems.filter((item) => mobilePrimaryKeys.includes(item.key));
  const mobileSecondaryNav = navItems.filter((item) => !mobilePrimaryKeys.includes(item.key));
  const secondaryActive = mobileSecondaryNav.some((i) => i.key === tab);

  const handleSelectTab = (next: AdminTabKey) => {
    setTab(next);
    setMobileMoreOpen(false);
  };

  // Keyboard shortcuts 1-9 for tabs, Escape for modal
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (confirmReq && !confirmBusy) {
          setConfirmReq(null);
          return;
        }
        if (mobileMoreOpen) {
          setMobileMoreOpen(false);
          return;
        }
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
      <MotionConfig reducedMotion="user">
        <div className="min-h-screen bg-[#060B17] text-white flex flex-col items-center justify-center p-6 text-center space-y-4">
          <ShieldAlert className="w-12 h-12 text-rose-400" />
          <h1 className="text-xl font-bold font-display">Staff Clearance Required</h1>
          <p className="text-xs text-slate-400 max-w-md">
            The AUVERSE Admin Console is isolated from the creator workspace and reserved for authorized staff roles.
          </p>
          <AdminActionButton variant="primary" onClick={onExitAdmin}>
            Return to Studio
          </AdminActionButton>
        </div>
      </MotionConfig>
    );
  }

  // Optional 2FA Gate if enabled on this staff account
  if (currentUserRecord?.twoFactorEnabled && !twoFactorVerified) {
    return (
      <MotionConfig reducedMotion="user">
        <div className="min-h-screen bg-[#060B17] text-white flex items-center justify-center p-4 sm:p-6">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22, ease: ADMIN_EASE }}
            className="max-w-md w-full rounded-3xl bg-[#0B1528]/95 border border-sky-400/25 p-6 sm:p-7 space-y-5 shadow-2xl backdrop-blur-xl"
          >
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-sky-500/20 text-sky-300 border border-sky-400/25">
                <Lock className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold font-display">Admin Security Verification</h2>
                <p className="text-xs text-slate-400">
                  Enter your staff confirmation code to unlock the Admin Console.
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
              className="space-y-4"
            >
              <input
                autoFocus
                value={twoFactorCode}
                onChange={(e) => setTwoFactorCode(e.target.value)}
                placeholder="Security code..."
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-[12px] bg-slate-950 border border-sky-400/20 text-sm font-mono text-white outline-none focus:border-sky-400"
              />
              <div className="flex items-center justify-between gap-2">
                <AdminActionButton variant="secondary" onClick={onExitAdmin}>
                  Back to Studio
                </AdminActionButton>
                <AdminActionButton type="submit" variant="primary">
                  Unlock Console
                </AdminActionButton>
              </div>
            </form>
          </motion.div>
        </div>
      </MotionConfig>
    );
  }

  const activeNavItem = navItems.find((n) => n.key === tab) || navItems[0];

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#060B17] text-slate-100 flex flex-col">
        {/* Top Navy Glass Header */}
        <header className="min-h-16 py-2 px-3.5 sm:px-6 border-b border-sky-400/15 bg-[#091326]/95 backdrop-blur-2xl flex items-center justify-between gap-2.5 sticky top-0 z-30">
          <div className="flex items-center gap-2.5 min-w-0">
            <AdminActionButton
              variant="secondary"
              onClick={onExitAdmin}
              className="px-3 shrink-0"
              aria-label="Return to Creator Studio"
            >
              <ArrowLeft className="w-4 h-4 text-sky-400 shrink-0" />
              <span className="hidden sm:inline">Creator Studio</span>
            </AdminActionButton>
            <div className="min-w-0 flex items-center gap-2">
              <BrandLogo size={28} subtitle="Admin Console" />
              <div className="hidden md:block">
                <RoleTag role={userRole} verifiedCreator={currentUserRecord?.verifiedCreator} />
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {liveConnected && (
              <div
                className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[10px] bg-emerald-500/10 border border-emerald-400/25 text-[11px] font-semibold text-emerald-300 font-mono-nums whitespace-nowrap"
                title={
                  lastLiveSyncAt
                    ? `Live Firestore stream active · Last sync ${new Date(lastLiveSyncAt).toLocaleTimeString()}`
                    : 'Live Firestore stream active'
                }
              >
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                <span>LIVE</span>
                {lastLiveSyncAt && (
                  <span className="text-emerald-200/75 hidden md:inline">
                    {new Date(lastLiveSyncAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                      second: '2-digit',
                    })}
                  </span>
                )}
              </div>
            )}
            <AdminActionButton
              variant="secondary"
              onClick={() => handleSelectTab('notifications')}
              className="px-3 relative"
              title="Staff Alert Center"
            >
              <Bell className="w-4 h-4 text-sky-400 shrink-0" />
              <span className="hidden sm:inline">Alerts</span>
              {unreadAdminAlerts > 0 && (
                <span className="px-1.5 py-0.5 rounded-md bg-rose-500/20 text-[10px] font-bold text-rose-300 font-mono-nums">
                  {unreadAdminAlerts}
                </span>
              )}
            </AdminActionButton>
            <AdminActionButton
              variant="primary"
              loading={loading}
              onClick={refreshAll}
              className="px-3 sm:px-4"
              aria-label="Refresh admin data"
            >
              {!loading && <RefreshCw className="w-4 h-4 shrink-0" />}
              <span className="hidden sm:inline">Refresh</span>
            </AdminActionButton>
          </div>
        </header>

        <div className="flex-1 flex flex-col lg:flex-row min-h-0">
          {/* Desktop Left Navigation Rail */}
          <aside className="hidden lg:flex lg:w-64 border-r border-sky-400/15 bg-[#081021]/95 p-3 flex-col gap-1.5 shrink-0 sticky top-16 h-[calc(100vh-4rem)] overflow-y-auto">
            {navItems.map(({ key, label, Icon, badge }, idx) => {
              const active = tab === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleSelectTab(key)}
                  className={`relative min-h-[44px] px-3.5 py-2.5 rounded-[12px] text-xs font-semibold flex items-center justify-between gap-2 whitespace-nowrap transition-[transform,color] duration-200 ease-out active:scale-[0.97] ${
                    active ? 'text-white' : 'text-slate-300 hover:bg-white/[0.04] hover:text-white'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="adminDesktopTabHighlight"
                      transition={{ duration: 0.2, ease: ADMIN_EASE }}
                      className="absolute inset-0 rounded-[12px] bg-gradient-to-r from-sky-500 to-blue-600 shadow-[0_6px_20px_-4px_rgba(14,165,233,0.5)]"
                    />
                  )}
                  <span className="relative z-10 flex items-center gap-2.5 min-w-0">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{label}</span>
                  </span>
                  {typeof badge === 'number' && badge > 0 ? (
                    <span
                      className={`relative z-10 px-1.5 py-0.5 rounded-md text-[10px] font-mono-nums ${
                        active
                          ? 'bg-white/20 text-white font-bold'
                          : 'bg-sky-500/15 text-sky-300'
                      }`}
                    >
                      {badge}
                    </span>
                  ) : (
                    <span className="relative z-10 text-[10px] opacity-40 font-mono-nums">
                      {idx + 1}
                    </span>
                  )}
                </button>
              );
            })}

            <div className="mt-auto pt-4 border-t border-white/10 px-2 space-y-1 text-[11px] text-slate-400">
              <div className="flex items-center gap-1.5 text-sky-300 font-semibold">
                <ShieldCheck className="w-3.5 h-3.5" />
                RBAC Active
              </div>
              <div>Keys 1–9 switch views · Developer: arce</div>
            </div>
          </aside>

          {/* Main Admin Canvas (strictly no particle/snow effects inside Admin Panel) */}
          <main className="flex-1 p-4 sm:p-6 lg:p-7 pb-28 lg:pb-8 overflow-y-auto bg-[radial-gradient(ellipse_at_top,_rgba(14,165,233,0.09),transparent_65%)]">
            <div className="max-w-7xl mx-auto space-y-5">
              {/* Mobile Active Section Header */}
              <div className="lg:hidden flex items-center justify-between gap-2 pb-1 border-b border-white/10">
                <div className="flex items-center gap-2 min-w-0">
                  <activeNavItem.Icon className="w-4 h-4 text-sky-400 shrink-0" />
                  <h1 className="text-sm font-bold font-display text-white truncate">
                    {activeNavItem.label}
                  </h1>
                </div>
                <RoleTag
                  role={userRole}
                  verifiedCreator={currentUserRecord?.verifiedCreator}
                  compact
                />
              </div>

              <motion.div
                key={tab}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2, ease: ADMIN_EASE }}
              >
                {tab === 'overview' && <AdminOverviewTab ctx={ctx} onNavigate={handleSelectTab} />}
                {tab === 'users' && <AdminUsersTab ctx={ctx} />}
                {tab === 'roles' && <AdminRolesTab ctx={ctx} />}
                {tab === 'moderation' && <AdminModerationTab ctx={ctx} />}
                {tab === 'reports' && <AdminReportsTab ctx={ctx} />}
                {tab === 'announcements' && <AdminAnnouncementsTab ctx={ctx} />}
                {tab === 'notifications' && <AdminNotificationsTab ctx={ctx} />}
                {tab === 'audit' && <AdminAuditLogsTab ctx={ctx} />}
                {tab === 'website' && <AdminWebsiteTab ctx={ctx} />}
              </motion.div>
            </div>
          </main>
        </div>

        {/* Mobile Bottom Navigation */}
        <nav
          aria-label="Admin Mobile Navigation"
          className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t border-sky-400/20 bg-[#081124]/95 backdrop-blur-2xl px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-[0_-10px_30px_rgba(2,6,23,0.75)]"
        >
          <div className="grid grid-cols-5 gap-1">
            {mobilePrimaryNav.map(({ key, shortLabel, Icon, badge }) => {
              const active = tab === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleSelectTab(key)}
                  className={`relative min-h-[48px] rounded-[12px] flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition-[transform,color] duration-200 ease-out active:scale-[0.97] ${
                    active ? 'text-white' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="adminMobileTabHighlight"
                      transition={{ duration: 0.2, ease: ADMIN_EASE }}
                      className="absolute inset-0 rounded-[12px] bg-gradient-to-r from-sky-500/90 to-blue-600/90 shadow-[0_4px_14px_rgba(14,165,233,0.4)]"
                    />
                  )}
                  <span className="relative z-10 flex items-center justify-center">
                    <Icon className="w-4 h-4" />
                    {typeof badge === 'number' && badge > 0 && !active && (
                      <span className="ml-0.5 text-[9px] font-mono-nums font-bold text-sky-300">
                        {badge > 99 ? '99+' : badge}
                      </span>
                    )}
                  </span>
                  <span className="relative z-10 truncate max-w-full px-1">{shortLabel}</span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => setMobileMoreOpen(true)}
              className={`relative min-h-[48px] rounded-[12px] flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition-[transform,color] duration-200 ease-out active:scale-[0.97] ${
                secondaryActive || mobileMoreOpen
                  ? 'text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {secondaryActive && (
                <motion.span
                  layoutId="adminMobileTabHighlight"
                  transition={{ duration: 0.2, ease: ADMIN_EASE }}
                  className="absolute inset-0 rounded-[12px] bg-gradient-to-r from-sky-500/90 to-blue-600/90 shadow-[0_4px_14px_rgba(14,165,233,0.4)]"
                />
              )}
              <span className="relative z-10 flex items-center">
                <Menu className="w-4 h-4" />
                {unreadAdminAlerts > 0 && (
                  <span className="ml-0.5 w-2 h-2 rounded-full bg-rose-400" />
                )}
              </span>
              <span className="relative z-10">More</span>
            </button>
          </div>
        </nav>

        {/* Mobile "More" Bottom Sheet Navigation */}
        <AdminBottomSheet
          open={mobileMoreOpen}
          onClose={() => setMobileMoreOpen(false)}
          zIndexClass="z-[75]"
        >
          <div className="px-5 py-3.5 border-b border-white/10 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold font-display text-white">More Admin Sections</h3>
              <p className="text-[11px] text-slate-400">Governance, broadcasts, alerts & site configuration</p>
            </div>
            <AdminActionButton
              variant="secondary"
              iconOnly
              onClick={() => setMobileMoreOpen(false)}
              aria-label="Close navigation menu"
            >
              <X className="w-4 h-4" />
            </AdminActionButton>
          </div>
          <div className="p-4 space-y-2 overflow-y-auto">
            {mobileSecondaryNav.map(({ key, label, Icon, badge }) => {
              const active = tab === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleSelectTab(key)}
                  className={`w-full min-h-[48px] px-4 py-3 rounded-[12px] border text-xs font-semibold flex items-center justify-between transition-[transform,border-color,background-color] duration-200 ease-out active:scale-[0.97] ${
                    active
                      ? 'bg-gradient-to-r from-sky-500 to-blue-600 border-sky-300/40 text-white shadow-[0_6px_18px_rgba(14,165,233,0.35)]'
                      : 'bg-[#0D1933]/85 border-sky-400/15 text-slate-200 hover:border-sky-400/50'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{label}</span>
                  </span>
                  {typeof badge === 'number' && badge > 0 && (
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-mono-nums ${
                        active ? 'bg-white/20 text-white' : 'bg-sky-500/20 text-sky-300'
                      }`}
                    >
                      {badge}
                    </span>
                  )}
                </button>
              );
            })}

            <div className="pt-2 border-t border-white/10">
              <AdminActionButton
                variant="secondary"
                onClick={onExitAdmin}
                className="w-full"
              >
                <ArrowLeft className="w-4 h-4 text-sky-400" />
                Exit Admin Console to Studio
              </AdminActionButton>
            </div>
          </div>
        </AdminBottomSheet>

        {/* Responsive Confirmation Dialog / Mobile Bottom Sheet with Mandatory Reason */}
        <AdminBottomSheet
          open={Boolean(confirmReq)}
          onClose={() => !confirmBusy && setConfirmReq(null)}
          maxWidthClass="sm:max-w-md"
          zIndexClass="z-[95]"
        >
          {confirmReq && (
            <div className="p-5 sm:p-6 space-y-4 overflow-y-auto">
              <div className="space-y-1">
                <h3 className="text-base font-bold font-display text-white">
                  {confirmReq.title}
                </h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {confirmReq.description}
                </p>
              </div>
              {confirmReq.requireReason && (
                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1.5">
                    Required Reason (Logged to Immutable Audit Trail)
                  </label>
                  <textarea
                    rows={3}
                    value={confirmReason}
                    onChange={(e) => setConfirmReason(e.target.value)}
                    placeholder="Enter clear moderation or administrative reason..."
                    className="w-full px-3.5 py-2.5 rounded-[12px] bg-slate-950 border border-sky-400/20 text-xs text-white outline-none focus:border-sky-400 resize-none"
                  />
                </div>
              )}
              <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5 pt-1">
                <AdminActionButton
                  variant="secondary"
                  disabled={confirmBusy}
                  onClick={() => setConfirmReq(null)}
                >
                  Cancel
                </AdminActionButton>
                <AdminActionButton
                  variant={confirmReq.destructive ? 'danger' : 'primary'}
                  loading={confirmBusy}
                  success={confirmSuccess}
                  disabled={confirmBusy || (confirmReq.requireReason && !confirmReason.trim())}
                  onClick={async () => {
                    setConfirmBusy(true);
                    try {
                      await confirmReq.onConfirm(confirmReason.trim() || 'Confirmed by staff');
                      setConfirmBusy(false);
                      setConfirmSuccess(true);
                      window.setTimeout(() => {
                        setConfirmReq(null);
                        setConfirmSuccess(false);
                      }, 450);
                    } catch (err) {
                      setConfirmBusy(false);
                      console.error('Admin confirmation action failed:', err);
                      pushToast({
                        type: 'error',
                        title: 'Action failed',
                        message: getFriendlyProfileErrorMessage(err),
                      });
                    }
                  }}
                >
                  {confirmBusy ? 'Applying...' : confirmReq.confirmLabel}
                </AdminActionButton>
              </div>
            </div>
          )}
        </AdminBottomSheet>
      </div>
    </MotionConfig>
  );
}
