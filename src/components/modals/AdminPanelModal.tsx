import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FolderKanban,
  Globe,
  Inbox,
  Megaphone,
  RefreshCw,
  Search,
  Send,
  ShieldAlert,
  Star,
  Trash2,
  UserCog,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useStudioStore } from '../../store/useStudioStore';
import {
  addOrPromoteAdminByEmail,
  AdminInviteRecord,
  AdminProjectSummary,
  AdminUserRecord,
  AnnouncementRecord,
  deleteAnnouncement,
  deletePublishedAu,
  deleteSupportTicket,
  isOwnerEmail,
  listAdminInvites,
  listAllProjectsAdmin,
  listAllSupportTickets,
  listAllUsersAdmin,
  listAnnouncements,
  listPublishedAus,
  PRIMARY_OWNER_EMAIL,
  publishAnnouncement,
  PublishedAuRecord,
  removeAdminInvite,
  SupportTicketRecord,
  SupportTicketStatus,
  togglePublishedAuFeatured,
  updateSupportTicketAdmin,
  updateUserRoleAdmin,
  UserRole,
} from '../../lib/firestoreSync';
import { BrandLogo } from '../BrandLogo';
import { RoleTag } from '../RoleTag';

type AdminTab = 'support' | 'users' | 'published' | 'projects' | 'announcements';

