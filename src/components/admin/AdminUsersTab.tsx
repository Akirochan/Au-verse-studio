import React, { useMemo, useState } from 'react';
import { sendPasswordResetEmail } from 'firebase/auth';
import {
  BadgeCheck,
  Ban,
  CheckCircle2,
  KeyRound,
  Laptop,
  LogOut,
  Search,
  ShieldAlert,
  Trash2,
  UserCog,
  UserPlus,
  X,
} from 'lucide-react';
import { auth } from '../../lib/firebase';
import {
  addOrPromoteAdminByEmail,
  AdminInviteRecord,
  AdminUserRecord,
  isOwnerEmail,
  PRIMARY_OWNER_EMAIL,
  removeAdminInvite,
} from '../../lib/firestoreSync';
import {
  adminUpdateUser,
  forceLogoutUser,
  getFriendlyProfileErrorMessage,
  issueBan,
  issueWarning,
  writeAuditLog,
} from '../../lib/moderationSync';
import { useStudioStore } from '../../store/useStudioStore';
import {
  AccountStatus,
  CONFIGURABLE_ROLES,
  isFullAdminRole,
  isStaffRole,
  UserRole,
} from '../../types/moderation';
import { AdminWorkspaceContext } from './adminTypes';
import { RoleTag } from '../RoleTag';

