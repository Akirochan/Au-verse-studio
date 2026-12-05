import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  Award,
  BadgeCheck,
  BarChart3,
  Bell,
  Bookmark,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Crop,
  Crown,
  Edit3,
  ExternalLink,
  Eye,
  FileEdit,
  Flag,
  Flame,
  Globe,
  Heart,
  ImagePlus,
  Link2,
  Lock,
  Monitor,
  Move,
  Palette,
  Pin,
  Plus,
  Quote,
  RotateCcw,
  Save,
  Scale,
  Shield,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  Trophy,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { isOwnerEmail, PublishedAuRecord, UserRole } from '../../lib/firestoreSync';
import {
  BookmarkRecord,
  checkUsernameAvailability,
  FollowEdgeRecord,
  getFollowState,
  getFriendlyProfileErrorMessage,
  getPublicProfile,
  listBookmarks,
  listFollowers,
  listFollowing,
  listFollowRequests,
  listMyVerificationRequests,
  normalizeUsernameHandle,
  removeFollowRequest,
  requestFollow,
  submitVerificationRequest,
  toggleFollowUser,
  updateMyProfile,
  acceptFollowRequest,
} from '../../lib/moderationSync';
import {
  recordStoryAnalyticsEvent,
  saveWriterStatsPrivacy,
} from '../../lib/writerStatsSync';
import { useStudioStore } from '../../store/useStudioStore';
import {
  computeEffectiveStreak,
  fetchLeaderboardsSnapshot,
  formatDurationMinutes,
  subscribeActivityStats,
} from '../../lib/leaderboardSync';
import {
  DEFAULT_PRIVACY_SETTINGS,
  DEFAULT_PROFILE_EFFECT,
  DEFAULT_STATS_PRIVACY,
  isFullAdminRole,
  isStaffRole,
  ProfileEffectSettings,
  PublicProfileRecord,
  ReaderLeaderboardEntry,
  sanitizeSafeHttpUrl,
  SocialLinks,
  StatsPrivacySettings,
  ThemePreference,
  UserActivityStatsRecord,
  UserPrivacySettings,
  VerificationRequestRecord,
  WRITING_STATUS_OPTIONS,
  WriterLeaderboardEntry,
  WritingStatus,
} from '../../types/moderation';
import { RoleTag } from '../RoleTag';
import { ProfileEffectsOverlay } from '../ProfileEffectsOverlay';
import { ProfileEffectControls } from '../ProfileEffectControls';
import { WriterStatisticsTab } from '../WriterStatisticsTab';
import { ImageCropperModal } from './ImageCropperModal';

type ProfileTab = 'aus' | 'stats' | 'reading' | 'followers' | 'following';
type EditorSection = 'identity' | 'social' | 'effects' | 'privacy' | 'staff';

const PRESET_GENRES = [
  'Angst',
  'Fluff',
  'Slow Burn',
  'Enemies to Lovers',
  'Campus AU',
  'Sci-Fi',
  'Mystery',
  'Soulmate AU',
  'Found Family',
  'Slice of Life',
  'Thriller',
  'Fantasy',
];

const ACCENT_SWATCHES = [
  '#0EA5E9',
  '#38BDF8',
  '#6366F1',
  '#8B5CF6',
  '#EC4899',
  '#F43F5E',
  '#F59E0B',
  '#10B981',
  '#14B8A6',
];

interface DraftProfileForm {
  displayName: string;
  username: string;
  photoURL: string;
  bannerUrl: string;
  bannerPosition: string;
  bio: string;
  pronouns: string;
  website: string;
  favoriteQuote: string;
  statusMessage: string;
  writingStatus: WritingStatus;
  accentColor: string;
  themePreference: ThemePreference;
  favoriteGenres: string[];
  socialLinks: SocialLinks;
  privacy: UserPrivacySettings;
  profileEffect: ProfileEffectSettings;
  statsPrivacy: StatsPrivacySettings;
  twoFactorEnabled: boolean;
  // Admin-only Staff Settings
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

function parsePositionPercent(pos: string | undefined): { x: number; y: number } {
  if (!pos) return { x: 50, y: 50 };
  const parts = pos.trim().split(/\s+/);
  const px = parseFloat(parts[0] || '50');
  const py = parseFloat(parts[1] || '50');
  return {
    x: Number.isFinite(px) ? Math.max(0, Math.min(100, px)) : 50,
    y: Number.isFinite(py) ? Math.max(0, Math.min(100, py)) : 50,
  };
}

function buildSocialUrl(network: keyof SocialLinks, rawHandle: string): string | null {
  const val = rawHandle.trim();
  if (!val) return null;
  if (/^https?:\/\//i.test(val)) {
    return sanitizeSafeHttpUrl(val) || null;
  }
  const clean = val.replace(/^@+/, '');
  switch (network) {
    case 'carrd':
      return sanitizeSafeHttpUrl(clean.includes('.') ? `https://${clean}` : `https://${clean}.carrd.co`) || null;
    case 'twitter':
      return `https://x.com/${encodeURIComponent(clean)}`;
    case 'instagram':
      return `https://instagram.com/${encodeURIComponent(clean)}`;
    case 'tiktok':
      return `https://www.tiktok.com/@${encodeURIComponent(clean)}`;
    case 'tumblr':
      return clean.includes('.') ? sanitizeSafeHttpUrl(`https://${clean}`) || null : `https://${encodeURIComponent(clean)}.tumblr.com`;
    case 'pinterest':
      return `https://www.pinterest.com/${encodeURIComponent(clean)}`;
    case 'youtube':
      return clean.startsWith('UC') && clean.length > 16
        ? `https://www.youtube.com/channel/${encodeURIComponent(clean)}`
        : `https://www.youtube.com/@${encodeURIComponent(clean)}`;
    case 'discord':
      return null;
  }
}

const SOCIAL_NETWORK_LABELS: { key: keyof SocialLinks; label: string; placeholder: string }[] = [
  { key: 'carrd', label: 'Carrd Link', placeholder: 'yourname.carrd.co' },
  { key: 'twitter', label: 'X (Twitter)', placeholder: '@username' },
  { key: 'instagram', label: 'Instagram', placeholder: '@username' },
  { key: 'tiktok', label: 'TikTok', placeholder: '@username' },
  { key: 'discord', label: 'Discord', placeholder: 'username' },
  { key: 'tumblr', label: 'Tumblr', placeholder: 'blogname' },
  { key: 'pinterest', label: 'Pinterest', placeholder: '@username' },
  { key: 'youtube', label: 'YouTube', placeholder: '@channel' },
];

export function ProfileModal({
  authUser,
  userRole,
  myProfile,
  publicProfiles,
  publishedAus,
  twoFactorEnabledInitial = false,
  onProfileSaved,
  onFollowChanged,
  onReadPublishedAu,
  onOpenPrivacy,
  onOpenAppeals,
}: {
  authUser: { uid: string; displayName: string | null; email: string | null; photoURL: string | null };
  userRole: UserRole;
  myProfile: PublicProfileRecord | null;
  publicProfiles: Record<string, PublicProfileRecord>;
  publishedAus: PublishedAuRecord[];
  twoFactorEnabledInitial?: boolean;
  onProfileSaved: (updatedProfile?: PublicProfileRecord | null) => void;
  onFollowChanged?: () => void;
  onReadPublishedAu: (au: PublishedAuRecord) => void;
  onOpenPrivacy: () => void;
  onOpenAppeals: () => void;
}) {
  const {
    isProfileModalOpen,
    isPrivacyModalOpen,
    isAppealsModalOpen,
    isTransparencyModalOpen,
    reportModalTarget,
    viewingProfileUid,
    setProfileModalOpen,
    setViewingProfileUid,
    setReportModalTarget,
    setUiTheme,
    projects,
    pushToast,
  } = useStudioStore();

  const targetUid = viewingProfileUid || authUser.uid;
  const isOwnProfile = targetUid === authUser.uid;
  const isFullAdmin = isFullAdminRole(userRole);
  const isOwnerUser = isOwnerEmail(authUser.email) || userRole === 'owner';

  const [liveTargetProfile, setLiveTargetProfile] = useState<{
    uid: string;
    record: PublicProfileRecord | null;
  }>({ uid: '', record: null });

  const profile = isOwnProfile
    ? myProfile || publicProfiles[authUser.uid]
    : liveTargetProfile.uid === targetUid && liveTargetProfile.record
      ? liveTargetProfile.record
      : publicProfiles[targetUid];

  const [tab, setTab] = useState<ProfileTab>('aus');
  const [editing, setEditing] = useState(false);
  const [editorSection, setEditorSection] = useState<EditorSection>('identity');
  const [previewChanges, setPreviewChanges] = useState(false);

  const [followers, setFollowers] = useState<FollowEdgeRecord[]>([]);
  const [following, setFollowing] = useState<FollowEdgeRecord[]>([]);
  const [bookmarks, setBookmarks] = useState<BookmarkRecord[]>([]);
  const [followRequests, setFollowRequests] = useState<FollowEdgeRecord[]>([]);
  const [followState, setFollowState] = useState<{
    uid: string;
    isFollowing: boolean;
    isRequested: boolean;
  }>({ uid: '', isFollowing: false, isRequested: false });
  const [followBusy, setFollowBusy] = useState(false);
  const [handlingRequestUid, setHandlingRequestUid] = useState<string | null>(null);
  const [loadingSocial, setLoadingSocial] = useState(false);
  const [activityStats, setActivityStats] = useState<UserActivityStatsRecord | null>(null);
  const [rankSnapshot, setRankSnapshot] = useState<{
    writer: WriterLeaderboardEntry | null;
    reader: ReaderLeaderboardEntry | null;
  }>({ writer: null, reader: null });
  const activeTargetRef = useRef(targetUid);
  activeTargetRef.current = targetUid;

  const amIFollowing = !isOwnProfile && followState.uid === targetUid && followState.isFollowing;
  const amIRequested = !isOwnProfile && followState.uid === targetUid && followState.isRequested;
  const followResolvedForTarget =
    isOwnProfile || (followState.uid === targetUid && liveTargetProfile.uid === targetUid);

  const buildFormFromProfile = useCallback(
    (src?: PublicProfileRecord | null): DraftProfileForm => ({
      displayName: src?.displayName || authUser.displayName || 'AU Creator',
      username: src?.username || 'au_creator',
      photoURL: src?.photoURL ?? authUser.photoURL ?? '',
      bannerUrl: src?.bannerUrl || '',
      bannerPosition: src?.bannerPosition || '50% 50%',
      bio: src?.bio || '',
      pronouns: src?.pronouns || '',
      website: src?.website || '',
      favoriteQuote: src?.favoriteQuote || '',
      statusMessage: src?.statusMessage || '',
      writingStatus: src?.writingStatus || 'Writing',
      accentColor: src?.accentColor || '#0EA5E9',
      themePreference: src?.themePreference || 'dark',
      favoriteGenres: src?.favoriteGenres || [],
      socialLinks: { ...(src?.socialLinks || {}) },
      privacy: {
        ...DEFAULT_PRIVACY_SETTINGS,
        ...(src?.privacy || {}),
      },
      profileEffect: {
        ...DEFAULT_PROFILE_EFFECT,
        ...(src?.profileEffect || {}),
      },
      statsPrivacy: {
        ...DEFAULT_STATS_PRIVACY,
        ...(src?.statsPrivacy || {}),
      },
      twoFactorEnabled: Boolean(twoFactorEnabledInitial),
      staffStatus: src?.staffStatus || '',
      customAdminBanner: src?.customAdminBanner || '',
      verifiedAdminBadge: Boolean(src?.verifiedAdminBadge),
      roleBadge: src?.roleBadge || '',
      ownerBadge: Boolean(src?.ownerBadge),
      moderatorBadge: Boolean(src?.moderatorBadge),
      staffAccentColor: src?.staffAccentColor || '#0EA5E9',
      staffDepartment: src?.staffDepartment || '',
      staffDescription: src?.staffDescription || '',
      staffRoleTitle: src?.staffRoleTitle || '',
      staffSignature: src?.staffSignature || '',
    }),
    [authUser.displayName, authUser.photoURL, twoFactorEnabledInitial]
  );

  const [initialForm, setInitialForm] = useState<DraftProfileForm>(() =>
    buildFormFromProfile(profile)
  );
  const [form, setForm] = useState<DraftProfileForm>(() => buildFormFromProfile(profile));
  const [customGenreInput, setCustomGenreInput] = useState('');

  // Username availability checker
  const [usernameStatus, setUsernameStatus] = useState<{
    state: 'idle' | 'checking' | 'available' | 'unavailable';
    message?: string;
  }>({ state: 'idle' });

  // Save state & friendly error / success animation
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [saveSuccessVisible, setSaveSuccessVisible] = useState(false);
  const [effectBurstTick, setEffectBurstTick] = useState(0);

  // Image cropper state
  const [cropperState, setCropperState] = useState<{
    open: boolean;
    src: string;
    mode: 'avatar' | 'banner';
    target: 'avatar' | 'banner' | 'staffBanner';
  }>({ open: false, src: '', mode: 'avatar', target: 'avatar' });

  // Interactive banner focal drag ref
  const bannerDragRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  } | null>(null);

