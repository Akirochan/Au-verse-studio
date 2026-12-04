import {
  collection,
  doc,
  getDoc,
  getDocs,
  increment,
  onSnapshot,
  serverTimestamp,
  setDoc,
  Unsubscribe,
  updateDoc,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  cleanId,
  listPublishedAus,
  PublishedAuRecord,
  stripUndefinedDeep,
  toIso,
} from './firestoreSync';
import { listPublicProfiles } from './moderationSync';
import {
  AuReviewRecord,
  LeaderboardSnapshot,
  LeaderboardTimePeriod,
  PeriodBucketCounts,
  PublicProfileRecord,
  ReaderLeaderboardEntry,
  ReaderLevel,
  UserActivityStatsRecord,
  WriterLeaderboardEntry,
  WriterLevel,
} from '../types/moderation';

const ACTIVITY_CACHE_TTL_MS = 45_000;
const LEADERBOARD_TTL_MS = 4 * 60_000;
const LOCAL_LEADERBOARD_PREFIX = 'auverse_lb_cache_v1_';

const activityMemoryCache = new Map<
  string,
  { record: UserActivityStatsRecord | null; fetchedAt: number }
>();
const leaderboardMemoryCache = new Map<
  LeaderboardTimePeriod,
  { snapshot: LeaderboardSnapshot; fetchedAt: number }
>();

export function getDayKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getPreviousDayKey(dayKey: string): string {
  const parts = dayKey.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return '';
  const dt = new Date(parts[0], parts[1] - 1, parts[2]);
  dt.setDate(dt.getDate() - 1);
  return getDayKey(dt);
}

export function getWeekKey(date = new Date()): string {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400_000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function getMonthKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function getYearKey(date = new Date()): string {
  return String(date.getFullYear());
}

export function getPeriodKey(period: LeaderboardTimePeriod, date = new Date()): string {
  switch (period) {
    case 'today':
      return getDayKey(date);
    case 'week':
      return getWeekKey(date);
    case 'month':
      return getMonthKey(date);
    case 'year':
      return getYearKey(date);
    default:
      return 'all_time';
  }
}

export function isIsoInPeriod(
  iso: string | undefined,
  period: LeaderboardTimePeriod,
  now = new Date()
): boolean {
  if (period === 'all_time') return true;
  if (!iso) return false;
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return false;
  if (period === 'today') return getDayKey(dt) === getDayKey(now);
  if (period === 'week') return getWeekKey(dt) === getWeekKey(now);
  if (period === 'month') return getMonthKey(dt) === getMonthKey(now);
  return getYearKey(dt) === getYearKey(now);
}

export function computeWriterLevel(score: number, publishedWorks = 0): WriterLevel {
  if (publishedWorks <= 0 || score < 150) return 'New Writer';
  if (score < 600) return 'Rising Writer';
  if (score < 1800) return 'Popular Writer';
  if (score < 4500) return 'Master Storyteller';
  return 'Legendary Author';
}

export function computeReaderLevel(score: number): ReaderLevel {
  if (score < 80) return 'Beginner Reader';
  if (score < 300) return 'Casual Reader';
  if (score < 900) return 'Bookworm';
  if (score < 2500) return 'Elite Reader';
  return 'Legendary Reader';
}

export function formatDurationMinutes(totalMinutes: number): string {
  const mins = Math.max(0, Math.round(totalMinutes));
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  const rem = mins % 60;
  if (hrs >= 100) return `${hrs}h`;
  return rem > 0 ? `${hrs}h ${rem}m` : `${hrs}h`;
}

export function emptyActivityStats(userId: string): UserActivityStatsRecord {
  const now = new Date().toISOString();
  return {
    userId,
    readingTimeMinutes: 0,
    writingTimeMinutes: 0,
    screenTimeMinutes: 0,
    dailyStreak: 0,
    longestStreak: 0,
    lastActiveDayKey: '',
    chaptersRead: 0,
    ausFinished: 0,
    reviewsWritten: 0,
    helpfulCommentsCount: 0,
    commentsPostedCount: 0,
    likesGivenCount: 0,
    eventParticipation: 0,
    validReportPenalty: 0,
    dailyBuckets: {},
    weeklyBuckets: {},
    monthlyBuckets: {},
    yearlyBuckets: {},
    createdAt: now,
    updatedAt: now,
  };
}

function sanitizeBucketMap(raw: unknown): Record<string, PeriodBucketCounts> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out: Record<string, PeriodBucketCounts> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (!v || typeof v !== 'object' || Array.isArray(v)) continue;
    const obj = v as Record<string, unknown>;
    out[k] = {
      readingMin: Math.max(0, Number(obj.readingMin || 0)),
      writingMin: Math.max(0, Number(obj.writingMin || 0)),
      screenMin: Math.max(0, Number(obj.screenMin || 0)),
      chapters: Math.max(0, Number(obj.chapters || 0)),
      finished: Math.max(0, Number(obj.finished || 0)),
      reviews: Math.max(0, Number(obj.reviews || 0)),
      helpful: Math.max(0, Number(obj.helpful || 0)),
      comments: Math.max(0, Number(obj.comments || 0)),
      events: Math.max(0, Number(obj.events || 0)),
    };
  }
  return out;
}

