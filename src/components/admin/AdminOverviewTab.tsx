import React, { useMemo } from 'react';
import {
  Activity,
  CheckCircle2,
  Database,
  FileText,
  Flame,
  HardDrive,
  ShieldAlert,
  TrendingUp,
  UserCheck,
  Users,
} from 'lucide-react';
import { AdminProjectSummary, AdminUserRecord, PublishedAuRecord } from '../../lib/firestoreSync';
import { AuditLogRecord, ModerationReportRecord } from '../../types/moderation';
import { RoleTag } from '../RoleTag';

export function AdminOverviewTab({
  users,
  publishedAus,
  projects,
  reports,
  auditLogs,
  latencyMs,
}: {
  users: AdminUserRecord[];
  publishedAus: PublishedAuRecord[];
  projects: AdminProjectSummary[];
  reports: ModerationReportRecord[];
  auditLogs: AuditLogRecord[];
  latencyMs: number | null;
}) {
  const stats = useMemo(() => {
    const now = Date.now();
    const dayAgo = now - 24 * 60 * 60 * 1000;
    const weekAgo = now - 7 * 24 * 60 * 60 * 1000;

    const activeUsers = users.filter((u) => {
      const t = new Date(u.lastActiveAt || u.updatedAt).getTime();
      return t >= weekAgo && u.status === 'active';
    }).length;

    const newUsersToday = users.filter(
      (u) => new Date(u.createdAt).getTime() >= dayAgo
    ).length;

    const pendingReports = reports.filter((r) =>
      ['submitted', 'under_review', 'needs_info'].includes(r.status)
    ).length;

    const resolvedReports = reports.filter((r) =>
      ['resolved', 'accepted', 'rejected', 'archived'].includes(r.status)
    ).length;

    const removedContent = publishedAus.filter(
      (a) => a.moderationStatus === 'removed' || a.moderationStatus === 'hidden'
    ).length;

    const totalBytes = publishedAus.reduce((acc, au) => {
      return acc + JSON.stringify(au.panels).length + JSON.stringify(au.characters).length;
    }, 0) + projects.reduce((acc, p) => acc + p.panelCount * 2400 + p.characterCount * 900, 0);
    const storageMb = (totalBytes / (1024 * 1024)).toFixed(2);

    return {
      totalUsers: users.length,
      activeUsers,
      newUsersToday,
      publishedCount: publishedAus.length,
      pendingReports,
      resolvedReports,
      removedContent,
      storageMb,
    };
  }, [users, publishedAus, projects, reports]);

  // Real 7-day traffic derived from user activity, published AUs, reports, and audit events
  const dailyTraffic = useMemo(() => {
    const days: { label: string; isoDate: string; activity: number; reports: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000);
      const isoDate = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString(undefined, { weekday: 'short' });
      const userHits = users.filter(
        (u) => (u.lastActiveAt || u.updatedAt).slice(0, 10) === isoDate
      ).length;
      const auHits = publishedAus.filter((a) => a.updatedAt.slice(0, 10) === isoDate).length;
      const projHits = projects.filter((p) => p.updatedAt.slice(0, 10) === isoDate).length;
      const repHits = reports.filter((r) => r.createdAt.slice(0, 10) === isoDate).length;
      days.push({
        label,
        isoDate,
        activity: userHits + auHits * 2 + projHits,
        reports: repHits,
      });
    }
    const maxVal = Math.max(1, ...days.map((d) => d.activity + d.reports));
    return { days, maxVal };
  }, [users, publishedAus, projects, reports]);

  const activeWriters = useMemo(() => {
    const byAuthor = new Map<
      string,
      { name: string; role: AdminUserRecord['role']; count: number; panels: number }
    >();
    for (const au of publishedAus) {
      const cur = byAuthor.get(au.authorId) || {
        name: au.authorName,
        role: au.authorRole,
        count: 0,
        panels: 0,
      };
      cur.count += 1;
      cur.panels += au.panelCount;
      byAuthor.set(au.authorId, cur);
    }
    return Array.from(byAuthor.values())
      .sort((a, b) => b.count - a.count || b.panels - a.panels)
      .slice(0, 5);
  }, [publishedAus]);

  const trendingAus = useMemo(() => {
    return publishedAus
      .filter((a) => a.moderationStatus === 'active')
      .slice()
      .sort((a, b) => {
        if (a.featured !== b.featured) return a.featured ? -1 : 1;
        return b.panelCount - a.panelCount;
      })
      .slice(0, 5);
  }, [publishedAus]);

  const recentSignIns = useMemo(() => {
    return users
      .slice()
      .sort(
        (a, b) =>
          new Date(b.lastLoginAt || b.updatedAt).getTime() -
          new Date(a.lastLoginAt || a.updatedAt).getTime()
      )
      .slice(0, 5);
  }, [users]);

  const kpis = [
    { label: 'Total Users', value: stats.totalUsers, Icon: Users, tone: 'text-sky-400' },
    { label: 'Active Users (7d)', value: stats.activeUsers, Icon: UserCheck, tone: 'text-emerald-400' },
    { label: 'New Users Today', value: stats.newUsersToday, Icon: TrendingUp, tone: 'text-cyan-400' },
    { label: 'Published AUs', value: stats.publishedCount, Icon: FileText, tone: 'text-indigo-400' },
    { label: 'Pending Reports', value: stats.pendingReports, Icon: ShieldAlert, tone: 'text-amber-400' },
    { label: 'Resolved Reports', value: stats.resolvedReports, Icon: CheckCircle2, tone: 'text-emerald-400' },
    { label: 'Removed / Hidden', value: stats.removedContent, Icon: Flame, tone: 'text-rose-400' },
    { label: 'Storage Usage', value: `${stats.storageMb} MB`, Icon: HardDrive, tone: 'text-slate-400' },
  ];

  return (
    <div className="space-y-6">
      {/* KPI Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {kpis.map(({ label, value, Icon, tone }) => (
          <div
            key={label}
            className="p-3.5 rounded-2xl bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 space-y-1.5"
          >
            <div className="flex items-center justify-between text-[11px] font-medium text-slate-500 dark:text-slate-400">
              <span>{label}</span>
              <Icon className={`w-3.5 h-3.5 ${tone}`} />
            </div>
            <div className="text-xl font-bold font-mono-nums text-slate-900 dark:text-white">
              {value}
            </div>
          </div>
        ))}
      </div>

      {/* Real-Time Daily Traffic & System Health */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 p-4 rounded-2xl bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-sky-400" />
              7-Day Platform Traffic & Reports
            </h3>
            <span className="text-[11px] font-mono-nums text-slate-400">
              Live Firestore Data
            </span>
          </div>

          <div className="grid grid-cols-7 gap-2 items-end h-32 pt-4">
            {dailyTraffic.days.map((day) => {
              const total = day.activity + day.reports;
              const pct = Math.max(8, Math.round((total / dailyTraffic.maxVal) * 100));
              const repPct =
                total > 0 ? Math.round((day.reports / total) * pct) : 0;
              return (
                <div key={day.isoDate} className="flex flex-col items-center gap-1.5 h-full justify-end">
                  <div className="text-[10px] font-mono-nums text-slate-400">{total}</div>
                  <div className="w-full max-w-[34px] h-20 rounded-lg bg-slate-200/70 dark:bg-white/5 overflow-hidden flex flex-col justify-end">
                    {repPct > 0 && (
                      <div
                        className="w-full bg-rose-500/80 transition-all"
                        style={{ height: `${repPct}%` }}
                        title={`${day.reports} reports`}
                      />
                    )}
                    <div
                      className="w-full bg-sky-500/85 transition-all"
                      style={{ height: `${Math.max(6, pct - repPct)}%` }}
                      title={`${day.activity} creator actions`}
                    />
                  </div>
                  <div className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                    {day.label}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <Database className="w-3.5 h-3.5 text-emerald-400" />
            System Health
          </h3>
          <div className="space-y-2.5 text-xs">
            <div className="flex items-center justify-between py-1.5 border-b border-slate-200 dark:border-white/10">
              <span className="text-slate-500 dark:text-slate-400">Cloud Firestore Sync</span>
              <span className="font-semibold text-emerald-500 font-mono-nums">Operational</span>
            </div>
            <div className="flex items-center justify-between py-1.5 border-b border-slate-200 dark:border-white/10">
              <span className="text-slate-500 dark:text-slate-400">Last Admin Sync</span>
              <span className="font-mono-nums text-slate-900 dark:text-white">
                {latencyMs !== null ? `${latencyMs} ms` : 'Ready'}
              </span>
            </div>
            <div className="flex items-center justify-between py-1.5 border-b border-slate-200 dark:border-white/10">
              <span className="text-slate-500 dark:text-slate-400">Projects Indexed</span>
              <span className="font-mono-nums font-semibold">{projects.length}</span>
            </div>
            <div className="flex items-center justify-between py-1.5">
              <span className="text-slate-500 dark:text-slate-400">Audit Events Logged</span>
              <span className="font-mono-nums font-semibold">{auditLogs.length}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Writers, Trending AUs, Recent Sign-ins, Recent Moderator Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Most Active Writers
          </h3>
          {activeWriters.length === 0 ? (
            <div className="text-xs text-slate-400">No published writers yet.</div>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-white/10">
              {activeWriters.map((w, idx) => (
                <div key={`${w.name}_${idx}`} className="py-2 flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-mono-nums text-slate-400">#{idx + 1}</span>
                    <span className="font-semibold truncate">{w.name}</span>
                    <RoleTag role={w.role} compact />
                  </div>
                  <span className="font-mono-nums text-slate-500 shrink-0">
                    {w.count} AUs · {w.panels} panels
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Trending AUs
          </h3>
          {trendingAus.length === 0 ? (
            <div className="text-xs text-slate-400">No active published AUs yet.</div>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-white/10">
              {trendingAus.map((au) => (
                <div key={au.id} className="py-2 flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <div className="font-semibold truncate">{au.title}</div>
                    <div className="text-[11px] text-slate-500 truncate">
                      by {au.authorName} · {au.category}
                    </div>
                  </div>
                  <span className="font-mono-nums text-slate-400 shrink-0">
                    {au.featured ? '★ Featured · ' : ''}
                    {au.panelCount} panels
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Recent Sign-Ins
          </h3>
          <div className="divide-y divide-slate-200 dark:divide-white/10">
            {recentSignIns.map((u) => (
              <div key={u.uid} className="py-2 flex items-center justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <div className="font-semibold flex items-center gap-1.5">
                    <span className="truncate">{u.displayName}</span>
                    <RoleTag role={u.role} compact verifiedCreator={u.verifiedCreator} />
                  </div>
                  <div className="text-[11px] text-slate-500 truncate">
                    {u.lastDeviceLabel || u.email}
                  </div>
                </div>
                <span className="font-mono-nums text-[11px] text-slate-400 shrink-0">
                  {new Date(u.lastLoginAt || u.updatedAt).toLocaleDateString()}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Recent Moderator Actions
          </h3>
          {auditLogs.length === 0 ? (
            <div className="text-xs text-slate-400">No moderator actions logged yet.</div>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-white/10">
              {auditLogs.slice(0, 5).map((log) => (
                <div key={log.id} className="py-2 flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <div className="font-semibold truncate">
                      {log.action} · {log.targetLabel}
                    </div>
                    <div className="text-[11px] text-slate-500 truncate">
                      By {log.adminName} · {log.reason}
                    </div>
                  </div>
                  <span className="font-mono-nums text-[11px] text-slate-400 shrink-0">
                    {log.timeStr}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
