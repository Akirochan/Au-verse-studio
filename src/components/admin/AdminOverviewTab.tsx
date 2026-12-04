import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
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
import {
  ADMIN_EASE,
  AdminActionButton,
  AdminCard,
  AdminEmptyState,
  AdminSkeleton,
  AdminSlidingTabs,
  AdminStatCard,
} from './AdminPrimitives';

export function AdminOverviewTab({
  ctx,
  onNavigate,
}: {
  ctx: AdminWorkspaceContext;
  onNavigate: (tab: AdminTabKey) => void;
}) {
  const [chartMode, setChartMode] = useState<'traffic' | 'engagement'>('traffic');

  const stats = useMemo(() => {
    const now = Date.now();
    const oneDayMs = 24 * 60 * 60 * 1000;
    const fifteenMinMs = 15 * 60 * 1000;

    const totalUsers = ctx.users.length;
    const newUsersToday = ctx.users.filter(
      (u) => now - new Date(u.createdAt).getTime() <= oneDayMs
    ).length;
    const activeUsers = ctx.users.filter(
      (u) =>
        u.status === 'active' &&
        now - new Date(u.lastActiveAt || u.updatedAt).getTime() <= 7 * oneDayMs
    ).length;
    const onlineUsers = ctx.users.filter(
      (u) => now - new Date(u.lastActiveAt || u.updatedAt).getTime() <= fifteenMinMs
    ).length;
    const bannedUsers = ctx.users.filter(
      (u) => u.status === 'banned' || u.status === 'suspended' || u.status === 'disabled'
    ).length;
    const verifiedCreators = ctx.users.filter((u) => u.verifiedCreator).length;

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
      newUsersToday,
      activeUsers,
      onlineUsers,
      bannedUsers,
      verifiedCreators,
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
  }, [ctx.users, ctx.publishedAus, ctx.reports]);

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

  const trafficSeries = useMemo(() => {
    const raw = ctx.serverMetrics?.dailySeries || [];
    if (raw.length > 0) return raw.slice(-7);
    const today = new Date().toISOString().slice(0, 10);
    return [
      {
        date: today,
        requests: ctx.serverMetrics?.totalRequests || 1,
        pageViews: ctx.serverMetrics?.pageViews || 1,
        aiCalls: ctx.serverMetrics?.aiRequests || 0,
      },
    ];
  }, [ctx.serverMetrics]);

  const maxTrafficVal = Math.max(
    1,
    ...trafficSeries.map((d) => Math.max(d.requests, d.pageViews))
  );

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
      sub: `${stats.newUsersToday} new today · ${stats.onlineUsers} online now`,
      Icon: Users,
      tab: 'users',
      tone: 'sky',
    },
    {
      label: 'Active Users (7d)',
      value: stats.activeUsers,
      sub: `${stats.verifiedCreators} verified creators`,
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

  const engagementBars = [
    { label: 'Views', value: stats.totalViews, color: 'bg-sky-400' },
    { label: 'Likes', value: stats.totalLikes, color: 'bg-rose-400' },
    { label: 'Favorites', value: stats.totalFavorites, color: 'bg-amber-400' },
    { label: 'Reposts', value: stats.totalReposts, color: 'bg-emerald-400' },
    { label: 'Comments', value: stats.totalComments, color: 'bg-indigo-400' },
  ];
  const maxEng = Math.max(1, ...engagementBars.map((e) => e.value));

  return (
    <div className="space-y-6">
      {/* KPI Metric Cards */}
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

      {/* Interactive Analytics + Server Health */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <AdminCard className="xl:col-span-2 p-5 space-y-4" delay={0.08}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold font-display text-white">
                Platform Traffic & Engagement Analytics
              </h3>
              <p className="text-xs text-slate-400">
                Real-time telemetry from Express server & Firestore collections
              </p>
            </div>
            <AdminSlidingTabs
              layoutId="adminOverviewChartMode"
              value={chartMode}
              onChange={setChartMode}
              items={[
                { key: 'traffic', label: 'Daily Traffic' },
                { key: 'engagement', label: 'Community Engagement' },
              ]}
            />
          </div>

          {chartMode === 'traffic' ? (
            <div className="space-y-3 pt-2">
              <div className="h-44 flex items-end gap-3 px-2">
                {trafficSeries.map((day) => {
                  const reqScale = Math.max(0.08, day.requests / maxTrafficVal);
                  const pvScale = Math.max(0.05, day.pageViews / maxTrafficVal);
                  return (
                    <div key={day.date} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                      <div className="w-full flex items-end justify-center gap-1.5 h-32">
                        <motion.div
                          initial={{ scaleY: 0 }}
                          animate={{ scaleY: reqScale }}
                          transition={{ duration: 0.25, ease: ADMIN_EASE }}
                          style={{ transformOrigin: 'bottom' }}
                          className="w-3.5 sm:w-5 h-full rounded-t-md bg-gradient-to-t from-blue-600 to-sky-400"
                          title={`${day.date}: ${day.requests} requests`}
                        />
                        <motion.div
                          initial={{ scaleY: 0 }}
                          animate={{ scaleY: pvScale }}
                          transition={{ duration: 0.25, ease: ADMIN_EASE }}
                          style={{ transformOrigin: 'bottom' }}
                          className="w-3.5 sm:w-5 h-full rounded-t-md bg-indigo-400/80"
                          title={`${day.date}: ${day.pageViews} page views`}
                        />
                      </div>
                      <span className="text-[10px] font-mono-nums text-slate-400">
                        {day.date.slice(5)}
                      </span>
                    </div>
                  );
                })}
              </div>
              <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-400 pt-2 border-t border-white/10">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-sky-500" /> HTTP Requests ({ctx.serverMetrics?.totalRequests ?? 0})
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-indigo-400" /> Page Views ({ctx.serverMetrics?.pageViews ?? 0})
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="w-3 h-3 text-sky-400" /> Uptime{' '}
                  {Math.floor((ctx.serverMetrics?.uptimeSec || 0) / 60)}m
                </span>
              </div>
            </div>
          ) : (
            <div className="space-y-3 pt-2">
              {engagementBars.map((bar) => {
                const ratio = Math.max(0.04, bar.value / maxEng);
                return (
                  <div key={bar.label} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-300 font-medium">{bar.label}</span>
                      <span className="font-mono-nums text-white font-semibold">
                        {bar.value.toLocaleString()}
                      </span>
                    </div>
                    <div className="h-2.5 rounded-full bg-white/5 overflow-hidden">
                      <motion.div
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: ratio }}
                        transition={{ duration: 0.25, ease: ADMIN_EASE }}
                        style={{ transformOrigin: 'left' }}
                        className={`h-full w-full rounded-full ${bar.color}`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </AdminCard>

        {/* System Status & Quick Actions */}
        <AdminCard className="p-5 space-y-4" delay={0.12}>
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold font-display text-white flex items-center gap-2">
              <Server className="w-4 h-4 text-emerald-400" />
              System & Moderation Pulse
            </h3>
            <span className="text-[11px] font-semibold text-emerald-400">Online</span>
          </div>

          <div className="space-y-2.5 text-xs">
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
              <span className="text-slate-400">Maintenance Mode</span>
              <span
                className={`font-semibold ${
                  ctx.settings.maintenanceMode ? 'text-rose-400' : 'text-emerald-400'
                }`}
              >
                {ctx.settings.maintenanceMode ? 'Enabled' : 'Off'}
              </span>
            </div>
            <div className="flex items-center justify-between py-1.5">
              <span className="text-slate-400">Blocked / Rate-Limited</span>
              <span className="font-mono-nums text-slate-200">
                {ctx.serverMetrics?.blockedRequests ?? 0}
              </span>
            </div>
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
                      {au.featured && <Star className="w-3 h-3 text-amber-400 fill-amber-400 shrink-0" />}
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
            {ctx.announcements.filter((a) => a.active).length} Active Announcements
          </span>
        </div>
        <AdminActionButton variant="secondary" onClick={() => onNavigate('roles')}>
          Configure Roles & Verification
        </AdminActionButton>
      </AdminCard>
    </div>
  );
}
