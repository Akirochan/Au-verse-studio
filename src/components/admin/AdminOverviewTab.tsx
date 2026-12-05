import React, { useMemo } from 'react';
import {
  Activity,
  BadgeCheck,
  Ban,
  BookOpen,
  Clock,
  Database,
  Eye,
  Flag,
  Heart,
  History,
  LogIn,
  MessageSquare,
  Repeat2,
  Server,
  ShieldAlert,
  Star,
  TrendingUp,
  UserPlus,
  Users,
} from 'lucide-react';
import { AdminTabKey, AdminWorkspaceContext } from './adminTypes';
import { RoleTag } from '../RoleTag';
import { LiveStatTerminalChart } from './LiveStatTerminalChart';
import {
  AdminActionButton,
  AdminCard,
  AdminEmptyState,
  AdminSkeleton,
  AdminStatCard,
} from './AdminPrimitives';

export function AdminOverviewTab({
  ctx,
  onNavigate,
}: {
  ctx: AdminWorkspaceContext;
  onNavigate: (tab: AdminTabKey) => void;
}) {
  const stats = useMemo(() => {
    const now = Date.now();
    const oneDayMs = 24 * 60 * 60 * 1000;
    const fifteenMinMs = 15 * 60 * 1000;
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const todayMs = startOfToday.getTime();

    const totalUsers = ctx.users.length;
    const logOnlyUsers = ctx.users.filter((u) => Boolean(u.fromLoginLogOnly)).length;
    const syncedProfileUsers = totalUsers - logOnlyUsers;
    const unverifiedUsers = ctx.users.filter((u) => u.emailVerified === false).length;
    const newUsersToday = ctx.users.filter(
      (u) => new Date(u.createdAt).getTime() >= todayMs
    ).length;
    const activeUsers = ctx.users.filter(
      (u) =>
        u.status === 'active' &&
        now - new Date(u.lastActiveAt || u.lastLoginAt || u.updatedAt).getTime() <= 7 * oneDayMs
    ).length;

    const recentLoginUids = new Set(
      ctx.loginEvents
        .filter((ev) => now - new Date(ev.createdAt).getTime() <= fifteenMinMs)
        .map((ev) => ev.uid)
    );
    const onlineUsers = ctx.users.filter(
      (u) =>
        recentLoginUids.has(u.uid) ||
        now - new Date(u.lastActiveAt || u.lastLoginAt || u.updatedAt).getTime() <= fifteenMinMs
    ).length;

    const bannedUsers = ctx.users.filter(
      (u) => u.status === 'banned' || u.status === 'suspended' || u.status === 'disabled'
    ).length;
    const verifiedCreators = ctx.users.filter((u) => u.verifiedCreator).length;

    const signInsToday = ctx.loginEvents.filter(
      (ev) => new Date(ev.createdAt).getTime() >= todayMs
    ).length;

    const totalAus = ctx.publishedAus.length;
    const ausToday = ctx.publishedAus.filter(
      (au) => now - new Date(au.createdAt).getTime() <= oneDayMs
    ).length;
    const totalComments = ctx.publishedAus.reduce((s, a) => s + (a.commentsCount || 0), 0);
    const totalLikes = ctx.publishedAus.reduce((s, a) => s + (a.likesCount || 0), 0);
    const totalFavorites = ctx.publishedAus.reduce((s, a) => s + (a.favoritesCount || 0), 0);
    const totalReposts = ctx.publishedAus.reduce((s, a) => s + (a.repostsCount || 0), 0);
    const totalViews = ctx.publishedAus.reduce((s, a) => s + (a.viewsCount || 0), 0);

    const totalReports = ctx.reports.length;
    const pendingReports = ctx.reports.filter(
      (r) => r.status === 'pending' || r.status === 'reviewing' || r.status === 'escalated'
    ).length;
    const resolvedReports = ctx.reports.filter(
      (r) => r.status === 'resolved' || r.status === 'rejected'
    ).length;

    const payloadBytes = ctx.publishedAus.reduce(
      (sum, a) => sum + JSON.stringify(a.panels).length + JSON.stringify(a.characters).length,
      0
    );
    const storageMb = (payloadBytes / (1024 * 1024)).toFixed(2);

    return {
      totalUsers,
      syncedProfileUsers,
      logOnlyUsers,
      unverifiedUsers,
      newUsersToday,
      activeUsers,
      onlineUsers,
      bannedUsers,
      verifiedCreators,
      signInsToday,
      totalAus,
      ausToday,
      totalComments,
      totalLikes,
      totalFavorites,
      totalReposts,
      totalViews,
      totalReports,
      pendingReports,
      resolvedReports,
      storageMb,
    };
  }, [ctx.users, ctx.loginEvents, ctx.publishedAus, ctx.reports]);

  const topTrendingAus = useMemo(() => {
    return [...ctx.publishedAus]
      .sort(
        (a, b) =>
          b.viewsCount +
          b.likesCount * 3 +
          b.repostsCount * 4 -
          (a.viewsCount + a.likesCount * 3 + a.repostsCount * 4)
      )
      .slice(0, 5);
  }, [ctx.publishedAus]);

  if (ctx.loading) {
    return (
      <div className="space-y-6">
        <AdminSkeleton variant="kpi" count={8} />
        <AdminSkeleton variant="cards" count={2} />
        <AdminSkeleton variant="list" count={4} />
      </div>
    );
  }

  const primaryCards: {
    label: string;
    value: string | number;
    sub: string;
    Icon: React.ComponentType<{ className?: string }>;
    tab?: AdminTabKey;
    tone: 'sky' | 'amber' | 'rose' | 'emerald';
  }[] = [
    {
      label: 'Total Users',
      value: stats.totalUsers,
      sub: `${stats.syncedProfileUsers} synced · ${stats.unverifiedUsers} unverified · ${stats.onlineUsers} online`,
      Icon: Users,
      tab: 'users',
      tone: 'sky',
    },
    {
      label: 'Active Users (7d)',
      value: stats.activeUsers,
      sub: `${stats.signInsToday} sign-ins today · ${stats.verifiedCreators} verified`,
      Icon: Activity,
      tab: 'users',
      tone: 'emerald',
    },
    {
      label: 'Published AUs',
      value: stats.totalAus,
      sub: `${stats.ausToday} published today · ${ctx.projects.length} studio projects`,
      Icon: BookOpen,
      tab: 'moderation',
      tone: 'sky',
    },
    {
      label: 'Total Views',
      value: stats.totalViews.toLocaleString(),
      sub: `${stats.totalLikes} likes · ${stats.totalFavorites} favs · ${stats.totalReposts} reposts`,
      Icon: Eye,
      tab: 'moderation',
      tone: 'sky',
    },
    {
      label: 'Reports Queue',
      value: stats.pendingReports,
      sub: `${stats.resolvedReports} resolved · ${stats.totalReports} total reports`,
      Icon: Flag,
      tab: 'reports',
      tone: stats.pendingReports > 0 ? 'amber' : 'emerald',
    },
    {
      label: 'Restricted Accounts',
      value: stats.bannedUsers,
      sub: `${ctx.appeals.filter((a) => a.status === 'pending').length} pending appeals`,
      Icon: Ban,
      tab: 'users',
      tone: stats.bannedUsers > 0 ? 'rose' : 'sky',
    },
    {
      label: 'Live Traffic',
      value: ctx.serverMetrics?.totalRequests ?? 0,
      sub: `${ctx.serverMetrics?.apiRequests ?? 0} API calls · ${ctx.serverMetrics?.blockedRequests ?? 0} rate-limited`,
      Icon: TrendingUp,
      tone: 'sky',
    },
    {
      label: 'Cloud Payload',
      value: `${stats.storageMb} MB`,
      sub: `${ctx.serverMetrics?.status === 'healthy' ? 'Server healthy' : 'Checking'} · ${ctx.serverMetrics?.memoryMb ?? 0} MB RSS`,
      Icon: Database,
      tone: 'emerald',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Live KPI Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {primaryCards.map(({ label, value, sub, Icon, tab, tone }, idx) => (
          <AdminStatCard
            key={label}
            label={label}
            value={value}
            sub={sub}
            Icon={Icon}
            tone={tone}
            delay={idx * 0.025}
            onClick={tab ? () => onNavigate(tab) : undefined}
          />
        ))}
      </div>

      {/* Live Candlestick Statistics Terminal + System & Sign-In Pulse */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 items-start">
        <div className="xl:col-span-2">
          <LiveStatTerminalChart ctx={ctx} />
        </div>

        {/* System Status, Live Sign-In Feed & Quick Actions */}
        <AdminCard className="p-5 space-y-4" delay={0.12}>
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold font-display text-white flex items-center gap-2">
              <Server className="w-4 h-4 text-emerald-400" />
              System & Live Stream
            </h3>
            <span
              className={`inline-flex items-center gap-1.5 text-[11px] font-semibold font-mono-nums ${
                ctx.liveConnected ? 'text-emerald-400' : 'text-amber-300'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  ctx.liveConnected ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'
                }`}
              />
              {ctx.liveConnected ? 'Streaming' : 'Syncing'}
            </span>
          </div>

          <div className="space-y-2 text-xs">
            <div className="flex items-center justify-between py-1.5 border-b border-white/10">
              <span className="text-slate-400">Merged Directory</span>
              <span className="font-mono-nums font-bold text-white">
                {stats.totalUsers} accounts
                {stats.logOnlyUsers > 0 ? ` (${stats.logOnlyUsers} log-only)` : ''}
              </span>
            </div>
            <div className="flex items-center justify-between py-1.5 border-b border-white/10">
              <span className="text-slate-400">Open Support Tickets</span>
              <span className="font-mono-nums font-bold text-white">
                {ctx.tickets.filter((t) => t.status !== 'resolved').length}
              </span>
            </div>
            <div className="flex items-center justify-between py-1.5 border-b border-white/10">
              <span className="text-slate-400">Verification Requests</span>
              <span className="font-mono-nums font-bold text-white">
                {ctx.verificationRequests.filter((v) => v.status === 'pending').length} pending
              </span>
            </div>
            <div className="flex items-center justify-between py-1.5 border-b border-white/10">
              <span className="text-slate-400">Active Warnings</span>
              <span className="font-mono-nums font-bold text-amber-300">
                {ctx.warnings.length}
              </span>
            </div>
            <div className="flex items-center justify-between py-1.5 border-b border-white/10">
              <span className="text-slate-400">Server Uptime</span>
              <span className="font-mono-nums text-slate-200 inline-flex items-center gap-1">
                <Clock className="w-3 h-3 text-sky-400" />
                {Math.floor((ctx.serverMetrics?.uptimeSec || 0) / 60)}m ·{' '}
                {ctx.serverMetrics?.memoryMb ?? 0} MB
              </span>
            </div>
            <div className="flex items-center justify-between py-1.5">
              <span className="text-slate-400">Maintenance Mode</span>
              <span
                className={`font-semibold ${
                  ctx.settings.maintenanceMode ? 'text-rose-400' : 'text-emerald-400'
                }`}
              >
                {ctx.settings.maintenanceMode ? 'Enabled' : 'Off'}
              </span>
            </div>
          </div>

          {/* Latest Live Sign-Ins */}
          <div className="pt-2 border-t border-white/10 space-y-2">
            <div className="flex items-center justify-between text-[11px] font-semibold text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <LogIn className="w-3.5 h-3.5 text-sky-400" />
                Latest Live Sign-Ins
              </span>
              <button
                type="button"
                onClick={() => onNavigate('users')}
                className="text-sky-400 hover:text-sky-300 text-[11px]"
              >
                View all
              </button>
            </div>
            {ctx.loginEvents.length === 0 ? (
              <div className="text-[11px] text-slate-500 py-2">
                No sign-in events streamed yet.
              </div>
            ) : (
              <div className="space-y-1.5">
                {ctx.loginEvents.slice(0, 4).map((ev) => (
                  <div
                    key={ev.id}
                    className="px-2.5 py-2 rounded-lg bg-white/[0.03] border border-white/10 flex items-center justify-between gap-2 text-[11px]"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-white truncate">
                        {ev.displayName || ev.email}
                      </div>
                      <div className="text-[10px] text-slate-400 truncate">
                        {ev.method === 'google' ? 'Google' : 'Email'} ·{' '}
                        <span className={ev.emailVerified ? 'text-emerald-400' : 'text-amber-300'}>
                          {ev.emailVerified ? 'Verified' : 'Unverified'}
                        </span>
                      </div>
                    </div>
                    <span className="text-[10px] font-mono-nums text-slate-400 shrink-0">
                      {new Date(ev.createdAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            <AdminActionButton
              variant="primary"
              onClick={() => onNavigate('reports')}
              className="w-full"
            >
              <ShieldAlert className="w-4 h-4 shrink-0" /> Review Reports
            </AdminActionButton>
            <AdminActionButton
              variant="secondary"
              onClick={() => onNavigate('announcements')}
              className="w-full"
            >
              <UserPlus className="w-4 h-4 text-sky-400 shrink-0" /> Broadcast
            </AdminActionButton>
          </div>
        </AdminCard>
      </div>

      {/* Trending AUs & Recent Audit Trail */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <AdminCard className="p-5 space-y-3" delay={0.14}>
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold font-display text-white">
              Top Trending Published AUs
            </h3>
            <AdminActionButton
              variant="secondary"
              onClick={() => onNavigate('moderation')}
              className="px-3"
            >
              Manage All
            </AdminActionButton>
          </div>
          {topTrendingAus.length === 0 ? (
            <AdminEmptyState
              Icon={BookOpen}
              title="No published AUs yet"
              description="Once creators publish AUs online, top-performing stories appear here."
            />
          ) : (
            <div className="space-y-2.5">
              {topTrendingAus.map((au) => (
                <div
                  key={au.id}
                  className="p-3 rounded-xl bg-white/[0.03] border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white truncate flex items-center gap-1.5">
                      <span className="truncate">{au.title}</span>
                      {au.featured && (
                        <Star className="w-3 h-3 text-amber-400 fill-amber-400 shrink-0" />
                      )}
                    </div>
                    <div className="text-[11px] text-slate-400 flex items-center gap-1.5 mt-0.5 flex-wrap">
                      <span>by {au.authorName}</span>
                      <RoleTag role={au.authorRole} compact />
                      <span>·</span>
                      <span>{au.category}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 text-[11px] font-mono-nums text-slate-300 shrink-0">
                    <span className="inline-flex items-center gap-1">
                      <Eye className="w-3 h-3 text-sky-400" /> {au.viewsCount}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Heart className="w-3 h-3 text-rose-400" /> {au.likesCount}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Repeat2 className="w-3 h-3 text-emerald-400" /> {au.repostsCount}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MessageSquare className="w-3 h-3 text-indigo-400" /> {au.commentsCount}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </AdminCard>

        <AdminCard className="p-5 space-y-3" delay={0.16}>
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold font-display text-white">
              Recent Staff & Security Activity
            </h3>
            <AdminActionButton
              variant="secondary"
              onClick={() => onNavigate('audit')}
              className="px-3"
            >
              Audit Logs
            </AdminActionButton>
          </div>
          {ctx.auditLogs.length === 0 ? (
            <AdminEmptyState
              Icon={History}
              title="No audit activity yet"
              description="Administrative actions and enforcement reviews are logged here automatically."
            />
          ) : (
            <div className="space-y-2.5">
              {ctx.auditLogs.slice(0, 6).map((log) => (
                <div
                  key={log.id}
                  className="p-3 rounded-xl bg-white/[0.03] border border-white/10 flex items-start justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-white flex items-center gap-1.5 flex-wrap">
                      <span>{log.actorName}</span>
                      <RoleTag role={log.actorRole} compact />
                      <span className="text-sky-300">{log.action}</span>
                    </div>
                    <div className="text-[11px] text-slate-400 truncate mt-0.5">
                      {log.targetLabel || log.targetId} — {log.reason}
                    </div>
                  </div>
                  <span className="text-[10px] font-mono-nums text-slate-500 shrink-0">
                    {new Date(log.createdAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
              ))}
            </div>
          )}
        </AdminCard>
      </div>

      {/* Verified Creator Highlight Strip */}
      <AdminCard className="p-4 flex flex-wrap items-center justify-between gap-3 text-xs" delay={0.18}>
        <div className="flex items-center gap-2 text-slate-300">
          <BadgeCheck className="w-4 h-4 text-sky-400 shrink-0" />
          <span>
            {stats.verifiedCreators} Verified Creators · {ctx.invites.length} Pre-Authorized Staff Invites ·{' '}
            {ctx.announcements.filter((a) => a.active).length} Active Announcements ·{' '}
            {ctx.loginEvents.length} Streamed Sign-In Events
          </span>
        </div>
        <AdminActionButton variant="secondary" onClick={() => onNavigate('roles')}>
          Configure Roles & Verification
        </AdminActionButton>
      </AdminCard>
    </div>
  );
}
