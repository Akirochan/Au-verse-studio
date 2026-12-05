import React, { useEffect, useMemo, useState } from 'react';
import { sendPasswordResetEmail } from 'firebase/auth';
import {
  AlertTriangle,
  BadgeCheck,
  Ban,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Clock,
  ImagePlus,
  KeyRound,
  Laptop,
  LogOut,
  MailWarning,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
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
  deriveDefaultUsername,
  isOwnerEmail,
  LoginEventRecord,
  PRIMARY_OWNER_EMAIL,
  removeAdminInvite,
  subscribeRecentLoginEvents,
  subscribeUserLoginEvents,
  subscribeUsersAdmin,
  syncAuthUsersToFirestore,
} from '../../lib/firestoreSync';
import {
  adminUpdateUser,
  createUserNotification,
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
  AdminUserSeedProfile,
  CONFIGURABLE_ROLES,
  DEFAULT_PROFILE_EFFECT,
  formatRoleLabel,
  isFullAdminRole,
  isStaffRole,
  ProfileEffectSettings,
  sanitizeProfileEffectPayload,
  UserRole,
} from '../../types/moderation';
import { AdminWorkspaceContext } from './adminTypes';
import { ProfileEffectControls } from '../ProfileEffectControls';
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

type DirectoryFilterKey =
  | 'all'
  | 'google'
  | 'password'
  | 'unverified'
  | 'banned'
  | 'staff';

function formatShortDate(iso?: string): string {
  if (!iso) return 'N/A';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'N/A';
  return d.toLocaleDateString();
}

function formatDateTime(iso?: string): string {
  if (!iso) return 'Never';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Never';
  return d.toLocaleString();
}

