import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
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
import {
  cleanId,
  deriveDefaultUsername,
  normalizeRole,
  stripUndefinedDeep,
  toIso,
} from './firestoreSync';
import {
  AccountStatus,
  AdminNotificationRecord,
  AdminNotificationType,
  AdminUserSeedProfile,
  AnnouncementRecord,
  AppealRecord,
  AppealStatus,
  AuditLogRecord,
  BanType,
  DEFAULT_PRIVACY_SETTINGS,
  DEFAULT_PROFILE_EFFECT,
  DEFAULT_ROLE_PERMISSIONS,
  DEFAULT_STATS_PRIVACY,
  ModerationContentStatus,
  ModerationReportRecord,
  PermissionKey,
  ProfileEffectSettings,
  PublicProfileRecord,
  ReportCategory,
  ReportInternalNote,
  ReportPriority,
  ReportStatus,
  RolePermissionsMatrix,
  sanitizeProfileEffectPayload,
  SocialLinks,
  StatsPrivacySettings,
  ThemePreference,
  isStaffRole,
  UserBanRecord,
  UserNotificationRecord,
  UserNotificationType,
  UserPrivacySettings,
  UserRole,
  UserWarningRecord,
  VerificationRequestRecord,
  WarningLevel,
  WebsiteSettingsRecord,
  WRITING_STATUS_OPTIONS,
  WritingStatus,
  WriterStatsPrivacyLevel,
  isBanRecordActive,
} from '../types/moderation';
export { sanitizeProfileEffectPayload };

export const DEFAULT_WEBSITE_SETTINGS: WebsiteSettingsRecord = {
  id: 'global',
  maintenanceMode: false,
  maintenanceMessage:
    'AUVERSE Studio is undergoing scheduled maintenance. Please check back shortly.',
  homepageBannerTitle: 'Welcome to AUVERSE Studio',
  homepageBannerSubtitle:
    'Design, publish, and explore Alternate Universe chat stories, social threads, and visual narratives.',
  homepageBannerCta: 'Explore Community AUs',
  featuredCreatorIds: [],
  categories: [
    'Campus Romance',
    'Social Thread',
    'Visual AU',
    'Thriller / Drama',
    'Slice of Life',
    'Fantasy / Sci-Fi',
    'Mystery',
    'General AU',
  ],
  genres: [
    'Angst',
    'Fluff',
    'Slow Burn',
    'Mystery',
    'Sci-Fi',
    'Modern AU',
    'Soulmate AU',
    'Enemies to Lovers',
  ],
  popularTags: ['angst', 'slowburn', 'campus', 'textfic', 'twt-au', 'mystery', 'foundfamily'],
  communityGuidelines:
    'AUVERSE Studio is built for collaborative, creative Alternate Universe storytelling. Treat fellow writers, readers, and moderators with respect. Harassment, hate speech, doxxing, plagiarism, NSFW exploitation, and impersonation are prohibited.',
  termsOfService:
    'Creators retain rights to original writing and custom layouts published on AUVERSE Studio. By publishing online, you grant AUVERSE Studio permission to display your public AUs in the community Explore feed.',
  privacyPolicy:
    'Reports and moderator investigation notes are strictly confidential. Reporter identities are never disclosed to reported users. Private profile settings control follower, comment, and reading list visibility.',
  rolePermissions: DEFAULT_ROLE_PERMISSIONS,
  updatedAt: new Date().toISOString(),
};

// ============================================================================
// Public Profiles, Followers, Following, Bookmarks
// ============================================================================

export function getFriendlyProfileErrorMessage(err: unknown): string {
  console.error('[ProfileSystem]', err);
  const raw = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
  if (raw.includes('permission') || raw.includes('insufficient')) {
    return "You don't have permission to modify one or more restricted fields.";
  }
  if (raw.includes('size') || raw.includes('too large') || raw.includes('exceeds')) {
    return 'One of your uploaded images or fields is too large. Please try a smaller image.';
  }
  if (raw.includes('network') || raw.includes('unavailable') || raw.includes('offline')) {
    return 'Network connection interrupted. Please check your connection and try again.';
  }
  return "We couldn't save your profile. Please try again.";
}

const RESERVED_USERNAMES = new Set([
  'admin',
  'administrator',
  'owner',
  'staff',
  'moderator',
  'mod',
  'auverse',
  'auverse_studio',
  'support',
  'system',
  'root',
]);

export function normalizeUsernameHandle(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/^@+/, '')
    .replace(/[^a-z0-9_.-]/g, '')
    .slice(0, 64);
}

export async function checkUsernameAvailability(
  rawUsername: string,
  currentUid: string
): Promise<{ available: boolean; normalized: string; reason?: string }> {
  const normalized = normalizeUsernameHandle(rawUsername);
  if (normalized.length < 3) {
    return {
      available: false,
      normalized,
      reason: 'Username must be at least 3 characters (letters, numbers, _, ., -).',
    };
  }
  if (RESERVED_USERNAMES.has(normalized)) {
    return {
      available: false,
      normalized,
      reason: 'This username is reserved.',
    };
  }
  try {
    const snap = await getDocs(
      query(collection(db, 'public_profiles'), where('username', '==', normalized))
    );
    const takenByOther = snap.docs.some((d) => d.id !== currentUid);
    if (takenByOther) {
      return {
        available: false,
        normalized,
        reason: 'That username is already in use.',
      };
    }
    return { available: true, normalized };
  } catch (error) {
    console.warn('Username availability lookup fallback:', error);
    return { available: true, normalized };
  }
}

function mapPublicProfile(id: string, data: Record<string, unknown>): PublicProfileRecord {
  const rawPrivacy = (data.privacy || {}) as Partial<UserPrivacySettings>;
  return {
    uid: String(data.uid || id),
    displayName: String(data.displayName || 'AU Creator'),
    username: String(data.username || 'au_creator'),
    photoURL: typeof data.photoURL === 'string' ? data.photoURL : undefined,
    bannerUrl: typeof data.bannerUrl === 'string' ? data.bannerUrl : undefined,
    bannerPosition:
      typeof data.bannerPosition === 'string' ? data.bannerPosition : '50% 50%',
    bio: String(data.bio || ''),
    pronouns: typeof data.pronouns === 'string' ? data.pronouns : undefined,
    website: typeof data.website === 'string' ? data.website : undefined,
    socialLinks:
      data.socialLinks && typeof data.socialLinks === 'object'
        ? (data.socialLinks as SocialLinks)
        : undefined,
    favoriteQuote:
      typeof data.favoriteQuote === 'string' ? data.favoriteQuote : undefined,
    statusMessage:
      typeof data.statusMessage === 'string' ? data.statusMessage : undefined,
    writingStatus:
      typeof data.writingStatus === 'string'
        ? (data.writingStatus as WritingStatus)
        : undefined,
    accentColor: typeof data.accentColor === 'string' ? data.accentColor : undefined,
    themePreference:
      data.themePreference === 'dark' ||
      data.themePreference === 'light' ||
      data.themePreference === 'system'
        ? data.themePreference
        : undefined,
    role: normalizeRole(data.role),
    verifiedCreator: Boolean(data.verifiedCreator),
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
    pinnedAuId: typeof data.pinnedAuId === 'string' ? data.pinnedAuId : undefined,
    favoriteGenres: Array.isArray(data.favoriteGenres)
      ? data.favoriteGenres.map(String)
      : [],
    privacy: {
      ...DEFAULT_PRIVACY_SETTINGS,
      ...rawPrivacy,
    },
    profileEffect:
      data.profileEffect && typeof data.profileEffect === 'object'
        ? sanitizeProfileEffectPayload(data.profileEffect as Partial<ProfileEffectSettings>)
        : { ...DEFAULT_PROFILE_EFFECT },
    statsPrivacy:
      data.statsPrivacy && typeof data.statsPrivacy === 'object'
        ? sanitizeStatsPrivacyPayload(data.statsPrivacy as Partial<StatsPrivacySettings>)
        : { ...DEFAULT_STATS_PRIVACY },
    followersCount: Number(data.followersCount || 0),
    followingCount: Number(data.followingCount || 0),
    online: Boolean(data.online),
    lastActiveAt:
      typeof data.lastActiveAt === 'string' ? data.lastActiveAt : undefined,
    status:
      data.status === 'disabled' ||
      data.status === 'suspended' ||
      data.status === 'banned' ||
      data.status === 'deleted'
        ? data.status
        : 'active',
    totalActiveDays:
      typeof data.totalActiveDays === 'number' ? data.totalActiveDays : undefined,
    createdAt: toIso(data.createdAt),
    updatedAt: toIso(data.updatedAt),
  };
}