function trimBucketMap(
  map: Record<string, PeriodBucketCounts>,
  maxEntries = 30
): Record<string, PeriodBucketCounts> {
  const keys = Object.keys(map).sort();
  if (keys.length <= maxEntries) return map;
  const keep = keys.slice(keys.length - maxEntries);
  const trimmed: Record<string, PeriodBucketCounts> = {};
  for (const k of keep) {
    trimmed[k] = map[k];
  }
  return trimmed;
}

function addBucketDelta(
  existing: Record<string, PeriodBucketCounts>,
  key: string,
  delta: PeriodBucketCounts,
  maxEntries = 30
): Record<string, PeriodBucketCounts> {
  const prev = existing[key] || {};
  const nextMap = {
    ...existing,
    [key]: {
      readingMin: Math.max(0, Number(prev.readingMin || 0) + Number(delta.readingMin || 0)),
      writingMin: Math.max(0, Number(prev.writingMin || 0) + Number(delta.writingMin || 0)),
      screenMin: Math.max(0, Number(prev.screenMin || 0) + Number(delta.screenMin || 0)),
      chapters: Math.max(0, Number(prev.chapters || 0) + Number(delta.chapters || 0)),
      finished: Math.max(0, Number(prev.finished || 0) + Number(delta.finished || 0)),
      reviews: Math.max(0, Number(prev.reviews || 0) + Number(delta.reviews || 0)),
      helpful: Math.max(0, Number(prev.helpful || 0) + Number(delta.helpful || 0)),
      comments: Math.max(0, Number(prev.comments || 0) + Number(delta.comments || 0)),
      events: Math.max(0, Number(prev.events || 0) + Number(delta.events || 0)),
    },
  };
  return trimBucketMap(nextMap, maxEntries);
}

export function mapActivityStats(
  userId: string,
  data: Record<string, unknown>
): UserActivityStatsRecord {
  const base = emptyActivityStats(userId);
  return {
    ...base,
    userId: String(data.userId || userId),
    readingTimeMinutes: Math.max(0, Number(data.readingTimeMinutes || 0)),
    writingTimeMinutes: Math.max(0, Number(data.writingTimeMinutes || 0)),
    screenTimeMinutes: Math.max(0, Number(data.screenTimeMinutes || 0)),
    dailyStreak: Math.max(0, Number(data.dailyStreak || 0)),
    longestStreak: Math.max(0, Number(data.longestStreak || 0)),
    lastActiveDayKey:
      typeof data.lastActiveDayKey === 'string' ? data.lastActiveDayKey : '',
    chaptersRead: Math.max(0, Number(data.chaptersRead || 0)),
    ausFinished: Math.max(0, Number(data.ausFinished || 0)),
    reviewsWritten: Math.max(0, Number(data.reviewsWritten || 0)),
    helpfulCommentsCount: Math.max(0, Number(data.helpfulCommentsCount || 0)),
    commentsPostedCount: Math.max(0, Number(data.commentsPostedCount || 0)),
    likesGivenCount: Math.max(0, Number(data.likesGivenCount || 0)),
    eventParticipation: Math.max(0, Number(data.eventParticipation || 0)),
    validReportPenalty: Math.max(0, Number(data.validReportPenalty || 0)),
    dailyBuckets: sanitizeBucketMap(data.dailyBuckets),
    weeklyBuckets: sanitizeBucketMap(data.weeklyBuckets),
    monthlyBuckets: sanitizeBucketMap(data.monthlyBuckets),
    yearlyBuckets: sanitizeBucketMap(data.yearlyBuckets),
    createdAt: toIso(data.createdAt),
    updatedAt: toIso(data.updatedAt),
  };
}

