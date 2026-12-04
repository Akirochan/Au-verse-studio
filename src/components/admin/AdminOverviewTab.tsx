import React, { useMemo, useState } from 'react';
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

  const primaryCards: {
    label: string;
    value: string | number;
    sub: string;
    Icon: React.ComponentType<{ className?: string }>;
    tab?: AdminTabKey;
  }[] = [
    {
      label: 'Total Users',
      value: stats.totalUsers,
      sub: `${stats.newUsersToday} new today · ${stats.onlineUsers} online now`,
      Icon: Users,
      tab: 'users',
    },
    {
      label: 'Active Users (7d)',
      value: stats.activeUsers,
      sub: `${stats.verifiedCreators} verified creators`,
      Icon: Activity,
      tab: 'users',
    },
    {
      label: 'Published AUs',
      value: stats.totalAus,
      sub: `${stats.ausToday} published today · ${ctx.projects.length} studio projects`,
      Icon: BookOpen,
      tab: 'moderation',
    },
    {
      label: 'Total Views',
      value: stats.totalViews.toLocaleString(),
      sub: `${stats.totalLikes} likes · ${stats.totalFavorites} favs · ${stats.totalReposts} reposts`,
      Icon: Eye,
      tab: 'moderation',
    },
    {
      label: 'Reports Queue',
      value: stats.pendingReports,
      sub: `${stats.resolvedReports} resolved · ${stats.totalReports} total reports`,
      Icon: Flag,
      tab: 'reports',
    },
    {
      label: 'Restricted Accounts',
      value: stats.bannedUsers,
      sub: `${ctx.appeals.filter((a) => a.status === 'pending').length} pending appeals`,
      Icon: Ban,
      tab: 'users',
    },
    {
      label: 'Live Traffic',
      value: ctx.serverMetrics?.totalRequests ?? 0,
      sub: `${ctx.serverMetrics?.apiRequests ?? 0} API calls · ${ctx.serverMetrics?.blockedRequests ?? 0} rate-limited`,
      Icon: TrendingUp,
    },
    {
      label: 'Cloud Payload',
      value: `${stats.storageMb} MB`,
      sub: `${ctx.serverMetrics?.status === 'healthy' ? 'Server healthy' : 'Checking'} · ${ctx.serverMetrics?.memoryMb ?? 0} MB RSS`,
      Icon: Database,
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
        {primaryCards.map(({ label, value, sub, Icon, tab }) => (
          <button
            key={label}
            type="button"
            onClick={() => tab && onNavigate(tab)}
            className="text-left p-4 rounded-2xl bg-[#0D162B]/85 border border-white/10 hover:border-sky-400/50 transition-all group"
          >
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span className="font-medium">{label}</span>
              <Icon className="w-4 h-4 text-sky-400 group-hover:scale-110 transition-transform" />
            </div>
            <div className="text-2xl font-bold font-display text-white mt-2 font-mono-nums">
              {value}
            </div>
            <div className="text-[11px] text-slate-400 mt-1 truncate">{sub}</div>
          </button>
        ))}
      </div>

      {/* Interactive Analytics + Server Health */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <div className="xl:col-span-2 p-5 rounded-2xl bg-[#0D162B]/85 border border-white/10 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold font-display text-white">
                Platform Traffic & Engagement Analytics
              </h3>
              <p className="text-xs text-slate-400">
                Real-time telemetry from Express server & Firestore collections
              </p>
            </div>
            <div className="flex items-center gap-1 p-1 rounded-xl bg-white/5 border border-white/10 text-xs">
              <button
                type="button"
                onClick={() => setChartMode('traffic')}
                className={`px-3 py-1 rounded-lg font-medium transition-colors ${
                  chartMode === 'traffic'
                    ? 'bg-sky-500 text-slate-950 font-semibold'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Daily Traffic
              </button>
              <button
                type="button"
                onClick={() => setChartMode('engagement')}
                className={`px-3 py-1 rounded-lg font-medium transition-colors ${
                  chartMode === 'engagement'
                    ? 'bg-sky-500 text-slate-950 font-semibold'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Community Engagement
              </button>
            </div>
          </div>

          {chartMode === 'traffic' ? (
            <div className="space-y-3 pt-2">
              <div className="h-44 flex items-end gap-3 px-2">
                {trafficSeries.map((day) => {
                  const reqPct = Math.max(8, Math.round((day.requests / maxTrafficVal) * 100));
                  const pvPct = Math.max(4, Math.round((day.pageViews / maxTrafficVal) * 100));
                  return (
                    <div key={day.date} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                      <div className="w-full flex items-end justify-center gap-1.5 h-32">
                        <div
                          className="w-3.5 sm:w-5 rounded-t-md bg-sky-500/80 hover:bg-sky-400 transition-all"
                          style={{ height: `${reqPct}%` }}
                          title={`${day.date}: ${day.requests} requests`}
                        />
                        <div
                          className="w-3.5 sm:w-5 rounded-t-md bg-indigo-400/75 hover:bg-indigo-300 transition-all"
                          style={{ height: `${pvPct}%` }}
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
              <div className="flex items-center gap-5 text-[11px] text-slate-400 pt-2 border-t border-white/10">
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
              {engagementBars.map((bar) => (
                <div key={bar.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-300 font-medium">{bar.label}</span>
                    <span className="font-mono-nums text-white font-semibold">
                      {bar.value.toLocaleString()}
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-white/5 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${bar.color} transition-all duration-500`}
                      style={{ width: `${Math.max(4, Math.round((bar.value / maxEng) * 100))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* System Status & Quick Actions */}
        <div className="p-5 rounded-2xl bg-[#0D162B]/85 border border-white/10 space-y-4">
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

          <div className="grid grid-cols-2 gap-2 pt-2">
            <button
              type="button"
              onClick={() => onNavigate('reports')}
              className="px-3 py-2 rounded-xl bg-sky-500/15 border border-sky-400/30 text-sky-300 text-xs font-semibold hover:bg-sky-500/25 flex items-center justify-center gap-1.5"
            >
              <ShieldAlert className="w-3.5 h-3.5" /> Review Reports
            </button>
            <button
              type="button"
              onClick={() => onNavigate('announcements')}
              className="px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-slate-200 text-xs font-semibold hover:border-sky-400 flex items-center justify-center gap-1.5"
            >
              <UserPlus className="w-3.5 h-3.5" /> Broadcast
            </button>
          </div>
        </div>
      </div>

      {/* Trending AUs & Recent Audit Trail */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="p-5 rounded-2xl bg-[#0D162B]/85 border border-white/10 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold font-display text-white">
              Top Trending Published AUs
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('moderation')}
              className="text-xs text-sky-400 hover:underline"
            >
              Manage All
            </button>
          </div>
          {topTrendingAus.length === 0 ? (
            <div className="text-xs text-slate-400 py-8 text-center">
              No published AUs yet.
            </div>
          ) : (
            <div className="space-y-2">
              {topTrendingAus.map((au) => (
                <div
                  key={au.id}
                  className="p-3 rounded-xl bg-white/[0.03] border border-white/10 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white truncate flex items-center gap-1.5">
                      <span>{au.title}</span>
                      {au.featured && <Star className="w-3 h-3 text-amber-400 fill-amber-400" />}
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
        </div>

        <div className="p-5 rounded-2xl bg-[#0D162B]/85 border border-white/10 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold font-display text-white">
              Recent Staff & Security Activity
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('audit')}
              className="text-xs text-sky-400 hover:underline"
            >
              View Full Audit Logs
            </button>
          </div>
          {ctx.auditLogs.length === 0 ? (
            <div className="text-xs text-slate-400 py-8 text-center">
              No administrative actions recorded yet.
            </div>
          ) : (
            <div className="space-y-2">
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
        </div>
      </div>

      {/* Verified Creator Highlight Strip */}
      <div className="p-4 rounded-2xl bg-[#0D162B]/85 border border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 text-slate-300">
          <BadgeCheck className="w-4 h-4 text-sky-400" />
          <span>
            {stats.verifiedCreators} Verified Creators · {ctx.invites.length} Pre-Authorized Staff Invites ·{' '}
            {ctx.announcements.filter((a) => a.active).length} Active Announcements
          </span>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('roles')}
          className="text-sky-400 hover:underline font-semibold"
        >
          Configure Roles & Verification →
        </button>
      </div>
    </div>
  );
}
