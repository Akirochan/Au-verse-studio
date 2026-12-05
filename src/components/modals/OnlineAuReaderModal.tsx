import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  CornerDownRight,
  Edit3,
  Eye,
  Flag,
  Heart,
  Link2,
  Lock,
  MessageSquare,
  Pin,
  Repeat2,
  Rows3,
  Send,
  Square,
  Star,
  ThumbsUp,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import {
  addPublishedAuComment,
  deletePublishedAu,
  deletePublishedAuComment,
  fetchPublishedAuLikes,
  listPublishedAuComments,
  PublishedAuCommentRecord,
  PublishedAuRecord,
  togglePublishedAuLike,
  UserRole,
} from '../../lib/firestoreSync';
import {
  bumpAuCounter,
  createUserNotification,
  editPublishedAuComment,
  fetchAuEngagements,
  fetchCommentLikes,
  getFollowState,
  getFriendlyProfileErrorMessage,
  listBookmarks,
  pinPublishedAuComment,
  removeFollowRequest,
  requestFollow,
  toggleBookmark,
  toggleCommentLike,
  toggleFollowUser,
  togglePublishedAuFavorite,
  togglePublishedAuRepost,
} from '../../lib/moderationSync';
import { recordStoryAnalyticsEvent } from '../../lib/writerStatsSync';
import {
  fetchMyHelpfulReviewVotes,
  getDayKey,
  listAuReviews,
  recordReaderAction,
  recordReaderCompletion,
  submitAuReview,
  toggleReviewHelpful,
} from '../../lib/leaderboardSync';
import { useStudioStore } from '../../store/useStudioStore';
import {
  AuReviewRecord,
  isStaffRole,
  PublicProfileRecord,
  ReadingProgressRecord,
} from '../../types/moderation';
import { PanelRenderer } from '../templates/PanelRenderer';
import { RoleTag } from '../RoleTag';

type CommentSort = 'newest' | 'oldest' | 'most_liked' | 'author_replies';
const QUICK_EMOJIS = ['🔥', '😭', '💀', '✨', '💙', '👀'];
const VIEWED_DAY_STORAGE_KEY = 'auverse_viewed_day_v1';
const COMPLETED_AUS_STORAGE_KEY = 'auverse_completed_aus_v1';
const READING_PROGRESS_KEY_PREFIX = 'auverse_read_progress_v1_';

function hasViewedAuTodayUtc(publishId: string): boolean {
  try {
    const raw = localStorage.getItem(VIEWED_DAY_STORAGE_KEY);
    if (!raw) return false;
    const map = JSON.parse(raw) as Record<string, string>;
    return map[publishId] === getDayKey();
  } catch {
    return false;
  }
}