  // Verification request state
  const [showVerifyForm, setShowVerifyForm] = useState(false);
  const [verifyPortfolio, setVerifyPortfolio] = useState('');
  const [verifyReason, setVerifyReason] = useState('');
  const [submittingVerify, setSubmittingVerify] = useState(false);
  const [myVerifyRequests, setMyVerifyRequests] = useState<VerificationRequestRecord[]>([]);

  const applyThemePreference = useCallback(
    (pref: ThemePreference) => {
      if (pref === 'system') {
        const prefersDark =
          typeof window !== 'undefined' &&
          window.matchMedia('(prefers-color-scheme: dark)').matches;
        setUiTheme(prefersDark ? 'dark' : 'light');
      } else {
        setUiTheme(pref);
      }
    },
    [setUiTheme]
  );

  const loadSocialData = useCallback(async () => {
    if (!isProfileModalOpen || !targetUid) return;
    const requestedUid = targetUid;
    setLoadingSocial(true);
    setFollowers([]);
    setFollowing([]);
    setBookmarks([]);
    if (requestedUid !== authUser.uid) {
      setFollowRequests([]);
      setMyVerifyRequests([]);
    }

    try {
      if (requestedUid !== authUser.uid) {
        const [state, freshProfile] = await Promise.all([
          getFollowState(requestedUid, authUser.uid).catch(() => ({
            isFollowing: false,
            isRequested: false,
          })),
          getPublicProfile(requestedUid).catch(() => null),
        ]);
        if (activeTargetRef.current !== requestedUid) return;
        setLiveTargetProfile({ uid: requestedUid, record: freshProfile });
        setFollowState({
          uid: requestedUid,
          isFollowing: state.isFollowing,
          isRequested: state.isRequested,
        });

        const [flwrs, flwing, bkmks] = await Promise.all([
          listFollowers(requestedUid).catch(() => [] as FollowEdgeRecord[]),
          listFollowing(requestedUid).catch(() => [] as FollowEdgeRecord[]),
          listBookmarks(requestedUid).catch(() => [] as BookmarkRecord[]),
        ]);
        if (activeTargetRef.current !== requestedUid) return;
        setFollowers(flwrs);
        setFollowing(flwing);
        setBookmarks(bkmks);
      } else {
        setFollowState({ uid: requestedUid, isFollowing: false, isRequested: false });
        const [flwrs, flwing, bkmks, reqs, verReqs] = await Promise.all([
          listFollowers(requestedUid).catch(() => [] as FollowEdgeRecord[]),
          listFollowing(requestedUid).catch(() => [] as FollowEdgeRecord[]),
          listBookmarks(requestedUid).catch(() => [] as BookmarkRecord[]),
          listFollowRequests(requestedUid).catch(() => [] as FollowEdgeRecord[]),
          listMyVerificationRequests(requestedUid).catch(() => [] as VerificationRequestRecord[]),
        ]);
        if (activeTargetRef.current !== requestedUid) return;
        setFollowers(flwrs);
        setFollowing(flwing);
        setBookmarks(bkmks);
        setFollowRequests(reqs);
        setMyVerifyRequests(verReqs);
      }
    } finally {
      if (activeTargetRef.current === requestedUid) {
        setLoadingSocial(false);
      }
    }
  }, [authUser.uid, isProfileModalOpen, targetUid]);

  const handleCloseModal = useCallback(() => {
    if (editing && isOwnProfile) {
      applyThemePreference(initialForm.themePreference);
    }
    setEditing(false);
    setPreviewChanges(false);
    setSaveError('');
    setProfileModalOpen(false);
  }, [applyThemePreference, editing, initialForm.themePreference, isOwnProfile, setProfileModalOpen]);