export async function getActivityStatsCached(
  userId: string,
  opts?: { forceRefresh?: boolean }
): Promise<UserActivityStatsRecord | null> {
  const clean = cleanId(userId);
  if (!clean) return null;
  const cached = activityMemoryCache.get(clean);
  if (!opts?.forceRefresh && cached && Date.now() - cached.fetchedAt < ACTIVITY_CACHE_TTL_MS) {
    return cached.record;
  }
  const path = `activity_stats/${clean}`;
  try {
    const snap = await getDoc(doc(db, 'activity_stats', clean));
    const record = snap.exists()
      ? mapActivityStats(clean, snap.data() as Record<string, unknown>)
      : null;
    activityMemoryCache.set(clean, { record, fetchedAt: Date.now() });
    return record;
  } catch (error) {
    const msg = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
    if (msg.includes('permission') || msg.includes('insufficient')) {
      return null;
    }
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export function subscribeActivityStats(
  userId: string,
  onData: (record: UserActivityStatsRecord | null) => void
): Unsubscribe {
  const clean = cleanId(userId);
  const cached = activityMemoryCache.get(clean);
  if (cached && Date.now() - cached.fetchedAt < ACTIVITY_CACHE_TTL_MS) {
    onData(cached.record);
  }
  return onSnapshot(
    doc(db, 'activity_stats', clean),
    (snap) => {
      const record = snap.exists()
        ? mapActivityStats(clean, snap.data() as Record<string, unknown>)
        : null;
      activityMemoryCache.set(clean, { record, fetchedAt: Date.now() });
      onData(record);
    },
    () => undefined
  );
}

export async function listAllActivityStats(): Promise<UserActivityStatsRecord[]> {
  const path = 'activity_stats';
  try {
    const snap = await getDocs(collection(db, path));
    const rows = snap.docs.map((d) =>
      mapActivityStats(d.id, d.data() as Record<string, unknown>)
    );
    const now = Date.now();
    for (const r of rows) {
      activityMemoryCache.set(r.userId, { record: r, fetchedAt: now });
    }
    return rows;
  } catch (error) {
    console.warn('[ActivityStats] List fallback:', error);
    return [];
  }
}

export interface ActivityDeltaInput {
  readingMin?: number;
  writingMin?: number;
  screenMin?: number;
  chapters?: number;
  finished?: number;
  reviews?: number;
  helpful?: number;
  comments?: number;
  likes?: number;
  events?: number;
}

export async function flushActivityDelta(
  uid: string,
  delta: ActivityDeltaInput
): Promise<UserActivityStatsRecord | null> {
  const clean = cleanId(uid);
  if (!clean) return null;

  // Anti-abuse clamp: single client flush can record at most 5 minutes of active time
  const readingMin = Math.max(0, Math.min(5, Math.round(delta.readingMin || 0)));
  const writingMin = Math.max(0, Math.min(5, Math.round(delta.writingMin || 0)));
  const screenMin = Math.max(0, Math.min(5, Math.round(delta.screenMin || 0)));
  const chapters = Math.max(0, Math.min(50, Math.round(delta.chapters || 0)));
  const finished = Math.max(0, Math.min(10, Math.round(delta.finished || 0)));
  const reviews = Math.max(0, Math.min(5, Math.round(delta.reviews || 0)));
  const helpful = Math.max(0, Math.min(10, Math.round(delta.helpful || 0)));
  const comments = Math.max(0, Math.min(20, Math.round(delta.comments || 0)));
  const likes = Math.max(0, Math.min(30, Math.round(delta.likes || 0)));
  const events = Math.max(0, Math.min(5, Math.round(delta.events || 0)));

  if (
    readingMin +
      writingMin +
      screenMin +
      chapters +
      finished +
      reviews +
      helpful +
      comments +
      likes +
      events ===
    0
  ) {
    return null;
  }

  const ref = doc(db, 'activity_stats', clean);
  const now = new Date();
  const todayKey = getDayKey(now);
  const prevDayKey = getPreviousDayKey(todayKey);
  const weekKey = getWeekKey(now);
  const monthKey = getMonthKey(now);
  const yearKey = getYearKey(now);

  try {
    const snap = await getDoc(ref);
    const curr = snap.exists()
      ? mapActivityStats(clean, snap.data() as Record<string, unknown>)
      : emptyActivityStats(clean);

    let nextStreak = curr.dailyStreak;
    if (!curr.lastActiveDayKey) {
      nextStreak = 1;
    } else if (curr.lastActiveDayKey === todayKey) {
      nextStreak = Math.max(1, curr.dailyStreak);
    } else if (curr.lastActiveDayKey === prevDayKey) {
      nextStreak = curr.dailyStreak + 1;
    } else {
      nextStreak = 1;
    }
    const nextLongest = Math.max(curr.longestStreak, nextStreak);

    const bucketDelta: PeriodBucketCounts = {
      readingMin,
      writingMin,
      screenMin,
      chapters,
      finished,
      reviews,
      helpful,
      comments,
      events,
    };

    const nextDailyBuckets = addBucketDelta(curr.dailyBuckets, todayKey, bucketDelta, 30);
    const nextWeeklyBuckets = addBucketDelta(curr.weeklyBuckets, weekKey, bucketDelta, 24);
    const nextMonthlyBuckets = addBucketDelta(curr.monthlyBuckets, monthKey, bucketDelta, 24);
    const nextYearlyBuckets = addBucketDelta(curr.yearlyBuckets, yearKey, bucketDelta, 10);

    const nextRecord: UserActivityStatsRecord = {
      ...curr,
      readingTimeMinutes: curr.readingTimeMinutes + readingMin,
      writingTimeMinutes: curr.writingTimeMinutes + writingMin,
      screenTimeMinutes: curr.screenTimeMinutes + screenMin,
      dailyStreak: nextStreak,
      longestStreak: nextLongest,
      lastActiveDayKey: todayKey,
      chaptersRead: curr.chaptersRead + chapters,
      ausFinished: curr.ausFinished + finished,
      reviewsWritten: curr.reviewsWritten + reviews,
      helpfulCommentsCount: curr.helpfulCommentsCount + helpful,
      commentsPostedCount: curr.commentsPostedCount + comments,
      likesGivenCount: curr.likesGivenCount + likes,
      eventParticipation: curr.eventParticipation + events,
      dailyBuckets: nextDailyBuckets,
      weeklyBuckets: nextWeeklyBuckets,
      monthlyBuckets: nextMonthlyBuckets,
      yearlyBuckets: nextYearlyBuckets,
      updatedAt: now.toISOString(),
    };

    const payload = {
      userId: clean,
      readingTimeMinutes: nextRecord.readingTimeMinutes,
      writingTimeMinutes: nextRecord.writingTimeMinutes,
      screenTimeMinutes: nextRecord.screenTimeMinutes,
      dailyStreak: nextRecord.dailyStreak,
      longestStreak: nextRecord.longestStreak,
      lastActiveDayKey: nextRecord.lastActiveDayKey,
      chaptersRead: nextRecord.chaptersRead,
      ausFinished: nextRecord.ausFinished,
      reviewsWritten: nextRecord.reviewsWritten,
      helpfulCommentsCount: nextRecord.helpfulCommentsCount,
      commentsPostedCount: nextRecord.commentsPostedCount,
      likesGivenCount: nextRecord.likesGivenCount,
      eventParticipation: nextRecord.eventParticipation,
      dailyBuckets: nextDailyBuckets,
      weeklyBuckets: nextWeeklyBuckets,
      monthlyBuckets: nextMonthlyBuckets,
      yearlyBuckets: nextYearlyBuckets,
      updatedAt: serverTimestamp(),
    };

    if (!snap.exists()) {
      await setDoc(ref, {
        ...payload,
        validReportPenalty: 0,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, payload);
    }

    activityMemoryCache.set(clean, { record: nextRecord, fetchedAt: Date.now() });
    return nextRecord;
  } catch (error) {
    console.warn('[ActivityStats] Flush warning:', error);
    return null;
  }
}

export async function recordReaderCompletion(
  uid: string,
  publishId: string,
  chaptersInAu = 1
): Promise<void> {
  const cleanAu = cleanId(publishId);
  await Promise.all([
    flushActivityDelta(uid, {
      finished: 1,
      chapters: Math.max(1, Math.min(25, chaptersInAu)),
    }),
    updateDoc(doc(db, 'published_aus', cleanAu), {
      completedReadsCount: increment(1),
    }).catch(() => undefined),
  ]);
  invalidateLeaderboardCache();
}

export async function recordReaderAction(
  uid: string,
  action: 'comment' | 'like' | 'event' | 'chapter'
): Promise<void> {
  if (action === 'comment') {
    await flushActivityDelta(uid, { comments: 1 });
  } else if (action === 'like') {
    await flushActivityDelta(uid, { likes: 1 });
  } else if (action === 'event') {
    await flushActivityDelta(uid, { events: 1 });
  } else if (action === 'chapter') {
    await flushActivityDelta(uid, { chapters: 1 });
  }
}

export async function incrementValidReportPenalty(
  reportedUserId: string,
  penaltyPoints = 1
): Promise<void> {
  const clean = cleanId(reportedUserId);
  if (!clean) return;
  const ref = doc(db, 'activity_stats', clean);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        ...emptyActivityStats(clean),
        validReportPenalty: Math.max(1, penaltyPoints),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        validReportPenalty: increment(Math.max(1, penaltyPoints)),
        updatedAt: serverTimestamp(),
      });
    }
    invalidateLeaderboardCache();
  } catch (error) {
    console.warn('[ActivityStats] Penalty update skipped:', error);
  }
}

