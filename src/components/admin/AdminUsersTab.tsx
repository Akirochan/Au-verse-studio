import React, { useMemo, useState } from 'react';
import { sendPasswordResetEmail } from 'firebase/auth';
import {
  BadgeCheck,
  Ban,
  BookOpen,
  CheckCircle2,
  KeyRound,
  Laptop,
  LogOut,
  ShieldAlert,
  Trash2,
  UserCog,
  UserPlus,
  Users,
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
  revokeBan,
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
import {
  AdminActionButton,
  AdminBottomSheet,
  AdminCard,
  AdminEmptyState,
  AdminFilterChips,
  AdminSearchInput,
  AdminSkeleton,
  AdminSlidingTabs,
  AdminToggle,
  useSuccessPulse,
} from './AdminPrimitives';

export function AdminUsersTab({ ctx }: { ctx: AdminWorkspaceContext }) {
  const { pushToast } = useStudioStore();
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<AdminInviteRecord['role']>('admin');
  const [addingInvite, setAddingInvite] = useState(false);
  const invitePulse = useSuccessPulse();

  const [selectedUser, setSelectedUser] = useState<AdminUserRecord | null>(null);
  const [detailTab, setDetailTab] = useState<'profile' | 'security' | 'content' | 'moderation'>(
    'profile'
  );

  const isFullAdmin = isFullAdminRole(ctx.userRole);
  const isActorOwner = isOwnerEmail(ctx.authUser.email) || ctx.userRole === 'owner';
  const isActorSuperAdmin = isActorOwner || ctx.userRole === 'super_admin';
  const canManageAdmins = isActorSuperAdmin && ctx.can('manage_admins');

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
  const saveDetailPulse = useSuccessPulse();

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
      if (roleFilter === 'staff_only') {
        if (!isStaffRole(u.role)) return false;
      } else if (roleFilter !== 'all' && u.role !== roleFilter) {
        return false;
      }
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

  const statusCounts = useMemo(
    () => ({
      all: ctx.users.length,
      active: ctx.users.filter((u) => u.status === 'active').length,
      suspended: ctx.users.filter((u) => u.status === 'suspended').length,
      banned: ctx.users.filter((u) => u.status === 'banned').length,
      disabled: ctx.users.filter((u) => u.status === 'disabled').length,
    }),
    [ctx.users]
  );

  const handleAddInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;
    if (!canManageAdmins || (inviteRole === 'super_admin' && !isActorSuperAdmin)) {
      pushToast({
        type: 'error',
        title: 'Insufficient privileges',
        message: 'Only Studio Owners and Super Admins can authorize staff roles.',
      });
      return;
    }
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
      invitePulse.triggerSuccess();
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
    const isTargetStaff = isStaffRole(selectedUser.role);
    if (isTargetOwner && !isActorOwner) {
      pushToast({
        type: 'error',
        title: 'Protected Owner Account',
        message: 'Only Studio Owners can edit Studio Owner profiles.',
      });
      return;
    }
    if (isTargetStaff && !isFullAdmin) {
      pushToast({
        type: 'error',
        title: 'Protected Staff Account',
        message: 'Moderators cannot modify administrator or staff profiles.',
      });
      return;
    }
    if (
      editRole !== selectedUser.role &&
      (editRole === 'super_admin' || selectedUser.role === 'super_admin') &&
      !isActorSuperAdmin
    ) {
      pushToast({
        type: 'error',
        title: 'Super Admin Clearance Required',
        message: 'Only Studio Owners or Super Admins can assign or revoke Super Admin roles.',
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

      const roleChanged = !isTargetOwner && ctx.can('manage_users') && editRole !== selectedUser.role;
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
      saveDetailPulse.triggerSuccess();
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
    if (isStaffRole(user.role) && !isFullAdmin) {
      pushToast({
        type: 'error',
        title: 'Protected Staff Account',
        message: 'Moderators cannot change standing for staff accounts.',
      });
      return;
    }
    ctx.requestConfirm({
      title: `${status === 'active' ? 'Restore' : status.toUpperCase()} account: ${user.displayName}`,
      description: `Change ${user.email} account status from "${user.status}" to "${status}".`,
      confirmLabel: status === 'active' ? 'Restore Active' : `Set ${status}`,
      destructive: status !== 'active',
      requireReason: true,
      defaultReason: `Account set to ${status} by moderation team.`,
      onConfirm: async (reason) => {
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
        } else if (status === 'active') {
          const activeUserBans = ctx.bans.filter((b) => b.userId === user.uid && b.active);
          if (activeUserBans.length > 0) {
            for (const b of activeUserBans) {
              await revokeBan(b.id, user.uid);
            }
          }
          await adminUpdateUser(user.uid, {
            status: 'active',
            suspendedUntil: null,
            banType: null,
            banReason: null,
            publishingRestricted: false,
            commentingRestricted: false,
          });
        } else {
          await adminUpdateUser(user.uid, { status });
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
      title: 'Send Password Reset Email',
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

  if (ctx.loading) {
    return (
      <div className="space-y-5">
        <AdminSkeleton variant="list" count={6} />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Staff Invite Bar (Owner / Super Admin Only) */}
      {canManageAdmins && (
        <AdminCard className="p-4 sm:p-5 space-y-3">
          <form onSubmit={handleAddInvite} className="space-y-3">
            <div>
              <h3 className="text-sm font-bold font-display text-white flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-sky-400" />
                Add or Promote Staff by Email
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Assign Administrator, Super Admin, Moderator, Content Moderator, or Community Manager privileges.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="email"
                required
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                placeholder="staff-member@example.com"
                className="flex-1 min-h-[44px] px-3.5 py-2 rounded-[12px] bg-slate-950/75 border border-sky-400/20 text-xs text-white outline-none focus:border-sky-400"
              />
              <select
                value={inviteRole}
                onChange={(e) => setInviteRole(e.target.value as AdminInviteRecord['role'])}
                className="min-h-[44px] px-3.5 py-2 rounded-[12px] bg-slate-950/75 border border-sky-400/20 text-xs text-white outline-none focus:border-sky-400"
              >
                <option value="admin">Admin</option>
                {isActorSuperAdmin && <option value="super_admin">Super Admin</option>}
                <option value="moderator">Moderator</option>
                <option value="content_moderator">Content Moderator</option>
                <option value="community_manager">Community Manager</option>
              </select>
              <AdminActionButton
                type="submit"
                variant="primary"
                loading={addingInvite}
                success={invitePulse.success}
              >
                <UserPlus className="w-4 h-4 shrink-0" />
                {addingInvite ? 'Saving...' : 'Authorize Staff'}
              </AdminActionButton>
            </div>

            {ctx.invites.length > 0 && (
              <div className="pt-2.5 border-t border-white/10 flex flex-wrap gap-2">
                {ctx.invites.map((inv) => (
                  <div
                    key={inv.email}
                    className="inline-flex items-center gap-2 pl-3 pr-1 py-1 rounded-[12px] bg-white/[0.04] border border-sky-400/15 text-xs text-slate-200"
                  >
                    <span className="truncate max-w-[200px]">{inv.email}</span>
                    <span className="text-[10px] text-sky-300 uppercase font-semibold">
                      {inv.role.replace('_', ' ')}
                    </span>
                    <button
                      type="button"
                      onClick={async () => {
                        await removeAdminInvite(inv.email);
                        pushToast({ type: 'info', title: `Revoked invite for ${inv.email}` });
                        await ctx.refreshAll();
                      }}
                      className="min-h-[44px] min-w-[44px] rounded-[12px] flex items-center justify-center text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 active:scale-[0.97] transition-[transform,color,background-color] duration-200 ease-out"
                      title="Revoke invite"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </form>
        </AdminCard>
      )}

      {/* Search & Filter Controls */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <AdminSearchInput
            value={search}
            onChange={setSearch}
            placeholder="Instant search by name, @username, email, UID, or role..."
            className="flex-1"
          />
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="min-h-[44px] px-3.5 py-2 rounded-[12px] bg-[#0C172E]/90 border border-sky-400/20 text-xs text-white outline-none focus:border-sky-400"
          >
            <option value="all">All Roles</option>
            <option value="staff_only">Staff Only</option>
            {CONFIGURABLE_ROLES.map((r) => (
              <option key={r.role} value={r.role}>
                {r.label}
              </option>
            ))}
          </select>
        </div>

        <AdminFilterChips
          layoutId="adminUsersStatusChips"
          value={statusFilter}
          onChange={setStatusFilter}
          options={[
            { value: 'all', label: 'All Statuses', count: statusCounts.all },
            { value: 'active', label: 'Active', count: statusCounts.active },
            { value: 'suspended', label: 'Suspended', count: statusCounts.suspended },
            { value: 'banned', label: 'Banned', count: statusCounts.banned },
            { value: 'disabled', label: 'Disabled', count: statusCounts.disabled },
            { value: 'deleted', label: 'Deleted' },
          ]}
        />
      </div>

      {filteredUsers.length === 0 ? (
        <AdminEmptyState
          Icon={Users}
          title="No matching user accounts"
          description="Try clearing your search query or switching the role and account status filters."
          actionLabel="Reset Filters"
          onAction={() => {
            setSearch('');
            setRoleFilter('all');
            setStatusFilter('all');
          }}
        />
      ) : (
        <>
          {/* Mobile Phone Stacked User Cards */}
          <div className="md:hidden space-y-3">
            {filteredUsers.map((u) => {
              const isOwnerAcc = isOwnerEmail(u.email) || u.role === 'owner';
              const isPrimary = u.email.trim().toLowerCase() === PRIMARY_OWNER_EMAIL;
              return (
                <AdminCard key={u.uid} className="p-4 space-y-3">
                  <div className="flex items-start gap-3">
                    {u.photoURL ? (
                      <img
                        src={u.photoURL}
                        alt={u.displayName}
                        referrerPolicy="no-referrer"
                        className="w-11 h-11 rounded-full object-cover border border-white/15 shrink-0"
                      />
                    ) : (
                      <div className="w-11 h-11 rounded-full bg-sky-500/20 border border-sky-400/30 flex items-center justify-center text-sm font-bold text-sky-300 shrink-0">
                        {u.displayName[0]?.toUpperCase() || 'U'}
                      </div>
                    )}
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="text-xs font-bold text-white flex items-center gap-1.5 flex-wrap">
                        <span className="truncate">{u.displayName}</span>
                        <span className="text-[11px] font-normal text-slate-400">
                          @{u.username}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 flex-wrap">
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
                          <span className="text-[10px] text-amber-300 font-semibold">
                            {isPrimary ? 'Main Owner' : 'Owner'}
                          </span>
                        )}
                        {u.status !== 'active' && (
                          <span className="text-[10px] font-bold uppercase text-rose-400">
                            · {u.status}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-400 truncate">
                        {u.email}
                      </div>
                      <div className="text-[10px] text-slate-500 font-mono-nums">
                        {u.lastDeviceLabel || 'Web'} · Active{' '}
                        {new Date(u.lastActiveAt || u.updatedAt).toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                  <AdminActionButton
                    variant="secondary"
                    onClick={() => openDetail(u)}
                    className="w-full"
                  >
                    <UserCog className="w-4 h-4 text-sky-400" />
                    Inspect & Edit User
                  </AdminActionButton>
                </AdminCard>
              );
            })}
          </div>

          {/* Desktop Structured User Table */}
          <AdminCard className="hidden md:block overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-white/10 text-[11px] uppercase tracking-wider text-slate-400 bg-[#091326]/70">
                    <th className="py-3 px-4 font-semibold">User</th>
                    <th className="py-3 px-4 font-semibold">Role & Badges</th>
                    <th className="py-3 px-4 font-semibold">Standing & Device</th>
                    <th className="py-3 px-4 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {filteredUsers.map((u) => {
                    const isOwnerAcc = isOwnerEmail(u.email) || u.role === 'owner';
                    const isPrimary = u.email.trim().toLowerCase() === PRIMARY_OWNER_EMAIL;
                    return (
                      <tr key={u.uid} className="hover:bg-white/[0.03] transition-colors">
                        <td className="py-3.5 px-4">
                          <button
                            type="button"
                            onClick={() => openDetail(u)}
                            className="min-h-[44px] rounded-[12px] flex items-center gap-3 text-left min-w-0 group active:scale-[0.97] transition-transform duration-200 ease-out"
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
                              <div className="text-xs font-bold text-white group-hover:text-sky-300 transition-colors flex items-center gap-1.5">
                                <span className="truncate">{u.displayName}</span>
                                <span className="text-[11px] font-normal text-slate-400">
                                  @{u.username}
                                </span>
                              </div>
                              <div className="text-[11px] text-slate-400 truncate">{u.email}</div>
                            </div>
                          </button>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-1.5 flex-wrap">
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
                              <span className="text-[10px] text-amber-300 font-semibold">
                                {isPrimary ? 'Main Owner' : 'Owner'}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-[11px]">
                          <div
                            className={`font-semibold uppercase ${
                              u.status === 'active' ? 'text-emerald-400' : 'text-rose-400'
                            }`}
                          >
                            {u.status}
                          </div>
                          <div className="text-slate-400 font-mono-nums">
                            {u.lastDeviceLabel || 'Web'} ·{' '}
                            {new Date(u.lastActiveAt || u.updatedAt).toLocaleDateString()}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <AdminActionButton variant="secondary" onClick={() => openDetail(u)}>
                            <UserCog className="w-4 h-4 text-sky-400" />
                            Inspect & Edit
                          </AdminActionButton>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </AdminCard>
        </>
      )}

      {/* Responsive User Detail Inspection Sheet / Drawer */}
      <AdminBottomSheet
        open={Boolean(selectedUser)}
        onClose={() => setSelectedUser(null)}
        desktopPlacement="right"
        maxWidthClass="sm:max-w-xl"
        zIndexClass="z-[85]"
      >
        {selectedUser && (
          <>
            <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                {selectedUser.photoURL ? (
                  <img
                    src={selectedUser.photoURL}
                    alt={selectedUser.displayName}
                    referrerPolicy="no-referrer"
                    className="w-11 h-11 rounded-full object-cover border border-white/20 shrink-0"
                  />
                ) : (
                  <div className="w-11 h-11 rounded-full bg-sky-500/20 flex items-center justify-center font-bold text-sky-300 shrink-0">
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
              <AdminActionButton
                variant="secondary"
                iconOnly
                onClick={() => setSelectedUser(null)}
                aria-label="Close user inspector"
              >
                <X className="w-4 h-4" />
              </AdminActionButton>
            </div>

            <div className="px-4 py-2.5 border-b border-white/10 overflow-x-auto shrink-0">
              <AdminSlidingTabs
                layoutId="adminUserDetailTab"
                value={detailTab}
                onChange={setDetailTab}
                items={[
                  { key: 'profile', label: 'Profile & Role' },
                  { key: 'security', label: 'Sessions' },
                  { key: 'content', label: 'AUs' },
                  { key: 'moderation', label: 'Moderation' },
                ]}
              />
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
                        className="w-full min-h-[44px] px-3 py-2 rounded-[12px] bg-slate-950/75 border border-sky-400/20 text-xs text-white outline-none focus:border-sky-400"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                        Username
                      </label>
                      <input
                        value={editUsername}
                        onChange={(e) => setEditUsername(e.target.value)}
                        className="w-full min-h-[44px] px-3 py-2 rounded-[12px] bg-slate-950/75 border border-sky-400/20 text-xs text-white outline-none focus:border-sky-400"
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
                      className="w-full min-h-[44px] px-3 py-2 rounded-[12px] bg-slate-950/75 border border-sky-400/20 text-xs text-white outline-none focus:border-sky-400"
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
                      className="w-full px-3 py-2.5 rounded-[12px] bg-slate-950/75 border border-sky-400/20 text-xs text-white outline-none focus:border-sky-400 resize-none"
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
                          (selectedUser.role === 'super_admin' && !isActorSuperAdmin) ||
                          (isStaffRole(selectedUser.role) && !isFullAdmin) ||
                          !ctx.can('manage_users')
                        }
                        value={editRole}
                        onChange={(e) => setEditRole(e.target.value as UserRole)}
                        className="w-full min-h-[44px] px-3 py-2 rounded-[12px] bg-slate-950/75 border border-sky-400/20 text-xs text-white outline-none disabled:opacity-50"
                      >
                        {CONFIGURABLE_ROLES.filter(
                          (r) =>
                            r.role !== 'owner' &&
                            (isActorSuperAdmin || r.role !== 'super_admin')
                        ).map((r) => (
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
                          className="w-full min-h-[44px] px-3 py-2 rounded-[12px] bg-slate-950/75 border border-sky-400/20 text-xs text-white outline-none focus:border-sky-400"
                        />
                      </div>
                    )}
                  </div>

                  {isFullAdmin && (
                    <div className="p-4 rounded-2xl bg-sky-500/5 border border-sky-500/20 space-y-3">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-sky-300">
                        Admin Staff Settings
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <AdminToggle
                          checked={editVerifiedAdminBadge}
                          onChange={setEditVerifiedAdminBadge}
                          label="Verified Admin"
                        />
                        <AdminToggle
                          checked={editModeratorBadge}
                          onChange={setEditModeratorBadge}
                          label="Moderator Badge"
                        />
                        {isActorOwner && (
                          <AdminToggle
                            checked={editOwnerBadge}
                            onChange={setEditOwnerBadge}
                            label="Owner Badge"
                          />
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
                            className="w-full min-h-[44px] px-3 py-2 rounded-[12px] bg-slate-950/75 border border-sky-400/20 text-xs text-white outline-none focus:border-sky-400"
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
                            className="w-full min-h-[44px] px-3 py-2 rounded-[12px] bg-slate-950/75 border border-sky-400/20 text-xs text-white outline-none focus:border-sky-400"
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
                            className="w-full min-h-[44px] px-3 py-2 rounded-[12px] bg-slate-950/75 border border-sky-400/20 text-xs text-white outline-none focus:border-sky-400"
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
                              className="w-11 h-11 rounded-[12px] bg-transparent border border-sky-400/20 cursor-pointer shrink-0"
                            />
                            <input
                              value={editStaffAccentColor}
                              onChange={(e) => setEditStaffAccentColor(e.target.value)}
                              maxLength={7}
                              className="flex-1 min-h-[44px] px-3 py-2 rounded-[12px] bg-slate-950/75 border border-sky-400/20 text-xs text-white outline-none focus:border-sky-400 font-mono"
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
                          className="w-full min-h-[44px] px-3 py-2 rounded-[12px] bg-slate-950/75 border border-sky-400/20 text-xs text-white outline-none focus:border-sky-400"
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
                          className="w-full px-3 py-2 rounded-[12px] bg-slate-950/75 border border-sky-400/20 text-xs text-white outline-none focus:border-sky-400 resize-none"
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
                          className="w-full min-h-[44px] px-3 py-2 rounded-[12px] bg-slate-950/75 border border-sky-400/20 text-xs text-white outline-none focus:border-sky-400"
                        />
                      </div>
                    </div>
                  )}

                  {(isOwnerEmail(selectedUser.email) || selectedUser.role === 'owner') &&
                    !isActorOwner && (
                      <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-400/30 text-xs text-amber-200">
                        Studio Owner accounts are protected and can only be edited by a Studio Owner.
                      </div>
                    )}

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-2">
                    <AdminActionButton
                      variant="secondary"
                      onClick={() => ctx.onViewProfile?.(selectedUser.uid)}
                    >
                      Open Public Profile
                    </AdminActionButton>
                    <AdminActionButton
                      type="submit"
                      variant="primary"
                      loading={savingDetail}
                      success={saveDetailPulse.success}
                      disabled={
                        ((isOwnerEmail(selectedUser.email) || selectedUser.role === 'owner') &&
                          !isActorOwner) ||
                        (isStaffRole(selectedUser.role) && !isFullAdmin)
                      }
                    >
                      {savingDetail ? 'Saving...' : 'Save Profile & Role'}
                    </AdminActionButton>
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

                  <div className="flex flex-col sm:flex-row flex-wrap gap-2.5">
                    {ctx.can('reset_passwords') && (
                      <AdminActionButton
                        variant="secondary"
                        onClick={() => handlePasswordReset(selectedUser)}
                      >
                        <KeyRound className="w-4 h-4 text-sky-400" />
                        Send Password Reset Email
                      </AdminActionButton>
                    )}
                    <AdminActionButton
                      variant="danger"
                      onClick={() => handleForceLogout(selectedUser)}
                    >
                      <LogOut className="w-4 h-4" />
                      Force Logout All Devices
                    </AdminActionButton>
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
                          className="p-3 rounded-xl bg-white/[0.03] border border-white/10 text-[11px] flex items-center justify-between gap-2"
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
                        className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-white truncate">{au.title}</div>
                          <div className="text-[11px] text-slate-400">
                            {au.category} · {au.viewsCount} views · {au.likesCount} likes ·{' '}
                            {au.moderationStatus}
                          </div>
                        </div>
                        <AdminActionButton
                          variant="secondary"
                          onClick={() => ctx.onOpenAuReader?.(au)}
                          className="shrink-0"
                        >
                          <BookOpen className="w-4 h-4 text-sky-400" />
                          Open
                        </AdminActionButton>
                      </div>
                    ))}
                  {ctx.publishedAus.filter((au) => au.authorId === selectedUser.uid).length ===
                    0 && (
                    <AdminEmptyState
                      Icon={BookOpen}
                      title="No published AUs"
                      description="This creator has not published any AUs online yet."
                    />
                  )}
                </div>
              )}

              {detailTab === 'moderation' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <AdminActionButton
                      variant="primary"
                      onClick={() => handleToggleVerify(selectedUser)}
                    >
                      <BadgeCheck className="w-4 h-4" />
                      {selectedUser.verifiedCreator ? 'Remove Verified Badge' : 'Verify Creator'}
                    </AdminActionButton>
                    <AdminActionButton
                      variant="secondary"
                      onClick={() => handleIssueWarning(selectedUser)}
                    >
                      <ShieldAlert className="w-4 h-4 text-amber-300" />
                      Issue Warning
                    </AdminActionButton>

                    {!isOwnerEmail(selectedUser.email) &&
                      selectedUser.role !== 'owner' &&
                      (!isStaffRole(selectedUser.role) || isFullAdmin) && (
                        <>
                          {selectedUser.status !== 'suspended' && ctx.can('suspend_users') && (
                            <AdminActionButton
                              variant="secondary"
                              onClick={() => handleSetStatus(selectedUser, 'suspended')}
                            >
                              Suspend Account
                            </AdminActionButton>
                          )}
                          {selectedUser.status !== 'banned' && ctx.can('ban_users') && (
                            <AdminActionButton
                              variant="danger"
                              onClick={() => handleSetStatus(selectedUser, 'banned')}
                            >
                              <Ban className="w-4 h-4" /> Ban Account
                            </AdminActionButton>
                          )}
                          {selectedUser.status !== 'disabled' && isFullAdmin && (
                            <AdminActionButton
                              variant="secondary"
                              onClick={() => handleSetStatus(selectedUser, 'disabled')}
                            >
                              Disable Account
                            </AdminActionButton>
                          )}
                          {selectedUser.status !== 'deleted' && isFullAdmin && (
                            <AdminActionButton
                              variant="danger"
                              onClick={() => handleSetStatus(selectedUser, 'deleted')}
                            >
                              <Trash2 className="w-4 h-4" /> Soft Delete Account
                            </AdminActionButton>
                          )}
                          {selectedUser.status !== 'active' &&
                            (ctx.can('ban_users') || ctx.can('suspend_users') || isFullAdmin) && (
                              <AdminActionButton
                                variant="primary"
                                onClick={() => handleSetStatus(selectedUser, 'active')}
                                className="sm:col-span-2"
                              >
                                <CheckCircle2 className="w-4 h-4" /> Restore Account to Active
                              </AdminActionButton>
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
                          className="p-3 rounded-xl bg-amber-500/10 border border-amber-400/25 text-xs"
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
                          className="p-3 rounded-xl bg-rose-500/10 border border-rose-400/25 text-xs"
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
          </>
        )}
      </AdminBottomSheet>
    </div>
  );
}
