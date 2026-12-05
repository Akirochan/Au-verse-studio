import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  Unsubscribe,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import { Character, MediaAsset, Panel, Project, ProjectFolder } from '../types/studio';
import {
  AccountStatus,
  AdminUserRecord,
  AnnouncementCategory,
  AnnouncementRecord,
  AuthProvider,
  AuStoryStatus,
  AuVisibility,
  DEFAULT_PRIVACY_SETTINGS,
  formatRoleLabel,
  isFullAdminRole,
  isStaffRole,
  LoginEventMethod,
  LoginEventRecord,
  LoginHistoryEntry,
  ModerationContentStatus,
  PermissionKey,
  ProfileEffectSettings,
  ReadingDirection,
  sanitizeProfileEffectPayload,
  UserRole,
} from '../types/moderation';

export type {
  AccountStatus,
  AdminUserRecord,
  AnnouncementCategory,
  AnnouncementRecord,
  AuthProvider,
  AuStoryStatus,
  AuVisibility,
  LoginEventMethod,
  LoginEventRecord,
  ModerationContentStatus,
  ReadingDirection,
  UserRole,
};
export { isFullAdminRole, isStaffRole };

export function cleanId(id: string): string {
  return id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120) || 'item';
}

const utf8Encoder = new TextEncoder();

export function clampUtf8(value: string, maxBytes: number): string {
  if (!value || maxBytes <= 0) return '';
  if (utf8Encoder.encode(value).length <= maxBytes) return value;
  let out = '';
  for (const ch of value) {
    if (utf8Encoder.encode(out + ch).length > maxBytes) break;
    out += ch;
  }
  return out;
}

export function stripUndefinedDeep<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const proto = Object.getPrototypeOf(value);
    if (proto !== Object.prototype && proto !== null) {
      return value;
    }
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefinedDeep(v);
      }
    }
    return out as T;
  }
  return value;
}

export const OWNER_EMAILS = [
  'adsmerbaldera@gmail.com',
  'nicogerali6@gmail.com',
  'adsmercodmac@gmail.com',
] as const;
export const PRIMARY_OWNER_EMAIL = 'adsmerbaldera@gmail.com';

export function isOwnerEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  return (OWNER_EMAILS as readonly string[]).includes(email.trim().toLowerCase());
}

export function toIso(ts: unknown): string {
  if (
    ts &&
    typeof ts === 'object' &&
    'toDate' in ts &&
    typeof (ts as { toDate: () => Date }).toDate === 'function'
  ) {
    return (ts as { toDate: () => Date }).toDate().toISOString();
  }
  if (typeof ts === 'string' && ts.trim()) {
    return ts;
  }
  return new Date().toISOString();
}

const VALID_ROLES = new Set<string>([
  'owner',
  'super_admin',
  'admin',
  'moderator',
  'content_moderator',
  'community_manager',
  'verified_creator',
  'creator',
  'reader',
  'user',
]);

export function normalizeRole(raw: unknown, email?: string | null): UserRole {
  if (email && isOwnerEmail(email)) return 'owner';
  if (typeof raw === 'string' && VALID_ROLES.has(raw)) {
    return raw as UserRole;
  }
  return 'creator';
}

export function detectClientDeviceLabel(): { device: string; platform: string; userAgent: string } {
  if (typeof navigator === 'undefined') {
    return { device: 'Web Client', platform: 'Web', userAgent: 'server' };
  }
  const ua = navigator.userAgent || '';
  const platform = navigator.platform || 'Web';
  let browser = 'Browser';
  if (/Edg/i.test(ua)) browser = 'Edge';
  else if (/Chrome/i.test(ua)) browser = 'Chrome';
  else if (/Firefox/i.test(ua)) browser = 'Firefox';
  else if (/Safari/i.test(ua)) browser = 'Safari';

  let os = 'Desktop';
  if (/iPhone|iPad|iPod/i.test(ua)) os = 'iOS';
  else if (/Android/i.test(ua)) os = 'Android';
  else if (/Mac/i.test(ua)) os = 'macOS';
  else if (/Windows/i.test(ua)) os = 'Windows';
  else if (/Linux/i.test(ua)) os = 'Linux';

  return {
    device: `${browser} on ${os}`.slice(0, 150),
    platform: platform.slice(0, 60),
    userAgent: ua.slice(0, 220),
  };
}

export function deriveDefaultUsername(displayName: string, email: string): string {
  const base = (displayName || email.split('@')[0] || 'creator')
    .toLowerCase()
    .replace(/[^a-z0-9_.-]/g, '')
    .slice(0, 28);
  return base || 'au_creator';
}

export interface AdminInviteRecord {
  email: string;
  invitedBy: string;
  invitedById?: string;
  role: 'super_admin' | 'admin' | 'moderator' | 'content_moderator' | 'community_manager';
  status?: 'pending' | 'accepted' | 'declined';
  respondedAt?: string;
  createdAt: string;
}

export interface PublishedAuRecord {
  id: string;
  projectId: string;
  authorId: string;
  authorName: string;
  authorUsername?: string;
  authorRole: UserRole;
  authorPhotoUrl?: string;
  title: string;
  subtitle?: string;
  synopsis: string;
  category: string;
  tags: string[];
  triggerWarnings: string[];
  coverColor: string;
  coverImageUrl?: string;
  bannerImageUrl?: string;
  status: AuStoryStatus;
  visibility: AuVisibility;
  readingDirection: ReadingDirection;
  language: string;
  wordCount: number;
  readingTimeMinutes: number;
  chapterCount: number;
  panelCount: number;
  characterCount: number;
  panels: Panel[];
  characters: Character[];
  featured: boolean;
  isDraft: boolean;
  archived: boolean;
  scheduledPublishAt?: string;
  moderationStatus: ModerationContentStatus;
  moderationReason?: string;
  commentsLocked: boolean;
  interactionsDisabled: boolean;
  shadowHidden: boolean;
  likesCount: number;
  favoritesCount: number;
  repostsCount: number;
  commentsCount: number;
  viewsCount: number;
  sharesCount: number;
  ratingSum?: number;
  ratingCount?: number;
  completedReadsCount?: number;
  seriesId?: string;
  seriesTitle?: string;
  chapterNumber?: number;
  createdAt: string;
  updatedAt: string;
}

export interface PublishedAuCommentRecord {
  id: string;
  authorId: string;
  authorName: string;
  authorUsername?: string;
  authorRole: UserRole;
  authorPhotoUrl?: string;
  parentId?: string;
  text: string;
  pinned?: boolean;
  likesCount?: number;
  editedAt?: string;
  createdAt: string;
}

export interface AdminProjectSummary {
  id: string;
  ownerId: string;
  name: string;
  category: string;
  panelCount: number;
  characterCount: number;
  version: number;
  isArchived: boolean;
  updatedAt: string;
}

export type SupportTicketCategory = 'bug' | 'feature' | 'account' | 'general';
export type SupportTicketStatus = 'open' | 'in_progress' | 'resolved';

export interface SupportTicketRecord {
  id: string;
  userId: string;
  userEmail: string;
  userName: string;
  category: SupportTicketCategory;
  subject: string;
  message: string;
  status: SupportTicketStatus;
  adminReply?: string;
  repliedBy?: string;
  createdAt: string;
  updatedAt: string;
}

async function checkAdminInvite(lowerEmail: string): Promise<{
  role: AdminInviteRecord['role'];
  invitedBy?: string;
  invitedById?: string;
} | null> {
  try {
    const inviteSnap = await getDoc(doc(db, 'admin_invites', lowerEmail));
    if (!inviteSnap.exists()) return null;
    const data = inviteSnap.data() || {};
    const status = typeof data.status === 'string' ? data.status : 'pending';
    if (status !== 'pending') return null;
    const role = data.role;
    const resolvedRole: AdminInviteRecord['role'] =
      role === 'super_admin' ||
      role === 'admin' ||
      role === 'moderator' ||
      role === 'content_moderator' ||
      role === 'community_manager'
        ? role
        : 'admin';
    return {
      role: resolvedRole,
      invitedBy: typeof data.invitedBy === 'string' ? data.invitedBy : undefined,
      invitedById: typeof data.invitedById === 'string' ? data.invitedById : undefined,
    };
  } catch {
    return null;
  }
}

export function estimatePanelsWordCount(panels: Panel[]): number {
  let words = 0;
  for (const p of panels) {
    const payload = (p.payload || {}) as unknown as Record<string, unknown>;
    const chunks: string[] = [p.title || ''];
    if (Array.isArray(payload.messages)) {
      for (const m of payload.messages as Array<{ text?: string }>) {
        if (m?.text) chunks.push(m.text);
      }
    }
    if (typeof payload.postText === 'string') chunks.push(payload.postText);
    if (typeof payload.body === 'string') chunks.push(payload.body);
    if (typeof payload.headline === 'string') chunks.push(payload.headline);
    if (typeof payload.subject === 'string') chunks.push(payload.subject);
    if (Array.isArray(payload.comments)) {
      for (const c of payload.comments as Array<{ text?: string }>) {
        if (c?.text) chunks.push(c.text);
      }
    }
    const joined = chunks.join(' ').trim();
    if (joined) {
      words += joined.split(/\s+/).filter(Boolean).length;
    }
  }
  return words;
}

export interface UserSyncResult {
  role: UserRole;
  status: AccountStatus;
  forceLogoutAt?: string;
  publishingRestricted?: boolean;
  commentingRestricted?: boolean;
  suspendedUntil?: string | null;
  banType?: string | null;
  banReason?: string | null;
  warning?: string;
}

interface PendingAuthIntent {
  method: LoginEventMethod;
  email: string;
  displayName?: string;
  at: number;
}

let pendingAuthIntent: PendingAuthIntent | null = null;

export function setPendingAuthIntent(
  intent: { method: LoginEventMethod; email: string; displayName?: string } | null
): void {
  if (!intent) {
    pendingAuthIntent = null;
    return;
  }
  pendingAuthIntent = {
    method: intent.method,
    email: intent.email.trim().toLowerCase(),
    displayName: intent.displayName?.trim(),
    at: Date.now(),
  };
}

export function inferSignInMethod(
  user: {
    email?: string | null;
    providerData?: Array<{ providerId?: string | null; email?: string | null }> | null;
  },
  explicitMethod?: LoginEventMethod
): LoginEventMethod {
  if (explicitMethod) return explicitMethod;
  const email = (
    user.email ||
    user.providerData?.find((p) => p?.email)?.email ||
    ''
  )
    .trim()
    .toLowerCase();
  if (
    pendingAuthIntent &&
    Date.now() - pendingAuthIntent.at < 15_000 &&
    (!email || !pendingAuthIntent.email || pendingAuthIntent.email === email)
  ) {
    return pendingAuthIntent.method;
  }
  if (user.providerData?.some((p) => p?.providerId === 'google.com')) {
    return 'google';
  }
  return 'password';
}

const recordSignInLocks = new Map<string, Promise<UserSyncResult | undefined>>();
const recentRecordedAuthByUid = new Map<
  string,
  { at: number; method: LoginEventMethod; emailVerified: boolean; result?: UserSyncResult }
>();

async function withSingleRetry<T>(fn: () => Promise<T>, delayMs = 350): Promise<T> {
  try {
    return await fn();
  } catch {
    await new Promise((resolve) => setTimeout(resolve, delayMs));
    return await fn();
  }
}