export function startActiveTimeTracker(opts: {
  uid: string;
  getContext: () => { isWriting: boolean; isReading: boolean };
}) {
  const IDLE_CUTOFF_MS = 60_000;
  const TICK_MS = 15_000;
  const FLUSH_THRESHOLD_SEC = 60;

  let lastInteractionAt = Date.now();
  let screenSec = 0;
  let writingSec = 0;
  let readingSec = 0;
  let flushing = false;

  const markActive = () => {
    lastInteractionAt = Date.now();
  };

  const events = ['mousemove', 'keydown', 'pointerdown', 'scroll', 'touchstart', 'click'] as const;
  events.forEach((evt) => window.addEventListener(evt, markActive, { passive: true }));

  const doFlush = async () => {
    if (flushing) return;
    const screenMin = Math.floor(screenSec / 60);
    const writingMin = Math.floor(writingSec / 60);
    const readingMin = Math.floor(readingSec / 60);
    if (screenMin === 0 && writingMin === 0 && readingMin === 0) return;

    flushing = true;
    screenSec -= screenMin * 60;
    writingSec -= writingMin * 60;
    readingSec -= readingMin * 60;

    try {
      await flushActivityDelta(opts.uid, {
        screenMin,
        writingMin,
        readingMin,
      });
    } finally {
      flushing = false;
    }
  };

  const intervalId = window.setInterval(() => {
    if (document.visibilityState !== 'visible') return;
    if (Date.now() - lastInteractionAt > IDLE_CUTOFF_MS) return;

    const { isWriting, isReading } = opts.getContext();
    screenSec += TICK_MS / 1000;
    if (isWriting) writingSec += TICK_MS / 1000;
    if (isReading) readingSec += TICK_MS / 1000;

    if (
      screenSec >= FLUSH_THRESHOLD_SEC ||
      writingSec >= FLUSH_THRESHOLD_SEC ||
      readingSec >= FLUSH_THRESHOLD_SEC
    ) {
      doFlush();
    }
  }, TICK_MS);

  const onVisChange = () => {
    if (document.visibilityState === 'hidden') {
      if (screenSec >= 30 || writingSec >= 30 || readingSec >= 30) {
        // Round partial >=30s session cleanly when leaving tab so short reads still count
        const sMin = screenSec >= 30 ? 1 : 0;
        const wMin = writingSec >= 30 ? 1 : 0;
        const rMin = readingSec >= 30 ? 1 : 0;
        screenSec = 0;
        writingSec = 0;
        readingSec = 0;
        flushActivityDelta(opts.uid, {
          screenMin: sMin,
          writingMin: wMin,
          readingMin: rMin,
        }).catch(() => undefined);
      }
    } else {
      markActive();
    }
  };
  document.addEventListener('visibilitychange', onVisChange);

  return () => {
    window.clearInterval(intervalId);
    document.removeEventListener('visibilitychange', onVisChange);
    events.forEach((evt) => window.removeEventListener(evt, markActive));
    doFlush();
  };
}

