export type UserRole =
  | 'owner'
  | 'super_admin'
  | 'admin'
  | 'moderator'
  | 'content_moderator'
  | 'community_manager'
  | 'verified_creator'
  | 'creator'
  | 'reader'
  | 'user';

export type PermissionKey =
  | 'manage_users'
  | 'manage_admins'
  | 'manage_moderators'
  | 'view_reports'
  | 'resolve_reports'
  | 'delete_content'
  | 'restore_content'
  | 'send_announcements'
  | 'edit_announcements'
  | 'ban_users'
  | 'suspend_users'
  | 'reset_passwords'
  | 'view_audit_logs'
  | 'manage_website_settings'
  | 'manage_templates'
  | 'manage_categories'
  | 'view_analytics'
  | 'manage_verification_requests';

export const ALL_PERMISSIONS: { key: PermissionKey; label: string; group: string }[] = [
  { key: 'manage_users', label: 'Manage Users', group: 'Users & Access' },
  { key: 'manage_admins', label: 'Manage Admins', group: 'Users & Access' },
  { key: 'manage_moderators', label: 'Manage Moderators', group: 'Users & Access' },
  { key: 'manage_verification_requests', label: 'Manage Verification Requests', group: 'Users & Access' },
  { key: 'reset_passwords', label: 'Reset Passwords', group: 'Users & Access' },
  { key: 'ban_users', label: 'Ban Users', group: 'Enforcement' },
  { key: 'suspend_users', label: 'Suspend Users', group: 'Enforcement' },
  { key: 'view_reports', label: 'View Reports', group: 'Moderation' },
  { key: 'resolve_reports', label: 'Resolve Reports', group: 'Moderation' },
  { key: 'delete_content', label: 'Delete Content', group: 'Moderation' },
  { key: 'restore_content', label: 'Restore Content', group: 'Moderation' },
  { key: 'send_announcements', label: 'Send Announcements', group: 'Communications' },
  { key: 'edit_announcements', label: 'Edit Announcements', group: 'Communications' },
  { key: 'view_audit_logs', label: 'View Audit Logs', group: 'Platform' },
  { key: 'manage_website_settings', label: 'Manage Website Settings', group: 'Platform' },
  { key: 'manage_templates', label: 'Manage Templates', group: 'Platform' },
  { key: 'manage_categories', label: 'Manage Categories', group: 'Platform' },
  { key: 'view_analytics', label: 'View Analytics', group: 'Platform' },
];

export const CONFIGURABLE_ROLES: { role: UserRole; label: string; description: string }[] = [
  { role: 'owner', label: 'Owner', description: 'Full unrestricted platform ownership' },
  { role: 'super_admin', label: 'Super Admin', description: 'Full platform & staff governance' },
  { role: 'admin', label: 'Administrator', description: 'Full community, content, and user management' },
  { role: 'moderator', label: 'Moderator', description: 'Report triage, warnings, suspensions, and content moderation' },
  { role: 'content_moderator', label: 'Content Moderator', description: 'Review & moderate published AUs, tags, and comments' },
  { role: 'community_manager', label: 'Community Manager', description: 'Announcements, featured content, and verification review' },
  { role: 'verified_creator', label: 'Verified Creator', description: 'Verified AU author with trusted badge' },
  { role: 'creator', label: 'Creator', description: 'Standard AU writer & publisher' },
  { role: 'reader', label: 'Reader', description: 'Community reader & commenter' },
];

export type RolePermissionsMatrix = Record<string, Partial<Record<PermissionKey, boolean>>>;

const ALL_TRUE = Object.fromEntries(ALL_PERMISSIONS.map((p) => [p.key, true])) as Record<
  PermissionKey,
  boolean
>;

export const DEFAULT_ROLE_PERMISSIONS: RolePermissionsMatrix = {
  owner: { ...ALL_TRUE },
  super_admin: { ...ALL_TRUE },
  admin: {
    ...ALL_TRUE,
    manage_admins: false,
  },
  moderator: {
    view_reports: true,
    resolve_reports: true,
    delete_content: true,
    restore_content: true,
    ban_users: true,
    suspend_users: true,
    view_audit_logs: true,
    view_analytics: true,
  },
  content_moderator: {
    view_reports: true,
    resolve_reports: true,
    delete_content: true,
    restore_content: true,
    manage_categories: true,
  },
  community_manager: {
    view_reports: true,
    send_announcements: true,
    edit_announcements: true,
    manage_verification_requests: true,
    manage_categories: true,
    view_analytics: true,
  },
  verified_creator: {},
  creator: {},
  reader: {},
  user: {},
};