export async function recordSignIn(
  user: {
    uid: string;
    displayName: string | null;
    email: string | null;
    photoURL: string | null;
    emailVerified?: boolean;
    providerData?: Array<{ providerId?: string | null; email?: string | null }> | null;
  },
  method?: LoginEventMethod,
  options?: {
    source?: 'auth_action' | 'auth_state' | 'verify_refresh';
    onWarning?: (msg: string) => void;
  }
): Promise<UserSyncResult | undefined> {
  if (!user?.uid) return undefined;

  const previousLock = recordSignInLocks.get(user.uid) || Promise.resolve(undefined);
  const currentPromise = previousLock
    .catch(() => undefined)
    .then(async (): Promise<UserSyncResult | undefined> => {
      const rawEmail =
        user.email || user.providerData?.find((p) => p?.email)?.email || '';
      const cleanEmail = rawEmail.trim().slice(0, 200);
      if (!cleanEmail) return undefined;

      const lowerEmail = cleanEmail.toLowerCase();
      const resolvedMethod = inferSignInMethod(user, method);
      const isGoogleProvider =
        resolvedMethod === 'google' ||
        Boolean(user.providerData?.some((p) => p?.providerId === 'google.com'));
      const authProvider: AuthProvider = isGoogleProvider ? 'google' : 'password';
      const isEmailVerified = Boolean(user.emailVerified);
      const ownerAccount = isEmailVerified && isOwnerEmail(cleanEmail);
      const source = options?.source || 'auth_action';

      // Use pending displayName hint if createUserWithEmailAndPassword fired onAuthStateChanged before updateProfile finished
      const hintedName =
        pendingAuthIntent &&
        Date.now() - pendingAuthIntent.at < 15_000 &&
        pendingAuthIntent.email === lowerEmail
          ? pendingAuthIntent.displayName
          : undefined;

      // Avoid duplicate Firestore writes / duplicate login_events when explicit action + onAuthStateChanged fire together
      const recent = recentRecordedAuthByUid.get(user.uid);
      const isDuplicateBurst =
        Boolean(recent) &&
        Date.now() - (recent?.at || 0) < 10_000 &&
        recent?.emailVerified === isEmailVerified &&
        (source === 'auth_state' || recent?.method === resolvedMethod);

      if (isDuplicateBurst && recent?.result) {
        return recent.result;
      }

      const userPath = `users/${user.uid}`;
      const userRef = doc(db, 'users', user.uid);
      const publicRef = doc(db, 'public_profiles', user.uid);
      const nowIso = new Date().toISOString();
      const deviceInfo = detectClientDeviceLabel();
      const loginEntry: LoginHistoryEntry = {
        time: nowIso,
        method: resolvedMethod,
        device: deviceInfo.device,
      };

      const rawName = (user.displayName || hintedName || cleanEmail.split('@')[0] || 'AU Creator')
        .trim()
        .slice(0, 100);
      let resolvedDisplayName = rawName || 'AU Creator';
      let resolvedUsername = deriveDefaultUsername(resolvedDisplayName, cleanEmail);
      let resolvedPhoto = user.photoURL ? user.photoURL.slice(0, 2000) : undefined;
      let resolvedRole: UserRole = ownerAccount ? 'owner' : 'creator';
      let resolvedStatus: AccountStatus = 'active';
      let resolvedForceLogoutAt: string | undefined;
      let resolvedPublishingRestricted = false;
      let resolvedCommentingRestricted = false;
      let resolvedSuspendedUntil: string | null = null;
      let resolvedBanType: string | null = null;
      let resolvedBanReason: string | null = null;
      let expiredSanctionLifted = false;
      let pendingInvite: {
        role: AdminInviteRecord['role'];
        invitedBy?: string;
        invitedById?: string;
      } | null = null;
      let hadWriteFailure = false;

      try {
        const snap = await withSingleRetry(() => getDoc(userRef));

        if (!snap.exists()) {
          if (isEmailVerified && !ownerAccount) {
            pendingInvite = await checkAdminInvite(lowerEmail);
          }
          resolvedRole = ownerAccount ? 'owner' : 'creator';

          await withSingleRetry(() =>
            setDoc(userRef, {
              uid: user.uid,
              displayName: resolvedDisplayName,
              username: resolvedUsername,
              email: cleanEmail,
              ...(resolvedPhoto ? { photoURL: resolvedPhoto } : {}),
              role: resolvedRole,
              verifiedCreator: ownerAccount,
              status: 'active',
              authProvider,
              emailVerified: isEmailVerified,
              lastLoginAt: nowIso,
              lastActiveAt: nowIso,
              lastDeviceLabel: deviceInfo.device,
              loginHistory: [loginEntry],
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            })
          );
        } else {
          const existingData = snap.data() || {};
          const existingRole = normalizeRole(existingData.role, cleanEmail);
          const rawStatus = (existingData.status as AccountStatus) || 'active';
          const rawSuspendedUntil = existingData.suspendedUntil;
          const suspendedUntilIso =
            rawSuspendedUntil &&
            typeof rawSuspendedUntil === 'object' &&
            'toDate' in rawSuspendedUntil &&
            typeof (rawSuspendedUntil as { toDate: () => Date }).toDate === 'function'
              ? (rawSuspendedUntil as { toDate: () => Date }).toDate().toISOString()
              : typeof rawSuspendedUntil === 'string' && rawSuspendedUntil.trim()
                ? rawSuspendedUntil
                : null;
          const suspendedUntilMs = suspendedUntilIso ? Date.parse(suspendedUntilIso) : NaN;
          const isTemporarySanctionExpired =
            Number.isFinite(suspendedUntilMs) &&
            suspendedUntilMs <= Date.now() &&
            (rawStatus === 'banned' ||
              rawStatus === 'suspended' ||
              Boolean(existingData.publishingRestricted) ||
              Boolean(existingData.commentingRestricted));

          if (isTemporarySanctionExpired) {
            resolvedStatus = 'active';
            resolvedPublishingRestricted = false;
            resolvedCommentingRestricted = false;
            resolvedSuspendedUntil = null;
            resolvedBanType = null;
            resolvedBanReason = null;
            expiredSanctionLifted = true;
          } else {
            resolvedStatus = rawStatus;
            resolvedPublishingRestricted = Boolean(existingData.publishingRestricted);
            resolvedCommentingRestricted = Boolean(existingData.commentingRestricted);
            resolvedSuspendedUntil = suspendedUntilIso;
            resolvedBanType =
              typeof existingData.banType === 'string' ? existingData.banType : null;
            resolvedBanReason =
              typeof existingData.banReason === 'string' ? existingData.banReason : null;
          }

          resolvedForceLogoutAt =
            typeof existingData.forceLogoutAt === 'string'
              ? existingData.forceLogoutAt
              : undefined;
          resolvedUsername =
            typeof existingData.username === 'string' && existingData.username.trim()
              ? existingData.username
              : resolvedUsername;
          resolvedDisplayName =
            typeof existingData.displayName === 'string' && existingData.displayName.trim()
              ? existingData.displayName
              : resolvedDisplayName;
          resolvedPhoto =
            typeof existingData.photoURL === 'string'
              ? existingData.photoURL
              : resolvedPhoto;
          resolvedRole = existingRole;

          const prevHistory = Array.isArray(existingData.loginHistory)
            ? (existingData.loginHistory as LoginHistoryEntry[])
            : [];
          const nextHistory =
            source === 'verify_refresh'
              ? prevHistory.slice(0, 20)
              : [loginEntry, ...prevHistory].slice(0, 20);

          // Strictly update only login telemetry fields; never overwrite role, status, ban fields, or staff flags
          await withSingleRetry(() =>
            updateDoc(userRef, {
              lastLoginAt: nowIso,
              lastActiveAt: nowIso,
              emailVerified: isEmailVerified,
              authProvider,
              loginHistory: nextHistory,
            })
          );

          // Existing verified owner/admin-invite checks & expired sanction lift stay intact
          if (isEmailVerified) {
            if (isTemporarySanctionExpired) {
              await updateDoc(userRef, {
                status: 'active',
                publishingRestricted: false,
                commentingRestricted: false,
                suspendedUntil: null,
                banType: null,
                banReason: null,
                updatedAt: serverTimestamp(),
              }).catch(() => undefined);
            }
            if (ownerAccount && (existingData.role !== 'owner' || !existingData.verifiedCreator)) {
              resolvedRole = 'owner';
              await updateDoc(userRef, {
                displayName: resolvedDisplayName,
                email: cleanEmail,
                ...(resolvedPhoto !== undefined ? { photoURL: resolvedPhoto } : {}),
                role: 'owner',
                verifiedCreator: true,
                updatedAt: serverTimestamp(),
              }).catch(() => undefined);
            } else if (
              isEmailVerified &&
              !ownerAccount &&
              (existingRole === 'user' ||
                existingRole === 'creator' ||
                existingRole === 'reader' ||
                existingRole === 'verified_creator' ||
                existingRole === 'moderator' ||
                existingRole === 'content_moderator' ||
                existingRole === 'community_manager')
            ) {
              const invite = await checkAdminInvite(lowerEmail);
              if (invite && invite.role !== existingRole) {
                pendingInvite = invite;
              }
            }
          }
        }
      } catch (err) {
        hadWriteFailure = true;
        console.error(`[recordSignIn] Failed updating ${userPath}:`, err);
      }

      // Record sign-in / sign-up audit entry in login_events/{eventId}
      if (source !== 'verify_refresh' && !isDuplicateBurst) {
        const eventId = cleanId(
          `evt_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`
        );
        try {
          await withSingleRetry(() =>
            setDoc(doc(db, 'login_events', eventId), {
              uid: user.uid,
              email: cleanEmail,
              displayName: resolvedDisplayName,
              method: resolvedMethod,
              emailVerified: isEmailVerified,
              deviceLabel: deviceInfo.device,
              createdAt: serverTimestamp(),
            })
          );
        } catch (err) {
          hadWriteFailure = true;
          console.error(`[recordSignIn] Failed creating login_events/${eventId}:`, err);
        }
      }

      // Only create or refresh public_profiles/{uid} once email is verified
      if (isEmailVerified) {
        try {
          const pubSnap = await getDoc(publicRef);
          if (!pubSnap.exists()) {
            await setDoc(publicRef, {
              uid: user.uid,
              displayName: resolvedDisplayName,
              username: resolvedUsername,
              ...(resolvedPhoto ? { photoURL: resolvedPhoto } : {}),
              bio: '',
              role: resolvedRole,
              verifiedCreator: ownerAccount,
              status: resolvedStatus,
              privacy: DEFAULT_PRIVACY_SETTINGS,
              followersCount: 0,
              followingCount: 0,
              online: true,
              lastActiveAt: nowIso,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
            if (ownerAccount) {
              await updateDoc(publicRef, {
                role: 'owner',
                verifiedCreator: true,
                status: 'active',
                updatedAt: serverTimestamp(),
              }).catch(() => undefined);
            }
          } else {
            const pubData = pubSnap.data() || {};
            const patch: Record<string, unknown> = {
              lastActiveAt: nowIso,
              online: pubData.privacy?.showOnlineStatus !== false,
              ...(expiredSanctionLifted ? { status: 'active' } : {}),
              updatedAt: serverTimestamp(),
            };
            if (ownerAccount && (pubData.role !== 'owner' || !pubData.verifiedCreator)) {
              await updateDoc(publicRef, {
                role: 'owner',
                verifiedCreator: true,
                status: 'active',
                updatedAt: serverTimestamp(),
              });
            } else {
              await updateDoc(publicRef, patch);
            }
          }
        } catch (err) {
          console.warn('Public profile sync notice:', err);
        }

        if (pendingInvite) {
          try {
            const existingUserNotifs = await getDocs(
              query(collection(db, 'notifications'), where('userId', '==', user.uid))
            ).catch(() => null);
            const hasPendingRoleInvite = existingUserNotifs?.docs.some((d) => {
              const data = d.data();
              return (
                data.type === 'role_invite' &&
                (typeof data.inviteStatus !== 'string' || data.inviteStatus === 'pending') &&
                data.invitedRole === pendingInvite.role
              );
            });
            if (!hasPendingRoleInvite) {
              const inviteNotifId = cleanId(`invite_${user.uid}_${pendingInvite.role}`).slice(0, 128);
              const inviteNotifRef = doc(db, 'notifications', inviteNotifId);
              const existingNotif = await getDoc(inviteNotifRef).catch(() => null);
              if (!existingNotif?.exists()) {
                const roleLabel = formatRoleLabel(pendingInvite.role);
                await setDoc(
                  inviteNotifRef,
                  stripUndefinedDeep({
                    id: inviteNotifId,
                    userId: user.uid,
                    type: 'role_invite',
                    actorId: pendingInvite.invitedById,
                    actorName: pendingInvite.invitedBy || 'AUVERSE Staff',
                    title: `Role invitation: ${roleLabel}`,
                    message: `${pendingInvite.invitedBy || 'An administrator'} invited you to join as ${roleLabel}.`,
                    targetType: 'profile',
                    targetId: user.uid,
                    invitedRole: pendingInvite.role,
                    inviteStatus: 'pending',
                    inviteEmail: lowerEmail,
                    read: false,
                    archived: false,
                    createdAt: serverTimestamp(),
                  })
                );
              }
            }
          } catch (err) {
            console.warn('Role invite notification notice:', err);
          }
        }
      }

      const warningMessage = hadWriteFailure
        ? 'Signed in, but your cloud sign-in record could not be saved right now.'
        : undefined;
      if (warningMessage) {
        options?.onWarning?.(warningMessage);
      }

      const result: UserSyncResult = {
        role: resolvedRole,
        status: resolvedStatus,
        forceLogoutAt: resolvedForceLogoutAt,
        publishingRestricted: resolvedPublishingRestricted,
        commentingRestricted: resolvedCommentingRestricted,
        suspendedUntil: resolvedSuspendedUntil,
        banType: resolvedBanType,
        banReason: resolvedBanReason,
        ...(warningMessage ? { warning: warningMessage } : {}),
      };

      recentRecordedAuthByUid.set(user.uid, {
        at: Date.now(),
        method: resolvedMethod,
        emailVerified: isEmailVerified,
        result,
      });

      return result;
    });

  recordSignInLocks.set(user.uid, currentPromise);
  try {
    return await currentPromise;
  } finally {
    if (recordSignInLocks.get(user.uid) === currentPromise) {
      recordSignInLocks.delete(user.uid);
    }
  }
}

export async function syncUserProfileToCloud(user: {
  uid: string;
  displayName: string | null;
  email: string | null;
  photoURL: string | null;
  emailVerified?: boolean;
  providerData?: Array<{ providerId?: string | null; email?: string | null }> | null;
}): Promise<UserSyncResult | undefined> {
  return recordSignIn(
    {
      ...user,
      emailVerified: user.emailVerified ?? true,
    },
    inferSignInMethod(user),
    { source: 'auth_state' }
  );
}

export async function fetchCurrentUserRole(
  uid: string,
  email: string | null | undefined
): Promise<UserRole> {
  if (isOwnerEmail(email)) {
    return 'owner';
  }
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return 'creator';
    return normalizeRole(snap.data()?.role, email);
  } catch {
    return 'creator';
  }
}

export async function fetchIsCurrentUserAdmin(
  uid: string,
  email: string | null | undefined
): Promise<boolean> {
  const role = await fetchCurrentUserRole(uid, email);
  return isStaffRole(role);
}

export async function loadCloudProjects(uid: string): Promise<Project[]> {
  const projectsPath = 'projects';
  let projectDocs;
  try {
    const q = query(collection(db, projectsPath), where('ownerId', '==', uid));
    projectDocs = await getDocs(q);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, projectsPath);
  }

  const projects: Project[] = [];
  for (const pDoc of projectDocs.docs) {
    const data = pDoc.data();
    const projectId = pDoc.id;

    let panels: Panel[] = [];
    const panelsPath = `projects/${projectId}/panels`;
    try {
      const pSnap = await getDocs(
        query(
          collection(db, panelsPath),
          where('ownerId', '==', uid),
          where('projectId', '==', projectId)
        )
      );
      panels = pSnap.docs
        .map((d) => {
          const pd = d.data();
          return {
            ...(pd as unknown as Panel),
            id: d.id,
            projectId,
            createdAt: toIso(pd.createdAt),
            updatedAt: toIso(pd.updatedAt),
          };
        })
        .sort((a, b) => a.order - b.order);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, panelsPath);
    }

    let characters: Character[] = [];
    const charsPath = `projects/${projectId}/characters`;
    try {
      const cSnap = await getDocs(
        query(
          collection(db, charsPath),
          where('ownerId', '==', uid),
          where('projectId', '==', projectId)
        )
      );
      characters = cSnap.docs
        .map((d) => {
          const cd = d.data();
          return {
            ...(cd as unknown as Character),
            id: d.id,
            projectId,
            createdAt: toIso(cd.createdAt),
            updatedAt: toIso(cd.updatedAt),
          };
        })
        .sort((a, b) => a.order - b.order);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, charsPath);
    }

    projects.push({
      id: projectId,
      name: String(data.name || 'Untitled Project'),
      description: String(data.description || ''),
      category: String(data.category || 'General'),
      folderId: String(data.folderId || ''),
      tags: Array.isArray(data.tags) ? data.tags.slice(0, 10) : [],
      isFavorite: Boolean(data.isFavorite),
      isArchived: Boolean(data.isArchived),
      version: Number(data.version || 1),
      coverColor: String(data.coverColor || 'from-sky-500/20 to-slate-900'),
      panels,
      characters,
      versions: [],
      createdAt: toIso(data.createdAt),
      updatedAt: toIso(data.updatedAt),
    });
  }

  return projects;
}

