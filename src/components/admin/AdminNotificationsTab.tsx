import React, { useMemo, useState } from 'react';
import { Archive, Bell, Check, CheckCheck, ShieldAlert } from 'lucide-react';
import { markAdminNotification } from '../../lib/moderationSync';
import { useStudioStore } from '../../store/useStudioStore';
import { AdminWorkspaceContext } from './adminTypes';
import {
  AdminActionButton,
  AdminCard,
  AdminEmptyState,
  AdminFilterChips,
  AdminSearchInput,
  AdminSkeleton,
} from './AdminPrimitives';

export function AdminNotificationsTab({ ctx }: { ctx: AdminWorkspaceContext }) {
  const { pushToast } = useStudioStore();
  const [filter, setFilter] = useState<'unread' | 'all' | 'archived'>('unread');
  const [search, setSearch] = useState('');

  const items = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ctx.adminNotifications.filter((n) => {
      if (filter === 'unread' && (n.read || n.archived)) return false;
      if (filter === 'all' && n.archived) return false;
      if (filter === 'archived' && !n.archived) return false;
      if (!q) return true;
      return (
        n.title.toLowerCase().includes(q) ||
        n.message.toLowerCase().includes(q) ||
        n.type.toLowerCase().includes(q)
      );
    });
  }, [ctx.adminNotifications, filter, search]);

  const handleMarkAllRead = async () => {
    const unread = ctx.adminNotifications.filter((n) => !n.read && !n.archived);
    if (unread.length === 0) return;
    await Promise.all(unread.map((n) => markAdminNotification(n.id, { read: true })));
    pushToast({ type: 'success', title: 'Marked all staff alerts as read' });
    await ctx.refreshAll();
  };

  if (ctx.loading) {
    return <AdminSkeleton variant="list" count={5} />;
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <AdminFilterChips
          layoutId="adminNotifFilterChips"
          value={filter}
          onChange={setFilter}
          options={[
            {
              value: 'unread',
              label: 'Unread',
              count: ctx.adminNotifications.filter((n) => !n.read && !n.archived).length,
            },
            {
              value: 'all',
              label: 'All Active',
              count: ctx.adminNotifications.filter((n) => !n.archived).length,
            },
            {
              value: 'archived',
              label: 'Archived',
              count: ctx.adminNotifications.filter((n) => n.archived).length,
            },
          ]}
        />

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <AdminSearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search staff alerts..."
            className="sm:w-64"
          />
          <AdminActionButton variant="primary" onClick={handleMarkAllRead}>
            <CheckCheck className="w-4 h-4" />
            Mark All Read
          </AdminActionButton>
        </div>
      </div>

      {items.length === 0 ? (
        <AdminEmptyState
          Icon={Bell}
          title="No staff alerts here"
          description="You are caught up on operational, verification, and security alerts."
          actionLabel={search || filter !== 'all' ? 'View All Alerts' : undefined}
          onAction={() => {
            setSearch('');
            setFilter('all');
          }}
        />
      ) : (
        <div className="space-y-3">
          {items.map((n) => (
            <AdminCard
              key={n.id}
              className={`p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3 ${
                n.read ? '' : 'border-sky-400/45 bg-sky-500/[0.08]'
              }`}
            >
              <div className="flex items-start gap-3 min-w-0">
                <div
                  className={`p-2.5 rounded-xl shrink-0 ${
                    n.severity === 'critical'
                      ? 'bg-rose-500/20 text-rose-300'
                      : n.severity === 'warning'
                        ? 'bg-amber-500/20 text-amber-300'
                        : 'bg-sky-500/20 text-sky-300'
                  }`}
                >
                  {n.severity === 'critical' ? (
                    <ShieldAlert className="w-4 h-4" />
                  ) : (
                    <Bell className="w-4 h-4" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-white flex items-center gap-2 flex-wrap">
                    <span>{n.title}</span>
                    <span className="text-[10px] uppercase text-slate-400 font-normal">
                      {n.type.replace('_', ' ')}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 mt-0.5">{n.message}</p>
                  <div className="text-[10px] text-slate-500 mt-1 font-mono-nums">
                    {new Date(n.createdAt).toLocaleString()}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {!n.read && (
                  <AdminActionButton
                    variant="secondary"
                    iconOnly
                    onClick={async () => {
                      await markAdminNotification(n.id, { read: true });
                      await ctx.refreshAll();
                    }}
                    aria-label="Mark alert as read"
                  >
                    <Check className="w-4 h-4 text-emerald-300" />
                  </AdminActionButton>
                )}
                <AdminActionButton
                  variant="secondary"
                  iconOnly
                  onClick={async () => {
                    await markAdminNotification(n.id, { archived: !n.archived, read: true });
                    await ctx.refreshAll();
                  }}
                  aria-label={n.archived ? 'Restore alert' : 'Archive alert'}
                >
                  <Archive className="w-4 h-4 text-sky-300" />
                </AdminActionButton>
              </div>
            </AdminCard>
          ))}
        </div>
      )}
    </div>
  );
}