  useEffect(() => {
    if (!isProfileModalOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === 'Escape' &&
        !isPrivacyModalOpen &&
        !isAppealsModalOpen &&
        !isTransparencyModalOpen &&
        !reportModalTarget &&
        !cropperState.open
      ) {
        handleCloseModal();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    cropperState.open,
    handleCloseModal,
    isAppealsModalOpen,
    isPrivacyModalOpen,
    isProfileModalOpen,
    isTransparencyModalOpen,
    reportModalTarget,
  ]);

  useEffect(() => {
    if (!isProfileModalOpen || !editing || !isOwnProfile) return;
    if (previewChanges) {
      applyThemePreference(form.themePreference);
    } else {
      applyThemePreference(initialForm.themePreference);
    }
  }, [
    applyThemePreference,
    editing,
    form.themePreference,
    initialForm.themePreference,
    isOwnProfile,
    isProfileModalOpen,
    previewChanges,
  ]);

  useEffect(() => {
    if (isProfileModalOpen) {
      setTab('aus');
      setEditing(false);
      setEditorSection('identity');
      setPreviewChanges(false);
      setShowVerifyForm(false);
      setSaveError('');
      setSaveSuccessVisible(false);
      loadSocialData();
    }
  }, [isProfileModalOpen, targetUid, loadSocialData]);

  useEffect(() => {
    if (!isProfileModalOpen || !targetUid) {
      setActivityStats(null);
      return;
    }
    const unsub = subscribeActivityStats(targetUid, setActivityStats);
    let cancelled = false;
    fetchLeaderboardsSnapshot('all_time', {
      uid: authUser.uid,
      isStaff: isStaffRole(userRole),
      aus: publishedAus,
      profiles: Object.values(publicProfiles),
    })
      .then((snap) => {
        if (cancelled) return;
        setRankSnapshot({
          writer: snap.writers.find((w) => w.userId === targetUid) || null,
          reader: snap.readers.find((r) => r.userId === targetUid) || null,
        });
      })
      .catch(() => undefined);

    return () => {
      cancelled = true;
      unsub();
    };
  }, [isProfileModalOpen, targetUid, authUser.uid, userRole, publishedAus, publicProfiles]);

  useEffect(() => {
    if (!profile) return;
    const next = buildFormFromProfile(profile);
    setInitialForm(next);
    if (!editing) {
      setForm(next);
    }
  }, [profile, buildFormFromProfile, editing]);

  // Debounced live username availability check when editing
  useEffect(() => {
    if (!editing || !isOwnProfile) return;
    const normalizedCurrent = normalizeUsernameHandle(form.username);
    const normalizedInitial = normalizeUsernameHandle(initialForm.username);
    if (normalizedCurrent === normalizedInitial && normalizedCurrent.length >= 3) {
      setUsernameStatus({ state: 'available', message: 'Current username' });
      return;
    }

    setUsernameStatus({ state: 'checking' });
    const timer = window.setTimeout(async () => {
      const res = await checkUsernameAvailability(form.username, authUser.uid);
      if (res.available) {
        setUsernameStatus({ state: 'available', message: `@${res.normalized} is available` });
      } else {
        setUsernameStatus({ state: 'unavailable', message: res.reason });
      }
    }, 350);

    return () => window.clearTimeout(timer);
  }, [editing, isOwnProfile, form.username, initialForm.username, authUser.uid]);

  const isDirty = useMemo(
    () => JSON.stringify(form) !== JSON.stringify(initialForm),
    [form, initialForm]
  );

  const userAus = useMemo(() => {
    const now = Date.now();
    return publishedAus
      .filter((au) => {
        if (au.authorId !== targetUid) return false;
        if (!isOwnProfile && !isStaffRole(userRole)) {
          if (au.isDraft || au.archived || au.shadowHidden) return false;
          if (au.moderationStatus === 'removed' || au.moderationStatus === 'hidden') return false;
          if (au.visibility !== 'public') return false;
          if (au.scheduledPublishAt) {
            const ts = new Date(au.scheduledPublishAt).getTime();
            if (!Number.isNaN(ts) && ts > now) return false;
          }
        }
        return true;
      })
      .sort((a, b) => {
        const aPinned = profile?.pinnedAuId === a.id ? 1 : 0;
        const bPinned = profile?.pinnedAuId === b.id ? 1 : 0;
        if (aPinned !== bPinned) return bPinned - aPinned;
        return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
      });
  }, [publishedAus, targetUid, isOwnProfile, userRole, profile?.pinnedAuId]);

  const metrics = useMemo(() => {
    let totalLikes = 0;
    let totalFavorites = 0;
    let totalViews = 0;
    for (const au of userAus) {
      totalLikes += au.likesCount || 0;
      totalFavorites += au.favoritesCount || 0;
      totalViews += au.viewsCount || 0;
    }
    const score = userAus.length * 40 + totalLikes * 4 + totalFavorites * 5 + Math.floor(totalViews / 10);
    const level = Math.max(1, Math.min(25, Math.floor(Math.sqrt(score / 25)) + 1));
    return {
      totalLikes,
      totalFavorites,
      totalViews,
      level,
    };
  }, [userAus]);

  // Display record uses unsaved draft in Live Preview Mode or when tuning Profile Effects
  const displayedProfile = useMemo<PublicProfileRecord | null>(() => {
    if (!profile && !isOwnProfile) return null;
    if (editing && isOwnProfile && (previewChanges || editorSection === 'effects')) {
      const baseRecord =
        profile ||
        ({
          uid: authUser.uid,
          role: userRole,
          verifiedCreator: false,
          followersCount: followers.length,
          followingCount: following.length,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        } as PublicProfileRecord);

      if (!previewChanges && editorSection === 'effects') {
        return {
          ...baseRecord,
          accentColor: form.accentColor,
          profileEffect: form.profileEffect,
        } as PublicProfileRecord;
      }

      return {
        ...baseRecord,
        displayName: form.displayName.trim() || 'AU Creator',
        username: normalizeUsernameHandle(form.username) || 'au_creator',
        photoURL: form.photoURL || undefined,
        bannerUrl: form.bannerUrl || undefined,
        bannerPosition: form.bannerPosition,
        bio: form.bio,
        pronouns: form.pronouns || undefined,
        website: form.website || undefined,
        favoriteQuote: form.favoriteQuote || undefined,
        statusMessage: form.statusMessage || undefined,
        writingStatus: form.writingStatus,
        accentColor: form.accentColor,
        themePreference: form.themePreference,
        favoriteGenres: form.favoriteGenres,
        socialLinks: form.socialLinks,
        privacy: form.privacy,
        profileEffect: form.profileEffect,
        statsPrivacy: form.statsPrivacy,
        ...(isFullAdmin
          ? {
              staffStatus: form.staffStatus || undefined,
              customAdminBanner: form.customAdminBanner || undefined,
              verifiedAdminBadge: form.verifiedAdminBadge,
              roleBadge: form.roleBadge || undefined,
              ownerBadge: isOwnerUser ? form.ownerBadge : profile?.ownerBadge,
              moderatorBadge: form.moderatorBadge,
              staffAccentColor: form.staffAccentColor,
              staffDepartment: form.staffDepartment || undefined,
              staffDescription: form.staffDescription || undefined,
              staffRoleTitle: form.staffRoleTitle || undefined,
              staffSignature: form.staffSignature || undefined,
            }
          : {}),
      } as PublicProfileRecord;
    }
    return profile || null;
  }, [
    profile,
    isOwnProfile,
    editing,
    previewChanges,
    editorSection,
    authUser.uid,
    userRole,
    followers.length,
    following.length,
    form,
    isFullAdmin,
    isOwnerUser,
  ]);

  const earnedAchievements = useMemo(() => {
    const p = displayedProfile;
    if (!p) return [];
    const list: { id: string; label: string; detail: string }[] = [];
    if (userAus.length >= 1) {
      list.push({ id: 'first_au', label: 'Published Author', detail: `${userAus.length} published AU${userAus.length > 1 ? 's' : ''}` });
    }
    if (userAus.length >= 5) {
      list.push({ id: 'prolific', label: 'Prolific Storyteller', detail: '5+ published AUs' });
    }
    if (metrics.totalLikes >= 10 || metrics.totalFavorites >= 5) {
      list.push({ id: 'loved', label: 'Reader Favorite', detail: `${metrics.totalLikes} likes · ${metrics.totalFavorites} favorites` });
    }
    if (metrics.totalViews >= 100) {
      list.push({ id: 'views', label: 'Rising Readership', detail: `${metrics.totalViews} total views` });
    }
    if (followers.length >= 5) {
      list.push({ id: 'community', label: 'Community Builder', detail: `${followers.length} followers` });
    }
    if (p.verifiedCreator) {
      list.push({ id: 'verified', label: 'Verified Creator', detail: 'Authenticated AUVERSE creator' });
    }
    if (isStaffRole(p.role) || p.verifiedAdminBadge) {
      list.push({ id: 'staff', label: 'AUVERSE Staff', detail: p.staffRoleTitle || 'Platform Governance' });
    }
    return list;
  }, [displayedProfile, userAus.length, metrics.totalLikes, metrics.totalFavorites, metrics.totalViews, followers.length]);

  if (!isProfileModalOpen) return null;

  const isTargetPrivate = displayedProfile?.privacy?.profileVisibility === 'private';
  const isPrivateLocked =
    !isOwnProfile &&
    !isStaffRole(userRole) &&
    isTargetPrivate &&
    (!followResolvedForTarget || !amIFollowing);

  const canViewReadingLists =
    isOwnProfile ||
    isStaffRole(userRole) ||
    displayedProfile?.privacy?.whoCanViewReadingLists === 'everyone' ||
    (displayedProfile?.privacy?.whoCanViewReadingLists === 'followers' && amIFollowing);

  const canFollowTarget =
    !isOwnProfile &&
    displayedProfile?.privacy?.whoCanFollow !== 'nobody' &&
    (displayedProfile?.privacy?.whoCanFollow !== 'verified_only' ||
      Boolean(myProfile?.verifiedCreator) ||
      isStaffRole(userRole));

  const openFileInCropper = (
    e: React.ChangeEvent<HTMLInputElement>,
    mode: 'avatar' | 'banner',
    target: 'avatar' | 'banner' | 'staffBanner'
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCropperState({ open: true, src: reader.result, mode, target });
      }
    };
    reader.onerror = () => {
      pushToast({ type: 'error', title: 'Could not read image file' });
    };
    reader.readAsDataURL(file);
  };

  const handleApplyCrop = (dataUrl: string) => {
    const target = cropperState.target;
    setForm((prev) => {
      if (target === 'avatar') return { ...prev, photoURL: dataUrl };
      if (target === 'staffBanner') return { ...prev, customAdminBanner: dataUrl };
      return { ...prev, bannerUrl: dataUrl, bannerPosition: '50% 50%' };
    });
    setCropperState({ open: false, src: '', mode: 'avatar', target: 'avatar' });
    pushToast({
      type: 'success',
      title: 'Image cropped',
      message: 'Click Save Changes when ready to publish.',
    });
  };

  const handleSaveProfile = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setSaveError('');

    if (!form.displayName.trim()) {
      const msg = 'Display name cannot be empty.';
      setSaveError(msg);
      pushToast({ type: 'error', title: 'Display name required', message: msg });
      return;
    }

    if (usernameStatus.state === 'unavailable') {
      const msg = usernameStatus.message || 'Please choose an available username.';
      setSaveError(msg);
      pushToast({ type: 'error', title: 'Username unavailable', message: msg });
      return;
    }

    setSaving(true);
    try {
      const updated = await updateMyProfile(
        authUser.uid,
        {
          displayName: form.displayName,
          username: form.username,
          photoURL: form.photoURL,
          bannerUrl: form.bannerUrl,
          bannerPosition: form.bannerPosition,
          bio: form.bio,
          pronouns: form.pronouns,
          website: form.website,
          favoriteQuote: form.favoriteQuote,
          statusMessage: form.statusMessage,
          writingStatus: form.writingStatus,
          accentColor: form.accentColor,
          themePreference: form.themePreference,
          favoriteGenres: form.favoriteGenres,
          socialLinks: form.socialLinks,
          privacy: form.privacy,
          profileEffect: form.profileEffect,
          statsPrivacy: form.statsPrivacy,
          twoFactorEnabled: form.twoFactorEnabled,
          ...(isFullAdmin
            ? {
                staffStatus: form.staffStatus,
                customAdminBanner: form.customAdminBanner,
                verifiedAdminBadge: form.verifiedAdminBadge,
                roleBadge: form.roleBadge,
                ...(isOwnerUser ? { ownerBadge: form.ownerBadge } : {}),
                moderatorBadge: form.moderatorBadge,
                staffAccentColor: form.staffAccentColor,
                staffDepartment: form.staffDepartment,
                staffDescription: form.staffDescription,
                staffRoleTitle: form.staffRoleTitle,
                staffSignature: form.staffSignature,
              }
            : {}),
        },
        { isAdmin: isFullAdmin, isOwner: isOwnerUser }
      );

      saveWriterStatsPrivacy(authUser.uid, form.statsPrivacy).catch(() => undefined);
      applyThemePreference(form.themePreference);
      setInitialForm(form);
      setEditing(false);
      setPreviewChanges(false);
      setSaveSuccessVisible(true);
      if (form.profileEffect.confettiOnAchievement && earnedAchievements.length > 0) {
        setEffectBurstTick((t) => t + 1);
      }
      window.setTimeout(() => setSaveSuccessVisible(false), 3200);
      onProfileSaved(updated);
      pushToast({
        type: 'success',
        title: 'Profile updated',
        message: 'Your changes are now live across AUVERSE Studio.',
      });
    } catch (err) {
      const friendly = getFriendlyProfileErrorMessage(err);
      setSaveError(friendly);
      pushToast({
        type: 'error',
        title: 'Profile update failed',
        message: friendly,
      });
    } finally {
      setSaving(false);
    }
  };

  const handleResetUnsaved = () => {
    setForm(initialForm);
    applyThemePreference(initialForm.themePreference);
    setSaveError('');
    setPreviewChanges(false);
    pushToast({ type: 'info', title: 'Unsaved changes reset' });
  };

  const handleCancelEdit = () => {
    setForm(initialForm);
    applyThemePreference(initialForm.themePreference);
    setSaveError('');
    setPreviewChanges(false);
    setEditing(false);
    pushToast({
      type: 'info',
      title: 'Edits canceled',
      message: 'Previous profile and effect settings were restored.',
    });
  };

  const handleAddGenre = (genre: string) => {
    const clean = genre.trim().slice(0, 40);
    if (!clean) return;
    if (form.favoriteGenres.some((g) => g.toLowerCase() === clean.toLowerCase())) {
      pushToast({ type: 'info', title: `${clean} is already in your genres` });
      return;
    }
    if (form.favoriteGenres.length >= 12) {
      pushToast({ type: 'warning', title: 'Maximum 12 genres allowed' });
      return;
    }
    setForm((prev) => ({ ...prev, favoriteGenres: [...prev.favoriteGenres, clean] }));
    setCustomGenreInput('');
  };

  const handleToggleFollow = async () => {
    if (isOwnProfile || followBusy || !followResolvedForTarget) return;

    if (amIFollowing) {
      setFollowBusy(true);
      try {
        await toggleFollowUser({
          followerUid: authUser.uid,
          followerName: myProfile?.displayName || authUser.displayName || 'Creator',
          followerUsername: myProfile?.username,
          followerPhotoUrl: myProfile?.photoURL || authUser.photoURL || undefined,
          targetUid,
          targetName: profile?.displayName || 'Creator',
          targetUsername: profile?.username,
          targetPhotoUrl: profile?.photoURL,
          currentlyFollowing: true,
        });
        setFollowState({ uid: targetUid, isFollowing: false, isRequested: false });
        onFollowChanged?.();
        await loadSocialData();
        onProfileSaved();
        pushToast({ type: 'info', title: 'Unfollowed creator' });
      } catch (err) {
        pushToast({
          type: 'error',
          title: 'Follow action failed',
          message: getFriendlyProfileErrorMessage(err),
        });
      } finally {
        setFollowBusy(false);
      }
      return;
    }

    if (amIRequested) {
      setFollowBusy(true);
      try {
        await removeFollowRequest(targetUid, authUser.uid);
        setFollowState({ uid: targetUid, isFollowing: false, isRequested: false });
        pushToast({ type: 'info', title: 'Follow request canceled' });
      } catch (err) {
        pushToast({
          type: 'error',
          title: 'Could not cancel follow request',
          message: getFriendlyProfileErrorMessage(err),
        });
      } finally {
        setFollowBusy(false);
      }
      return;
    }

    if (!canFollowTarget) {
      pushToast({ type: 'warning', title: 'This creator restricts follower requests' });
      return;
    }

    setFollowBusy(true);
    try {
      if (isTargetPrivate) {
        await requestFollow({
          requesterUid: authUser.uid,
          requesterName: myProfile?.displayName || authUser.displayName || 'Creator',
          requesterUsername: myProfile?.username,
          requesterPhotoUrl: myProfile?.photoURL || authUser.photoURL || undefined,
          targetUid,
        });
        setFollowState({ uid: targetUid, isFollowing: false, isRequested: true });
        pushToast({ type: 'success', title: 'Follow request sent' });
      } else {
        const next = await toggleFollowUser({
          followerUid: authUser.uid,
          followerName: myProfile?.displayName || authUser.displayName || 'Creator',
          followerUsername: myProfile?.username,
          followerPhotoUrl: myProfile?.photoURL || authUser.photoURL || undefined,
          targetUid,
          targetName: profile?.displayName || 'Creator',
          targetUsername: profile?.username,
          targetPhotoUrl: profile?.photoURL,
          currentlyFollowing: false,
        });
        setFollowState({ uid: targetUid, isFollowing: next, isRequested: false });
        if (next) {
          recordStoryAnalyticsEvent({
            authorId: targetUid,
            event: 'follow',
          }).catch(() => undefined);
        }
        onFollowChanged?.();
        await loadSocialData();
        onProfileSaved();
        pushToast({ type: 'info', title: next ? 'Following creator' : 'Unfollowed creator' });
      }
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Follow action failed',
        message: getFriendlyProfileErrorMessage(err),
      });
    } finally {
      setFollowBusy(false);
    }
  };

  const handleAcceptRequest = async (req: FollowEdgeRecord) => {
    setHandlingRequestUid(req.uid);
    try {
      await acceptFollowRequest({
        targetUid: authUser.uid,
        targetName: myProfile?.displayName || authUser.displayName || 'Creator',
        targetUsername: myProfile?.username,
        targetPhotoUrl: myProfile?.photoURL || authUser.photoURL || undefined,
        requester: req,
      });
      recordStoryAnalyticsEvent({
        authorId: authUser.uid,
        event: 'follow',
      }).catch(() => undefined);
      setFollowRequests((prev) => prev.filter((r) => r.uid !== req.uid));
      await loadSocialData();
      onFollowChanged?.();
      pushToast({
        type: 'success',
        title: `Accepted ${req.displayName || 'follow request'}`,
      });
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Could not accept follow request',
        message: getFriendlyProfileErrorMessage(err),
      });
    } finally {
      setHandlingRequestUid(null);
    }
  };

  const handleDeclineRequest = async (req: FollowEdgeRecord) => {
    setHandlingRequestUid(req.uid);
    try {
      await removeFollowRequest(authUser.uid, req.uid);
      setFollowRequests((prev) => prev.filter((r) => r.uid !== req.uid));
      pushToast({ type: 'info', title: 'Follow request declined' });
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Could not decline follow request',
        message: getFriendlyProfileErrorMessage(err),
      });
    } finally {
      setHandlingRequestUid(null);
    }
  };

  const handlePinAu = async (auId: string) => {
    try {
      const nextPinned = profile?.pinnedAuId === auId ? '' : auId;
      const updated = await updateMyProfile(authUser.uid, { pinnedAuId: nextPinned });
      onProfileSaved(updated);
      pushToast({
        type: 'success',
        title: nextPinned ? 'AU pinned to top of profile' : 'Pinned AU cleared',
      });
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Could not pin AU',
        message: getFriendlyProfileErrorMessage(err),
      });
    }
  };

  const latestPendingVerify = myVerifyRequests.find((r) => r.status === 'pending') || null;
  const latestRejectedVerify =
    !latestPendingVerify && myVerifyRequests[0]?.status === 'rejected'
      ? myVerifyRequests[0]
      : null;

  const handleSubmitVerification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (latestPendingVerify) {
      pushToast({
        type: 'info',
        title: 'Verification request already pending',
        message: 'Staff will review your existing submission shortly.',
      });
      return;
    }
    if (!verifyReason.trim()) {
      pushToast({ type: 'error', title: 'Please explain why you are requesting verification' });
      return;
    }
    setSubmittingVerify(true);
    try {
      await submitVerificationRequest({
        userId: authUser.uid,
        userName: profile?.displayName || authUser.displayName || 'Creator',
        username: profile?.username || 'creator',
        portfolioUrl: verifyPortfolio.trim() || undefined,
        reason: verifyReason.trim(),
      });
      setShowVerifyForm(false);
      setVerifyPortfolio('');
      setVerifyReason('');
      const refreshed = await listMyVerificationRequests(authUser.uid).catch(() => []);
      setMyVerifyRequests(refreshed);
      pushToast({
        type: 'success',
        title: 'Verification request submitted',
        message: 'Community staff will review your request shortly.',
      });
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Could not submit request',
        message: getFriendlyProfileErrorMessage(err),
      });
    } finally {
      setSubmittingVerify(false);
    }
  };

  const handleCopyProfileLink = async () => {
    const url = `${window.location.origin}${window.location.pathname}?profile=${encodeURIComponent(targetUid)}`;
    try {
      await navigator.clipboard.writeText(url);
      pushToast({ type: 'success', title: 'Profile link copied' });
    } catch {
      pushToast({ type: 'info', title: 'Profile link ready', message: url });
    }
  };

  const hideActivityStats =
    !isOwnProfile && !isStaffRole(userRole) && displayedProfile?.privacy?.showActivity === false;

  const isSiteWideOverlay = Boolean(
    displayedProfile?.profileEffect?.enabled &&
      displayedProfile.profileEffect.scope === 'site_wide'
  );

  const activeBannerUrl =
    isStaffRole(displayedProfile?.role) && displayedProfile?.customAdminBanner
      ? displayedProfile.customAdminBanner
      : displayedProfile?.bannerUrl;
  const activeBannerPos = displayedProfile?.bannerPosition || '50% 50%';
  const activeAccent = displayedProfile?.accentColor || '#0EA5E9';
  const safeWebsite = sanitizeSafeHttpUrl(displayedProfile?.website);
  const bannerCoords = parsePositionPercent(form.bannerPosition);
  const joinDateLabel = displayedProfile?.createdAt
    ? new Date(displayedProfile.createdAt).toLocaleDateString('en-US', {
        month: 'short',
        year: 'numeric',
      })
    : 'Recently';

  const hasStaffCardData = Boolean(
    displayedProfile &&
      isStaffRole(displayedProfile.role) &&
      (displayedProfile.staffRoleTitle ||
        displayedProfile.staffDepartment ||
        displayedProfile.staffDescription ||
        displayedProfile.staffSignature ||
        displayedProfile.staffStatus)
  );

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-3 sm:p-4"
      onClick={handleCloseModal}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative max-w-4xl w-full max-h-[92vh] rounded-[26px] bg-white dark:bg-[#0A101F] border border-slate-200 dark:border-white/15 shadow-2xl flex flex-col overflow-hidden"
      >
        <ProfileEffectsOverlay
          settings={displayedProfile?.profileEffect}
          accentColor={activeAccent}
          variant={isSiteWideOverlay ? 'fullscreen' : 'scoped'}
          burstTrigger={effectBurstTick}
          className={isSiteWideOverlay ? 'z-[55]' : 'z-[15]'}
        />
        {/* Single Scrollable Container (Banner + Profile Content so -mt-11 avatar is never clipped) */}
        <div className="relative z-10 flex-1 min-h-0 overflow-y-auto">
          {/* Banner Header */}
          <div
            className="relative h-36 sm:h-44 bg-gradient-to-br from-sky-600 via-indigo-700 to-slate-900 transition-all"
            style={
              activeBannerUrl
                ? {
                    backgroundImage: `url("${activeBannerUrl.replace(/["\\]/g, '\\$&')}")`,
                    backgroundSize: 'cover',
                    backgroundPosition: activeBannerPos,
                  }
                : undefined
            }
          >
            <div className="absolute inset-0 bg-gradient-to-t from-[#0A101F]/90 via-[#0A101F]/30 to-black/20" />
            <div className="relative z-10 p-4 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-white/85">
                  {editing && previewChanges
                    ? 'Live Preview · Unsaved Changes'
                    : isOwnProfile
                      ? 'Your Creator Profile'
                      : 'Creator Profile'}
                </span>
                {!isPrivateLocked && displayedProfile?.writingStatus && (
                  <span className="px-2 py-0.5 rounded-md bg-black/45 border border-white/15 text-[10px] font-semibold text-sky-300">
                    {displayedProfile.writingStatus}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={handleCloseModal}
                className="p-1.5 rounded-xl bg-black/45 text-white hover:bg-black/65 transition-colors"
                aria-label="Close Profile"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="px-5 sm:px-6 pb-6">
            {/* Avatar + Identity Bar */}
            <div className="-mt-11 relative z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-200 dark:border-white/10">
              <div className="flex items-start gap-4 min-w-0">
                <div
                  className="w-[88px] h-[88px] rounded-2xl border-4 border-white dark:border-[#0A101F] bg-slate-800 overflow-hidden flex items-center justify-center text-2xl font-bold text-white shadow-lg shrink-0"
                  style={{ boxShadow: `0 0 0 2px ${activeAccent}, 0 10px 15px -3px rgba(0,0,0,0.25)` }}
                >
                  {displayedProfile?.photoURL ? (
                    <img
                      src={displayedProfile.photoURL}
                      alt={displayedProfile.displayName}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    (displayedProfile?.displayName || authUser.displayName || 'A')[0]?.toUpperCase()
                  )}
                </div>

                <div className="min-w-0 flex-1 pt-12">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-xl font-bold font-display text-slate-900 dark:text-white truncate">
                      {displayedProfile?.displayName || authUser.displayName || 'AU Creator'}
                    </h2>
                    {!isPrivateLocked && (
                      <RoleTag
                        role={displayedProfile?.role || (isOwnProfile ? userRole : 'creator')}
                        verifiedCreator={displayedProfile?.verifiedCreator}
                        verifiedAdminBadge={displayedProfile?.verifiedAdminBadge}
                        ownerBadge={displayedProfile?.ownerBadge}
                        moderatorBadge={displayedProfile?.moderatorBadge}
                        roleBadge={displayedProfile?.roleBadge}
                      />
                    )}
                    {!isPrivateLocked &&
                      displayedProfile?.online &&
                      displayedProfile?.privacy?.showOnlineStatus !== false && (
                        <span className="text-[11px] text-emerald-500 dark:text-emerald-400 font-medium">
                          ● Online
                        </span>
                      )}
                  </div>
                  <div className="flex items-center gap-2 flex-wrap text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    <span className="font-mono-nums">
                      @{displayedProfile?.username || 'creator'}
                    </span>
                    {!isPrivateLocked && displayedProfile?.pronouns && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{displayedProfile.pronouns}</span>
                      </>
                    )}
                    {!isPrivateLocked &&
                      displayedProfile?.staffStatus &&
                      isStaffRole(displayedProfile.role) && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span
                            className="font-semibold"
                            style={{ color: displayedProfile.staffAccentColor || '#38BDF8' }}
                          >
                            {displayedProfile.staffStatus}
                          </span>
                        </>
                      )}
                  </div>
                </div>
              </div>

            <div className="flex flex-wrap items-center gap-2">
              {isOwnProfile ? (
                <>
                  {editing ? (
                    <>
                      <button
                        type="button"
                        onClick={() => setPreviewChanges((v) => !v)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 border transition-colors ${
                          previewChanges
                            ? 'bg-sky-500 text-slate-950 border-sky-400'
                            : 'border-slate-200 dark:border-white/15 hover:border-sky-400 text-slate-700 dark:text-slate-200'
                        }`}
                      >
                        <Eye className="w-3.5 h-3.5" />
                        {previewChanges ? 'Back to Editor' : 'Preview Changes'}
                      </button>
                      <button
                        type="button"
                        onClick={handleCancelEdit}
                        className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-white/15 text-xs font-semibold hover:border-rose-400/50"
                      >
                        Cancel Edit
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setSaveError('');
                          setPreviewChanges(false);
                          setEditing(true);
                        }}
                        className="px-3.5 py-1.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-semibold flex items-center gap-1.5 transition-colors"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        Edit Profile
                      </button>
                      <button
                        type="button"
                        onClick={onOpenPrivacy}
                        className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-white/15 text-xs font-semibold flex items-center gap-1.5 hover:border-sky-400"
                      >
                        <Lock className="w-3.5 h-3.5 text-sky-400" />
                        Privacy
                      </button>
                      <button
                        type="button"
                        onClick={onOpenAppeals}
                        className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-white/15 text-xs font-semibold flex items-center gap-1.5 hover:border-sky-400"
                      >
                        <Scale className="w-3.5 h-3.5 text-amber-400" />
                        Safety & Appeals
                      </button>
                      {!displayedProfile?.verifiedCreator && !isStaffRole(userRole) && (
                        latestPendingVerify ? (
                          <button
                            type="button"
                            onClick={() => setShowVerifyForm((v) => !v)}
                            className="px-3 py-1.5 rounded-xl border border-amber-500/40 bg-amber-500/10 text-amber-600 dark:text-amber-300 text-xs font-semibold flex items-center gap-1.5"
                          >
                            <BadgeCheck className="w-3.5 h-3.5" />
                            Verification Pending
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setShowVerifyForm((v) => !v)}
                            className="px-3 py-1.5 rounded-xl border border-sky-500/40 bg-sky-500/10 text-sky-600 dark:text-sky-300 text-xs font-semibold flex items-center gap-1.5"
                          >
                            <BadgeCheck className="w-3.5 h-3.5" />
                            Request Verification
                          </button>
                        )
                      )}
                      <button
                        type="button"
                        onClick={handleCopyProfileLink}
                        className="px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-white/15 text-xs font-semibold flex items-center gap-1.5 hover:border-sky-400"
                        title="Copy shareable profile link"
                      >
                        <Link2 className="w-3.5 h-3.5 text-slate-400" />
                        Share
                      </button>
                    </>
                  )}
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={handleToggleFollow}
                    disabled={
                      followBusy ||
                      !followResolvedForTarget ||
                      (!canFollowTarget && !amIFollowing && !amIRequested)
                    }
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 disabled:opacity-45 ${
                      amIFollowing
                        ? 'border border-sky-500/40 bg-sky-500/15 text-sky-500 dark:text-sky-400'
                        : amIRequested
                          ? 'border border-amber-500/40 bg-amber-500/15 text-amber-600 dark:text-amber-300'
                          : 'bg-sky-500 hover:bg-sky-400 text-slate-950'
                    }`}
                  >
                    {!followResolvedForTarget ? (
                      'Checking...'
                    ) : amIFollowing ? (
                      <>
                        <UserCheck className="w-3.5 h-3.5" />
                        Following
                      </>
                    ) : amIRequested ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        Requested
                      </>
                    ) : (
                      <>
                        <UserPlus className="w-3.5 h-3.5" />
                        Follow
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={handleCopyProfileLink}
                    className="px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-white/15 text-xs font-semibold flex items-center gap-1.5 hover:border-sky-400"
                    title="Copy profile link"
                  >
                    <Link2 className="w-3.5 h-3.5 text-slate-400" />
                    Share
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setReportModalTarget({
                        contentId: targetUid,
                        contentType: 'user',
                        contentTitle: displayedProfile?.displayName || 'Creator Account',
                        reportedUserId: targetUid,
                        reportedUserName: displayedProfile?.displayName || 'Creator',
                      })
                    }
                    className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-white/15 text-xs font-semibold text-rose-500 dark:text-rose-400 hover:border-rose-400/50 flex items-center gap-1.5"
                  >
                    <Flag className="w-3.5 h-3.5" />
                    Report User
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Animated Save Success Banner */}
          <AnimatePresence>
            {saveSuccessVisible && (
              <motion.div
                initial={{ opacity: 0, y: -8, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.98 }}
                transition={{ duration: 0.22 }}
                className="mt-4 p-3.5 rounded-2xl bg-emerald-500/15 border border-emerald-500/35 flex items-center gap-3 text-xs"
              >
                <motion.div
                  initial={{ scale: 0.5, rotate: -20 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 20 }}
                  className="w-7 h-7 rounded-full bg-emerald-500 text-slate-950 flex items-center justify-center shrink-0"
                >
                  <Check className="w-4 h-4 stroke-[2.5]" />
                </motion.div>
                <div>
                  <div className="font-bold text-emerald-700 dark:text-emerald-300">
                    Profile saved successfully
                  </div>
                  <div className="text-slate-600 dark:text-slate-300">
                    Your updated profile is now reflected across stories, comments, and dashboards.
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {showVerifyForm && isOwnProfile && !editing && (
            latestPendingVerify ? (
              <div className="mt-4 p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 space-y-2 text-xs">
                <div className="font-bold text-amber-700 dark:text-amber-300 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5">
                    <BadgeCheck className="w-4 h-4" />
                    Verification Request Pending Review
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowVerifyForm(false)}
                    className="text-slate-400 hover:text-white"
                  >
                    Close
                  </button>
                </div>
                <p className="text-slate-600 dark:text-slate-300">
                  Submitted on {new Date(latestPendingVerify.createdAt).toLocaleDateString()}. Community staff will review your request shortly.
                </p>
              </div>
            ) : (
              <form
                onSubmit={handleSubmitVerification}
                className="mt-4 p-4 rounded-2xl bg-sky-500/10 border border-sky-500/25 space-y-3"
              >
                <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <BadgeCheck className="w-4 h-4 text-sky-400" />
                  Request Verified Creator Badge
                </div>
                {latestRejectedVerify && (
                  <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/25 text-[11px] text-rose-600 dark:text-rose-300">
                    Previous request was declined{latestRejectedVerify.reviewNote ? `: ${latestRejectedVerify.reviewNote}` : '.'} You may submit an updated request below.
                  </div>
                )}
                <input
                  value={verifyPortfolio}
                  onChange={(e) => setVerifyPortfolio(e.target.value)}
                  placeholder="Portfolio or social AU link (optional)"
                  className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-xs outline-none focus:border-sky-500"
                />
                <textarea
                  rows={2}
                  value={verifyReason}
                  onChange={(e) => setVerifyReason(e.target.value)}
                  placeholder="Briefly describe your published AUs or creator presence..."
                  className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-xs outline-none focus:border-sky-500"
                />
                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    disabled={submittingVerify}
                    className="px-4 py-1.5 rounded-xl bg-sky-500 text-slate-950 text-xs font-semibold disabled:opacity-50"
                  >
                    {submittingVerify ? 'Submitting...' : 'Submit Request'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowVerifyForm(false)}
                    className="px-3 py-1.5 rounded-xl text-xs text-slate-500"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )
          )}

          {/* LIVE PREVIEW BANNER */}
          {editing && previewChanges && isOwnProfile && (
            <div className="mt-4 p-3 rounded-2xl bg-sky-500/10 border border-sky-500/30 flex items-center justify-between gap-3 flex-wrap text-xs">
              <div className="flex items-center gap-2 text-sky-700 dark:text-sky-200 font-medium">
                <Eye className="w-4 h-4 text-sky-400 shrink-0" />
                Previewing unsaved changes as they will appear on your public profile.
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewChanges(false)}
                  className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-white/20 font-semibold"
                >
                  Return to Editor
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleSaveProfile()}
                  className="px-3.5 py-1.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold flex items-center gap-1.5"
                >
                  <Save className="w-3.5 h-3.5" />
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </div>
          )}

          {editing && !previewChanges && isOwnProfile ? (
            <form onSubmit={handleSaveProfile} className="mt-5 space-y-5">
              {/* Editor Section Tabs */}
              <div className="flex items-center gap-2 border-b border-slate-200 dark:border-white/10 pb-3 overflow-x-auto">
                {(
                  [
                    ['identity', 'Profile & Media', Edit3],
                    ['social', 'Socials, Genres & Theme', Palette],
                    ['effects', 'Profile Effects', Sparkles],
                    ['privacy', 'Privacy & Notifications', Bell],
                    ...(isFullAdmin
                      ? ([['staff', 'Staff Settings', ShieldCheck]] as const)
                      : []),
                  ] as [EditorSection, string, React.ComponentType<{ className?: string }>][]
                ).map(([secKey, label, Icon]) => (
                  <button
                    key={secKey}
                    type="button"
                    onClick={() => setEditorSection(secKey)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                      editorSection === secKey
                        ? secKey === 'staff'
                          ? 'bg-indigo-500 text-white'
                          : 'bg-sky-500 text-slate-950'
                        : 'border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:border-sky-400/50'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {label}
                  </button>
                ))}
              </div>

              {saveError && (
                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-600 dark:text-rose-300 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{saveError}</span>
                </div>
              )}

              {/* SECTION 1: PROFILE & MEDIA */}
              {editorSection === 'identity' && (
                <div className="space-y-4">
                  {/* Avatar & Banner Upload + Crop + Reposition + Remove */}
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                    <div className="md:col-span-5 p-3.5 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.02] space-y-3">
                      <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                        Profile Picture
                      </div>
                      <div className="flex items-center gap-3">
                        <div
                          className="w-16 h-16 rounded-full bg-slate-800 overflow-hidden flex items-center justify-center text-lg font-bold text-white shrink-0 border-2"
                          style={{ borderColor: form.accentColor || '#0EA5E9' }}
                        >
                          {form.photoURL ? (
                            <img
                              src={form.photoURL}
                              alt="Avatar draft"
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            (form.displayName || 'A')[0]?.toUpperCase()
                          )}
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          <label className="px-2.5 py-1.5 rounded-xl bg-sky-500/15 border border-sky-500/35 text-sky-600 dark:text-sky-300 text-[11px] font-semibold cursor-pointer inline-flex items-center gap-1 hover:bg-sky-500/25">
                            <ImagePlus className="w-3.5 h-3.5" />
                            Upload
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => openFileInCropper(e, 'avatar', 'avatar')}
                            />
                          </label>
                          {form.photoURL && (
                            <>
                              <button
                                type="button"
                                onClick={() =>
                                  setCropperState({
                                    open: true,
                                    src: form.photoURL,
                                    mode: 'avatar',
                                    target: 'avatar',
                                  })
                                }
                                className="px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-white/15 text-[11px] font-semibold inline-flex items-center gap-1 hover:border-sky-400"
                              >
                                <Crop className="w-3 h-3" />
                                Crop
                              </button>
                              <button
                                type="button"
                                onClick={() => setForm((p) => ({ ...p, photoURL: '' }))}
                                className="px-2.5 py-1.5 rounded-xl border border-rose-500/30 text-rose-500 dark:text-rose-400 text-[11px] font-semibold inline-flex items-center gap-1 hover:bg-rose-500/10"
                              >
                                <Trash2 className="w-3 h-3" />
                                Remove
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="md:col-span-7 p-3.5 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.02] space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                          Profile Banner {form.bannerUrl ? '· Drag preview to reposition' : ''}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <label className="px-2.5 py-1 rounded-xl bg-sky-500/15 border border-sky-500/35 text-sky-600 dark:text-sky-300 text-[11px] font-semibold cursor-pointer inline-flex items-center gap-1 hover:bg-sky-500/25">
                            <ImagePlus className="w-3 h-3" />
                            Upload
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => openFileInCropper(e, 'banner', 'banner')}
                            />
                          </label>
                          {form.bannerUrl && (
                            <>
                              <button
                                type="button"
                                onClick={() =>
                                  setCropperState({
                                    open: true,
                                    src: form.bannerUrl,
                                    mode: 'banner',
                                    target: 'banner',
                                  })
                                }
                                className="px-2.5 py-1 rounded-xl border border-slate-200 dark:border-white/15 text-[11px] font-semibold inline-flex items-center gap-1"
                              >
                                <Crop className="w-3 h-3" />
                                Crop
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setForm((p) => ({
                                    ...p,
                                    bannerUrl: '',
                                    bannerPosition: '50% 50%',
                                  }))
                                }
                                className="px-2.5 py-1 rounded-xl border border-rose-500/30 text-rose-500 dark:text-rose-400 text-[11px] font-semibold inline-flex items-center gap-1"
                              >
                                <Trash2 className="w-3 h-3" />
                                Remove
                              </button>
                            </>
                          )}
                        </div>
                      </div>

                      {form.bannerUrl ? (
                        <div className="space-y-2">
                          <div
                            onPointerDown={(e) => {
                              e.currentTarget.setPointerCapture(e.pointerId);
                              bannerDragRef.current = {
                                active: true,
                                startX: e.clientX,
                                startY: e.clientY,
                                originX: bannerCoords.x,
                                originY: bannerCoords.y,
                              };
                            }}
                            onPointerMove={(e) => {
                              if (!bannerDragRef.current?.active) return;
                              const dx = (e.clientX - bannerDragRef.current.startX) * -0.25;
                              const dy = (e.clientY - bannerDragRef.current.startY) * -0.45;
                              const nx = Math.round(
                                Math.max(0, Math.min(100, bannerDragRef.current.originX + dx))
                              );
                              const ny = Math.round(
                                Math.max(0, Math.min(100, bannerDragRef.current.originY + dy))
                              );
                              setForm((p) => ({ ...p, bannerPosition: `${nx}% ${ny}%` }));
                            }}
                            onPointerUp={() => {
                              bannerDragRef.current = null;
                            }}
                            style={{
                              backgroundImage: `url("${form.bannerUrl.replace(/["\\]/g, '\\$&')}")`,
                              backgroundSize: 'cover',
                              backgroundPosition: form.bannerPosition,
                            }}
                            className="h-20 rounded-xl border border-slate-200 dark:border-white/15 relative cursor-grab active:cursor-grabbing touch-none select-none overflow-hidden"
                          >
                            <span className="absolute bottom-1.5 right-2 px-2 py-0.5 rounded-md bg-black/60 text-[10px] text-white font-mono-nums inline-flex items-center gap-1">
                              <Move className="w-2.5 h-2.5" />
                              {form.bannerPosition}
                            </span>
                          </div>
                          <div className="flex items-center gap-3 text-[10px] text-slate-500">
                            <span className="w-12 shrink-0">Vertical</span>
                            <input
                              type="range"
                              min={0}
                              max={100}
                              value={bannerCoords.y}
                              onChange={(e) =>
                                setForm((p) => ({
                                  ...p,
                                  bannerPosition: `${bannerCoords.x}% ${e.target.value}%`,
                                }))
                              }
                              className="flex-1 accent-sky-500 cursor-pointer"
                            />
                            <span className="w-12 shrink-0">Horizontal</span>
                            <input
                              type="range"
                              min={0}
                              max={100}
                              value={bannerCoords.x}
                              onChange={(e) =>
                                setForm((p) => ({
                                  ...p,
                                  bannerPosition: `${e.target.value}% ${bannerCoords.y}%`,
                                }))
                              }
                              className="flex-1 accent-sky-500 cursor-pointer"
                            />
                            {form.bannerPosition !== '50% 50%' && (
                              <button
                                type="button"
                                onClick={() => setForm((p) => ({ ...p, bannerPosition: '50% 50%' }))}
                                className="px-2 py-0.5 rounded-md border border-slate-300 dark:border-white/15 text-[10px] text-sky-500 hover:border-sky-400 shrink-0"
                              >
                                Center
                              </button>
                            )}
                          </div>
                        </div>
                      ) : (
                        <div className="h-16 rounded-xl bg-gradient-to-br from-sky-600/30 via-indigo-700/30 to-slate-900/50 border border-dashed border-slate-300 dark:border-white/15 flex items-center justify-center text-[11px] text-slate-500">
                          No custom banner uploaded (using studio gradient)
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Text Identity Fields */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block mb-1">
                        Display Name
                      </label>
                      <input
                        required
                        value={form.displayName}
                        onChange={(e) => setForm((p) => ({ ...p, displayName: e.target.value }))}
                        maxLength={100}
                        className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-xs outline-none focus:border-sky-500"
                      />
                    </div>
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                          Username
                        </label>
                        {usernameStatus.state === 'checking' && (
                          <span className="text-[10px] text-slate-400">Checking...</span>
                        )}
                        {usernameStatus.state === 'available' && (
                          <span className="text-[10px] text-emerald-500 font-semibold">
                            ✓ {usernameStatus.message}
                          </span>
                        )}
                        {usernameStatus.state === 'unavailable' && (
                          <span className="text-[10px] text-rose-500 font-semibold">
                            {usernameStatus.message}
                          </span>
                        )}
                      </div>
                      <input
                        required
                        value={form.username}
                        onChange={(e) => setForm((p) => ({ ...p, username: e.target.value }))}
                        maxLength={64}
                        className={`w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-900 border text-xs outline-none ${
                          usernameStatus.state === 'unavailable'
                            ? 'border-rose-500'
                            : 'border-slate-200 dark:border-white/10 focus:border-sky-500'
                        }`}
                      />
                    </div>

                    <div>
                      <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block mb-1">
                        Pronouns
                      </label>
                      <input
                        value={form.pronouns}
                        onChange={(e) => setForm((p) => ({ ...p, pronouns: e.target.value }))}
                        maxLength={40}
                        placeholder="she/her, they/them, he/him"
                        className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-xs outline-none focus:border-sky-500"
                      />
                    </div>

                    <div>
                      <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block mb-1">
                        Writing Status
                      </label>
                      <select
                        value={form.writingStatus}
                        onChange={(e) =>
                          setForm((p) => ({ ...p, writingStatus: e.target.value as WritingStatus }))
                        }
                        className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-xs outline-none focus:border-sky-500"
                      >
                        {WRITING_STATUS_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block mb-1">
                      Status Message
                    </label>
                    <input
                      value={form.statusMessage}
                      onChange={(e) => setForm((p) => ({ ...p, statusMessage: e.target.value }))}
                      maxLength={140}
                      placeholder="Writing Chapter 12 ✨"
                      className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-xs outline-none focus:border-sky-500"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                        Biography
                      </label>
                      <span className="text-[10px] font-mono-nums text-slate-400">
                        {form.bio.length}/600
                      </span>
                    </div>
                    <textarea
                      rows={3}
                      value={form.bio}
                      onChange={(e) => setForm((p) => ({ ...p, bio: e.target.value }))}
                      maxLength={600}
                      placeholder="Tell readers about your AU worlds, favorite tropes, and upload cadence..."
                      className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-xs outline-none focus:border-sky-500"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block mb-1">
                      Favorite Quote
                    </label>
                    <input
                      value={form.favoriteQuote}
                      onChange={(e) => setForm((p) => ({ ...p, favoriteQuote: e.target.value }))}
                      maxLength={240}
                      placeholder="A memorable line from your favorite AU..."
                      className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-xs outline-none focus:border-sky-500"
                    />
                  </div>
                </div>
              )}

              {/* SECTION 2: SOCIALS, GENRES & THEME */}
              {editorSection === 'social' && (
                <div className="space-y-5">
                  <div>
                    <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block mb-1">
                      Personal Website
                    </label>
                    <input
                      value={form.website}
                      onChange={(e) => setForm((p) => ({ ...p, website: e.target.value }))}
                      maxLength={300}
                      placeholder="https://yoursite.com"
                      className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-xs outline-none focus:border-sky-500"
                    />
                  </div>

                  <div>
                    <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-2">
                      Social Handles & Links
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {SOCIAL_NETWORK_LABELS.map(({ key, label, placeholder }) => (
                        <div key={key}>
                          <label className="text-[10px] font-medium text-slate-400 block mb-0.5">
                            {label}
                          </label>
                          <input
                            value={form.socialLinks[key] || ''}
                            onChange={(e) =>
                              setForm((p) => ({
                                ...p,
                                socialLinks: { ...p.socialLinks, [key]: e.target.value.slice(0, 120) },
                              }))
                            }
                            placeholder={placeholder}
                            className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-xs outline-none focus:border-sky-500"
                          />
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                        Favorite Genres ({form.favoriteGenres.length}/12)
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {PRESET_GENRES.map((genre) => {
                        const active = form.favoriteGenres.some(
                          (g) => g.toLowerCase() === genre.toLowerCase()
                        );
                        return (
                          <button
                            key={genre}
                            type="button"
                            onClick={() =>
                              setForm((p) => ({
                                ...p,
                                favoriteGenres: active
                                  ? p.favoriteGenres.filter(
                                      (g) => g.toLowerCase() !== genre.toLowerCase()
                                    )
                                  : p.favoriteGenres.length < 12
                                    ? [...p.favoriteGenres, genre]
                                    : p.favoriteGenres,
                              }))
                            }
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors ${
                              active
                                ? 'bg-sky-500/15 border-sky-500 text-sky-600 dark:text-sky-300'
                                : 'border-slate-200 dark:border-white/10 text-slate-500 hover:border-sky-400/50'
                            }`}
                          >
                            {active ? '✓ ' : '+ '}
                            {genre}
                          </button>
                        );
                      })}
                    </div>
                    <div className="flex gap-2 pt-1">
                      <input
                        value={customGenreInput}
                        onChange={(e) => setCustomGenreInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddGenre(customGenreInput);
                          }
                        }}
                        placeholder="Add custom genre..."
                        className="flex-1 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-xs outline-none focus:border-sky-500"
                      />
                      <button
                        type="button"
                        onClick={() => handleAddGenre(customGenreInput)}
                        className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-white/15 text-xs font-semibold flex items-center gap-1 hover:border-sky-400"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Add
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-200 dark:border-white/10">
                    <div className="space-y-2">
                      <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block">
                        Accent Color
                      </label>
                      <div className="flex items-center gap-2 flex-wrap">
                        {ACCENT_SWATCHES.map((hex) => (
                          <button
                            key={hex}
                            type="button"
                            onClick={() => setForm((p) => ({ ...p, accentColor: hex }))}
                            style={{ backgroundColor: hex }}
                            className={`w-6 h-6 rounded-full transition-transform ${
                              form.accentColor.toLowerCase() === hex.toLowerCase()
                                ? 'ring-2 ring-offset-2 ring-sky-400 scale-110 dark:ring-offset-[#0A101F]'
                                : 'opacity-80 hover:opacity-100'
                            }`}
                            aria-label={`Select accent color ${hex}`}
                          />
                        ))}
                        <input
                          type="color"
                          value={form.accentColor}
                          onChange={(e) => setForm((p) => ({ ...p, accentColor: e.target.value }))}
                          className="w-8 h-7 rounded-lg bg-transparent cursor-pointer border-0"
                          title="Custom accent color"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block">
                        Theme Preference
                      </label>
                      <div className="grid grid-cols-3 gap-2">
                        {(['dark', 'light', 'system'] as ThemePreference[]).map((pref) => (
                          <button
                            key={pref}
                            type="button"
                            onClick={() => setForm((p) => ({ ...p, themePreference: pref }))}
                            className={`py-2 rounded-xl border text-xs font-semibold capitalize transition-colors ${
                              form.themePreference === pref
                                ? 'bg-sky-500/15 border-sky-500 text-sky-600 dark:text-sky-300'
                                : 'border-slate-200 dark:border-white/10 text-slate-500 hover:border-sky-400/50'
                            }`}
                          >
                            {pref}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* SECTION 2B: ANIMATED PROFILE EFFECTS */}
              {editorSection === 'effects' && (
                <ProfileEffectControls
                  value={form.profileEffect}
                  onChange={(nextEffect) =>
                    setForm((p) => ({ ...p, profileEffect: nextEffect }))
                  }
                  accentColor={form.accentColor}
                />
              )}

              {/* SECTION 3: PRIVACY & NOTIFICATIONS */}
              {editorSection === 'privacy' && (
                <div className="space-y-4 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-[11px] font-semibold text-slate-400 block mb-1">
                        Profile Visibility
                      </label>
                      <select
                        value={form.privacy.profileVisibility}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            privacy: {
                              ...p.privacy,
                              profileVisibility: e.target.value as UserPrivacySettings['profileVisibility'],
                            },
                          }))
                        }
                        className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-white/10 outline-none"
                      >
                        <option value="public">Public (Everyone)</option>
                        <option value="private">Private (only approved followers see your works)</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-slate-400 block mb-1">
                        Who Can Follow You
                      </label>
                      <select
                        value={form.privacy.whoCanFollow}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            privacy: {
                              ...p.privacy,
                              whoCanFollow: e.target.value as UserPrivacySettings['whoCanFollow'],
                            },
                          }))
                        }
                        className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-white/10 outline-none"
                      >
                        <option value="everyone">Everyone</option>
                        <option value="verified_only">Verified Creators Only</option>
                        <option value="nobody">Nobody</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-slate-400 block mb-1">
                        Who Can Comment
                      </label>
                      <select
                        value={form.privacy.whoCanComment}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            privacy: {
                              ...p.privacy,
                              whoCanComment: e.target.value as UserPrivacySettings['whoCanComment'],
                            },
                          }))
                        }
                        className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-white/10 outline-none"
                      >
                        <option value="everyone">Everyone</option>
                        <option value="followers">Followers Only</option>
                        <option value="nobody">Nobody</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-slate-400 block mb-1">
                        Reading List Visibility
                      </label>
                      <select
                        value={form.privacy.whoCanViewReadingLists}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            privacy: {
                              ...p.privacy,
                              whoCanViewReadingLists:
                                e.target.value as UserPrivacySettings['whoCanViewReadingLists'],
                            },
                          }))
                        }
                        className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-white/10 outline-none"
                      >
                        <option value="everyone">Everyone</option>
                        <option value="followers">Followers Only</option>
                        <option value="only_me">Only Me</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-1.5 pt-2 border-t border-slate-200 dark:border-white/10">
                    {(
                      [
                        ['showOnlineStatus', 'Show online indicator on profile'],
                        ['showActivity', 'Display view, like, and favorite stats publicly'],
                      ] as [keyof UserPrivacySettings, string][]
                    ).map(([k, label]) => (
                      <label key={k} className="flex items-center justify-between py-1 cursor-pointer">
                        <span>{label}</span>
                        <input
                          type="checkbox"
                          checked={Boolean(form.privacy[k])}
                          onChange={(e) =>
                            setForm((p) => ({
                              ...p,
                              privacy: { ...p.privacy, [k]: e.target.checked },
                            }))
                          }
                          className="rounded accent-sky-500"
                        />
                      </label>
                    ))}
                    <div className="flex items-center justify-between py-1 gap-3">
                      <div>
                        <div>Staff Console verification prompt</div>
                        <div className="text-[10px] text-slate-400">
                          Requires passphrase confirmation before opening Admin Console · Authenticator / SMS 2FA: Coming soon
                        </div>
                      </div>
                      <input
                        type="checkbox"
                        checked={form.twoFactorEnabled}
                        onChange={(e) =>
                          setForm((p) => ({ ...p, twoFactorEnabled: e.target.checked }))
                        }
                        className="rounded accent-sky-500 shrink-0 cursor-pointer"
                      />
                    </div>
                  </div>

                  <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-white/10">
                    <div className="font-bold text-slate-900 dark:text-white">
                      Notification Preferences
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {(
                        [
                          ['notifyLikes', 'AU Likes'],
                          ['notifyFavorites', 'AU Favorites'],
                          ['notifyReposts', 'AU Reposts'],
                          ['notifyComments', 'Comments'],
                          ['notifyReplies', 'Comment Replies'],
                          ['notifyFollows', 'New Followers'],
                          ['notifyFeatured', 'Featured AU Alerts'],
                          ['notifyAnnouncements', 'Platform Announcements'],
                        ] as [keyof UserPrivacySettings, string][]
                      ).map(([k, label]) => (
                        <label
                          key={k}
                          className="flex items-center justify-between gap-2 py-1 cursor-pointer"
                        >
                          <span className="text-slate-600 dark:text-slate-300">{label}</span>
                          <input
                            type="checkbox"
                            checked={Boolean(form.privacy[k])}
                            onChange={(e) =>
                              setForm((p) => ({
                                ...p,
                                privacy: { ...p.privacy, [k]: e.target.checked },
                              }))
                            }
                            className="rounded accent-sky-500"
                          />
                        </label>
                      ))}
                      <div className="flex items-center justify-between gap-2 py-1 opacity-65 cursor-not-allowed">
                        <span className="text-slate-500 dark:text-slate-400 inline-flex items-center gap-1.5">
                          Email Digest Alerts
                          <span className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-white/10 text-[9px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-300">
                            Coming soon
                          </span>
                        </span>
                        <input
                          type="checkbox"
                          disabled
                          checked={false}
                          className="rounded accent-sky-500 cursor-not-allowed"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* SECTION 4: ADMIN-ONLY STAFF SETTINGS (Strictly never rendered for non-admins) */}
              {isFullAdmin && editorSection === 'staff' && (
                <div className="space-y-4 p-4 rounded-2xl border border-indigo-500/30 bg-indigo-500/[0.06]">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-bold text-indigo-600 dark:text-indigo-300 flex items-center gap-1.5">
                        <ShieldCheck className="w-4 h-4" />
                        Administrator Staff Settings
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Verified by server-enforced RBAC rules. Visible only to authorized administrators.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-[11px] font-semibold text-slate-400 block mb-1">
                        Staff Status Badge
                      </label>
                      <input
                        value={form.staffStatus}
                        onChange={(e) => setForm((p) => ({ ...p, staffStatus: e.target.value }))}
                        maxLength={80}
                        placeholder="On Duty · Governance"
                        className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-xs outline-none focus:border-indigo-400"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-slate-400 block mb-1">
                        Role Badge Label
                      </label>
                      <input
                        value={form.roleBadge}
                        onChange={(e) => setForm((p) => ({ ...p, roleBadge: e.target.value }))}
                        maxLength={60}
                        placeholder="Lead Administrator"
                        className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-xs outline-none focus:border-indigo-400"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-slate-400 block mb-1">
                        Department
                      </label>
                      <input
                        value={form.staffDepartment}
                        onChange={(e) => setForm((p) => ({ ...p, staffDepartment: e.target.value }))}
                        maxLength={80}
                        placeholder="Trust & Safety / Platform Engineering"
                        className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-xs outline-none focus:border-indigo-400"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-slate-400 block mb-1">
                        Staff Role Title
                      </label>
                      <input
                        value={form.staffRoleTitle}
                        onChange={(e) => setForm((p) => ({ ...p, staffRoleTitle: e.target.value }))}
                        maxLength={80}
                        placeholder="Senior Community Architect"
                        className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-xs outline-none focus:border-indigo-400"
                      />
                    </div>
                  </div>

                  {/* Staff Badges */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                    <label className="p-2.5 rounded-xl bg-white/70 dark:bg-slate-900/70 border border-slate-200 dark:border-white/10 flex items-center justify-between gap-2 cursor-pointer">
                      <span className="font-medium flex items-center gap-1.5">
                        <ShieldCheck className="w-3.5 h-3.5 text-sky-400" />
                        Verified Admin Badge
                      </span>
                      <input
                        type="checkbox"
                        checked={form.verifiedAdminBadge}
                        onChange={(e) =>
                          setForm((p) => ({ ...p, verifiedAdminBadge: e.target.checked }))
                        }
                        className="rounded accent-indigo-500"
                      />
                    </label>

                    <label className="p-2.5 rounded-xl bg-white/70 dark:bg-slate-900/70 border border-slate-200 dark:border-white/10 flex items-center justify-between gap-2 cursor-pointer">
                      <span className="font-medium flex items-center gap-1.5">
                        <Shield className="w-3.5 h-3.5 text-emerald-400" />
                        Moderator Badge
                      </span>
                      <input
                        type="checkbox"
                        checked={form.moderatorBadge}
                        onChange={(e) =>
                          setForm((p) => ({ ...p, moderatorBadge: e.target.checked }))
                        }
                        className="rounded accent-indigo-500"
                      />
                    </label>

                    <label
                      className={`p-2.5 rounded-xl bg-white/70 dark:bg-slate-900/70 border border-slate-200 dark:border-white/10 flex items-center justify-between gap-2 ${
                        isOwnerUser ? 'cursor-pointer' : 'opacity-50 cursor-not-allowed'
                      }`}
                      title={
                        isOwnerUser
                          ? 'Toggle Owner Badge'
                          : 'Reserved for Studio Owner accounts'
                      }
                    >
                      <span className="font-medium flex items-center gap-1.5">
                        <Crown className="w-3.5 h-3.5 text-amber-400" />
                        Owner Badge
                      </span>
                      <input
                        type="checkbox"
                        disabled={!isOwnerUser}
                        checked={form.ownerBadge}
                        onChange={(e) =>
                          setForm((p) => ({ ...p, ownerBadge: e.target.checked }))
                        }
                        className="rounded accent-amber-500"
                      />
                    </label>
                  </div>

                  {/* Staff Banner & Accent Color */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-[11px] font-semibold text-slate-400 block mb-1">
                        Staff Banner Override
                      </label>
                      <div className="flex items-center gap-2">
                        <label className="flex-1 px-3 py-2 rounded-xl border border-dashed border-indigo-400/40 text-xs cursor-pointer flex items-center justify-center gap-1.5 hover:border-indigo-400">
                          <ImagePlus className="w-3.5 h-3.5 text-indigo-400" />
                          <span>{form.customAdminBanner ? 'Replace Staff Banner' : 'Upload Staff Banner'}</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => openFileInCropper(e, 'banner', 'staffBanner')}
                          />
                        </label>
                        {form.customAdminBanner && (
                          <button
                            type="button"
                            onClick={() => setForm((p) => ({ ...p, customAdminBanner: '' }))}
                            className="p-2 rounded-xl border border-rose-500/30 text-rose-400 hover:bg-rose-500/10"
                            title="Remove staff banner"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div>
                      <label className="text-[11px] font-semibold text-slate-400 block mb-1">
                        Staff Accent Color
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={form.staffAccentColor}
                          onChange={(e) =>
                            setForm((p) => ({ ...p, staffAccentColor: e.target.value }))
                          }
                          className="w-10 h-9 rounded-xl bg-transparent cursor-pointer"
                        />
                        <input
                          value={form.staffAccentColor}
                          onChange={(e) =>
                            setForm((p) => ({ ...p, staffAccentColor: e.target.value }))
                          }
                          maxLength={32}
                          className="flex-1 px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-xs font-mono outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold text-slate-400 block mb-1">
                      Staff Description
                    </label>
                    <textarea
                      rows={2}
                      value={form.staffDescription}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, staffDescription: e.target.value }))
                      }
                      maxLength={400}
                      placeholder="Official staff duties, moderation scope, or community contact hours..."
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-xs outline-none focus:border-indigo-400"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold text-slate-400 block mb-1">
                      Staff Signature
                    </label>
                    <input
                      value={form.staffSignature}
                      onChange={(e) => setForm((p) => ({ ...p, staffSignature: e.target.value }))}
                      maxLength={160}
                      placeholder="— AUVERSE Trust & Safety Team"
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-xs outline-none focus:border-indigo-400"
                    />
                  </div>
                </div>
              )}

              {/* Persistent Save / Reset / Cancel Footer */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-200 dark:border-white/10">
                <button
                  type="button"
                  disabled={!isDirty || saving}
                  onClick={handleResetUnsaved}
                  className="px-3 py-2 rounded-xl border border-slate-200 dark:border-white/15 text-xs font-semibold text-slate-500 hover:text-slate-900 dark:hover:text-white disabled:opacity-40 flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset Unsaved Changes
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCancelEdit}
                    className="px-4 py-2 rounded-xl border border-slate-200 dark:border-white/15 text-xs font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving || usernameStatus.state === 'unavailable'}
                    className="px-5 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-slate-950 text-xs font-semibold flex items-center gap-1.5"
                  >
                    <Save className="w-3.5 h-3.5" />
                    {saving ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </div>
            </form>
          ) : isPrivateLocked ? (
            <div className="py-16 text-center space-y-2">
              <Lock className="w-8 h-8 text-slate-400 mx-auto" />
              <div className="text-sm font-semibold">This account is private</div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Follow this account to see their bio, reading lists, and published AUs.
              </p>
            </div>
          ) : (
            <div className="mt-4 space-y-5">
              {/* Follow Requests (Owner Only) */}
              {isOwnProfile &&
                (followRequests.length > 0 ||
                  displayedProfile?.privacy?.profileVisibility === 'private') && (
                  <div className="p-4 rounded-2xl border border-sky-500/25 bg-sky-500/[0.05] space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                        <UserPlus className="w-4 h-4 text-sky-400" />
                        <span>Follow requests ({followRequests.length})</span>
                      </div>
                    </div>
                    {followRequests.length === 0 ? (
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        No pending follow requests.
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {followRequests.map((req) => {
                          const liveReq = publicProfiles[req.uid];
                          const rName = liveReq?.displayName || req.displayName || 'Creator';
                          const rUsername = liveReq?.username || req.username || req.uid.slice(0, 8);
                          const rPhoto = liveReq?.photoURL || req.photoURL;
                          const isHandling = handlingRequestUid === req.uid;
                          return (
                            <div
                              key={req.uid}
                              className="p-2.5 rounded-xl bg-white/80 dark:bg-[#0D162B]/80 border border-slate-200 dark:border-white/10 flex items-center justify-between gap-3"
                            >
                              <button
                                type="button"
                                onClick={() => setViewingProfileUid(req.uid)}
                                className="flex items-center gap-2.5 min-w-0 flex-1 text-left hover:opacity-85"
                              >
                                <div className="w-8 h-8 rounded-full bg-slate-800 overflow-hidden flex items-center justify-center text-xs font-bold text-white shrink-0">
                                  {rPhoto ? (
                                    <img
                                      src={rPhoto}
                                      alt={rName}
                                      referrerPolicy="no-referrer"
                                      className="w-full h-full object-cover"
                                    />
                                  ) : (
                                    rName[0]?.toUpperCase() || 'C'
                                  )}
                                </div>
                                <div className="min-w-0">
                                  <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                                    {rName}
                                  </div>
                                  <div className="text-[11px] text-slate-500 truncate">
                                    @{rUsername}
                                  </div>
                                </div>
                              </button>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  disabled={isHandling}
                                  onClick={() => handleAcceptRequest(req)}
                                  className="px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-slate-950 text-[11px] font-semibold"
                                >
                                  Accept
                                </button>
                                <button
                                  type="button"
                                  disabled={isHandling}
                                  onClick={() => handleDeclineRequest(req)}
                                  className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/15 hover:border-rose-400/50 text-slate-600 dark:text-slate-300 hover:text-rose-400 disabled:opacity-50 text-[11px] font-semibold"
                                >
                                  Decline
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

              {/* Staff Profile Card (when present) */}
              {hasStaffCardData && displayedProfile && (
                <div
                  className="p-3.5 rounded-2xl border bg-slate-50/80 dark:bg-white/[0.03] space-y-1.5 text-xs"
                  style={{
                    borderColor: `${displayedProfile.staffAccentColor || '#38BDF8'}55`,
                  }}
                >
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div
                      className="font-bold flex items-center gap-1.5"
                      style={{ color: displayedProfile.staffAccentColor || '#38BDF8' }}
                    >
                      <ShieldCheck className="w-4 h-4" />
                      <span>
                        {displayedProfile.staffRoleTitle || 'AUVERSE Staff'}
                        {displayedProfile.staffDepartment
                          ? ` · ${displayedProfile.staffDepartment}`
                          : ''}
                      </span>
                    </div>
                  </div>
                  {displayedProfile.staffDescription && (
                    <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                      {displayedProfile.staffDescription}
                    </p>
                  )}
                  {displayedProfile.staffSignature && (
                    <div className="text-[11px] italic text-slate-500 dark:text-slate-400">
                      {displayedProfile.staffSignature}
                    </div>
                  )}
                </div>
              )}

              {/* Bio, Status, Quote */}
              <div className="space-y-2.5">
                {displayedProfile?.statusMessage && (
                  <div className="text-xs text-sky-500 dark:text-sky-400 font-medium flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 shrink-0" />
                    <span>{displayedProfile.statusMessage}</span>
                  </div>
                )}
                {displayedProfile?.bio && (
                  <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-wrap">
                    {displayedProfile.bio}
                  </p>
                )}
                {displayedProfile?.favoriteQuote && (
                  <blockquote className="p-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.02] text-xs italic text-slate-600 dark:text-slate-300 flex items-start gap-2">
                    <Quote className="w-3.5 h-3.5 shrink-0 mt-0.5 text-sky-400" />
                    <span>{displayedProfile.favoriteQuote}</span>
                  </blockquote>
                )}
              </div>

              {/* Creator & Community Statistics Grid */}
              {(() => {
                const publishedWorksOnly = userAus.filter((a) => !a.isDraft);
                const publishedProjectIds = new Set(
                  publishedAus
                    .filter((a) => a.authorId === targetUid && !a.isDraft)
                    .map((a) => a.projectId)
                );
                const ownerDraftCount = isOwnProfile
                  ? publishedAus.filter((a) => a.authorId === targetUid && a.isDraft).length +
                    projects.filter((p) => !publishedProjectIds.has(p.id) && !p.isArchived).length
                  : 0;
                const badgeCount = [
                  displayedProfile?.verifiedCreator,
                  displayedProfile?.verifiedAdminBadge,
                  displayedProfile?.ownerBadge,
                  displayedProfile?.moderatorBadge,
                  Boolean(displayedProfile?.roleBadge?.trim()),
                  isStaffRole(displayedProfile?.role),
                ].filter(Boolean).length;

                return (
                  <div className="space-y-2.5 text-xs">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      <div className="p-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.02]">
                        <div className="text-[10px] text-slate-500 uppercase tracking-wider">
                          Followers · Following
                        </div>
                        <div className="font-bold font-mono-nums text-slate-900 dark:text-white mt-0.5">
                          {followers.length} · {following.length}
                        </div>
                      </div>

                      <div className="p-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.02]">
                        <div className="text-[10px] text-slate-500 uppercase tracking-wider">
                          Published · Views
                        </div>
                        <div className="font-bold font-mono-nums text-slate-900 dark:text-white mt-0.5">
                          {publishedWorksOnly.length} AUs ·{' '}
                          {hideActivityStats ? 'Hidden' : metrics.totalViews.toLocaleString()}
                        </div>
                      </div>

                      <div className="p-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.02]">
                        <div className="text-[10px] text-slate-500 uppercase tracking-wider flex items-center gap-1">
                          <Heart className="w-3 h-3 text-rose-400" /> Likes ·{' '}
                          <Star className="w-3 h-3 text-amber-400" /> Favs
                        </div>
                        <div className="font-bold font-mono-nums text-slate-900 dark:text-white mt-0.5">
                          {hideActivityStats
                            ? 'Hidden'
                            : `${metrics.totalLikes} · ${metrics.totalFavorites}`}
                        </div>
                      </div>

                      <div className="p-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.02]">
                        <div className="text-[10px] text-slate-500 uppercase tracking-wider flex items-center gap-1">
                          <Calendar className="w-3 h-3 text-sky-400" /> Joined · Badges
                        </div>
                        <div className="font-bold font-mono-nums text-slate-900 dark:text-white mt-0.5">
                          {joinDateLabel} · {earnedAchievements.length} ach · {badgeCount} badges
                        </div>
                      </div>
                    </div>

                    {/* Active Time, Streaks & Rank Row */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      <div className="p-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.02]">
                        <div className="text-[10px] text-slate-500 uppercase tracking-wider flex items-center gap-1">
                          <BookOpen className="w-3 h-3 text-emerald-400" /> Reading Time
                        </div>
                        <div className="font-bold font-mono-nums text-slate-900 dark:text-white mt-0.5">
                          {hideActivityStats
                            ? 'Hidden'
                            : formatDurationMinutes(activityStats?.readingTimeMinutes || 0)}
                        </div>
                      </div>

                      <div className="p-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.02]">
                        <div className="text-[10px] text-slate-500 uppercase tracking-wider flex items-center gap-1">
                          <Clock className="w-3 h-3 text-sky-400" /> Writing Time
                        </div>
                        <div className="font-bold font-mono-nums text-slate-900 dark:text-white mt-0.5">
                          {hideActivityStats
                            ? 'Hidden'
                            : formatDurationMinutes(activityStats?.writingTimeMinutes || 0)}
                        </div>
                      </div>

                      <div className="p-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.02]">
                        <div className="text-[10px] text-slate-500 uppercase tracking-wider flex items-center gap-1">
                          <Monitor className="w-3 h-3 text-indigo-400" /> Total Screen Time
                        </div>
                        <div className="font-bold font-mono-nums text-slate-900 dark:text-white mt-0.5">
                          {hideActivityStats
                            ? 'Hidden'
                            : formatDurationMinutes(activityStats?.screenTimeMinutes || 0)}
                        </div>
                      </div>

                      <div className="p-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.02]">
                        <div className="text-[10px] text-slate-500 uppercase tracking-wider flex items-center gap-1">
                          <Flame className="w-3 h-3 text-amber-400" /> Streak · Longest
                        </div>
                        <div className="font-bold font-mono-nums text-slate-900 dark:text-white mt-0.5">
                          {hideActivityStats
                            ? 'Hidden'
                            : `${computeEffectiveStreak(activityStats)}d · Best ${
                                activityStats?.longestStreak || 0
                              }d`}
                        </div>
                      </div>
                    </div>

                    {/* Global Ranks & Owner-Only Private Drafts */}
                    <div
                      className={`grid grid-cols-1 ${
                        isOwnProfile ? 'sm:grid-cols-3' : 'sm:grid-cols-2'
                      } gap-2.5`}
                    >
                      <div className="p-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.02] flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-[10px] text-slate-500 uppercase tracking-wider flex items-center gap-1">
                            <Trophy className="w-3 h-3 text-amber-400" /> Writer Rank & Level
                          </div>
                          <div className="font-bold font-mono-nums text-slate-900 dark:text-white mt-0.5 truncate">
                            {hideActivityStats
                              ? 'Hidden'
                              : rankSnapshot.writer
                                ? `#${rankSnapshot.writer.rank} · ${rankSnapshot.writer.writerLevel}`
                                : `Lv.${metrics.level} · New Writer`}
                          </div>
                        </div>
                      </div>

                      <div className="p-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.02] flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-[10px] text-slate-500 uppercase tracking-wider flex items-center gap-1">
                            <BookOpen className="w-3 h-3 text-emerald-400" /> Reader Rank & Level
                          </div>
                          <div className="font-bold font-mono-nums text-slate-900 dark:text-white mt-0.5 truncate">
                            {hideActivityStats
                              ? 'Hidden'
                              : rankSnapshot.reader
                                ? `#${rankSnapshot.reader.rank} · ${rankSnapshot.reader.readerLevel}`
                                : 'Unranked · Beginner Reader'}
                          </div>
                        </div>
                      </div>

                      {isOwnProfile && (
                        <div className="p-2.5 rounded-xl border border-amber-500/35 bg-amber-500/[0.07] flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-[10px] text-amber-700 dark:text-amber-300 uppercase tracking-wider font-semibold flex items-center gap-1">
                              <Lock className="w-3 h-3" /> Private Drafts
                            </div>
                            <div className="font-bold font-mono-nums text-slate-900 dark:text-white mt-0.5">
                              {ownerDraftCount} {ownerDraftCount === 1 ? 'Draft' : 'Drafts'}
                            </div>
                          </div>
                          <FileEdit className="w-4 h-4 text-amber-500 dark:text-amber-400 shrink-0" />
                        </div>
                      )}
                    </div>
                  </div>
                );
              })()}

              {/* Social Links & Website */}
              {(safeWebsite ||
                (displayedProfile?.socialLinks &&
                  Object.values(displayedProfile.socialLinks).some((v) => Boolean(v?.trim())))) && (
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  {safeWebsite && (
                    <a
                      href={safeWebsite}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-white/10 hover:border-sky-400 text-sky-500 dark:text-sky-400 inline-flex items-center gap-1 font-medium"
                    >
                      <Globe className="w-3 h-3" />
                      Website
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                  {displayedProfile?.socialLinks &&
                    SOCIAL_NETWORK_LABELS.map(({ key, label }) => {
                      const raw = displayedProfile.socialLinks?.[key];
                      if (!raw || !raw.trim()) return null;
                      const href = buildSocialUrl(key, raw);
                      if (href) {
                        return (
                          <a
                            key={key}
                            href={href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-white/10 hover:border-sky-400 text-slate-700 dark:text-slate-200 inline-flex items-center gap-1"
                          >
                            <span className="text-slate-400">{label}:</span>
                            <span className="font-medium">{raw.trim()}</span>
                            <ExternalLink className="w-2.5 h-2.5 text-slate-400" />
                          </a>
                        );
                      }
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(raw.trim()).catch(() => undefined);
                            pushToast({ type: 'info', title: `${label} handle copied` });
                          }}
                          className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-white/10 hover:border-sky-400 text-slate-700 dark:text-slate-200 inline-flex items-center gap-1"
                        >
                          <span className="text-slate-400">{label}:</span>
                          <span className="font-medium">{raw.trim()}</span>
                          <Copy className="w-2.5 h-2.5 text-slate-400" />
                        </button>
                      );
                    })}
                </div>
              )}

              {/* Genres & Earned Achievements */}
              {((displayedProfile?.favoriteGenres && displayedProfile.favoriteGenres.length > 0) ||
                earnedAchievements.length > 0) && (
                <div className="space-y-2 text-xs">
                  {displayedProfile?.favoriteGenres &&
                    displayedProfile.favoriteGenres.length > 0 && (
                      <div className="text-slate-500 dark:text-slate-400">
                        Favorite genres:{' '}
                        <span className="text-slate-800 dark:text-slate-200 font-medium">
                          {displayedProfile.favoriteGenres.join(' · ')}
                        </span>
                      </div>
                    )}
                  {earnedAchievements.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <span className="text-[11px] font-semibold text-slate-400 inline-flex items-center gap-1">
                        <Award className="w-3.5 h-3.5 text-amber-400" />
                        Achievements:
                      </span>
                      {earnedAchievements.map((ach) => (
                        <span
                          key={ach.id}
                          title={ach.detail}
                          className="px-2 py-0.5 rounded-md border border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300 text-[11px] font-semibold"
                        >
                          {ach.label}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Profile Sub-Tabs */}
              <div className="flex items-center gap-4 border-b border-slate-200 dark:border-white/10 text-xs font-semibold overflow-x-auto">
                {(
                  [
                    ['aus', `Published AUs (${userAus.length})`],
                    ['stats', 'Statistics'],
                    ['reading', `Reading Lists (${bookmarks.length})`],
                    ['followers', `Followers (${followers.length})`],
                    ['following', `Following (${following.length})`],
                  ] as [ProfileTab, string][]
                ).map(([k, label]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setTab(k)}
                    className={`pb-2.5 border-b-2 transition-colors whitespace-nowrap inline-flex items-center gap-1.5 ${
                      tab === k
                        ? 'border-sky-500 text-slate-900 dark:text-white'
                        : 'border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {k === 'stats' && <BarChart3 className="w-3.5 h-3.5 text-sky-400" />}
                    {label}
                  </button>
                ))}
              </div>

              {tab === 'stats' && (
                <WriterStatisticsTab
                  authUserUid={authUser.uid}
                  targetUid={targetUid}
                  targetProfile={displayedProfile}
                  allPublishedAus={publishedAus}
                  allPublicProfiles={publicProfiles}
                  followersCount={followers.length}
                  followingCount={following.length}
                  isOwnProfile={isOwnProfile}
                  isStaff={isStaffRole(userRole)}
                  isFollower={amIFollowing}
                  onOpenAu={(au) => {
                    setProfileModalOpen(false);
                    onReadPublishedAu(au);
                  }}
                  onPrivacyUpdated={(updated) => {
                    if (updated) {
                      setForm((p) => ({
                        ...p,
                        statsPrivacy: updated.statsPrivacy || p.statsPrivacy,
                      }));
                    }
                    onProfileSaved(updated);
                  }}
                />
              )}

              {tab === 'aus' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {userAus.length === 0 ? (
                    <div className="col-span-full py-10 text-center text-xs text-slate-500">
                      No published AUs yet.
                    </div>
                  ) : (
                    userAus.map((au) => {
                      const isPinned = displayedProfile?.pinnedAuId === au.id;
                      return (
                        <div
                          key={au.id}
                          className="rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.03] p-4 flex flex-col justify-between gap-3"
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] text-sky-500 dark:text-sky-400 font-semibold">
                                {au.category}
                                {isPinned ? ' · ★ Pinned' : ''}
                                {au.isDraft ? ' · Draft' : ''}
                              </span>
                              {isOwnProfile && !editing && (
                                <button
                                  type="button"
                                  onClick={() => handlePinAu(au.id)}
                                  className={`p-1 rounded-lg ${
                                    isPinned
                                      ? 'text-amber-400'
                                      : 'text-slate-400 hover:text-sky-400'
                                  }`}
                                  title={isPinned ? 'Unpin AU' : 'Pin AU to top'}
                                >
                                  <Pin className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                setProfileModalOpen(false);
                                onReadPublishedAu(au);
                              }}
                              className="text-sm font-bold font-display text-left hover:text-sky-400 mt-1 line-clamp-1"
                            >
                              {au.title}
                            </button>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                              {au.synopsis}
                            </p>
                          </div>
                          <div className="flex items-center justify-between text-[11px] text-slate-500 font-mono-nums">
                            <span>
                              {hideActivityStats
                                ? 'Activity hidden'
                                : `${au.viewsCount} views · ${au.likesCount} likes · ${au.favoritesCount} favs`}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setProfileModalOpen(false);
                                onReadPublishedAu(au);
                              }}
                              className="text-sky-500 dark:text-sky-400 font-sans font-semibold inline-flex items-center gap-1 hover:underline"
                            >
                              <BookOpen className="w-3 h-3" />
                              Read
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              )}

              {tab === 'reading' && (
                <div>
                  {!canViewReadingLists ? (
                    <div className="py-10 text-center text-xs text-slate-500">
                      <Lock className="w-5 h-5 mx-auto mb-1.5 text-slate-400" />
                      Reading lists are private to this creator.
                    </div>
                  ) : bookmarks.length === 0 ? (
                    <div className="py-10 text-center text-xs text-slate-500">
                      No saved reading list bookmarks yet.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {bookmarks.map((bm) => {
                        const matched = publishedAus.find((a) => a.id === bm.publishId);
                        return (
                          <div
                            key={bm.publishId}
                            className="rounded-2xl border border-slate-200 dark:border-white/10 p-3.5 flex items-center justify-between gap-3"
                          >
                            <div className="min-w-0">
                              <div className="text-[11px] text-sky-400 font-semibold flex items-center gap-1">
                                <Bookmark className="w-3 h-3" />
                                {bm.readingList || 'Reading List'}
                              </div>
                              <div className="text-sm font-bold truncate mt-0.5">
                                {bm.title || matched?.title || bm.publishId}
                              </div>
                              <div className="text-xs text-slate-500 truncate">
                                by {bm.authorName || matched?.authorName || 'Creator'}
                              </div>
                            </div>
                            {matched ? (
                              <button
                                type="button"
                                onClick={() => {
                                  setProfileModalOpen(false);
                                  onReadPublishedAu(matched);
                                }}
                                className="px-3 py-1.5 rounded-xl bg-sky-500/15 text-sky-400 text-xs font-semibold shrink-0"
                              >
                                Read
                              </button>
                            ) : (
                              <span className="text-[11px] text-slate-400 shrink-0">
                                Unavailable
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {(tab === 'followers' || tab === 'following') && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {loadingSocial ? (
                    <div className="col-span-full py-8 text-center text-xs text-slate-500">
                      Loading connections...
                    </div>
                  ) : (tab === 'followers' ? followers : following).length === 0 ? (
                    <div className="col-span-full py-8 text-center text-xs text-slate-500">
                      <Users className="w-5 h-5 mx-auto mb-1 text-slate-400" />
                      {tab === 'followers' ? 'No followers yet.' : 'Not following anyone yet.'}
                    </div>
                  ) : (
                    (tab === 'followers' ? followers : following).map((edge) => {
                      const live = publicProfiles[edge.uid];
                      const name = live?.displayName || edge.displayName || 'Creator';
                      const uname = live?.username || edge.username || edge.uid.slice(0, 8);
                      const photo = live?.photoURL || edge.photoURL;
                      return (
                        <button
                          key={edge.uid}
                          type="button"
                          onClick={() => setViewingProfileUid(edge.uid)}
                          className="p-3 rounded-2xl border border-slate-200 dark:border-white/10 hover:border-sky-500/50 flex items-center gap-3 text-left transition-colors"
                        >
                          <div className="w-9 h-9 rounded-full bg-slate-800 overflow-hidden flex items-center justify-center text-xs font-bold text-white shrink-0">
                            {photo ? (
                              <img
                                src={photo}
                                alt={name}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              name[0]?.toUpperCase()
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-bold truncate flex items-center gap-1">
                              <span>{name}</span>
                              {live?.verifiedCreator && (
                                <CheckCircle2 className="w-3 h-3 text-sky-400" />
                              )}
                            </div>
                            <div className="text-[11px] text-slate-500 truncate">@{uname}</div>
                          </div>
                          {live && (
                            <RoleTag
                              role={live.role}
                              verifiedAdminBadge={live.verifiedAdminBadge}
                              ownerBadge={live.ownerBadge}
                              moderatorBadge={live.moderatorBadge}
                              compact
                            />
                          )}
                        </button>
                      );
                    })
                  )}
                </div>
              )}
            </div>
          )}
          </div>
        </div>
      </div>

      {/* Interactive Image Cropper Modal */}
      <ImageCropperModal
        open={cropperState.open}
        imageSrc={cropperState.src}
        mode={cropperState.mode}
        onCancel={() => setCropperState((s) => ({ ...s, open: false }))}
        onApply={handleApplyCrop}
      />
    </div>
  );
}