export async function listPublicProfiles(): Promise<PublicProfileRecord[]> {
  const path = 'public_profiles';
  try {
    const snap = await getDocs(collection(db, path));
    return snap.docs.map((d) => mapPublicProfile(d.id, d.data() as Record<string, unknown>));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function getPublicProfile(uid: string): Promise<PublicProfileRecord | null> {
  const clean = cleanId(uid);
  const path = `public_profiles/${clean}`;
  try {
    const snap = await getDoc(doc(db, 'public_profiles', clean));
    if (!snap.exists()) return null;
    return mapPublicProfile(snap.id, snap.data() as Record<string, unknown>);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export interface ProfileUpdatePatch {
  displayName: string;
  username: string;
  photoURL: string;
  bannerUrl: string;
  bannerPosition: string;
  bio: string;
  pronouns: string;
  website: string;
  socialLinks: SocialLinks;
  favoriteQuote: string;
  statusMessage: string;
  writingStatus: WritingStatus;
  accentColor: string;
  themePreference: ThemePreference;
  pinnedAuId: string;
  favoriteGenres: string[];
  privacy: UserPrivacySettings;
  profileEffect: ProfileEffectSettings;
  statsPrivacy: StatsPrivacySettings;
  twoFactorEnabled: boolean;
  // Admin-only Staff Settings fields
  staffStatus: string;
  customAdminBanner: string;
  verifiedAdminBadge: boolean;
  roleBadge: string;
  ownerBadge: boolean;
  moderatorBadge: boolean;
  staffAccentColor: string;
  staffDepartment: string;
  staffDescription: string;
  staffRoleTitle: string;
  staffSignature: string;
}

function normalizeVisibilityLevel(val: unknown): WriterStatsPrivacyLevel {
  return val === 'followers' || val === 'private' ? val : 'public';
}

export function sanitizeStatsPrivacyPayload(
  input?: Partial<StatsPrivacySettings> | null
): StatsPrivacySettings {
  const src = input || {};
  return {
    overall: normalizeVisibilityLevel(src.overall),
    general: normalizeVisibilityLevel(src.general ?? src.overall),
    readingAnalytics: normalizeVisibilityLevel(src.readingAnalytics ?? src.overall),
    audience: normalizeVisibilityLevel(src.audience ?? src.overall),
    growth: normalizeVisibilityLevel(src.growth ?? src.overall),
    achievements: normalizeVisibilityLevel(src.achievements ?? src.overall),
  };
}

const ALLOWED_SOCIAL_KEYS: (keyof SocialLinks)[] = [
  'twitter',
  'instagram',
  'tiktok',
  'discord',
  'tumblr',
  'carrd',
  'pinterest',
  'youtube',
];

const ALLOWED_PRIVACY_KEYS: (keyof UserPrivacySettings)[] = [
  'profileVisibility',
  'whoCanFollow',
  'whoCanComment',
  'whoCanViewReadingLists',
  'showActivity',
  'showOnlineStatus',
  'notifyLikes',
  'notifyFavorites',
  'notifyReposts',
  'notifyComments',
  'notifyReplies',
  'notifyFollows',
  'notifyFeatured',
  'notifyAnnouncements',
  'emailNotifications',
];

function sanitizeSocialLinksPayload(input: SocialLinks): SocialLinks {
  const out: SocialLinks = {};
  for (const key of ALLOWED_SOCIAL_KEYS) {
    const raw = input[key];
    if (typeof raw === 'string') {
      out[key] = raw.trim().slice(0, 150);
    }
  }
  return out;
}

function sanitizePrivacyPayload(input: Partial<UserPrivacySettings>): UserPrivacySettings {
  const merged: UserPrivacySettings = {
    ...DEFAULT_PRIVACY_SETTINGS,
  };
  for (const key of ALLOWED_PRIVACY_KEYS) {
    const val = input[key];
    if (val !== undefined) {
      (merged as unknown as Record<string, unknown>)[key] = val;
    }
  }
  return merged;
}

export async function updateMyProfile(
  uid: string,
  patch: Partial<ProfileUpdatePatch>,
  opts?: { isAdmin?: boolean; isOwner?: boolean }
): Promise<PublicProfileRecord | null> {
  const clean = cleanId(uid);
  const pubPayload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  const userPayload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };

  if (patch.displayName !== undefined) {
    const val = patch.displayName.trim().slice(0, 100) || 'AU Creator';
    pubPayload.displayName = val;
    userPayload.displayName = val;
  }
  if (patch.username !== undefined) {
    const val = normalizeUsernameHandle(patch.username) || 'au_creator';
    pubPayload.username = val;
    userPayload.username = val;
  }
  if (patch.photoURL !== undefined) {
    const val = patch.photoURL.slice(0, 240000);
    pubPayload.photoURL = val;
    userPayload.photoURL = val;
  }
  if (patch.bannerUrl !== undefined) {
    const val = patch.bannerUrl.slice(0, 240000);
    pubPayload.bannerUrl = val;
    userPayload.bannerUrl = val;
  }
  if (patch.bannerPosition !== undefined) {
    const raw = patch.bannerPosition.trim().slice(0, 32);
    const val = /^\d{1,3}% \d{1,3}%$/.test(raw) ? raw : '50% 50%';
    pubPayload.bannerPosition = val;
    userPayload.bannerPosition = val;
  }
  if (patch.bio !== undefined) {
    const val = patch.bio.slice(0, 600);
    pubPayload.bio = val;
    userPayload.bio = val;
  }
  if (patch.pronouns !== undefined) {
    const val = patch.pronouns.trim().slice(0, 40);
    pubPayload.pronouns = val;
    userPayload.pronouns = val;
  }
  if (patch.website !== undefined) {
    const val = patch.website.trim().slice(0, 300);
    pubPayload.website = val;
    userPayload.website = val;
  }
  if (patch.socialLinks !== undefined) {
    const cleaned = sanitizeSocialLinksPayload(patch.socialLinks);
    pubPayload.socialLinks = cleaned;
    userPayload.socialLinks = cleaned;
  }
  if (patch.favoriteQuote !== undefined) {
    const val = patch.favoriteQuote.slice(0, 240);
    pubPayload.favoriteQuote = val;
    userPayload.favoriteQuote = val;
  }
  if (patch.statusMessage !== undefined) {
    const val = patch.statusMessage.slice(0, 140);
    pubPayload.statusMessage = val;
    userPayload.statusMessage = val;
  }
  if (
    patch.writingStatus !== undefined &&
    (WRITING_STATUS_OPTIONS as string[]).includes(patch.writingStatus)
  ) {
    pubPayload.writingStatus = patch.writingStatus;
    userPayload.writingStatus = patch.writingStatus;
  }
  if (patch.accentColor !== undefined) {
    const val = patch.accentColor.trim().slice(0, 32);
    pubPayload.accentColor = val;
    userPayload.accentColor = val;
  }
  if (
    patch.themePreference === 'dark' ||
    patch.themePreference === 'light' ||
    patch.themePreference === 'system'
  ) {
    pubPayload.themePreference = patch.themePreference;
    userPayload.themePreference = patch.themePreference;
  }
  if (patch.pinnedAuId !== undefined) {
    pubPayload.pinnedAuId = patch.pinnedAuId.slice(0, 128);
  }
  if (patch.favoriteGenres !== undefined) {
    const genres = patch.favoriteGenres
      .map((g) => String(g).trim().slice(0, 40))
      .filter(Boolean)
      .slice(0, 12);
    pubPayload.favoriteGenres = genres;
    userPayload.favoriteGenres = genres;
  }
  if (patch.privacy !== undefined) {
    const cleanedPrivacy = sanitizePrivacyPayload(patch.privacy);
    pubPayload.privacy = cleanedPrivacy;
    userPayload.privacy = cleanedPrivacy;
    pubPayload.online = cleanedPrivacy.showOnlineStatus !== false;
  }
  if (patch.profileEffect !== undefined) {
    const cleanedEffect = sanitizeProfileEffectPayload(patch.profileEffect);
    pubPayload.profileEffect = cleanedEffect;
    userPayload.profileEffect = cleanedEffect;
  }
  if (patch.statsPrivacy !== undefined) {
    const cleanedStatsPrivacy = sanitizeStatsPrivacyPayload(patch.statsPrivacy);
    pubPayload.statsPrivacy = cleanedStatsPrivacy;
    userPayload.statsPrivacy = cleanedStatsPrivacy;
  }
  if (patch.twoFactorEnabled !== undefined) {
    userPayload.twoFactorEnabled = Boolean(patch.twoFactorEnabled);
  }

  // Admin-only Staff Settings (never emitted for standard users; authoritatively enforced by Firestore Rules)
  if (opts?.isAdmin === true) {
    if (patch.staffStatus !== undefined) {
      const val = patch.staffStatus.trim().slice(0, 80);
      pubPayload.staffStatus = val;
      userPayload.staffStatus = val;
    }
    if (patch.customAdminBanner !== undefined) {
      const val = patch.customAdminBanner.slice(0, 240000);
      pubPayload.customAdminBanner = val;
      userPayload.customAdminBanner = val;
    }
    if (patch.verifiedAdminBadge !== undefined) {
      const val = Boolean(patch.verifiedAdminBadge);
      pubPayload.verifiedAdminBadge = val;
      userPayload.verifiedAdminBadge = val;
    }
    if (patch.roleBadge !== undefined) {
      const val = patch.roleBadge.trim().slice(0, 60);
      pubPayload.roleBadge = val;
      userPayload.roleBadge = val;
    }
    if (opts.isOwner === true && patch.ownerBadge !== undefined) {
      const val = Boolean(patch.ownerBadge);
      pubPayload.ownerBadge = val;
      userPayload.ownerBadge = val;
    }
    if (patch.moderatorBadge !== undefined) {
      const val = Boolean(patch.moderatorBadge);
      pubPayload.moderatorBadge = val;
      userPayload.moderatorBadge = val;
    }
    if (patch.staffAccentColor !== undefined) {
      const val = patch.staffAccentColor.trim().slice(0, 32);
      pubPayload.staffAccentColor = val;
      userPayload.staffAccentColor = val;
    }
    if (patch.staffDepartment !== undefined) {
      const val = patch.staffDepartment.trim().slice(0, 80);
      pubPayload.staffDepartment = val;
      userPayload.staffDepartment = val;
    }
    if (patch.staffDescription !== undefined) {
      const val = patch.staffDescription.trim().slice(0, 400);
      pubPayload.staffDescription = val;
      userPayload.staffDescription = val;
    }
    if (patch.staffRoleTitle !== undefined) {
      const val = patch.staffRoleTitle.trim().slice(0, 80);
      pubPayload.staffRoleTitle = val;
      userPayload.staffRoleTitle = val;
    }
    if (patch.staffSignature !== undefined) {
      const val = patch.staffSignature.trim().slice(0, 160);
      pubPayload.staffSignature = val;
      userPayload.staffSignature = val;
    }
  }

  if (Object.keys(userPayload).length > 1) {
    const userRef = doc(db, 'users', clean);
    try {
      const userSnap = await getDoc(userRef);
      if (!userSnap.exists()) {
        const currentUser = auth.currentUser;
        const fallbackEmail =
          currentUser?.uid === clean && currentUser?.email
            ? currentUser.email.trim().slice(0, 200)
            : `${clean}@auverse.local`;
        const {
          staffStatus: _u1,
          customAdminBanner: _u2,
          verifiedAdminBadge: _u3,
          roleBadge: _u4,
          ownerBadge: _u5,
          moderatorBadge: _u6,
          staffAccentColor: _u7,
          staffDepartment: _u8,
          staffDescription: _u9,
          staffRoleTitle: _u10,
          staffSignature: _u11,
          ...safeUserCreateFields
        } = userPayload;
        await setDoc(userRef, {
          uid: clean,
          displayName:
            (currentUser?.uid === clean && currentUser?.displayName?.trim().slice(0, 100)) ||
            'AU Creator',
          username: 'au_creator',
          email: fallbackEmail,
          role: 'creator',
          verifiedCreator: false,
          status: 'active',
          ...safeUserCreateFields,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        await updateDoc(userRef, userPayload);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${clean}`);
    }
  }

  if (Object.keys(pubPayload).length > 1) {
    const pubRef = doc(db, 'public_profiles', clean);
    try {
      const pubSnap = await getDoc(pubRef);
      if (!pubSnap.exists()) {
        const {
          staffStatus: _s1,
          customAdminBanner: _s2,
          verifiedAdminBadge: _s3,
          roleBadge: _s4,
          ownerBadge: _s5,
          moderatorBadge: _s6,
          staffAccentColor: _s7,
          staffDepartment: _s8,
          staffDescription: _s9,
          staffRoleTitle: _s10,
          staffSignature: _s11,
          ...safeCreateFields
        } = pubPayload;
        await setDoc(pubRef, {
          uid: clean,
          displayName: 'AU Creator',
          username: 'au_creator',
          bio: '',
          role: 'creator',
          verifiedCreator: false,
          followersCount: 0,
          followingCount: 0,
          online: true,
          ...safeCreateFields,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        await updateDoc(pubRef, pubPayload);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `public_profiles/${clean}`);
    }
  }

  return getPublicProfile(clean).catch(() => null);
}

export interface FollowEdgeRecord {
  uid: string;
  displayName?: string;
  username?: string;
  photoURL?: string;
  createdAt: string;
}

export async function listFollowers(userId: string): Promise<FollowEdgeRecord[]> {
  const clean = cleanId(userId);
  const path = `public_profiles/${clean}/followers`;
  try {
    const snap = await getDocs(collection(db, path));
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        uid: String(data.uid || d.id),
        displayName: typeof data.displayName === 'string' ? data.displayName : undefined,
        username: typeof data.username === 'string' ? data.username : undefined,
        photoURL: typeof data.photoURL === 'string' ? data.photoURL : undefined,
        createdAt: toIso(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function listFollowing(userId: string): Promise<FollowEdgeRecord[]> {
  const clean = cleanId(userId);
  const path = `public_profiles/${clean}/following`;
  try {
    const snap = await getDocs(collection(db, path));
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        uid: String(data.uid || d.id),
        displayName: typeof data.displayName === 'string' ? data.displayName : undefined,
        username: typeof data.username === 'string' ? data.username : undefined,
        photoURL: typeof data.photoURL === 'string' ? data.photoURL : undefined,
        createdAt: toIso(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

function buildFollowEdgePayload(edge: {
  uid: string;
  displayName?: string;
  username?: string;
  photoURL?: string;
}): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    uid: cleanId(edge.uid),
    createdAt: serverTimestamp(),
  };
  const cleanName =
    typeof edge.displayName === 'string' ? edge.displayName.trim().slice(0, 100) : '';
  const cleanUsername =
    typeof edge.username === 'string' ? edge.username.trim().slice(0, 64) : '';
  const cleanPhoto =
    typeof edge.photoURL === 'string' ? edge.photoURL.trim().slice(0, 200000) : '';
  if (cleanName) payload.displayName = cleanName;
  if (cleanUsername) payload.username = cleanUsername;
  if (cleanPhoto) payload.photoURL = cleanPhoto;
  return payload;
}

export async function getFollowState(
  targetUid: string,
  myUid: string
): Promise<{ isFollowing: boolean; isRequested: boolean }> {
  const tUid = cleanId(targetUid);
  const fUid = cleanId(myUid);
  if (!tUid || !fUid || tUid === fUid) {
    return { isFollowing: false, isRequested: false };
  }
  const [followerSnap, requestSnap] = await Promise.all([
    getDoc(doc(db, `public_profiles/${tUid}/followers`, fUid)).catch(() => null),
    getDoc(doc(db, `public_profiles/${tUid}/followRequests`, fUid)).catch(() => null),
  ]);
  return {
    isFollowing: Boolean(followerSnap?.exists()),
    isRequested: Boolean(requestSnap?.exists()),
  };
}

export async function listFollowRequests(userId: string): Promise<FollowEdgeRecord[]> {
  const clean = cleanId(userId);
  const path = `public_profiles/${clean}/followRequests`;
  try {
    const snap = await getDocs(collection(db, path));
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          uid: String(data.uid || d.id),
          displayName: typeof data.displayName === 'string' ? data.displayName : undefined,
          username: typeof data.username === 'string' ? data.username : undefined,
          photoURL: typeof data.photoURL === 'string' ? data.photoURL : undefined,
          createdAt: toIso(data.createdAt),
        };
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function requestFollow(input: {
  requesterUid: string;
  requesterName: string;
  requesterUsername?: string;
  requesterPhotoUrl?: string;
  targetUid: string;
}): Promise<void> {
  const fUid = cleanId(input.requesterUid);
  const tUid = cleanId(input.targetUid);
  if (!fUid || !tUid || fUid === tUid) return;

  const path = `public_profiles/${tUid}/followRequests/${fUid}`;
  const reqRef = doc(db, `public_profiles/${tUid}/followRequests`, fUid);
  try {
    await setDoc(
      reqRef,
      buildFollowEdgePayload({
        uid: fUid,
        displayName: input.requesterName,
        username: input.requesterUsername,
        photoURL: input.requesterPhotoUrl,
      })
    );
    await createUserNotification({
      userId: tUid,
      type: 'follow',
      actorId: fUid,
      actorName: input.requesterName.trim() || undefined,
      actorPhotoUrl: input.requesterPhotoUrl?.trim() || undefined,
      title: `${input.requesterName.trim() || 'Someone'} requested to follow you`,
      message: 'Review this follow request on your profile.',
      targetType: 'profile',
      targetId: tUid,
    }).catch(() => undefined);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function removeFollowRequest(
  targetUid: string,
  requesterUid: string
): Promise<void> {
  const tUid = cleanId(targetUid);
  const rUid = cleanId(requesterUid);
  if (!tUid || !rUid) return;
  const path = `public_profiles/${tUid}/followRequests/${rUid}`;
  try {
    await deleteDoc(doc(db, `public_profiles/${tUid}/followRequests`, rUid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function acceptFollowRequest(input: {
  targetUid: string;
  targetName: string;
  targetUsername?: string;
  targetPhotoUrl?: string;
  requester: FollowEdgeRecord;
}): Promise<void> {
  const tUid = cleanId(input.targetUid);
  const rUid = cleanId(input.requester.uid);
  if (!tUid || !rUid || tUid === rUid) return;

  const followerRef = doc(db, `public_profiles/${tUid}/followers`, rUid);
  const followingRef = doc(db, `public_profiles/${rUid}/following`, tUid);
  const requestRef = doc(db, `public_profiles/${tUid}/followRequests`, rUid);
  const path = `public_profiles/${tUid}/followers/${rUid}`;

  try {
    const batch = writeBatch(db);
    batch.set(
      followerRef,
      buildFollowEdgePayload({
        uid: rUid,
        displayName: input.requester.displayName,
        username: input.requester.username,
        photoURL: input.requester.photoURL,
      })
    );
    batch.set(
      followingRef,
      buildFollowEdgePayload({
        uid: tUid,
        displayName: input.targetName,
        username: input.targetUsername,
        photoURL: input.targetPhotoUrl,
      })
    );
    batch.update(doc(db, 'public_profiles', tUid), {
      followersCount: increment(1),
    });
    batch.update(doc(db, 'public_profiles', rUid), {
      followingCount: increment(1),
    });
    batch.delete(requestRef);
    await batch.commit();

    await createUserNotification({
      userId: rUid,
      type: 'follow',
      actorId: tUid,
      actorName: input.targetName.trim() || undefined,
      actorPhotoUrl: input.targetPhotoUrl?.trim() || undefined,
      title: `${input.targetName.trim() || 'A creator'} accepted your follow request`,
      message: 'You can now view their profile and published AUs.',
      targetType: 'profile',
      targetId: tUid,
      deterministicId: `ntf_follow_accept_${tUid}_${rUid}`,
    }).catch(() => undefined);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function toggleFollowUser(input: {
  followerUid: string;
  followerName: string;
  followerUsername?: string;
  followerPhotoUrl?: string;
  targetUid: string;
  targetName: string;
  targetUsername?: string;
  targetPhotoUrl?: string;
  currentlyFollowing: boolean;
}): Promise<boolean> {
  const fUid = cleanId(input.followerUid);
  const tUid = cleanId(input.targetUid);
  if (fUid === tUid) return false;

  const followerRef = doc(db, `public_profiles/${tUid}/followers`, fUid);
  const followingRef = doc(db, `public_profiles/${fUid}/following`, tUid);
  const targetProfRef = doc(db, 'public_profiles', tUid);
  const followerProfRef = doc(db, 'public_profiles', fUid);

  try {
    const batch = writeBatch(db);
    if (input.currentlyFollowing) {
      batch.delete(followerRef);
      batch.delete(followingRef);
      batch.update(targetProfRef, { followersCount: increment(-1) });
      batch.update(followerProfRef, { followingCount: increment(-1) });
      await batch.commit();
      return false;
    } else {
      batch.set(
        followerRef,
        buildFollowEdgePayload({
          uid: fUid,
          displayName: input.followerName,
          username: input.followerUsername,
          photoURL: input.followerPhotoUrl,
        })
      );
      batch.set(
        followingRef,
        buildFollowEdgePayload({
          uid: tUid,
          displayName: input.targetName,
          username: input.targetUsername,
          photoURL: input.targetPhotoUrl,
        })
      );
      batch.update(targetProfRef, { followersCount: increment(1) });
      batch.update(followerProfRef, { followingCount: increment(1) });
      await batch.commit();

      await createUserNotification({
        userId: tUid,
        type: 'follow',
        actorId: fUid,
        actorName: input.followerName,
        actorPhotoUrl: input.followerPhotoUrl,
        title: `${input.followerName} followed you`,
        message: 'You have a new follower in AUVERSE Studio.',
        targetType: 'profile',
        targetId: fUid,
        deterministicId: `ntf_follow_${fUid}_${tUid}`,
      }).catch(() => undefined);
      return true;
    }
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.WRITE,
      `public_profiles/${tUid}/followers/${fUid}`
    );
  }
}

export interface BookmarkRecord {
  publishId: string;
  title?: string;
  authorName?: string;
  category?: string;
  coverColor?: string;
  readingList?: string;
  createdAt: string;
}

export async function listBookmarks(userId: string): Promise<BookmarkRecord[]> {
  const clean = cleanId(userId);
  const path = `public_profiles/${clean}/bookmarks`;
  try {
    const snap = await getDocs(collection(db, path));
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        publishId: String(data.publishId || d.id),
        title: typeof data.title === 'string' ? data.title : undefined,
        authorName: typeof data.authorName === 'string' ? data.authorName : undefined,
        category: typeof data.category === 'string' ? data.category : undefined,
        coverColor: typeof data.coverColor === 'string' ? data.coverColor : undefined,
        readingList: typeof data.readingList === 'string' ? data.readingList : 'Favorites',
        createdAt: toIso(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function toggleBookmark(input: {
  userId: string;
  publishId: string;
  title: string;
  authorName: string;
  category: string;
  coverColor: string;
  readingList?: string;
  currentlyBookmarked: boolean;
}): Promise<boolean> {
  const uid = cleanId(input.userId);
  const pubId = cleanId(input.publishId);
  const ref = doc(db, `public_profiles/${uid}/bookmarks`, pubId);
  const path = `public_profiles/${uid}/bookmarks/${pubId}`;
  try {
    if (input.currentlyBookmarked) {
      await deleteDoc(ref);
      return false;
    } else {
      await setDoc(
        ref,
        stripUndefinedDeep({
          publishId: pubId,
          title: input.title.slice(0, 140),
          authorName: input.authorName.slice(0, 100),
          category: input.category.slice(0, 60),
          coverColor: input.coverColor.slice(0, 80),
          readingList: (input.readingList || 'Reading List').slice(0, 60),
          createdAt: serverTimestamp(),
        })
      );
      return true;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ============================================================================
// Published AU Social Interactions & Comment Controls
// ============================================================================

export async function fetchAuEngagements(publishId: string, currentUid: string) {
  const clean = cleanId(publishId);
  const [favSnap, repSnap] = await Promise.all([
    getDocs(collection(db, `published_aus/${clean}/favorites`)),
    getDocs(collection(db, `published_aus/${clean}/reposts`)),
  ]);
  return {
    favoritesCount: favSnap.size,
    favoritedByMe: favSnap.docs.some((d) => d.id === currentUid),
    repostsCount: repSnap.size,
    repostedByMe: repSnap.docs.some((d) => d.id === currentUid),
  };
}

export async function togglePublishedAuFavorite(
  publishId: string,
  currentUid: string,
  currentlyFavorited: boolean,
  _nextCountHint?: number
): Promise<boolean> {
  const clean = cleanId(publishId);
  const ref = doc(db, `published_aus/${clean}/favorites`, currentUid);
  const auRef = doc(db, 'published_aus', clean);
  try {
    const batch = writeBatch(db);
    if (currentlyFavorited) {
      batch.delete(ref);
      batch.update(auRef, { favoritesCount: increment(-1) });
      await batch.commit();
      return false;
    } else {
      batch.set(ref, { userId: currentUid, createdAt: serverTimestamp() });
      batch.update(auRef, { favoritesCount: increment(1) });
      await batch.commit();
      return true;
    }
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.WRITE,
      `published_aus/${clean}/favorites/${currentUid}`
    );
  }
}

export async function togglePublishedAuRepost(
  publishId: string,
  currentUid: string,
  currentlyReposted: boolean,
  _nextCountHint?: number
): Promise<boolean> {
  const clean = cleanId(publishId);
  const ref = doc(db, `published_aus/${clean}/reposts`, currentUid);
  const auRef = doc(db, 'published_aus', clean);
  try {
    const batch = writeBatch(db);
    if (currentlyReposted) {
      batch.delete(ref);
      batch.update(auRef, { repostsCount: increment(-1) });
      await batch.commit();
      return false;
    } else {
      batch.set(ref, { userId: currentUid, createdAt: serverTimestamp() });
      batch.update(auRef, { repostsCount: increment(1) });
      await batch.commit();
      return true;
    }
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.WRITE,
      `published_aus/${clean}/reposts/${currentUid}`
    );
  }
}

export async function bumpAuCounter(
  publishId: string,
  field: 'viewsCount' | 'sharesCount' | 'commentsCount',
  _nextValue?: number
): Promise<void> {
  const clean = cleanId(publishId);
  try {
    await updateDoc(doc(db, 'published_aus', clean), {
      [field]: increment(1),
    });
  } catch {
    // Non-blocking counter update
  }
}

export async function editPublishedAuComment(
  publishId: string,
  commentId: string,
  text: string
): Promise<void> {
  const cleanPub = cleanId(publishId);
  const cleanCmt = cleanId(commentId);
  const path = `published_aus/${cleanPub}/comments/${cleanCmt}`;
  try {
    await updateDoc(doc(db, `published_aus/${cleanPub}/comments`, cleanCmt), {
      text: text.trim().slice(0, 1000),
      editedAt: new Date().toISOString(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function pinPublishedAuComment(
  publishId: string,
  commentId: string,
  pinned: boolean
): Promise<void> {
  const cleanPub = cleanId(publishId);
  const cleanCmt = cleanId(commentId);
  const path = `published_aus/${cleanPub}/comments/${cleanCmt}`;
  try {
    await updateDoc(doc(db, `published_aus/${cleanPub}/comments`, cleanCmt), {
      pinned,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchCommentLikes(
  publishId: string,
  commentId: string,
  currentUid: string
): Promise<{ count: number; likedByMe: boolean }> {
  const cleanPub = cleanId(publishId);
  const cleanCmt = cleanId(commentId);
  const snap = await getDocs(
    collection(db, `published_aus/${cleanPub}/comments/${cleanCmt}/likes`)
  );
  return {
    count: snap.size,
    likedByMe: snap.docs.some((d) => d.id === currentUid),
  };
}

export async function toggleCommentLike(
  publishId: string,
  commentId: string,
  currentUid: string,
  currentlyLiked: boolean,
  _nextCount?: number
): Promise<boolean> {
  const cleanPub = cleanId(publishId);
  const cleanCmt = cleanId(commentId);
  const likeRef = doc(
    db,
    `published_aus/${cleanPub}/comments/${cleanCmt}/likes`,
    currentUid
  );
  const cmtRef = doc(db, `published_aus/${cleanPub}/comments`, cleanCmt);
  const batch = writeBatch(db);
  if (currentlyLiked) {
    batch.delete(likeRef);
    batch.update(cmtRef, { likesCount: increment(-1) });
    await batch.commit();
    return false;
  } else {
    batch.set(likeRef, { userId: currentUid, createdAt: serverTimestamp() });
    batch.update(cmtRef, { likesCount: increment(1) });
    await batch.commit();
    return true;
  }
}

// ============================================================================
// Confidential Reports & Internal Notes
// ============================================================================

export async function createReport(input: {
  category: ReportCategory;
  reporterId: string;
  reporterName: string;
  reportedUserId: string;
  reportedUserName: string;
  targetType: 'au' | 'comment' | 'user';
  targetId: string;
  targetTitle: string;
  description: string;
  evidenceUrls?: string[];
  priority: ReportPriority;
}): Promise<string> {
  const reportId = cleanId(
    `rpt_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`
  );
  const path = `reports/${reportId}`;
  try {
    await setDoc(doc(db, 'reports', reportId), {
      id: reportId,
      category: input.category,
      reporterId: input.reporterId,
      reporterName: (input.reporterName.trim() || 'Creator').slice(0, 100),
      reportedUserId: cleanId(input.reportedUserId),
      reportedUserName: (input.reportedUserName.trim() || 'User').slice(0, 100),
      targetType: input.targetType,
      targetId: input.targetId.slice(0, 128),
      targetTitle: input.targetTitle.trim().slice(0, 160),
      description: input.description.trim().slice(0, 2000),
      evidenceUrls: (input.evidenceUrls || []).slice(0, 5).map((u) => u.slice(0, 400)),
      status: 'pending',
      priority: input.priority,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await createAdminNotification({
      type: 'new_report',
      severity: input.priority === 'critical' || input.priority === 'high' ? 'critical' : 'warning',
      title: `New ${input.category.replace('_', ' ')} report`,
      message: `${input.targetTitle.slice(0, 80)} (${input.targetType}) requires review.`,
      targetId: reportId,
    }).catch(() => undefined);
    return reportId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

function mapReport(id: string, data: Record<string, unknown>): ModerationReportRecord {
  return {
    id,
    category: (data.category as ReportCategory) || 'other',
    reporterId: String(data.reporterId || ''),
    reporterName: String(data.reporterName || 'Creator'),
    reportedUserId: String(data.reportedUserId || ''),
    reportedUserName: String(data.reportedUserName || 'User'),
    targetType:
      data.targetType === 'comment' || data.targetType === 'user' ? data.targetType : 'au',
    targetId: String(data.targetId || ''),
    targetTitle: String(data.targetTitle || 'Reported item'),
    description: String(data.description || ''),
    evidenceUrls: Array.isArray(data.evidenceUrls) ? data.evidenceUrls.map(String) : [],
    status: (data.status as ReportStatus) || 'pending',
    priority: (data.priority as ReportPriority) || 'medium',
    assignedToUid:
      typeof data.assignedToUid === 'string' ? data.assignedToUid : undefined,
    assignedToName:
      typeof data.assignedToName === 'string' ? data.assignedToName : undefined,
    resolutionSummary:
      typeof data.resolutionSummary === 'string' ? data.resolutionSummary : undefined,
    createdAt: toIso(data.createdAt),
    updatedAt: toIso(data.updatedAt),
  };
}

export async function listReportsAdmin(): Promise<ModerationReportRecord[]> {
  const path = 'reports';
  const prioRank: Record<ReportPriority, number> = {
    critical: 0,
    high: 1,
    medium: 2,
    low: 3,
  };
  try {
    const snap = await getDocs(collection(db, path));
    return snap.docs
      .map((d) => mapReport(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => {
        const pd = prioRank[a.priority] - prioRank[b.priority];
        if (pd !== 0) return pd;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export function subscribeReportsAdmin(opts: {
  maxDocs?: number;
  onData: (reports: ModerationReportRecord[]) => void;
  onError?: (err: unknown) => void;
}): Unsubscribe {
  const prioRank: Record<ReportPriority, number> = {
    critical: 0,
    high: 1,
    medium: 2,
    low: 3,
  };
  return onSnapshot(
    query(collection(db, 'reports'), limit(opts.maxDocs ?? 250)),
    (snap) => {
      const list = snap.docs
        .map((d) => mapReport(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => {
          const pd = prioRank[a.priority] - prioRank[b.priority];
          if (pd !== 0) return pd;
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        });
      opts.onData(list);
    },
    (err) => {
      console.error('[subscribeReportsAdmin] Listener error:', err);
      opts.onError?.(err);
    }
  );
}

export async function listMyReports(reporterUid: string): Promise<ModerationReportRecord[]> {
  const path = 'reports';
  try {
    const snap = await getDocs(
      query(collection(db, path), where('reporterId', '==', reporterUid))
    );
    return snap.docs
      .map((d) => mapReport(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateReportAdmin(
  reportId: string,
  patch: Partial<{
    status: ReportStatus;
    priority: ReportPriority;
    assignedToUid: string;
    assignedToName: string;
    resolutionSummary: string;
  }>
): Promise<void> {
  const clean = cleanId(reportId);
  const path = `reports/${clean}`;
  try {
    let reportedUserIdToPenalize: string | null = null;
    if (patch.status === 'resolved') {
      const existingSnap = await getDoc(doc(db, 'reports', clean)).catch(() => null);
      if (existingSnap?.exists() && existingSnap.data()?.status !== 'resolved') {
        reportedUserIdToPenalize = String(existingSnap.data()?.reportedUserId || '');
      }
    }
    await updateDoc(
      doc(db, 'reports', clean),
      stripUndefinedDeep({
        ...(patch.status !== undefined ? { status: patch.status } : {}),
        ...(patch.priority !== undefined ? { priority: patch.priority } : {}),
        ...(patch.assignedToUid !== undefined
          ? { assignedToUid: patch.assignedToUid.slice(0, 128) }
          : {}),
        ...(patch.assignedToName !== undefined
          ? { assignedToName: patch.assignedToName.slice(0, 100) }
          : {}),
        ...(patch.resolutionSummary !== undefined
          ? { resolutionSummary: patch.resolutionSummary.slice(0, 800) }
          : {}),
        updatedAt: serverTimestamp(),
      })
    );
    if (reportedUserIdToPenalize) {
      import('./leaderboardSync')
        .then(({ incrementValidReportPenalty }) =>
          incrementValidReportPenalty(reportedUserIdToPenalize!, 1)
        )
        .catch(() => undefined);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function addReportNote(
  reportId: string,
  input: { authorId: string; authorName: string; note: string }
): Promise<string> {
  const cleanRpt = cleanId(reportId);
  const noteId = cleanId(`note_${Date.now().toString(36)}`);
  const path = `reports/${cleanRpt}/notes/${noteId}`;
  try {
    await setDoc(doc(db, `reports/${cleanRpt}/notes`, noteId), {
      id: noteId,
      authorId: input.authorId,
      authorName: (input.authorName.trim() || 'Moderator').slice(0, 100),
      note: input.note.trim().slice(0, 1200),
      createdAt: serverTimestamp(),
    });
    return noteId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function listReportNotes(reportId: string): Promise<ReportInternalNote[]> {
  const cleanRpt = cleanId(reportId);
  const path = `reports/${cleanRpt}/notes`;
  try {
    const snap = await getDocs(collection(db, path));
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          authorId: String(data.authorId || ''),
          authorName: String(data.authorName || 'Moderator'),
          note: String(data.note || ''),
          createdAt: toIso(data.createdAt),
        };
      })
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

// ============================================================================
// Warnings, Bans & Appeals
// ============================================================================

export async function issueWarning(input: {
  userId: string;
  userName: string;
  level: WarningLevel;
  reason: string;
  moderatorId: string;
  moderatorName: string;
  expiresAt?: string;
}): Promise<string> {
  const warningId = cleanId(
    `wrn_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`
  );
  const path = `warnings/${warningId}`;
  try {
    await setDoc(
      doc(db, 'warnings', warningId),
      stripUndefinedDeep({
        id: warningId,
        userId: cleanId(input.userId),
        userName: input.userName.trim().slice(0, 100),
        level: input.level,
        reason: input.reason.trim().slice(0, 600),
        moderatorId: input.moderatorId,
        moderatorName: input.moderatorName.trim().slice(0, 100),
        expiresAt: input.expiresAt ? input.expiresAt.slice(0, 64) : undefined,
        acknowledged: false,
        createdAt: serverTimestamp(),
      })
    );
    await createUserNotification({
      userId: cleanId(input.userId),
      type: 'warning',
      title: `Account Notice: ${input.level.replace('_', ' ')}`,
      message: input.reason.trim().slice(0, 300),
      targetType: 'appeal',
      targetId: warningId,
    }).catch(() => undefined);
    import('./leaderboardSync')
      .then(({ incrementValidReportPenalty }) => incrementValidReportPenalty(input.userId, 1))
      .catch(() => undefined);
    return warningId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

function mapWarning(id: string, data: Record<string, unknown>): UserWarningRecord {
  return {
    id,
    userId: String(data.userId || ''),
    userName: String(data.userName || 'User'),
    level: (data.level as WarningLevel) || 'first_warning',
    reason: String(data.reason || ''),
    moderatorId: String(data.moderatorId || ''),
    moderatorName: String(data.moderatorName || 'Moderator'),
    expiresAt: typeof data.expiresAt === 'string' ? data.expiresAt : undefined,
    acknowledged: Boolean(data.acknowledged),
    createdAt: toIso(data.createdAt),
  };
}

export async function listWarningsAdmin(): Promise<UserWarningRecord[]> {
  const path = 'warnings';
  try {
    const snap = await getDocs(collection(db, path));
    return snap.docs
      .map((d) => mapWarning(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function listMyWarnings(uid: string): Promise<UserWarningRecord[]> {
  const path = 'warnings';
  try {
    const snap = await getDocs(
      query(collection(db, path), where('userId', '==', uid))
    );
    return snap.docs
      .map((d) => mapWarning(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function acknowledgeWarning(warningId: string): Promise<void> {
  const clean = cleanId(warningId);
  await updateDoc(doc(db, 'warnings', clean), { acknowledged: true });
}

export async function upsertUserDocByAdmin(
  uid: string,
  patchFields: Record<string, unknown>,
  seedProfile?: AdminUserSeedProfile
): Promise<void> {
  const clean = cleanId(uid);
  const userRef = doc(db, 'users', clean);
  const userSnap = await getDoc(userRef);

  if (userSnap.exists()) {
    await updateDoc(
      userRef,
      stripUndefinedDeep({
        ...patchFields,
        updatedAt: serverTimestamp(),
      })
    );
    return;
  }

  let email = (seedProfile?.email || '').trim().slice(0, 200);
  let displayName = (seedProfile?.displayName || '').trim().slice(0, 100);
  let authProvider = seedProfile?.authProvider;
  let emailVerified = seedProfile?.emailVerified;
  let lastLoginAt = seedProfile?.lastLoginAt;
  let lastDeviceLabel = seedProfile?.lastDeviceLabel;

  if (!email) {
    const eventsSnap = await getDocs(
      query(collection(db, 'login_events'), where('uid', '==', clean), limit(10))
    ).catch(() => null);
    if (eventsSnap && !eventsSnap.empty) {
      const sorted = eventsSnap.docs
        .map((d) => d.data() as Record<string, unknown>)
        .sort(
          (a, b) =>
            new Date(toIso(b.createdAt)).getTime() - new Date(toIso(a.createdAt)).getTime()
        );
      const latest = sorted[0];
      email = String(latest.email || '').trim().slice(0, 200);
      if (!displayName) {
        displayName = String(latest.displayName || '').trim().slice(0, 100);
      }
      if (!authProvider) {
        authProvider = latest.method === 'google' ? 'google' : 'password';
      }
      if (emailVerified === undefined && typeof latest.emailVerified === 'boolean') {
        emailVerified = latest.emailVerified;
      }
      if (!lastLoginAt) {
        lastLoginAt = toIso(latest.createdAt);
      }
      if (!lastDeviceLabel && typeof latest.deviceLabel === 'string') {
        lastDeviceLabel = latest.deviceLabel.slice(0, 160);
      }
    }
  }

  const resolvedEmail = email || `${clean}@auverse.local`;
  const resolvedDisplayName =
    displayName || resolvedEmail.split('@')[0] || 'AU Creator';
  const resolvedUsername =
    (seedProfile?.username || '').trim().slice(0, 64) ||
    deriveDefaultUsername(resolvedDisplayName, resolvedEmail);

  const createDoc = stripUndefinedDeep({
    uid: clean,
    displayName: resolvedDisplayName,
    username: resolvedUsername,
    email: resolvedEmail,
    ...(seedProfile?.photoURL ? { photoURL: seedProfile.photoURL.slice(0, 240000) } : {}),
    role: seedProfile?.role || 'creator',
    verifiedCreator: seedProfile?.role === 'verified_creator' || isStaffRole(seedProfile?.role),
    status: seedProfile?.status || 'active',
    ...(authProvider === 'google' || authProvider === 'password' ? { authProvider } : {}),
    ...(typeof emailVerified === 'boolean' ? { emailVerified } : {}),
    ...(lastLoginAt ? { lastLoginAt: lastLoginAt.slice(0, 64), lastActiveAt: lastLoginAt.slice(0, 64) } : {}),
    ...(lastDeviceLabel ? { lastDeviceLabel: lastDeviceLabel.slice(0, 160) } : {}),
    loginHistory: Array.isArray(seedProfile?.loginHistory)
      ? seedProfile.loginHistory.slice(0, 20)
      : [],
    ...patchFields,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  await setDoc(userRef, createDoc);
}

export async function issueBan(input: {
  userId: string;
  userName: string;
  type: BanType;
  reason: string;
  durationDays?: number;
  appealEligible: boolean;
  moderatorId: string;
  moderatorName: string;
  seedProfile?: AdminUserSeedProfile;
}): Promise<string> {
  const banId = cleanId(
    `ban_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`
  );
  const cleanUid = cleanId(input.userId);
  const path = `bans/${banId}`;
  const expiresDate =
    input.durationDays && input.durationDays > 0
      ? new Date(Date.now() + input.durationDays * 86400_000)
      : null;
  const expiresAt = expiresDate ? expiresDate.toISOString() : undefined;
  const cleanReason = input.reason.trim().slice(0, 600);

  try {
    await setDoc(
      doc(db, 'bans', banId),
      stripUndefinedDeep({
        id: banId,
        userId: cleanUid,
        userName: input.userName.trim().slice(0, 100),
        type: input.type,
        reason: cleanReason,
        durationDays: input.durationDays,
        expiresAt,
        appealEligible: input.appealEligible,
        active: true,
        moderatorId: input.moderatorId,
        moderatorName: input.moderatorName.trim().slice(0, 100),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );

    const nextStatus: AccountStatus =
      input.type === 'permanent_ban' || input.type === 'temporary_ban'
        ? 'banned'
        : input.type === 'account_suspension'
          ? 'suspended'
          : 'active';

    const userSanctionPatch: Record<string, unknown> = {
      status: nextStatus,
      banType: input.type,
      banReason: cleanReason,
      suspendedUntil: expiresDate ? Timestamp.fromDate(expiresDate) : null,
    };
    if (
      input.type === 'permanent_ban' ||
      input.type === 'temporary_ban' ||
      input.type === 'account_suspension'
    ) {
      userSanctionPatch.publishingRestricted = true;
      userSanctionPatch.commentingRestricted = true;
    } else if (input.type === 'publishing_restriction') {
      userSanctionPatch.publishingRestricted = true;
    } else if (input.type === 'comment_restriction') {
      userSanctionPatch.commentingRestricted = true;
    }

    try {
      await upsertUserDocByAdmin(cleanUid, userSanctionPatch, input.seedProfile);
    } catch (userErr) {
      // Roll back active ban record if applying sanction to /users failed so UI & rules never silently drift
      await updateDoc(doc(db, 'bans', banId), {
        active: false,
        updatedAt: serverTimestamp(),
      }).catch(() => undefined);
      const detail = userErr instanceof Error ? userErr.message : String(userErr);
      throw new Error(`Could not update account sanction status: ${detail}`);
    }

    if (nextStatus !== 'active') {
      await updateDoc(doc(db, 'public_profiles', cleanUid), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      }).catch(() => undefined);
    }

    import('./leaderboardSync')
      .then(({ incrementValidReportPenalty }) => incrementValidReportPenalty(cleanUid, 2))
      .catch(() => undefined);

    return banId;
  } catch (error) {
    if (error instanceof Error && error.message.startsWith('Could not update account sanction')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

function mapBan(id: string, data: Record<string, unknown>): UserBanRecord {
  return {
    id,
    userId: String(data.userId || ''),
    userName: String(data.userName || 'User'),
    type: (data.type as BanType) || 'temporary_ban',
    reason: String(data.reason || ''),
    durationDays:
      typeof data.durationDays === 'number' ? data.durationDays : undefined,
    expiresAt: typeof data.expiresAt === 'string' ? data.expiresAt : undefined,
    appealEligible: Boolean(data.appealEligible),
    active: Boolean(data.active),
    moderatorId: String(data.moderatorId || ''),
    moderatorName: String(data.moderatorName || 'Moderator'),
    createdAt: toIso(data.createdAt),
    updatedAt: toIso(data.updatedAt),
  };
}

export async function listBansAdmin(): Promise<UserBanRecord[]> {
  const path = 'bans';
  try {
    const snap = await getDocs(collection(db, path));
    return snap.docs
      .map((d) => mapBan(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function listMyBans(uid: string): Promise<UserBanRecord[]> {
  const path = 'bans';
  try {
    const snap = await getDocs(
      query(collection(db, path), where('userId', '==', uid))
    );
    return snap.docs
      .map((d) => mapBan(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function revokeBan(banId: string, userId: string): Promise<void> {
  const clean = cleanId(banId);
  const cleanUid = cleanId(userId);
  await updateDoc(doc(db, 'bans', clean), {
    active: false,
    updatedAt: serverTimestamp(),
  });
  try {
    await upsertUserDocByAdmin(cleanUid, {
      status: 'active',
      publishingRestricted: false,
      commentingRestricted: false,
      suspendedUntil: null,
      banType: null,
      banReason: null,
    });
  } catch (userErr) {
    const detail = userErr instanceof Error ? userErr.message : String(userErr);
    throw new Error(`Ban record revoked, but updating user status failed: ${detail}`);
  }
  await updateDoc(doc(db, 'public_profiles', cleanUid), {
    status: 'active',
    updatedAt: serverTimestamp(),
  }).catch(() => undefined);
}

export async function liftExpiredBansForUser(uid: string): Promise<boolean> {
  const cleanUid = cleanId(uid);
  if (!cleanUid) return false;
  const nowMs = Date.now();
  try {
    const myBans = await listMyBans(cleanUid);
    const expiredStillMarkedActive = myBans.filter(
      (b) => b.active && !isBanRecordActive(b, nowMs)
    );
    const hasRemainingActive = myBans.some((b) => isBanRecordActive(b, nowMs));
    if (expiredStillMarkedActive.length > 0 && !hasRemainingActive) {
      await updateDoc(doc(db, 'users', cleanUid), {
        status: 'active',
        publishingRestricted: false,
        commentingRestricted: false,
        suspendedUntil: null,
        banType: null,
        banReason: null,
        updatedAt: serverTimestamp(),
      }).catch(() => undefined);
      await updateDoc(doc(db, 'public_profiles', cleanUid), {
        status: 'active',
        updatedAt: serverTimestamp(),
      }).catch(() => undefined);
      return true;
    }
  } catch {
    // Non-blocking cleanup
  }
  return false;
}

export async function submitAppeal(input: {
  userId: string;
  userName: string;
  banId?: string;
  targetType: 'ban' | 'warning' | 'content';
  targetSummary: string;
  reason: string;
  details?: string;
  proofUrl?: string;
}): Promise<string> {
  const appealId = cleanId(
    `apl_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`
  );
  const path = `appeals/${appealId}`;
  try {
    await setDoc(
      doc(db, 'appeals', appealId),
      stripUndefinedDeep({
        id: appealId,
        userId: input.userId,
        userName: input.userName.trim().slice(0, 100),
        banId: input.banId ? cleanId(input.banId) : undefined,
        targetType: input.targetType,
        targetSummary: input.targetSummary.trim().slice(0, 200),
        reason: input.reason.trim().slice(0, 400),
        details: input.details ? input.details.trim().slice(0, 2000) : undefined,
        proofUrl: input.proofUrl ? input.proofUrl.trim().slice(0, 400) : undefined,
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
    await createAdminNotification({
      type: 'appeal',
      severity: 'warning',
      title: `New ${input.targetType} appeal submitted`,
      message: `${input.userName}: ${input.targetSummary.slice(0, 80)}`,
      targetId: appealId,
    }).catch(() => undefined);
    return appealId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

function mapAppeal(id: string, data: Record<string, unknown>): AppealRecord {
  return {
    id,
    userId: String(data.userId || ''),
    userName: String(data.userName || 'User'),
    banId: typeof data.banId === 'string' ? data.banId : undefined,
    targetType:
      data.targetType === 'warning' || data.targetType === 'content'
        ? data.targetType
        : 'ban',
    targetSummary: String(data.targetSummary || ''),
    reason: String(data.reason || ''),
    details: String(data.details || ''),
    proofUrl: typeof data.proofUrl === 'string' ? data.proofUrl : undefined,
    status: (data.status as AppealStatus) || 'pending',
    staffResponse:
      typeof data.staffResponse === 'string' ? data.staffResponse : undefined,
    reviewedBy: typeof data.reviewedBy === 'string' ? data.reviewedBy : undefined,
    createdAt: toIso(data.createdAt),
    updatedAt: toIso(data.updatedAt),
  };
}

export async function listAppealsAdmin(): Promise<AppealRecord[]> {
  const path = 'appeals';
  try {
    const snap = await getDocs(collection(db, path));
    return snap.docs
      .map((d) => mapAppeal(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export function subscribeAppealsAdmin(opts: {
  maxDocs?: number;
  onData: (appeals: AppealRecord[]) => void;
  onError?: (err: unknown) => void;
}): Unsubscribe {
  return onSnapshot(
    query(collection(db, 'appeals'), limit(opts.maxDocs ?? 250)),
    (snap) => {
      const list = snap.docs
        .map((d) => mapAppeal(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      opts.onData(list);
    },
    (err) => {
      console.error('[subscribeAppealsAdmin] Listener error:', err);
      opts.onError?.(err);
    }
  );
}

export async function listMyAppeals(uid: string): Promise<AppealRecord[]> {
  const path = 'appeals';
  try {
    const snap = await getDocs(
      query(collection(db, path), where('userId', '==', uid))
    );
    return snap.docs
      .map((d) => mapAppeal(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function reviewAppealAdmin(
  appealId: string,
  patch: {
    status: AppealStatus;
    staffResponse: string;
    reviewedBy: string;
    targetUserId: string;
  }
): Promise<void> {
  const clean = cleanId(appealId);
  await updateDoc(doc(db, 'appeals', clean), {
    status: patch.status,
    staffResponse: patch.staffResponse.trim().slice(0, 1000),
    reviewedBy: patch.reviewedBy.trim().slice(0, 100),
    updatedAt: serverTimestamp(),
  });
  await createUserNotification({
    userId: cleanId(patch.targetUserId),
    type: 'appeal_update',
    title: `Appeal ${patch.status.replace('_', ' ')}`,
    message: patch.staffResponse.trim().slice(0, 300),
    targetType: 'appeal',
    targetId: clean,
  }).catch(() => undefined);
}

// ============================================================================
// Notifications (User + Admin)
// ============================================================================

export async function createUserNotification(input: {
  userId: string;
  type: UserNotificationType;
  actorId?: string;
  actorName?: string;
  actorPhotoUrl?: string;
  title: string;
  message: string;
  targetType?: UserNotificationRecord['targetType'];
  targetId?: string;
  invitedRole?: UserRole;
  inviteStatus?: 'pending' | 'accepted' | 'declined';
  inviteEmail?: string;
  deterministicId?: string;
}): Promise<string> {
  const notifId = input.deterministicId
    ? cleanId(input.deterministicId).slice(0, 128)
    : cleanId(`ntf_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`);
  const path = `notifications/${notifId}`;
  try {
    const ref = doc(db, 'notifications', notifId);
    if (input.deterministicId) {
      const existing = await getDoc(ref).catch(() => null);
      if (existing?.exists()) {
        return notifId;
      }
    }
    await setDoc(
      ref,
      stripUndefinedDeep({
        id: notifId,
        userId: cleanId(input.userId),
        type: input.type,
        actorId: input.actorId ? cleanId(input.actorId) : undefined,
        actorName: input.actorName ? input.actorName.slice(0, 100) : undefined,
        actorPhotoUrl: input.actorPhotoUrl
          ? input.actorPhotoUrl.slice(0, 200000)
          : undefined,
        title: input.title.trim().slice(0, 140),
        message: input.message.trim().slice(0, 500),
        targetType: input.targetType,
        targetId: input.targetId ? cleanId(input.targetId) : undefined,
        invitedRole: input.invitedRole,
        inviteStatus: input.inviteStatus,
        inviteEmail: input.inviteEmail ? input.inviteEmail.trim().toLowerCase().slice(0, 200) : undefined,
        read: false,
        archived: false,
        createdAt: serverTimestamp(),
      })
    );
    return notifId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function listMyNotifications(uid: string): Promise<UserNotificationRecord[]> {
  const path = 'notifications';
  try {
    const snap = await getDocs(query(collection(db, path), where('userId', '==', uid)));
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          userId: String(data.userId || ''),
          type: (data.type as UserNotificationType) || 'announcement',
          actorId: typeof data.actorId === 'string' ? data.actorId : undefined,
          actorName: typeof data.actorName === 'string' ? data.actorName : undefined,
          actorPhotoUrl:
            typeof data.actorPhotoUrl === 'string' ? data.actorPhotoUrl : undefined,
          title: String(data.title || ''),
          message: String(data.message || ''),
          targetType: data.targetType as UserNotificationRecord['targetType'],
          targetId: typeof data.targetId === 'string' ? data.targetId : undefined,
          invitedRole: typeof data.invitedRole === 'string' ? (data.invitedRole as UserRole) : undefined,
          inviteStatus:
            data.inviteStatus === 'pending' ||
            data.inviteStatus === 'accepted' ||
            data.inviteStatus === 'declined'
              ? data.inviteStatus
              : undefined,
          inviteEmail: typeof data.inviteEmail === 'string' ? data.inviteEmail : undefined,
          read: Boolean(data.read),
          archived: Boolean(data.archived),
          createdAt: toIso(data.createdAt),
        };
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function markUserNotification(
  notifId: string,
  patch: { read?: boolean; archived?: boolean; inviteStatus?: 'accepted' | 'declined' }
): Promise<void> {
  const clean = cleanId(notifId);
  await updateDoc(doc(db, 'notifications', clean), stripUndefinedDeep(patch));
}

export function isAnnouncementDueAndActive(
  ann: AnnouncementRecord,
  nowMs: number = Date.now()
): boolean {
  if (ann.active === false) return false;
  if (ann.scheduledFor) {
    const sched = new Date(ann.scheduledFor).getTime();
    if (!Number.isNaN(sched) && sched > nowMs) return false;
  }
  return true;
}

export function doesAnnouncementMatchUser(
  ann: AnnouncementRecord,
  user: { uid: string; role?: UserRole | string | null; verifiedCreator?: boolean },
  nowMs: number = Date.now()
): boolean {
  if (!isAnnouncementDueAndActive(ann, nowMs)) return false;
  if (
    ann.targetAudience === 'verified_creators' &&
    !user.verifiedCreator &&
    !isStaffRole(user.role)
  ) {
    return false;
  }
  if (ann.targetAudience === 'moderators' && !isStaffRole(user.role)) {
    return false;
  }
  if (
    ann.targetAudience === 'selected_users' &&
    !ann.targetUserIds.includes(user.uid) &&
    !isStaffRole(user.role)
  ) {
    return false;
  }
  return true;
}

export function buildAnnouncementNotificationId(announcementId: string, uid: string): string {
  return cleanId(`ann_${cleanId(announcementId)}_${cleanId(uid)}`).slice(0, 128);
}

function buildAnnouncementNotificationData(ann: AnnouncementRecord, userId: string) {
  const notifType: UserNotificationType =
    ann.category === 'Maintenance Notice' ? 'maintenance' : 'announcement';
  const isEmergency = Boolean(ann.emergency || ann.category === 'Emergency Notice');
  const prefix = isEmergency ? '🚨 Emergency Notice: ' : '📢 Important: ';
  const title = `${prefix}${ann.title.trim()}`.slice(0, 140);
  const bodyPrefix =
    ann.category && ann.category !== 'Announcement' ? `[${ann.category}] ` : '';
  const message = `${bodyPrefix}${ann.body.trim()}`.slice(0, 500);
  const notifId = buildAnnouncementNotificationId(ann.id, userId);

  return {
    notifId,
    notifType,
    title,
    message,
    payload: stripUndefinedDeep({
      id: notifId,
      userId: cleanId(userId),
      type: notifType,
      actorId: ann.authorId ? cleanId(ann.authorId) : undefined,
      actorName: ann.authorName ? ann.authorName.slice(0, 100) : undefined,
      actorPhotoUrl: ann.authorPhotoUrl ? ann.authorPhotoUrl.slice(0, 200000) : undefined,
      title,
      message,
      targetType: 'announcement' as const,
      targetId: cleanId(ann.id),
      read: false,
      archived: false,
      createdAt: serverTimestamp(),
    }),
  };
}

export async function broadcastAnnouncementNotifications(input: {
  announcement: AnnouncementRecord;
  recipients: Array<{ uid: string; role?: UserRole | string; verifiedCreator?: boolean }>;
}): Promise<number> {
  const { announcement, recipients } = input;
  if (!isAnnouncementDueAndActive(announcement)) return 0;

  const eligible = recipients.filter((u) =>
    doesAnnouncementMatchUser(announcement, {
      uid: u.uid,
      role: u.role,
      verifiedCreator: u.verifiedCreator,
    })
  );
  if (eligible.length === 0) return 0;

  let createdCount = 0;
  const chunkSize = 25;
  for (let i = 0; i < eligible.length; i += chunkSize) {
    const chunk = eligible.slice(i, i + chunkSize);
    const results = await Promise.allSettled(
      chunk.map(async (recipient) => {
        const { notifId, payload } = buildAnnouncementNotificationData(
          announcement,
          recipient.uid
        );
        await setDoc(doc(db, 'notifications', notifId), payload);
        return notifId;
      })
    );
    createdCount += results.filter((r) => r.status === 'fulfilled').length;
  }
  return createdCount;
}

export async function reconcileAnnouncementNotificationsForUser(input: {
  uid: string;
  role: UserRole;
  verifiedCreator?: boolean;
  announcements: AnnouncementRecord[];
  existingNotifications: UserNotificationRecord[];
}): Promise<UserNotificationRecord[]> {
  const cleanUid = cleanId(input.uid);
  const existingById = new Set(input.existingNotifications.map((n) => n.id));
  const existingByAnnId = new Set(
    input.existingNotifications
      .filter((n) => n.targetType === 'announcement' && n.targetId)
      .map((n) => String(n.targetId))
  );

  const missing = input.announcements.filter((ann) => {
    if (
      !doesAnnouncementMatchUser(ann, {
        uid: cleanUid,
        role: input.role,
        verifiedCreator: input.verifiedCreator,
      })
    ) {
      return false;
    }
    const detId = buildAnnouncementNotificationId(ann.id, cleanUid);
    return !existingById.has(detId) && !existingByAnnId.has(cleanId(ann.id));
  });

  if (missing.length === 0) return input.existingNotifications;

  const createdRecords: UserNotificationRecord[] = [];
  await Promise.allSettled(
    missing.map(async (ann) => {
      const { notifId, notifType, title, message, payload } =
        buildAnnouncementNotificationData(ann, cleanUid);
      try {
        await setDoc(doc(db, 'notifications', notifId), payload);
      } catch {
        // Ignore duplicate/race if admin fan-out just wrote the deterministic doc
      }
      createdRecords.push({
        id: notifId,
        userId: cleanUid,
        type: notifType,
        actorId: ann.authorId ? cleanId(ann.authorId) : undefined,
        actorName: ann.authorName,
        actorPhotoUrl: ann.authorPhotoUrl,
        title,
        message,
        targetType: 'announcement',
        targetId: cleanId(ann.id),
        read: false,
        archived: false,
        createdAt: ann.createdAt || new Date().toISOString(),
      });
    })
  );

  const seen = new Set(input.existingNotifications.map((n) => n.id));
  const merged = [...createdRecords.filter((c) => !seen.has(c.id)), ...input.existingNotifications];
  return merged.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export async function createAdminNotification(input: {
  type: AdminNotificationType;
  severity: 'info' | 'warning' | 'critical';
  title: string;
  message: string;
  targetId?: string;
}): Promise<string> {
  const notifId = cleanId(
    `antf_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`
  );
  await setDoc(
    doc(db, 'admin_notifications', notifId),
    stripUndefinedDeep({
      id: notifId,
      type: input.type,
      severity: input.severity,
      title: input.title.trim().slice(0, 140),
      message: input.message.trim().slice(0, 500),
      targetId: input.targetId ? cleanId(input.targetId) : undefined,
      read: false,
      archived: false,
      createdAt: serverTimestamp(),
    })
  );
  return notifId;
}

export async function listAdminNotifications(): Promise<AdminNotificationRecord[]> {
  const path = 'admin_notifications';
  try {
    const snap = await getDocs(collection(db, path));
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          type: (data.type as AdminNotificationType) || 'system_issue',
          severity:
            data.severity === 'critical' || data.severity === 'warning'
              ? data.severity
              : 'info',
          title: String(data.title || ''),
          message: String(data.message || ''),
          targetId: typeof data.targetId === 'string' ? data.targetId : undefined,
          read: Boolean(data.read),
          archived: Boolean(data.archived),
          createdAt: toIso(data.createdAt),
        };
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export function subscribeAdminNotifications(opts: {
  maxDocs?: number;
  onData: (notifications: AdminNotificationRecord[]) => void;
  onError?: (err: unknown) => void;
}): Unsubscribe {
  return onSnapshot(
    query(collection(db, 'admin_notifications'), limit(opts.maxDocs ?? 150)),
    (snap) => {
      const list = snap.docs
        .map((d) => {
          const data = d.data();
          return {
            id: d.id,
            type: (data.type as AdminNotificationType) || 'system_issue',
            severity:
              data.severity === 'critical' || data.severity === 'warning'
                ? data.severity
                : 'info',
            title: String(data.title || ''),
            message: String(data.message || ''),
            targetId: typeof data.targetId === 'string' ? data.targetId : undefined,
            read: Boolean(data.read),
            archived: Boolean(data.archived),
            createdAt: toIso(data.createdAt),
          };
        })
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      opts.onData(list);
    },
    (err) => {
      console.error('[subscribeAdminNotifications] Listener error:', err);
      opts.onError?.(err);
    }
  );
}

export async function markAdminNotification(
  notifId: string,
  patch: { read?: boolean; archived?: boolean }
): Promise<void> {
  const clean = cleanId(notifId);
  await updateDoc(doc(db, 'admin_notifications', clean), stripUndefinedDeep(patch));
}

// ============================================================================
// Audit Logs, Verification Requests, Website Settings, Admin Moderation
// ============================================================================

export async function writeAuditLog(input: {
  actorId: string;
  actorName: string;
  actorRole: UserRole;
  action: string;
  targetType: AuditLogRecord['targetType'];
  targetId: string;
  targetLabel: string;
  reason: string;
  result?: 'success' | 'blocked' | 'failed';
}): Promise<void> {
  const logId = cleanId(
    `log_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`
  );
  const path = `audit_logs/${logId}`;
  try {
    await setDoc(doc(db, 'audit_logs', logId), {
      id: logId,
      actorId: input.actorId,
      actorName: (input.actorName.trim() || 'Staff').slice(0, 100),
      actorRole: input.actorRole,
      action: input.action.trim().slice(0, 80),
      targetType: input.targetType,
      targetId: (input.targetId || 'system').slice(0, 128),
      targetLabel: (input.targetLabel || '').slice(0, 160),
      reason: (input.reason.trim() || 'Administrative action').slice(0, 500),
      result: input.result || 'success',
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    console.warn('Audit log write skipped:', path, error);
  }
}

export async function listAuditLogs(): Promise<AuditLogRecord[]> {
  const path = 'audit_logs';
  try {
    const snap = await getDocs(collection(db, path));
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          actorId: String(data.actorId || ''),
          actorName: String(data.actorName || 'Staff'),
          actorRole: normalizeRole(data.actorRole),
          action: String(data.action || ''),
          targetType: (data.targetType as AuditLogRecord['targetType']) || 'settings',
          targetId: String(data.targetId || ''),
          targetLabel: String(data.targetLabel || ''),
          reason: String(data.reason || ''),
          result:
            data.result === 'blocked' || data.result === 'failed'
              ? data.result
              : 'success',
          createdAt: toIso(data.createdAt),
        };
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export function subscribeAuditLogsAdmin(opts: {
  maxDocs?: number;
  onData: (logs: AuditLogRecord[]) => void;
  onError?: (err: unknown) => void;
}): Unsubscribe {
  return onSnapshot(
    query(collection(db, 'audit_logs'), limit(opts.maxDocs ?? 200)),
    (snap) => {
      const list = snap.docs
        .map((d) => {
          const data = d.data();
          return {
            id: d.id,
            actorId: String(data.actorId || ''),
            actorName: String(data.actorName || 'Staff'),
            actorRole: normalizeRole(data.actorRole),
            action: String(data.action || ''),
            targetType: (data.targetType as AuditLogRecord['targetType']) || 'settings',
            targetId: String(data.targetId || ''),
            targetLabel: String(data.targetLabel || ''),
            reason: String(data.reason || ''),
            result:
              data.result === 'blocked' || data.result === 'failed'
                ? data.result
                : 'success',
            createdAt: toIso(data.createdAt),
          };
        })
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      opts.onData(list);
    },
    (err) => {
      console.error('[subscribeAuditLogsAdmin] Listener error:', err);
      opts.onError?.(err);
    }
  );
}

export async function submitVerificationRequest(input: {
  userId: string;
  userName: string;
  username: string;
  portfolioUrl?: string;
  reason: string;
}): Promise<string> {
  const reqId = cleanId(`ver_${input.userId.slice(0, 12)}_${Date.now().toString(36)}`);
  const path = `verification_requests/${reqId}`;
  try {
    await setDoc(
      doc(db, 'verification_requests', reqId),
      stripUndefinedDeep({
        id: reqId,
        userId: input.userId,
        userName: input.userName.trim().slice(0, 100),
        username: input.username.trim().slice(0, 64),
        portfolioUrl: input.portfolioUrl ? input.portfolioUrl.trim().slice(0, 400) : undefined,
        reason: input.reason.trim().slice(0, 800),
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
    await createAdminNotification({
      type: 'verification_request',
      severity: 'info',
      title: `Verification request from ${input.userName}`,
      message: input.reason.trim().slice(0, 200),
      targetId: reqId,
    }).catch(() => undefined);
    return reqId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function listMyVerificationRequests(
  userId: string
): Promise<VerificationRequestRecord[]> {
  const clean = cleanId(userId);
  const path = 'verification_requests';
  try {
    const q = query(collection(db, path), where('userId', '==', clean));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          userId: String(data.userId || ''),
          userName: String(data.userName || 'Creator'),
          username: String(data.username || 'creator'),
          portfolioUrl:
            typeof data.portfolioUrl === 'string' ? data.portfolioUrl : undefined,
          reason: String(data.reason || ''),
          status:
            data.status === 'approved' || data.status === 'rejected'
              ? data.status
              : 'pending',
          reviewedBy: typeof data.reviewedBy === 'string' ? data.reviewedBy : undefined,
          reviewNote: typeof data.reviewNote === 'string' ? data.reviewNote : undefined,
          createdAt: toIso(data.createdAt),
          updatedAt: toIso(data.updatedAt),
        } as VerificationRequestRecord;
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function listVerificationRequestsAdmin(): Promise<VerificationRequestRecord[]> {
  const path = 'verification_requests';
  try {
    const snap = await getDocs(collection(db, path));
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          userId: String(data.userId || ''),
          userName: String(data.userName || 'Creator'),
          username: String(data.username || 'creator'),
          portfolioUrl:
            typeof data.portfolioUrl === 'string' ? data.portfolioUrl : undefined,
          reason: String(data.reason || ''),
          status:
            data.status === 'approved' || data.status === 'rejected'
              ? data.status
              : 'pending',
          reviewedBy: typeof data.reviewedBy === 'string' ? data.reviewedBy : undefined,
          reviewNote: typeof data.reviewNote === 'string' ? data.reviewNote : undefined,
          createdAt: toIso(data.createdAt),
          updatedAt: toIso(data.updatedAt),
        };
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export function subscribeVerificationRequestsAdmin(opts: {
  maxDocs?: number;
  onData: (requests: VerificationRequestRecord[]) => void;
  onError?: (err: unknown) => void;
}): Unsubscribe {
  return onSnapshot(
    query(collection(db, 'verification_requests'), limit(opts.maxDocs ?? 200)),
    (snap) => {
      const list = snap.docs
        .map((d) => {
          const data = d.data();
          return {
            id: d.id,
            userId: String(data.userId || ''),
            userName: String(data.userName || 'Creator'),
            username: String(data.username || 'creator'),
            portfolioUrl:
              typeof data.portfolioUrl === 'string' ? data.portfolioUrl : undefined,
            reason: String(data.reason || ''),
            status:
              data.status === 'approved' || data.status === 'rejected'
                ? data.status
                : 'pending',
            reviewedBy: typeof data.reviewedBy === 'string' ? data.reviewedBy : undefined,
            reviewNote: typeof data.reviewNote === 'string' ? data.reviewNote : undefined,
            createdAt: toIso(data.createdAt),
            updatedAt: toIso(data.updatedAt),
          };
        })
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      opts.onData(list);
    },
    (err) => {
      console.error('[subscribeVerificationRequestsAdmin] Listener error:', err);
      opts.onError?.(err);
    }
  );
}

export async function reviewVerificationRequest(input: {
  reqId: string;
  userId: string;
  approved: boolean;
  reviewedBy: string;
  reviewNote?: string;
}): Promise<void> {
  const clean = cleanId(input.reqId);
  await updateDoc(
    doc(db, 'verification_requests', clean),
    stripUndefinedDeep({
      status: input.approved ? 'approved' : 'rejected',
      reviewedBy: input.reviewedBy.slice(0, 100),
      reviewNote: input.reviewNote ? input.reviewNote.slice(0, 500) : undefined,
      updatedAt: serverTimestamp(),
    })
  );
  if (input.approved) {
    const uid = cleanId(input.userId);
    await updateDoc(doc(db, 'users', uid), {
      verifiedCreator: true,
      role: 'verified_creator',
      updatedAt: serverTimestamp(),
    }).catch(() => undefined);
    await updateDoc(doc(db, 'public_profiles', uid), {
      verifiedCreator: true,
      role: 'verified_creator',
      updatedAt: serverTimestamp(),
    }).catch(() => undefined);
  }
  await createUserNotification({
    userId: cleanId(input.userId),
    type: 'verification',
    title: input.approved
      ? 'Creator verification approved!'
      : 'Creator verification update',
    message:
      input.reviewNote ||
      (input.approved
        ? 'Your Verified Creator badge is now live across AUVERSE Studio.'
        : 'Your verification request was not approved at this time.'),
    targetType: 'profile',
    targetId: cleanId(input.userId),
  }).catch(() => undefined);
}

export async function getWebsiteSettings(): Promise<WebsiteSettingsRecord> {
  const path = 'site_settings/global';
  try {
    const snap = await getDoc(doc(db, 'site_settings', 'global'));
    if (!snap.exists()) return DEFAULT_WEBSITE_SETTINGS;
    const data = snap.data();
    return {
      ...DEFAULT_WEBSITE_SETTINGS,
      id: 'global',
      maintenanceMode: Boolean(data.maintenanceMode),
      maintenanceMessage:
        typeof data.maintenanceMessage === 'string'
          ? data.maintenanceMessage
          : DEFAULT_WEBSITE_SETTINGS.maintenanceMessage,
      homepageBannerTitle:
        typeof data.homepageBannerTitle === 'string'
          ? data.homepageBannerTitle
          : DEFAULT_WEBSITE_SETTINGS.homepageBannerTitle,
      homepageBannerSubtitle:
        typeof data.homepageBannerSubtitle === 'string'
          ? data.homepageBannerSubtitle
          : DEFAULT_WEBSITE_SETTINGS.homepageBannerSubtitle,
      homepageBannerCta:
        typeof data.homepageBannerCta === 'string'
          ? data.homepageBannerCta
          : DEFAULT_WEBSITE_SETTINGS.homepageBannerCta,
      featuredCreatorIds: Array.isArray(data.featuredCreatorIds)
        ? data.featuredCreatorIds.map(String)
        : [],
      categories: Array.isArray(data.categories)
        ? data.categories.map(String)
        : DEFAULT_WEBSITE_SETTINGS.categories,
      genres: Array.isArray(data.genres)
        ? data.genres.map(String)
        : DEFAULT_WEBSITE_SETTINGS.genres,
      popularTags: Array.isArray(data.popularTags)
        ? data.popularTags.map(String)
        : DEFAULT_WEBSITE_SETTINGS.popularTags,
      communityGuidelines:
        typeof data.communityGuidelines === 'string'
          ? data.communityGuidelines
          : DEFAULT_WEBSITE_SETTINGS.communityGuidelines,
      termsOfService:
        typeof data.termsOfService === 'string'
          ? data.termsOfService
          : DEFAULT_WEBSITE_SETTINGS.termsOfService,
      privacyPolicy:
        typeof data.privacyPolicy === 'string'
          ? data.privacyPolicy
          : DEFAULT_WEBSITE_SETTINGS.privacyPolicy,
      rolePermissions:
        data.rolePermissions && typeof data.rolePermissions === 'object'
          ? (data.rolePermissions as RolePermissionsMatrix)
          : DEFAULT_ROLE_PERMISSIONS,
      updatedAt: toIso(data.updatedAt),
      updatedBy: typeof data.updatedBy === 'string' ? data.updatedBy : undefined,
    };
  } catch (error) {
    console.warn('Using fallback website settings:', path, error);
    return DEFAULT_WEBSITE_SETTINGS;
  }
}

export async function saveWebsiteSettings(
  settings: Partial<WebsiteSettingsRecord>,
  updatedBy: string
): Promise<void> {
  const ref = doc(db, 'site_settings', 'global');
  const existing = await getDoc(ref);
  const payload = stripUndefinedDeep({
    maintenanceMode: Boolean(settings.maintenanceMode),
    maintenanceMessage: (
      settings.maintenanceMessage ?? DEFAULT_WEBSITE_SETTINGS.maintenanceMessage
    ).slice(0, 500),
    homepageBannerTitle: (
      settings.homepageBannerTitle ?? DEFAULT_WEBSITE_SETTINGS.homepageBannerTitle
    ).slice(0, 140),
    homepageBannerSubtitle: (
      settings.homepageBannerSubtitle ?? DEFAULT_WEBSITE_SETTINGS.homepageBannerSubtitle
    ).slice(0, 400),
    homepageBannerCta: settings.homepageBannerCta
      ? settings.homepageBannerCta.slice(0, 60)
      : undefined,
    featuredCreatorIds: (settings.featuredCreatorIds || []).slice(0, 20),
    categories: (settings.categories || DEFAULT_WEBSITE_SETTINGS.categories).slice(0, 40),
    genres: (settings.genres || DEFAULT_WEBSITE_SETTINGS.genres).slice(0, 40),
    popularTags: (settings.popularTags || DEFAULT_WEBSITE_SETTINGS.popularTags).slice(0, 50),
    communityGuidelines: (
      settings.communityGuidelines ?? DEFAULT_WEBSITE_SETTINGS.communityGuidelines
    ).slice(0, 15000),
    termsOfService: (
      settings.termsOfService ?? DEFAULT_WEBSITE_SETTINGS.termsOfService
    ).slice(0, 15000),
    privacyPolicy: (
      settings.privacyPolicy ?? DEFAULT_WEBSITE_SETTINGS.privacyPolicy
    ).slice(0, 15000),
    rolePermissions: settings.rolePermissions || DEFAULT_ROLE_PERMISSIONS,
    updatedBy: updatedBy.slice(0, 100),
    updatedAt: serverTimestamp(),
  });

  if (!existing.exists()) {
    await setDoc(ref, { id: 'global', ...payload });
  } else {
    await updateDoc(ref, payload);
  }
}

export async function adminUpdateUser(
  uid: string,
  patch: Partial<{
    displayName: string;
    username: string;
    photoURL: string;
    bannerUrl: string;
    bannerPosition: string;
    bio: string;
    profileEffect: ProfileEffectSettings;
    role: UserRole;
    verifiedCreator: boolean;
    status: AccountStatus;
    staffStatus: string;
    customAdminBanner: string;
    verifiedAdminBadge: boolean;
    roleBadge: string;
    ownerBadge: boolean;
    moderatorBadge: boolean;
    staffAccentColor: string;
    staffDepartment: string;
    staffDescription: string;
    staffRoleTitle: string;
    staffSignature: string;
    customPermissions: Partial<Record<PermissionKey, boolean>>;
    forceLogoutAt: string;
    suspendedUntil: string | null;
    banType: string | null;
    banReason: string | null;
    publishingRestricted: boolean;
    commentingRestricted: boolean;
  }>,
  seedProfile?: AdminUserSeedProfile
): Promise<void> {
  const clean = cleanId(uid);
  const path = `users/${clean}`;
  const sanitizedPatch: Record<string, unknown> = { ...patch };
  if (patch.bannerUrl !== undefined) {
    sanitizedPatch.bannerUrl = patch.bannerUrl.trim().slice(0, 240000);
  }
  if (patch.bannerPosition !== undefined) {
    const rawPos = patch.bannerPosition.trim().slice(0, 32);
    sanitizedPatch.bannerPosition = /^\d{1,3}% \d{1,3}%$/.test(rawPos) ? rawPos : '50% 50%';
  }
  if (patch.customAdminBanner !== undefined) {
    sanitizedPatch.customAdminBanner = patch.customAdminBanner.trim().slice(0, 240000);
  }
  if (patch.profileEffect !== undefined) {
    sanitizedPatch.profileEffect = sanitizeProfileEffectPayload(patch.profileEffect);
  }

  const userRef = doc(db, 'users', clean);
  try {
    await upsertUserDocByAdmin(clean, sanitizedPatch, seedProfile);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }

  const pubKeys = [
    'displayName',
    'username',
    'photoURL',
    'bannerUrl',
    'bannerPosition',
    'bio',
    'profileEffect',
    'role',
    'verifiedCreator',
    'status',
    'staffStatus',
    'customAdminBanner',
    'verifiedAdminBadge',
    'roleBadge',
    'ownerBadge',
    'moderatorBadge',
    'staffAccentColor',
    'staffDepartment',
    'staffDescription',
    'staffRoleTitle',
    'staffSignature',
  ] as const;
  const pubPatch: Record<string, unknown> = { updatedAt: serverTimestamp() };
  let hasPubField = false;
  for (const k of pubKeys) {
    if (sanitizedPatch[k] !== undefined) {
      pubPatch[k] = sanitizedPatch[k];
      hasPubField = true;
    }
  }
  if (hasPubField) {
    const pubRef = doc(db, 'public_profiles', clean);
    try {
      const pubSnap = await getDoc(pubRef);
      if (pubSnap.exists()) {
        await updateDoc(pubRef, pubPatch);
      } else {
        const userSnap = await getDoc(userRef);
        const u = userSnap.data() || {};
        const displayName = String(
          sanitizedPatch.displayName || u.displayName || seedProfile?.displayName || 'AU Creator'
        ).slice(0, 100);
        const rawUsername = String(
          sanitizedPatch.username || u.username || seedProfile?.username || displayName || 'au_creator'
        )
          .toLowerCase()
          .replace(/[^a-z0-9_]/g, '_')
          .slice(0, 64);
        await setDoc(
          pubRef,
          stripUndefinedDeep({
            uid: clean,
            displayName,
            username: rawUsername || 'au_creator',
            bio: typeof u.bio === 'string' ? u.bio : '',
            role: (sanitizedPatch.role as UserRole) || (u.role as UserRole) || 'creator',
            verifiedCreator:
              sanitizedPatch.verifiedCreator !== undefined
                ? Boolean(sanitizedPatch.verifiedCreator)
                : Boolean(u.verifiedCreator),
            status: (sanitizedPatch.status as AccountStatus) || (u.status as AccountStatus) || 'active',
            privacy:
              u.privacy && typeof u.privacy === 'object' ? u.privacy : DEFAULT_PRIVACY_SETTINGS,
            followersCount: 0,
            followingCount: 0,
            online: false,
            ...pubPatch,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
        );
      }
    } catch (err) {
      console.warn('[adminUpdateUser] public_profiles sync notice:', err);
    }
  }
}

export async function forceLogoutUser(
  uid: string,
  seedProfile?: AdminUserSeedProfile
): Promise<void> {
  const clean = cleanId(uid);
  await upsertUserDocByAdmin(
    clean,
    { forceLogoutAt: new Date().toISOString() },
    seedProfile
  );
}

export async function createModerationLockForRemovedAu(input: {
  publishId: string;
  authorId: string;
  title?: string;
  reason?: string;
  moderatorId?: string;
}): Promise<void> {
  const cleanPub = cleanId(input.publishId);
  const cleanAuthor = cleanId(input.authorId);
  await setDoc(doc(db, 'moderation_locks', cleanPub), {
    publishId: cleanPub,
    authorId: cleanAuthor,
    ...(input.title ? { title: input.title.slice(0, 140) } : {}),
    locked: true,
    reason: (input.reason || 'Removed by moderation').slice(0, 400),
    moderatorId: input.moderatorId || auth.currentUser?.uid || 'staff',
    updatedAt: serverTimestamp(),
    createdAt: serverTimestamp(),
  });
}

export async function clearModerationLockForAu(publishId: string): Promise<void> {
  const cleanPub = cleanId(publishId);
  await deleteDoc(doc(db, 'moderation_locks', cleanPub)).catch(() => undefined);
}

export async function moderatePublishedAu(
  publishId: string,
  patch: Partial<{
    featured: boolean;
    category: string;
    tags: string[];
    moderationStatus: ModerationContentStatus;
    moderationReason: string;
    commentsLocked: boolean;
    interactionsDisabled: boolean;
    shadowHidden: boolean;
    archived: boolean;
    authorId: string;
  }>
): Promise<void> {
  const clean = cleanId(publishId);
  const { authorId, ...auPatch } = patch;
  await updateDoc(
    doc(db, 'published_aus', clean),
    stripUndefinedDeep({
      ...auPatch,
      updatedAt: serverTimestamp(),
    })
  );

  if (
    patch.moderationStatus === 'removed' ||
    patch.moderationStatus === 'hidden' ||
    patch.shadowHidden === true
  ) {
    let resolvedAuthor = authorId || '';
    if (!resolvedAuthor) {
      const snap = await getDoc(doc(db, 'published_aus', clean)).catch(() => null);
      resolvedAuthor = snap?.exists() ? String(snap.data()?.authorId || '') : '';
    }
    if (resolvedAuthor) {
      await createModerationLockForRemovedAu({
        publishId: clean,
        authorId: resolvedAuthor,
        reason: patch.moderationReason || `AU marked as ${patch.moderationStatus || 'hidden'}`,
      }).catch(() => undefined);
    }
  } else if (patch.moderationStatus === 'active') {
    await clearModerationLockForAu(clean);
  }
}