function markViewedAuTodayUtc(publishId: string): void {
  try {
    const raw = localStorage.getItem(VIEWED_DAY_STORAGE_KEY);
    const map: Record<string, string> = raw ? (JSON.parse(raw) as Record<string, string>) : {};
    const today = getDayKey();
    map[publishId] = today;
    // Prune stale days to avoid unbounded storage
    for (const [k, v] of Object.entries(map)) {
      if (v !== today) delete map[k];
    }
    localStorage.setItem(VIEWED_DAY_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage error
  }
}

function hasCompletedAuBefore(publishId: string): boolean {
  try {
    const raw = localStorage.getItem(COMPLETED_AUS_STORAGE_KEY);
    if (!raw) return false;
    const list = JSON.parse(raw) as string[];
    return Array.isArray(list) && list.includes(publishId);
  } catch {
    return false;
  }
}

function markCompletedAuBefore(publishId: string): void {
  try {
    const raw = localStorage.getItem(COMPLETED_AUS_STORAGE_KEY);
    const list: string[] = raw ? (JSON.parse(raw) as string[]) : [];
    if (!list.includes(publishId)) {
      const next = [publishId, ...list].slice(0, 200);
      localStorage.setItem(COMPLETED_AUS_STORAGE_KEY, JSON.stringify(next));
    }
  } catch {
    // Ignore storage error
  }
}

function loadReadingProgressForAu(uid: string, publishId: string): ReadingProgressRecord | null {
  try {
    const raw = localStorage.getItem(`${READING_PROGRESS_KEY_PREFIX}${uid}`);
    if (!raw) return null;
    const list = JSON.parse(raw) as ReadingProgressRecord[];
    return Array.isArray(list) ? list.find((r) => r.publishId === publishId) || null : null;
  } catch {
    return null;
  }
}

function saveReadingProgress(uid: string, entry: ReadingProgressRecord): void {
  try {
    const key = `${READING_PROGRESS_KEY_PREFIX}${uid}`;
    const raw = localStorage.getItem(key);
    const existing: ReadingProgressRecord[] = raw ? (JSON.parse(raw) as ReadingProgressRecord[]) : [];
    const next = [entry, ...existing.filter((r) => r.publishId !== entry.publishId)].slice(0, 12);
    localStorage.setItem(key, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent('auverse:reading-progress-updated'));
  } catch {
    // Ignore storage error
  }
}

function renderCommentTextWithMentions(
  text: string,
  onMentionClick?: (username: string) => void
) {
  const parts = text.split(/(@[a-zA-Z0-9_.-]+)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('@') && part.length > 1) {
      return (
        <button
          key={idx}
          type="button"
          onClick={() => onMentionClick?.(part.slice(1))}
          className="text-sky-400 hover:underline font-semibold"
        >
          {part}
        </button>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export function OnlineAuReaderModal({
  au,
  allAus = [],
  onSelectAu,
  onClose,
  authUser,
  userRole,
  isAdmin,
  commentingRestricted = false,
  publicProfiles = {},
  onViewProfile,
  onFollowChanged,
  onDeleted,
  onUpdated,
}: {
  au: PublishedAuRecord | null;
  allAus?: PublishedAuRecord[];
  onSelectAu?: (au: PublishedAuRecord) => void;
  onClose: () => void;
  authUser: { uid: string; displayName: string | null; email: string | null; photoURL: string | null };
  userRole: UserRole;
  isAdmin: boolean;
  commentingRestricted?: boolean;
  publicProfiles?: Record<string, PublicProfileRecord>;
  onViewProfile?: (uid: string) => void;
  onFollowChanged?: () => void;
  onDeleted: (publishId: string) => void;
  onUpdated?: () => void;
}) {
  const { pushToast, setReportModalTarget, setIsReadingAu } = useStudioStore();

  const [readerMode, setReaderMode] = useState<'scroll' | 'slides'>('scroll');
  const [slideIdx, setSlideIdx] = useState(0);
  const [warningAccepted, setWarningAccepted] = useState(false);

  const [likesCount, setLikesCount] = useState(0);
  const [likedByMe, setLikedByMe] = useState(false);
  const [favoritesCount, setFavoritesCount] = useState(0);
  const [favoritedByMe, setFavoritedByMe] = useState(false);
  const [repostsCount, setRepostsCount] = useState(0);
  const [repostedByMe, setRepostedByMe] = useState(false);
  const [bookmarkedByMe, setBookmarkedByMe] = useState(false);
  const [followingAuthor, setFollowingAuthor] = useState(false);
  const [requestedAuthor, setRequestedAuthor] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const [savingLike, setSavingLike] = useState(false);
  const [savingFav, setSavingFav] = useState(false);
  const [savingRepost, setSavingRepost] = useState(false);
  const [savingBookmark, setSavingBookmark] = useState(false);
  const [savingFollow, setSavingFollow] = useState(false);
  const [likingCommentId, setLikingCommentId] = useState<string | null>(null);
  const [votingHelpfulId, setVotingHelpfulId] = useState<string | null>(null);

  const [comments, setComments] = useState<PublishedAuCommentRecord[]>([]);
  const [commentLikes, setCommentLikes] = useState<
    Record<string, { count: number; likedByMe: boolean }>
  >({});
  const [commentSort, setCommentSort] = useState<CommentSort>('newest');
  const [commentText, setCommentText] = useState('');
  const [replyTo, setReplyTo] = useState<PublishedAuCommentRecord | null>(null);
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editingCommentText, setEditingCommentText] = useState('');
  const [postingComment, setPostingComment] = useState(false);
  const [deletingAu, setDeletingAu] = useState(false);

  const [reviews, setReviews] = useState<AuReviewRecord[]>([]);
  const [helpfulVotesByAuthor, setHelpfulVotesByAuthor] = useState<Record<string, boolean>>({});
  const [showReviewPanel, setShowReviewPanel] = useState(false);
  const [myRating, setMyRating] = useState(5);
  const [myReviewText, setMyReviewText] = useState('');
  const [savingReview, setSavingReview] = useState(false);

  const readTrackedRef = useRef<string>('');
  const completedTrackedRef = useRef<string>('');
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const lastProgressSavedAtRef = useRef<number>(0);

  useEffect(() => {
    setIsReadingAu(Boolean(au));
    return () => setIsReadingAu(false);
  }, [au, setIsReadingAu]);

  const loadInteractions = useCallback(async () => {
    if (!au) return;
    try {
      const [likeInfo, engInfo, commentList, myBookmarks, followInfo, reviewList] = await Promise.all([
        fetchPublishedAuLikes(au.id, authUser.uid),
        fetchAuEngagements(au.id, authUser.uid),
        listPublishedAuComments(au.id),
        listBookmarks(authUser.uid).catch(() => []),
        getFollowState(au.authorId, authUser.uid).catch(() => ({
          isFollowing: false,
          isRequested: false,
        })),
        listAuReviews(au.id).catch(() => []),
      ]);
      setLikesCount(likeInfo.count);
      setLikedByMe(likeInfo.likedByMe);
      setFavoritesCount(engInfo.favoritesCount);
      setFavoritedByMe(engInfo.favoritedByMe);
      setRepostsCount(engInfo.repostsCount);
      setRepostedByMe(engInfo.repostedByMe);
      setBookmarkedByMe(myBookmarks.some((b) => b.publishId === au.id));
      setFollowingAuthor(followInfo.isFollowing);
      setRequestedAuthor(followInfo.isRequested);
      setComments(commentList);
      setReviews(reviewList);
      const mine = reviewList.find((r) => r.userId === authUser.uid);
      if (mine) {
        setMyRating(mine.rating);
        setMyReviewText(mine.reviewText);
      } else {
        setMyRating(5);
        setMyReviewText('');
      }

      const [likeEntries, helpfulMap] = await Promise.all([
        Promise.all(
          commentList.slice(0, 40).map(async (c) => {
            const info = await fetchCommentLikes(au.id, c.id, authUser.uid).catch(() => ({
              count: c.likesCount || 0,
              likedByMe: false,
            }));
            return [c.id, info] as const;
          })
        ),
        fetchMyHelpfulReviewVotes(
          au.id,
          authUser.uid,
          reviewList.map((r) => r.userId)
        ).catch(() => ({} as Record<string, boolean>)),
      ]);
      setCommentLikes(Object.fromEntries(likeEntries));
      setHelpfulVotesByAuthor(helpfulMap);
    } catch {
      // Ignore partial load error
    }
  }, [au, authUser.uid]);

  const triggerCompletionOnce = useCallback(
    (targetAu: PublishedAuRecord) => {
      if (
        targetAu.isDraft ||
        targetAu.authorId === authUser.uid ||
        completedTrackedRef.current === targetAu.id ||
        hasCompletedAuBefore(targetAu.id)
      ) {
        return;
      }
      completedTrackedRef.current = targetAu.id;
      markCompletedAuBefore(targetAu.id);
      recordStoryAnalyticsEvent({
        authorId: targetAu.authorId,
        auId: targetAu.id,
        auTitle: targetAu.title,
        event: 'complete',
      }).catch(() => undefined);
      recordReaderCompletion(authUser.uid, targetAu.id, targetAu.chapterCount || 1).catch(
        () => undefined
      );
    },
    [authUser.uid]
  );

  useEffect(() => {
    if (!au) return;
    const savedProgress = loadReadingProgressForAu(authUser.uid, au.id);
    if (savedProgress?.readMode === 'cards') {
      setReaderMode('slides');
      setSlideIdx(Math.max(0, savedProgress.panelIndex || 0));
    } else {
      setReaderMode('scroll');
      setSlideIdx(0);
    }
    setWarningAccepted(au.triggerWarnings.length === 0);
    setReplyTo(null);
    setEditingCommentId(null);
    readTrackedRef.current = '';
    completedTrackedRef.current = '';
    loadInteractions();

    const isOwnAu = au.authorId === authUser.uid;
    if (!isOwnAu && !hasViewedAuTodayUtc(au.id)) {
      markViewedAuTodayUtc(au.id);
      bumpAuCounter(au.id, 'viewsCount', 1);
      if (!au.isDraft) {
        recordStoryAnalyticsEvent({
          authorId: au.authorId,
          auId: au.id,
          auTitle: au.title,
          event: 'view',
        }).catch(() => undefined);
      }
    }

    if (savedProgress?.readMode === 'scroll' && (savedProgress.scrollPct || 0) > 5) {
      window.setTimeout(() => {
        const el = scrollContainerRef.current;
        if (el && el.scrollHeight > el.clientHeight + 40) {
          el.scrollTop = ((savedProgress.scrollPct || 0) / 100) * (el.scrollHeight - el.clientHeight);
        }
      }, 120);
    }

    const openedAt = Date.now();
    const readTimer = window.setTimeout(() => {
      if (!isOwnAu && !au.isDraft && readTrackedRef.current !== au.id) {
        readTrackedRef.current = au.id;
        recordStoryAnalyticsEvent({
          authorId: au.authorId,
          auId: au.id,
          auTitle: au.title,
          event: 'read_progress',
          readMinutesDelta: Math.max(1, Math.min(10, au.readingTimeMinutes || 1)),
        }).catch(() => undefined);
      }
    }, 8000);

    return () => {
      window.clearTimeout(readTimer);
      const elapsedSec = (Date.now() - openedAt) / 1000;
      if (!isOwnAu && !au.isDraft && elapsedSec >= 4 && readTrackedRef.current !== au.id) {
        readTrackedRef.current = au.id;
        recordStoryAnalyticsEvent({
          authorId: au.authorId,
          auId: au.id,
          auTitle: au.title,
          event: 'read_progress',
          readMinutesDelta: Math.max(1, Math.min(10, Math.round(elapsedSec / 60))),
        }).catch(() => undefined);
      }
    };
  }, [au, authUser.uid, loadInteractions]);

  // Trigger completion for short scroll AUs that fit cleanly without needing scrollbar overflow
  useEffect(() => {
    if (!au || !warningAccepted || readerMode !== 'scroll') return;
    if (au.isDraft || au.authorId === authUser.uid || au.panels.length === 0) return;
    const t = window.setTimeout(() => {
      const el = scrollContainerRef.current;
      if (el && el.scrollHeight <= el.clientHeight + 24) {
        triggerCompletionOnce(au);
      }
    }, 350);
    return () => window.clearTimeout(t);
  }, [au, readerMode, triggerCompletionOnce, warningAccepted]);

  // Persist reading progress automatically in slide mode
  useEffect(() => {
    if (!au || !warningAccepted || readerMode !== 'slides') return;
    saveReadingProgress(authUser.uid, {
      publishId: au.id,
      title: au.title,
      authorName: au.authorName,
      coverColor: au.coverColor,
      coverImageUrl: au.coverImageUrl,
      panelIndex: slideIdx,
      totalPanels: Math.max(1, au.panels.length),
      readMode: 'cards',
      updatedAt: new Date().toISOString(),
    });
  }, [au, authUser.uid, readerMode, slideIdx, warningAccepted]);

  const seriesChapters = useMemo(() => {
    if (!au || (!au.seriesId && !au.seriesTitle) || allAus.length === 0) return [];
    return allAus
      .filter(
        (a) =>
          (au.seriesId && a.seriesId === au.seriesId) ||
          (a.authorId === au.authorId && Boolean(au.seriesTitle) && a.seriesTitle === au.seriesTitle)
      )
      .slice()
      .sort((a, b) => {
        const chDiff = (a.chapterNumber || 0) - (b.chapterNumber || 0);
        if (chDiff !== 0) return chDiff;
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      });
  }, [allAus, au]);

  const currSeriesIdx = au ? seriesChapters.findIndex((c) => c.id === au.id) : -1;
  const prevChapter = currSeriesIdx > 0 ? seriesChapters[currSeriesIdx - 1] : null;
  const nextChapter =
    currSeriesIdx >= 0 && currSeriesIdx < seriesChapters.length - 1
      ? seriesChapters[currSeriesIdx + 1]
      : null;

  const sortedTopComments = useMemo(() => {
    const tops = comments.filter((c) => !c.parentId);
    const getLikes = (c: PublishedAuCommentRecord) =>
      commentLikes[c.id]?.count ?? c.likesCount ?? 0;

    return tops.sort((a, b) => {
      if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
      if (commentSort === 'oldest') {
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      }
      if (commentSort === 'most_liked') {
        return getLikes(b) - getLikes(a);
      }
      if (commentSort === 'author_replies') {
        const aIsAuth = a.authorId === au?.authorId ? 1 : 0;
        const bIsAuth = b.authorId === au?.authorId ? 1 : 0;
        if (aIsAuth !== bIsAuth) return bIsAuth - aIsAuth;
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [comments, commentLikes, commentSort, au?.authorId]);

  if (!au) return null;

  const myProfile = publicProfiles[authUser.uid];
  const authorProfile = publicProfiles[au.authorId];
  const displayAuthorName = authorProfile?.displayName || au.authorName;
  const displayAuthorUsername = authorProfile?.username || au.authorUsername;
  const displayAuthorPhoto = authorProfile?.photoURL || au.authorPhotoUrl;
  const displayAuthorRole = authorProfile?.role || au.authorRole;
  const displayAuthorVerified = authorProfile?.verifiedCreator || false;

  const sortedPanels = [...au.panels].sort((a, b) => a.order - b.order);
  const safeSlideIdx = Math.min(slideIdx, Math.max(0, sortedPanels.length - 1));
  const canModerate = au.authorId === authUser.uid || isAdmin || isStaffRole(userRole);
  const commentPrivacy = authorProfile?.privacy?.whoCanComment || 'everyone';
  const canCommentByPrivacy =
    canModerate ||
    commentPrivacy === 'everyone' ||
    (commentPrivacy === 'followers' && followingAuthor);
  const commentPrivacyMessage =
    commentPrivacy === 'nobody'
      ? 'This creator has disabled comments on their AUs.'
      : 'Only approved followers of this creator can comment.';

  const handleToggleLike = async () => {
    if (savingLike) return;
    if (au.interactionsDisabled) {
      pushToast({ type: 'warning', title: 'Interactions disabled on this AU' });
      return;
    }
    setSavingLike(true);
    try {
      const nextCount = Math.max(0, likesCount + (likedByMe ? -1 : 1));
      const nowLiked = await togglePublishedAuLike(au.id, authUser.uid, likedByMe, nextCount);
      setLikedByMe(nowLiked);
      setLikesCount(nextCount);
      if (nowLiked) {
        recordStoryAnalyticsEvent({
          authorId: au.authorId,
          auId: au.id,
          auTitle: au.title,
          event: 'like',
        }).catch(() => undefined);
        recordReaderAction(authUser.uid, 'like').catch(() => undefined);
      }
      if (nowLiked && au.authorId !== authUser.uid) {
        createUserNotification({
          userId: au.authorId,
          type: 'like',
          actorId: authUser.uid,
          actorName: myProfile?.displayName || authUser.displayName || 'Creator',
          actorPhotoUrl: myProfile?.photoURL || authUser.photoURL || undefined,
          title: `${myProfile?.displayName || authUser.displayName || 'Someone'} liked your AU`,
          message: au.title,
          targetType: 'au',
          targetId: au.id,
          deterministicId: `ntf_like_${au.id}_${authUser.uid}`,
        }).catch(() => undefined);
      }
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Could not update like',
        message: getFriendlyProfileErrorMessage(err),
      });
    } finally {
      setSavingLike(false);
    }
  };

  const handleToggleFavorite = async () => {
    if (savingFav) return;
    if (au.interactionsDisabled) {
      pushToast({ type: 'warning', title: 'Interactions disabled on this AU' });
      return;
    }
    setSavingFav(true);
    try {
      const nextCount = Math.max(0, favoritesCount + (favoritedByMe ? -1 : 1));
      const nowFav = await togglePublishedAuFavorite(au.id, authUser.uid, favoritedByMe, nextCount);
      setFavoritedByMe(nowFav);
      setFavoritesCount(nextCount);
      if (nowFav) {
        recordStoryAnalyticsEvent({
          authorId: au.authorId,
          auId: au.id,
          auTitle: au.title,
          event: 'favorite',
        }).catch(() => undefined);
      }
      if (nowFav && au.authorId !== authUser.uid) {
        createUserNotification({
          userId: au.authorId,
          type: 'favorite',
          actorId: authUser.uid,
          actorName: myProfile?.displayName || authUser.displayName || 'Creator',
          title: `${myProfile?.displayName || authUser.displayName || 'Someone'} favorited your AU`,
          message: au.title,
          targetType: 'au',
          targetId: au.id,
          deterministicId: `ntf_fav_${au.id}_${authUser.uid}`,
        }).catch(() => undefined);
      }
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Could not update favorite',
        message: getFriendlyProfileErrorMessage(err),
      });
    } finally {
      setSavingFav(false);
    }
  };

  const handleToggleRepost = async () => {
    if (savingRepost) return;
    if (au.interactionsDisabled) {
      pushToast({ type: 'warning', title: 'Interactions disabled on this AU' });
      return;
    }
    setSavingRepost(true);
    try {
      const nextCount = Math.max(0, repostsCount + (repostedByMe ? -1 : 1));
      const nowRep = await togglePublishedAuRepost(au.id, authUser.uid, repostedByMe, nextCount);
      setRepostedByMe(nowRep);
      setRepostsCount(nextCount);
      if (nowRep) {
        recordStoryAnalyticsEvent({
          authorId: au.authorId,
          auId: au.id,
          auTitle: au.title,
          event: 'repost',
        }).catch(() => undefined);
      }
      pushToast({ type: 'info', title: nowRep ? 'Reposted AU' : 'Removed repost' });
      if (nowRep && au.authorId !== authUser.uid) {
        createUserNotification({
          userId: au.authorId,
          type: 'repost',
          actorId: authUser.uid,
          actorName: myProfile?.displayName || authUser.displayName || 'Creator',
          title: `${myProfile?.displayName || authUser.displayName || 'Someone'} reposted your AU`,
          message: au.title,
          targetType: 'au',
          targetId: au.id,
          deterministicId: `ntf_rep_${au.id}_${authUser.uid}`,
        }).catch(() => undefined);
      }
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Could not update repost',
        message: getFriendlyProfileErrorMessage(err),
      });
    } finally {
      setSavingRepost(false);
    }
  };

  const handleToggleBookmark = async () => {
    if (savingBookmark) return;
    setSavingBookmark(true);
    try {
      const nowBm = await toggleBookmark({
        userId: authUser.uid,
        publishId: au.id,
        title: au.title,
        authorName: displayAuthorName,
        category: au.category,
        coverColor: au.coverColor,
        currentlyBookmarked: bookmarkedByMe,
      });
      setBookmarkedByMe(nowBm);
      pushToast({
        type: 'success',
        title: nowBm ? 'Saved to Reading List' : 'Removed from Reading List',
      });
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Could not update bookmark',
        message: getFriendlyProfileErrorMessage(err),
      });
    } finally {
      setSavingBookmark(false);
    }
  };

  const handleToggleFollow = async () => {
    if (savingFollow || au.authorId === authUser.uid) return;
    setSavingFollow(true);
    const isAuthorPrivate = authorProfile?.privacy?.profileVisibility === 'private';
    try {
      if (followingAuthor) {
        await toggleFollowUser({
          followerUid: authUser.uid,
          followerName: myProfile?.displayName || authUser.displayName || 'Creator',
          followerUsername: myProfile?.username,
          followerPhotoUrl: myProfile?.photoURL || authUser.photoURL || undefined,
          targetUid: au.authorId,
          targetName: displayAuthorName,
          targetUsername: displayAuthorUsername,
          targetPhotoUrl: displayAuthorPhoto,
          currentlyFollowing: true,
        });
        setFollowingAuthor(false);
        setRequestedAuthor(false);
        onFollowChanged?.();
        pushToast({ type: 'info', title: `Unfollowed ${displayAuthorName}` });
      } else if (isAuthorPrivate) {
        if (requestedAuthor) {
          await removeFollowRequest(au.authorId, authUser.uid);
          setRequestedAuthor(false);
          pushToast({ type: 'info', title: 'Follow request cancelled' });
        } else {
          await requestFollow({
            requesterUid: authUser.uid,
            requesterName: myProfile?.displayName || authUser.displayName || 'Creator',
            requesterUsername: myProfile?.username,
            requesterPhotoUrl: myProfile?.photoURL || authUser.photoURL || undefined,
            targetUid: au.authorId,
          });
          setRequestedAuthor(true);
          pushToast({ type: 'info', title: `Follow request sent to ${displayAuthorName}` });
        }
      } else {
        const nowFollowing = await toggleFollowUser({
          followerUid: authUser.uid,
          followerName: myProfile?.displayName || authUser.displayName || 'Creator',
          followerUsername: myProfile?.username,
          followerPhotoUrl: myProfile?.photoURL || authUser.photoURL || undefined,
          targetUid: au.authorId,
          targetName: displayAuthorName,
          targetUsername: displayAuthorUsername,
          targetPhotoUrl: displayAuthorPhoto,
          currentlyFollowing: false,
        });
        setFollowingAuthor(nowFollowing);
        setRequestedAuthor(false);
        if (nowFollowing) {
          recordStoryAnalyticsEvent({
            authorId: au.authorId,
            auId: au.id,
            auTitle: au.title,
            event: 'follow',
          }).catch(() => undefined);
        }
        onFollowChanged?.();
        pushToast({
          type: 'info',
          title: nowFollowing ? `Following ${displayAuthorName}` : `Unfollowed ${displayAuthorName}`,
        });
      }
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Could not update follow status',
        message: getFriendlyProfileErrorMessage(err),
      });
    } finally {
      setSavingFollow(false);
    }
  };

  const handleCopyShareLink = async () => {
    const shareUrl = `${window.location.origin}${window.location.pathname}?au=${encodeURIComponent(au.id)}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
      await bumpAuCounter(au.id, 'sharesCount', 1);
      recordStoryAnalyticsEvent({
        authorId: au.authorId,
        auId: au.id,
        auTitle: au.title,
        event: 'share',
      }).catch(() => undefined);
      pushToast({ type: 'success', title: 'Shareable AU link copied' });
    } catch {
      pushToast({ type: 'info', title: 'Share link ready', message: shareUrl });
    }
  };

  const handlePostComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (commentingRestricted) {
      pushToast({
        type: 'error',
        title: 'Commenting restricted',
        message: 'Your commenting privileges are currently restricted on this account.',
      });
      return;
    }
    if (!canCommentByPrivacy) {
      pushToast({ type: 'warning', title: commentPrivacyMessage });
      return;
    }
    if (!commentText.trim() || au.commentsLocked || au.interactionsDisabled) return;
    setPostingComment(true);
    try {
      await addPublishedAuComment(au.id, {
        authorId: authUser.uid,
        authorName: myProfile?.displayName || authUser.displayName || 'Creator',
        authorUsername: myProfile?.username,
        authorRole: userRole,
        authorPhotoUrl: myProfile?.photoURL || authUser.photoURL || undefined,
        parentId: replyTo?.id,
        text: commentText.trim(),
      });
      recordStoryAnalyticsEvent({
        authorId: au.authorId,
        auId: au.id,
        auTitle: au.title,
        event: 'comment',
      }).catch(() => undefined);
      recordReaderAction(authUser.uid, 'comment').catch(() => undefined);
      if (replyTo && replyTo.authorId !== authUser.uid) {
        createUserNotification({
          userId: replyTo.authorId,
          type: 'reply',
          actorId: authUser.uid,
          actorName: myProfile?.displayName || authUser.displayName || 'Creator',
          title: `${myProfile?.displayName || authUser.displayName || 'Someone'} replied to your comment`,
          message: commentText.trim().slice(0, 200),
          targetType: 'au',
          targetId: au.id,
        }).catch(() => undefined);
      } else if (au.authorId !== authUser.uid) {
        createUserNotification({
          userId: au.authorId,
          type: 'comment',
          actorId: authUser.uid,
          actorName: myProfile?.displayName || authUser.displayName || 'Creator',
          title: `${myProfile?.displayName || authUser.displayName || 'Someone'} commented on "${au.title}"`,
          message: commentText.trim().slice(0, 200),
          targetType: 'au',
          targetId: au.id,
        }).catch(() => undefined);
      }
      setCommentText('');
      setReplyTo(null);
      const latest = await listPublishedAuComments(au.id);
      setComments(latest);
      onUpdated?.();
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Could not post comment',
        message: getFriendlyProfileErrorMessage(err),
      });
    } finally {
      setPostingComment(false);
    }
  };

  const handleSaveEditComment = async (commentId: string) => {
    if (!editingCommentText.trim()) return;
    try {
      await editPublishedAuComment(au.id, commentId, editingCommentText.trim());
      setComments((prev) =>
        prev.map((c) =>
          c.id === commentId
            ? { ...c, text: editingCommentText.trim(), editedAt: new Date().toISOString() }
            : c
        )
      );
      setEditingCommentId(null);
      pushToast({ type: 'success', title: 'Comment updated' });
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Could not update comment',
        message: getFriendlyProfileErrorMessage(err),
      });
    }
  };

  const handleToggleCommentLike = async (comment: PublishedAuCommentRecord) => {
    if (likingCommentId === comment.id) return;
    setLikingCommentId(comment.id);
    try {
      const curr = commentLikes[comment.id] || {
        count: comment.likesCount || 0,
        likedByMe: false,
      };
      const nextCount = Math.max(0, curr.count + (curr.likedByMe ? -1 : 1));
      const nowLiked = await toggleCommentLike(
        au.id,
        comment.id,
        authUser.uid,
        curr.likedByMe,
        nextCount
      );
      setCommentLikes((prev) => ({
        ...prev,
        [comment.id]: { count: nextCount, likedByMe: nowLiked },
      }));
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Could not update comment like',
        message: getFriendlyProfileErrorMessage(err),
      });
    } finally {
      setLikingCommentId(null);
    }
  };

  const handlePinComment = async (comment: PublishedAuCommentRecord) => {
    try {
      await pinPublishedAuComment(au.id, comment.id, !comment.pinned);
      setComments((prev) =>
        prev.map((c) => (c.id === comment.id ? { ...c, pinned: !comment.pinned } : c))
      );
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Could not update pin status',
        message: getFriendlyProfileErrorMessage(err),
      });
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    try {
      await deletePublishedAuComment(au.id, commentId);
      setComments((prev) => prev.filter((c) => c.id !== commentId));
      onUpdated?.();
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Could not delete comment',
        message: getFriendlyProfileErrorMessage(err),
      });
    }
  };

  const handleUnpublish = async () => {
    setDeletingAu(true);
    try {
      await deletePublishedAu(au.id);
      pushToast({ type: 'info', title: 'Unpublished AU from Explore' });
      onDeleted(au.id);
      onClose();
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Failed to unpublish AU',
        message: getFriendlyProfileErrorMessage(err),
      });
    } finally {
      setDeletingAu(false);
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (au.authorId === authUser.uid) {
      pushToast({ type: 'warning', title: 'Authors cannot rate their own AU' });
      return;
    }
    setSavingReview(true);
    try {
      const res = await submitAuReview({
        publishId: au.id,
        userId: authUser.uid,
        authorName: myProfile?.displayName || authUser.displayName || 'Reader',
        authorUsername: myProfile?.username,
        authorPhotoUrl: myProfile?.photoURL || authUser.photoURL,
        rating: myRating,
        reviewText: myReviewText,
      });
      setReviews(res.reviews);
      setShowReviewPanel(false);
      pushToast({ type: 'success', title: 'Review & rating published!' });
      onUpdated?.();
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Could not save review',
        message: getFriendlyProfileErrorMessage(err),
      });
    } finally {
      setSavingReview(false);
    }
  };

  const handleToggleHelpfulReview = async (review: AuReviewRecord) => {
    if (review.userId === authUser.uid) {
      pushToast({ type: 'warning', title: 'You cannot vote on your own review' });
      return;
    }
    if (votingHelpfulId === review.userId) return;
    setVotingHelpfulId(review.userId);
    const currentlyVoted = Boolean(helpfulVotesByAuthor[review.userId]);
    try {
      const nextVoted = await toggleReviewHelpful({
        publishId: au.id,
        reviewUserId: review.userId,
        voterUid: authUser.uid,
        currentlyVoted,
      });
      setHelpfulVotesByAuthor((prev) => ({ ...prev, [review.userId]: nextVoted }));
      setReviews((prev) =>
        prev.map((r) =>
          r.userId === review.userId
            ? { ...r, helpfulCount: Math.max(0, (r.helpfulCount || 0) + (nextVoted ? 1 : -1)) }
            : r
        )
      );
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Could not record helpful vote',
        message: getFriendlyProfileErrorMessage(err),
      });
    } finally {
      setVotingHelpfulId(null);
    }
  };

  const averageRating =
    reviews.length > 0
      ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
      : au.ratingCount && au.ratingCount > 0 && au.ratingSum
        ? (au.ratingSum / au.ratingCount).toFixed(1)
        : null;
  const ratingCountDisplay = reviews.length || au.ratingCount || 0;

  const renderCommentCard = (c: PublishedAuCommentRecord, isReply = false) => {
    const cProfile = publicProfiles[c.authorId];
    const cName = cProfile?.displayName || c.authorName;
    const cRole = cProfile?.role || c.authorRole;
    const cAvatar = cProfile?.photoURL || c.authorPhotoUrl;
    const cVerified = cProfile?.verifiedCreator || false;
    const likeState = commentLikes[c.id] || {
      count: c.likesCount || 0,
      likedByMe: false,
    };
    const canRemove = c.authorId === authUser.uid || canModerate;
    const canEdit = c.authorId === authUser.uid;
    const replies = comments.filter((r) => r.parentId === c.id);

    return (
      <div
        key={c.id}
        className={`${isReply ? 'ml-5 border-l border-white/10 pl-3' : ''} space-y-2`}
      >
        <div
          className={`p-3 rounded-xl border space-y-1.5 ${
            c.pinned
              ? 'bg-amber-500/10 border-amber-400/35'
              : 'bg-white/[0.04] border-white/10'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => onViewProfile?.(c.authorId)}
              className="flex items-center gap-2 min-w-0 text-left hover:opacity-85"
            >
              {cAvatar ? (
                <img
                  src={cAvatar}
                  alt={cName}
                  referrerPolicy="no-referrer"
                  className="w-5 h-5 rounded-full object-cover shrink-0"
                />
              ) : (
                <span className="w-5 h-5 rounded-full bg-sky-500/25 text-[10px] font-bold flex items-center justify-center shrink-0">
                  {cName[0]?.toUpperCase() || 'C'}
                </span>
              )}
              <span className="text-[11px] font-bold text-white truncate">{cName}</span>
              <RoleTag
                role={cRole}
                verifiedCreator={cVerified}
                verifiedAdminBadge={cProfile?.verifiedAdminBadge}
                ownerBadge={cProfile?.ownerBadge}
                moderatorBadge={cProfile?.moderatorBadge}
                roleBadge={cProfile?.roleBadge}
                compact
              />
              {c.pinned && <Pin className="w-3 h-3 text-amber-300 shrink-0" />}
            </button>

            <div className="flex items-center gap-1.5 text-slate-400 shrink-0">
              {canModerate && !isReply && (
                <button
                  type="button"
                  onClick={() => handlePinComment(c)}
                  className={`p-1 hover:text-amber-300 ${c.pinned ? 'text-amber-300' : ''}`}
                  title={c.pinned ? 'Unpin comment' : 'Pin comment'}
                >
                  <Pin className="w-3 h-3" />
                </button>
              )}
              {canEdit && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingCommentId(c.id);
                    setEditingCommentText(c.text);
                  }}
                  className="p-1 hover:text-sky-300"
                  title="Edit comment"
                >
                  <Edit3 className="w-3 h-3" />
                </button>
              )}
              {canRemove && (
                <button
                  type="button"
                  onClick={() => handleDeleteComment(c.id)}
                  className="p-1 hover:text-rose-400"
                  title="Delete comment"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              )}
              {c.authorId !== authUser.uid && (
                <button
                  type="button"
                  onClick={() =>
                    setReportModalTarget({
                      contentId: `${au.id}:${c.id}`,
                      contentType: 'comment',
                      contentTitle: c.text.slice(0, 80),
                      reportedUserId: c.authorId,
                      reportedUserName: cName,
                    })
                  }
                  className="p-1 hover:text-amber-300"
                  title="Report comment"
                >
                  <Flag className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>

          {editingCommentId === c.id ? (
            <div className="flex gap-1.5 pt-1">
              <input
                value={editingCommentText}
                onChange={(e) => setEditingCommentText(e.target.value)}
                className="flex-1 px-2.5 py-1 rounded-lg bg-slate-950 border border-sky-400 text-xs outline-none"
              />
              <button
                type="button"
                onClick={() => handleSaveEditComment(c.id)}
                className="px-2.5 py-1 rounded-lg bg-sky-500 text-slate-950 text-[11px] font-semibold"
              >
                Save
              </button>
              <button
                type="button"
                onClick={() => setEditingCommentId(null)}
                className="px-2 py-1 text-[11px] text-slate-400"
              >
                Cancel
              </button>
            </div>
          ) : (
            <p className="text-xs text-slate-200 whitespace-pre-wrap leading-relaxed">
              {renderCommentTextWithMentions(c.text, (uname) => {
                const match = Object.values(publicProfiles).find(
                  (p) => p.username.toLowerCase() === uname.toLowerCase()
                );
                if (match) onViewProfile?.(match.uid);
              })}
              {c.editedAt && (
                <span className="text-[10px] text-slate-500 ml-1.5">(edited)</span>
              )}
            </p>
          )}

          <div className="flex items-center gap-3 pt-0.5 text-[11px] text-slate-400">
            <button
              type="button"
              onClick={() => handleToggleCommentLike(c)}
              className={`inline-flex items-center gap-1 hover:text-rose-300 ${
                likeState.likedByMe ? 'text-rose-400 font-semibold' : ''
              }`}
            >
              <Heart
                className="w-3 h-3"
                fill={likeState.likedByMe ? 'currentColor' : 'none'}
              />
              <span className="font-mono-nums">{likeState.count}</span>
            </button>
            {!isReply && !au.commentsLocked && canCommentByPrivacy && (
              <button
                type="button"
                onClick={() => setReplyTo(c)}
                className="inline-flex items-center gap-1 hover:text-sky-300"
              >
                <CornerDownRight className="w-3 h-3" /> Reply
              </button>
            )}
            <span className="text-[10px] text-slate-500 ml-auto">
              {new Date(c.createdAt).toLocaleDateString()}
            </span>
          </div>
        </div>

        {replies.length > 0 && (
          <div className="space-y-2">{replies.map((rep) => renderCommentCard(rep, true))}</div>
        )}
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#050811]/95 backdrop-blur-xl flex flex-col text-white"
      onClick={onClose}
    >
      {/* Top Reader Bar */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="px-4 sm:px-6 py-3 border-b border-white/10 flex flex-wrap items-center justify-between gap-3 shrink-0 bg-[#091224]/90"
      >
        <div className="min-w-0">
          <div className="text-sm sm:text-base font-bold font-display flex items-center gap-2 flex-wrap">
            <span className="truncate">{au.title}</span>
            {au.featured && (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-400">
                <Star className="w-3 h-3 fill-current shrink-0" strokeWidth={1.85} />
                <span>Featured</span>
              </span>
            )}
            <span className="text-[10px] font-semibold uppercase text-sky-300">
              · {au.status}
            </span>
          </div>
          <div className="text-xs text-slate-400 flex items-center gap-2 flex-wrap mt-0.5">
            <button
              type="button"
              onClick={() => onViewProfile?.(au.authorId)}
              className="inline-flex items-center gap-1.5 hover:text-white transition-colors"
            >
              {displayAuthorPhoto && (
                <img
                  src={displayAuthorPhoto}
                  alt={displayAuthorName}
                  referrerPolicy="no-referrer"
                  className="w-4 h-4 rounded-full object-cover"
                />
              )}
              <span>By {displayAuthorName}</span>
            </button>
            <RoleTag
              role={displayAuthorRole}
              verifiedCreator={displayAuthorVerified}
              verifiedAdminBadge={authorProfile?.verifiedAdminBadge}
              ownerBadge={authorProfile?.ownerBadge}
              moderatorBadge={authorProfile?.moderatorBadge}
              roleBadge={authorProfile?.roleBadge}
              compact
            />
            {au.authorId !== authUser.uid && (
              <button
                type="button"
                disabled={savingFollow}
                onClick={handleToggleFollow}
                className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border disabled:opacity-50 ${
                  followingAuthor
                    ? 'border-sky-400/50 bg-sky-500/15 text-sky-300'
                    : requestedAuthor
                      ? 'border-amber-400/50 bg-amber-500/15 text-amber-200'
                      : 'border-white/15 text-slate-300 hover:border-sky-400'
                }`}
              >
                {followingAuthor ? 'Following' : requestedAuthor ? 'Requested' : '+ Follow'}
              </button>
            )}
            <span aria-hidden="true">·</span>
            <span>{au.category}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-nums">
              {sortedPanels.length} panels · ~{au.readingTimeMinutes}m read
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          <div className="flex items-center gap-1 p-0.5 rounded-xl bg-white/5 border border-white/10">
            <button
              type="button"
              onClick={() => setReaderMode('scroll')}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium flex items-center gap-1 ${
                readerMode === 'scroll'
                  ? 'bg-sky-500 text-slate-950 font-semibold'
                  : 'text-slate-300'
              }`}
            >
              <Rows3 className="w-3.5 h-3.5" /> Thread
            </button>
            <button
              type="button"
              onClick={() => setReaderMode('slides')}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium flex items-center gap-1 ${
                readerMode === 'slides'
                  ? 'bg-sky-500 text-slate-950 font-semibold'
                  : 'text-slate-300'
              }`}
            >
              <Square className="w-3.5 h-3.5" /> Slides
            </button>
          </div>

          <button
            type="button"
            disabled={savingLike}
            onClick={handleToggleLike}
            className={`px-2.5 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1 disabled:opacity-50 ${
              likedByMe
                ? 'border-rose-500/50 bg-rose-500/15 text-rose-300'
                : 'border-white/15 hover:border-rose-400 text-slate-200'
            }`}
            title="Like AU"
          >
            <Heart className="w-3.5 h-3.5" fill={likedByMe ? 'currentColor' : 'none'} />
            <span className="font-mono-nums">{likesCount}</span>
          </button>

          <button
            type="button"
            disabled={savingFav}
            onClick={handleToggleFavorite}
            className={`px-2.5 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1 disabled:opacity-50 ${
              favoritedByMe
                ? 'border-amber-500/50 bg-amber-500/15 text-amber-300'
                : 'border-white/15 hover:border-amber-400 text-slate-200'
            }`}
            title="Favorite AU"
          >
            <Star className="w-3.5 h-3.5" fill={favoritedByMe ? 'currentColor' : 'none'} />
            <span className="font-mono-nums">{favoritesCount}</span>
          </button>

          <button
            type="button"
            disabled={savingRepost}
            onClick={handleToggleRepost}
            className={`px-2.5 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1 disabled:opacity-50 ${
              repostedByMe
                ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                : 'border-white/15 hover:border-emerald-400 text-slate-200'
            }`}
            title="Repost AU"
          >
            <Repeat2 className="w-3.5 h-3.5" />
            <span className="font-mono-nums">{repostsCount}</span>
          </button>

          <button
            type="button"
            disabled={savingBookmark}
            onClick={handleToggleBookmark}
            className={`p-2 rounded-xl border disabled:opacity-50 ${
              bookmarkedByMe
                ? 'border-sky-400 bg-sky-500/15 text-sky-300'
                : 'border-white/15 text-slate-300 hover:border-sky-400'
            }`}
            title="Bookmark to Reading List"
          >
            <Bookmark className="w-3.5 h-3.5" fill={bookmarkedByMe ? 'currentColor' : 'none'} />
          </button>

          <button
            type="button"
            onClick={handleCopyShareLink}
            className="p-2 rounded-xl border border-white/15 text-slate-300 hover:border-sky-400"
            title="Copy public share link"
          >
            {copiedLink ? (
              <Check className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <Link2 className="w-3.5 h-3.5" />
            )}
          </button>

          {au.authorId !== authUser.uid && (
            <button
              type="button"
              onClick={() =>
                setReportModalTarget({
                  contentId: au.id,
                  contentType: 'au',
                  contentTitle: au.title,
                  reportedUserId: au.authorId,
                  reportedUserName: displayAuthorName,
                })
              }
              className="p-2 rounded-xl border border-white/15 text-slate-400 hover:text-amber-300 hover:border-amber-400/50"
              title="Report AU confidentially"
            >
              <Flag className="w-3.5 h-3.5" />
            </button>
          )}

          {canModerate && (
            <button
              type="button"
              onClick={handleUnpublish}
              disabled={deletingAu}
              className="p-2 rounded-xl border border-white/15 text-slate-400 hover:text-rose-400 hover:border-rose-500/40"
              title="Unpublish AU"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10"
            aria-label="Close Reader"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Series Previous / Next Chapter Navigation Bar */}
      {au.seriesTitle && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="px-4 sm:px-6 py-2 border-b border-white/10 bg-[#0D162B]/80 flex flex-wrap items-center justify-between gap-2 text-xs shrink-0"
        >
          <span className="text-sky-300 font-semibold truncate">
            Series: {au.seriesTitle}
            {au.chapterNumber ? ` · Ch. ${au.chapterNumber}` : ''}
            {seriesChapters.length > 1 ? ` of ${seriesChapters.length}` : ''}
          </span>
          {seriesChapters.length > 1 && onSelectAu && (
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={!prevChapter}
                onClick={() => prevChapter && onSelectAu(prevChapter)}
                className="px-2.5 py-1 rounded-lg border border-white/15 hover:border-sky-400 disabled:opacity-35 inline-flex items-center gap-1"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                Prev Ch.
              </button>
              <button
                type="button"
                disabled={!nextChapter}
                onClick={() => nextChapter && onSelectAu(nextChapter)}
                className="px-2.5 py-1 rounded-lg bg-sky-500/20 border border-sky-400/40 text-sky-200 hover:bg-sky-500/30 disabled:opacity-35 inline-flex items-center gap-1"
              >
                Next Ch.
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* Main Reader & Comments */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden"
      >
        <div
          ref={scrollContainerRef}
          onScroll={(e) => {
            const el = e.currentTarget;
            const maxScroll = Math.max(1, el.scrollHeight - el.clientHeight);
            const pct = Math.min(100, Math.max(0, Math.round((el.scrollTop / maxScroll) * 100)));
            const nowMs = Date.now();
            if (warningAccepted && readerMode === 'scroll' && nowMs - lastProgressSavedAtRef.current > 800) {
              lastProgressSavedAtRef.current = nowMs;
              saveReadingProgress(authUser.uid, {
                publishId: au.id,
                title: au.title,
                authorName: displayAuthorName,
                coverColor: au.coverColor,
                coverImageUrl: au.coverImageUrl,
                panelIndex: Math.min(
                  Math.max(0, sortedPanels.length - 1),
                  Math.floor((pct / 100) * sortedPanels.length)
                ),
                totalPanels: Math.max(1, sortedPanels.length),
                scrollPct: pct,
                readMode: 'scroll',
                updatedAt: new Date().toISOString(),
              });
            }
            if (!warningAccepted || au.isDraft) return;
            const ratio = (el.scrollTop + el.clientHeight) / Math.max(1, el.scrollHeight);
            if (ratio >= 0.82) {
              triggerCompletionOnce(au);
            }
          }}
          className="flex-1 overflow-y-auto p-4 sm:p-8 flex flex-col items-center"
        >
          {/* Optional Banner Hero */}
          {(au.bannerImageUrl || au.coverImageUrl) && (
            <div className="max-w-2xl w-full mb-6 rounded-2xl overflow-hidden border border-white/10 relative">
              <img
                src={au.bannerImageUrl || au.coverImageUrl}
                alt={au.title}
                className="w-full max-h-56 object-cover"
              />
            </div>
          )}

          {!warningAccepted && au.triggerWarnings.length > 0 ? (
            <div className="max-w-md w-full my-12 p-6 rounded-2xl bg-[#0D162B] border border-amber-400/40 text-center space-y-4">
              <AlertTriangle className="w-8 h-8 text-amber-400 mx-auto" />
              <div className="space-y-1">
                <h3 className="text-base font-bold font-display">Content Advisory</h3>
                <p className="text-xs text-slate-300">
                  This author tagged the following content warnings:{' '}
                  <span className="text-amber-300 font-semibold">
                    {au.triggerWarnings.join(', ')}
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setWarningAccepted(true)}
                className="px-4 py-2 rounded-xl bg-sky-500 text-slate-950 text-xs font-semibold"
              >
                Continue Reading AU
              </button>
            </div>
          ) : sortedPanels.length === 0 ? (
            <div className="text-sm text-slate-400 py-16">No readable panels in this AU.</div>
          ) : readerMode === 'scroll' ? (
            <div className="space-y-10 pb-12 flex flex-col items-center w-full">
              {sortedPanels.map((panel, idx) => (
                <div key={panel.id} className="flex flex-col items-center gap-2">
                  <div className="text-[11px] font-mono-nums text-slate-400">
                    {String(idx + 1).padStart(2, '0')} · {panel.title}
                  </div>
                  <PanelRenderer panel={panel} characters={au.characters} />
                </div>
              ))}
            </div>
          ) : (
            <div className="flex-1 flex items-center justify-center gap-3 sm:gap-6 w-full py-4">
              <button
                type="button"
                disabled={safeSlideIdx === 0}
                onClick={() => setSlideIdx((i) => Math.max(0, i - 1))}
                className="p-2.5 sm:p-3 rounded-full bg-white/10 text-white hover:bg-white/20 disabled:opacity-30 shrink-0"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>

              <div className="flex flex-col items-center gap-2">
                <div className="text-xs font-mono-nums text-slate-400">
                  Panel {safeSlideIdx + 1} / {sortedPanels.length} ·{' '}
                  {sortedPanels[safeSlideIdx].title}
                </div>
                <PanelRenderer
                  panel={sortedPanels[safeSlideIdx]}
                  characters={au.characters}
                />
              </div>

              <button
                type="button"
                disabled={safeSlideIdx >= sortedPanels.length - 1}
                onClick={() => {
                  const next = Math.min(sortedPanels.length - 1, safeSlideIdx + 1);
                  setSlideIdx(next);
                  if (next >= sortedPanels.length - 1) {
                    triggerCompletionOnce(au);
                  }
                }}
                className="p-2.5 sm:p-3 rounded-full bg-white/10 text-white hover:bg-white/20 disabled:opacity-30 shrink-0"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          )}
        </div>

        {/* Right Synopsis, Stats & Nested Comment System */}
        <aside className="w-full lg:w-96 border-t lg:border-t-0 lg:border-l border-white/10 bg-[#0A101F] flex flex-col max-h-96 lg:max-h-none shrink-0">
          <div className="p-4 border-b border-white/10 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                Story Details
              </span>
              <span className="text-[11px] font-mono-nums text-slate-400 inline-flex items-center gap-1">
                <Eye className="w-3 h-3 text-sky-400" /> {au.viewsCount} reads
              </span>
            </div>
            {au.subtitle && <div className="text-xs font-semibold text-white">{au.subtitle}</div>}
            <p className="text-xs text-slate-300 leading-relaxed">
              {au.synopsis || 'No synopsis provided by the author.'}
            </p>
            <div className="flex flex-wrap gap-2 text-[11px] text-slate-400 font-mono-nums">
              <span>{au.language}</span>
              <span>·</span>
              <span>{au.wordCount} words</span>
              <span>·</span>
              <span>{au.readingDirection.toUpperCase()}</span>
            </div>
            {au.tags.length > 0 && (
              <div className="text-[11px] text-sky-400">
                {au.tags.map((t) => `#${t}`).join('  ')}
              </div>
            )}

            {/* AU Rating & Reader Review Box */}
            <div className="pt-2 border-t border-white/10 space-y-2">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="inline-flex items-center gap-1 font-semibold text-amber-300">
                  <Star className="w-3.5 h-3.5 fill-current" />
                  <span className="font-mono-nums">
                    {averageRating ? `${averageRating} / 5 (${ratingCountDisplay})` : 'No ratings yet'}
                  </span>
                </span>
                {au.authorId !== authUser.uid && (
                  <button
                    type="button"
                    onClick={() => setShowReviewPanel((v) => !v)}
                    className="text-sky-400 hover:underline font-semibold"
                  >
                    {showReviewPanel ? 'Hide Review' : 'Rate & Review'}
                  </button>
                )}
              </div>

              {showReviewPanel && au.authorId !== authUser.uid && (
                <form
                  onSubmit={handleSubmitReview}
                  className="p-2.5 rounded-xl bg-white/[0.04] border border-white/10 space-y-2"
                >
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((starVal) => (
                      <button
                        key={starVal}
                        type="button"
                        onClick={() => setMyRating(starVal)}
                        className={`p-0.5 ${
                          starVal <= myRating ? 'text-amber-400' : 'text-slate-600'
                        }`}
                        aria-label={`Rate ${starVal} stars`}
                      >
                        <Star
                          className="w-4 h-4"
                          fill={starVal <= myRating ? 'currentColor' : 'none'}
                        />
                      </button>
                    ))}
                    <span className="text-[11px] font-mono-nums text-slate-300 ml-1">
                      {myRating}/5
                    </span>
                  </div>
                  <textarea
                    rows={2}
                    maxLength={1200}
                    value={myReviewText}
                    onChange={(e) => setMyReviewText(e.target.value)}
                    placeholder="Write a helpful review for other readers..."
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-white/15 text-xs outline-none focus:border-sky-400"
                  />
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={savingReview}
                      className="px-3 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-[11px] font-bold disabled:opacity-50"
                    >
                      {savingReview ? 'Saving...' : 'Submit Review'}
                    </button>
                  </div>
                </form>
              )}

              {reviews.length > 0 && !showReviewPanel && (
                <div className="space-y-1.5 max-h-36 overflow-y-auto pr-0.5">
                  {reviews.slice(0, 5).map((rev) => {
                    const voted = Boolean(helpfulVotesByAuthor[rev.userId]);
                    const isMine = rev.userId === authUser.uid;
                    return (
                      <div
                        key={rev.userId}
                        className="p-2 rounded-lg bg-white/[0.03] border border-white/10 text-[11px] space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-slate-200 truncate">
                            {rev.authorName} · {rev.rating}/5★
                          </span>
                          <button
                            type="button"
                            disabled={isMine || votingHelpfulId === rev.userId}
                            onClick={() => handleToggleHelpfulReview(rev)}
                            className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border text-[10px] font-semibold disabled:opacity-50 ${
                              voted
                                ? 'border-sky-400 bg-sky-500/20 text-sky-300'
                                : 'border-white/15 text-slate-400 hover:text-sky-300 hover:border-sky-400'
                            }`}
                            title={isMine ? 'Your review' : 'Mark review helpful'}
                          >
                            <ThumbsUp className="w-2.5 h-2.5" />
                            <span>Helpful ({rev.helpfulCount || 0})</span>
                          </button>
                        </div>
                        {rev.reviewText && (
                          <p className="text-slate-300 line-clamp-2">{rev.reviewText}</p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Comment Header & Sort */}
          <div className="px-4 py-2.5 border-b border-white/10 flex items-center justify-between gap-2">
            <div className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
              <MessageSquare className="w-3.5 h-3.5 text-sky-400" />
              Comments ({comments.length})
            </div>
            <select
              value={commentSort}
              onChange={(e) => setCommentSort(e.target.value as CommentSort)}
              className="px-2 py-1 rounded-lg bg-slate-900 border border-white/15 text-[11px] text-slate-200 outline-none"
            >
              <option value="newest">Newest</option>
              <option value="oldest">Oldest</option>
              <option value="most_liked">Most Liked</option>
              <option value="author_replies">Author First</option>
            </select>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {au.commentsLocked ? (
              <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-400/30 text-[11px] text-amber-200 flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 shrink-0" />
                Comments are locked by moderation.
              </div>
            ) : commentingRestricted ? (
              <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-400/30 text-[11px] text-rose-200 flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 shrink-0" />
                Commenting is restricted on your account. Review Appeals &amp; Safety.
              </div>
            ) : !canCommentByPrivacy ? (
              <div className="p-2.5 rounded-xl bg-sky-500/10 border border-sky-400/30 text-[11px] text-sky-200 flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 shrink-0" />
                {commentPrivacyMessage}
              </div>
            ) : null}
            {sortedTopComments.length === 0 ? (
              <div className="text-xs text-slate-500 py-6 text-center">
                No comments yet. Leave the first reaction!
              </div>
            ) : (
              sortedTopComments.map((c) => renderCommentCard(c, false))
            )}
          </div>

          {/* Comment Composer + Emoji Bar + Reply Indicator */}
          {!au.commentsLocked && !au.interactionsDisabled && !commentingRestricted && canCommentByPrivacy && (
            <form onSubmit={handlePostComment} className="p-3 border-t border-white/10 space-y-2">
              {replyTo && (
                <div className="flex items-center justify-between text-[11px] text-sky-300 bg-sky-500/10 px-2.5 py-1 rounded-lg">
                  <span className="truncate">Replying to {replyTo.authorName}</span>
                  <button
                    type="button"
                    onClick={() => setReplyTo(null)}
                    className="text-slate-400 hover:text-white ml-2"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              )}
              <div className="flex items-center gap-1.5">
                {QUICK_EMOJIS.map((em) => (
                  <button
                    key={em}
                    type="button"
                    onClick={() => setCommentText((prev) => `${prev}${em}`)}
                    className="px-1.5 py-0.5 rounded-md bg-white/5 hover:bg-white/15 text-xs"
                  >
                    {em}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() =>
                    displayAuthorUsername &&
                    setCommentText((prev) => `${prev}@${displayAuthorUsername} `)
                  }
                  className="ml-auto text-[10px] text-sky-400 hover:underline"
                >
                  @mention author
                </button>
              </div>
              <div className="flex gap-2">
                <input
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  maxLength={1000}
                  placeholder={replyTo ? 'Write a reply...' : 'Write a comment (supports @mentions)...'}
                  className="flex-1 px-3 py-2 rounded-xl bg-slate-900 border border-white/15 text-xs outline-none focus:border-sky-500"
                />
                <button
                  type="submit"
                  disabled={postingComment || !commentText.trim()}
                  className="px-3 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-40 text-slate-950 font-semibold text-xs flex items-center"
                  aria-label="Send comment"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </div>
            </form>
          )}
        </aside>
      </div>
    </div>
  );
}
