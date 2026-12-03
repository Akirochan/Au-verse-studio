import React, { useMemo, useState } from 'react';
import { Download, FileSpreadsheet, History, Search } from 'lucide-react';
import { useStudioStore } from '../../store/useStudioStore';
import { AdminWorkspaceContext } from './adminTypes';
import { RoleTag } from '../RoleTag';

export function AdminAuditLogsTab({ ctx }: { ctx: AdminWorkspaceContext }) {
  const { pushToast } = useStudioStore();
  const [search, setSearch] = useState('');
  const [targetFilter, setTargetFilter] = useState<string>('all');

  const filteredLogs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ctx.auditLogs.filter((log) => {
      if (targetFilter !== 'all' && log.targetType !== targetFilter) return false;
      if (!q) return true;
      return (
        log.actorName.toLowerCase().includes(q) ||
        log.action.toLowerCase().includes(q) ||
        log.targetLabel.toLowerCase().includes(q) ||
        log.targetId.toLowerCase().includes(q) ||
        log.reason.toLowerCase().includes(q)
      );
    });
  }, [ctx.auditLogs, search, targetFilter]);

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(filteredLogs, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `auverse-audit-logs-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast({ type: 'success', title: 'Audit logs exported (JSON)' });
  };

  const handleExportCsv = () => {
    const headers = ['Timestamp', 'Actor', 'Role', 'Action', 'TargetType', 'Target', 'Reason', 'Result'];
    const rows = filteredLogs.map((l) =>
      [
        l.createdAt,
        l.actorName,
        l.actorRole,
        l.action,
        l.targetType,
        l.targetLabel || l.targetId,
        l.reason,
        l.result,
      ]
        .map((v) => `"${String(v).replace(/"/g, '""')}"`)
        .join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `auverse-audit-logs-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast({ type: 'success', title: 'Audit logs exported (CSV)' });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search immutable audit logs by actor, action, target, or reason..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#0D162B]/85 border border-white/15 text-xs text-white outline-none focus:border-sky-400"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select
            value={targetFilter}
            onChange={(e) => setTargetFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-[#0D162B]/85 border border-white/15 text-white outline-none"
          >
            <option value="all">All Targets</option>
            <option value="user">Users</option>
            <option value="au">Published AUs</option>
            <option value="comment">Comments</option>
            <option value="report">Reports</option>
            <option value="appeal">Appeals</option>
            <option value="announcement">Announcements</option>
            <option value="verification">Verifications</option>
            <option value="settings">Site Settings</option>
          </select>
          <button
            type="button"
            onClick={handleExportCsv}
            className="px-3 py-2 rounded-xl border border-white/15 hover:border-sky-400 text-slate-200 flex items-center gap-1.5"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
            CSV
          </button>
          <button
            type="button"
            onClick={handleExportJson}
            className="px-3 py-2 rounded-xl border border-white/15 hover:border-sky-400 text-slate-200 flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5 text-sky-400" />
            JSON
          </button>
        </div>
      </div>

      <div className="divide-y divide-white/10 rounded-2xl border border-white/10 overflow-hidden bg-[#0D162B]/85">
        {filteredLogs.map((log) => (
          <div
            key={log.id}
            className="p-4 flex flex-wrap items-start justify-between gap-3 hover:bg-white/[0.02]"
          >
            <div className="min-w-0 space-y-1">
              <div className="text-xs font-bold text-white flex items-center gap-2 flex-wrap">
                <span>{log.actorName}</span>
                <RoleTag role={log.actorRole} compact />
                <span className="text-sky-300 font-mono">{log.action}</span>
                <span className="text-slate-400 font-normal">
                  on {log.targetType}: {log.targetLabel || log.targetId}
                </span>
              </div>
              <div className="text-xs text-slate-300">{log.reason}</div>
            </div>
            <div className="text-right text-[11px] font-mono-nums text-slate-400 shrink-0">
              <div>{new Date(log.createdAt).toLocaleString()}</div>
              <div className="text-emerald-400 uppercase text-[10px]">{log.result}</div>
            </div>
          </div>
        ))}
        {filteredLogs.length === 0 && (
          <div className="p-10 text-center text-xs text-slate-400 space-y-2">
            <History className="w-5 h-5 mx-auto opacity-60" />
            <div>No audit log records match this filter.</div>
          </div>
        )}
      </div>
    </div>
  );
}
