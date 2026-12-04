import React, { useMemo, useState } from 'react';
import { Download, FileSpreadsheet, History } from 'lucide-react';
import { useStudioStore } from '../../store/useStudioStore';
import { AdminWorkspaceContext } from './adminTypes';
import { RoleTag } from '../RoleTag';
import {
  AdminActionButton,
  AdminCard,
  AdminEmptyState,
  AdminFilterChips,
  AdminSearchInput,
  AdminSkeleton,
} from './AdminPrimitives';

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

  if (ctx.loading) {
    return <AdminSkeleton variant="list" count={6} />;
  }

  return (
    <div className="space-y-5">
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <AdminSearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search immutable audit logs by actor, action, target, or reason..."
            className="flex-1"
          />
          <div className="grid grid-cols-2 sm:flex items-center gap-2">
            <AdminActionButton variant="secondary" onClick={handleExportCsv}>
              <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
              CSV
            </AdminActionButton>
            <AdminActionButton variant="secondary" onClick={handleExportJson}>
              <Download className="w-4 h-4 text-sky-400" />
              JSON
            </AdminActionButton>
          </div>
        </div>

        <AdminFilterChips
          layoutId="adminAuditTargetChips"
          value={targetFilter}
          onChange={setTargetFilter}
          options={[
            { value: 'all', label: 'All Targets', count: ctx.auditLogs.length },
            { value: 'user', label: 'Users' },
            { value: 'au', label: 'Published AUs' },
            { value: 'comment', label: 'Comments' },
            { value: 'report', label: 'Reports' },
            { value: 'appeal', label: 'Appeals' },
            { value: 'announcement', label: 'Announcements' },
            { value: 'verification', label: 'Verifications' },
            { value: 'settings', label: 'Settings' },
          ]}
        />
      </div>

      {filteredLogs.length === 0 ? (
        <AdminEmptyState
          Icon={History}
          title="No audit log entries match"
          description="Try clearing your search or selecting All Targets to inspect the immutable audit trail."
          actionLabel={search || targetFilter !== 'all' ? 'Reset Filters' : undefined}
          onAction={() => {
            setSearch('');
            setTargetFilter('all');
          }}
        />
      ) : (
        <AdminCard className="divide-y divide-white/10 overflow-hidden">
          {filteredLogs.map((log) => (
            <div
              key={log.id}
              className="p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-2.5 hover:bg-white/[0.02]"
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
              <div className="sm:text-right text-[11px] font-mono-nums text-slate-400 shrink-0 flex sm:block items-center justify-between gap-2">
                <div>{new Date(log.createdAt).toLocaleString()}</div>
                <div className="text-emerald-400 uppercase text-[10px]">{log.result}</div>
              </div>
            </div>
          ))}
        </AdminCard>
      )}
    </div>
  );
}