// ============================================================================
// Published AU Ratings & Reviews
// ============================================================================

export async function listAuReviews(publishId: string): Promise<AuReviewRecord[]> {
  const cleanPub = cleanId(publishId);
  const path = `published_aus/${cleanPub}/reviews`;
  try {
    const snap = await getDocs(collection(db, path));
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          userId: String(data.userId || d.id),
          publishId: cleanPub,
          authorName: String(data.authorName || 'Reader'),
          authorUsername:
            typeof data.authorUsername === 'string' ? data.authorUsername : undefined,
          authorPhotoUrl:
            typeof data.authorPhotoUrl === 'string' ? data.authorPhotoUrl : undefined,
          rating: Math.max(1, Math.min(5, Number(data.rating || 5))),
          reviewText: String(data.reviewText || ''),
          helpfulCount: Math.max(0, Number(data.helpfulCount || 0)),
          createdAt: toIso(data.createdAt),
          updatedAt: toIso(data.updatedAt),
        } as AuReviewRecord;
      })
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  } catch (error) {
    console.warn('[Reviews] Failed to list reviews:', error);
    return [];
  }
}

export async function submitAuReview(input: {
  publishId: string;
  userId: string;
  authorName: string;
  authorUsername?: string;
  authorPhotoUrl?: string | null;
  rating: number;
  reviewText: string;
}): Promise<{ ratingSum: number; ratingCount: number; reviews: AuReviewRecord[] }> {
  const cleanPub = cleanId(input.publishId);
  const cleanUid = cleanId(input.userId);
  const path = `published_aus/${cleanPub}/reviews/${cleanUid}`;
  const reviewRef = doc(db, `published_aus/${cleanPub}/reviews`, cleanUid);

  try {
    const existing = await getDoc(reviewRef);
    const isNew = !existing.exists();
    const safeRating = Math.max(1, Math.min(5, Math.round(input.rating)));
    const payload = stripUndefinedDeep({
      userId: cleanUid,
      publishId: cleanPub,
      authorName: (input.authorName.trim() || 'Reader').slice(0, 100),
      authorUsername: input.authorUsername
        ? input.authorUsername.trim().slice(0, 64)
        : undefined,
      authorPhotoUrl: input.authorPhotoUrl ? input.authorPhotoUrl.slice(0, 200000) : undefined,
      rating: safeRating,
      reviewText: input.reviewText.trim().slice(0, 1200),
      helpfulCount: existing.exists()
        ? Math.max(0, Number(existing.data()?.helpfulCount || 0))
        : 0,
      updatedAt: serverTimestamp(),
    });

    if (isNew) {
      await setDoc(reviewRef, {
        ...payload,
        createdAt: serverTimestamp(),
      });
      await flushActivityDelta(cleanUid, { reviews: 1 });
    } else {
      await updateDoc(reviewRef, payload);
    }

    const reviews = await listAuReviews(cleanPub);
    const ratingCount = reviews.length;
    const ratingSum = reviews.reduce((acc, r) => acc + r.rating, 0);

    await updateDoc(doc(db, 'published_aus', cleanPub), {
      ratingSum,
      ratingCount,
    }).catch(() => undefined);

    invalidateLeaderboardCache();
    return { ratingSum, ratingCount, reviews };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ============================================================================
// Global Leaderboards Calculation + Multi-Tier Caching
// ============================================================================

function getPeriodBucket(
  stats: UserActivityStatsRecord | undefined,
  period: LeaderboardTimePeriod,
  now: Date
): PeriodBucketCounts {
  if (!stats) {
    return {
      readingMin: 0,
      writingMin: 0,
      screenMin: 0,
      chapters: 0,
      finished: 0,
      reviews: 0,
      helpful: 0,
      comments: 0,
      events: 0,
    };
  }
  if (period === 'all_time') {
    return {
      readingMin: stats.readingTimeMinutes,
      writingMin: stats.writingTimeMinutes,
      screenMin: stats.screenTimeMinutes,
      chapters: stats.chaptersRead,
      finished: stats.ausFinished,
      reviews: stats.reviewsWritten,
      helpful: stats.helpfulCommentsCount,
      comments: stats.commentsPostedCount,
      events: stats.eventParticipation,
    };
  }
  if (period === 'today') return stats.dailyBuckets[getDayKey(now)] || {};
  if (period === 'week') return stats.weeklyBuckets[getWeekKey(now)] || {};
  if (period === 'month') return stats.monthlyBuckets[getMonthKey(now)] || {};
  return stats.yearlyBuckets[getYearKey(now)] || {};
}

function countConsistentDaysInPeriod(
  stats: UserActivityStatsRecord | undefined,
  period: LeaderboardTimePeriod,
  now: Date
): number {
  if (!stats) return 0;
  const keys = Object.keys(stats.dailyBuckets);
  if (period === 'all_time') return keys.length;
  const targetWeek = getWeekKey(now);
  const targetMonth = getMonthKey(now);
  const targetYear = getYearKey(now);
  const targetDay = getDayKey(now);

  return keys.filter((k) => {
    const dt = new Date(`${k}T12:00:00`);
    if (Number.isNaN(dt.getTime())) return false;
    if (period === 'today') return k === targetDay;
    if (period === 'week') return getWeekKey(dt) === targetWeek;
    if (period === 'month') return getMonthKey(dt) === targetMonth;
    return getYearKey(dt) === targetYear;
  }).length;
}

export function computeLeaderboardsForPeriod(input: {
  period: LeaderboardTimePeriod;
  aus: PublishedAuRecord[];
  profiles: PublicProfileRecord[];
  activityList: UserActivityStatsRecord[];
}): LeaderboardSnapshot {
  const now = new Date();
  const profileMap = new Map<string, PublicProfileRecord>();
  for (const p of input.profiles) {
    profileMap.set(p.uid, p);
  }
  const activityMap = new Map<string, UserActivityStatsRecord>();
  for (const a of input.activityList) {
    activityMap.set(a.userId, a);
  }

  // Group published AUs by authorId (only public, non-draft, active moderation AUs)
  const publicAus = input.aus.filter(
    (au) =>
      !au.isDraft &&
      !au.archived &&
      !au.shadowHidden &&
      au.moderationStatus === 'active' &&
      au.visibility === 'public'
  );

  const ausByAuthor = new Map<string, PublishedAuRecord[]>();
  for (const au of publicAus) {
    const relevantInPeriod =
      input.period === 'all_time' ||
      isIsoInPeriod(au.createdAt, input.period, now) ||
      isIsoInPeriod(au.updatedAt, input.period, now);
    if (!relevantInPeriod) continue;
    const arr = ausByAuthor.get(au.authorId) || [];
    arr.push(au);
    ausByAuthor.set(au.authorId, arr);
  }

  // Build Writer Leaderboard candidates
  const writerIds = new Set<string>([
    ...Array.from(ausByAuthor.keys()),
    ...input.profiles.map((p) => p.uid),
  ]);

  const writerCandidates: WriterLeaderboardEntry[] = [];
  for (const uid of writerIds) {
    const prof = profileMap.get(uid);
    const act = activityMap.get(uid);
    const authorAus = ausByAuthor.get(uid) || [];
    const bucket = getPeriodBucket(act, input.period, now);
    const writingMinutes = Number(bucket.writingMin || 0);

    // Skip inactive non-writers unless they published an AU or spent writing time
    if (authorAus.length === 0 && writingMinutes === 0) continue;

    const publishedWorksCount = authorAus.length;
    const publishedChaptersCount = authorAus.reduce(
      (sum, a) => sum + Math.max(1, a.chapterCount || 1),
      0
    );
    const totalViews = authorAus.reduce((sum, a) => sum + Math.max(0, a.viewsCount || 0), 0);
    const likesCount = authorAus.reduce((sum, a) => sum + Math.max(0, a.likesCount || 0), 0);
    const favoritesCount = authorAus.reduce(
      (sum, a) => sum + Math.max(0, a.favoritesCount || 0),
      0
    );
    const repostsCount = authorAus.reduce((sum, a) => sum + Math.max(0, a.repostsCount || 0), 0);
    const commentsCount = authorAus.reduce((sum, a) => sum + Math.max(0, a.commentsCount || 0), 0);
    const completedReads = authorAus.reduce(
      (sum, a) => sum + Math.max(0, a.completedReadsCount || 0),
      0
    );
    const totalReads = Math.max(completedReads, Math.round(totalViews * 0.62));
    const followersCount = Math.max(0, prof?.followersCount || 0);

    const ratingSum = authorAus.reduce((sum, a) => sum + Math.max(0, a.ratingSum || 0), 0);
    const ratingCount = authorAus.reduce((sum, a) => sum + Math.max(0, a.ratingCount || 0), 0);
    const averageRating =
      ratingCount > 0 ? Number((ratingSum / ratingCount).toFixed(2)) : 0;

    const completionRatePct =
      totalViews > 0
        ? Math.min(100, Math.round((completedReads / Math.max(1, totalViews)) * 100))
        : 0;

    const retentionInteractions = completedReads + favoritesCount + repostsCount + commentsCount;
    const retentionRatePct =
      totalViews > 0
        ? Math.min(100, Math.round((retentionInteractions / Math.max(1, totalViews)) * 100))
        : 0;

    const publishDays = new Set<string>(
      authorAus.map((a) => getDayKey(new Date(a.createdAt)))
    );
    const consistentPublishingDays = Math.max(
      publishDays.size,
      countConsistentDaysInPeriod(act, input.period, now)
    );
    const currentStreak = act?.dailyStreak || 0;
    const validReportPenalty = act?.validReportPenalty || 0;

    const rawScore =
      publishedWorksCount * 45 +
      publishedChaptersCount * 16 +
      totalReads * 3.2 +
      totalViews * 0.45 +
      likesCount * 8 +
      favoritesCount * 12 +
      repostsCount * 14 +
      commentsCount * 6 +
      followersCount * 18 +
      (totalViews >= 3 ? completionRatePct * 2.4 + retentionRatePct * 2.0 : 0) +
      averageRating * 32 * Math.min(1, ratingCount / 2) +
      consistentPublishingDays * 14 +
      currentStreak * 12 +
      writingMinutes * 0.8 -
      validReportPenalty * 150;

    const totalScore = Math.max(0, Math.round(rawScore));
    const fallbackAu = authorAus[0];

    writerCandidates.push({
      rank: 0,
      userId: uid,
      displayName: prof?.displayName || fallbackAu?.authorName || 'Creator',
      username: prof?.username || fallbackAu?.authorUsername || uid.slice(0, 8),
      photoURL: prof?.photoURL || fallbackAu?.authorPhotoUrl,
      role: prof?.role || fallbackAu?.authorRole || 'creator',
      verifiedCreator: prof?.verifiedCreator,
      verifiedAdminBadge: prof?.verifiedAdminBadge,
      ownerBadge: prof?.ownerBadge,
      moderatorBadge: prof?.moderatorBadge,
      roleBadge: prof?.roleBadge,
      totalScore,
      writerLevel: computeWriterLevel(totalScore, publishedWorksCount),
      currentStreak,
      publishedWorksCount,
      publishedChaptersCount,
      totalReads,
      totalViews,
      likesCount,
      favoritesCount,
      repostsCount,
      commentsCount,
      followersCount,
      completionRatePct,
      retentionRatePct,
      averageRating,
      consistentPublishingDays,
      validReportPenalty,
    });
  }

  writerCandidates.sort((a, b) => {
    if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
    if (b.publishedWorksCount !== a.publishedWorksCount) {
      return b.publishedWorksCount - a.publishedWorksCount;
    }
    return b.totalViews - a.totalViews;
  });
  const writers = writerCandidates.slice(0, 100).map((w, idx) => ({ ...w, rank: idx + 1 }));

  // Build Reader Leaderboard candidates
  const readerIds = new Set<string>([
    ...input.activityList.map((a) => a.userId),
    ...input.profiles.map((p) => p.uid),
  ]);

  const readerCandidates: ReaderLeaderboardEntry[] = [];
  for (const uid of readerIds) {
    const prof = profileMap.get(uid);
    const act = activityMap.get(uid);
    const bucket = getPeriodBucket(act, input.period, now);

    const readingTimeMinutes = Math.max(0, Number(bucket.readingMin || 0));
    const screenTimeMinutes = Math.max(0, Number(bucket.screenMin || 0));
    const chaptersRead = Math.max(0, Number(bucket.chapters || 0));
    const ausFinished = Math.max(0, Number(bucket.finished || 0));
    const reviewsWritten = Math.max(0, Number(bucket.reviews || 0));
    const helpfulCommentsCount =
      input.period === 'all_time'
        ? Math.max(0, act?.helpfulCommentsCount || 0)
        : Math.max(0, Number(bucket.helpful || 0));
    const communityParticipation =
      input.period === 'all_time'
        ? Math.max(0, (act?.commentsPostedCount || 0) + (act?.likesGivenCount || 0))
        : Math.max(0, Number(bucket.comments || 0));
    const eventParticipation = Math.max(0, Number(bucket.events || 0));
    const currentStreak = act?.dailyStreak || 0;
    const readingConsistencyDays = countConsistentDaysInPeriod(act, input.period, now);

    if (
      readingTimeMinutes +
        screenTimeMinutes +
        chaptersRead +
        ausFinished +
        reviewsWritten +
        communityParticipation +
        eventParticipation ===
      0
    ) {
      continue;
    }

    const totalScore = Math.max(
      0,
      Math.round(
        readingTimeMinutes * 2.6 +
          currentStreak * 24 +
          chaptersRead * 8 +
          ausFinished * 32 +
          screenTimeMinutes * 0.6 +
          readingConsistencyDays * 18 +
          communityParticipation * 4 +
          helpfulCommentsCount * 15 +
          reviewsWritten * 22 +
          eventParticipation * 35
      )
    );

    readerCandidates.push({
      rank: 0,
      userId: uid,
      displayName: prof?.displayName || 'Reader',
      username: prof?.username || uid.slice(0, 8),
      photoURL: prof?.photoURL,
      role: prof?.role || 'reader',
      verifiedCreator: prof?.verifiedCreator,
      totalScore,
      readerLevel: computeReaderLevel(totalScore),
      readingTimeMinutes,
      screenTimeMinutes,
      currentStreak,
      chaptersRead,
      ausFinished,
      readingConsistencyDays,
      communityParticipation,
      helpfulCommentsCount,
      reviewsWritten,
      eventParticipation,
    });
  }

  readerCandidates.sort((a, b) => {
    if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
    if (b.readingTimeMinutes !== a.readingTimeMinutes) {
      return b.readingTimeMinutes - a.readingTimeMinutes;
    }
    return b.chaptersRead - a.chaptersRead;
  });
  const readers = readerCandidates.slice(0, 100).map((r, idx) => ({ ...r, rank: idx + 1 }));

  return {
    periodId: input.period,
    periodKey: getPeriodKey(input.period, now),
    computedAt: now.toISOString(),
    writers,
    readers,
  };
}

export function invalidateLeaderboardCache(period?: LeaderboardTimePeriod) {
  if (period) {
    leaderboardMemoryCache.delete(period);
    try {
      localStorage.removeItem(`${LOCAL_LEADERBOARD_PREFIX}${period}`);
    } catch {
      // Ignore storage failures
    }
  } else {
    leaderboardMemoryCache.clear();
    try {
      const periods: LeaderboardTimePeriod[] = ['today', 'week', 'month', 'year', 'all_time'];
      periods.forEach((p) => localStorage.removeItem(`${LOCAL_LEADERBOARD_PREFIX}${p}`));
    } catch {
      // Ignore
    }
  }
}

export async function fetchLeaderboardsSnapshot(
  period: LeaderboardTimePeriod,
  opts?: {
    forceRefresh?: boolean;
    uid?: string;
    isStaff?: boolean;
    aus?: PublishedAuRecord[];
    profiles?: PublicProfileRecord[];
  }
): Promise<LeaderboardSnapshot> {
  const currentPeriodKey = getPeriodKey(period);

  if (!opts?.forceRefresh) {
    // 1. In-memory TTL cache
    const mem = leaderboardMemoryCache.get(period);
    if (
      mem &&
      mem.snapshot.periodKey === currentPeriodKey &&
      Date.now() - mem.fetchedAt < LEADERBOARD_TTL_MS
    ) {
      return mem.snapshot;
    }

    // 2. LocalStorage short-lived cache
    try {
      const raw = localStorage.getItem(`${LOCAL_LEADERBOARD_PREFIX}${period}`);
      if (raw) {
        const parsed = JSON.parse(raw) as LeaderboardSnapshot;
        if (
          parsed.periodKey === currentPeriodKey &&
          Date.now() - new Date(parsed.computedAt).getTime() < LEADERBOARD_TTL_MS
        ) {
          leaderboardMemoryCache.set(period, { snapshot: parsed, fetchedAt: Date.now() });
          return parsed;
        }
      }
    } catch {
      // Ignore corrupted local cache
    }

    // 3. Shared Firestore /leaderboard_cache/{periodId} snapshot (1 read)
    try {
      const cacheSnap = await getDoc(doc(db, 'leaderboard_cache', period));
      if (cacheSnap.exists()) {
        const data = cacheSnap.data();
        const computedAt = toIso(data.computedAt);
        if (
          data.periodKey === currentPeriodKey &&
          Date.now() - new Date(computedAt).getTime() < LEADERBOARD_TTL_MS &&
          typeof data.writersJson === 'string' &&
          typeof data.readersJson === 'string'
        ) {
          const snapshot: LeaderboardSnapshot = {
            periodId: period,
            periodKey: currentPeriodKey,
            computedAt,
            writers: JSON.parse(data.writersJson) as WriterLeaderboardEntry[],
            readers: JSON.parse(data.readersJson) as ReaderLeaderboardEntry[],
          };
          leaderboardMemoryCache.set(period, { snapshot, fetchedAt: Date.now() });
          try {
            localStorage.setItem(`${LOCAL_LEADERBOARD_PREFIX}${period}`, JSON.stringify(snapshot));
          } catch {
            // Ignore quota
          }
          return snapshot;
        }
      }
    } catch {
      // Fall through to live compute
    }
  }

  // 4. Fresh computation from Firestore collections
  const [aus, profiles, activityList] = await Promise.all([
    opts?.aus ? Promise.resolve(opts.aus) : listPublishedAus({ uid: opts?.uid, isStaff: opts?.isStaff }),
    opts?.profiles ? Promise.resolve(opts.profiles) : listPublicProfiles(),
    listAllActivityStats(),
  ]);

  const snapshot = computeLeaderboardsForPeriod({
    period,
    aus,
    profiles,
    activityList,
  });

  leaderboardMemoryCache.set(period, { snapshot, fetchedAt: Date.now() });
  try {
    localStorage.setItem(`${LOCAL_LEADERBOARD_PREFIX}${period}`, JSON.stringify(snapshot));
  } catch {
    // Ignore quota
  }

  // Persist shared Firestore snapshot non-blockingly for other viewers
  const writersJson = JSON.stringify(snapshot.writers.slice(0, 60));
  const readersJson = JSON.stringify(snapshot.readers.slice(0, 60));
  if (writersJson.length < 350000 && readersJson.length < 350000) {
    setDoc(doc(db, 'leaderboard_cache', period), {
      periodId: period,
      periodKey: currentPeriodKey,
      writersJson,
      readersJson,
      computedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    }).catch(() => undefined);
  }

  return snapshot;
}