export function AdminUsersTab({ ctx }: { ctx: AdminWorkspaceContext }) {
  const { pushToast } = useStudioStore();
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<AdminInviteRecord['role']>('admin');
  const [addingInvite, setAddingInvite] = useState(false);

  const [selectedUser, setSelectedUser] = useState<AdminUserRecord | null>(null);
  const [detailTab, setDetailTab] = useState<'profile' | 'security' | 'content' | 'moderation'>(
    'profile'
  );

  const isFullAdmin = isFullAdminRole(ctx.userRole);
  const isActorOwner =
    isOwnerEmail(ctx.authUser.email) || ctx.userRole === 'owner';

  // Editable detail fields
  const [editName, setEditName] = useState('');
  const [editUsername, setEditUsername] = useState('');
  const [editBio, setEditBio] = useState('');
  const [editPhoto, setEditPhoto] = useState('');
  const [editStaffStatus, setEditStaffStatus] = useState('');
  const [editRole, setEditRole] = useState<UserRole>('creator');
  // Admin-only Staff Settings fields
  const [editVerifiedAdminBadge, setEditVerifiedAdminBadge] = useState(false);
  const [editOwnerBadge, setEditOwnerBadge] = useState(false);
  const [editModeratorBadge, setEditModeratorBadge] = useState(false);
  const [editRoleBadge, setEditRoleBadge] = useState('');
  const [editStaffAccentColor, setEditStaffAccentColor] = useState('#0EA5E9');
  const [editStaffDepartment, setEditStaffDepartment] = useState('');
  const [editStaffRoleTitle, setEditStaffRoleTitle] = useState('');
  const [editStaffDescription, setEditStaffDescription] = useState('');
  const [editStaffSignature, setEditStaffSignature] = useState('');
  const [editCustomAdminBanner, setEditCustomAdminBanner] = useState('');
  const [savingDetail, setSavingDetail] = useState(false);

  const openDetail = (u: AdminUserRecord) => {
    setSelectedUser(u);
    setDetailTab('profile');
    setEditName(u.displayName);
    setEditUsername(u.username);
    setEditBio(u.bio || '');
    setEditPhoto(u.photoURL || '');
    setEditStaffStatus(u.staffStatus || '');
    setEditRole(u.role);
    setEditVerifiedAdminBadge(Boolean(u.verifiedAdminBadge));
    setEditOwnerBadge(Boolean(u.ownerBadge));
    setEditModeratorBadge(Boolean(u.moderatorBadge));
    setEditRoleBadge(u.roleBadge || '');
    setEditStaffAccentColor(u.staffAccentColor || '#0EA5E9');
    setEditStaffDepartment(u.staffDepartment || '');
    setEditStaffRoleTitle(u.staffRoleTitle || '');
    setEditStaffDescription(u.staffDescription || '');
    setEditStaffSignature(u.staffSignature || '');
    setEditCustomAdminBanner(u.customAdminBanner || '');
  };

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ctx.users.filter((u) => {
      if (roleFilter !== 'all' && u.role !== roleFilter) return false;
      if (statusFilter !== 'all' && u.status !== statusFilter) return false;
      if (!q) return true;
      return (
        u.displayName.toLowerCase().includes(q) ||
        u.username.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.uid.toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q)
      );
    });
  }, [ctx.users, search, roleFilter, statusFilter]);

  const handleAddInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;
    setAddingInvite(true);
    try {
      const res = await addOrPromoteAdminByEmail({
        email: inviteEmail,
        invitedBy: ctx.authUser.displayName || 'arce',
        role: inviteRole,
      });
      await writeAuditLog({
        actorId: ctx.authUser.uid,
        actorName: ctx.authUser.displayName || 'Staff',
        actorRole: ctx.userRole,
        action: `staff_invite_${res.status}`,
        targetType: 'user',
        targetId: inviteEmail.trim().toLowerCase(),
        targetLabel: inviteEmail.trim().toLowerCase(),
        reason: `Assigned ${inviteRole} invite`,
      });
      pushToast({
        type: 'success',
        title:
          res.status === 'promoted'
            ? 'Staff account promoted immediately'
            : res.status === 'already_owner'
              ? 'Email is already a Studio Owner'
              : 'Staff invite authorized',
      });
      setInviteEmail('');
      await ctx.refreshAll();
    } catch (err) {
      console.error('Admin invite error:', err);
      pushToast({
        type: 'error',
        title: 'Invite failed',
        message: getFriendlyProfileErrorMessage(err),
      });
    } finally {
      setAddingInvite(false);
    }
  };

  const handleSaveUserDetail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser) return;
    const isTargetOwner = isOwnerEmail(selectedUser.email) || selectedUser.role === 'owner';
    if (isTargetOwner && !isActorOwner) {
      pushToast({
        type: 'error',
        title: 'Protected Owner Account',
        message: 'Only Studio Owners can edit Studio Owner profiles.',
      });
      return;
    }
    setSavingDetail(true);
    try {
      const staffPatch = isFullAdmin
        ? {
            staffStatus: editStaffStatus.trim().slice(0, 80),
            verifiedAdminBadge: editVerifiedAdminBadge,
            moderatorBadge: editModeratorBadge,
            roleBadge: editRoleBadge.trim().slice(0, 40),
            staffAccentColor: /^#[0-9A-Fa-f]{6}$/.test(editStaffAccentColor.trim())
              ? editStaffAccentColor.trim()
              : undefined,
            staffDepartment: editStaffDepartment.trim().slice(0, 80),
            staffRoleTitle: editStaffRoleTitle.trim().slice(0, 80),
            staffDescription: editStaffDescription.trim().slice(0, 400),
            staffSignature: editStaffSignature.trim().slice(0, 160),
            customAdminBanner: editCustomAdminBanner.trim().slice(0, 240000),
            ...(isActorOwner ? { ownerBadge: editOwnerBadge } : {}),
          }
        : {};

      const roleChanged = !isTargetOwner && editRole !== selectedUser.role;
      const nextVerifiedCreator = roleChanged
        ? editRole === 'verified_creator' || isStaffRole(editRole)
        : selectedUser.verifiedCreator;
      const trimmedPhoto = editPhoto.trim().slice(0, 240000);
      const photoChanged = trimmedPhoto !== (selectedUser.photoURL || '');

      await adminUpdateUser(selectedUser.uid, {
        displayName: editName.trim().slice(0, 100) || selectedUser.displayName,
        username: editUsername.trim().toLowerCase().slice(0, 64) || selectedUser.username,
        bio: editBio.slice(0, 600),
        ...(photoChanged ? { photoURL: trimmedPhoto } : {}),
        ...(roleChanged ? { role: editRole, verifiedCreator: nextVerifiedCreator } : {}),
        ...staffPatch,
      });
      await writeAuditLog({
        actorId: ctx.authUser.uid,
        actorName: ctx.authUser.displayName || 'Staff',
        actorRole: ctx.userRole,
        action: 'update_user_profile',
        targetType: 'user',
        targetId: selectedUser.uid,
        targetLabel: selectedUser.displayName,
        reason: 'Updated user profile & role via Admin Console',
      });
      pushToast({ type: 'success', title: 'User profile updated' });
      await ctx.refreshAll();
      setSelectedUser((prev) =>
        prev
          ? {
              ...prev,
              displayName: editName.trim() || prev.displayName,
              username: editUsername.trim() || prev.username,
              bio: editBio,
              photoURL: photoChanged ? trimmedPhoto || undefined : prev.photoURL,
              role: isTargetOwner ? prev.role : editRole,
              verifiedCreator: nextVerifiedCreator,
              ...(isFullAdmin
                ? {
                    staffStatus: editStaffStatus.trim(),
                    verifiedAdminBadge: editVerifiedAdminBadge,
                    moderatorBadge: editModeratorBadge,
                    roleBadge: editRoleBadge.trim(),
                    staffAccentColor: editStaffAccentColor.trim(),
                    staffDepartment: editStaffDepartment.trim(),
                    staffRoleTitle: editStaffRoleTitle.trim(),
                    staffDescription: editStaffDescription.trim(),
                    staffSignature: editStaffSignature.trim(),
                    customAdminBanner: editCustomAdminBanner.trim(),
                    ...(isActorOwner ? { ownerBadge: editOwnerBadge } : {}),
                  }
                : {}),
            }
          : null
      );
    } catch (err) {
      console.error('Admin user detail save failed:', err);
      pushToast({
        type: 'error',
        title: 'Could not save user changes',
        message: getFriendlyProfileErrorMessage(err),
      });
    } finally {
      setSavingDetail(false);
    }
  };

  const handleSetStatus = (user: AdminUserRecord, status: AccountStatus) => {
    ctx.requestConfirm({
      title: `${status === 'active' ? 'Restore' : status.toUpperCase()} account: ${user.displayName}`,
      description: `Change ${user.email} account status from "${user.status}" to "${status}".`,
      confirmLabel: status === 'active' ? 'Restore Active' : `Set ${status}`,
      destructive: status !== 'active',
      requireReason: true,
      defaultReason: `Account set to ${status} by moderation team.`,
      onConfirm: async (reason) => {
        await adminUpdateUser(user.uid, { status });
        if (status === 'banned' || status === 'suspended') {
          await issueBan({
            userId: user.uid,
            userName: user.displayName,
            type: status === 'banned' ? 'temporary_ban' : 'account_suspension',
            reason,
            durationDays: status === 'banned' ? 14 : 3,
            appealEligible: true,
            moderatorId: ctx.authUser.uid,
            moderatorName: ctx.authUser.displayName || 'Staff',
          });
        }
        await writeAuditLog({
          actorId: ctx.authUser.uid,
          actorName: ctx.authUser.displayName || 'Staff',
          actorRole: ctx.userRole,
          action: `user_status_${status}`,
          targetType: 'user',
          targetId: user.uid,
          targetLabel: user.displayName,
          reason,
        });
        pushToast({ type: 'success', title: `${user.displayName} marked ${status}` });
        await ctx.refreshAll();
        setSelectedUser((prev) => (prev && prev.uid === user.uid ? { ...prev, status } : prev));
      },
    });
  };

  const handleToggleVerify = (user: AdminUserRecord) => {
    const next = !user.verifiedCreator;
    const nextRole: UserRole =
      user.role === 'creator' && next
        ? 'verified_creator'
        : user.role === 'verified_creator' && !next
          ? 'creator'
          : user.role;
    ctx.requestConfirm({
      title: next ? `Verify Creator: ${user.displayName}` : `Remove Verification: ${user.displayName}`,
      description: next
        ? 'Grants Verified Creator badge across profile, comments, and published AUs.'
        : 'Removes the Verified Creator badge from this account.',
      confirmLabel: next ? 'Verify Creator' : 'Unverify',
      requireReason: true,
      defaultReason: next ? 'Creator verification approved.' : 'Verification status revoked.',
      onConfirm: async (reason) => {
        await adminUpdateUser(user.uid, {
          verifiedCreator: next,
          ...(nextRole !== user.role ? { role: nextRole } : {}),
        });
        await writeAuditLog({
          actorId: ctx.authUser.uid,
          actorName: ctx.authUser.displayName || 'Staff',
          actorRole: ctx.userRole,
          action: next ? 'verify_creator' : 'unverify_creator',
          targetType: 'user',
          targetId: user.uid,
          targetLabel: user.displayName,
          reason,
        });
        pushToast({ type: 'success', title: next ? 'Creator verified' : 'Verification removed' });
        await ctx.refreshAll();
        setSelectedUser((prev) =>
          prev && prev.uid === user.uid
            ? { ...prev, verifiedCreator: next, role: nextRole }
            : prev
        );
      },
    });
  };

  const handleForceLogout = (user: AdminUserRecord) => {
    ctx.requestConfirm({
      title: `Force Logout All Sessions: ${user.displayName}`,
      description: 'Immediately invalidates active studio sessions for this account on next sync.',
      confirmLabel: 'Force Logout',
      destructive: true,
      requireReason: true,
      defaultReason: 'Security session reset initiated by administrator.',
      onConfirm: async (reason) => {
        await forceLogoutUser(user.uid);
        await writeAuditLog({
          actorId: ctx.authUser.uid,
          actorName: ctx.authUser.displayName || 'Staff',
          actorRole: ctx.userRole,
          action: 'force_logout_user',
          targetType: 'user',
          targetId: user.uid,
          targetLabel: user.displayName,
          reason,
        });
        pushToast({ type: 'info', title: 'Force logout timestamp issued' });
        await ctx.refreshAll();
      },
    });
  };

  const handlePasswordReset = (user: AdminUserRecord) => {
    if (!user.email) return;
    ctx.requestConfirm({
      title: `Send Password Reset Email`,
      description: `Send a Firebase password reset link to ${user.email}.`,
      confirmLabel: 'Send Reset Email',
      requireReason: true,
      defaultReason: 'Password reset requested via Admin Support.',
      onConfirm: async (reason) => {
        await sendPasswordResetEmail(auth, user.email);
        await writeAuditLog({
          actorId: ctx.authUser.uid,
          actorName: ctx.authUser.displayName || 'Staff',
          actorRole: ctx.userRole,
          action: 'send_password_reset',
          targetType: 'user',
          targetId: user.uid,
          targetLabel: user.email,
          reason,
        });
        pushToast({ type: 'success', title: `Password reset email sent to ${user.email}` });
      },
    });
  };

  const handleIssueWarning = (user: AdminUserRecord) => {
    ctx.requestConfirm({
      title: `Issue Warning to ${user.displayName}`,
      description: 'Sends an official warning notification and logs it to user moderation history.',
      confirmLabel: 'Send Warning',
      destructive: true,
      requireReason: true,
      defaultReason: 'Community guidelines reminder regarding recent activity.',
      onConfirm: async (reason) => {
        await issueWarning({
          userId: user.uid,
          userName: user.displayName,
          level: 'first_warning',
          reason,
          moderatorId: ctx.authUser.uid,
          moderatorName: ctx.authUser.displayName || 'Staff',
        });
        await writeAuditLog({
          actorId: ctx.authUser.uid,
          actorName: ctx.authUser.displayName || 'Staff',
          actorRole: ctx.userRole,
          action: 'issue_warning',
          targetType: 'user',
          targetId: user.uid,
          targetLabel: user.displayName,
          reason,
        });
        pushToast({ type: 'warning', title: `Warning issued to ${user.displayName}` });
        await ctx.refreshAll();
      },
    });
  };

  return (
    <div className="space-y-6">
      {/* Staff Invite Bar */}
      {ctx.can('manage_admins') && (
        <form
          onSubmit={handleAddInvite}
          className="p-4 rounded-2xl bg-[#0D162B]/85 border border-white/10 space-y-3"
        >
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div>
              <h3 className="text-sm font-bold font-display text-white flex items-center gap-1.5">
                <UserPlus className="w-4 h-4 text-sky-400" />
                Add or Promote Staff by Email
              </h3>
              <p className="text-xs text-slate-400">
                Assign Administrator, Super Admin, Moderator, Content Moderator, or Community Manager privileges.
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="email"
              required
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              placeholder="staff-member@example.com"
              className="flex-1 px-3 py-2 rounded-xl bg-slate-950/70 border border-white/15 text-xs text-white outline-none focus:border-sky-400"
            />
            <select
              value={inviteRole}
              onChange={(e) => setInviteRole(e.target.value as AdminInviteRecord['role'])}
              className="px-3 py-2 rounded-xl bg-slate-950/70 border border-white/15 text-xs text-white outline-none"
            >
              <option value="admin">Admin</option>
              <option value="super_admin">Super Admin</option>
              <option value="moderator">Moderator</option>
              <option value="content_moderator">Content Moderator</option>
              <option value="community_manager">Community Manager</option>
            </select>
            <button
              type="submit"
              disabled={addingInvite}
              className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-slate-950 text-xs font-semibold flex items-center justify-center gap-1.5 shrink-0"
            >
              <UserPlus className="w-3.5 h-3.5" />
              {addingInvite ? 'Saving...' : 'Authorize Staff'}
            </button>
          </div>

          {ctx.invites.length > 0 && (
            <div className="pt-2 border-t border-white/10 flex flex-wrap gap-2">
              {ctx.invites.map((inv) => (
                <div
                  key={inv.email}
                  className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-xs text-slate-200"
                >
                  <span>{inv.email}</span>
                  <span className="text-[10px] text-sky-300 uppercase font-semibold">
                    {inv.role.replace('_', ' ')}
                  </span>
                  <button
                    type="button"
                    onClick={async () => {
                      await removeAdminInvite(inv.email);
                      await ctx.refreshAll();
                    }}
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
      )}

      {/* Search & Filter Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Instant search by name, @username, email, UID, or role..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#0D162B]/85 border border-white/15 text-xs text-white outline-none focus:border-sky-400"
          />
        </div>
        <div className="flex items-center gap-2">
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-[#0D162B]/85 border border-white/15 text-xs text-white outline-none"
          >
            <option value="all">All Roles</option>
            {CONFIGURABLE_ROLES.map((r) => (
              <option key={r.role} value={r.role}>
                {r.label}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-[#0D162B]/85 border border-white/15 text-xs text-white outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
            <option value="banned">Banned</option>
            <option value="disabled">Disabled</option>
            <option value="deleted">Deleted</option>
          </select>
        </div>
      </div>

      {/* Users List */}
      <div className="divide-y divide-white/10 rounded-2xl border border-white/10 overflow-hidden bg-[#0D162B]/85">
        {filteredUsers.map((u) => {
          const isOwnerAcc = isOwnerEmail(u.email) || u.role === 'owner';
          const isPrimary = u.email.trim().toLowerCase() === PRIMARY_OWNER_EMAIL;
          return (
            <div
              key={u.uid}
              className="p-4 flex flex-wrap items-center justify-between gap-3 hover:bg-white/[0.03] transition-colors"
            >
              <button
                type="button"
                onClick={() => openDetail(u)}
                className="flex items-center gap-3 min-w-0 flex-1 text-left"
              >
                {u.photoURL ? (
                  <img
                    src={u.photoURL}
                    alt={u.displayName}
                    referrerPolicy="no-referrer"
                    className="w-10 h-10 rounded-full object-cover border border-white/15 shrink-0"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-sky-500/20 border border-sky-400/30 flex items-center justify-center text-sm font-bold text-sky-300 shrink-0">
                    {u.displayName[0]?.toUpperCase() || 'U'}
                  </div>
                )}

                <div className="min-w-0">
                  <div className="text-xs font-bold text-white flex items-center gap-2 flex-wrap">
                    <span className="truncate">{u.displayName}</span>
                    <span className="text-[11px] font-normal text-slate-400">@{u.username}</span>
                    <RoleTag
                      role={u.role}
                      verifiedCreator={u.verifiedCreator}
                      verifiedAdminBadge={u.verifiedAdminBadge}
                      ownerBadge={u.ownerBadge}
                      moderatorBadge={u.moderatorBadge}
                      roleBadge={u.roleBadge}
                      compact
                    />
                    {isOwnerAcc && (
                      <span className="text-[10px] text-amber-300 font-medium">
                        {isPrimary ? 'Main Owner' : 'Owner'}
                      </span>
                    )}
                    {u.status !== 'active' && (
                      <span className="text-[10px] font-bold uppercase text-rose-400">
                        · {u.status}
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-400 truncate mt-0.5">
                    {u.email} · Last device: {u.lastDeviceLabel || 'Web'} · Active{' '}
                    {new Date(u.lastActiveAt || u.updatedAt).toLocaleDateString()}
                  </div>
                </div>
              </button>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => openDetail(u)}
                  className="px-3 py-1.5 rounded-xl border border-white/15 hover:border-sky-400 text-xs font-medium text-slate-200 flex items-center gap-1.5"
                >
                  <UserCog className="w-3.5 h-3.5 text-sky-400" />
                  Inspect & Edit
                </button>
              </div>
            </div>
          );
        })}

        {filteredUsers.length === 0 && (
          <div className="p-10 text-center text-xs text-slate-400">
            No user accounts match your search or filter.
          </div>
        )}
      </div>

      {/* User Detail Inspection Drawer */}
      {selectedUser && (
        <div
          className="fixed inset-0 z-[80] bg-black/75 backdrop-blur-sm flex justify-end"
          onClick={() => setSelectedUser(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl h-full bg-[#091224] border-l border-white/15 flex flex-col overflow-hidden shadow-2xl"
          >
            <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                {selectedUser.photoURL ? (
                  <img
                    src={selectedUser.photoURL}
                    alt={selectedUser.displayName}
                    referrerPolicy="no-referrer"
                    className="w-11 h-11 rounded-full object-cover border border-white/20"
                  />
                ) : (
                  <div className="w-11 h-11 rounded-full bg-sky-500/20 flex items-center justify-center font-bold text-sky-300">
                    {selectedUser.displayName[0]}
                  </div>
                )}
                <div className="min-w-0">
                  <div className="text-sm font-bold text-white flex items-center gap-2 flex-wrap">
                    <span className="truncate">{selectedUser.displayName}</span>
                    <RoleTag
                      role={selectedUser.role}
                      verifiedCreator={selectedUser.verifiedCreator}
                      verifiedAdminBadge={selectedUser.verifiedAdminBadge}
                      ownerBadge={selectedUser.ownerBadge}
                      moderatorBadge={selectedUser.moderatorBadge}
                      roleBadge={selectedUser.roleBadge}
                      compact
                    />
                  </div>
                  <div className="text-[11px] text-slate-400 truncate">
                    @{selectedUser.username} · {selectedUser.email}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedUser(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="px-5 py-2 border-b border-white/10 flex items-center gap-2 text-xs overflow-x-auto">
              {(
                [
                  ['profile', 'Profile & Role'],
                  ['security', 'Sessions & Devices'],
                  ['content', 'Published AUs'],
                  ['moderation', 'Moderation & Actions'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setDetailTab(id)}
                  className={`px-3 py-1.5 rounded-lg font-semibold whitespace-nowrap ${
                    detailTab === id
                      ? 'bg-sky-500 text-slate-950'
                      : 'text-slate-300 hover:bg-white/10'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              {detailTab === 'profile' && (
                <form onSubmit={handleSaveUserDetail} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                        Display Name
                      </label>
                      <input
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950/70 border border-white/15 text-xs text-white outline-none focus:border-sky-400"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                        Username
                      </label>
                      <input
                        value={editUsername}
                        onChange={(e) => setEditUsername(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950/70 border border-white/15 text-xs text-white outline-none focus:border-sky-400"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                      Avatar URL
                    </label>
                    <input
                      value={editPhoto}
                      onChange={(e) => setEditPhoto(e.target.value)}
                      placeholder="https://..."
                      className="w-full px-3 py-2 rounded-xl bg-slate-950/70 border border-white/15 text-xs text-white outline-none focus:border-sky-400"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                      Bio
                    </label>
                    <textarea
                      rows={3}
                      value={editBio}
                      onChange={(e) => setEditBio(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950/70 border border-white/15 text-xs text-white outline-none focus:border-sky-400 resize-none"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                        Account Role
                      </label>
                      <select
                        disabled={
                          isOwnerEmail(selectedUser.email) ||
                          selectedUser.role === 'owner' ||
                          !ctx.can('manage_users')
                        }
                        value={editRole}
                        onChange={(e) => setEditRole(e.target.value as UserRole)}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950/70 border border-white/15 text-xs text-white outline-none disabled:opacity-50"
                      >
                        {CONFIGURABLE_ROLES.filter((r) => r.role !== 'owner').map((r) => (
                          <option key={r.role} value={r.role}>
                            {r.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    {isFullAdmin && (
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                          Staff Status Badge
                        </label>
                        <input
                          value={editStaffStatus}
                          onChange={(e) => setEditStaffStatus(e.target.value)}
                          placeholder="e.g. Lead Story Moderator"
                          maxLength={80}
                          className="w-full px-3 py-2 rounded-xl bg-slate-950/70 border border-white/15 text-xs text-white outline-none focus:border-sky-400"
                        />
                      </div>
                    )}
                  </div>

                  {isFullAdmin && (
                    <div className="p-3.5 rounded-2xl bg-sky-500/5 border border-sky-500/20 space-y-3">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-sky-300">
                        Admin Staff Settings
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={editVerifiedAdminBadge}
                            onChange={(e) => setEditVerifiedAdminBadge(e.target.checked)}
                            className="rounded border-white/20"
                          />
                          Verified Admin
                        </label>
                        <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={editModeratorBadge}
                            onChange={(e) => setEditModeratorBadge(e.target.checked)}
                            className="rounded border-white/20"
                          />
                          Moderator Badge
                        </label>
                        {isActorOwner && (
                          <label className="flex items-center gap-2 text-xs text-amber-300 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={editOwnerBadge}
                              onChange={(e) => setEditOwnerBadge(e.target.checked)}
                              className="rounded border-amber-400/30"
                            />
                            Owner Badge
                          </label>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                            Role Badge Label
                          </label>
                          <input
                            value={editRoleBadge}
                            onChange={(e) => setEditRoleBadge(e.target.value)}
                            placeholder="e.g. Lead Admin"
                            maxLength={40}
                            className="w-full px-3 py-2 rounded-xl bg-slate-950/70 border border-white/15 text-xs text-white outline-none focus:border-sky-400"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                            Staff Role Title
                          </label>
                          <input
                            value={editStaffRoleTitle}
                            onChange={(e) => setEditStaffRoleTitle(e.target.value)}
                            placeholder="e.g. Trust & Safety Lead"
                            maxLength={80}
                            className="w-full px-3 py-2 rounded-xl bg-slate-950/70 border border-white/15 text-xs text-white outline-none focus:border-sky-400"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                            Department
                          </label>
                          <input
                            value={editStaffDepartment}
                            onChange={(e) => setEditStaffDepartment(e.target.value)}
                            placeholder="e.g. Moderation & Community"
                            maxLength={80}
                            className="w-full px-3 py-2 rounded-xl bg-slate-950/70 border border-white/15 text-xs text-white outline-none focus:border-sky-400"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                            Staff Accent Color
                          </label>
                          <div className="flex items-center gap-2">
                            <input
                              type="color"
                              value={editStaffAccentColor}
                              onChange={(e) => setEditStaffAccentColor(e.target.value)}
                              className="w-9 h-8 rounded-lg bg-transparent border border-white/15 cursor-pointer"
                            />
                            <input
                              value={editStaffAccentColor}
                              onChange={(e) => setEditStaffAccentColor(e.target.value)}
                              maxLength={7}
                              className="flex-1 px-3 py-2 rounded-xl bg-slate-950/70 border border-white/15 text-xs text-white outline-none focus:border-sky-400 font-mono"
                            />
                          </div>
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                          Staff Banner URL
                        </label>
                        <input
                          value={editCustomAdminBanner}
                          onChange={(e) => setEditCustomAdminBanner(e.target.value)}
                          placeholder="https://..."
                          className="w-full px-3 py-2 rounded-xl bg-slate-950/70 border border-white/15 text-xs text-white outline-none focus:border-sky-400"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                          Staff Description
                        </label>
                        <textarea
                          rows={2}
                          value={editStaffDescription}
                          onChange={(e) => setEditStaffDescription(e.target.value)}
                          maxLength={400}
                          className="w-full px-3 py-2 rounded-xl bg-slate-950/70 border border-white/15 text-xs text-white outline-none focus:border-sky-400 resize-none"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                          Staff Signature
                        </label>
                        <input
                          value={editStaffSignature}
                          onChange={(e) => setEditStaffSignature(e.target.value)}
                          placeholder="— AUVERSE Moderation Team"
                          maxLength={160}
                          className="w-full px-3 py-2 rounded-xl bg-slate-950/70 border border-white/15 text-xs text-white outline-none focus:border-sky-400"
                        />
                      </div>
                    </div>
                  )}

                  {(isOwnerEmail(selectedUser.email) || selectedUser.role === 'owner') &&
                    !isActorOwner && (
                      <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-400/30 text-xs text-amber-200">
                        Studio Owner accounts are protected and can only be edited by a Studio Owner.
                      </div>
                    )}

                  <div className="flex items-center justify-between pt-2">
                    <button
                      type="button"
                      onClick={() => ctx.onViewProfile?.(selectedUser.uid)}
                      className="text-xs text-sky-400 hover:underline font-medium"
                    >
                      Open Public Profile View →
                    </button>
                    <button
                      type="submit"
                      disabled={
                        savingDetail ||
                        ((isOwnerEmail(selectedUser.email) || selectedUser.role === 'owner') &&
                          !isActorOwner)
                      }
                      className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-slate-950 text-xs font-semibold"
                    >
                      {savingDetail ? 'Saving...' : 'Save Profile & Role'}
                    </button>
                  </div>
                </form>
              )}

              {detailTab === 'security' && (
                <div className="space-y-4">
                  <div className="p-4 rounded-xl bg-white/[0.04] border border-white/10 space-y-2 text-xs">
                    <div className="font-bold text-white flex items-center gap-2">
                      <Laptop className="w-4 h-4 text-sky-400" /> Active Session Overview
                    </div>
                    <div className="text-slate-300">
                      Current Device: {selectedUser.lastDeviceLabel || 'Unknown'}
                    </div>
                    <div className="text-slate-400">
                      Last Login:{' '}
                      {selectedUser.lastLoginAt
                        ? new Date(selectedUser.lastLoginAt).toLocaleString()
                        : 'N/A'}
                    </div>
                    <div className="text-slate-400">
                      2FA Gate Enabled: {selectedUser.twoFactorEnabled ? 'Yes' : 'No'}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {ctx.can('reset_passwords') && (
                      <button
                        type="button"
                        onClick={() => handlePasswordReset(selectedUser)}
                        className="px-3 py-2 rounded-xl border border-white/15 hover:border-sky-400 text-xs font-medium text-white flex items-center gap-1.5"
                      >
                        <KeyRound className="w-3.5 h-3.5 text-sky-400" />
                        Send Password Reset Email
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleForceLogout(selectedUser)}
                      className="px-3 py-2 rounded-xl border border-rose-500/40 bg-rose-500/10 text-rose-300 text-xs font-medium flex items-center gap-1.5 hover:bg-rose-500/20"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Force Logout All Devices
                    </button>
                  </div>

                  <div className="space-y-2">
                    <div className="text-xs font-bold text-slate-300">
                      Recent Login & Device History
                    </div>
                    {(selectedUser.loginHistory || []).length === 0 ? (
                      <div className="text-xs text-slate-500">No login entries recorded yet.</div>
                    ) : (
                      (selectedUser.loginHistory || []).map((h, i) => (
                        <div
                          key={`${h.timestamp}-${i}`}
                          className="p-2.5 rounded-xl bg-white/[0.03] border border-white/10 text-[11px] flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <div className="text-white font-semibold">{h.device}</div>
                            <div className="text-slate-400 truncate">{h.platform}</div>
                          </div>
                          <span className="text-slate-400 font-mono-nums shrink-0">
                            {new Date(h.timestamp).toLocaleString()}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {detailTab === 'content' && (
                <div className="space-y-3">
                  <div className="text-xs font-bold text-slate-300">
                    Published AUs by {selectedUser.displayName}
                  </div>
                  {ctx.publishedAus
                    .filter((au) => au.authorId === selectedUser.uid)
                    .map((au) => (
                      <div
                        key={au.id}
                        className="p-3 rounded-xl bg-white/[0.03] border border-white/10 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-white truncate">{au.title}</div>
                          <div className="text-[11px] text-slate-400">
                            {au.category} · {au.viewsCount} views · {au.likesCount} likes ·{' '}
                            {au.moderationStatus}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => ctx.onOpenAuReader?.(au)}
                          className="text-xs text-sky-400 hover:underline shrink-0"
                        >
                          Open
                        </button>
                      </div>
                    ))}
                  {ctx.publishedAus.filter((au) => au.authorId === selectedUser.uid).length ===
                    0 && (
                    <div className="text-xs text-slate-500 py-6 text-center">
                      This creator has not published any AUs online yet.
                    </div>
                  )}
                </div>
              )}

              {detailTab === 'moderation' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => handleToggleVerify(selectedUser)}
                      className="px-3 py-2.5 rounded-xl border border-sky-500/35 bg-sky-500/10 text-sky-300 text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-sky-500/20"
                    >
                      <BadgeCheck className="w-4 h-4" />
                      {selectedUser.verifiedCreator ? 'Remove Verified Badge' : 'Verify Creator'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleIssueWarning(selectedUser)}
                      className="px-3 py-2.5 rounded-xl border border-amber-500/35 bg-amber-500/10 text-amber-300 text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-amber-500/20"
                    >
                      <ShieldAlert className="w-4 h-4" />
                      Issue Warning
                    </button>

                    {!isOwnerEmail(selectedUser.email) && selectedUser.role !== 'owner' && (
                      <>
                        {selectedUser.status !== 'suspended' && (
                          <button
                            type="button"
                            onClick={() => handleSetStatus(selectedUser, 'suspended')}
                            className="px-3 py-2.5 rounded-xl border border-amber-500/35 text-amber-300 text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-amber-500/10"
                          >
                            Suspend Account
                          </button>
                        )}
                        {selectedUser.status !== 'banned' && (
                          <button
                            type="button"
                            onClick={() => handleSetStatus(selectedUser, 'banned')}
                            className="px-3 py-2.5 rounded-xl border border-rose-500/40 bg-rose-500/10 text-rose-300 text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-rose-500/20"
                          >
                            <Ban className="w-4 h-4" /> Ban Account
                          </button>
                        )}
                        {selectedUser.status !== 'disabled' && (
                          <button
                            type="button"
                            onClick={() => handleSetStatus(selectedUser, 'disabled')}
                            className="px-3 py-2.5 rounded-xl border border-white/15 text-slate-300 text-xs font-semibold hover:border-rose-400"
                          >
                            Disable Account
                          </button>
                        )}
                        {selectedUser.status !== 'deleted' ? (
                          <button
                            type="button"
                            onClick={() => handleSetStatus(selectedUser, 'deleted')}
                            className="px-3 py-2.5 rounded-xl border border-rose-500/40 text-rose-400 text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-rose-500/10"
                          >
                            <Trash2 className="w-4 h-4" /> Soft Delete Account
                          </button>
                        ) : null}
                        {selectedUser.status !== 'active' && (
                          <button
                            type="button"
                            onClick={() => handleSetStatus(selectedUser, 'active')}
                            className="col-span-2 px-3 py-2.5 rounded-xl border border-emerald-500/40 bg-emerald-500/15 text-emerald-300 text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-emerald-500/25"
                          >
                            <CheckCircle2 className="w-4 h-4" /> Restore Account to Active
                          </button>
                        )}
                      </>
                    )}
                  </div>

                  <div className="space-y-2 pt-2 border-t border-white/10">
                    <div className="text-xs font-bold text-slate-300">
                      Warnings & Restrictions History
                    </div>
                    {ctx.warnings
                      .filter((w) => w.userId === selectedUser.uid)
                      .map((w) => (
                        <div
                          key={w.id}
                          className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-400/25 text-xs"
                        >
                          <div className="font-semibold text-amber-200 uppercase text-[10px]">
                            {w.level.replace('_', ' ')} · by {w.moderatorName}
                          </div>
                          <div className="text-slate-200 mt-0.5">{w.reason}</div>
                        </div>
                      ))}
                    {ctx.bans
                      .filter((b) => b.userId === selectedUser.uid)
                      .map((b) => (
                        <div
                          key={b.id}
                          className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-400/25 text-xs"
                        >
                          <div className="font-semibold text-rose-200 uppercase text-[10px]">
                            {b.type.replace('_', ' ')} ({b.active ? 'Active' : 'Expired/Revoked'})
                          </div>
                          <div className="text-slate-200 mt-0.5">{b.reason}</div>
                        </div>
                      ))}
                    {ctx.warnings.filter((w) => w.userId === selectedUser.uid).length === 0 &&
                      ctx.bans.filter((b) => b.userId === selectedUser.uid).length === 0 && (
                        <div className="text-xs text-slate-500">Clean moderation record.</div>
                      )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