function ProviderBadge({ provider }: { provider?: 'google' | 'password' }) {
  const isGoogle = provider === 'google';
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold border ${
        isGoogle
          ? 'bg-sky-500/15 text-sky-300 border-sky-400/30'
          : 'bg-slate-700/40 text-slate-300 border-white/15'
      }`}
    >
      {isGoogle ? 'Google' : 'Email'}
    </span>
  );
}

function MethodBadge({ method }: { method: LoginEventRecord['method'] }) {
  if (method === 'google') {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-semibold bg-sky-500/15 text-sky-300 border border-sky-400/30">
        Google
      </span>
    );
  }
  if (method === 'signup') {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-400/30">
        Sign up
      </span>
    );
  }
  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-semibold bg-slate-700/40 text-slate-300 border border-white/15">
      Email
    </span>
  );
}

function formatFirestoreListenerError(err: unknown): {
  isPermission: boolean;
  message: string;
} {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code)
      : '';
  const rawMessage = err instanceof Error ? err.message : String(err || 'Unknown error');
  const isPermission =
    code.includes('permission-denied') ||
    rawMessage.toLowerCase().includes('missing or insufficient permissions');
  if (isPermission) {
    return {
      isPermission: true,
      message:
        'Permission denied by Firestore security rules. Make sure your account is verified staff and the updated Firestore rules are published.',
    };
  }
  return {
    isPermission: false,
    message: getFriendlyProfileErrorMessage(err) || rawMessage,
  };
}

export function AdminUsersTab({ ctx }: { ctx: AdminWorkspaceContext }) {
  const { pushToast } = useStudioStore();
  const [subView, setSubView] = useState<'directory' | 'recent_signins'>('directory');

  // Live users listener + pagination state
  const [pageSize, setPageSize] = useState(25);
  const [listenerKey, setListenerKey] = useState(0);
  const [liveUsers, setLiveUsers] = useState<AdminUserRecord[]>(ctx.users);
  const [usersLoading, setUsersLoading] = useState(true);
  const [usersError, setUsersError] = useState<{ isPermission: boolean; message: string } | null>(
    null
  );
  const [hasMore, setHasMore] = useState(false);
  const [totalCount, setTotalCount] = useState<number | null>(null);
  const [joinedTodayCount, setJoinedTodayCount] = useState<number | null>(null);

  // Recent sign-ins (all users) live listener state
  const [recentEvents, setRecentEvents] = useState<LoginEventRecord[]>([]);
  const [recentEventsLoading, setRecentEventsLoading] = useState(false);
  const [recentEventsError, setRecentEventsError] = useState<string | null>(null);
  const [eventsSearch, setEventsSearch] = useState('');

  // Filters
  const [search, setSearch] = useState('');
  const [quickFilter, setQuickFilter] = useState<DirectoryFilterKey>('all');
  const [roleFilter, setRoleFilter] = useState<string>('all');

  // Owner-only Firebase Auth backfill state
  const [syncingAuthUsers, setSyncingAuthUsers] = useState(false);
  const [authSyncError, setAuthSyncError] = useState<string | null>(null);

  const isFullAdmin = isFullAdminRole(ctx.userRole);
  const isActorOwner = isOwnerEmail(ctx.authUser.email) || ctx.userRole === 'owner';
  const isActorSuperAdmin = isActorOwner || ctx.userRole === 'super_admin';
  const canManageAdmins = isActorSuperAdmin && ctx.can('manage_admins');
  const canInviteStaff =
    canManageAdmins ||
    (isFullAdmin && (ctx.can('manage_moderators') || ctx.can('manage_users')));

  // Staff invite state
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<AdminInviteRecord['role']>(() =>
    isActorSuperAdmin ? 'admin' : 'moderator'
  );
  const [addingInvite, setAddingInvite] = useState(false);
  const invitePulse = useSuccessPulse();

  // Detail drawer state
  const [selectedUser, setSelectedUser] = useState<AdminUserRecord | null>(null);
  const [detailTab, setDetailTab] = useState<'profile' | 'security' | 'content' | 'moderation'>(
    'profile'
  );
  const [userLoginEvents, setUserLoginEvents] = useState<LoginEventRecord[]>([]);
  const [userLoginEventsLoading, setUserLoginEventsLoading] = useState(false);
  const [userLoginEventsError, setUserLoginEventsError] = useState<string | null>(null);

  // Live users onSnapshot subscription ordered by createdAt desc
  useEffect(() => {
    setUsersError(null);
    setUsersLoading(true);
    const unsub = subscribeUsersAdmin({
      pageSize,
      onData: ({ users, hasMore: nextHasMore, totalCount: nextTotal, joinedTodayCount: nextToday }) => {
        setLiveUsers(users);
        setHasMore(nextHasMore);
        if (nextTotal !== null) {
          setTotalCount(nextTotal);
        }
        if (nextToday !== null) {
          setJoinedTodayCount(nextToday);
        }
        setUsersLoading(false);
        setUsersError(null);
      },
      onError: (err) => {
        const parsed = formatFirestoreListenerError(err);
        setUsersError(parsed);
        setUsersLoading(false);
      },
    });
    return () => unsub();
  }, [pageSize, listenerKey]);

  // Live subscription to recent sign-ins across all users (merged into Users Directory + Recent Sign-Ins tab)
  useEffect(() => {
    setRecentEventsLoading(true);
    setRecentEventsError(null);
    const unsub = subscribeRecentLoginEvents({
      maxEvents: 250,
      onData: (events) => {
        setRecentEvents(events);
        setRecentEventsLoading(false);
        setRecentEventsError(null);
      },
      onError: (err) => {
        setRecentEventsError(formatFirestoreListenerError(err).message);
        setRecentEventsLoading(false);
      },
    });
    return () => unsub();
  }, [listenerKey]);

  const mergedUsers = useMemo<(AdminUserRecord & { fromLoginLogOnly?: boolean })[]>(() => {
    const byUid = new Map<string, AdminUserRecord & { fromLoginLogOnly?: boolean }>();

    // 1. Seed from ctx.users so docs missing createdAt (excluded by orderBy) still appear
    for (const u of ctx.users) {
      if (u?.uid) byUid.set(u.uid, u);
    }

    // 2. Overlay live onSnapshot users
    for (const u of liveUsers) {
      if (u?.uid) byUid.set(u.uid, { ...u, fromLoginLogOnly: false });
    }

    // 3. Group login_events by uid and merge/enrich even unverified accounts
    const eventsByUid = new Map<string, LoginEventRecord[]>();
    for (const ev of recentEvents) {
      if (!ev.uid) continue;
      const list = eventsByUid.get(ev.uid);
      if (list) list.push(ev);
      else eventsByUid.set(ev.uid, [ev]);
    }

    for (const [uid, events] of eventsByUid.entries()) {
      const sortedDesc = [...events].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
      const latestEv = sortedDesc[0];
      const earliestEv = sortedDesc[sortedDesc.length - 1];
      const hasGoogle = sortedDesc.some((e) => e.method === 'google');
      const existing = byUid.get(uid);

      if (existing) {
        const existingLastMs = existing.lastLoginAt
          ? new Date(existing.lastLoginAt).getTime()
          : 0;
        const latestEvMs = new Date(latestEv.createdAt).getTime();
        const fresherLogin = Number.isFinite(latestEvMs) && latestEvMs > existingLastMs;
        byUid.set(uid, {
          ...existing,
          authProvider: existing.authProvider || (hasGoogle ? 'google' : 'password'),
          emailVerified:
            existing.emailVerified !== undefined
              ? existing.emailVerified
              : latestEv.emailVerified,
          lastLoginAt: fresherLogin ? latestEv.createdAt : existing.lastLoginAt,
          lastActiveAt: fresherLogin ? latestEv.createdAt : existing.lastActiveAt,
          lastDeviceLabel: fresherLogin
            ? latestEv.deviceLabel
            : existing.lastDeviceLabel || latestEv.deviceLabel,
          loginHistory:
            existing.loginHistory && existing.loginHistory.length > 0
              ? existing.loginHistory
              : sortedDesc.slice(0, 20).map((e) => ({
                  time: e.createdAt,
                  method: e.method,
                  device: e.deviceLabel,
                })),
        });
      } else {
        const cleanEmail = (latestEv.email || '').trim();
        const cleanName =
          (latestEv.displayName || cleanEmail.split('@')[0] || 'AU Creator').trim() || 'AU Creator';
        const role: UserRole = isOwnerEmail(cleanEmail) ? 'owner' : 'creator';
        byUid.set(uid, {
          uid,
          displayName: cleanName,
          username: deriveDefaultUsername(cleanName, cleanEmail),
          email: cleanEmail,
          role,
          verifiedCreator: isOwnerEmail(cleanEmail),
          status: 'active',
          authProvider: hasGoogle ? 'google' : 'password',
          emailVerified: Boolean(latestEv.emailVerified),
          lastLoginAt: latestEv.createdAt,
          lastActiveAt: latestEv.createdAt,
          lastDeviceLabel: latestEv.deviceLabel,
          loginHistory: sortedDesc.slice(0, 20).map((e) => ({
            time: e.createdAt,
            method: e.method,
            device: e.deviceLabel,
          })),
          fromLoginLogOnly: true,
          createdAt: earliestEv.createdAt,
          updatedAt: latestEv.createdAt,
        });
      }
    }

    return Array.from(byUid.values()).sort((a, b) => {
      const aTime = new Date(a.createdAt).getTime() || 0;
      const bTime = new Date(b.createdAt).getTime() || 0;
      if (bTime !== aTime) return bTime - aTime;
      const aLast = new Date(a.lastLoginAt || a.updatedAt).getTime() || 0;
      const bLast = new Date(b.lastLoginAt || b.updatedAt).getTime() || 0;
      return bLast - aLast;
    });
  }, [ctx.users, liveUsers, recentEvents]);

  // Keep selected user fresh when merged directory updates
  useEffect(() => {
    if (!selectedUser) return;
    const latest = mergedUsers.find((u) => u.uid === selectedUser.uid);
    if (latest && latest !== selectedUser) {
      setSelectedUser(latest);
    }
  }, [mergedUsers, selectedUser]);

  // Live subscription to selected user's last 50 login_events
  useEffect(() => {
    if (!selectedUser) {
      setUserLoginEvents([]);
      setUserLoginEventsError(null);
      return;
    }
    setUserLoginEventsLoading(true);
    setUserLoginEventsError(null);
    const unsub = subscribeUserLoginEvents(selectedUser.uid, {
      maxEvents: 50,
      onData: (events) => {
        setUserLoginEvents(events);
        setUserLoginEventsLoading(false);
        setUserLoginEventsError(null);
      },
      onError: (err) => {
        setUserLoginEventsError(formatFirestoreListenerError(err).message);
        setUserLoginEventsLoading(false);
      },
    });
    return () => unsub();
  }, [selectedUser?.uid]);

  // Editable detail fields
  const [editName, setEditName] = useState('');
  const [editUsername, setEditUsername] = useState('');
  const [editBio, setEditBio] = useState('');
  const [editPhoto, setEditPhoto] = useState('');
  const [editBannerUrl, setEditBannerUrl] = useState('');
  const [editBannerPosition, setEditBannerPosition] = useState('50% 50%');
  const [editProfileEffect, setEditProfileEffect] = useState<ProfileEffectSettings>({
    ...DEFAULT_PROFILE_EFFECT,
  });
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
    setEditBannerUrl(u.bannerUrl || '');
    setEditBannerPosition(u.bannerPosition || '50% 50%');
    setEditProfileEffect(
      u.profileEffect
        ? sanitizeProfileEffectPayload(u.profileEffect)
        : { ...DEFAULT_PROFILE_EFFECT }
    );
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

  const toUserSeed = (u: AdminUserRecord): AdminUserSeedProfile => ({
    displayName: u.displayName,
    username: u.username,
    email: u.email,
    photoURL: u.photoURL,
    authProvider: u.authProvider,
    emailVerified: u.emailVerified,
    lastLoginAt: u.lastLoginAt,
    lastDeviceLabel: u.lastDeviceLabel,
    loginHistory: u.loginHistory,
    role: u.role,
    status: u.status,
  });

  const openUserFromEvent = (ev: LoginEventRecord) => {
    const existing = mergedUsers.find((u) => u.uid === ev.uid);
    if (existing) {
      openDetail(existing);
      return;
    }
    const cleanEmail = (ev.email || '').trim();
    const cleanName =
      (ev.displayName || cleanEmail.split('@')[0] || 'AU Creator').trim() || 'AU Creator';
    openDetail({
      uid: ev.uid,
      displayName: cleanName,
      username: deriveDefaultUsername(cleanName, cleanEmail),
      email: cleanEmail,
      role: isOwnerEmail(cleanEmail) ? 'owner' : 'creator',
      verifiedCreator: isOwnerEmail(cleanEmail),
      status: 'active',
      authProvider: ev.method === 'google' ? 'google' : 'password',
      emailVerified: Boolean(ev.emailVerified),
      lastLoginAt: ev.createdAt,
      lastActiveAt: ev.createdAt,
      lastDeviceLabel: ev.deviceLabel,
      loginHistory: [
        {
          time: ev.createdAt,
          method: ev.method,
          device: ev.deviceLabel,
        },
      ],
      fromLoginLogOnly: true,
      createdAt: ev.createdAt,
      updatedAt: ev.createdAt,
    });
  };

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return mergedUsers.filter((u) => {
      if (quickFilter === 'google' && u.authProvider !== 'google') return false;
      if (quickFilter === 'password' && u.authProvider === 'google') return false;
      if (quickFilter === 'unverified' && u.emailVerified !== false) return false;
      if (quickFilter === 'banned' && u.status !== 'banned') return false;
      if (quickFilter === 'staff' && !isStaffRole(u.role)) return false;

      if (roleFilter === 'staff_only') {
        if (!isStaffRole(u.role)) return false;
      } else if (roleFilter !== 'all' && u.role !== roleFilter) {
        return false;
      }

      if (!q) return true;
      return (
        u.displayName.toLowerCase().includes(q) ||
        u.username.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.uid.toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q)
      );
    });
  }, [mergedUsers, search, quickFilter, roleFilter]);

  const filteredRecentEvents = useMemo(() => {
    const q = eventsSearch.trim().toLowerCase();
    if (!q) return recentEvents;
    return recentEvents.filter(
      (ev) =>
        ev.displayName.toLowerCase().includes(q) ||
        ev.email.toLowerCase().includes(q) ||
        ev.uid.toLowerCase().includes(q) ||
        ev.deviceLabel.toLowerCase().includes(q)
    );
  }, [recentEvents, eventsSearch]);

  const filterCounts = useMemo(
    () => ({
      all: mergedUsers.length,
      google: mergedUsers.filter((u) => u.authProvider === 'google').length,
      password: mergedUsers.filter((u) => u.authProvider !== 'google').length,
      unverified: mergedUsers.filter((u) => u.emailVerified === false).length,
      banned: mergedUsers.filter((u) => u.status === 'banned').length,
      staff: mergedUsers.filter((u) => isStaffRole(u.role)).length,
    }),
    [mergedUsers]
  );

  const computedTotalCount = useMemo(
    () => Math.max(totalCount ?? 0, mergedUsers.length),
    [totalCount, mergedUsers.length]
  );

  const computedJoinedToday = useMemo(() => {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const mergedToday = mergedUsers.filter(
      (u) => new Date(u.createdAt).getTime() >= startOfToday.getTime()
    ).length;
    return Math.max(joinedTodayCount ?? 0, mergedToday);
  }, [joinedTodayCount, mergedUsers]);

  const handleSyncFromFirebaseAuth = async () => {
    if (!isActorOwner || syncingAuthUsers) return;
    setSyncingAuthUsers(true);
    setAuthSyncError(null);
    try {
      const res = await syncAuthUsersToFirestore();
      await writeAuditLog({
        actorId: ctx.authUser.uid,
        actorName: ctx.authUser.displayName || 'Owner',
        actorRole: ctx.userRole,
        action: 'sync_auth_users',
        targetType: 'user',
        targetId: 'firestore_user_backfill',
        targetLabel: 'Sign-in Log & Profile Backfill',
        reason: `Scanned ${res.scanned} accounts: created ${res.created}, skipped ${res.skipped}.`,
      }).catch(() => undefined);
      pushToast({
        type: 'success',
        title: 'User directory sync complete',
        message: `Scanned ${res.scanned} accounts from sign-in logs & profiles: created ${res.created} missing records, skipped ${res.skipped} existing.`,
      });
      setListenerKey((k) => k + 1);
      await ctx.refreshAll();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to sync user records.';
      console.error('[AdminUsersTab] Sync user records failed:', err);
      setAuthSyncError(message);
      pushToast({
        type: 'error',
        title: 'User sync failed',
        message,
      });
    } finally {
      setSyncingAuthUsers(false);
    }
  };

  const handleAddInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;
    if (
      !canInviteStaff ||
      ((inviteRole === 'super_admin' || inviteRole === 'admin') && !isActorSuperAdmin)
    ) {
      pushToast({
        type: 'error',
        title: 'Insufficient privileges',
        message: 'Only Studio Owners and Super Admins can assign Admin or Super Admin roles.',
      });
      return;
    }
    setAddingInvite(true);
    try {
      const res = await addOrPromoteAdminByEmail({
        email: inviteEmail,
        invitedBy: ctx.authUser.displayName || 'arce',
        actorId: ctx.authUser.uid,
        actorPhotoUrl: ctx.authUser.photoURL || undefined,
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
          res.status === 'already_owner'
            ? 'Email is already a Studio Owner'
            : 'Role invitation sent',
        message:
          res.status === 'invited'
            ? res.uid
              ? `Sent a ${formatRoleLabel(inviteRole)} invite to ${inviteEmail.trim()}. They can accept or decline it in their notifications.`
              : `They will receive an accept/decline ${formatRoleLabel(inviteRole)} invite upon sign-in.`
            : undefined,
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

  const canActorEditUser = (target: AdminUserRecord): boolean => {
    const targetOwner = isOwnerEmail(target.email) || target.role === 'owner';
    if (targetOwner) return isActorOwner;
    if (target.uid === ctx.authUser.uid) return isFullAdmin;
    if (target.role === 'super_admin' || target.role === 'admin') return isActorSuperAdmin;
    if (isStaffRole(target.role)) return isFullAdmin;
    return isFullAdmin || ctx.can('manage_verification_requests');
  };

  const canActorChangeRoleOf = (target: AdminUserRecord): boolean => {
    const targetOwner = isOwnerEmail(target.email) || target.role === 'owner';
    if (targetOwner) return false;
    if (isActorSuperAdmin) return ctx.can('manage_users') || isActorOwner;
    if (isFullAdmin) {
      return (
        ctx.can('manage_users') &&
        target.role !== 'super_admin' &&
        target.role !== 'admin'
      );
    }
    return (
      ctx.can('manage_verification_requests') &&
      (target.role === 'creator' ||
        target.role === 'verified_creator' ||
        target.role === 'user' ||
        target.role === 'reader')
    );
  };

  const canActorAssignRole = (candidateRole: UserRole): boolean => {
    if (candidateRole === 'owner') return false;
    if (isActorSuperAdmin) return true;
    if (isFullAdmin) {
      return candidateRole !== 'super_admin' && candidateRole !== 'admin';
    }
    return candidateRole === 'creator' || candidateRole === 'verified_creator';
  };

  const handleSaveUserDetail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser) return;
    const isTargetOwner = isOwnerEmail(selectedUser.email) || selectedUser.role === 'owner';
    const isTargetHighAdmin =
      selectedUser.role === 'super_admin' || selectedUser.role === 'admin';
    const isTargetSelf = selectedUser.uid === ctx.authUser.uid;
    const isTargetStaff = isStaffRole(selectedUser.role);
    if (isTargetOwner && !isActorOwner) {
      pushToast({
        type: 'error',
        title: 'Protected Owner Account',
        message: 'Only Studio Owners can edit Studio Owner profiles.',
      });
      return;
    }
    if (isTargetHighAdmin && !isActorSuperAdmin && !isTargetSelf) {
      pushToast({
        type: 'error',
        title: 'Super Admin Clearance Required',
        message: 'Only Studio Owners or Super Admins can edit Admin or Super Admin accounts.',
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

    const roleChanged = canActorChangeRoleOf(selectedUser) && editRole !== selectedUser.role;
    if (roleChanged && !canActorAssignRole(editRole)) {
      pushToast({
        type: 'error',
        title: 'Insufficient Role Clearance',
        message: `Your role cannot assign ${formatRoleLabel(editRole)}.`,
      });
      return;
    }

    setSavingDetail(true);
    try {
      const nextVerifiedCreator = roleChanged
        ? editRole === 'verified_creator' || isStaffRole(editRole)
        : selectedUser.verifiedCreator;

      const seed = toUserSeed(selectedUser);

      if (!isFullAdmin) {
        if (!roleChanged) {
          pushToast({
            type: 'info',
            title: 'No editable role changes',
            message: 'Use the Moderation tab to verify creators or manage account standing.',
          });
          setSavingDetail(false);
          return;
        }
        await adminUpdateUser(
          selectedUser.uid,
          {
            role: editRole,
            verifiedCreator: nextVerifiedCreator,
          },
          seed
        );
      } else {
        const cleanAccent = editStaffAccentColor.trim();
        const staffPatch = {
          staffStatus: editStaffStatus.trim().slice(0, 80),
          verifiedAdminBadge: editVerifiedAdminBadge,
          moderatorBadge: editModeratorBadge,
          roleBadge: editRoleBadge.trim().slice(0, 40),
          ...( /^#[0-9A-Fa-f]{6}$/.test(cleanAccent)
            ? { staffAccentColor: cleanAccent }
            : {}),
          staffDepartment: editStaffDepartment.trim().slice(0, 80),
          staffRoleTitle: editStaffRoleTitle.trim().slice(0, 80),
          staffDescription: editStaffDescription.trim().slice(0, 400),
          staffSignature: editStaffSignature.trim().slice(0, 160),
          customAdminBanner: editCustomAdminBanner.trim().slice(0, 240000),
          ...(isActorOwner ? { ownerBadge: editOwnerBadge } : {}),
        };

        const trimmedPhoto = editPhoto.trim().slice(0, 240000);
        const photoChanged = trimmedPhoto !== (selectedUser.photoURL || '');
        const trimmedBanner = editBannerUrl.trim().slice(0, 240000);
        const normalizedBannerPos = /^\d{1,3}% \d{1,3}%$/.test(editBannerPosition.trim())
          ? editBannerPosition.trim()
          : '50% 50%';
        const sanitizedEffect = sanitizeProfileEffectPayload(editProfileEffect);

        await adminUpdateUser(
          selectedUser.uid,
          {
            displayName: editName.trim().slice(0, 100) || selectedUser.displayName,
            username: editUsername.trim().toLowerCase().slice(0, 64) || selectedUser.username,
            bio: editBio.slice(0, 600),
            bannerUrl: trimmedBanner,
            bannerPosition: normalizedBannerPos,
            profileEffect: sanitizedEffect,
            ...(photoChanged ? { photoURL: trimmedPhoto } : {}),
            ...(roleChanged ? { role: editRole, verifiedCreator: nextVerifiedCreator } : {}),
            ...staffPatch,
          },
          seed
        );
      }

      if (roleChanged) {
        const nextRoleLabel = formatRoleLabel(editRole);
        const prevRoleLabel = formatRoleLabel(selectedUser.role);
        await createUserNotification({
          userId: selectedUser.uid,
          type: 'role_update',
          actorId: ctx.authUser.uid,
          actorName: ctx.authUser.displayName || 'AUVERSE Staff',
          actorPhotoUrl: ctx.authUser.photoURL || undefined,
          title: `Role updated to ${nextRoleLabel}`,
          message: `${ctx.authUser.displayName || 'An administrator'} updated your account role from ${prevRoleLabel} to ${nextRoleLabel}.`,
          targetType: 'profile',
          targetId: selectedUser.uid,
        }).catch(() => undefined);
      }

      await writeAuditLog({
        actorId: ctx.authUser.uid,
        actorName: ctx.authUser.displayName || 'Staff',
        actorRole: ctx.userRole,
        action: 'update_user_profile',
        targetType: 'user',
        targetId: selectedUser.uid,
        targetLabel: selectedUser.displayName,
        reason: roleChanged
          ? `Updated profile & changed role to ${editRole}`
          : 'Updated user profile, banner, & effects via Admin Console',
      });
      pushToast({
        type: 'success',
        title: roleChanged
          ? `Profile updated & ${formatRoleLabel(editRole)} notification sent`
          : 'User profile updated',
      });
      saveDetailPulse.triggerSuccess();
      await ctx.refreshAll();
      setSelectedUser((prev) =>
        prev
          ? {
              ...prev,
              displayName: isFullAdmin ? editName.trim() || prev.displayName : prev.displayName,
              username: isFullAdmin ? editUsername.trim() || prev.username : prev.username,
              bio: isFullAdmin ? editBio : prev.bio,
              photoURL:
                isFullAdmin && editPhoto.trim() !== (prev.photoURL || '')
                  ? editPhoto.trim() || undefined
                  : prev.photoURL,
              bannerUrl: isFullAdmin ? editBannerUrl.trim() || undefined : prev.bannerUrl,
              bannerPosition: isFullAdmin ? editBannerPosition.trim() || '50% 50%' : prev.bannerPosition,
              profileEffect: isFullAdmin
                ? sanitizeProfileEffectPayload(editProfileEffect)
                : prev.profileEffect,
              role: roleChanged ? editRole : prev.role,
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
        const seed = toUserSeed(user);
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
            seedProfile: seed,
          });
        } else if (status === 'active') {
          const activeUserBans = ctx.bans.filter((b) => b.userId === user.uid && b.active);
          if (activeUserBans.length > 0) {
            for (const b of activeUserBans) {
              await revokeBan(b.id, user.uid);
            }
          }
          await adminUpdateUser(
            user.uid,
            {
              status: 'active',
              suspendedUntil: null,
              banType: null,
              banReason: null,
              publishingRestricted: false,
              commentingRestricted: false,
            },
            seed
          );
        } else {
          await adminUpdateUser(user.uid, { status }, seed);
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
        setSelectedUser((prev) =>
          prev && prev.uid === user.uid ? { ...prev, status, fromLoginLogOnly: false } : prev
        );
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
        await adminUpdateUser(
          user.uid,
          {
            verifiedCreator: next,
            ...(nextRole !== user.role ? { role: nextRole } : {}),
          },
          toUserSeed(user)
        );
        await createUserNotification({
          userId: user.uid,
          type: 'verification',
          actorId: ctx.authUser.uid,
          actorName: ctx.authUser.displayName || 'AUVERSE Staff',
          actorPhotoUrl: ctx.authUser.photoURL || undefined,
          title: next ? 'Creator verification granted!' : 'Verified Creator badge updated',
          message: next
            ? `${ctx.authUser.displayName || 'Staff'} granted you the Verified Creator badge. ${reason}`
            : `Your Verified Creator status was updated by staff. ${reason}`,
          targetType: 'profile',
          targetId: user.uid,
        }).catch(() => undefined);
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
        pushToast({ type: 'success', title: next ? 'Creator verified & notified' : 'Verification removed' });
        await ctx.refreshAll();
        setSelectedUser((prev) =>
          prev && prev.uid === user.uid
            ? { ...prev, verifiedCreator: next, role: nextRole, fromLoginLogOnly: false }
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
        await forceLogoutUser(user.uid, toUserSeed(user));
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

  return (
    <div className="space-y-5">
      {/* Top Sub-View Switcher, Live Counters, and Owner Backfill Action */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <AdminSlidingTabs
          layoutId="adminUsersSubView"
          value={subView}
          onChange={setSubView}
          items={[
            {
              key: 'directory',
              label: 'Users Directory',
              Icon: Users,
              badge: computedTotalCount,
            },
            {
              key: 'recent_signins',
              label: 'Recent sign-ins',
              Icon: Clock,
              badge: recentEvents.length > 0 ? recentEvents.length : undefined,
            },
          ]}
        />

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-2 px-3 py-2 rounded-[12px] bg-[#0C172E]/90 border border-sky-400/20 text-xs">
            <Users className="w-3.5 h-3.5 text-sky-400 shrink-0" />
            <span className="text-slate-400">Total:</span>
            <span className="font-bold text-white font-mono-nums">
              {computedTotalCount}
            </span>
          </div>

          <div className="inline-flex items-center gap-2 px-3 py-2 rounded-[12px] bg-[#0C172E]/90 border border-emerald-400/25 text-xs">
            <CalendarClock className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span className="text-slate-400">Joined today:</span>
            <span className="font-bold text-emerald-300 font-mono-nums">
              {computedJoinedToday}
            </span>
          </div>

          {isActorOwner && (
            <AdminActionButton
              variant="secondary"
              loading={syncingAuthUsers}
              onClick={handleSyncFromFirebaseAuth}
              title="Backfill missing Firestore user documents from sign-in logs and public profiles"
            >
              {!syncingAuthUsers && <RefreshCw className="w-4 h-4 text-sky-400 shrink-0" />}
              {syncingAuthUsers ? 'Syncing Users...' : 'Sync Missing Users'}
            </AdminActionButton>
          )}
        </div>
      </div>

      {authSyncError && (
        <div className="p-3.5 rounded-[14px] bg-rose-500/10 border border-rose-400/35 text-xs text-rose-200 flex items-start justify-between gap-3">
          <div className="space-y-0.5">
            <div className="font-semibold text-rose-100">Firebase Authentication Sync Failed</div>
            <div className="text-rose-200/90 leading-relaxed">{authSyncError}</div>
          </div>
          <button
            type="button"
            onClick={() => setAuthSyncError(null)}
            className="text-rose-300 hover:text-white shrink-0 px-1.5 py-0.5 rounded"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Staff Invite Bar (Owner / Super Admin / Admin for Mod Roles) */}
      {canInviteStaff && subView === 'directory' && (
        <AdminCard className="p-4 sm:p-5 space-y-3">
          <form onSubmit={handleAddInvite} className="space-y-3">
            <div>
              <h3 className="text-sm font-bold font-display text-white flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-sky-400" />
                Add or Promote Staff by Email
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                {isActorSuperAdmin
                  ? 'Assign Administrator, Super Admin, Moderator, Content Moderator, or Community Manager privileges and notify them.'
                  : 'Invite or promote Moderator, Content Moderator, or Community Manager roles and notify them.'}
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
                {isActorSuperAdmin && <option value="admin">Admin</option>}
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
                {ctx.invites.map((inv) => {
                  const invStatus = inv.status || 'pending';
                  return (
                    <div
                      key={inv.email}
                      className="inline-flex items-center gap-2 pl-3 pr-1 py-1 rounded-[12px] bg-white/[0.04] border border-sky-400/15 text-xs text-slate-200"
                    >
                      <span className="truncate max-w-[200px]">{inv.email}</span>
                      <span className="text-[10px] text-sky-300 uppercase font-semibold">
                        {inv.role.replace('_', ' ')}
                      </span>
                      <span
                        className={`text-[10px] uppercase font-bold px-1.5 py-0.5 rounded-md ${
                          invStatus === 'accepted'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : invStatus === 'declined'
                              ? 'bg-rose-500/20 text-rose-300'
                              : 'bg-amber-500/15 text-amber-300'
                        }`}
                      >
                        {invStatus}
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
                  );
                })}
              </div>
            )}
          </form>
        </AdminCard>
      )}

      {subView === 'recent_signins' ? (
        <div className="space-y-4">
          <AdminSearchInput
            value={eventsSearch}
            onChange={setEventsSearch}
            placeholder="Search recent sign-ins by name, email, UID, or device..."
          />

          {recentEventsError ? (
            <AdminCard className="p-5 border-rose-500/35 bg-rose-500/10 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-rose-200">
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                <span>Could not load recent sign-in logs</span>
              </div>
              <p className="text-xs text-rose-200/80 leading-relaxed">{recentEventsError}</p>
            </AdminCard>
          ) : recentEventsLoading ? (
            <AdminSkeleton variant="list" count={6} />
          ) : filteredRecentEvents.length === 0 ? (
            <AdminEmptyState
              Icon={Clock}
              title={eventsSearch ? 'No matching sign-in events' : 'No sign-in events recorded yet'}
              description={
                eventsSearch
                  ? 'Try clearing your search query to see all recent sign-ins.'
                  : 'New Google and Email/Password sign-ins and sign-ups will appear here in real time.'
              }
              actionLabel={eventsSearch ? 'Clear Search' : undefined}
              onAction={eventsSearch ? () => setEventsSearch('') : undefined}
            />
          ) : (
            <AdminCard className="overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-white/10 text-[11px] uppercase tracking-wider text-slate-400 bg-[#091326]/70">
                      <th className="py-3 px-4 font-semibold">User</th>
                      <th className="py-3 px-4 font-semibold">Method & Verification</th>
                      <th className="py-3 px-4 font-semibold">Device</th>
                      <th className="py-3 px-4 font-semibold text-right">Time</th>
                      <th className="py-3 px-4 font-semibold text-right">Edit</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {filteredRecentEvents.map((ev) => (
                      <tr key={ev.id} className="hover:bg-white/[0.03] transition-colors">
                        <td className="py-3 px-4">
                          <button
                            type="button"
                            onClick={() => openUserFromEvent(ev)}
                            className="text-left group"
                          >
                            <div className="font-bold text-white group-hover:text-sky-300 transition-colors truncate max-w-[220px]">
                              {ev.displayName}
                            </div>
                            <div className="text-[11px] text-slate-400 truncate max-w-[240px]">
                              {ev.email}
                            </div>
                          </button>
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <MethodBadge method={ev.method} />
                            {ev.emailVerified ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-emerald-500/10 text-emerald-300 border border-emerald-400/25">
                                Verified
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-amber-500/15 text-amber-300 border border-amber-400/30">
                                Not verified
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-[11px] text-slate-300">{ev.deviceLabel}</td>
                        <td className="py-3 px-4 text-right text-[11px] text-slate-400 font-mono-nums whitespace-nowrap">
                          {formatDateTime(ev.createdAt)}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <AdminActionButton
                            variant="secondary"
                            onClick={() => openUserFromEvent(ev)}
                          >
                            <UserCog className="w-4 h-4 text-sky-400" />
                            Inspect & Edit
                          </AdminActionButton>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </AdminCard>
          )}
        </div>
      ) : (
        <>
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

            <AdminFilterChips<DirectoryFilterKey>
              layoutId="adminUsersQuickChips"
              value={quickFilter}
              onChange={setQuickFilter}
              options={[
                { value: 'all', label: 'All', count: filterCounts.all },
                { value: 'google', label: 'Google', count: filterCounts.google },
                { value: 'password', label: 'Email/password', count: filterCounts.password },
                { value: 'unverified', label: 'Not verified', count: filterCounts.unverified },
                { value: 'banned', label: 'Banned', count: filterCounts.banned },
                { value: 'staff', label: 'Staff', count: filterCounts.staff },
              ]}
            />
          </div>

          {usersError ? (
            <AdminCard className="p-5 sm:p-6 border-rose-500/35 bg-rose-500/10 space-y-3">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="text-sm font-bold text-rose-200">
                    {usersError.isPermission
                      ? 'Unable to load users due to Firestore permissions'
                      : 'Unable to load user directory'}
                  </div>
                  <p className="text-xs text-rose-200/85 leading-relaxed">{usersError.message}</p>
                </div>
              </div>
              <div>
                <AdminActionButton
                  variant="secondary"
                  onClick={() => setListenerKey((k) => k + 1)}
                >
                  <RefreshCw className="w-4 h-4 text-sky-400" />
                  Retry Loading Users
                </AdminActionButton>
              </div>
            </AdminCard>
          ) : usersLoading && mergedUsers.length === 0 ? (
            <AdminSkeleton variant="list" count={6} />
          ) : filteredUsers.length === 0 ? (
            <AdminEmptyState
              Icon={Users}
              title={
                mergedUsers.length === 0
                  ? 'No user accounts in Firestore yet'
                  : 'No matching user accounts'
              }
              description={
                mergedUsers.length === 0
                  ? 'Accounts from sign-in logs and profiles can be backfilled using "Sync Missing Users", or will be added automatically on next sign-in.'
                  : 'Try clearing your search query or switching the provider, verification, or role filters.'
              }
              actionLabel={
                mergedUsers.length > 0 ? 'Reset Filters' : isActorOwner ? 'Sync Missing Users' : undefined
              }
              onAction={
                mergedUsers.length > 0
                  ? () => {
                      setSearch('');
                      setQuickFilter('all');
                      setRoleFilter('all');
                    }
                  : isActorOwner
                    ? handleSyncFromFirebaseAuth
                    : undefined
              }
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
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div className="text-xs font-bold text-white flex items-center gap-1.5 flex-wrap">
                            <span className="truncate">{u.displayName}</span>
                            <span className="text-[11px] font-normal text-slate-400">
                              @{u.username}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-300 truncate">{u.email}</div>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <ProviderBadge provider={u.authProvider} />
                            {u.fromLoginLogOnly && (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-semibold bg-sky-500/15 text-sky-300 border border-sky-400/30">
                                Sign-in Log
                              </span>
                            )}
                            {u.emailVerified === false && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-amber-500/15 text-amber-300 border border-amber-400/30">
                                <MailWarning className="w-3 h-3" />
                                Not verified
                              </span>
                            )}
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
                            <span
                              className={`text-[10px] font-bold uppercase ${
                                u.status === 'active' ? 'text-emerald-400' : 'text-rose-400'
                              }`}
                            >
                              · {u.status}
                            </span>
                          </div>
                          <div className="text-[10px] text-slate-400 font-mono-nums">
                            Joined {formatShortDate(u.createdAt)} · Last login{' '}
                            {formatDateTime(u.lastLoginAt)}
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
                        <th className="py-3 px-4 font-semibold">Provider & Verify</th>
                        <th className="py-3 px-4 font-semibold">Role & Status</th>
                        <th className="py-3 px-4 font-semibold">Joined & Last Login</th>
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
                                  <div className="text-[11px] text-slate-400 truncate max-w-[240px]">
                                    {u.email}
                                  </div>
                                </div>
                              </button>
                            </td>
                            <td className="py-3.5 px-4">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <ProviderBadge provider={u.authProvider} />
                                {u.fromLoginLogOnly && (
                                  <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-semibold bg-sky-500/15 text-sky-300 border border-sky-400/30">
                                    Sign-in Log
                                  </span>
                                )}
                                {u.emailVerified === false && (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-amber-500/15 text-amber-300 border border-amber-400/30">
                                    Not verified
                                  </span>
                                )}
                              </div>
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
                              <div
                                className={`mt-1 text-[10px] font-semibold uppercase ${
                                  u.status === 'active' ? 'text-emerald-400' : 'text-rose-400'
                                }`}
                              >
                                {u.status}
                              </div>
                            </td>
                            <td className="py-3.5 px-4 text-[11px] font-mono-nums">
                              <div className="text-slate-200">
                                Joined: {formatShortDate(u.createdAt)}
                              </div>
                              <div className="text-slate-400">
                                Last login: {formatDateTime(u.lastLoginAt)}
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

              {/* Pagination Load More */}
              {hasMore && (
                <div className="flex justify-center pt-1">
                  <AdminActionButton
                    variant="secondary"
                    loading={usersLoading}
                    onClick={() => setPageSize((s) => s + 25)}
                  >
                    Load more users
                  </AdminActionButton>
                </div>
              )}
            </>
          )}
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
                    <ProviderBadge provider={selectedUser.authProvider} />
                    {selectedUser.emailVerified === false && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-semibold bg-amber-500/15 text-amber-300 border border-amber-400/30">
                        Not verified
                      </span>
                    )}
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
                  { key: 'security', label: 'Sessions & Logs' },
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
                        disabled={!canActorChangeRoleOf(selectedUser)}
                        value={editRole}
                        onChange={(e) => setEditRole(e.target.value as UserRole)}
                        className="w-full min-h-[44px] px-3 py-2 rounded-[12px] bg-slate-950/75 border border-sky-400/20 text-xs text-white outline-none disabled:opacity-50"
                      >
                        {CONFIGURABLE_ROLES.filter(
                          (r) => canActorAssignRole(r.role) || r.role === selectedUser.role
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
                    <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-sky-300 flex items-center gap-1.5">
                          <ImagePlus className="w-3.5 h-3.5" />
                          Profile Banner & Positioning
                        </div>
                        {(editBannerUrl || editCustomAdminBanner) && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditBannerUrl('');
                              setEditBannerPosition('50% 50%');
                            }}
                            className="text-[11px] text-rose-400 hover:underline font-semibold"
                          >
                            Clear User Banner
                          </button>
                        )}
                      </div>

                      <div
                        className="h-24 rounded-xl border border-white/15 bg-gradient-to-br from-sky-600/40 via-indigo-700/40 to-slate-900 overflow-hidden relative"
                        style={
                          (isStaffRole(editRole) && editCustomAdminBanner.trim()) ||
                          editBannerUrl.trim()
                            ? {
                                backgroundImage: `url("${(
                                  (isStaffRole(editRole) && editCustomAdminBanner.trim()) ||
                                  editBannerUrl.trim()
                                ).replace(/["\\]/g, '\\$&')}")`,
                                backgroundSize: 'cover',
                                backgroundPosition: editBannerPosition || '50% 50%',
                              }
                            : undefined
                        }
                      >
                        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/20" />
                        <span className="absolute bottom-2 left-2.5 px-2 py-0.5 rounded-md bg-black/65 text-[10px] text-slate-200 font-semibold">
                          {isStaffRole(editRole) && editCustomAdminBanner.trim()
                            ? 'Staff Banner Override Active'
                            : editBannerUrl.trim()
                              ? `User Banner · ${editBannerPosition}`
                              : 'Default Studio Gradient'}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <div className="sm:col-span-2">
                          <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                            User Banner URL
                          </label>
                          <input
                            value={editBannerUrl}
                            onChange={(e) => setEditBannerUrl(e.target.value)}
                            placeholder="https://... or data:image/..."
                            className="w-full min-h-[44px] px-3 py-2 rounded-[12px] bg-slate-950/75 border border-sky-400/20 text-xs text-white outline-none focus:border-sky-400"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                            Banner Focus
                          </label>
                          <select
                            value={editBannerPosition}
                            onChange={(e) => setEditBannerPosition(e.target.value)}
                            className="w-full min-h-[44px] px-3 py-2 rounded-[12px] bg-slate-950/75 border border-sky-400/20 text-xs text-white outline-none focus:border-sky-400"
                          >
                            <option value="50% 50%">Center (50% 50%)</option>
                            <option value="50% 15%">Top (50% 15%)</option>
                            <option value="50% 85%">Bottom (50% 85%)</option>
                            <option value="20% 50%">Left (20% 50%)</option>
                            <option value="80% 50%">Right (80% 50%)</option>
                          </select>
                        </div>
                      </div>
                    </div>
                  )}

                  {isFullAdmin && (
                    <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 space-y-3">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-sky-300 flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5" />
                        User Animated Profile Effects
                      </div>
                      <ProfileEffectControls
                        value={editProfileEffect}
                        onChange={setEditProfileEffect}
                        accentColor={editStaffAccentColor || selectedUser.accentColor || '#0EA5E9'}
                      />
                    </div>
                  )}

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
                        <div className="flex items-center justify-between mb-1">
                          <label className="block text-[11px] font-semibold text-slate-400">
                            Staff Banner Override URL
                          </label>
                          {editCustomAdminBanner && (
                            <button
                              type="button"
                              onClick={() => setEditCustomAdminBanner('')}
                              className="text-[11px] text-rose-400 hover:underline font-semibold"
                            >
                              Remove Staff Banner
                            </button>
                          )}
                        </div>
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

                  {(selectedUser.role === 'super_admin' || selectedUser.role === 'admin') &&
                    !isActorSuperAdmin &&
                    selectedUser.uid !== ctx.authUser.uid && (
                      <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-400/30 text-xs text-amber-200">
                        Admin and Super Admin accounts can only be modified by a Studio Owner or Super Admin.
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
                      disabled={!canActorEditUser(selectedUser)}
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
                      <Laptop className="w-4 h-4 text-sky-400" /> Active Session & Auth Overview
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <ProviderBadge provider={selectedUser.authProvider} />
                      <span
                        className={`inline-flex items-center gap-1 text-[11px] font-semibold ${
                          selectedUser.emailVerified === false
                            ? 'text-amber-300'
                            : 'text-emerald-300'
                        }`}
                      >
                        <ShieldCheck className="w-3.5 h-3.5" />
                        {selectedUser.emailVerified === false
                          ? 'Email Not Verified'
                          : 'Email Verified'}
                      </span>
                    </div>
                    <div className="text-slate-300">
                      Current Device: {selectedUser.lastDeviceLabel || 'Unknown'}
                    </div>
                    <div className="text-slate-400">
                      Joined: {formatDateTime(selectedUser.createdAt)}
                    </div>
                    <div className="text-slate-400">
                      Last Login: {formatDateTime(selectedUser.lastLoginAt)}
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

                  {/* Last 50 login_events for this user */}
                  <div className="space-y-2">
                    <div className="text-xs font-bold text-slate-200 flex items-center justify-between">
                      <span>Sign-In Audit Log (Last 50 Events)</span>
                      <span className="text-[10px] font-mono-nums text-slate-400">
                        {userLoginEvents.length} events
                      </span>
                    </div>
                    {userLoginEventsError ? (
                      <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-400/25 text-xs text-rose-200">
                        {userLoginEventsError}
                      </div>
                    ) : userLoginEventsLoading ? (
                      <AdminSkeleton variant="list" count={3} />
                    ) : userLoginEvents.length === 0 ? (
                      <div className="text-xs text-slate-500">
                        No login events recorded in login_events yet.
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {userLoginEvents.map((ev) => (
                          <div
                            key={ev.id}
                            className="p-3 rounded-xl bg-white/[0.03] border border-white/10 text-[11px] flex items-center justify-between gap-2"
                          >
                            <div className="min-w-0 space-y-1">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <MethodBadge method={ev.method} />
                                {ev.emailVerified ? (
                                  <span className="text-[10px] text-emerald-300 font-semibold">
                                    Verified
                                  </span>
                                ) : (
                                  <span className="text-[10px] text-amber-300 font-semibold">
                                    Not verified
                                  </span>
                                )}
                              </div>
                              <div className="text-white font-semibold truncate">
                                {ev.deviceLabel}
                              </div>
                            </div>
                            <span className="text-slate-400 font-mono-nums shrink-0">
                              {formatDateTime(ev.createdAt)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="space-y-2 pt-2 border-t border-white/10">
                    <div className="text-xs font-bold text-slate-300">
                      Profile Login History (Newest 20)
                    </div>
                    {(selectedUser.loginHistory || []).length === 0 ? (
                      <div className="text-xs text-slate-500">No login entries recorded yet.</div>
                    ) : (
                      (selectedUser.loginHistory || []).map((h, i) => {
                        const when = h.time || h.timestamp;
                        return (
                          <div
                            key={`${when || i}-${i}`}
                            className="p-3 rounded-xl bg-white/[0.03] border border-white/10 text-[11px] flex items-center justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <div className="text-white font-semibold flex items-center gap-1.5">
                                <span>{h.device}</span>
                                {h.method && <MethodBadge method={h.method} />}
                              </div>
                              {h.platform && (
                                <div className="text-slate-400 truncate">{h.platform}</div>
                              )}
                            </div>
                            <span className="text-slate-400 font-mono-nums shrink-0">
                              {when ? formatDateTime(when) : 'N/A'}
                            </span>
                          </div>
                        );
                      })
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
