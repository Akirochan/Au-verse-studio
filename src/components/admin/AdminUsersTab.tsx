import React, { useMemo, useState } from 'react';
import {
  BadgeCheck,
  Ban,
  Edit3,
  KeyRound,
  LogOut,
  Search,
  ShieldOff,
  Trash2,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import {
  addOrPromoteAdminByEmail,
  AdminInviteRecord,
  isOwnerEmail,
  listAdminInvites,
  listAllUsersAdmin,
  PRIMARY_OWNER_EMAIL,
  PublishedAuRecord,
  removeAdminInvite,
} from '../../lib/firestoreSync';
import {
  deleteUserAccountRecordAdmin,
  forceSignOutUserAdmin,
  listUserLoginHistory,
  sendUserPasswordResetAdmin,
  setUserAccountStatusAdmin,
  updateUserProfileAdmin,
} from '../../lib/moderationSync';
import {
  AdminUserRecord,
  AuditLogRecord,
  LoginHistoryRecord,
  ModerationReportRecord,
  UserRole,
  UserWarningRecord,
} from '../../types/moderation';
import { useStudioStore } from '../../store/useStudioStore';
import { RoleTag } from '../RoleTag';
import { CaptchaChallenge } from '../modals/CaptchaChallenge';

export function AdminUsersTab({
  authUser,
  actorRole,
  users,
  invites,
  publishedAus,
  reports,
  warnings,
  auditLogs,
  onUsersUpdated,
  onInvitesUpdated,
}: {
  authUser: { uid: string; displayName: string | null; email: string | null };
  actorRole: UserRole;
  users: AdminUserRecord[];
  invites: AdminInviteRecord[];
  publishedAus: PublishedAuRecord[];
  reports: ModerationReportRecord[];
  warnings: UserWarningRecord[];
  auditLogs: AuditLogRecord[];
  onUsersUpdated: (u: AdminUserRecord[]) => void;
  onInvitesUpdated: (inv: AdminInviteRecord[]) => void;
}) {
  const { pushToast } = useStudioStore();
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [verifiedFilter, setVerifiedFilter] = useState('all');
  const [reportFilter, setReportFilter] = useState('all');
  const [joinWindow, setJoinWindow] = useState('all');

  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<'moderator' | 'admin' | 'super_admin'>('admin');
  const [addingInvite, setAddingInvite] = useState(false);

  const [selectedUser, setSelectedUser] = useState<AdminUserRecord | null>(null);
  const [dossierTab, setDossierTab] = useState<
    'overview' | 'logins' | 'activity' | 'aus' | 'reports' | 'warnings'
  >('overview');
  const [loginHistory, setLoginHistory] = useState<LoginHistoryRecord[]>([]);
  const [editDisplayName, setEditDisplayName] = useState('');
  const [editUsername, setEditUsername] = useState('');
  const [editRole, setEditRole] = useState<Exclude<UserRole, 'owner' | 'user'>>('creator');
  const [actionReason, setActionReason] = useState('');
  const [suspendDays, setSuspendDays] = useState('7');
  const [deleteCaptchaOk, setDeleteCaptchaOk] = useState(false);
  const [busyAction, setBusyAction] = useState(false);

  const actor = {
    uid: authUser.uid,
    name: authUser.displayName || authUser.email || 'Staff',
    role: actorRole,
  };

  const reportCountsByUid = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of reports) {
      map.set(r.reportedUserId, (map.get(r.reportedUserId) || 0) + 1);
    }
    return map;
  }, [reports]);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    const now = Date.now();
    return users.filter((u) => {
      if (roleFilter !== 'all' && u.role !== roleFilter) return false;
      if (statusFilter !== 'all' && u.status !== statusFilter) return false;
      if (verifiedFilter === 'verified' && !u.verifiedCreator && u.role !== 'verified_creator') {
        return false;
      }
      if (verifiedFilter === 'unverified' && (u.verifiedCreator || u.role === 'verified_creator')) {
        return false;
      }
      const rCount = reportCountsByUid.get(u.uid) || u.reportCount;
      if (reportFilter === 'reported' && rCount === 0) return false;
      if (joinWindow === 'today' && now - new Date(u.createdAt).getTime() > 86400000) return false;
      if (joinWindow === '7d' && now - new Date(u.createdAt).getTime() > 7 * 86400000) return false;
      if (joinWindow === '30d' && now - new Date(u.createdAt).getTime() > 30 * 86400000) return false;
      if (!q) return true;
      return (
        u.displayName.toLowerCase().includes(q) ||
        (u.username || '').toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.uid.toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q)
      );
    });
  }, [users, search, roleFilter, statusFilter, verifiedFilter, reportFilter, joinWindow, reportCountsByUid]);

  const openDossier = async (user: AdminUserRecord) => {
    setSelectedUser(user);
    setDossierTab('overview');
    setEditDisplayName(user.displayName);
    setEditUsername(user.username || '');
    setEditRole(user.role === 'owner' || user.role === 'user' ? 'creator' : user.role);
    setActionReason('');
    setDeleteCaptchaOk(false);
    const logs = await listUserLoginHistory(user.uid).catch(() => []);
    setLoginHistory(logs);
  };

  const refreshUsers = async () => {
    const latest = await listAllUsersAdmin();
    onUsersUpdated(latest);
    if (selectedUser) {
      const updated = latest.find((x) => x.uid === selectedUser.uid) || null;
      setSelectedUser(updated);
    }
  };

  const handleAddInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;
    setAddingInvite(true);
    try {
      const res = await addOrPromoteAdminByEmail({
        email: inviteEmail,
        invitedBy: actor.name,
        role: inviteRole,
      });
      pushToast({
        type: 'success',
        title:
          res.status === 'already_owner'
            ? 'Email is already an Owner account'
            : res.status === 'promoted'
              ? `Promoted to ${inviteRole.replace('_', ' ')}`
              : `Saved ${inviteRole.replace('_', ' ')} pre-authorization`,
      });
      setInviteEmail('');
      const [uList, iList] = await Promise.all([listAllUsersAdmin(), listAdminInvites()]);
      onUsersUpdated(uList);
      onInvitesUpdated(iList);
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Could not invite staff',
        message: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setAddingInvite(false);
    }
  };

  const handleRevokeInvite = async (email: string) => {
    try {
      await removeAdminInvite(email);
      onInvitesUpdated(invites.filter((i) => i.email !== email));
      pushToast({ type: 'info', title: `Removed invite for ${email}` });
    } catch {
      pushToast({ type: 'error', title: 'Could not revoke invite' });
    }
  };

  const handleSaveUserEdit = async () => {
    if (!selectedUser) return;
    const isTargetOwner = isOwnerEmail(selectedUser.email) || selectedUser.role === 'owner';
    setBusyAction(true);
    try {
      await updateUserProfileAdmin(
        selectedUser.uid,
        {
          displayName: editDisplayName.trim() || selectedUser.displayName,
          username: editUsername.trim(),
          ...(!isTargetOwner ? { role: editRole } : {}),
        },
        actor,
        actionReason.trim() || 'Admin profile & role edit'
      );
      await refreshUsers();
      pushToast({ type: 'success', title: 'User account updated' });
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Update failed',
        message: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setBusyAction(false);
    }
  };

  const handleToggleVerifiedCreator = async () => {
    if (!selectedUser) return;
    setBusyAction(true);
    try {
      const next = !selectedUser.verifiedCreator;
      await updateUserProfileAdmin(
        selectedUser.uid,
        { verifiedCreator: next },
        actor,
        actionReason.trim() || (next ? 'Creator verified' : 'Creator verification removed')
      );
      await refreshUsers();
      pushToast({ type: 'success', title: next ? 'Creator verified' : 'Verification removed' });
    } finally {
      setBusyAction(false);
    }
  };

  const handlePasswordReset = async () => {
    if (!selectedUser) return;
    setBusyAction(true);
    try {
      await sendUserPasswordResetAdmin(
        selectedUser.email,
        selectedUser.uid,
        actor,
        actionReason.trim() || 'Admin-triggered password reset email'
      );
      pushToast({
        type: 'success',
        title: 'Password reset email dispatched',
        message: selectedUser.email,
      });
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Failed to send reset email',
        message: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setBusyAction(false);
    }
  };

  const handleForceSignOut = async () => {
    if (!selectedUser) return;
    setBusyAction(true);
    try {
      await forceSignOutUserAdmin(
        selectedUser.uid,
        selectedUser.displayName,
        actor,
        actionReason.trim() || 'Forced session sign-out'
      );
      await refreshUsers();
      pushToast({ type: 'info', title: 'All active sessions invalidated' });
    } finally {
      setBusyAction(false);
    }
  };

  const handleStatusChange = async (
    status: 'active' | 'disabled' | 'suspended' | 'banned'
  ) => {
    if (!selectedUser) return;
    if (isOwnerEmail(selectedUser.email)) {
      pushToast({ type: 'warning', title: 'Owner accounts are protected' });
      return;
    }
    const reason = actionReason.trim();
    if (status !== 'active' && !reason) {
      pushToast({ type: 'warning', title: 'Enter a reason before restricting this account' });
      return;
    }
    setBusyAction(true);
    try {
      const suspendedUntil =
        status === 'suspended'
          ? new Date(Date.now() + Math.max(1, Number(suspendDays) || 7) * 86400000).toISOString()
          : undefined;
      await setUserAccountStatusAdmin(
        selectedUser.uid,
        selectedUser.displayName,
        status,
        actor,
        reason || 'Account reinstated',
        { suspendedUntil, appealEligible: true }
      );
      await refreshUsers();
      pushToast({ type: 'success', title: `Account status set to ${status}` });
    } finally {
      setBusyAction(false);
    }
  };

  const handleDeleteUser = async () => {
    if (!selectedUser || !deleteCaptchaOk) return;
    const reason = actionReason.trim();
    if (!reason) {
      pushToast({ type: 'warning', title: 'Please provide an audit reason to delete account' });
      return;
    }
    setBusyAction(true);
    try {
      await deleteUserAccountRecordAdmin(
        selectedUser.uid,
        selectedUser.email,
        selectedUser.displayName,
        actor,
        reason
      );
      setSelectedUser(null);
      await refreshUsers();
      pushToast({ type: 'info', title: 'Account record permanently deleted' });
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Delete failed',
        message: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setBusyAction(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Staff Invite / Pre-Authorization */}
      <form
        onSubmit={handleAddInvite}
        className="p-4 rounded-2xl bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 space-y-3"
      >
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <UserPlus className="w-3.5 h-3.5 text-sky-400" />
            Invite or Promote Staff by Email
          </h3>
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="email"
            required
            value={inviteEmail}
            onChange={(e) => setInviteEmail(e.target.value)}
            placeholder="staff-member@example.com"
            className="flex-1 px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-xs outline-none focus:border-sky-500"
          />
          <select
            value={inviteRole}
            onChange={(e) =>
              setInviteRole(e.target.value as 'moderator' | 'admin' | 'super_admin')
            }
            className="px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-xs font-medium outline-none"
          >
            <option value="moderator">Moderator</option>
            <option value="admin">Admin</option>
            {(actorRole === 'owner' || actorRole === 'super_admin') && (
              <option value="super_admin">Super Admin</option>
            )}
          </select>
          <button
            type="submit"
            disabled={addingInvite}
            className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-slate-950 text-xs font-semibold shrink-0"
          >
            {addingInvite ? 'Saving...' : 'Assign / Invite'}
          </button>
        </div>

        {invites.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-200 dark:border-white/10">
            {invites.map((inv) => (
              <div
                key={inv.email}
                className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-xs"
              >
                <span>{inv.email}</span>
                <span className="text-[10px] font-mono-nums uppercase text-sky-500">
                  {inv.role}
                </span>
                <button
                  type="button"
                  onClick={() => handleRevokeInvite(inv.email)}
                  className="text-slate-400 hover:text-rose-400"
                  title="Revoke invite"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        )}
      </form>

      {/* Search & Multi-Filters */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Instant search by name, username, email, UID..."
              className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 text-xs outline-none focus:border-sky-500"
            />
          </div>
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 text-xs"
          >
            <option value="all">All Roles</option>
            <option value="owner">Owner</option>
            <option value="super_admin">Super Admin</option>
            <option value="admin">Admin</option>
            <option value="moderator">Moderator</option>
            <option value="verified_creator">Verified Creator</option>
            <option value="creator">Creator</option>
            <option value="reader">Reader</option>
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 text-xs"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="disabled">Disabled</option>
            <option value="suspended">Suspended</option>
            <option value="banned">Banned</option>
          </select>
          <select
            value={verifiedFilter}
            onChange={(e) => setVerifiedFilter(e.target.value)}
            className="px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 text-xs"
          >
            <option value="all">Verification</option>
            <option value="verified">Verified</option>
            <option value="unverified">Unverified</option>
          </select>
          <select
            value={reportFilter}
            onChange={(e) => setReportFilter(e.target.value)}
            className="px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 text-xs"
          >
            <option value="all">All Reports</option>
            <option value="reported">Has Reports</option>
          </select>
          <select
            value={joinWindow}
            onChange={(e) => setJoinWindow(e.target.value)}
            className="px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 text-xs"
          >
            <option value="all">Joined Any Time</option>
            <option value="today">Today</option>
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
          </select>
        </div>

        {/* User Table */}
        <div className="divide-y divide-slate-200 dark:divide-white/10 rounded-2xl border border-slate-200 dark:border-white/10 overflow-hidden bg-slate-50/50 dark:bg-[#0D1424]">
          {filteredUsers.map((u) => {
            const isOwnerAcc = isOwnerEmail(u.email) || u.role === 'owner';
            const isPrimary = u.email.trim().toLowerCase() === PRIMARY_OWNER_EMAIL;
            const rCount = reportCountsByUid.get(u.uid) || u.reportCount;
            return (
              <div
                key={u.uid}
                className="p-3.5 flex flex-wrap items-center justify-between gap-3 hover:bg-slate-100/70 dark:hover:bg-white/[0.03] transition-colors"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="text-xs font-bold flex items-center gap-2 flex-wrap">
                    <span className="truncate">{u.displayName}</span>
                    {u.username && (
                      <span className="font-mono-nums text-[11px] font-normal text-slate-400">
                        @{u.username}
                      </span>
                    )}
                    <RoleTag role={u.role} compact verifiedCreator={u.verifiedCreator} />
                    {isOwnerAcc && (
                      <span className="text-[11px] font-normal text-amber-500">
                        {isPrimary ? 'Main Owner' : 'Backup Owner'}
                      </span>
                    )}
                    {u.status !== 'active' && (
                      <span className="text-[11px] font-semibold text-rose-400 uppercase">
                        {u.status}
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono-nums">
                    {u.email} · Joined {new Date(u.createdAt).toLocaleDateString()} · {u.warningCount}{' '}
                    warnings · {rCount} reports
                  </div>
                </div>

                <button
                  onClick={() => openDossier(u)}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-white/15 hover:border-sky-400 text-xs font-semibold shrink-0"
                >
                  Inspect & Manage
                </button>
              </div>
            );
          })}
          {filteredUsers.length === 0 && (
            <div className="p-8 text-center text-xs text-slate-400">
              No registered accounts match your filters.
            </div>
          )}
        </div>
      </div>

      {/* Comprehensive User Profile & Moderation Dossier Modal */}
      {selectedUser && (
        <div
          className="fixed inset-0 z-[60] bg-black/75 backdrop-blur-md flex items-center justify-center p-3"
          onClick={() => setSelectedUser(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-3xl w-full max-h-[90vh] rounded-[24px] bg-white dark:bg-[#0A101F] border border-slate-200 dark:border-white/15 shadow-2xl flex flex-col overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-slate-200 dark:border-white/10 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-sm font-bold flex items-center gap-2 flex-wrap">
                  <span>{selectedUser.displayName}</span>
                  <RoleTag
                    role={selectedUser.role}
                    compact
                    verifiedCreator={selectedUser.verifiedCreator}
                  />
                  <span className="text-xs font-mono-nums text-slate-400 uppercase">
                    {selectedUser.status}
                  </span>
                </div>
                <div className="text-[11px] font-mono-nums text-slate-500 truncate">
                  UID: {selectedUser.uid} · {selectedUser.email}
                </div>
              </div>
              <button
                onClick={() => setSelectedUser(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="px-5 py-2 border-b border-slate-200 dark:border-white/10 flex items-center gap-1 overflow-x-auto bg-slate-50/70 dark:bg-white/[0.02]">
              {(
                [
                  ['overview', 'Controls & Info'],
                  ['logins', `Login History (${loginHistory.length})`],
                  ['activity', 'Recent Activity'],
                  ['aus', 'Published AUs'],
                  ['reports', 'Report History'],
                  ['warnings', 'Warning History'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  onClick={() => setDossierTab(id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap ${
                    dossierTab === id
                      ? 'bg-sky-500 text-slate-950'
                      : 'text-slate-500 dark:text-slate-300'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              {dossierTab === 'overview' && (
                <>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-white/10">
                      <div className="text-slate-400">Created</div>
                      <div className="font-mono-nums font-semibold mt-0.5">
                        {new Date(selectedUser.createdAt).toLocaleDateString()}
                      </div>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-white/10">
                      <div className="text-slate-400">Last Login</div>
                      <div className="font-mono-nums font-semibold mt-0.5">
                        {new Date(selectedUser.lastLoginAt || selectedUser.updatedAt).toLocaleDateString()}
                      </div>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-white/10">
                      <div className="text-slate-400">Warnings</div>
                      <div className="font-mono-nums font-semibold mt-0.5">
                        {warnings.filter((w) => w.targetUserId === selectedUser.uid).length}
                      </div>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-white/10">
                      <div className="text-slate-400">Session Epoch</div>
                      <div className="font-mono-nums font-semibold mt-0.5">
                        #{selectedUser.sessionEpoch}
                      </div>
                    </div>
                  </div>

                  {/* Edit Info & Role */}
                  <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 space-y-3">
                    <div className="text-xs font-bold flex items-center gap-1.5">
                      <Edit3 className="w-3.5 h-3.5 text-sky-400" />
                      Edit User Info, Username & Role
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <input
                        value={editDisplayName}
                        onChange={(e) => setEditDisplayName(e.target.value)}
                        placeholder="Display Name"
                        className="px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-xs outline-none"
                      />
                      <input
                        value={editUsername}
                        onChange={(e) => setEditUsername(e.target.value)}
                        placeholder="Username handle"
                        className="px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-xs outline-none"
                      />
                      <select
                        disabled={isOwnerEmail(selectedUser.email) || selectedUser.role === 'owner'}
                        value={editRole}
                        onChange={(e) =>
                          setEditRole(e.target.value as Exclude<UserRole, 'owner' | 'user'>)
                        }
                        className="px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-xs outline-none disabled:opacity-50"
                      >
                        <option value="reader">Reader</option>
                        <option value="creator">Creator</option>
                        <option value="verified_creator">Verified Creator</option>
                        <option value="moderator">Moderator</option>
                        <option value="admin">Admin</option>
                        {(actorRole === 'owner' || actorRole === 'super_admin') && (
                          <option value="super_admin">Super Admin</option>
                        )}
                      </select>
                    </div>
                    <input
                      value={actionReason}
                      onChange={(e) => setActionReason(e.target.value)}
                      placeholder="Audit reason (required for restrictions, status changes, or deletions)..."
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-xs outline-none focus:border-sky-500"
                    />
                    <div className="flex flex-wrap gap-2">
                      <button
                        disabled={busyAction}
                        onClick={handleSaveUserEdit}
                        className="px-3.5 py-1.5 rounded-xl bg-sky-500 text-slate-950 text-xs font-semibold"
                      >
                        Save Profile & Role
                      </button>
                      <button
                        disabled={busyAction}
                        onClick={handleToggleVerifiedCreator}
                        className="px-3.5 py-1.5 rounded-xl border border-cyan-500/40 text-cyan-500 text-xs font-semibold flex items-center gap-1"
                      >
                        <BadgeCheck className="w-3.5 h-3.5" />
                        {selectedUser.verifiedCreator ? 'Unverify Creator' : 'Verify Creator'}
                      </button>
                      <button
                        disabled={busyAction}
                        onClick={handlePasswordReset}
                        className="px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-white/15 text-xs font-semibold flex items-center gap-1"
                      >
                        <KeyRound className="w-3.5 h-3.5 text-amber-400" />
                        Send Password Reset Email
                      </button>
                      <button
                        disabled={busyAction}
                        onClick={handleForceSignOut}
                        className="px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-white/15 text-xs font-semibold flex items-center gap-1"
                      >
                        <LogOut className="w-3.5 h-3.5 text-sky-400" />
                        Force Sign-Out All Sessions
                      </button>
                    </div>
                  </div>

                  {/* Account Status & Deletion */}
                  {!isOwnerEmail(selectedUser.email) && (
                    <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 space-y-3">
                      <div className="text-xs font-bold text-rose-400">
                        Account Enforcement & Deletion
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {selectedUser.status !== 'active' && (
                          <button
                            disabled={busyAction}
                            onClick={() => handleStatusChange('active')}
                            className="px-3 py-1.5 rounded-xl bg-emerald-500 text-slate-950 text-xs font-semibold flex items-center gap-1"
                          >
                            <UserCheck className="w-3.5 h-3.5" />
                            Re-enable / Reinstate
                          </button>
                        )}
                        <button
                          disabled={busyAction}
                          onClick={() => handleStatusChange('disabled')}
                          className="px-3 py-1.5 rounded-xl border border-amber-500/40 text-amber-500 text-xs font-semibold flex items-center gap-1"
                        >
                          <ShieldOff className="w-3.5 h-3.5" />
                          Disable Account
                        </button>
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            min={1}
                            max={365}
                            value={suspendDays}
                            onChange={(e) => setSuspendDays(e.target.value)}
                            className="w-14 px-2 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-xs font-mono-nums"
                          />
                          <button
                            disabled={busyAction}
                            onClick={() => handleStatusChange('suspended')}
                            className="px-3 py-1.5 rounded-xl border border-amber-500/40 text-amber-500 text-xs font-semibold"
                          >
                            Suspend (Days)
                          </button>
                        </div>
                        <button
                          disabled={busyAction}
                          onClick={() => handleStatusChange('banned')}
                          className="px-3 py-1.5 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-400 text-xs font-semibold flex items-center gap-1"
                        >
                          <Ban className="w-3.5 h-3.5" />
                          Permanent Ban
                        </button>
                      </div>

                      <div className="pt-3 border-t border-slate-200 dark:border-white/10 space-y-2">
                        <CaptchaChallenge
                          onVerifiedChange={setDeleteCaptchaOk}
                          label="Verification required to permanently delete account record"
                        />
                        <button
                          disabled={busyAction || !deleteCaptchaOk}
                          onClick={handleDeleteUser}
                          className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-40 text-white text-xs font-semibold flex items-center gap-1.5"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Permanently Delete Account Record
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}

              {dossierTab === 'logins' && (
                <div className="space-y-2">
                  {loginHistory.length === 0 ? (
                    <div className="p-6 text-center text-xs text-slate-400">
                      No login history recorded yet for this account.
                    </div>
                  ) : (
                    loginHistory.map((h) => (
                      <div
                        key={h.id}
                        className="p-3 rounded-xl bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 flex items-center justify-between text-xs"
                      >
                        <div>
                          <div className="font-semibold">
                            {h.deviceLabel}{' '}
                            {h.suspicious && (
                              <span className="text-amber-400 ml-1">· Suspicious Login</span>
                            )}
                          </div>
                          <div className="text-[11px] font-mono-nums text-slate-400">
                            {h.platform} · {h.timezone} · {new Date(h.createdAt).toLocaleString()}
                          </div>
                        </div>
                        <span className="font-mono-nums text-emerald-500 uppercase">{h.status}</span>
                      </div>
                    ))
                  )}
                </div>
              )}

              {dossierTab === 'activity' && (
                <div className="space-y-2">
                  {auditLogs
                    .filter((l) => l.targetUserId === selectedUser.uid || l.adminId === selectedUser.uid)
                    .slice(0, 20)
                    .map((l) => (
                      <div
                        key={l.id}
                        className="p-3 rounded-xl bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 text-xs"
                      >
                        <div className="font-semibold">
                          {l.action} · {l.result}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {l.reason} · {l.dateStr} {l.timeStr}
                        </div>
                      </div>
                    ))}
                </div>
              )}

              {dossierTab === 'aus' && (
                <div className="space-y-2">
                  {publishedAus.filter((a) => a.authorId === selectedUser.uid).map((au) => (
                    <div
                      key={au.id}
                      className="p-3 rounded-xl bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 flex items-center justify-between text-xs"
                    >
                      <div>
                        <div className="font-bold">{au.title}</div>
                        <div className="text-[11px] text-slate-400">
                          {au.category} · {au.panelCount} panels · Status: {au.moderationStatus}
                        </div>
                      </div>
                      <span className="font-mono-nums text-[11px] text-slate-400">
                        {new Date(au.updatedAt).toLocaleDateString()}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {dossierTab === 'reports' && (
                <div className="space-y-2">
                  {reports
                    .filter((r) => r.reportedUserId === selectedUser.uid)
                    .map((r) => (
                      <div
                        key={r.id}
                        className="p-3 rounded-xl bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 text-xs space-y-1"
                      >
                        <div className="flex justify-between font-bold">
                          <span>
                            {r.category} · {r.reportedContentTitle}
                          </span>
                          <span className="font-mono-nums text-sky-400 uppercase">{r.status}</span>
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {r.reason} · {new Date(r.createdAt).toLocaleString()}
                        </div>
                      </div>
                    ))}
                </div>
              )}

              {dossierTab === 'warnings' && (
                <div className="space-y-2">
                  {warnings
                    .filter((w) => w.targetUserId === selectedUser.uid)
                    .map((w) => (
                      <div
                        key={w.id}
                        className="p-3 rounded-xl bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 text-xs space-y-1"
                      >
                        <div className="flex justify-between font-bold">
                          <span>{w.category}</span>
                          <span className="font-mono-nums text-slate-400">
                            By {w.moderatorName}
                          </span>
                        </div>
                        <div className="text-slate-600 dark:text-slate-300">{w.reason}</div>
                      </div>
                    ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
