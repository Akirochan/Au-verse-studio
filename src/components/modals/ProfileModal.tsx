import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BadgeCheck,
  Bookmark,
  BookOpen,
  Check,
  Edit3,
  ExternalLink,
  Flag,
  Globe,
  ImagePlus,
  Lock,
  Pin,
  Quote,
  Save,
  Scale,
  Shield,
  Sparkles,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { PublishedAuRecord, UserRole } from '../../lib/firestoreSync';
import {
  BookmarkRecord,
  FollowEdgeRecord,
  listBookmarks,
  listFollowers,
  listFollowing,
  submitVerificationRequest,
  toggleFollowUser,
  updateMyProfile,
} from '../../lib/moderationSync';
import { readAndCompressImage } from '../../lib/imageUtils';
import { useStudioStore } from '../../store/useStudioStore';
import {
  isStaffRole,
  PublicProfileRecord,
  sanitizeSafeHttpUrl,
  SocialLinks,
} from '../../types/moderation';
import { RoleTag } from '../RoleTag';

type ProfileTab = 'aus' | 'reading' | 'followers' | 'following';

export function ProfileModal({
  authUser,
  userRole,
  myProfile,
  publicProfiles,
  publishedAus,
  onProfileSaved,
  onReadPublishedAu,
  onOpenPrivacy,
  onOpenAppeals,
}: {
  authUser: { uid: string; displayName: string | null; email: string | null; photoURL: string | null };
  userRole: UserRole;
  myProfile: PublicProfileRecord | null;
  publicProfiles: Record<string, PublicProfileRecord>;
  publishedAus: PublishedAuRecord[];
  onProfileSaved: () => void;
  onReadPublishedAu: (au: PublishedAuRecord) => void;
  onOpenPrivacy: () => void;
  onOpenAppeals: () => void;
}) {
  const {
    isProfileModalOpen,
    viewingProfileUid,
    setProfileModalOpen,
    setViewingProfileUid,
    setReportModalTarget,
    pushToast,
  } = useStudioStore();

  const targetUid = viewingProfileUid || authUser.uid;
  const isOwnProfile = targetUid === authUser.uid;
  const profile = isOwnProfile
    ? myProfile || publicProfiles[authUser.uid]
    : publicProfiles[targetUid];

  const [tab, setTab] = useState<ProfileTab>('aus');
  const [editing, setEditing] = useState(false);
  const [followers, setFollowers] = useState<FollowEdgeRecord[]>([]);
  const [following, setFollowing] = useState<FollowEdgeRecord[]>([]);
  const [bookmarks, setBookmarks] = useState<BookmarkRecord[]>([]);
  const [amIFollowing, setAmIFollowing] = useState(false);
  const [loadingSocial, setLoadingSocial] = useState(false);

  // Edit fields
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [photoURL, setPhotoURL] = useState('');
  const [bannerUrl, setBannerUrl] = useState('');
  const [bio, setBio] = useState('');
  const [pronouns, setPronouns] = useState('');
  const [website, setWebsite] = useState('');
  const [favoriteQuote, setFavoriteQuote] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [accentColor, setAccentColor] = useState('#0EA5E9');
  const [genresText, setGenresText] = useState('');
  const [socialLinks, setSocialLinks] = useState<SocialLinks>({});
  const [staffStatus, setStaffStatus] = useState('');
  const [saving, setSaving] = useState(false);

  // Verification request state
  const [showVerifyForm, setShowVerifyForm] = useState(false);
  const [verifyPortfolio, setVerifyPortfolio] = useState('');
  const [verifyReason, setVerifyReason] = useState('');
  const [submittingVerify, setSubmittingVerify] = useState(false);

  const loadSocialData = useCallback(async () => {
    if (!isProfileModalOpen || !targetUid) return;
    setLoadingSocial(true);
    try {
      const [flwrs, flwing, bkmks] = await Promise.all([
        listFollowers(targetUid).catch(() => [] as FollowEdgeRecord[]),
        listFollowing(targetUid).catch(() => [] as FollowEdgeRecord[]),
        listBookmarks(targetUid).catch(() => [] as BookmarkRecord[]),
      ]);
      setFollowers(flwrs);
      setFollowing(flwing);
      setBookmarks(bkmks);
      setAmIFollowing(flwrs.some((f) => f.uid === authUser.uid));
    } finally {
      setLoadingSocial(false);
    }
  }, [authUser.uid, isProfileModalOpen, targetUid]);

  useEffect(() => {
    if (isProfileModalOpen) {
      setTab('aus');
      setEditing(false);
      setShowVerifyForm(false);
      loadSocialData();
    }
  }, [isProfileModalOpen, targetUid, loadSocialData]);

  useEffect(() => {
    if (!profile) return;
    setDisplayName(profile.displayName || authUser.displayName || 'AU Creator');
    setUsername(profile.username || 'au_creator');
    setPhotoURL(profile.photoURL || authUser.photoURL || '');
    setBannerUrl(profile.bannerUrl || '');
    setBio(profile.bio || '');
    setPronouns(profile.pronouns || '');
    setWebsite(profile.website || '');
    setFavoriteQuote(profile.favoriteQuote || '');
    setStatusMessage(profile.statusMessage || '');
    setAccentColor(profile.accentColor || '#0EA5E9');
    setGenresText((profile.favoriteGenres || []).join(', '));
    setSocialLinks(profile.socialLinks || {});
    setStaffStatus(profile.staffStatus || '');
  }, [profile, authUser.displayName, authUser.photoURL]);

  const userAus = useMemo(() => {
    return publishedAus
      .filter((au) => {
        if (au.authorId !== targetUid) return false;
        if (!isOwnProfile && !isStaffRole(userRole)) {
          if (au.isDraft || au.archived || au.shadowHidden) return false;
          if (au.moderationStatus === 'removed' || au.moderationStatus === 'hidden') return false;
          if (au.visibility !== 'public') return false;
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

  if (!isProfileModalOpen) return null;

  const isPrivateLocked =
    !isOwnProfile &&
    !isStaffRole(userRole) &&
    profile?.privacy?.profileVisibility === 'private';

  const canViewReadingLists =
    isOwnProfile ||
    isStaffRole(userRole) ||
    profile?.privacy?.whoCanViewReadingLists === 'everyone' ||
    (profile?.privacy?.whoCanViewReadingLists === 'followers' && amIFollowing);

  const canFollowTarget =
    !isOwnProfile &&
    (profile?.privacy?.whoCanFollow !== 'nobody') &&
    (profile?.privacy?.whoCanFollow !== 'verified_only' ||
      Boolean(myProfile?.verifiedCreator) ||
      isStaffRole(userRole));

  const handleImageUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    setter: (val: string) => void,
    maxDimension: number
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await readAndCompressImage(file, { maxDimension, quality: 0.8 });
      setter(compressed);
    } catch {
      pushToast({ type: 'error', title: 'Could not process image' });
    } finally {
      e.target.value = '';
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const genres = genresText
        .split(',')
        .map((g) => g.trim())
        .filter(Boolean)
        .slice(0, 10);

      await updateMyProfile(authUser.uid, {
        displayName,
        username,
        photoURL: photoURL || undefined,
        bannerUrl: bannerUrl || undefined,
        bio,
        pronouns,
        website,
        favoriteQuote,
        statusMessage,
        accentColor,
        favoriteGenres: genres,
        socialLinks,
        ...(isStaffRole(userRole) ? { staffStatus } : {}),
      });
      setEditing(false);
      onProfileSaved();
      pushToast({ type: 'success', title: 'Profile updated across AUVERSE Studio' });
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Could not update profile',
        message: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleFollow = async () => {
    if (!canFollowTarget) {
      pushToast({ type: 'warning', title: 'This creator restricts follower requests' });
      return;
    }
    try {
      const next = await toggleFollowUser({
        followerUid: authUser.uid,
        followerName: myProfile?.displayName || authUser.displayName || 'Creator',
        followerUsername: myProfile?.username,
        followerPhotoUrl: myProfile?.photoURL || authUser.photoURL || undefined,
        targetUid,
        targetName: profile?.displayName || 'Creator',
        targetUsername: profile?.username,
        targetPhotoUrl: profile?.photoURL,
        currentlyFollowing: amIFollowing,
      });
      setAmIFollowing(next);
      await loadSocialData();
      onProfileSaved();
      pushToast({ type: 'info', title: next ? 'Following creator' : 'Unfollowed creator' });
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Follow action failed',
        message: err instanceof Error ? err.message : undefined,
      });
    }
  };

  const handlePinAu = async (auId: string) => {
    try {
      const nextPinned = profile?.pinnedAuId === auId ? '' : auId;
      await updateMyProfile(authUser.uid, { pinnedAuId: nextPinned });
      onProfileSaved();
      pushToast({
        type: 'success',
        title: nextPinned ? 'AU pinned to top of profile' : 'Pinned AU cleared',
      });
    } catch {
      pushToast({ type: 'error', title: 'Could not pin AU' });
    }
  };

  const handleSubmitVerification = async (e: React.FormEvent) => {
    e.preventDefault();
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
      pushToast({
        type: 'success',
        title: 'Verification request submitted',
        message: 'Community staff will review your request shortly.',
      });
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Could not submit request',
        message: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setSubmittingVerify(false);
    }
  };

  const safeWebsite = sanitizeSafeHttpUrl(profile?.website);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-3 sm:p-4"
      onClick={() => setProfileModalOpen(false)}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-w-4xl w-full max-h-[92vh] rounded-[26px] bg-white dark:bg-[#0A101F] border border-slate-200 dark:border-white/15 shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Banner Header */}
        <div
          className="relative h-32 sm:h-40 bg-gradient-to-br from-sky-600 via-indigo-700 to-slate-900 shrink-0"
          style={
            profile?.bannerUrl
              ? {
                  backgroundImage: `url(${profile.bannerUrl})`,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center',
                }
              : undefined
          }
        >
          <div className="absolute inset-0 bg-gradient-to-t from-[#0A101F]/90 via-[#0A101F]/30 to-transparent" />
          <div className="relative z-10 p-4 flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-white/80">
              {isOwnProfile ? 'Your Creator Profile' : 'Creator Profile'}
            </span>
            <button
              onClick={() => setProfileModalOpen(false)}
              className="p-1.5 rounded-xl bg-black/40 text-white hover:bg-black/60"
              aria-label="Close Profile"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-6 pb-6">
          {/* Avatar + Identity Bar */}
          <div className="-mt-10 relative z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-200 dark:border-white/10">
            <div className="flex items-end gap-4">
              <div
                className="w-20 h-20 rounded-2xl border-4 border-white dark:border-[#0A101F] bg-slate-800 overflow-hidden flex items-center justify-center text-2xl font-bold text-white shadow-lg shrink-0"
                style={{ outline: `2px solid ${profile?.accentColor || '#0EA5E9'}` }}
              >
                {profile?.photoURL ? (
                  <img
                    src={profile.photoURL}
                    alt={profile.displayName}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  (profile?.displayName || authUser.displayName || 'A')[0]?.toUpperCase()
                )}
              </div>

              <div className="min-w-0 pt-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-xl font-bold font-display text-slate-900 dark:text-white truncate">
                    {profile?.displayName || authUser.displayName || 'AU Creator'}
                  </h2>
                  <RoleTag
                    role={profile?.role || (isOwnProfile ? userRole : 'creator')}
                    verifiedCreator={profile?.verifiedCreator}
                  />
                  {profile?.online && profile?.privacy?.showOnlineStatus !== false && (
                    <span className="text-[11px] text-emerald-400 font-medium">● Online</span>
                  )}
                </div>
                <div className="flex items-center gap-2 flex-wrap text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  <span className="font-mono-nums">@{profile?.username || 'creator'}</span>
                  {profile?.pronouns && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{profile.pronouns}</span>
                    </>
                  )}
                  {profile?.staffStatus && isStaffRole(profile.role) && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-sky-400 font-semibold">{profile.staffStatus}</span>
                    </>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {isOwnProfile ? (
                <>
                  <button
                    onClick={() => setEditing((v) => !v)}
                    className="px-3 py-1.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-semibold flex items-center gap-1.5"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    {editing ? 'Cancel Edit' : 'Edit Profile'}
                  </button>
                  <button
                    onClick={onOpenPrivacy}
                    className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-white/15 text-xs font-semibold flex items-center gap-1.5 hover:border-sky-400"
                  >
                    <Lock className="w-3.5 h-3.5 text-sky-400" />
                    Privacy
                  </button>
                  <button
                    onClick={onOpenAppeals}
                    className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-white/15 text-xs font-semibold flex items-center gap-1.5 hover:border-sky-400"
                  >
                    <Scale className="w-3.5 h-3.5 text-amber-400" />
                    Safety & Appeals
                  </button>
                  {!profile?.verifiedCreator && !isStaffRole(userRole) && (
                    <button
                      onClick={() => setShowVerifyForm((v) => !v)}
                      className="px-3 py-1.5 rounded-xl border border-sky-500/40 bg-sky-500/10 text-sky-500 dark:text-sky-300 text-xs font-semibold flex items-center gap-1.5"
                    >
                      <BadgeCheck className="w-3.5 h-3.5" />
                      Request Verification
                    </button>
                  )}
                </>
              ) : (
                <>
                  <button
                    onClick={handleToggleFollow}
                    disabled={!canFollowTarget && !amIFollowing}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 disabled:opacity-45 ${
                      amIFollowing
                        ? 'border border-sky-500/40 bg-sky-500/15 text-sky-400'
                        : 'bg-sky-500 hover:bg-sky-400 text-slate-950'
                    }`}
                  >
                    {amIFollowing ? (
                      <>
                        <UserCheck className="w-3.5 h-3.5" />
                        Following
                      </>
                    ) : (
                      <>
                        <UserPlus className="w-3.5 h-3.5" />
                        Follow
                      </>
                    )}
                  </button>
                  <button
                    onClick={() =>
                      setReportModalTarget({
                        contentId: targetUid,
                        contentType: 'user',
                        contentTitle: profile?.displayName || 'Creator Account',
                        reportedUserId: targetUid,
                        reportedUserName: profile?.displayName || 'Creator',
                      })
                    }
                    className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-white/15 text-xs font-semibold text-rose-400 hover:border-rose-400/50 flex items-center gap-1.5"
                  >
                    <Flag className="w-3.5 h-3.5" />
                    Report User
                  </button>
                </>
              )}
            </div>
          </div>

          {showVerifyForm && isOwnProfile && (
            <form
              onSubmit={handleSubmitVerification}
              className="mt-4 p-4 rounded-2xl bg-sky-500/10 border border-sky-500/25 space-y-3"
            >
              <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <BadgeCheck className="w-4 h-4 text-sky-400" />
                Request Verified Creator Badge
              </div>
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
          )}

          {editing && isOwnProfile ? (
            <form onSubmit={handleSaveProfile} className="mt-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-semibold text-slate-400 block mb-1">
                    Display Name
                  </label>
                  <input
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    maxLength={100}
                    className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-xs outline-none focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-slate-400 block mb-1">
                    Username
                  </label>
                  <input
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    maxLength={64}
                    className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-xs outline-none focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-slate-400 block mb-1">
                    Pronouns
                  </label>
                  <input
                    value={pronouns}
                    onChange={(e) => setPronouns(e.target.value)}
                    placeholder="she/her, they/them, he/him"
                    className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-xs outline-none focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-slate-400 block mb-1">
                    Status Message
                  </label>
                  <input
                    value={statusMessage}
                    onChange={(e) => setStatusMessage(e.target.value)}
                    placeholder="Writing Chapter 12 ✨"
                    className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-xs outline-none focus:border-sky-500"
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-400 block mb-1">Bio</label>
                <textarea
                  rows={3}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  maxLength={600}
                  placeholder="Tell readers about your AU worlds, ships, and writing schedule..."
                  className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-xs outline-none focus:border-sky-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-semibold text-slate-400 block mb-1">
                    Profile Avatar Upload
                  </label>
                  <label className="flex items-center justify-center gap-2 px-3 py-2 rounded-xl border border-dashed border-slate-300 dark:border-white/20 text-xs cursor-pointer hover:border-sky-400">
                    <ImagePlus className="w-4 h-4 text-sky-400" />
                    <span>{photoURL ? 'Replace Avatar' : 'Upload Avatar'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleImageUpload(e, setPhotoURL, 512)}
                    />
                  </label>
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-slate-400 block mb-1">
                    Profile Banner Upload
                  </label>
                  <label className="flex items-center justify-center gap-2 px-3 py-2 rounded-xl border border-dashed border-slate-300 dark:border-white/20 text-xs cursor-pointer hover:border-sky-400">
                    <ImagePlus className="w-4 h-4 text-sky-400" />
                    <span>{bannerUrl ? 'Replace Banner' : 'Upload Banner'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleImageUpload(e, setBannerUrl, 960)}
                    />
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-[11px] font-semibold text-slate-400 block mb-1">
                    Website / Carrd URL
                  </label>
                  <input
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                    placeholder="https://..."
                    className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-xs outline-none focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-slate-400 block mb-1">
                    Favorite Genres (comma-separated)
                  </label>
                  <input
                    value={genresText}
                    onChange={(e) => setGenresText(e.target.value)}
                    placeholder="Angst, Slow Burn, Campus"
                    className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-xs outline-none focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-slate-400 block mb-1">
                    Accent Color
                  </label>
                  <input
                    type="color"
                    value={accentColor}
                    onChange={(e) => setAccentColor(e.target.value)}
                    className="w-full h-9 rounded-xl bg-transparent cursor-pointer"
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-400 block mb-1">
                  Favorite Quote
                </label>
                <input
                  value={favoriteQuote}
                  onChange={(e) => setFavoriteQuote(e.target.value)}
                  placeholder="A favorite line from your AU..."
                  className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-xs outline-none focus:border-sky-500"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {(['twitter', 'instagram', 'tiktok', 'discord', 'tumblr', 'carrd'] as const).map(
                  (net) => (
                    <input
                      key={net}
                      value={socialLinks[net] || ''}
                      onChange={(e) =>
                        setSocialLinks((prev) => ({ ...prev, [net]: e.target.value }))
                      }
                      placeholder={`${net} handle`}
                      className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-xs outline-none focus:border-sky-500"
                    />
                  )
                )}
              </div>

              {isStaffRole(userRole) && (
                <div>
                  <label className="text-[11px] font-semibold text-sky-400 block mb-1">
                    Staff Status Badge (Visible to Community)
                  </label>
                  <input
                    value={staffStatus}
                    onChange={(e) => setStaffStatus(e.target.value)}
                    placeholder="Platform Moderator · On Duty"
                    className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-900 border border-sky-500/40 text-xs outline-none"
                  />
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-white/15 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-semibold flex items-center gap-1.5"
                >
                  <Save className="w-3.5 h-3.5" />
                  {saving ? 'Saving...' : 'Save Profile'}
                </button>
              </div>
            </form>
          ) : isPrivateLocked ? (
            <div className="py-16 text-center space-y-2">
              <Lock className="w-8 h-8 text-slate-400 mx-auto" />
              <div className="text-sm font-semibold">This profile is set to Private</div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {profile?.displayName} has restricted public profile visibility.
              </p>
            </div>
          ) : (
            <div className="mt-4 space-y-5">
              {/* Bio & Meta */}
              <div className="space-y-2.5">
                {profile?.statusMessage && (
                  <div className="text-xs text-sky-400 font-medium flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    {profile.statusMessage}
                  </div>
                )}
                {profile?.bio && (
                  <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-wrap">
                    {profile.bio}
                  </p>
                )}
                {profile?.favoriteQuote && (
                  <blockquote className="pl-3 border-l-2 border-sky-500/50 text-xs italic text-slate-500 dark:text-slate-400 flex items-start gap-1.5">
                    <Quote className="w-3.5 h-3.5 shrink-0 mt-0.5 text-sky-400" />
                    <span>{profile.favoriteQuote}</span>
                  </blockquote>
                )}

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-mono-nums">
                    <strong className="text-slate-900 dark:text-white">{userAus.length}</strong> Published AUs
                  </span>
                  <span className="font-mono-nums">
                    <strong className="text-slate-900 dark:text-white">{followers.length}</strong> Followers
                  </span>
                  <span className="font-mono-nums">
                    <strong className="text-slate-900 dark:text-white">{following.length}</strong> Following
                  </span>
                  {safeWebsite && (
                    <a
                      href={safeWebsite}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sky-400 hover:underline inline-flex items-center gap-1"
                    >
                      <Globe className="w-3 h-3" />
                      Website
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                  {profile?.socialLinks &&
                    Object.entries(profile.socialLinks)
                      .filter(([, val]) => Boolean(val && val.trim()))
                      .map(([key, val]) => (
                        <span key={key} className="text-slate-400">
                          {key}: <strong className="text-slate-200">{val}</strong>
                        </span>
                      ))}
                </div>

                {profile?.favoriteGenres && profile.favoriteGenres.length > 0 && (
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Favorite genres: <span className="text-slate-200">{profile.favoriteGenres.join(' · ')}</span>
                  </div>
                )}
              </div>

              {/* Profile Sub-Tabs */}
              <div className="flex items-center gap-4 border-b border-slate-200 dark:border-white/10 text-xs font-semibold">
                {(
                  [
                    ['aus', `Published AUs (${userAus.length})`],
                    ['reading', `Reading Lists (${bookmarks.length})`],
                    ['followers', `Followers (${followers.length})`],
                    ['following', `Following (${following.length})`],
                  ] as [ProfileTab, string][]
                ).map(([k, label]) => (
                  <button
                    key={k}
                    onClick={() => setTab(k)}
                    className={`pb-2.5 border-b-2 transition-colors whitespace-nowrap ${
                      tab === k
                        ? 'border-sky-500 text-slate-900 dark:text-white'
                        : 'border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {tab === 'aus' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {userAus.length === 0 ? (
                    <div className="col-span-full py-10 text-center text-xs text-slate-500">
                      No published AUs yet.
                    </div>
                  ) : (
                    userAus.map((au) => {
                      const isPinned = profile?.pinnedAuId === au.id;
                      return (
                        <div
                          key={au.id}
                          className="rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.03] p-4 flex flex-col justify-between gap-3"
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] text-sky-400 font-semibold">
                                {au.category}
                                {isPinned ? ' · ★ Pinned' : ''}
                                {au.isDraft ? ' · Draft' : ''}
                              </span>
                              {isOwnProfile && (
                                <button
                                  onClick={() => handlePinAu(au.id)}
                                  className={`p-1 rounded-lg ${
                                    isPinned ? 'text-amber-400' : 'text-slate-400 hover:text-sky-400'
                                  }`}
                                  title={isPinned ? 'Unpin AU' : 'Pin AU to top'}
                                >
                                  <Pin className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                            <button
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
                              {au.viewsCount} views · {au.likesCount} likes · {au.commentsCount} comments
                            </span>
                            <button
                              onClick={() => {
                                setProfileModalOpen(false);
                                onReadPublishedAu(au);
                              }}
                              className="text-sky-400 font-sans font-semibold inline-flex items-center gap-1 hover:underline"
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
                            {matched && (
                              <button
                                onClick={() => {
                                  setProfileModalOpen(false);
                                  onReadPublishedAu(matched);
                                }}
                                className="px-3 py-1.5 rounded-xl bg-sky-500/15 text-sky-400 text-xs font-semibold shrink-0"
                              >
                                Read
                              </button>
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
                                <Check className="w-3 h-3 text-sky-400" />
                              )}
                            </div>
                            <div className="text-[11px] text-slate-500 truncate">@{uname}</div>
                          </div>
                          {live && <RoleTag role={live.role} compact />}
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
  );
}