export const STAFF_ROLES: UserRole[] = [
  'owner',
  'super_admin',
  'admin',
  'moderator',
  'content_moderator',
  'community_manager',
];

export function isStaffRole(role: UserRole | string | undefined | null): boolean {
  if (!role) return false;
  return (STAFF_ROLES as string[]).includes(role);
}

export function isFullAdminRole(role: UserRole | string | undefined | null): boolean {
  return role === 'owner' || role === 'super_admin' || role === 'admin';
}

export function formatRoleLabel(role: UserRole | string | undefined | null): string {
  if (!role) return 'Creator';
  const match = CONFIGURABLE_ROLES.find((r) => r.role === role);
  if (match) return match.label;
  if (role === 'user') return 'Creator';
  return String(role)
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

export function hasPermission(
  role: UserRole | string | undefined | null,
  permission: PermissionKey,
  roleMatrix?: RolePermissionsMatrix,
  userOverrides?: Partial<Record<PermissionKey, boolean>>
): boolean {
  if (role === 'owner') return true;
  if (userOverrides && typeof userOverrides[permission] === 'boolean') {
    return Boolean(userOverrides[permission]);
  }
  const normalizedRole = role || 'creator';
  const matrix = roleMatrix?.[normalizedRole] ?? DEFAULT_ROLE_PERMISSIONS[normalizedRole];
  return Boolean(matrix?.[permission]);
}

export interface SocialLinks {
  twitter?: string;
  instagram?: string;
  tiktok?: string;
  discord?: string;
  tumblr?: string;
  carrd?: string;
  pinterest?: string;
  youtube?: string;
}

export type WritingStatus =
  | 'Writing'
  | 'On Hiatus'
  | 'Completed'
  | 'Planning'
  | 'Rewriting'
  | 'Open to Collab';

export const WRITING_STATUS_OPTIONS: WritingStatus[] = [
  'Writing',
  'On Hiatus',
  'Completed',
  'Planning',
  'Rewriting',
  'Open to Collab',
];

export type ThemePreference = 'dark' | 'light' | 'system';

export type ProfileEffectType =
  | 'none'
  | 'snow'
  | 'sakura'
  | 'stars'
  | 'hearts'
  | 'leaves'
  | 'rain'
  | 'bubbles'
  | 'fireflies'
  | 'shooting_stars'
  | 'confetti'
  | 'aurora'
  | 'butterflies'
  | 'lanterns'
  | 'galaxy'
  | 'diamond_sparkles'
  | 'golden_aura'
  | 'flame_aura';

export type ProfileEffectIntensity = 'low' | 'medium' | 'high';
export type ProfileEffectSize = 'small' | 'medium' | 'large' | 'huge';
export type ProfileEffectScope = 'profile_only' | 'site_wide';

export interface ProfileEffectSettings {
  enabled: boolean;
  effect: ProfileEffectType;
  intensity: ProfileEffectIntensity;
  size: ProfileEffectSize;
  speed: number; // 0.4 to 2.0 multiplier
  opacity: number; // 0.15 to 1.0
  scope: ProfileEffectScope;
  respectReducedMotion: boolean;
  confettiOnAchievement: boolean;
}

export const DEFAULT_PROFILE_EFFECT: ProfileEffectSettings = {
  enabled: false,
  effect: 'sakura',
  intensity: 'medium',
  size: 'medium',
  speed: 1,
  opacity: 0.78,
  scope: 'profile_only',
  respectReducedMotion: true,
  confettiOnAchievement: true,
};

export const PROFILE_EFFECT_OPTIONS: {
  id: ProfileEffectType;
  label: string;
  emoji: string;
  description: string;
  isNew?: boolean;
}[] = [
  { id: 'snow', label: 'Falling Snow', emoji: '❄️', description: 'Detailed six-arm snowflakes spinning in layered wind' },
  { id: 'sakura', label: 'Sakura Petals', emoji: '🌸', description: 'Shaded cherry blossom petals flipping and tumbling' },
  { id: 'stars', label: 'Sparkling Stars', emoji: '✨', description: 'Glowing multi-point stars twinkling with halo light' },
  { id: 'hearts', label: 'Floating Hearts', emoji: '❤️', description: 'Glowing hearts pulsing and swaying as they rise' },
  { id: 'leaves', label: 'Falling Leaves', emoji: '🍂', description: 'Maple, oak & birch leaves in warm autumn shades' },
  { id: 'rain', label: 'Rain', emoji: '🌧️', description: 'Luminous diagonal rain streaks with surface splashes' },
  { id: 'bubbles', label: 'Floating Bubbles', emoji: '🫧', description: 'Glossy wobbling bubbles that shimmer and pop' },
  { id: 'fireflies', label: 'Fireflies', emoji: '🌙', description: 'Soft bioluminescent glow orbs wandering in curves' },
  { id: 'shooting_stars', label: 'Shooting Stars', emoji: '☄️', description: 'Twinkling night sky with long glowing meteor trails' },
  { id: 'confetti', label: 'Confetti', emoji: '🎊', description: 'Mixed shapes and ribbons fluttering in celebration' },
  { id: 'aurora', label: 'Aurora', emoji: '🌠', description: 'Sweeping northern lights curtains with shimmering rays' },
  { id: 'butterflies', label: 'Butterflies', emoji: '🦋', description: 'Iridescent articulated butterflies gliding across air' },
  { id: 'lanterns', label: 'Floating Lanterns', emoji: '🏮', description: 'Warm glowing sky lanterns drifting upward gently' },
  { id: 'galaxy', label: 'Galaxy', emoji: '🌌', description: 'Swirling cosmic nebula clouds & drifting starlight dust', isNew: true },
  { id: 'diamond_sparkles', label: 'Diamond Sparkles', emoji: '💎', description: 'Prismatic faceted crystal glints flashing cleanly', isNew: true },
  { id: 'golden_aura', label: 'Golden Aura', emoji: '👑', description: 'Warm gilded stardust filaments and halo luminescence', isNew: true },
  { id: 'flame_aura', label: 'Flame Aura', emoji: '🔥', description: 'Buoyant rising ember sparks and flickering heat wisps', isNew: true },
];

const VALID_PROFILE_EFFECT_IDS = new Set<ProfileEffectType>([
  'none',
  ...PROFILE_EFFECT_OPTIONS.map((o) => o.id),
]);

export function sanitizeProfileEffectPayload(
  input?: Partial<ProfileEffectSettings> | null
): ProfileEffectSettings {
  const src = input || {};
  const effect: ProfileEffectType =
    typeof src.effect === 'string' && VALID_PROFILE_EFFECT_IDS.has(src.effect as ProfileEffectType)
      ? (src.effect as ProfileEffectType)
      : DEFAULT_PROFILE_EFFECT.effect;
  const intensity =
    src.intensity === 'low' || src.intensity === 'medium' || src.intensity === 'high'
      ? src.intensity
      : DEFAULT_PROFILE_EFFECT.intensity;
  const size: ProfileEffectSize =
    src.size === 'small' || src.size === 'medium' || src.size === 'large' || src.size === 'huge'
      ? src.size
      : DEFAULT_PROFILE_EFFECT.size;
  const speed =
    typeof src.speed === 'number' && Number.isFinite(src.speed)
      ? Math.max(0.4, Math.min(2.0, Number(src.speed.toFixed(2))))
      : DEFAULT_PROFILE_EFFECT.speed;
  const opacity =
    typeof src.opacity === 'number' && Number.isFinite(src.opacity)
      ? Math.max(0.15, Math.min(1.0, Number(src.opacity.toFixed(2))))
      : DEFAULT_PROFILE_EFFECT.opacity;
  const scope =
    src.scope === 'site_wide' || src.scope === 'profile_only'
      ? src.scope
      : DEFAULT_PROFILE_EFFECT.scope;
  return {
    enabled: Boolean(src.enabled),
    effect,
    intensity,
    size,
    speed,
    opacity,
    scope,
    respectReducedMotion:
      typeof src.respectReducedMotion === 'boolean'
        ? src.respectReducedMotion
        : DEFAULT_PROFILE_EFFECT.respectReducedMotion,
    confettiOnAchievement:
      typeof src.confettiOnAchievement === 'boolean'
        ? src.confettiOnAchievement
        : DEFAULT_PROFILE_EFFECT.confettiOnAchievement,
  };
}

export type WriterStatsPrivacyLevel = 'public' | 'followers' | 'private';

export interface StatsPrivacySettings {
  overall: WriterStatsPrivacyLevel;
  general: WriterStatsPrivacyLevel;
  readingAnalytics: WriterStatsPrivacyLevel;
  audience: WriterStatsPrivacyLevel;
  growth: WriterStatsPrivacyLevel;
  achievements: WriterStatsPrivacyLevel;
}

export const DEFAULT_STATS_PRIVACY: StatsPrivacySettings = {
  overall: 'public',
  general: 'public',
  readingAnalytics: 'public',
  audience: 'public',
  growth: 'public',
  achievements: 'public',
};

export interface WriterStatsRecord {
  userId: string;
  visibility: WriterStatsPrivacyLevel;
  sectionPrivacy: StatsPrivacySettings;
  // Cumulative interaction counters updated live
  views: number;
  reads: number;
  completedReads: number;
  readTimeTotalMinutes: number;
  likes: number;
  favorites: number;
  reposts: number;
  comments: number;
  shares: number;
  returningReaders: number;
  totalUniqueReaders: number;
  // Growth window metrics
  followers7d: number;
  followers30d: number;
  viewsThisWeek: number;
  readsThisMonth: number;
  // Bounded bucket maps (month key, country name, mobile/desktop, hour 00-23, Mon-Sun)
  countryBuckets: Record<string, number>;
  deviceBuckets: Record<string, number>;
  hourlyBuckets: Record<string, number>;
  weekdayBuckets: Record<string, number>;
  monthlyViews: Record<string, number>;
  monthlyReads: Record<string, number>;
  monthlyEngagement: Record<string, number>;
  // Real period-scoped counters (UTC day & week keys) for Today / Week leaderboards
  dailyViews?: Record<string, number>;
  dailyReads?: Record<string, number>;
  dailyLikes?: Record<string, number>;
  weeklyViews?: Record<string, number>;
  weeklyReads?: Record<string, number>;
  weeklyLikes?: Record<string, number>;
  // Chapter / AU highlights
  auReads: Record<string, number>;
  auShares: Record<string, number>;
  auCompletions: Record<string, number>;
  popularAuId?: string;
  popularAuTitle?: string;
  mostSharedAuId?: string;
  mostSharedAuTitle?: string;
  // Author & achievement metadata
  publishedAusCount: number;
  totalChaptersCount: number;
  eventParticipation: number;
  featuredAuthor: boolean;
  updatedAt: string;
  createdAt: string;
}

export interface ComputedWriterStatistics {
  // General
  totalViews: number;
  totalReads: number;
  totalLikes: number;
  totalFavorites: number;
  totalReposts: number;
  totalComments: number;
  followers: number;
  following: number;
  totalPublishedAUs: number;
  totalChapters: number;
  draftCount: number; // Strictly owner-only
  // Reading Analytics
  avgReadTimeMinutes: number;
  completionRate: number; // 0-100
  avgLikesPerChapter: number;
  avgCommentsPerChapter: number;
  mostPopularChapter: { id?: string; title: string; views: number; likes: number };
  mostSharedChapter: { id?: string; title: string; shares: number };
  readerReturnRate: number; // 0-100
  // Audience
  topCountries: { country: string; count: number; pct: number }[];
  devices: { mobile: number; desktop: number; mobilePct: number; desktopPct: number };
  peakReadingHours: { hour: number; label: string; count: number }[];
  peakHourSummary: string;
  weekdayActivity: { day: string; count: number }[];
  mostActiveDay: string;
  // Growth
  newFollowers7d: number;
  newFollowers30d: number;
  viewsThisWeek: number;
  readsThisMonth: number;
  engagementRate: number; // 0-100+
  monthlySeries: { month: string; label: string; views: number; reads: number; engagement: number }[];
  // Achievements
  verifiedStatus: boolean;
  achievementBadges: { id: string; label: string; detail: string; earned: boolean; progressPct: number }[];
  eventParticipation: number;
  communityRank: number;
  communityTotalCreators: number;
  communityPercentile: number;
  featuredAuthorStatus: boolean;
}

export interface UserPrivacySettings {
  profileVisibility: 'public' | 'private';
  whoCanFollow: 'everyone' | 'verified_only' | 'nobody';
  whoCanComment: 'everyone' | 'followers' | 'nobody';
  whoCanViewReadingLists: 'everyone' | 'followers' | 'only_me';
  showActivity: boolean;
  showOnlineStatus: boolean;
  notifyLikes: boolean;
  notifyFavorites: boolean;
  notifyReposts: boolean;
  notifyComments: boolean;
  notifyReplies: boolean;
  notifyFollows: boolean;
  notifyFeatured: boolean;
  notifyAnnouncements: boolean;
  emailNotifications: boolean;
}

export const DEFAULT_PRIVACY_SETTINGS: UserPrivacySettings = {
  profileVisibility: 'public',
  whoCanFollow: 'everyone',
  whoCanComment: 'everyone',
  whoCanViewReadingLists: 'everyone',
  showActivity: true,
  showOnlineStatus: true,
  notifyLikes: true,
  notifyFavorites: true,
  notifyReposts: true,
  notifyComments: true,
  notifyReplies: true,
  notifyFollows: true,
  notifyFeatured: true,
  notifyAnnouncements: true,
  emailNotifications: false,
};

export type AuthProvider = 'google' | 'password';
export type LoginEventMethod = 'google' | 'password' | 'signup';

export interface LoginHistoryEntry {
  time?: string;
  timestamp?: string;
  method?: LoginEventMethod;
  device: string;
  platform?: string;
  userAgent?: string;
}

export interface LoginEventRecord {
  id: string;
  uid: string;
  email: string;
  displayName: string;
  method: LoginEventMethod;
  emailVerified: boolean;
  deviceLabel: string;
  createdAt: string;
}

export interface StaffProfileFields {
  staffStatus?: string;
  customAdminBanner?: string;
  verifiedAdminBadge?: boolean;
  roleBadge?: string;
  ownerBadge?: boolean;
  moderatorBadge?: boolean;
  staffAccentColor?: string;
  staffDepartment?: string;
  staffDescription?: string;
  staffRoleTitle?: string;
  staffSignature?: string;
}

export interface PublicProfileRecord extends StaffProfileFields {
  uid: string;
  displayName: string;
  username: string;
  photoURL?: string;
  bannerUrl?: string;
  bannerPosition?: string;
  bio: string;
  pronouns?: string;
  website?: string;
  socialLinks?: SocialLinks;
  favoriteQuote?: string;
  statusMessage?: string;
  writingStatus?: WritingStatus;
  accentColor?: string;
  themePreference?: ThemePreference;
  role: UserRole;
  verifiedCreator: boolean;
  pinnedAuId?: string;
  favoriteGenres?: string[];
  privacy: UserPrivacySettings;
  profileEffect?: ProfileEffectSettings;
  statsPrivacy?: StatsPrivacySettings;
  followersCount: number;
  followingCount: number;
  online?: boolean;
  lastActiveAt?: string;
  status?: AccountStatus;
  totalActiveDays?: number;
  createdAt: string;
  updatedAt: string;
}

export type AccountStatus = 'active' | 'disabled' | 'suspended' | 'banned' | 'deleted';

export interface AdminUserRecord extends StaffProfileFields {
  uid: string;
  displayName: string;
  username: string;
  email: string;
  photoURL?: string;
  bannerUrl?: string;
  bannerPosition?: string;
  bio?: string;
  pronouns?: string;
  website?: string;
  socialLinks?: SocialLinks;
  favoriteQuote?: string;
  statusMessage?: string;
  writingStatus?: WritingStatus;
  accentColor?: string;
  themePreference?: ThemePreference;
  favoriteGenres?: string[];
  privacy?: UserPrivacySettings;
  profileEffect?: ProfileEffectSettings;
  statsPrivacy?: StatsPrivacySettings;
  role: UserRole;
  verifiedCreator: boolean;
  status: AccountStatus;
  suspendedUntil?: string | null;
  banType?: BanType | null;
  banReason?: string | null;
  publishingRestricted?: boolean;
  commentingRestricted?: boolean;
  customPermissions?: Partial<Record<PermissionKey, boolean>>;
  twoFactorEnabled?: boolean;
  lastLoginAt?: string;
  lastActiveAt?: string;
  lastDeviceLabel?: string;
  authProvider?: AuthProvider;
  emailVerified?: boolean;
  loginHistory?: LoginHistoryEntry[];
  forceLogoutAt?: string;
  fromLoginLogOnly?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AdminUserSeedProfile {
  displayName?: string;
  username?: string;
  email?: string;
  photoURL?: string;
  authProvider?: AuthProvider;
  emailVerified?: boolean;
  lastLoginAt?: string;
  lastDeviceLabel?: string;
  loginHistory?: LoginHistoryEntry[];
  role?: UserRole;
  status?: AccountStatus;
}

export type AuStoryStatus = 'ongoing' | 'completed' | 'hiatus' | 'cancelled';
export type AuVisibility = 'public' | 'unlisted' | 'private';
export type ReadingDirection = 'ltr' | 'rtl' | 'vertical';
export type ModerationContentStatus = 'active' | 'hidden' | 'removed' | 'archived';

export type ReportCategory =
  | 'plagiarism'
  | 'copyright'
  | 'spam'
  | 'harassment'
  | 'hate_speech'
  | 'impersonation'
  | 'nsfw'
  | 'violence'
  | 'misinformation'
  | 'scam'
  | 'fake_account'
  | 'other';

export const REPORT_CATEGORIES: { id: ReportCategory; label: string; defaultPriority: ReportPriority }[] = [
  { id: 'plagiarism', label: 'Plagiarism', defaultPriority: 'high' },
  { id: 'copyright', label: 'Copyright Infringement', defaultPriority: 'high' },
  { id: 'harassment', label: 'Harassment', defaultPriority: 'high' },
  { id: 'hate_speech', label: 'Hate Speech', defaultPriority: 'critical' },
  { id: 'violence', label: 'Violence / Threats', defaultPriority: 'critical' },
  { id: 'nsfw', label: 'NSFW / Explicit Content', defaultPriority: 'medium' },
  { id: 'impersonation', label: 'Impersonation', defaultPriority: 'high' },
  { id: 'scam', label: 'Scam / Phishing', defaultPriority: 'critical' },
  { id: 'misinformation', label: 'Misinformation', defaultPriority: 'medium' },
  { id: 'spam', label: 'Spam / Flooding', defaultPriority: 'low' },
  { id: 'fake_account', label: 'Fake Account', defaultPriority: 'medium' },
  { id: 'other', label: 'Other', defaultPriority: 'low' },
];

export type ReportStatus =
  | 'pending'
  | 'reviewing'
  | 'needs_info'
  | 'escalated'
  | 'resolved'
  | 'rejected';

export type ReportPriority = 'low' | 'medium' | 'high' | 'critical';

export interface ModerationReportRecord {
  id: string;
  category: ReportCategory;
  reporterId: string;
  reporterName: string;
  reportedUserId: string;
  reportedUserName: string;
  targetType: 'au' | 'comment' | 'user';
  targetId: string;
  targetTitle: string;
  description: string;
  evidenceUrls: string[];
  status: ReportStatus;
  priority: ReportPriority;
  assignedToUid?: string;
  assignedToName?: string;
  resolutionSummary?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ReportInternalNote {
  id: string;
  authorId: string;
  authorName: string;
  note: string;
  createdAt: string;
}

export type WarningLevel = 'first_warning' | 'second_warning' | 'final_warning';

export interface UserWarningRecord {
  id: string;
  userId: string;
  userName: string;
  level: WarningLevel;
  reason: string;
  moderatorId: string;
  moderatorName: string;
  expiresAt?: string;
  acknowledged: boolean;
  createdAt: string;
}

export type BanType =
  | 'temporary_ban'
  | 'permanent_ban'
  | 'publishing_restriction'
  | 'comment_restriction'
  | 'account_suspension';

export interface UserBanRecord {
  id: string;
  userId: string;
  userName: string;
  type: BanType;
  reason: string;
  durationDays?: number;
  expiresAt?: string;
  appealEligible: boolean;
  active: boolean;
  moderatorId: string;
  moderatorName: string;
  createdAt: string;
  updatedAt: string;
}

export function isBanRecordActive(
  ban: Pick<UserBanRecord, 'active' | 'expiresAt'>,
  nowMs: number = Date.now()
): boolean {
  if (!ban.active) return false;
  if (ban.expiresAt) {
    const expMs = Date.parse(ban.expiresAt);
    if (Number.isFinite(expMs) && expMs <= nowMs) {
      return false;
    }
  }
  return true;
}

export type AppealStatus = 'pending' | 'needs_info' | 'approved' | 'rejected';

export interface AppealRecord {
  id: string;
  userId: string;
  userName: string;
  banId?: string;
  targetType: 'ban' | 'warning' | 'content';
  targetSummary: string;
  reason: string;
  details: string;
  proofUrl?: string;
  status: AppealStatus;
  staffResponse?: string;
  reviewedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export type AnnouncementCategory =
  | 'Website News'
  | 'Announcement'
  | 'Update'
  | 'Patch Notes'
  | 'Event'
  | 'Maintenance Notice'
  | 'Community Guidelines'
  | 'Emergency Notice';

export interface AnnouncementRecord {
  id: string;
  title: string;
  body: string;
  category: AnnouncementCategory;
  authorId: string;
  authorName: string;
  authorUsername: string;
  authorRole: UserRole;
  authorPhotoUrl?: string;
  pinned: boolean;
  emergency: boolean;
  active: boolean;
  targetAudience: 'everyone' | 'verified_creators' | 'moderators' | 'selected_users';
  targetUserIds: string[];
  scheduledFor?: string;
  actionLabel?: string;
  actionUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export type UserNotificationType =
  | 'like'
  | 'favorite'
  | 'repost'
  | 'comment'
  | 'reply'
  | 'follow'
  | 'featured'
  | 'report_update'
  | 'announcement'
  | 'maintenance'
  | 'warning'
  | 'appeal_update'
  | 'verification'
  | 'role_update'
  | 'role_invite'
  | 'role_invite_response';

export interface UserNotificationRecord {
  id: string;
  userId: string;
  type: UserNotificationType;
  actorId?: string;
  actorName?: string;
  actorPhotoUrl?: string;
  title: string;
  message: string;
  targetType?: 'au' | 'profile' | 'report' | 'appeal' | 'announcement';
  targetId?: string;
  invitedRole?: UserRole;
  inviteStatus?: 'pending' | 'accepted' | 'declined';
  inviteEmail?: string;
  read: boolean;
  archived: boolean;
  createdAt: string;
}

export type AdminNotificationType =
  | 'new_user'
  | 'new_report'
  | 'appeal'
  | 'trending_au'
  | 'verification_request'
  | 'security_alert'
  | 'system_issue';

export interface AdminNotificationRecord {
  id: string;
  type: AdminNotificationType;
  severity: 'info' | 'warning' | 'critical';
  title: string;
  message: string;
  targetId?: string;
  read: boolean;
  archived: boolean;
  createdAt: string;
}

export interface AuditLogRecord {
  id: string;
  actorId: string;
  actorName: string;
  actorRole: UserRole;
  action: string;
  targetType: 'user' | 'au' | 'comment' | 'report' | 'announcement' | 'settings' | 'appeal' | 'verification';
  targetId: string;
  targetLabel: string;
  reason: string;
  result: 'success' | 'blocked' | 'failed';
  createdAt: string;
}

export interface VerificationRequestRecord {
  id: string;
  userId: string;
  userName: string;
  username: string;
  portfolioUrl?: string;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
  reviewedBy?: string;
  reviewNote?: string;
  createdAt: string;
  updatedAt: string;
}

export interface WebsiteSettingsRecord {
  id: string;
  maintenanceMode: boolean;
  maintenanceMessage: string;
  homepageBannerTitle: string;
  homepageBannerSubtitle: string;
  homepageBannerCta?: string;
  featuredCreatorIds: string[];
  categories: string[];
  genres: string[];
  popularTags: string[];
  communityGuidelines: string;
  termsOfService: string;
  privacyPolicy: string;
  rolePermissions: RolePermissionsMatrix;
  updatedAt: string;
  updatedBy?: string;
}

export function sanitizeSafeHttpUrl(url: string | undefined | null): string {
  if (!url) return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
  } catch {
    return '';
  }
  return '';
}

export type LeaderboardTimePeriod = 'today' | 'week' | 'month' | 'year' | 'all_time';

export type WriterLevel =
  | 'New Writer'
  | 'Rising Writer'
  | 'Popular Writer'
  | 'Master Storyteller'
  | 'Legendary Author';

export type ReaderLevel =
  | 'Beginner Reader'
  | 'Casual Reader'
  | 'Bookworm'
  | 'Elite Reader'
  | 'Legendary Reader';

export interface PeriodBucketCounts {
  readingMin?: number;
  writingMin?: number;
  screenMin?: number;
  chapters?: number;
  finished?: number;
  reviews?: number;
  helpful?: number;
  comments?: number;
  events?: number;
}

export interface UserActivityStatsRecord {
  userId: string;
  readingTimeMinutes: number;
  writingTimeMinutes: number;
  screenTimeMinutes: number;
  dailyStreak: number;
  longestStreak: number;
  lastActiveDayKey: string;
  chaptersRead: number;
  ausFinished: number;
  reviewsWritten: number;
  helpfulCommentsCount: number;
  commentsPostedCount: number;
  likesGivenCount: number;
  eventParticipation: number;
  validReportPenalty: number;
  dailyBuckets: Record<string, PeriodBucketCounts>;
  weeklyBuckets: Record<string, PeriodBucketCounts>;
  monthlyBuckets: Record<string, PeriodBucketCounts>;
  yearlyBuckets: Record<string, PeriodBucketCounts>;
  createdAt: string;
  updatedAt: string;
}

export interface WriterLeaderboardEntry {
  rank: number;
  userId: string;
  displayName: string;
  username: string;
  photoURL?: string;
  role: UserRole;
  verifiedCreator?: boolean;
  verifiedAdminBadge?: boolean;
  ownerBadge?: boolean;
  moderatorBadge?: boolean;
  roleBadge?: string;
  totalScore: number;
  writerLevel: WriterLevel;
  currentStreak: number;
  publishedWorksCount: number;
  publishedChaptersCount: number;
  totalReads: number;
  totalViews: number;
  likesCount: number;
  favoritesCount: number;
  repostsCount: number;
  commentsCount: number;
  followersCount: number;
  completionRatePct: number;
  retentionRatePct: number;
  averageRating: number;
  consistentPublishingDays: number;
  validReportPenalty: number;
}

export interface ReaderLeaderboardEntry {
  rank: number;
  userId: string;
  displayName: string;
  username: string;
  photoURL?: string;
  role: UserRole;
  verifiedCreator?: boolean;
  totalScore: number;
  readerLevel: ReaderLevel;
  readingTimeMinutes: number;
  screenTimeMinutes: number;
  currentStreak: number;
  chaptersRead: number;
  ausFinished: number;
  readingConsistencyDays: number;
  communityParticipation: number;
  helpfulCommentsCount: number;
  reviewsWritten: number;
  eventParticipation: number;
}

export interface LeaderboardSnapshot {
  periodId: LeaderboardTimePeriod;
  periodKey: string;
  computedAt: string;
  writers: WriterLeaderboardEntry[];
  readers: ReaderLeaderboardEntry[];
}

export interface AuReviewRecord {
  userId: string;
  publishId: string;
  authorName: string;
  authorUsername?: string;
  authorPhotoUrl?: string;
  rating: number;
  reviewText: string;
  helpfulCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface ReadingProgressRecord {
  publishId: string;
  title: string;
  authorName: string;
  coverColor?: string;
  coverImageUrl?: string;
  panelIndex: number;
  totalPanels: number;
  scrollPct?: number;
  readMode: 'cards' | 'scroll';
  updatedAt: string;
}
