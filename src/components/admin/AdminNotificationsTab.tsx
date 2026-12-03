import React, { useMemo, useState } from 'react';
import { Archive, Bell, Check, CheckCheck, Search, ShieldAlert } from 'lucide-react';
import { markAdminNotification } from '../../lib/moderationSync';
import { useStudioStore } from '../../store/useStudioStore';
import { AdminWorkspaceContext } from './adminTypes';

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
    await Promise.all(unread.map((n) => markAdminNotification(n.id, { read: true })));
    pushToast({ type: 'success', title: 'Marked all admin notifications as read' });
    await ctx.refreshAll();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 text-xs">
          {(['unread', 'all', 'archived'] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`px-3 py-1.5 rounded-xl border font-semibold capitalize ${
                filter === f
                  ? 'bg-sky-500 text-slate-950 border-sky-400'
                  : 'bg-[#0D162B]/85 border-white/10 text-slate-300'
              }`}
            >
              {f}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search alerts..."
              className="pl-8 pr-3 py-1.5 rounded-xl bg-[#0D162B]/85 border border-white/15 text-xs text-white outline-none"
            />
          </div>
          <button
            type="button"
            onClick={handleMarkAllRead}
            className="px-3 py-1.5 rounded-xl border border-white/15 hover:border-sky-400 text-xs font-medium text-slate-200 flex items-center gap-1.5"
          >
            <CheckCheck className="w-3.5 h-3.5 text-sky-400" />
            Mark All Read
          </button>
        </div>
      </div>

      <div className="space-y-2.5">
        {items.map((n) => (
          <div
            key={n.id}
            className={`p-4 rounded-2xl border flex items-start justify-between gap-3 ${
              n.read
                ? 'bg-[#0D162B]/60 border-white/10'
                : 'bg-sky-500/10 border-sky-400/35'
            }`}
          >
            <div className="flex items-start gap-3 min-w-0">
              <div
                className={`p-2 rounded-xl shrink-0 ${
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
                <div className="text-xs font-bold text-white flex items-center gap-2">
                  <span>{n.title}</span>
                  <span className="text-[10px] uppercase text-slate-400 font-normal">
                    {n.type.replace('_', ' ')}
                  </span>
                </div>
                <p className="text-xs text-slate-300 mt-0.5">{n.message}</p>
                <div className="text-[10px] text-slate-500 mt-1">
                  {new Date(n.createdAt).toLocaleString()}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {!n.read && (
                <button
                  type="button"
                  onClick={async () => {
                    await markAdminNotification(n.id, { read: true });
                    await ctx.refreshAll();
                  }}
                  className="p-1.5 rounded-lg border border-white/15 text-slate-300 hover:text-emerald-300"
                  title="Mark read"
                >
                  <Check className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={async () => {
                  await markAdminNotification(n.id, { archived: !n.archived, read: true });
                  await ctx.refreshAll();
                }}
                className="p-1.5 rounded-lg border border-white/15 text-slate-300 hover:text-sky-300"
                title={n.archived ? 'Restore' : 'Archive'}
              >
                <Archive className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
        {items.length === 0 && (
          <div className="p-10 rounded-2xl border border-dashed border-white/15 text-center text-xs text-slate-400">
            No staff notifications in this view.
          </div>
        )}
      </div>
    </div>
  );
}