export function AdminPanelModal({
  authUser,
  userRole,
  isAdmin,
  onAnnouncementChanged,
  onPublishedChanged,
}: {
  authUser: { uid: string; displayName: string | null; email: string | null } | null;
  userRole: UserRole;
  isAdmin: boolean;
  onAnnouncementChanged?: () => void;
  onPublishedChanged?: () => void;
}) {
  const { isAdminModalOpen, setAdminModalOpen, pushToast } = useStudioStore();

  const [tab, setTab] = useState<AdminTab>('support');
  const [loading, setLoading] = useState(false);

  const [tickets, setTickets] = useState<SupportTicketRecord[]>([]);
  const [ticketFilter, setTicketFilter] = useState<'all' | SupportTicketStatus>('all');
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [statusDrafts, setStatusDrafts] = useState<Record<string, SupportTicketStatus>>({});
  const [savingTicketId, setSavingTicketId] = useState<string | null>(null);

  const [users, setUsers] = useState<AdminUserRecord[]>([]);
  const [invites, setInvites] = useState<AdminInviteRecord[]>([]);
  const [inviteEmail, setInviteEmail] = useState('');
  const [addingInvite, setAddingInvite] = useState(false);
  const [userSearch, setUserSearch] = useState('');
  const [updatingUid, setUpdatingUid] = useState<string | null>(null);

  const [publishedAus, setPublishedAus] = useState<PublishedAuRecord[]>([]);
  const [projects, setProjects] = useState<AdminProjectSummary[]>([]);

  const [announcements, setAnnouncements] = useState<AnnouncementRecord[]>([]);
  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');
  const [publishingAnn, setPublishingAnn] = useState(false);

  const loadAllAdminData = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    try {
      const results = await Promise.allSettled([
        listAllSupportTickets(),
        listAllUsersAdmin(),
        listAdminInvites(),
        listPublishedAus(),
        listAllProjectsAdmin(),
        listAnnouncements(),
      ]);
      const tktList = results[0].status === 'fulfilled' ? results[0].value : [];
      const userList = results[1].status === 'fulfilled' ? results[1].value : [];
      const inviteList = results[2].status === 'fulfilled' ? results[2].value : [];
      const pubList = results[3].status === 'fulfilled' ? results[3].value : [];
      const projList = results[4].status === 'fulfilled' ? results[4].value : [];
      const annList = results[5].status === 'fulfilled' ? results[5].value : [];

      setTickets(tktList);
      setUsers(userList);
      setInvites(inviteList);
      setPublishedAus(pubList);
      setProjects(projList);
      setAnnouncements(annList);

      const nextReplies: Record<string, string> = {};
      const nextStatuses: Record<string, SupportTicketStatus> = {};
      for (const t of tktList) {
        nextReplies[t.id] = t.adminReply || '';
        nextStatuses[t.id] = t.status;
      }
      setReplyDrafts(nextReplies);
      setStatusDrafts(nextStatuses);

      const firstError = results.find((r) => r.status === 'rejected');
      if (firstError && firstError.status === 'rejected') {
        const msg =
          firstError.reason instanceof Error
            ? firstError.reason.message
            : String(firstError.reason);
        pushToast({
          type: 'warning',
          title: 'Some admin sections could not load',
          message: msg.slice(0, 140),
        });
      }
    } finally {
      setLoading(false);
    }
  }, [isAdmin, pushToast]);

  useEffect(() => {
    if (isAdminModalOpen && isAdmin) {
      loadAllAdminData();
    }
  }, [isAdminModalOpen, isAdmin, loadAllAdminData]);

  const filteredTickets = useMemo(() => {
    if (ticketFilter === 'all') return tickets;
    return tickets.filter((t) => t.status === ticketFilter);
  }, [tickets, ticketFilter]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.displayName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.uid.toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q)
    );
  }, [users, userSearch]);

  if (!isAdminModalOpen) return null;

  const openTicketCount = tickets.filter((t) => t.status === 'open').length;

  const handleSaveTicket = async (ticket: SupportTicketRecord) => {
    setSavingTicketId(ticket.id);
    const nextStatus = statusDrafts[ticket.id] || ticket.status;
    const nextReply = (replyDrafts[ticket.id] || '').trim();
    const author = authUser?.displayName || 'arce';

    try {
      await updateSupportTicketAdmin(ticket.id, {
        status: nextStatus,
        adminReply: nextReply,
        repliedBy: author,
      });
      setTickets((prev) =>
        prev.map((item) =>
          item.id === ticket.id
            ? {
                ...item,
                status: nextStatus,
                adminReply: nextReply,
                repliedBy: author,
                updatedAt: new Date().toISOString(),
              }
            : item
        )
      );
      pushToast({ type: 'success', title: 'Support ticket updated' });
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Failed to update ticket',
        message: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setSavingTicketId(null);
    }
  };

  const handleDeleteTicket = async (ticketId: string) => {
    try {
      await deleteSupportTicket(ticketId);
      setTickets((prev) => prev.filter((t) => t.id !== ticketId));
      pushToast({ type: 'info', title: 'Ticket deleted' });
    } catch {
      pushToast({ type: 'error', title: 'Failed to delete ticket' });
    }
  };

  const handleAddAdminEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;
    setAddingInvite(true);
    try {
      const res = await addOrPromoteAdminByEmail({
        email: inviteEmail,
        invitedBy: authUser?.displayName || 'arce',
      });
      if (res.status === 'already_owner') {
        pushToast({ type: 'info', title: 'This email is already an Owner account' });
      } else if (res.status === 'promoted') {
        pushToast({
          type: 'success',
          title: 'Admin promoted immediately',
          message: `${inviteEmail.trim().toLowerCase()} now has Admin access.`,
        });
      } else {
        pushToast({
          type: 'success',
          title: 'Admin invite saved',
          message: `${inviteEmail.trim().toLowerCase()} will become Admin upon signing in.`,
        });
      }
      setInviteEmail('');
      const [latestUsers, latestInvites] = await Promise.all([
        listAllUsersAdmin(),
        listAdminInvites(),
      ]);
      setUsers(latestUsers);
      setInvites(latestInvites);
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Could not add admin',
        message: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setAddingInvite(false);
    }
  };

  const handleRevokeInvite = async (email: string) => {
    try {
      await removeAdminInvite(email);
      setInvites((prev) => prev.filter((i) => i.email !== email));
      pushToast({ type: 'info', title: `Removed admin invite for ${email}` });
    } catch {
      pushToast({ type: 'error', title: 'Failed to remove invite' });
    }
  };

  const handleToggleRole = async (userRecord: AdminUserRecord) => {
    if (isOwnerEmail(userRecord.email) || userRecord.role === 'owner') {
      pushToast({ type: 'warning', title: 'Owner accounts cannot be demoted' });
      return;
    }
    if (userRecord.uid === authUser?.uid) {
      pushToast({ type: 'warning', title: 'You cannot change your own role here' });
      return;
    }
    const nextRole: 'user' | 'admin' = userRecord.role === 'admin' ? 'user' : 'admin';
    setUpdatingUid(userRecord.uid);
    try {
      await updateUserRoleAdmin(userRecord.uid, nextRole);
      if (nextRole === 'user' && userRecord.email) {
        await removeAdminInvite(userRecord.email).catch(() => undefined);
        setInvites((prev) =>
          prev.filter((i) => i.email.toLowerCase() !== userRecord.email.toLowerCase())
        );
      }
      setUsers((prev) =>
        prev.map((u) => (u.uid === userRecord.uid ? { ...u, role: nextRole } : u))
      );
      pushToast({
        type: 'success',
        title: `Updated ${userRecord.displayName} to ${nextRole}`,
      });
    } catch {
      pushToast({ type: 'error', title: 'Failed to update user role' });
    } finally {
      setUpdatingUid(null);
    }
  };

  const handleToggleFeatured = async (au: PublishedAuRecord) => {
    try {
      const next = !au.featured;
      await togglePublishedAuFeatured(au.id, next);
      setPublishedAus((prev) =>
        prev.map((item) => (item.id === au.id ? { ...item, featured: next } : item))
      );
      onPublishedChanged?.();
      pushToast({
        type: 'success',
        title: next ? 'Featured AU in Explore' : 'Removed Featured status',
      });
    } catch {
      pushToast({ type: 'error', title: 'Failed to update featured status' });
    }
  };

  const handleDeletePublishedAu = async (publishId: string) => {
    try {
      await deletePublishedAu(publishId);
      setPublishedAus((prev) => prev.filter((item) => item.id !== publishId));
      onPublishedChanged?.();
      pushToast({ type: 'info', title: 'Published AU removed from Explore feed' });
    } catch {
      pushToast({ type: 'error', title: 'Failed to remove published AU' });
    }
  };

  const handlePublishAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!annTitle.trim() || !annBody.trim()) return;
    setPublishingAnn(true);
    try {
      await publishAnnouncement({
        title: annTitle.trim(),
        body: annBody.trim(),
        authorName: authUser?.displayName || 'arce',
      });
      setAnnTitle('');
      setAnnBody('');
      const latest = await listAnnouncements();
      setAnnouncements(latest);
      onAnnouncementChanged?.();
      pushToast({ type: 'success', title: 'Announcement published to all creators' });
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Failed to publish announcement',
        message: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setPublishingAnn(false);
    }
  };

  const handleDeleteAnnouncement = async (id: string) => {
    try {
      await deleteAnnouncement(id);
      setAnnouncements((prev) => prev.filter((a) => a.id !== id));
      onAnnouncementChanged?.();
      pushToast({ type: 'info', title: 'Announcement removed' });
    } catch {
      pushToast({ type: 'error', title: 'Failed to remove announcement' });
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-2 sm:p-4"
      onClick={() => setAdminModalOpen(false)}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-w-5xl w-full h-[90vh] rounded-[24px] bg-white dark:bg-[#0A101F] border border-slate-200 dark:border-white/15 shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <BrandLogo size={32} subtitle="AUVERSE Admin Panel · Developer: arce" />
            <RoleTag role={userRole} />
          </div>

          <div className="flex items-center gap-2">
            {isAdmin && (
              <button
                onClick={loadAllAdminData}
                disabled={loading}
                className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-medium flex items-center gap-1.5 hover:border-sky-400 disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                Refresh
              </button>
            )}
            <button
              onClick={() => setAdminModalOpen(false)}
              className="p-1.5 rounded-xl text-slate-400 hover:text-slate-900 dark:hover:text-white"
              aria-label="Close Admin Panel"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {!isAdmin ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-3">
            <ShieldAlert className="w-10 h-10 text-rose-400" />
            <h2 className="text-lg font-bold font-display">Administrator Access Required</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm">
              Only authorized AUVERSE Studio owners and administrators can manage support tickets,
              admins, published AUs, or announcements.
            </p>
          </div>
        ) : (
          <>
            {/* Navigation & Summary Row */}
            <div className="px-5 py-2.5 border-b border-slate-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-4 shrink-0 bg-slate-50/70 dark:bg-white/[0.02]">
              <div className="flex items-center gap-1 overflow-x-auto">
                {(
                  [
                    ['support', `Support (${tickets.length})`, Inbox],
                    ['users', `Users & Admins (${users.length})`, Users],
                    ['published', `Published AUs (${publishedAus.length})`, Globe],
                    ['projects', `Projects (${projects.length})`, FolderKanban],
                    ['announcements', `Announcements (${announcements.length})`, Megaphone],
                  ] as const
                ).map(([id, label, Icon]) => (
                  <button
                    key={id}
                    onClick={() => setTab(id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                      tab === id
                        ? 'bg-sky-500 text-slate-950'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-white/10'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {label}
                  </button>
                ))}
              </div>

              <div className="text-xs font-mono-nums text-slate-500 dark:text-slate-400 flex items-center gap-3">
                <span>{openTicketCount} open</span>
                <span aria-hidden="true">·</span>
                <span>{publishedAus.length} online AUs</span>
                <span aria-hidden="true">·</span>
                <span>{users.length} users</span>
              </div>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-5">
              {tab === 'support' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h3 className="text-sm font-bold font-display">Creator Support Queue</h3>
                    <div className="flex items-center gap-1.5 text-xs">
                      {(['all', 'open', 'in_progress', 'resolved'] as const).map((st) => (
                        <button
                          key={st}
                          onClick={() => setTicketFilter(st)}
                          className={`px-2.5 py-1 rounded-lg border font-medium ${
                            ticketFilter === st
                              ? 'border-sky-400 bg-sky-500/15 text-sky-400'
                              : 'border-slate-200 dark:border-white/10 text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {st === 'all'
                            ? 'All'
                            : st === 'in_progress'
                              ? 'In Progress'
                              : st === 'open'
                                ? 'Open'
                                : 'Resolved'}
                        </button>
                      ))}
                    </div>
                  </div>

                  {filteredTickets.length === 0 ? (
                    <div className="p-10 rounded-2xl border border-dashed border-slate-200 dark:border-white/10 text-center text-xs text-slate-500 dark:text-slate-400">
                      No support tickets in this view.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {filteredTickets.map((t) => (
                        <div
                          key={t.id}
                          className="p-4 rounded-2xl bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 space-y-3"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                              <div className="text-sm font-bold">{t.subject}</div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                                {t.userName} ({t.userEmail}) · {t.category} ·{' '}
                                {new Date(t.createdAt).toLocaleString()}
                              </div>
                            </div>

                            <div className="flex items-center gap-2">
                              <select
                                value={statusDrafts[t.id] || t.status}
                                onChange={(e) =>
                                  setStatusDrafts((prev) => ({
                                    ...prev,
                                    [t.id]: e.target.value as SupportTicketStatus,
                                  }))
                                }
                                className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-xs font-medium outline-none"
                              >
                                <option value="open">Open</option>
                                <option value="in_progress">In Progress</option>
                                <option value="resolved">Resolved</option>
                              </select>
                              <button
                                onClick={() => handleDeleteTicket(t.id)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400"
                                title="Delete ticket"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          <p className="text-xs text-slate-700 dark:text-slate-200 whitespace-pre-wrap leading-relaxed">
                            {t.message}
                          </p>

                          <div className="pt-2 border-t border-slate-200 dark:border-white/10 flex flex-col sm:flex-row gap-2">
                            <input
                              value={replyDrafts[t.id] ?? ''}
                              onChange={(e) =>
                                setReplyDrafts((prev) => ({ ...prev, [t.id]: e.target.value }))
                              }
                              placeholder="Write a reply visible to the creator in Support..."
                              className="flex-1 px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-xs outline-none focus:border-sky-500"
                            />
                            <button
                              disabled={savingTicketId === t.id}
                              onClick={() => handleSaveTicket(t)}
                              className="px-3.5 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-slate-950 text-xs font-semibold flex items-center justify-center gap-1.5 shrink-0"
                            >
                              <Send className="w-3.5 h-3.5" />
                              {savingTicketId === t.id ? 'Saving...' : 'Save Reply & Status'}
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {tab === 'users' && (
                <div className="space-y-5">
                  {/* Add or Promote Admin by Email */}
                  <form
                    onSubmit={handleAddAdminEmail}
                    className="p-4 rounded-2xl bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 space-y-3"
                  >
                    <div>
                      <h3 className="text-sm font-bold font-display flex items-center gap-1.5">
                        <UserPlus className="w-4 h-4 text-sky-400" />
                        Add or Promote Admin by Email
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        If the person already has an account, they are promoted immediately. If not,
                        they automatically receive Admin access as soon as they sign in and verify their email.
                      </p>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="email"
                        required
                        value={inviteEmail}
                        onChange={(e) => setInviteEmail(e.target.value)}
                        placeholder="co-admin@example.com"
                        className="flex-1 px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-xs outline-none focus:border-sky-500"
                      />
                      <button
                        type="submit"
                        disabled={addingInvite}
                        className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-slate-950 text-xs font-semibold flex items-center justify-center gap-1.5 shrink-0"
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                        {addingInvite ? 'Adding...' : 'Add / Promote Admin'}
                      </button>
                    </div>

                    {invites.length > 0 && (
                      <div className="pt-2 border-t border-slate-200 dark:border-white/10 space-y-1.5">
                        <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                          Authorized Admin Emails ({invites.length})
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {invites.map((inv) => (
                            <div
                              key={inv.email}
                              className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-xs"
                            >
                              <span>{inv.email}</span>
                              <button
                                type="button"
                                onClick={() => handleRevokeInvite(inv.email)}
                                className="text-slate-400 hover:text-rose-400"
                                title="Revoke admin invite"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </form>

                  {/* Registered Users & Role Management */}
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <h3 className="text-sm font-bold font-display">Registered Accounts</h3>
                      <div className="relative">
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          value={userSearch}
                          onChange={(e) => setUserSearch(e.target.value)}
                          placeholder="Filter by name, email, role..."
                          className="pl-8 pr-3 py-1.5 rounded-xl bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 text-xs outline-none focus:border-sky-500 w-60"
                        />
                      </div>
                    </div>

                    <div className="divide-y divide-slate-200 dark:divide-white/10 rounded-2xl border border-slate-200 dark:border-white/10 overflow-hidden bg-slate-50/50 dark:bg-[#0D1424]">
                      {filteredUsers.map((u) => {
                        const isOwnerAcc = isOwnerEmail(u.email) || u.role === 'owner';
                        const isPrimary = u.email.trim().toLowerCase() === PRIMARY_OWNER_EMAIL;
                        const isSelf = u.uid === authUser?.uid;
                        return (
                          <div
                            key={u.uid}
                            className="p-3.5 flex flex-wrap items-center justify-between gap-3"
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-bold flex items-center gap-2 flex-wrap">
                                <span className="truncate">{u.displayName}</span>
                                <RoleTag role={u.role} compact />
                                {isOwnerAcc && (
                                  <span className="text-[11px] font-normal text-slate-500 dark:text-slate-400">
                                    {isPrimary ? 'Main Owner' : 'Backup Owner'}
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                                {u.email} · Last active {new Date(u.updatedAt).toLocaleDateString()}
                              </div>
                            </div>

                            {!isOwnerAcc && (
                              <button
                                disabled={isSelf || updatingUid === u.uid}
                                onClick={() => handleToggleRole(u)}
                                className={`px-3 py-1.5 rounded-xl border text-xs font-medium flex items-center gap-1.5 disabled:opacity-40 ${
                                  u.role === 'admin'
                                    ? 'border-rose-500/30 text-rose-400 hover:bg-rose-500/10'
                                    : 'border-slate-200 dark:border-white/10 hover:border-sky-400'
                                }`}
                              >
                                <UserCog className="w-3.5 h-3.5" />
                                {u.role === 'admin' ? 'Remove Admin' : 'Promote to Admin'}
                              </button>
                            )}
                          </div>
                        );
                      })}
                      {filteredUsers.length === 0 && (
                        <div className="p-8 text-center text-xs text-slate-400">
                          No accounts match this filter.
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {tab === 'published' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold font-display">Online Published AUs</h3>
                    <span className="text-xs text-slate-500 dark:text-slate-400 font-mono-nums">
                      {publishedAus.length} published
                    </span>
                  </div>
                  <div className="divide-y divide-slate-200 dark:divide-white/10 rounded-2xl border border-slate-200 dark:border-white/10 overflow-hidden bg-slate-50/50 dark:bg-[#0D1424]">
                    {publishedAus.map((au) => (
                      <div
                        key={au.id}
                        className="p-3.5 flex flex-wrap items-center justify-between gap-3"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <div className="text-xs font-bold flex items-center gap-2 flex-wrap">
                            <span className="truncate">{au.title}</span>
                            {au.featured && (
                              <span className="text-[10px] font-semibold uppercase tracking-wider text-amber-400">
                                ★ Featured
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5 flex-wrap">
                            <span>By {au.authorName}</span>
                            <RoleTag role={au.authorRole} compact />
                            <span aria-hidden="true">·</span>
                            <span>{au.category}</span>
                            <span aria-hidden="true">·</span>
                            <span>{au.panelCount} panels</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleToggleFeatured(au)}
                            className={`px-2.5 py-1.5 rounded-xl border text-xs font-medium flex items-center gap-1 ${
                              au.featured
                                ? 'border-amber-400/50 bg-amber-500/15 text-amber-400'
                                : 'border-slate-200 dark:border-white/10 hover:border-amber-400'
                            }`}
                          >
                            <Star
                              className="w-3.5 h-3.5"
                              fill={au.featured ? 'currentColor' : 'none'}
                            />
                            {au.featured ? 'Featured' : 'Feature'}
                          </button>
                          <button
                            onClick={() => handleDeletePublishedAu(au.id)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400"
                            title="Unpublish AU"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                    {publishedAus.length === 0 && (
                      <div className="p-8 text-center text-xs text-slate-400">
                        No AUs have been published online yet.
                      </div>
                    )}
                  </div>
                </div>
              )}

              {tab === 'projects' && (
                <div className="space-y-4">
                  <h3 className="text-sm font-bold font-display">Cloud Projects Overview</h3>
                  <div className="divide-y divide-slate-200 dark:divide-white/10 rounded-2xl border border-slate-200 dark:border-white/10 overflow-hidden bg-slate-50/50 dark:bg-[#0D1424]">
                    {projects.map((p) => (
                      <div
                        key={p.id}
                        className="p-3.5 flex flex-wrap items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold truncate">{p.name}</div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">
                            {p.category} · Owner {p.ownerId.slice(0, 8)}... · Updated{' '}
                            {new Date(p.updatedAt).toLocaleDateString()}
                          </div>
                        </div>
                        <div className="text-xs font-mono-nums text-slate-500 dark:text-slate-400">
                          {p.panelCount} panels · {p.characterCount} cast · v{p.version}
                        </div>
                      </div>
                    ))}
                    {projects.length === 0 && (
                      <div className="p-8 text-center text-xs text-slate-400">
                        No cloud projects found yet.
                      </div>
                    )}
                  </div>
                </div>
              )}

              {tab === 'announcements' && (
                <div className="space-y-5">
                  <form
                    onSubmit={handlePublishAnnouncement}
                    className="p-4 rounded-2xl bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 space-y-3"
                  >
                    <h3 className="text-sm font-bold font-display">Broadcast Studio Announcement</h3>
                    <input
                      value={annTitle}
                      onChange={(e) => setAnnTitle(e.target.value)}
                      maxLength={120}
                      required
                      placeholder="Announcement headline (e.g. Online AU Publishing is live!)"
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-xs outline-none focus:border-sky-500"
                    />
                    <textarea
                      value={annBody}
                      onChange={(e) => setAnnBody(e.target.value)}
                      maxLength={600}
                      rows={3}
                      required
                      placeholder="Write a concise update for signed-in creators..."
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-xs outline-none focus:border-sky-500 resize-none"
                    />
                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={publishingAnn}
                        className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-slate-950 text-xs font-semibold"
                      >
                        {publishingAnn ? 'Publishing...' : 'Publish Announcement'}
                      </button>
                    </div>
                  </form>

                  <div className="space-y-2.5">
                    {announcements.map((a) => (
                      <div
                        key={a.id}
                        className="p-3.5 rounded-2xl bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 flex items-start justify-between gap-3"
                      >
                        <div>
                          <div className="text-xs font-bold">{a.title}</div>
                          <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                            {a.body}
                          </p>
                          <div className="text-[11px] text-slate-400 mt-1.5">
                            By {a.authorName} · {new Date(a.createdAt).toLocaleString()}
                          </div>
                        </div>
                        <button
                          onClick={() => handleDeleteAnnouncement(a.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400"
                          title="Delete announcement"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                    {announcements.length === 0 && (
                      <div className="p-6 text-center text-xs text-slate-400">
                        No active announcements.
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </>
        )}

        {/* Footer */}
        <div className="px-5 py-2.5 border-t border-slate-200 dark:border-white/10 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 shrink-0">
          <span>AUVERSE Studio Admin Console</span>
          <span className="font-semibold">Developer: arce</span>
        </div>
      </div>
    </div>
  );
}