export async function saveProjectToCloud(uid: string, project: Project): Promise<void> {
  const projectId = cleanId(project.id);
  const projectPath = `projects/${projectId}`;
  const projectRef = doc(db, 'projects', projectId);

  const mutableProjectFields = {
    name: (project.name || '').trim().slice(0, 120) || 'Untitled',
    description: (project.description || '').slice(0, 500),
    category: (project.category || 'General').slice(0, 60),
    folderId: (project.folderId || '').slice(0, 128),
    tags: (project.tags || []).slice(0, 10).map((t) => String(t).slice(0, 40)),
    isFavorite: Boolean(project.isFavorite),
    isArchived: Boolean(project.isArchived),
    version: Math.max(1, Number(project.version || 1)),
    panelCount: project.panels.length,
    characterCount: project.characters.length,
    coverColor: (project.coverColor || '').slice(0, 80),
    updatedAt: serverTimestamp(),
  };

  let projectExists = false;
  try {
    const existingProjectSnap = await getDoc(projectRef);
    projectExists = existingProjectSnap.exists();
    if (projectExists && existingProjectSnap.data()?.ownerId !== uid) {
      console.warn(
        `Skipping cloud overwrite for "${projectId}": owned by another account.`
      );
      return;
    }
  } catch (error) {
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code?: unknown }).code)
        : '';
    const msg = error instanceof Error ? error.message : String(error);
    if (
      code.includes('permission-denied') ||
      msg.toLowerCase().includes('missing or insufficient permissions')
    ) {
      console.warn(
        `Skipping cloud overwrite for "${projectId}": owned by another account.`
      );
      return;
    }
    handleFirestoreError(error, OperationType.GET, projectPath);
  }

  try {
    if (!projectExists) {
      await setDoc(projectRef, {
        id: projectId,
        ownerId: uid,
        ...mutableProjectFields,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(projectRef, mutableProjectFields);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, projectPath);
  }

  const panelsPath = `projects/${projectId}/panels`;
  const existingPanelIds = new Set<string>();
  try {
    const pSnap = await getDocs(
      query(
        collection(db, panelsPath),
        where('ownerId', '==', uid),
        where('projectId', '==', projectId)
      )
    );
    for (const d of pSnap.docs) {
      existingPanelIds.add(d.id);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, panelsPath);
  }

  const nextPanelIds = new Set<string>();
  for (const panel of project.panels) {
    const panelId = cleanId(panel.id);
    nextPanelIds.add(panelId);
    const panelPath = `projects/${projectId}/panels/${panelId}`;
    const panelRef = doc(db, panelsPath, panelId);

    const mutablePanelFields = {
      title: (panel.title || '').trim().slice(0, 120) || 'Panel',
      category: (panel.category || 'chat').slice(0, 48),
      skin: (panel.skin || 'imessage').slice(0, 64),
      order: Number(panel.order || 0),
      x: Number(panel.x || 0),
      y: Number(panel.y || 0),
      width: Math.min(1200, Math.max(200, Number(panel.width || 390))),
      locked: Boolean(panel.locked),
      hidden: Boolean(panel.hidden),
      appearance: panel.appearance === 'dark' ? 'dark' : 'light',
      payload: stripUndefinedDeep(panel.payload),
      style: stripUndefinedDeep(panel.style),
      updatedAt: serverTimestamp(),
    };

    try {
      if (!existingPanelIds.has(panelId)) {
        await setDoc(panelRef, {
          id: panelId,
          ownerId: uid,
          projectId,
          ...mutablePanelFields,
          createdAt: serverTimestamp(),
        });
      } else {
        await updateDoc(panelRef, mutablePanelFields);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, panelPath);
    }
  }

  for (const stalePanelId of existingPanelIds) {
    if (!nextPanelIds.has(stalePanelId)) {
      const stalePath = `${panelsPath}/${stalePanelId}`;
      try {
        await deleteDoc(doc(db, panelsPath, stalePanelId));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, stalePath);
      }
    }
  }

  const charsPath = `projects/${projectId}/characters`;
  const existingCharIds = new Set<string>();
  try {
    const cSnap = await getDocs(
      query(
        collection(db, charsPath),
        where('ownerId', '==', uid),
        where('projectId', '==', projectId)
      )
    );
    for (const d of cSnap.docs) {
      existingCharIds.add(d.id);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, charsPath);
  }

  const nextCharIds = new Set<string>();
  for (const char of project.characters) {
    const charId = cleanId(char.id);
    nextCharIds.add(charId);
    const charPath = `${charsPath}/${charId}`;
    const charRef = doc(db, charsPath, charId);

    const mutableCharFields = {
      name: (char.name || '').trim().slice(0, 80) || 'Character',
      nickname: (char.nickname || '').slice(0, 80),
      username: (char.username || '').slice(0, 64),
      platformUsernames: stripUndefinedDeep(char.platformUsernames || {}),
      displayName: (char.displayName || '').slice(0, 80),
      bio: (char.bio || '').slice(0, 300),
      avatarUrl: (char.avatarUrl || '').slice(0, 150000),
      coverUrl: (char.coverUrl || '').slice(0, 150000),
      status: (char.status || '').slice(0, 100),
      pronouns: (char.pronouns || '').slice(0, 40),
      colorTheme: (char.colorTheme || '').slice(0, 32),
      role: (char.role || '').slice(0, 60),
      verified: Boolean(char.verified),
      isPrivate: Boolean(char.isPrivate),
      isFavorite: Boolean(char.isFavorite),
      isArchived: Boolean(char.isArchived),
      order: Number(char.order || 0),
      tags: (char.tags || []).slice(0, 10).map((t) => String(t).slice(0, 40)),
      notes: (char.notes || '').slice(0, 1000),
      relationships: stripUndefinedDeep((char.relationships || []).slice(0, 30)),
      updatedAt: serverTimestamp(),
    };

    try {
      if (!existingCharIds.has(charId)) {
        await setDoc(charRef, {
          id: charId,
          ownerId: uid,
          projectId,
          ...mutableCharFields,
          createdAt: serverTimestamp(),
        });
      } else {
        await updateDoc(charRef, mutableCharFields);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, charPath);
    }
  }

  for (const staleCharId of existingCharIds) {
    if (!nextCharIds.has(staleCharId)) {
      const stalePath = `${charsPath}/${staleCharId}`;
      try {
        await deleteDoc(doc(db, charsPath, staleCharId));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, stalePath);
      }
    }
  }
}

export async function deleteProjectFromCloud(
  uid: string,
  projectId: string
): Promise<void> {
  const clean = cleanId(projectId);
  const path = `projects/${clean}`;
  const projectRef = doc(db, 'projects', clean);

  try {
    const snap = await getDoc(projectRef);
    if (!snap.exists()) {
      return;
    }
    if (snap.data()?.ownerId !== uid) {
      return;
    }
  } catch (error) {
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code?: unknown }).code)
        : '';
    const msg = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
    if (code.includes('permission-denied') || msg.includes('missing or insufficient permissions')) {
      return;
    }
    handleFirestoreError(error, OperationType.GET, path);
  }

  // Delete subcollections BEFORE deleting the parent project doc, because
  // Firestore rules check isProjectOwner(projectId) against the parent doc.
  for (const sub of ['panels', 'characters', 'versions'] as const) {
    const subPath = `${path}/${sub}`;
    try {
      const subSnap = await getDocs(
        query(
          collection(db, subPath),
          where('ownerId', '==', uid),
          where('projectId', '==', clean)
        )
      );
      for (const d of subSnap.docs) {
        await deleteDoc(doc(db, subPath, d.id));
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, subPath);
    }
  }

  try {
    await deleteDoc(projectRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveFolderToCloud(uid: string, folder: ProjectFolder): Promise<void> {
  const fid = cleanId(folder.id);
  const path = `users/${uid}/folders/${fid}`;
  const folderRef = doc(db, `users/${uid}/folders`, fid);

  const mutableFields = {
    name: (folder.name || '').trim().slice(0, 80) || 'Folder',
    ...(folder.parentId ? { parentId: folder.parentId.slice(0, 128) } : {}),
    color: (folder.color || '#38BDF8').slice(0, 32),
    pinned: Boolean(folder.pinned),
    updatedAt: serverTimestamp(),
  };

  let snap;
  try {
    snap = await getDoc(folderRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  try {
    if (!snap.exists()) {
      await setDoc(folderRef, {
        id: fid,
        ownerId: uid,
        ...mutableFields,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(folderRef, mutableFields);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveAssetToCloud(uid: string, asset: MediaAsset): Promise<void> {
  const aid = cleanId(asset.id);
  const path = `users/${uid}/assets/${aid}`;
  const assetRef = doc(db, `users/${uid}/assets`, aid);

  let snap;
  try {
    snap = await getDoc(assetRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  try {
    if (!snap.exists()) {
      await setDoc(assetRef, {
        id: aid,
        ownerId: uid,
        name: (asset.name || '').trim().slice(0, 120) || 'Asset',
        kind: asset.kind,
        mimeType: (asset.mimeType || 'image/png').slice(0, 100),
        url: (asset.url || 'about:blank').slice(0, 250000),
        folder: (asset.folder || 'Uploads').slice(0, 80),
        tags: (asset.tags || []).slice(0, 10).map((t) => String(t).slice(0, 40)),
        isFavorite: Boolean(asset.isFavorite),
        sizeBytes: Math.max(0, Number(asset.sizeBytes || 0)),
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(assetRef, {
        name: (asset.name || '').trim().slice(0, 120) || 'Asset',
        folder: (asset.folder || 'Uploads').slice(0, 80),
        tags: (asset.tags || []).slice(0, 10).map((t) => String(t).slice(0, 40)),
        isFavorite: Boolean(asset.isFavorite),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function createSupportTicket(input: {
  userId: string;
  userEmail: string;
  userName: string;
  category: SupportTicketCategory;
  subject: string;
  message: string;
}): Promise<string> {
  const ticketId = cleanId(`tkt_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`);
  const path = `support_tickets/${ticketId}`;
  try {
    await setDoc(doc(db, 'support_tickets', ticketId), {
      id: ticketId,
      userId: input.userId,
      userEmail: input.userEmail.trim().slice(0, 200),
      userName: (input.userName.trim() || 'AU Creator').slice(0, 100),
      category: input.category,
      subject: input.subject.trim().slice(0, 140),
      message: input.message.trim().slice(0, 2000),
      status: 'open',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ticketId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

function mapSupportTicket(id: string, data: Record<string, unknown>): SupportTicketRecord {
  const cat = data.category;
  const status = data.status;
  return {
    id,
    userId: String(data.userId || ''),
    userEmail: String(data.userEmail || ''),
    userName: String(data.userName || 'Creator'),
    category:
      cat === 'bug' || cat === 'feature' || cat === 'account' || cat === 'general'
        ? cat
        : 'general',
    subject: String(data.subject || ''),
    message: String(data.message || ''),
    status: status === 'in_progress' || status === 'resolved' ? status : 'open',
    adminReply: typeof data.adminReply === 'string' ? data.adminReply : undefined,
    repliedBy: typeof data.repliedBy === 'string' ? data.repliedBy : undefined,
    createdAt: toIso(data.createdAt),
    updatedAt: toIso(data.updatedAt),
  };
}

export async function listMySupportTickets(uid: string): Promise<SupportTicketRecord[]> {
  const path = 'support_tickets';
  try {
    const snap = await getDocs(
      query(collection(db, path), where('userId', '==', uid))
    );
    return snap.docs
      .map((d) => mapSupportTicket(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function listAllSupportTickets(): Promise<SupportTicketRecord[]> {
  const path = 'support_tickets';
  try {
    const snap = await getDocs(collection(db, path));
    return snap.docs
      .map((d) => mapSupportTicket(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateSupportTicketAdmin(
  ticketId: string,
  patch: {
    status: SupportTicketStatus;
    adminReply?: string;
    repliedBy?: string;
  }
): Promise<void> {
  const clean = cleanId(ticketId);
  const path = `support_tickets/${clean}`;
  try {
    const updatePayload: Record<string, unknown> = {
      status: patch.status,
      updatedAt: serverTimestamp(),
    };
    if (patch.adminReply !== undefined) {
      updatePayload.adminReply = patch.adminReply.trim().slice(0, 2000);
    }
    if (patch.repliedBy !== undefined) {
      updatePayload.repliedBy = patch.repliedBy.trim().slice(0, 100);
    }
    await updateDoc(doc(db, 'support_tickets', clean), updatePayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteSupportTicket(ticketId: string): Promise<void> {
  const clean = cleanId(ticketId);
  const path = `support_tickets/${clean}`;
  try {
    await deleteDoc(doc(db, 'support_tickets', clean));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

function mapAdminUser(id: string, data: Record<string, unknown>): AdminUserRecord {
  const email = String(data.email || '');
  const role = normalizeRole(data.role, email);
  const statusRaw = data.status;
  const status: AccountStatus =
    statusRaw === 'disabled' ||
    statusRaw === 'suspended' ||
    statusRaw === 'banned' ||
    statusRaw === 'deleted'
      ? statusRaw
      : 'active';

  return {
    uid: String(data.uid || id),
    displayName: String(data.displayName || 'AU Creator'),
    username:
      typeof data.username === 'string' && data.username
        ? data.username
        : deriveDefaultUsername(String(data.displayName || ''), email),
    email,
    photoURL: typeof data.photoURL === 'string' ? data.photoURL : undefined,
    bannerUrl: typeof data.bannerUrl === 'string' ? data.bannerUrl : undefined,
    bannerPosition: typeof data.bannerPosition === 'string' ? data.bannerPosition : undefined,
    bio: typeof data.bio === 'string' ? data.bio : undefined,
    pronouns: typeof data.pronouns === 'string' ? data.pronouns : undefined,
    website: typeof data.website === 'string' ? data.website : undefined,
    socialLinks:
      data.socialLinks && typeof data.socialLinks === 'object'
        ? (data.socialLinks as AdminUserRecord['socialLinks'])
        : undefined,
    favoriteQuote:
      typeof data.favoriteQuote === 'string' ? data.favoriteQuote : undefined,
    statusMessage:
      typeof data.statusMessage === 'string' ? data.statusMessage : undefined,
    writingStatus:
      typeof data.writingStatus === 'string'
        ? (data.writingStatus as AdminUserRecord['writingStatus'])
        : undefined,
    accentColor:
      typeof data.accentColor === 'string' ? data.accentColor : undefined,
    themePreference:
      data.themePreference === 'dark' ||
      data.themePreference === 'light' ||
      data.themePreference === 'system'
        ? data.themePreference
        : undefined,
    favoriteGenres: Array.isArray(data.favoriteGenres)
      ? data.favoriteGenres.map(String)
      : undefined,
    privacy:
      data.privacy && typeof data.privacy === 'object'
        ? { ...DEFAULT_PRIVACY_SETTINGS, ...(data.privacy as Record<string, unknown>) }
        : undefined,
    profileEffect:
      data.profileEffect && typeof data.profileEffect === 'object'
        ? sanitizeProfileEffectPayload(data.profileEffect as Partial<ProfileEffectSettings>)
        : undefined,
    role,
    verifiedCreator: role === 'owner' || role === 'verified_creator' || Boolean(data.verifiedCreator),
    status,
    staffStatus: typeof data.staffStatus === 'string' ? data.staffStatus : undefined,
    customAdminBanner:
      typeof data.customAdminBanner === 'string' ? data.customAdminBanner : undefined,
    verifiedAdminBadge: Boolean(data.verifiedAdminBadge),
    roleBadge: typeof data.roleBadge === 'string' ? data.roleBadge : undefined,
    ownerBadge: Boolean(data.ownerBadge),
    moderatorBadge: Boolean(data.moderatorBadge),
    staffAccentColor:
      typeof data.staffAccentColor === 'string' ? data.staffAccentColor : undefined,
    staffDepartment:
      typeof data.staffDepartment === 'string' ? data.staffDepartment : undefined,
    staffDescription:
      typeof data.staffDescription === 'string' ? data.staffDescription : undefined,
    staffRoleTitle:
      typeof data.staffRoleTitle === 'string' ? data.staffRoleTitle : undefined,
    staffSignature:
      typeof data.staffSignature === 'string' ? data.staffSignature : undefined,
    customPermissions:
      data.customPermissions && typeof data.customPermissions === 'object'
        ? (data.customPermissions as Partial<Record<PermissionKey, boolean>>)
        : undefined,
    twoFactorEnabled: Boolean(data.twoFactorEnabled),
    lastLoginAt: typeof data.lastLoginAt === 'string' ? data.lastLoginAt : undefined,
    lastActiveAt: typeof data.lastActiveAt === 'string' ? data.lastActiveAt : undefined,
    lastDeviceLabel:
      typeof data.lastDeviceLabel === 'string'
        ? data.lastDeviceLabel
        : Array.isArray(data.loginHistory) && typeof data.loginHistory[0]?.device === 'string'
          ? String(data.loginHistory[0].device)
          : undefined,
    authProvider:
      data.authProvider === 'google' || data.authProvider === 'password'
        ? data.authProvider
        : Array.isArray(data.loginHistory) &&
            data.loginHistory.some((h) => (h as Record<string, unknown>)?.method === 'google')
          ? 'google'
          : undefined,
    emailVerified:
      typeof data.emailVerified === 'boolean' ? data.emailVerified : undefined,
    loginHistory: Array.isArray(data.loginHistory)
      ? (data.loginHistory as LoginHistoryEntry[])
      : [],
    forceLogoutAt:
      typeof data.forceLogoutAt === 'string' ? data.forceLogoutAt : undefined,
    createdAt: toIso(data.createdAt),
    updatedAt: toIso(data.updatedAt),
  };
}

export async function listAllUsersAdmin(): Promise<AdminUserRecord[]> {
  const path = 'users';
  const rank = (r: UserRole) => {
    switch (r) {
      case 'owner':
        return 0;
      case 'super_admin':
        return 1;
      case 'admin':
        return 2;
      case 'moderator':
        return 3;
      case 'content_moderator':
        return 4;
      case 'community_manager':
        return 5;
      case 'verified_creator':
        return 6;
      case 'creator':
      case 'user':
        return 7;
      default:
        return 8;
    }
  };
  try {
    const snap = await getDocs(collection(db, path));
    return snap.docs
      .map((d) => mapAdminUser(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => {
        const diff = rank(a.role) - rank(b.role);
        if (diff !== 0) return diff;
        return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
      });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export function subscribeUsersAdmin(opts: {
  pageSize: number;
  onData: (payload: {
    users: AdminUserRecord[];
    hasMore: boolean;
    totalCount: number | null;
    joinedTodayCount: number | null;
  }) => void;
  onError: (err: unknown) => void;
}): Unsubscribe {
  const fetchLimit = Math.max(10, opts.pageSize + 1);
  const q = query(
    collection(db, 'users'),
    orderBy('createdAt', 'desc'),
    limit(fetchLimit)
  );

  let cancelled = false;

  const refreshCounts = async (fallbackUsers: AdminUserRecord[]) => {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const todayTs = Timestamp.fromDate(startOfToday);

    const [totalRes, todayRes] = await Promise.allSettled([
      getCountFromServer(collection(db, 'users')),
      getCountFromServer(
        query(collection(db, 'users'), where('createdAt', '>=', todayTs))
      ),
    ]);

    if (cancelled) return;
    const totalCount =
      totalRes.status === 'fulfilled' ? totalRes.value.data().count : null;
    const joinedTodayCount =
      todayRes.status === 'fulfilled'
        ? todayRes.value.data().count
        : fallbackUsers.filter((u) => new Date(u.createdAt).getTime() >= startOfToday.getTime()).length;
    return { totalCount, joinedTodayCount };
  };

  const unsub = onSnapshot(
    q,
    (snap) => {
      const hasMore = snap.docs.length > opts.pageSize;
      const slicedDocs = hasMore ? snap.docs.slice(0, opts.pageSize) : snap.docs;
      const users = slicedDocs.map((d) =>
        mapAdminUser(d.id, d.data() as Record<string, unknown>)
      );
      const startOfToday = new Date();
      startOfToday.setHours(0, 0, 0, 0);
      const fallbackTodayCount = users.filter(
        (u) => new Date(u.createdAt).getTime() >= startOfToday.getTime()
      ).length;

      opts.onData({
        users,
        hasMore,
        totalCount: null,
        joinedTodayCount: fallbackTodayCount,
      });

      void refreshCounts(users).then((counts) => {
        if (!counts || cancelled) return;
        opts.onData({
          users,
          hasMore,
          totalCount: counts.totalCount,
          joinedTodayCount: counts.joinedTodayCount,
        });
      });
    },
    (error) => {
      console.error('[subscribeUsersAdmin] Listener error:', error);
      opts.onError(error);
    }
  );

  return () => {
    cancelled = true;
    unsub();
  };
}

export function subscribeAllUsersCollectionAdmin(opts: {
  maxDocs?: number;
  onData: (users: AdminUserRecord[]) => void;
  onError?: (err: unknown) => void;
}): Unsubscribe {
  const q = query(collection(db, 'users'), limit(opts.maxDocs ?? 1000));
  return onSnapshot(
    q,
    (snap) => {
      const users = snap.docs.map((d) =>
        mapAdminUser(d.id, d.data() as Record<string, unknown>)
      );
      opts.onData(users);
    },
    (error) => {
      console.error('[subscribeAllUsersCollectionAdmin] Listener error:', error);
      opts.onError?.(error);
    }
  );
}

export function subscribePublicProfilesAdmin(opts: {
  maxDocs?: number;
  onData: (profiles: AdminUserRecord[]) => void;
  onError?: (err: unknown) => void;
}): Unsubscribe {
  const q = query(collection(db, 'public_profiles'), limit(opts.maxDocs ?? 1000));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => {
        const data = d.data() as Record<string, unknown>;
        const mapped = mapAdminUser(d.id, {
          ...data,
          email: typeof data.email === 'string' ? data.email : '',
        });
        return {
          ...mapped,
          fromLoginLogOnly: true,
        };
      });
      opts.onData(list);
    },
    (error) => {
      console.error('[subscribePublicProfilesAdmin] Listener error:', error);
      opts.onError?.(error);
    }
  );
}

export interface AdminUserHint {
  uid: string;
  displayName?: string;
  email?: string;
  photoURL?: string;
  role?: UserRole;
  createdAt?: string;
}

export function mergeAdminDirectoryRecords(input: {
  users: AdminUserRecord[];
  loginEvents?: LoginEventRecord[];
  publicProfiles?: AdminUserRecord[];
  extraHints?: AdminUserHint[];
}): AdminUserRecord[] {
  const byUid = new Map<string, AdminUserRecord>();

  // 1. Canonical /users documents
  for (const u of input.users) {
    if (!u?.uid) continue;
    byUid.set(u.uid, { ...u, fromLoginLogOnly: false });
  }

  // 2. /public_profiles records (fill gaps or surface legacy profile-only accounts)
  for (const pub of input.publicProfiles || []) {
    if (!pub?.uid || !/^[a-zA-Z0-9_-]{1,128}$/.test(pub.uid)) continue;
    const existing = byUid.get(pub.uid);
    if (existing) {
      byUid.set(pub.uid, {
        ...existing,
        displayName: existing.displayName || pub.displayName,
        username: existing.username || pub.username,
        photoURL: existing.photoURL || pub.photoURL,
        bannerUrl: existing.bannerUrl || pub.bannerUrl,
        bio: existing.bio || pub.bio,
        verifiedCreator: existing.verifiedCreator || pub.verifiedCreator,
        lastActiveAt: existing.lastActiveAt || pub.lastActiveAt,
      });
    } else {
      byUid.set(pub.uid, {
        ...pub,
        email: pub.email || `${pub.uid}@auverse.local`,
        fromLoginLogOnly: true,
      });
    }
  }

  // 3. /login_events grouped by uid (surface unverified & log-only accounts + fresher activity)
  const eventsByUid = new Map<string, LoginEventRecord[]>();
  for (const ev of input.loginEvents || []) {
    if (!ev?.uid) continue;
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
      const resolvedEmail =
        existing.email && !existing.email.endsWith('@auverse.local')
          ? existing.email
          : latestEv.email || existing.email;
      byUid.set(uid, {
        ...existing,
        email: resolvedEmail,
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
    } else if (/^[a-zA-Z0-9_-]{1,128}$/.test(uid)) {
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

  // 4. Optional fallback hints (e.g. tickets, verification requests, published_aus)
  for (const hint of input.extraHints || []) {
    if (!hint?.uid || !/^[a-zA-Z0-9_-]{1,128}$/.test(hint.uid)) continue;
    const existing = byUid.get(hint.uid);
    if (existing) {
      if (
        hint.email &&
        (!existing.email || existing.email.endsWith('@auverse.local'))
      ) {
        byUid.set(hint.uid, { ...existing, email: hint.email });
      }
      continue;
    }
    const cleanEmail = (hint.email || `${hint.uid}@auverse.local`).trim();
    const cleanName = (hint.displayName || cleanEmail.split('@')[0] || 'AU Creator').trim();
    const role: UserRole = isOwnerEmail(cleanEmail)
      ? 'owner'
      : hint.role || 'creator';
    byUid.set(hint.uid, {
      uid: hint.uid,
      displayName: cleanName,
      username: deriveDefaultUsername(cleanName, cleanEmail),
      email: cleanEmail,
      photoURL: hint.photoURL,
      role,
      verifiedCreator: isOwnerEmail(cleanEmail) || role === 'verified_creator',
      status: 'active',
      loginHistory: [],
      fromLoginLogOnly: true,
      createdAt: hint.createdAt || new Date().toISOString(),
      updatedAt: hint.createdAt || new Date().toISOString(),
    });
  }

  return Array.from(byUid.values()).sort((a, b) => {
    const aTime = new Date(a.createdAt).getTime() || 0;
    const bTime = new Date(b.createdAt).getTime() || 0;
    if (bTime !== aTime) return bTime - aTime;
    const aLast = new Date(a.lastLoginAt || a.updatedAt).getTime() || 0;
    const bLast = new Date(b.lastLoginAt || b.updatedAt).getTime() || 0;
    return bLast - aLast;
  });
}

function mapLoginEvent(id: string, data: Record<string, unknown>): LoginEventRecord {
  const methodRaw = data.method;
  const method: LoginEventMethod =
    methodRaw === 'google' || methodRaw === 'signup' ? methodRaw : 'password';
  return {
    id,
    uid: String(data.uid || ''),
    email: String(data.email || ''),
    displayName: String(data.displayName || 'AU Creator'),
    method,
    emailVerified: Boolean(data.emailVerified),
    deviceLabel: String(data.deviceLabel || 'Web Client'),
    createdAt: toIso(data.createdAt),
  };
}

export function subscribeUserLoginEvents(
  uid: string,
  opts: {
    maxEvents?: number;
    onData: (events: LoginEventRecord[]) => void;
    onError: (err: unknown) => void;
  }
): Unsubscribe {
  const maxEvents = opts.maxEvents ?? 50;
  let activeUnsub: Unsubscribe = () => undefined;
  let usingFallback = false;

  const startFallback = () => {
    usingFallback = true;
    const fallbackQ = query(
      collection(db, 'login_events'),
      where('uid', '==', uid),
      limit(Math.max(maxEvents, 100))
    );
    activeUnsub = onSnapshot(
      fallbackQ,
      (snap) => {
        const list = snap.docs
          .map((d) => mapLoginEvent(d.id, d.data() as Record<string, unknown>))
          .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
          .slice(0, maxEvents);
        opts.onData(list);
      },
      (err) => opts.onError(err)
    );
  };

  const primaryQ = query(
    collection(db, 'login_events'),
    where('uid', '==', uid),
    orderBy('createdAt', 'desc'),
    limit(maxEvents)
  );

  activeUnsub = onSnapshot(
    primaryQ,
    (snap) => {
      const list = snap.docs.map((d) =>
        mapLoginEvent(d.id, d.data() as Record<string, unknown>)
      );
      opts.onData(list);
    },
    (err) => {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      if (!usingFallback && code === 'failed-precondition') {
        activeUnsub();
        startFallback();
        return;
      }
      opts.onError(err);
    }
  );

  return () => activeUnsub();
}

export function subscribeRecentLoginEvents(opts: {
  maxEvents?: number;
  onData: (events: LoginEventRecord[]) => void;
  onError: (err: unknown) => void;
}): Unsubscribe {
  const maxEvents = opts.maxEvents ?? 250;
  const q = query(
    collection(db, 'login_events'),
    orderBy('createdAt', 'desc'),
    limit(maxEvents)
  );
  return onSnapshot(
    q,
    (snap) => {
      opts.onData(
        snap.docs.map((d) => mapLoginEvent(d.id, d.data() as Record<string, unknown>))
      );
    },
    (err) => {
      console.error('[subscribeRecentLoginEvents] Listener error:', err);
      opts.onError(err);
    }
  );
}

export async function syncAuthUsersToFirestore(_idToken?: string): Promise<{
  ok: boolean;
  scanned: number;
  created: number;
  skipped: number;
}> {
  const callerEmail = auth.currentUser?.email || '';
  const callerIsOwner = isOwnerEmail(callerEmail);

  const [usersSnap, eventsSnap, profilesSnap] = await Promise.all([
    getDocs(query(collection(db, 'users'), limit(1000))),
    getDocs(query(collection(db, 'login_events'), orderBy('createdAt', 'desc'), limit(500))).catch(
      () => null
    ),
    getDocs(query(collection(db, 'public_profiles'), limit(500))).catch(() => null),
  ]);

  const existingUids = new Set(usersSnap.docs.map((d) => d.id));

  const eventsByUid = new Map<string, LoginEventRecord[]>();
  if (eventsSnap) {
    for (const d of eventsSnap.docs) {
      const ev = mapLoginEvent(d.id, d.data() as Record<string, unknown>);
      if (!ev.uid || !/^[a-zA-Z0-9_-]{1,128}$/.test(ev.uid)) continue;
      const list = eventsByUid.get(ev.uid) || [];
      list.push(ev);
      eventsByUid.set(ev.uid, list);
    }
  }

  const profileByUid = new Map<string, Record<string, unknown>>();
  if (profilesSnap) {
    for (const d of profilesSnap.docs) {
      if (!/^[a-zA-Z0-9_-]{1,128}$/.test(d.id)) continue;
      profileByUid.set(d.id, d.data() as Record<string, unknown>);
    }
  }

  const candidateUids = new Set<string>([
    ...eventsByUid.keys(),
    ...profileByUid.keys(),
  ]);

  let scanned = 0;
  let created = 0;
  let skipped = 0;

  for (const uid of candidateUids) {
    scanned += 1;
    if (existingUids.has(uid)) {
      skipped += 1;
      continue;
    }

    const evs = (eventsByUid.get(uid) || []).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    const latestEv = evs[0];
    const pub = profileByUid.get(uid);

    const email = (
      (latestEv?.email || '').trim() ||
      `${uid}@auverse.local`
    ).slice(0, 200);

    if (isOwnerEmail(email) && !callerIsOwner) {
      skipped += 1;
      continue;
    }

    const displayName = (
      (typeof pub?.displayName === 'string' && pub.displayName.trim()) ||
      (latestEv?.displayName || '').trim() ||
      email.split('@')[0] ||
      'AU Creator'
    ).slice(0, 100);

    const username = (
      (typeof pub?.username === 'string' && pub.username.trim()) ||
      deriveDefaultUsername(displayName, email)
    ).slice(0, 64);

    const pubRole = typeof pub?.role === 'string' ? pub.role : 'creator';
    const role: UserRole = isOwnerEmail(email)
      ? 'owner'
      : pubRole === 'verified_creator' || pubRole === 'reader' || pubRole === 'user'
        ? (pubRole as UserRole)
        : 'creator';

    const authProvider: AuthProvider | undefined = latestEv
      ? latestEv.method === 'google'
        ? 'google'
        : 'password'
      : undefined;

    const payload = stripUndefinedDeep({
      uid,
      displayName,
      username,
      email,
      ...(typeof pub?.photoURL === 'string' && pub.photoURL
        ? { photoURL: pub.photoURL.slice(0, 240000) }
        : {}),
      role,
      verifiedCreator: role === 'owner' || role === 'verified_creator' || Boolean(pub?.verifiedCreator),
      status: 'active',
      ...(authProvider ? { authProvider } : {}),
      ...(typeof latestEv?.emailVerified === 'boolean'
        ? { emailVerified: latestEv.emailVerified }
        : {}),
      ...(latestEv?.createdAt
        ? {
            lastLoginAt: latestEv.createdAt.slice(0, 64),
            lastActiveAt: latestEv.createdAt.slice(0, 64),
          }
        : {}),
      ...(latestEv?.deviceLabel
        ? { lastDeviceLabel: latestEv.deviceLabel.slice(0, 160) }
        : {}),
      loginHistory: evs.slice(0, 20).map((e) => ({
        time: e.createdAt,
        method: e.method,
        device: e.deviceLabel,
      })),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    try {
      await setDoc(doc(db, 'users', uid), payload);
      created += 1;
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code || '')
          : '';
      if (code === 'permission-denied' || code === 'firestore/permission-denied') {
        throw new Error(
          'Permission denied creating missing user documents. Please publish the updated firestore.rules in Firebase Console.'
        );
      }
      console.warn(`[syncAuthUsersToFirestore] Skipped users/${uid}:`, err);
      skipped += 1;
    }
  }

  return {
    ok: true,
    scanned,
    created,
    skipped,
  };
}

export async function updateUserRoleAdmin(
  uid: string,
  role: UserRole,
  actor?: {
    actorId?: string;
    actorName?: string;
    actorPhotoUrl?: string;
    skipNotification?: boolean;
  }
): Promise<void> {
  const clean = cleanId(uid);
  const path = `users/${clean}`;
  const verifiedFlag = role === 'verified_creator' || isStaffRole(role);
  try {
    const userRef = doc(db, 'users', clean);
    let userSnap = await getDoc(userRef);
    const prevRole = userSnap.exists() ? String(userSnap.data().role || 'creator') : 'creator';
    if (userSnap.exists()) {
      await updateDoc(userRef, {
        role,
        verifiedCreator: verifiedFlag,
        updatedAt: serverTimestamp(),
      });
    } else {
      const evSnap = await getDocs(
        query(collection(db, 'login_events'), where('uid', '==', clean), limit(5))
      ).catch(() => null);
      const latestEv = evSnap && !evSnap.empty
        ? (evSnap.docs[0].data() as Record<string, unknown>)
        : {};
      const email = String(latestEv.email || `${clean}@auverse.local`).trim().slice(0, 200);
      const displayName =
        String(latestEv.displayName || email.split('@')[0] || 'AU Creator')
          .trim()
          .slice(0, 100) || 'AU Creator';
      const username = deriveDefaultUsername(displayName, email);
      await setDoc(
        userRef,
        stripUndefinedDeep({
          uid: clean,
          displayName,
          username,
          email,
          role,
          verifiedCreator: verifiedFlag,
          status: 'active',
          authProvider: latestEv.method === 'google' ? 'google' : 'password',
          ...(typeof latestEv.emailVerified === 'boolean'
            ? { emailVerified: latestEv.emailVerified }
            : {}),
          loginHistory: [],
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
      userSnap = await getDoc(userRef);
    }
    const pubRef = doc(db, 'public_profiles', clean);
    const pubSnap = await getDoc(pubRef).catch(() => null);
    if (pubSnap?.exists()) {
      await updateDoc(pubRef, {
        role,
        verifiedCreator: verifiedFlag,
        updatedAt: serverTimestamp(),
      }).catch(() => undefined);
    } else if (userSnap.exists()) {
      const u = userSnap.data() || {};
      const displayName = String(u.displayName || 'AU Creator').slice(0, 100);
      const email = String(u.email || '');
      const username =
        typeof u.username === 'string' && u.username.trim()
          ? u.username.trim().slice(0, 64)
          : deriveDefaultUsername(displayName, email);
      await setDoc(
        pubRef,
        stripUndefinedDeep({
          uid: clean,
          displayName,
          username,
          ...(typeof u.photoURL === 'string' && u.photoURL ? { photoURL: u.photoURL } : {}),
          ...(typeof u.bannerUrl === 'string' ? { bannerUrl: u.bannerUrl } : {}),
          ...(typeof u.bannerPosition === 'string' ? { bannerPosition: u.bannerPosition } : {}),
          bio: typeof u.bio === 'string' ? u.bio : '',
          role,
          verifiedCreator: verifiedFlag,
          status: typeof u.status === 'string' ? u.status : 'active',
          privacy:
            u.privacy && typeof u.privacy === 'object' ? u.privacy : DEFAULT_PRIVACY_SETTINGS,
          ...(u.profileEffect && typeof u.profileEffect === 'object'
            ? {
                profileEffect: sanitizeProfileEffectPayload(
                  u.profileEffect as Partial<ProfileEffectSettings>
                ),
              }
            : {}),
          followersCount: 0,
          followingCount: 0,
          online: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      ).catch(() => undefined);
    }

    if (!actor?.skipNotification && prevRole !== role) {
      const notifId = cleanId(
        `ntf_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`
      );
      const roleLabel = formatRoleLabel(role);
      const actorName = (actor?.actorName || auth.currentUser?.displayName || 'AUVERSE Staff').slice(
        0,
        100
      );
      await setDoc(
        doc(db, 'notifications', notifId),
        stripUndefinedDeep({
          id: notifId,
          userId: clean,
          type: 'role_update',
          actorId: actor?.actorId || auth.currentUser?.uid,
          actorName,
          actorPhotoUrl: actor?.actorPhotoUrl ? actor.actorPhotoUrl.slice(0, 200000) : undefined,
          title: `Your role has been updated to ${roleLabel}`,
          message: `${actorName} updated your account role to ${roleLabel}.`,
          targetType: 'profile',
          targetId: clean,
          read: false,
          archived: false,
          createdAt: serverTimestamp(),
        })
      ).catch(() => undefined);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function listAdminInvites(): Promise<AdminInviteRecord[]> {
  const path = 'admin_invites';
  try {
    const snap = await getDocs(collection(db, path));
    return snap.docs
      .map((d) => {
        const data = d.data();
        const role = data.role;
        const status =
          data.status === 'accepted' || data.status === 'declined' ? data.status : 'pending';
        return {
          email: String(data.email || d.id),
          invitedBy: String(data.invitedBy || 'arce'),
          invitedById: typeof data.invitedById === 'string' ? data.invitedById : undefined,
          role: (
            role === 'super_admin' ||
            role === 'admin' ||
            role === 'moderator' ||
            role === 'content_moderator' ||
            role === 'community_manager'
              ? role
              : 'admin'
          ) as AdminInviteRecord['role'],
          status,
          respondedAt: data.respondedAt ? toIso(data.respondedAt) : undefined,
          createdAt: toIso(data.createdAt),
        };
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addOrPromoteAdminByEmail(input: {
  email: string;
  invitedBy: string;
  actorId?: string;
  actorPhotoUrl?: string;
  role?: AdminInviteRecord['role'];
}): Promise<{ status: 'invited' | 'already_owner'; uid?: string }> {
  const cleanEmail = input.email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    throw new Error('Please enter a valid email address.');
  }
  if (isOwnerEmail(cleanEmail)) {
    return { status: 'already_owner' };
  }

  const targetRole: AdminInviteRecord['role'] = input.role || 'admin';
  const invitePath = `admin_invites/${cleanEmail}`;
  const inviteRef = doc(db, 'admin_invites', cleanEmail);
  const invitedByName = (input.invitedBy.trim() || 'arce').slice(0, 100);
  const invitedById = (input.actorId || auth.currentUser?.uid || '').trim() || undefined;
  try {
    const existingInvite = await getDoc(inviteRef);
    if (existingInvite.exists()) {
      await updateDoc(
        inviteRef,
        stripUndefinedDeep({
          invitedBy: invitedByName,
          ...(invitedById ? { invitedById } : {}),
          role: targetRole,
          status: 'pending',
          updatedAt: serverTimestamp(),
        })
      );
    } else {
      await setDoc(
        inviteRef,
        stripUndefinedDeep({
          email: cleanEmail,
          invitedBy: invitedByName,
          ...(invitedById ? { invitedById } : {}),
          role: targetRole,
          status: 'pending',
          createdAt: serverTimestamp(),
        })
      );
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, invitePath);
  }

  try {
    let matchedUid: string | null = null;
    let matchedEmail = cleanEmail;
    const emailQuerySnap = await getDocs(
      query(collection(db, 'users'), where('email', '==', cleanEmail))
    ).catch(() => null);
    if (emailQuerySnap && !emailQuerySnap.empty) {
      matchedUid = emailQuerySnap.docs[0].id;
      matchedEmail = String(emailQuerySnap.docs[0].data().email || cleanEmail);
    } else {
      const existingUsers = await listAllUsersAdmin().catch(() => [] as AdminUserRecord[]);
      const matched = existingUsers.find((u) => u.email.trim().toLowerCase() === cleanEmail);
      if (matched) {
        matchedUid = matched.uid;
        matchedEmail = matched.email;
      } else {
        const logSnap = await getDocs(
          query(collection(db, 'login_events'), where('email', '==', cleanEmail), limit(5))
        ).catch(() => null);
        if (logSnap && !logSnap.empty) {
          matchedUid = String(logSnap.docs[0].data().uid || '').trim() || null;
        }
      }
    }

    if (matchedUid && !isOwnerEmail(matchedEmail)) {
      const roleLabel = formatRoleLabel(targetRole);
      const notifId = cleanId(
        `ntf_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`
      );
      await setDoc(
        doc(db, 'notifications', notifId),
        stripUndefinedDeep({
          id: notifId,
          userId: cleanId(matchedUid),
          type: 'role_invite',
          actorId: invitedById,
          actorName: invitedByName,
          actorPhotoUrl: input.actorPhotoUrl ? input.actorPhotoUrl.slice(0, 200000) : undefined,
          title: `Role invitation: ${roleLabel}`,
          message: `${invitedByName} invited you to take on the ${roleLabel} role on AUVERSE Studio.`,
          targetType: 'profile',
          targetId: cleanId(matchedUid),
          invitedRole: targetRole,
          inviteStatus: 'pending',
          inviteEmail: cleanEmail,
          read: false,
          archived: false,
          createdAt: serverTimestamp(),
        })
      ).catch(() => undefined);

      return { status: 'invited', uid: matchedUid };
    }
  } catch (err) {
    console.warn('Role invite notification check notice:', err);
  }

  return { status: 'invited' };
}

export async function respondToRoleInvite(input: {
  notificationId: string;
  uid: string;
  email: string;
  displayName: string;
  decision: 'accept' | 'decline';
  invitedRole?: UserRole;
  actorId?: string;
}): Promise<{ status: 'accepted' | 'declined'; role?: UserRole }> {
  const cleanUid = cleanId(input.uid);
  const cleanEmail = input.email.trim().toLowerCase();
  const notifRef = doc(db, 'notifications', cleanId(input.notificationId));
  const inviteRef = cleanEmail ? doc(db, 'admin_invites', cleanEmail) : null;

  const inviteSnap = inviteRef ? await getDoc(inviteRef).catch(() => null) : null;
  const inviteData = inviteSnap?.exists() ? (inviteSnap.data() as Record<string, unknown>) : null;
  const currentInviteStatus =
    typeof inviteData?.status === 'string' ? inviteData.status : 'pending';

  const resolvedRole = (
    (typeof inviteData?.role === 'string' ? inviteData.role : undefined) ||
    input.invitedRole ||
    'creator'
  ) as UserRole;

  if (inviteData && (currentInviteStatus === 'accepted' || currentInviteStatus === 'declined')) {
    await updateDoc(notifRef, {
      inviteStatus: currentInviteStatus,
      read: true,
    }).catch(() => undefined);
    return {
      status: currentInviteStatus,
      ...(currentInviteStatus === 'accepted' ? { role: resolvedRole } : {}),
    };
  }

  const inviterUid =
    (typeof inviteData?.invitedById === 'string' && inviteData.invitedById) ||
    input.actorId ||
    undefined;
  const roleLabel = formatRoleLabel(resolvedRole);

  if (input.decision === 'accept') {
    if (!inviteSnap?.exists()) {
      throw new Error('This role invitation is no longer active or was revoked.');
    }
    if (
      resolvedRole !== 'super_admin' &&
      resolvedRole !== 'admin' &&
      resolvedRole !== 'moderator' &&
      resolvedRole !== 'content_moderator' &&
      resolvedRole !== 'community_manager'
    ) {
      throw new Error('Invalid invited role.');
    }

    const userRef = doc(db, 'users', cleanUid);
    const userSnap = await getDoc(userRef);
    if (userSnap.exists()) {
      await updateDoc(userRef, {
        role: resolvedRole,
        verifiedCreator: true,
        updatedAt: serverTimestamp(),
      });
    } else {
      const displayName = (input.displayName || cleanEmail.split('@')[0] || 'AU Creator').slice(0, 100);
      await setDoc(userRef, {
        uid: cleanUid,
        displayName,
        username: deriveDefaultUsername(displayName, cleanEmail),
        email: cleanEmail,
        role: resolvedRole,
        verifiedCreator: true,
        status: 'active',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    const pubRef = doc(db, 'public_profiles', cleanUid);
    const pubSnap = await getDoc(pubRef).catch(() => null);
    if (pubSnap?.exists()) {
      await updateDoc(pubRef, {
        role: resolvedRole,
        verifiedCreator: true,
        updatedAt: serverTimestamp(),
      });
    } else {
      const displayName = (input.displayName || cleanEmail.split('@')[0] || 'AU Creator').slice(0, 100);
      await setDoc(pubRef, {
        uid: cleanUid,
        displayName,
        username: deriveDefaultUsername(displayName, cleanEmail),
        bio: '',
        role: resolvedRole,
        verifiedCreator: true,
        status: 'active',
        privacy: DEFAULT_PRIVACY_SETTINGS,
        followersCount: 0,
        followingCount: 0,
        online: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    if (inviterUid && inviterUid !== cleanUid) {
      const respNotifId = cleanId(
        `ntf_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`
      );
      await setDoc(
        doc(db, 'notifications', respNotifId),
        stripUndefinedDeep({
          id: respNotifId,
          userId: cleanId(inviterUid),
          type: 'role_invite_response',
          actorId: cleanUid,
          actorName: (input.displayName || cleanEmail).slice(0, 100),
          title: `Role invitation accepted (${roleLabel})`,
          message: `${input.displayName || cleanEmail} accepted your invitation to become ${roleLabel}.`,
          targetType: 'profile',
          targetId: cleanUid,
          read: false,
          archived: false,
          createdAt: serverTimestamp(),
        })
      ).catch(() => undefined);
    }

    if (inviteRef && inviteSnap?.exists()) {
      await updateDoc(inviteRef, {
        status: 'accepted',
        respondedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }).catch(() => undefined);
    }

    await updateDoc(notifRef, {
      inviteStatus: 'accepted',
      read: true,
    }).catch(async () => {
      await updateDoc(notifRef, { read: true }).catch(() => undefined);
    });

    const userNotifs = await getDocs(
      query(collection(db, 'notifications'), where('userId', '==', cleanUid))
    ).catch(() => null);
    if (userNotifs) {
      await Promise.all(
        userNotifs.docs
          .filter((d) => {
            if (d.id === notifRef.id) return false;
            const data = d.data();
            return (
              data.type === 'role_invite' &&
              (typeof data.inviteStatus !== 'string' || data.inviteStatus === 'pending')
            );
          })
          .map((d) =>
            updateDoc(d.ref, { inviteStatus: 'accepted', read: true }).catch(async () => {
              await updateDoc(d.ref, { read: true }).catch(() => undefined);
            })
          )
      );
    }

    return { status: 'accepted', role: resolvedRole };
  }

  // Decline branch
  if (inviterUid && inviterUid !== cleanUid && inviteSnap?.exists()) {
    const respNotifId = cleanId(
      `ntf_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`
    );
    await setDoc(
      doc(db, 'notifications', respNotifId),
      stripUndefinedDeep({
        id: respNotifId,
        userId: cleanId(inviterUid),
        type: 'role_invite_response',
        actorId: cleanUid,
        actorName: (input.displayName || cleanEmail).slice(0, 100),
        title: `Role invitation declined (${roleLabel})`,
        message: `${input.displayName || cleanEmail} declined your invitation for the ${roleLabel} role.`,
        targetType: 'profile',
        targetId: cleanUid,
        read: false,
        archived: false,
        createdAt: serverTimestamp(),
      })
    ).catch(() => undefined);
  }

  if (inviteRef && inviteSnap?.exists()) {
    await updateDoc(inviteRef, {
      status: 'declined',
      respondedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    }).catch(() => undefined);
  }

  await updateDoc(notifRef, {
    inviteStatus: 'declined',
    read: true,
  }).catch(async () => {
    await updateDoc(notifRef, { read: true }).catch(() => undefined);
  });

  const userNotifs = await getDocs(
    query(collection(db, 'notifications'), where('userId', '==', cleanUid))
  ).catch(() => null);
  if (userNotifs) {
    await Promise.all(
      userNotifs.docs
        .filter((d) => {
          if (d.id === notifRef.id) return false;
          const data = d.data();
          return (
            data.type === 'role_invite' &&
            (typeof data.inviteStatus !== 'string' || data.inviteStatus === 'pending')
          );
        })
        .map((d) =>
          updateDoc(d.ref, { inviteStatus: 'declined', read: true }).catch(async () => {
            await updateDoc(d.ref, { read: true }).catch(() => undefined);
          })
        )
    );
  }

  return { status: 'declined' };
}

export async function removeAdminInvite(email: string): Promise<void> {
  const cleanEmail = email.trim().toLowerCase();
  const path = `admin_invites/${cleanEmail}`;
  try {
    await deleteDoc(doc(db, 'admin_invites', cleanEmail));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function listAllProjectsAdmin(): Promise<AdminProjectSummary[]> {
  const path = 'projects';
  try {
    const snap = await getDocs(collection(db, path));
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ownerId: String(data.ownerId || ''),
          name: String(data.name || 'Untitled Project'),
          category: String(data.category || 'General'),
          panelCount: Number(data.panelCount || 0),
          characterCount: Number(data.characterCount || 0),
          version: Number(data.version || 1),
          isArchived: Boolean(data.isArchived),
          updatedAt: toIso(data.updatedAt),
        };
      })
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

function mapAnnouncement(id: string, data: Record<string, unknown>): AnnouncementRecord {
  const cat = String(data.category || 'Announcement') as AnnouncementCategory;
  return {
    id,
    title: String(data.title || ''),
    body: String(data.body || ''),
    category: cat,
    authorId: String(data.authorId || ''),
    authorName: String(data.authorName || 'arce'),
    authorUsername: String(data.authorUsername || 'arce'),
    authorRole: normalizeRole(data.authorRole || 'admin'),
    authorPhotoUrl:
      typeof data.authorPhotoUrl === 'string' ? data.authorPhotoUrl : undefined,
    pinned: Boolean(data.pinned),
    emergency: Boolean(data.emergency),
    active: data.active !== false,
    targetAudience:
      data.targetAudience === 'verified_creators' ||
      data.targetAudience === 'moderators' ||
      data.targetAudience === 'selected_users'
        ? data.targetAudience
        : 'everyone',
    targetUserIds: Array.isArray(data.targetUserIds)
      ? data.targetUserIds.map(String)
      : [],
    scheduledFor:
      typeof data.scheduledFor === 'string' ? data.scheduledFor : undefined,
    actionLabel:
      typeof data.actionLabel === 'string' ? data.actionLabel : undefined,
    actionUrl: typeof data.actionUrl === 'string' ? data.actionUrl : undefined,
    createdAt: toIso(data.createdAt),
    updatedAt: toIso(data.updatedAt || data.createdAt),
  };
}

export async function listAnnouncements(): Promise<AnnouncementRecord[]> {
  const path = 'announcements';
  try {
    const snap = await getDocs(collection(db, path));
    return snap.docs
      .map((d) => mapAnnouncement(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => {
        if (a.emergency !== b.emergency) return a.emergency ? -1 : 1;
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function publishAnnouncement(input: {
  title: string;
  body: string;
  authorId?: string;
  authorName: string;
  authorUsername?: string;
  authorRole?: UserRole;
  authorPhotoUrl?: string;
  category?: AnnouncementCategory;
  pinned?: boolean;
  emergency?: boolean;
  active?: boolean;
  targetAudience?: AnnouncementRecord['targetAudience'];
  targetUserIds?: string[];
  scheduledFor?: string;
  actionLabel?: string;
  actionUrl?: string;
}): Promise<string> {
  const announcementId = cleanId(
    `ann_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`
  );
  const path = `announcements/${announcementId}`;
  try {
    await setDoc(doc(db, 'announcements', announcementId), stripUndefinedDeep({
      id: announcementId,
      title: input.title.trim().slice(0, 140),
      body: input.body.trim().slice(0, 1200),
      category: (input.category || 'Announcement').slice(0, 48),
      authorId: input.authorId ? cleanId(input.authorId) : undefined,
      authorName: (input.authorName.trim() || 'arce').slice(0, 100),
      authorUsername: (input.authorUsername || 'arce').slice(0, 64),
      authorRole: input.authorRole || 'admin',
      authorPhotoUrl: input.authorPhotoUrl
        ? input.authorPhotoUrl.slice(0, 240000)
        : undefined,
      pinned: Boolean(input.pinned),
      emergency: Boolean(input.emergency),
      active: input.active !== false,
      targetAudience: input.targetAudience || 'everyone',
      targetUserIds: (input.targetUserIds || []).slice(0, 50),
      scheduledFor: input.scheduledFor ? input.scheduledFor.slice(0, 64) : undefined,
      actionLabel: input.actionLabel ? input.actionLabel.trim().slice(0, 60) : undefined,
      actionUrl: input.actionUrl ? input.actionUrl.trim().slice(0, 400) : undefined,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    }));
    return announcementId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateAnnouncement(
  announcementId: string,
  patch: Partial<{
    title: string;
    body: string;
    category: AnnouncementCategory;
    pinned: boolean;
    emergency: boolean;
    active: boolean;
    targetAudience: AnnouncementRecord['targetAudience'];
    targetUserIds: string[];
    scheduledFor: string;
    actionLabel: string;
    actionUrl: string;
  }>
): Promise<void> {
  const clean = cleanId(announcementId);
  const path = `announcements/${clean}`;
  try {
    await updateDoc(
      doc(db, 'announcements', clean),
      stripUndefinedDeep({
        ...(patch.title !== undefined ? { title: patch.title.trim().slice(0, 140) } : {}),
        ...(patch.body !== undefined ? { body: patch.body.trim().slice(0, 1200) } : {}),
        ...(patch.category !== undefined ? { category: patch.category.slice(0, 48) } : {}),
        ...(patch.pinned !== undefined ? { pinned: Boolean(patch.pinned) } : {}),
        ...(patch.emergency !== undefined ? { emergency: Boolean(patch.emergency) } : {}),
        ...(patch.active !== undefined ? { active: Boolean(patch.active) } : {}),
        ...(patch.targetAudience !== undefined ? { targetAudience: patch.targetAudience } : {}),
        ...(patch.targetUserIds !== undefined
          ? { targetUserIds: patch.targetUserIds.slice(0, 50) }
          : {}),
        ...(patch.scheduledFor !== undefined
          ? { scheduledFor: patch.scheduledFor.slice(0, 64) }
          : {}),
        ...(patch.actionLabel !== undefined
          ? { actionLabel: patch.actionLabel.slice(0, 60) }
          : {}),
        ...(patch.actionUrl !== undefined ? { actionUrl: patch.actionUrl.slice(0, 400) } : {}),
        updatedAt: serverTimestamp(),
      })
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteAnnouncement(announcementId: string): Promise<void> {
  const clean = cleanId(announcementId);
  const path = `announcements/${clean}`;
  try {
    await deleteDoc(doc(db, 'announcements', clean));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

function mapPublishedAu(id: string, data: Record<string, unknown>): PublishedAuRecord {
  let panels: Panel[] = [];
  let characters: Character[] = [];
  try {
    panels = JSON.parse(String(data.panelsJson || '[]')) as Panel[];
    characters = JSON.parse(String(data.charactersJson || '[]')) as Character[];
  } catch {
    panels = [];
    characters = [];
  }
  const authorRole = normalizeRole(data.authorRole);
  const wordCount =
    typeof data.wordCount === 'number'
      ? data.wordCount
      : estimatePanelsWordCount(panels);
  const readingTimeMinutes =
    typeof data.readingTimeMinutes === 'number'
      ? data.readingTimeMinutes
      : Math.max(1, Math.ceil(wordCount / 180));

  return {
    id,
    projectId: String(data.projectId || ''),
    authorId: String(data.authorId || ''),
    authorName: String(data.authorName || 'AU Creator'),
    authorUsername:
      typeof data.authorUsername === 'string' ? data.authorUsername : undefined,
    authorRole,
    authorPhotoUrl:
      typeof data.authorPhotoUrl === 'string' ? data.authorPhotoUrl : undefined,
    title: String(data.title || 'Untitled AU'),
    subtitle: typeof data.subtitle === 'string' ? data.subtitle : undefined,
    synopsis: String(data.synopsis || ''),
    category: String(data.category || 'General AU'),
    tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
    triggerWarnings: Array.isArray(data.triggerWarnings)
      ? data.triggerWarnings.map(String)
      : [],
    coverColor: String(data.coverColor || 'from-sky-500/25 to-slate-950'),
    coverImageUrl:
      typeof data.coverImageUrl === 'string' ? data.coverImageUrl : undefined,
    bannerImageUrl:
      typeof data.bannerImageUrl === 'string' ? data.bannerImageUrl : undefined,
    status:
      data.status === 'completed' || data.status === 'hiatus' || data.status === 'cancelled'
        ? data.status
        : 'ongoing',
    visibility:
      data.visibility === 'unlisted' || data.visibility === 'private'
        ? data.visibility
        : 'public',
    readingDirection:
      data.readingDirection === 'rtl' || data.readingDirection === 'vertical'
        ? data.readingDirection
        : 'ltr',
    language: String(data.language || 'English'),
    wordCount,
    readingTimeMinutes,
    chapterCount: Number(data.chapterCount || 1),
    panelCount: Number(data.panelCount || panels.length || 0),
    characterCount: Number(data.characterCount || characters.length || 0),
    panels,
    characters,
    featured: Boolean(data.featured),
    isDraft: Boolean(data.isDraft),
    archived: Boolean(data.archived),
    scheduledPublishAt: (() => {
      const raw = data.scheduledPublishAt;
      if (!raw) return undefined;
      if (
        typeof raw === 'object' &&
        raw !== null &&
        'toDate' in raw &&
        typeof (raw as { toDate: () => Date }).toDate === 'function'
      ) {
        return (raw as { toDate: () => Date }).toDate().toISOString();
      }
      if (typeof raw === 'string' && raw.trim()) {
        const parsed = new Date(raw.trim());
        return Number.isNaN(parsed.getTime()) ? raw.trim() : parsed.toISOString();
      }
      return undefined;
    })(),
    moderationStatus:
      data.moderationStatus === 'hidden' ||
      data.moderationStatus === 'removed' ||
      data.moderationStatus === 'archived'
        ? data.moderationStatus
        : 'active',
    moderationReason:
      typeof data.moderationReason === 'string' ? data.moderationReason : undefined,
    commentsLocked: Boolean(data.commentsLocked),
    interactionsDisabled: Boolean(data.interactionsDisabled),
    shadowHidden: Boolean(data.shadowHidden),
    likesCount: Number(data.likesCount || 0),
    favoritesCount: Number(data.favoritesCount || 0),
    repostsCount: Number(data.repostsCount || 0),
    commentsCount: Number(data.commentsCount || 0),
    viewsCount: Number(data.viewsCount || 0),
    sharesCount: Number(data.sharesCount || 0),
    ratingSum: Number(data.ratingSum || 0),
    ratingCount: Number(data.ratingCount || 0),
    completedReadsCount: Number(data.completedReadsCount || 0),
    seriesId: typeof data.seriesId === 'string' && data.seriesId ? data.seriesId : undefined,
    seriesTitle:
      typeof data.seriesTitle === 'string' && data.seriesTitle ? data.seriesTitle : undefined,
    chapterNumber:
      typeof data.chapterNumber === 'number' && Number.isFinite(data.chapterNumber)
        ? data.chapterNumber
        : undefined,
    createdAt: toIso(data.createdAt),
    updatedAt: toIso(data.updatedAt),
  };
}

export function isPublishedAuScheduledFuture(
  au: Pick<PublishedAuRecord, 'scheduledPublishAt'>
): boolean {
  if (!au.scheduledPublishAt) return false;
  const ts = new Date(au.scheduledPublishAt).getTime();
  return !Number.isNaN(ts) && ts > Date.now();
}

export function isPublishedAuAccessibleViaDirectLink(
  au: PublishedAuRecord,
  viewerUid?: string | null,
  isStaff = false
): boolean {
  if (viewerUid && au.authorId === viewerUid) return true;
  if (isStaff) return true;
  if (au.isDraft || au.archived || au.shadowHidden) return false;
  if (au.moderationStatus === 'removed' || au.moderationStatus === 'hidden') return false;
  if (au.visibility && au.visibility !== 'public' && au.visibility !== 'unlisted') return false;
  if (isPublishedAuScheduledFuture(au)) return false;
  return true;
}

export async function publishProjectOnline(input: {
  project: Project;
  authorId: string;
  authorName: string;
  authorUsername?: string;
  authorRole: UserRole;
  authorPhotoUrl?: string | null;
  title: string;
  subtitle?: string;
  synopsis: string;
  category: string;
  tags: string[];
  triggerWarnings?: string[];
  coverImageUrl?: string;
  bannerImageUrl?: string;
  status?: AuStoryStatus;
  visibility?: AuVisibility;
  readingDirection?: ReadingDirection;
  language?: string;
  chapterCount?: number;
  isDraft?: boolean;
  archived?: boolean;
  scheduledPublishAt?: string;
  publishIdOverride?: string;
  seriesId?: string;
  seriesTitle?: string;
  chapterNumber?: number;
}): Promise<string> {
  const visiblePanels = input.project.panels
    .filter((p) => !p.hidden)
    .sort((a, b) => a.order - b.order);

  if (visiblePanels.length === 0) {
    throw new Error('Your project needs at least 1 visible panel before publishing online.');
  }

  const panelsJson = JSON.stringify(stripUndefinedDeep(visiblePanels));
  const charactersJson = JSON.stringify(stripUndefinedDeep(input.project.characters));
  const encoder = new TextEncoder();

  if (
    encoder.encode(panelsJson).length > 745000 ||
    encoder.encode(charactersJson).length > 145000
  ) {
    throw new Error(
      'This project exceeds the online publishing size limit. Try compressing or removing extra large inline photos.'
    );
  }

  let scheduledTimestamp: Timestamp | undefined;
  if (input.scheduledPublishAt && input.scheduledPublishAt.trim()) {
    const parsedSchedule = new Date(input.scheduledPublishAt.trim());
    if (Number.isNaN(parsedSchedule.getTime())) {
      throw new Error('Please choose a valid scheduled publish date and time.');
    }
    scheduledTimestamp = Timestamp.fromDate(parsedSchedule);
  }

  const publishId = input.publishIdOverride
    ? cleanId(input.publishIdOverride)
    : cleanId(`au_${input.authorId.slice(0, 8)}_${input.project.id}`);
  const path = `published_aus/${publishId}`;
  const docRef = doc(db, 'published_aus', publishId);

  // Check moderation lock so removed AUs cannot be deleted & republished as active
  const lockSnap = await getDoc(doc(db, 'moderation_locks', publishId)).catch(() => null);
  if (lockSnap?.exists() && !isStaffRole(input.authorRole)) {
    const lockReason = lockSnap.data()?.reason ? ` (${String(lockSnap.data()?.reason)})` : '';
    throw new Error(
      `This project was removed by moderation and cannot be republished${lockReason}. Submit an appeal from Appeals & Safety.`
    );
  }

  // Canonicalize author displayName / username / role from author's authoritative profile
  let canonicalName = input.authorName;
  let canonicalUsername = input.authorUsername;
  let canonicalRole: UserRole = input.authorRole;
  try {
    const [uSnap, pSnap] = await Promise.all([
      getDoc(doc(db, 'users', input.authorId)).catch(() => null),
      getDoc(doc(db, 'public_profiles', input.authorId)).catch(() => null),
    ]);
    const uData = uSnap?.exists() ? uSnap.data() : null;
    const pData = pSnap?.exists() ? pSnap.data() : null;
    if (uData?.publishingRestricted === true) {
      const exp = uData.suspendedUntil?.toDate?.()?.getTime?.();
      if (!exp || exp > Date.now()) {
        throw new Error('Your publishing privileges are currently restricted.');
      }
    }
    if (typeof uData?.displayName === 'string' && uData.displayName.trim()) {
      canonicalName = uData.displayName.trim();
    } else if (typeof pData?.displayName === 'string' && pData.displayName.trim()) {
      canonicalName = pData.displayName.trim();
    }
    if (typeof uData?.username === 'string' && uData.username.trim()) {
      canonicalUsername = uData.username.trim();
    } else if (typeof pData?.username === 'string' && pData.username.trim()) {
      canonicalUsername = pData.username.trim();
    }
    if (uData?.role) {
      const dbRole = normalizeRole(uData.role, typeof uData.email === 'string' ? uData.email : null);
      if (dbRole !== 'creator' || !uData.verifiedCreator) {
        canonicalRole = dbRole;
      } else {
        canonicalRole = 'verified_creator';
      }
    } else if (canonicalRole === 'verified_creator' && !pData?.verifiedCreator) {
      canonicalRole = 'creator';
    }
  } catch (err) {
    if (err instanceof Error && err.message.includes('restricted')) {
      throw err;
    }
  }

  let existingSnap;
  try {
    existingSnap = await getDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  const wordCount = Math.max(0, Math.round(estimatePanelsWordCount(visiblePanels)) || 0);
  const readingTimeMinutes = Math.max(1, Math.ceil(wordCount / 180));

  const rawSubtitle = input.subtitle?.trim() || '';
  const cleanSubtitle = rawSubtitle ? clampUtf8(rawSubtitle, 200) : undefined;
  const rawCoverImageUrl = input.coverImageUrl?.trim() || '';
  const rawBannerImageUrl = input.bannerImageUrl?.trim() || '';
  if (rawCoverImageUrl && encoder.encode(rawCoverImageUrl).length > 245000) {
    throw new Error('Cover image exceeds the 240 KB online publishing limit. Try a smaller image or URL.');
  }
  if (rawBannerImageUrl && encoder.encode(rawBannerImageUrl).length > 245000) {
    throw new Error('Banner image exceeds the 240 KB online publishing limit. Try a smaller image or URL.');
  }
  const cleanCoverImageUrl = rawCoverImageUrl || undefined;
  const cleanBannerImageUrl = rawBannerImageUrl || undefined;
  const rawAuthorPhoto = input.authorPhotoUrl?.trim() || '';
  const cleanAuthorPhotoUrl =
    rawAuthorPhoto && encoder.encode(rawAuthorPhoto).length <= 245000
      ? rawAuthorPhoto
      : undefined;
  const rawAuthorUsername = canonicalUsername?.trim() || '';
  const cleanAuthorUsername = rawAuthorUsername ? clampUtf8(rawAuthorUsername, 64) : undefined;

  const cleanSeriesTitle = input.seriesTitle?.trim()
    ? clampUtf8(input.seriesTitle.trim(), 120)
    : undefined;
  const cleanSeriesId = cleanSeriesTitle
    ? input.seriesId?.trim()
      ? cleanId(input.seriesId.trim()).slice(0, 100)
      : cleanId(`ser_${input.authorId.slice(0, 8)}_${cleanSeriesTitle.toLowerCase()}`).slice(0, 100)
    : undefined;
  const cleanChapterNumber =
    cleanSeriesTitle &&
    input.chapterNumber !== undefined &&
    Number.isFinite(Number(input.chapterNumber))
      ? Math.max(1, Math.min(999, Math.round(Number(input.chapterNumber))))
      : undefined;

  const baseFields = stripUndefinedDeep({
    authorName: clampUtf8(canonicalName.trim() || 'AU Creator', 100) || 'AU Creator',
    authorUsername: cleanAuthorUsername,
    authorRole: canonicalRole,
    authorPhotoUrl: cleanAuthorPhotoUrl,
    title: clampUtf8(input.title.trim() || input.project.name || 'Untitled AU', 140) || 'Untitled AU',
    subtitle: cleanSubtitle,
    synopsis: clampUtf8(input.synopsis.trim(), 1200),
    category: clampUtf8(input.category.trim() || 'General AU', 60) || 'General AU',
    tags: input.tags
      .slice(0, 15)
      .map((t) => clampUtf8(String(t).trim(), 40))
      .filter(Boolean),
    triggerWarnings: (input.triggerWarnings || [])
      .slice(0, 15)
      .map((t) => clampUtf8(String(t).trim(), 60))
      .filter(Boolean),
    coverColor: clampUtf8(input.project.coverColor || 'from-sky-500/25 to-slate-950', 80),
    coverImageUrl: cleanCoverImageUrl,
    bannerImageUrl: cleanBannerImageUrl,
    status: input.status || 'ongoing',
    visibility: input.visibility || 'public',
    readingDirection: input.readingDirection || 'ltr',
    language: clampUtf8((input.language || 'English').trim() || 'English', 32) || 'English',
    wordCount,
    readingTimeMinutes,
    chapterCount: Math.max(
      1,
      Number.isFinite(Number(input.chapterCount)) ? Math.round(Number(input.chapterCount)) : 1
    ),
    panelCount: visiblePanels.length,
    characterCount: input.project.characters.length,
    panelsJson,
    charactersJson,
    isDraft: Boolean(input.isDraft),
    archived: Boolean(input.archived),
    scheduledPublishAt: scheduledTimestamp,
    seriesId: cleanSeriesId,
    seriesTitle: cleanSeriesTitle,
    chapterNumber: cleanChapterNumber,
    updatedAt: serverTimestamp(),
  });

  try {
    if (!existingSnap.exists()) {
      await setDoc(docRef, {
        id: publishId,
        projectId: cleanId(input.project.id),
        authorId: input.authorId,
        ...baseFields,
        featured: false,
        moderationStatus: 'active',
        commentsLocked: false,
        interactionsDisabled: false,
        shadowHidden: false,
        likesCount: 0,
        favoritesCount: 0,
        repostsCount: 0,
        commentsCount: 0,
        viewsCount: 0,
        sharesCount: 0,
        ratingSum: 0,
        ratingCount: 0,
        completedReadsCount: 0,
        createdAt: serverTimestamp(),
      });
    } else {
      const existingData = existingSnap.data() || {};
      const updatePayload: Record<string, unknown> = { ...baseFields };
      if (!cleanSubtitle && 'subtitle' in existingData) {
        updatePayload.subtitle = deleteField();
      }
      if (!cleanCoverImageUrl && 'coverImageUrl' in existingData) {
        updatePayload.coverImageUrl = deleteField();
      }
      if (!cleanBannerImageUrl && 'bannerImageUrl' in existingData) {
        updatePayload.bannerImageUrl = deleteField();
      }
      if (!scheduledTimestamp && 'scheduledPublishAt' in existingData) {
        updatePayload.scheduledPublishAt = deleteField();
      }
      if (!cleanSeriesId && 'seriesId' in existingData) {
        updatePayload.seriesId = deleteField();
      }
      if (!cleanSeriesTitle && 'seriesTitle' in existingData) {
        updatePayload.seriesTitle = deleteField();
      }
      if (!cleanChapterNumber && 'chapterNumber' in existingData) {
        updatePayload.chapterNumber = deleteField();
      }
      await updateDoc(docRef, updatePayload);
    }
    return publishId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function listPublishedAus(opts?: {
  uid?: string;
  isStaff?: boolean;
}): Promise<PublishedAuRecord[]> {
  const path = 'published_aus';
  try {
    let docsToMap: Array<{ id: string; data: Record<string, unknown> }> = [];
    if (opts?.isStaff) {
      const snap = await getDocs(collection(db, path));
      docsToMap = snap.docs.map((d) => ({
        id: d.id,
        data: d.data() as Record<string, unknown>,
      }));
    } else if (!opts?.uid) {
      const pubSnap = await getDocs(
        query(
          collection(db, path),
          where('visibility', '==', 'public'),
          where('isDraft', '==', false),
          where('archived', '==', false),
          where('shadowHidden', '==', false),
          where('moderationStatus', '==', 'active')
        )
      );
      docsToMap = pubSnap.docs.map((d) => ({
        id: d.id,
        data: d.data() as Record<string, unknown>,
      }));
    } else {
      const [pubSnap, mineSnap] = await Promise.all([
        getDocs(
          query(
            collection(db, path),
            where('visibility', '==', 'public'),
            where('isDraft', '==', false),
            where('archived', '==', false),
            where('shadowHidden', '==', false),
            where('moderationStatus', '==', 'active')
          )
        ),
        getDocs(query(collection(db, path), where('authorId', '==', opts.uid))),
      ]);
      const seen = new Map<string, Record<string, unknown>>();
      for (const d of pubSnap.docs) seen.set(d.id, d.data() as Record<string, unknown>);
      for (const d of mineSnap.docs) seen.set(d.id, d.data() as Record<string, unknown>);
      docsToMap = Array.from(seen.entries()).map(([id, data]) => ({ id, data }));
    }
    return docsToMap
      .map((d) => mapPublishedAu(d.id, d.data))
      .sort((a, b) => {
        if (a.featured !== b.featured) return a.featured ? -1 : 1;
        return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
      });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function getPublishedAuById(
  publishId: string
): Promise<PublishedAuRecord | null> {
  const clean = cleanId(publishId);
  const path = `published_aus/${clean}`;
  try {
    const snap = await getDoc(doc(db, 'published_aus', clean));
    if (!snap.exists()) return null;
    return mapPublishedAu(snap.id, snap.data() as Record<string, unknown>);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function togglePublishedAuFeatured(publishId: string, featured: boolean): Promise<void> {
  const clean = cleanId(publishId);
  const path = `published_aus/${clean}`;
  try {
    await updateDoc(doc(db, 'published_aus', clean), {
      featured,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deletePublishedAu(publishId: string): Promise<void> {
  const clean = cleanId(publishId);
  const path = `published_aus/${clean}`;
  try {
    await deleteDoc(doc(db, 'published_aus', clean));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchPublishedAuLikes(
  publishId: string,
  currentUid: string
): Promise<{ count: number; likedByMe: boolean }> {
  const clean = cleanId(publishId);
  const path = `published_aus/${clean}/likes`;
  try {
    const snap = await getDocs(collection(db, path));
    return {
      count: snap.size,
      likedByMe: snap.docs.some((d) => d.id === currentUid),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function togglePublishedAuLike(
  publishId: string,
  currentUid: string,
  currentlyLiked: boolean,
  _nextCountHint?: number
): Promise<boolean> {
  const clean = cleanId(publishId);
  const likeRef = doc(db, `published_aus/${clean}/likes`, currentUid);
  const auRef = doc(db, 'published_aus', clean);
  const path = `published_aus/${clean}/likes/${currentUid}`;
  try {
    const batch = writeBatch(db);
    if (currentlyLiked) {
      batch.delete(likeRef);
      batch.update(auRef, { likesCount: increment(-1) });
      await batch.commit();
      return false;
    } else {
      batch.set(likeRef, {
        userId: currentUid,
        createdAt: serverTimestamp(),
      });
      batch.update(auRef, { likesCount: increment(1) });
      await batch.commit();
      return true;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function listPublishedAuComments(
  publishId: string
): Promise<PublishedAuCommentRecord[]> {
  const clean = cleanId(publishId);
  const path = `published_aus/${clean}/comments`;
  try {
    const snap = await getDocs(collection(db, path));
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          authorId: String(data.authorId || ''),
          authorName: String(data.authorName || 'Creator'),
          authorUsername:
            typeof data.authorUsername === 'string' ? data.authorUsername : undefined,
          authorRole: normalizeRole(data.authorRole),
          authorPhotoUrl:
            typeof data.authorPhotoUrl === 'string' ? data.authorPhotoUrl : undefined,
          parentId: typeof data.parentId === 'string' ? data.parentId : undefined,
          text: String(data.text || ''),
          pinned: Boolean(data.pinned),
          likesCount: Number(data.likesCount || 0),
          editedAt: typeof data.editedAt === 'string' ? data.editedAt : undefined,
          createdAt: toIso(data.createdAt),
        };
      })
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addPublishedAuComment(
  publishId: string,
  input: {
    authorId: string;
    authorName: string;
    authorUsername?: string;
    authorRole: UserRole;
    authorPhotoUrl?: string;
    parentId?: string;
    text: string;
  }
): Promise<string> {
  const clean = cleanId(publishId);
  const commentId = cleanId(
    `cmt_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`
  );
  const path = `published_aus/${clean}/comments/${commentId}`;

  // Resolve canonical name / username / role from author's real profile
  let canonicalName = input.authorName;
  let canonicalUsername = input.authorUsername;
  let canonicalRole: UserRole = input.authorRole;
  try {
    const [uSnap, pSnap] = await Promise.all([
      getDoc(doc(db, 'users', input.authorId)).catch(() => null),
      getDoc(doc(db, 'public_profiles', input.authorId)).catch(() => null),
    ]);
    const uData = uSnap?.exists() ? uSnap.data() : null;
    const pData = pSnap?.exists() ? pSnap.data() : null;
    if (typeof uData?.displayName === 'string' && uData.displayName.trim()) {
      canonicalName = uData.displayName.trim();
    } else if (typeof pData?.displayName === 'string' && pData.displayName.trim()) {
      canonicalName = pData.displayName.trim();
    }
    if (typeof uData?.username === 'string' && uData.username.trim()) {
      canonicalUsername = uData.username.trim();
    } else if (typeof pData?.username === 'string' && pData.username.trim()) {
      canonicalUsername = pData.username.trim();
    }
    if (uData?.role) {
      const dbRole = normalizeRole(uData.role, typeof uData.email === 'string' ? uData.email : null);
      canonicalRole = dbRole === 'creator' && uData.verifiedCreator ? 'verified_creator' : dbRole;
    } else if (canonicalRole === 'verified_creator' && !pData?.verifiedCreator) {
      canonicalRole = 'creator';
    }
  } catch {
    // Fallback to passed details if profile read blocked
  }

  try {
    const batch = writeBatch(db);
    batch.set(
      doc(db, `published_aus/${clean}/comments`, commentId),
      stripUndefinedDeep({
        id: commentId,
        authorId: input.authorId,
        authorName: (canonicalName.trim() || 'Creator').slice(0, 100),
        authorUsername: canonicalUsername
          ? canonicalUsername.trim().slice(0, 64)
          : undefined,
        authorRole: canonicalRole,
        authorPhotoUrl: input.authorPhotoUrl
          ? input.authorPhotoUrl.slice(0, 200000)
          : undefined,
        parentId: input.parentId ? cleanId(input.parentId) : undefined,
        text: input.text.trim().slice(0, 1000),
        pinned: false,
        likesCount: 0,
        createdAt: serverTimestamp(),
      })
    );
    batch.update(doc(db, 'published_aus', clean), {
      commentsCount: increment(1),
    });
    await batch.commit();
    return commentId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deletePublishedAuComment(
  publishId: string,
  commentId: string
): Promise<void> {
  const cleanPub = cleanId(publishId);
  const cleanCmt = cleanId(commentId);
  const path = `published_aus/${cleanPub}/comments/${cleanCmt}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, `published_aus/${cleanPub}/comments`, cleanCmt));
    batch.update(doc(db, 'published_aus', cleanPub), {
      commentsCount: increment(-1),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribePublishedAusAdmin(opts: {
  maxDocs?: number;
  onData: (aus: PublishedAuRecord[]) => void;
  onError?: (err: unknown) => void;
}): Unsubscribe {
  const q = query(collection(db, 'published_aus'), limit(opts.maxDocs ?? 500));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => mapPublishedAu(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => {
          if (a.featured !== b.featured) return a.featured ? -1 : 1;
          return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
        });
      opts.onData(list);
    },
    (err) => {
      console.error('[subscribePublishedAusAdmin] Listener error:', err);
      opts.onError?.(err);
    }
  );
}
