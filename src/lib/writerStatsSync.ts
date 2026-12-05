import {
  doc,
  getDoc,
  increment,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
  Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import { cleanId, stripUndefinedDeep, toIso } from './firestoreSync';
import type { PublishedAuRecord } from './firestoreSync';
import type { Project } from '../types/studio';
import {
  ComputedWriterStatistics,
  DEFAULT_STATS_PRIVACY,
  isStaffRole,
  PublicProfileRecord,
  StatsPrivacySettings,
  WriterStatsPrivacyLevel,
  WriterStatsRecord,
} from '../types/moderation';
import { sanitizeStatsPrivacyPayload } from './moderationSync';

const STATS_CACHE_TTL_MS = 60_000;
const statsMemoryCache = new Map<
  string,
  { record: WriterStatsRecord | null; fetchedAt: number }
>();

const SESSION_READER_AUTHORS_KEY = 'auverse_seen_writers_v1';
const VIEW_THROTTLE_MS = 45_000;
const recentViewStamps = new Map<string, number>();

export function invalidateWriterStatsCache(userId?: string) {
  if (userId) {
    statsMemoryCache.delete(cleanId(userId));
  } else {
    statsMemoryCache.clear();
  }
}

function emptyWriterStats(userId: string): WriterStatsRecord {
  const now = new Date().toISOString();
  return {
    userId,
    visibility: 'public',
    sectionPrivacy: { ...DEFAULT_STATS_PRIVACY },
    views: 0,
    reads: 0,
    completedReads: 0,
    readTimeTotalMinutes: 0,
    likes: 0,
    favorites: 0,
    reposts: 0,
    comments: 0,
    shares: 0,
    returningReaders: 0,
    totalUniqueReaders: 0,
    followers7d: 0,
    followers30d: 0,
    viewsThisWeek: 0,
    readsThisMonth: 0,
    countryBuckets: {},
    deviceBuckets: {},
    hourlyBuckets: {},
    weekdayBuckets: {},
    monthlyViews: {},
    monthlyReads: {},
    monthlyEngagement: {},
    dailyViews: {},
    dailyReads: {},
    dailyLikes: {},
    weeklyViews: {},
    weeklyReads: {},
    weeklyLikes: {},
    auReads: {},
    auShares: {},
    auCompletions: {},
    publishedAusCount: 0,
    totalChaptersCount: 0,
    eventParticipation: 0,
    featuredAuthor: false,
    createdAt: now,
    updatedAt: now,
  };
}

function toNumberMap(raw: unknown): Record<string, number> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out: Record<string, number> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    const num = Number(v);
    if (Number.isFinite(num) && num >= 0) {
      out[k] = num;
    }
  }
  return out;
}

export function mapWriterStats(userId: string, data: Record<string, unknown>): WriterStatsRecord {
  const base = emptyWriterStats(userId);
  const sectionPrivacy = sanitizeStatsPrivacyPayload(
    data.sectionPrivacy as Partial<StatsPrivacySettings> | undefined
  );
  const visibility: WriterStatsPrivacyLevel =
    data.visibility === 'followers' || data.visibility === 'private'
      ? data.visibility
      : sectionPrivacy.overall;

  return {
    ...base,
    userId: String(data.userId || userId),
    visibility,
    sectionPrivacy,
    views: Math.max(0, Number(data.views || 0)),
    reads: Math.max(0, Number(data.reads || 0)),
    completedReads: Math.max(0, Number(data.completedReads || 0)),
    readTimeTotalMinutes: Math.max(0, Number(data.readTimeTotalMinutes || 0)),
    likes: Math.max(0, Number(data.likes || 0)),
    favorites: Math.max(0, Number(data.favorites || 0)),
    reposts: Math.max(0, Number(data.reposts || 0)),
    comments: Math.max(0, Number(data.comments || 0)),
    shares: Math.max(0, Number(data.shares || 0)),
    returningReaders: Math.max(0, Number(data.returningReaders || 0)),
    totalUniqueReaders: Math.max(0, Number(data.totalUniqueReaders || 0)),
    followers7d: Math.max(0, Number(data.followers7d || 0)),
    followers30d: Math.max(0, Number(data.followers30d || 0)),
    viewsThisWeek: Math.max(0, Number(data.viewsThisWeek || 0)),
    readsThisMonth: Math.max(0, Number(data.readsThisMonth || 0)),
    countryBuckets: toNumberMap(data.countryBuckets),
    deviceBuckets: toNumberMap(data.deviceBuckets),
    hourlyBuckets: toNumberMap(data.hourlyBuckets),
    weekdayBuckets: toNumberMap(data.weekdayBuckets),
    monthlyViews: toNumberMap(data.monthlyViews),
    monthlyReads: toNumberMap(data.monthlyReads),
    monthlyEngagement: toNumberMap(data.monthlyEngagement),
    dailyViews: toNumberMap(data.dailyViews),
    dailyReads: toNumberMap(data.dailyReads),
    dailyLikes: toNumberMap(data.dailyLikes),
    weeklyViews: toNumberMap(data.weeklyViews),
    weeklyReads: toNumberMap(data.weeklyReads),
    weeklyLikes: toNumberMap(data.weeklyLikes),
    auReads: toNumberMap(data.auReads),
    auShares: toNumberMap(data.auShares),
    auCompletions: toNumberMap(data.auCompletions),
    popularAuId: typeof data.popularAuId === 'string' ? data.popularAuId : undefined,
    popularAuTitle: typeof data.popularAuTitle === 'string' ? data.popularAuTitle : undefined,
    mostSharedAuId: typeof data.mostSharedAuId === 'string' ? data.mostSharedAuId : undefined,
    mostSharedAuTitle:
      typeof data.mostSharedAuTitle === 'string' ? data.mostSharedAuTitle : undefined,
    publishedAusCount: Math.max(0, Number(data.publishedAusCount || 0)),
    totalChaptersCount: Math.max(0, Number(data.totalChaptersCount || 0)),
    eventParticipation: Math.max(0, Number(data.eventParticipation || 0)),
    featuredAuthor: Boolean(data.featuredAuthor),
    createdAt: toIso(data.createdAt),
    updatedAt: toIso(data.updatedAt),
  };
}

export async function getWriterStatsCached(
  userId: string,
  opts?: { forceRefresh?: boolean }
): Promise<WriterStatsRecord | null> {
  const clean = cleanId(userId);
  if (!clean) return null;

  const cached = statsMemoryCache.get(clean);
  if (!opts?.forceRefresh && cached && Date.now() - cached.fetchedAt < STATS_CACHE_TTL_MS) {
    return cached.record;
  }

  const path = `writer_stats/${clean}`;
  try {
    const snap = await getDoc(doc(db, 'writer_stats', clean));
    const record = snap.exists()
      ? mapWriterStats(clean, snap.data() as Record<string, unknown>)
      : null;
    statsMemoryCache.set(clean, { record, fetchedAt: Date.now() });
    return record;
  } catch (error) {
    const msg = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
    if (msg.includes('permission') || msg.includes('insufficient')) {
      return null;
    }
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export function subscribeWriterStats(
  userId: string,
  onData: (record: WriterStatsRecord | null) => void,
  onPermissionDenied?: () => void
): Unsubscribe {
  const clean = cleanId(userId);
  const cached = statsMemoryCache.get(clean);
  if (cached && Date.now() - cached.fetchedAt < STATS_CACHE_TTL_MS) {
    onData(cached.record);
  }

  return onSnapshot(
    doc(db, 'writer_stats', clean),
    (snap) => {
      const record = snap.exists()
        ? mapWriterStats(clean, snap.data() as Record<string, unknown>)
        : null;
      statsMemoryCache.set(clean, { record, fetchedAt: Date.now() });
      onData(record);
    },
    (err) => {
      const msg = err?.message?.toLowerCase() || '';
      if (msg.includes('permission') || msg.includes('insufficient')) {
        onPermissionDenied?.();
        return;
      }
      console.warn('[WriterStats] Snapshot listener warning:', err);
    }
  );
}

const TIMEZONE_TO_COUNTRY: Record<string, string> = {
  'Asia/Manila': 'Philippines',
  'Asia/Tokyo': 'Japan',
  'Asia/Seoul': 'South Korea',
  'Asia/Singapore': 'Singapore',
  'Asia/Jakarta': 'Indonesia',
  'Asia/Bangkok': 'Thailand',
  'Asia/Kuala_Lumpur': 'Malaysia',
  'Asia/Ho_Chi_Minh': 'Vietnam',
  'Asia/Taipei': 'Taiwan',
  'Asia/Hong_Kong': 'Hong Kong',
  'Asia/Shanghai': 'China',
  'Asia/Kolkata': 'India',
  'Asia/Dubai': 'UAE',
  'Europe/London': 'United Kingdom',
  'Europe/Paris': 'France',
  'Europe/Berlin': 'Germany',
  'Europe/Madrid': 'Spain',
  'Europe/Rome': 'Italy',
  'Australia/Sydney': 'Australia',
  'Australia/Melbourne': 'Australia',
  'Pacific/Auckland': 'New Zealand',
  'America/Toronto': 'Canada',
  'America/Vancouver': 'Canada',
  'America/Mexico_City': 'Mexico',
  'America/Sao_Paulo': 'Brazil',
  'America/Argentina/Buenos_Aires': 'Argentina',
};

const REGION_CODE_MAP: Record<string, string> = {
  US: 'United States',
  PH: 'Philippines',
  GB: 'United Kingdom',
  CA: 'Canada',
  AU: 'Australia',
  JP: 'Japan',
  KR: 'South Korea',
  SG: 'Singapore',
  ID: 'Indonesia',
  MY: 'Malaysia',
  TH: 'Thailand',
  VN: 'Vietnam',
  IN: 'India',
  DE: 'Germany',
  FR: 'France',
  ES: 'Spain',
  BR: 'Brazil',
  MX: 'Mexico',
};

function utcDayKey(now = new Date()): string {
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function utcWeekKey(now = new Date()): string {
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400_000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

function utcMonthKey(now = new Date()): string {
  return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
}

function detectAudienceBucket(): {
  country: string;
  device: 'mobile' | 'desktop';
  hourKey: string;
  weekdayKey: string;
  monthKey: string;
  dayKey: string;
  weekKey: string;
} {
  const now = new Date();
  const hourKey = `h${String(now.getUTCHours()).padStart(2, '0')}`;
  const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const weekdayKey = weekdays[now.getUTCDay()] || 'Mon';
  const monthKey = utcMonthKey(now);
  const dayKey = utcDayKey(now);
  const weekKey = utcWeekKey(now);

  let device: 'mobile' | 'desktop' = 'desktop';
  let country = 'International';

  if (typeof window !== 'undefined' && typeof navigator !== 'undefined') {
    const ua = navigator.userAgent || '';
    if (/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua) || window.innerWidth < 768) {
      device = 'mobile';
    }

    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
      if (TIMEZONE_TO_COUNTRY[tz]) {
        country = TIMEZONE_TO_COUNTRY[tz];
      } else if (tz.startsWith('America/')) {
        country = 'United States';
      } else {
        const lang = navigator.language || '';
        const region = lang.split('-')[1]?.toUpperCase();
        if (region && REGION_CODE_MAP[region]) {
          country = REGION_CODE_MAP[region];
        }
      }
    } catch {
      country = 'International';
    }
  }

  return {
    country: country.replace(/[^a-zA-Z0-9 _-]/g, '').slice(0, 32) || 'International',
    device,
    hourKey,
    weekdayKey,
    monthKey,
    dayKey,
    weekKey,
  };
}

function checkAndMarkReturningReader(authorId: string): { isNewUnique: boolean; isReturning: boolean } {
  if (typeof window === 'undefined') return { isNewUnique: true, isReturning: false };
  try {
    const raw = localStorage.getItem(SESSION_READER_AUTHORS_KEY);
    const seen = raw ? (JSON.parse(raw) as Record<string, number>) : {};
    const lastVisit = seen[authorId];
    const now = Date.now();
    seen[authorId] = now;
    // Keep map small
    const entries = Object.entries(seen).slice(-80);
    localStorage.setItem(SESSION_READER_AUTHORS_KEY, JSON.stringify(Object.fromEntries(entries)));
    if (!lastVisit) {
      return { isNewUnique: true, isReturning: false };
    }
    // Returning if visited at least 15 minutes earlier
    return { isNewUnique: false, isReturning: now - lastVisit > 15 * 60_000 };
  } catch {
    return { isNewUnique: false, isReturning: false };
  }
}

export type StoryAnalyticsEventType =
  | 'view'
  | 'read_progress'
  | 'complete'
  | 'like'
  | 'unlike'
  | 'favorite'
  | 'unfavorite'
  | 'repost'
  | 'unrepost'
  | 'comment'
  | 'share'
  | 'follow'
  | 'unfollow';

export async function recordStoryAnalyticsEvent(input: {
  authorId: string;
  auId?: string;
  auTitle?: string;
  event: StoryAnalyticsEventType;
  readMinutesDelta?: number;
}): Promise<void> {
  const authorId = cleanId(input.authorId);
  if (!authorId) return;

  if (input.event === 'view' && input.auId) {
    const key = `${authorId}:${input.auId}`;
    const last = recentViewStamps.get(key) || 0;
    if (Date.now() - last < VIEW_THROTTLE_MS) return;
    recentViewStamps.set(key, Date.now());
  }

  const { country, device, hourKey, weekdayKey, monthKey, dayKey, weekKey } = detectAudienceBucket();
  const cleanAu = input.auId ? cleanId(input.auId) : '';
  const updatePayload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };

  switch (input.event) {
    case 'view': {
      const readerStatus = checkAndMarkReturningReader(authorId);
      updatePayload.views = increment(1);
      updatePayload.viewsThisWeek = increment(1);
      updatePayload[`countryBuckets.${country}`] = increment(1);
      updatePayload[`deviceBuckets.${device}`] = increment(1);
      updatePayload[`hourlyBuckets.${hourKey}`] = increment(1);
      updatePayload[`weekdayBuckets.${weekdayKey}`] = increment(1);
      updatePayload[`monthlyViews.${monthKey}`] = increment(1);
      updatePayload[`dailyViews.${dayKey}`] = increment(1);
      updatePayload[`weeklyViews.${weekKey}`] = increment(1);
      if (readerStatus.isNewUnique) updatePayload.totalUniqueReaders = increment(1);
      if (readerStatus.isReturning) updatePayload.returningReaders = increment(1);
      if (cleanAu) updatePayload[`auReads.${cleanAu}`] = increment(1);
      break;
    }
    case 'read_progress': {
      const mins = Math.max(1, Math.min(10, Math.round(input.readMinutesDelta || 1)));
      updatePayload.reads = increment(1);
      updatePayload.readsThisMonth = increment(1);
      updatePayload.readTimeTotalMinutes = increment(mins);
      updatePayload[`monthlyReads.${monthKey}`] = increment(1);
      updatePayload[`dailyReads.${dayKey}`] = increment(1);
      updatePayload[`weeklyReads.${weekKey}`] = increment(1);
      break;
    }
    case 'complete': {
      updatePayload.completedReads = increment(1);
      if (cleanAu) updatePayload[`auCompletions.${cleanAu}`] = increment(1);
      break;
    }
    case 'like': {
      updatePayload.likes = increment(1);
      updatePayload[`monthlyEngagement.${monthKey}`] = increment(1);
      updatePayload[`dailyLikes.${dayKey}`] = increment(1);
      updatePayload[`weeklyLikes.${weekKey}`] = increment(1);
      break;
    }
    case 'unlike': {
      break;
    }
    case 'favorite': {
      updatePayload.favorites = increment(1);
      updatePayload[`monthlyEngagement.${monthKey}`] = increment(1);
      break;
    }
    case 'unfavorite': {
      break;
    }
    case 'repost': {
      updatePayload.reposts = increment(1);
      updatePayload[`monthlyEngagement.${monthKey}`] = increment(1);
      break;
    }
    case 'unrepost': {
      break;
    }
    case 'comment': {
      updatePayload.comments = increment(1);
      updatePayload[`monthlyEngagement.${monthKey}`] = increment(1);
      break;
    }
    case 'share': {
      updatePayload.shares = increment(1);
      updatePayload[`monthlyEngagement.${monthKey}`] = increment(1);
      if (cleanAu) updatePayload[`auShares.${cleanAu}`] = increment(1);
      break;
    }
    case 'follow': {
      updatePayload.followers7d = increment(1);
      updatePayload.followers30d = increment(1);
      updatePayload[`monthlyEngagement.${monthKey}`] = increment(1);
      break;
    }
    case 'unfollow': {
      break;
    }
  }

  if (Object.keys(updatePayload).length <= 1) return;

  const ref = doc(db, 'writer_stats', authorId);
  const initialDocPayload = () =>
    buildInitialStatsDocument(authorId, input.event, {
      country,
      device,
      hourKey,
      weekdayKey,
      monthKey,
      dayKey,
      weekKey,
      auId: cleanAu,
      readMinutesDelta: input.readMinutesDelta,
    });
  try {
    await updateDoc(ref, updatePayload);
    invalidateWriterStatsCache(authorId);
  } catch (error) {
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code: unknown }).code)
        : '';
    if (code === 'not-found' || code === 'permission-denied') {
      try {
        const existingSnap = await getDoc(ref).catch(() => null);
        if (existingSnap && !existingSnap.exists()) {
          await setDoc(ref, initialDocPayload());
          invalidateWriterStatsCache(authorId);
        }
      } catch {
        // Non-blocking telemetry
      }
    }
  }
}

function buildInitialStatsDocument(
  authorId: string,
  event: StoryAnalyticsEventType,
  meta: {
    country: string;
    device: 'mobile' | 'desktop';
    hourKey: string;
    weekdayKey: string;
    monthKey: string;
    dayKey: string;
    weekKey: string;
    auId: string;
    readMinutesDelta?: number;
  }
): Record<string, unknown> {
  return stripUndefinedDeep({
    userId: authorId,
    visibility: 'public',
    sectionPrivacy: { ...DEFAULT_STATS_PRIVACY },
    views: event === 'view' ? 1 : 0,
    reads: event === 'read_progress' ? 1 : 0,
    completedReads: event === 'complete' ? 1 : 0,
    readTimeTotalMinutes:
      event === 'read_progress' ? Math.max(1, Math.min(10, Math.round(meta.readMinutesDelta || 1))) : 0,
    likes: event === 'like' ? 1 : 0,
    favorites: event === 'favorite' ? 1 : 0,
    reposts: event === 'repost' ? 1 : 0,
    comments: event === 'comment' ? 1 : 0,
    shares: event === 'share' ? 1 : 0,
    returningReaders: 0,
    totalUniqueReaders: event === 'view' ? 1 : 0,
    followers7d: event === 'follow' ? 1 : 0,
    followers30d: event === 'follow' ? 1 : 0,
    viewsThisWeek: event === 'view' ? 1 : 0,
    readsThisMonth: event === 'read_progress' ? 1 : 0,
    countryBuckets: event === 'view' ? { [meta.country]: 1 } : {},
    deviceBuckets: event === 'view' ? { [meta.device]: 1 } : {},
    hourlyBuckets: event === 'view' ? { [meta.hourKey]: 1 } : {},
    weekdayBuckets: event === 'view' ? { [meta.weekdayKey]: 1 } : {},
    monthlyViews: event === 'view' ? { [meta.monthKey]: 1 } : {},
    monthlyReads: event === 'read_progress' ? { [meta.monthKey]: 1 } : {},
    monthlyEngagement:
      event === 'like' ||
      event === 'favorite' ||
      event === 'repost' ||
      event === 'comment' ||
      event === 'share' ||
      event === 'follow'
        ? { [meta.monthKey]: 1 }
        : {},
    dailyViews: event === 'view' ? { [meta.dayKey]: 1 } : {},
    dailyReads: event === 'read_progress' ? { [meta.dayKey]: 1 } : {},
    dailyLikes: event === 'like' ? { [meta.dayKey]: 1 } : {},
    weeklyViews: event === 'view' ? { [meta.weekKey]: 1 } : {},
    weeklyReads: event === 'read_progress' ? { [meta.weekKey]: 1 } : {},
    weeklyLikes: event === 'like' ? { [meta.weekKey]: 1 } : {},
    auReads: event === 'view' && meta.auId ? { [meta.auId]: 1 } : {},
    auShares: event === 'share' && meta.auId ? { [meta.auId]: 1 } : {},
    auCompletions: event === 'complete' && meta.auId ? { [meta.auId]: 1 } : {},
    publishedAusCount: 0,
    totalChaptersCount: 0,
    eventParticipation: 0,
    featuredAuthor: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

export async function saveWriterStatsPrivacy(
  userId: string,
  sectionPrivacyInput: StatsPrivacySettings
): Promise<StatsPrivacySettings> {
  const clean = cleanId(userId);
  const cleaned = sanitizeStatsPrivacyPayload(sectionPrivacyInput);
  const ref = doc(db, 'writer_stats', clean);

  try {
    const existingSnap = await getDoc(ref);
    if (!existingSnap.exists()) {
      await setDoc(ref, {
        ...emptyWriterStats(clean),
        visibility: cleaned.overall,
        sectionPrivacy: cleaned,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        visibility: cleaned.overall,
        sectionPrivacy: cleaned,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `writer_stats/${clean}`);
  }
  invalidateWriterStatsCache(clean);
  return cleaned;
}

export async function syncAuthorBaselineToWriterStats(
  userId: string,
  authorAus: PublishedAuRecord[]
): Promise<void> {
  const clean = cleanId(userId);
  const publicAus = authorAus.filter((a) => !a.isDraft && !a.archived);
  const totalChaptersCount = publicAus.reduce(
    (sum, a) => sum + Math.max(1, a.chapterCount || 1),
    0
  );
  const featuredAuthor = publicAus.some((a) => a.featured);
  const mostPop = publicAus
    .slice()
    .sort((a, b) => (b.viewsCount + b.likesCount * 2) - (a.viewsCount + a.likesCount * 2))[0];
  const mostShared = publicAus
    .slice()
    .sort((a, b) => (b.sharesCount || 0) - (a.sharesCount || 0))[0];

  const payload = stripUndefinedDeep({
    publishedAusCount: publicAus.length,
    totalChaptersCount,
    featuredAuthor,
    popularAuId: mostPop?.id,
    popularAuTitle: mostPop?.title?.slice(0, 140),
    mostSharedAuId: mostShared && (mostShared.sharesCount || 0) > 0 ? mostShared.id : undefined,
    mostSharedAuTitle:
      mostShared && (mostShared.sharesCount || 0) > 0 ? mostShared.title.slice(0, 140) : undefined,
    updatedAt: serverTimestamp(),
  });

  const ref = doc(db, 'writer_stats', clean);
  try {
    const existingSnap = await getDoc(ref);
    if (!existingSnap.exists()) {
      await setDoc(ref, {
        ...emptyWriterStats(clean),
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, payload);
    }
  } catch {
    // Non-blocking telemetry baseline sync
  }
  invalidateWriterStatsCache(clean);
}

function formatRecentSixMonths(): { month: string; label: string }[] {
  const out: { month: string; label: string }[] = [];
  const now = new Date();
  for (let offset = 5; offset >= 0; offset--) {
    const d = new Date(now.getFullYear(), now.getMonth() - offset, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const label = d.toLocaleDateString('en-US', { month: 'short' });
    out.push({ month: key, label });
  }
  return out;
}

export function canViewerSeeStatsSection(input: {
  privacy: StatsPrivacySettings;
  section: keyof Omit<StatsPrivacySettings, 'overall'>;
  isOwnProfile: boolean;
  isStaff: boolean;
  isFollower: boolean;
}): boolean {
  if (input.isOwnProfile || input.isStaff) return true;
  const overall = input.privacy.overall;
  const specific = input.privacy[input.section] || overall;
  // Most restrictive between overall and specific wins when overall is private
  const effective: WriterStatsPrivacyLevel =
    overall === 'private'
      ? 'private'
      : overall === 'followers' && specific === 'public'
        ? 'followers'
        : specific;

  if (effective === 'private') return false;
  if (effective === 'followers') return input.isFollower;
  return true;
}

export function computeWriterStatistics(input: {
  targetUid: string;
  targetProfile: PublicProfileRecord | null;
  statsDoc: WriterStatsRecord | null;
  allPublishedAus: PublishedAuRecord[];
  allPublicProfiles: Record<string, PublicProfileRecord>;
  followersCount: number;
  followingCount: number;
  ownerStudioProjects?: Project[];
  isOwnProfile: boolean;
}): ComputedWriterStatistics {
  const { targetUid, targetProfile, statsDoc, allPublishedAus, allPublicProfiles } = input;

  const authorAusAll = allPublishedAus.filter((au) => au.authorId === targetUid);
  const publishedLiveAus = authorAusAll.filter(
    (au) => !au.isDraft && !au.archived && au.moderationStatus !== 'removed'
  );
  const onlineDraftAus = authorAusAll.filter((au) => au.isDraft);

  // Sum baseline engagement directly from published AUs so existing stories are reflected immediately
  let auViews = 0;
  let auLikes = 0;
  let auFavorites = 0;
  let auReposts = 0;
  let auComments = 0;
  let auShares = 0;
  let auReadingTimeSum = 0;
  let totalChaptersFromAus = 0;

  for (const au of publishedLiveAus) {
    auViews += au.viewsCount || 0;
    auLikes += au.likesCount || 0;
    auFavorites += au.favoritesCount || 0;
    auReposts += au.repostsCount || 0;
    auComments += au.commentsCount || 0;
    auShares += au.sharesCount || 0;
    auReadingTimeSum += au.readingTimeMinutes || 1;
    totalChaptersFromAus += Math.max(1, au.chapterCount || 1);
  }

  const totalViews = Math.max(auViews, statsDoc?.views || 0);
  const totalLikes = Math.max(auLikes, statsDoc?.likes || 0);
  const totalFavorites = Math.max(auFavorites, statsDoc?.favorites || 0);
  const totalReposts = Math.max(auReposts, statsDoc?.reposts || 0);
  const totalComments = Math.max(auComments, statsDoc?.comments || 0);
  const totalShares = Math.max(auShares, statsDoc?.shares || 0);
  const totalPublishedAUs = publishedLiveAus.length;
  const totalChapters = Math.max(totalChaptersFromAus, statsDoc?.totalChaptersCount || 0);

  // Real tracked reads only (never fabricated from view percentages)
  const auCompletedReads = publishedLiveAus.reduce(
    (sum, a) => sum + Math.max(0, a.completedReadsCount || 0),
    0
  );
  const totalReads = Math.max(statsDoc?.reads || 0, statsDoc?.completedReads || 0, auCompletedReads);

  // Draft count (strictly owner-only)
  let draftCount = 0;
  if (input.isOwnProfile) {
    const publishedProjectIds = new Set(publishedLiveAus.map((a) => a.projectId));
    const studioUnpublished = (input.ownerStudioProjects || []).filter(
      (p) => !p.isArchived && !publishedProjectIds.has(p.id)
    ).length;
    draftCount = onlineDraftAus.length + studioUnpublished;
  }

  // Average Read Time
  const avgEstimatedPerAu =
    publishedLiveAus.length > 0 ? auReadingTimeSum / publishedLiveAus.length : 0;
  const avgReadTimeMinutes =
    statsDoc && statsDoc.reads > 0 && statsDoc.readTimeTotalMinutes > 0
      ? Number((statsDoc.readTimeTotalMinutes / statsDoc.reads).toFixed(1))
      : Number(avgEstimatedPerAu.toFixed(1));

  // Real Completion Rate from tracked completions vs reads
  const trackedCompletions = Math.max(statsDoc?.completedReads || 0, auCompletedReads);
  const completionRate =
    totalReads > 0 && trackedCompletions > 0
      ? Math.min(100, Math.round((trackedCompletions / Math.max(1, totalReads)) * 100))
      : 0;

  const chapDivisor = Math.max(1, totalChapters);
  const avgLikesPerChapter = totalChapters > 0 ? Number((totalLikes / chapDivisor).toFixed(1)) : 0;
  const avgCommentsPerChapter = totalChapters > 0 ? Number((totalComments / chapDivisor).toFixed(1)) : 0;

  const sortedPopular = publishedLiveAus
    .slice()
    .sort((a, b) => (b.viewsCount + b.likesCount * 3) - (a.viewsCount + a.likesCount * 3));
  const topAu = sortedPopular[0];
  const mostPopularChapter = topAu
    ? { id: topAu.id, title: topAu.title, views: topAu.viewsCount || 0, likes: topAu.likesCount || 0 }
    : { title: 'No chapters yet', views: 0, likes: 0 };

  const sortedShared = publishedLiveAus
    .slice()
    .sort((a, b) => (b.sharesCount || 0) - (a.sharesCount || 0));
  const topShared = sortedShared[0];
  const mostSharedChapter =
    topShared && (topShared.sharesCount || 0) > 0
      ? { id: topShared.id, title: topShared.title, shares: topShared.sharesCount || 0 }
      : topAu
        ? { id: topAu.id, title: topAu.title, shares: topAu.sharesCount || 0 }
        : { title: 'No shares recorded yet', shares: 0 };

  const readerReturnRate =
    statsDoc && statsDoc.totalUniqueReaders > 0
      ? Math.min(100, Math.round((statsDoc.returningReaders / statsDoc.totalUniqueReaders) * 100))
      : 0;

  // Audience: Top Countries
  const rawCountries = statsDoc?.countryBuckets || {};
  const countryEntries = Object.entries(rawCountries)
    .filter(([, cnt]) => cnt > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);
  const countryTotal = Math.max(1, countryEntries.reduce((s, [, c]) => s + c, 0));
  const topCountries = countryEntries.map(([country, count]) => ({
    country,
    count,
    pct: Math.round((count / countryTotal) * 100),
  }));

  // Devices
  const mobileCount = statsDoc?.deviceBuckets?.mobile || 0;
  const desktopCount = statsDoc?.deviceBuckets?.desktop || 0;
  const devTotal = mobileCount + desktopCount;
  const mobilePct = devTotal > 0 ? Math.round((mobileCount / devTotal) * 100) : 0;
  const desktopPct = devTotal > 0 ? 100 - mobilePct : 0;

  // Peak Reading Hours (compact 24h)
  const peakReadingHours = Array.from({ length: 24 }, (_, hour) => {
    const key = `h${String(hour).padStart(2, '0')}`;
    const label =
      hour === 0 ? '12a' : hour < 12 ? `${hour}a` : hour === 12 ? '12p' : `${hour - 12}p`;
    return {
      hour,
      label,
      count: statsDoc?.hourlyBuckets?.[key] || 0,
    };
  });
  const bestHour = peakReadingHours.reduce(
    (best, cur) => (cur.count > best.count ? cur : best),
    peakReadingHours[0]
  );
  const peakHourSummary =
    bestHour && bestHour.count > 0
      ? `${bestHour.label} – ${
          bestHour.hour + 1 === 24
            ? '12a'
            : bestHour.hour + 1 < 12
              ? `${bestHour.hour + 1}a`
              : bestHour.hour + 1 === 12
                ? '12p'
                : `${bestHour.hour + 1 - 12}p`
        }`
      : 'Collecting data';

  const weekdayOrder = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const weekdayActivity = weekdayOrder.map((day) => ({
    day,
    count: statsDoc?.weekdayBuckets?.[day] || 0,
  }));
  const topDay = weekdayActivity.reduce(
    (best, cur) => (cur.count > best.count ? cur : best),
    weekdayActivity[0]
  );
  const mostActiveDay = topDay && topDay.count > 0 ? topDay.day : 'Collecting data';

  // Growth
  const newFollowers7d = statsDoc?.followers7d || 0;
  const newFollowers30d = Math.max(newFollowers7d, statsDoc?.followers30d || 0);
  const viewsThisWeek = statsDoc?.viewsThisWeek || 0;
  const readsThisMonth = statsDoc?.readsThisMonth || 0;
  const totalInteractions = totalLikes + totalFavorites + totalReposts + totalComments + totalShares;
  const engagementRate =
    totalViews > 0 ? Number(((totalInteractions / totalViews) * 100).toFixed(1)) : 0;

  // Monthly Growth Series (last 6 months, seeding current month with baseline totals if needed)
  const months = formatRecentSixMonths();
  const currentMonthKey = months[months.length - 1]?.month;
  const monthlySeries = months.map(({ month, label }) => {
    const recViews = statsDoc?.monthlyViews?.[month] || 0;
    const recReads = statsDoc?.monthlyReads?.[month] || 0;
    const recEng = statsDoc?.monthlyEngagement?.[month] || 0;
    if (month === currentMonthKey && recViews === 0 && totalViews > 0) {
      return {
        month,
        label,
        views: totalViews,
        reads: totalReads,
        engagement: totalInteractions,
      };
    }
    return {
      month,
      label,
      views: recViews,
      reads: recReads,
      engagement: recEng,
    };
  });

  // Community Rank calculation across all active creators
  const scoresByAuthor = new Map<string, number>();
  for (const uid of Object.keys(allPublicProfiles)) {
    scoresByAuthor.set(uid, (allPublicProfiles[uid]?.followersCount || 0) * 8);
  }
  if (!scoresByAuthor.has(targetUid)) {
    scoresByAuthor.set(targetUid, input.followersCount * 8);
  }
  for (const au of allPublishedAus) {
    if (au.isDraft || au.archived) continue;
    const prev = scoresByAuthor.get(au.authorId) || 0;
    const delta =
      40 +
      (au.viewsCount || 0) +
      (au.likesCount || 0) * 4 +
      (au.favoritesCount || 0) * 5 +
      (au.repostsCount || 0) * 4 +
      (au.commentsCount || 0) * 3;
    scoresByAuthor.set(au.authorId, prev + delta);
  }
  const rankedScores = Array.from(scoresByAuthor.entries()).sort((a, b) => b[1] - a[1]);
  const communityTotalCreators = Math.max(1, rankedScores.length);
  const rankIdx = rankedScores.findIndex(([uid]) => uid === targetUid);
  const communityRank = rankIdx >= 0 ? rankIdx + 1 : communityTotalCreators;
  const communityPercentile = Math.max(
    1,
    Math.round((communityRank / communityTotalCreators) * 100)
  );

  // Achievements
  const featuredAuthorStatus =
    Boolean(statsDoc?.featuredAuthor) || publishedLiveAus.some((a) => a.featured);
  const verifiedStatus = Boolean(targetProfile?.verifiedCreator);

  const achievementBadges = [
    {
      id: 'first_au',
      label: 'Published Author',
      detail: `${totalPublishedAUs}/1 published AU`,
      earned: totalPublishedAUs >= 1,
      progressPct: Math.min(100, totalPublishedAUs * 100),
    },
    {
      id: 'prolific',
      label: 'Prolific Storyteller',
      detail: `${Math.min(5, totalPublishedAUs)}/5 published AUs`,
      earned: totalPublishedAUs >= 5,
      progressPct: Math.min(100, Math.round((totalPublishedAUs / 5) * 100)),
    },
    {
      id: 'loved',
      label: 'Reader Favorite',
      detail: `${totalLikes}/10 likes received`,
      earned: totalLikes >= 10 || totalFavorites >= 5,
      progressPct: Math.min(100, Math.round((totalLikes / 10) * 100)),
    },
    {
      id: 'views',
      label: 'Rising Readership',
      detail: `${totalViews}/100 story views`,
      earned: totalViews >= 100,
      progressPct: Math.min(100, Math.round((totalViews / 100) * 100)),
    },
    {
      id: 'community',
      label: 'Community Builder',
      detail: `${input.followersCount}/5 followers`,
      earned: input.followersCount >= 5,
      progressPct: Math.min(100, Math.round((input.followersCount / 5) * 100)),
    },
    {
      id: 'verified',
      label: 'Verified Creator',
      detail: verifiedStatus ? 'Verified AUVERSE Creator' : 'Apply via profile verification',
      earned: verifiedStatus,
      progressPct: verifiedStatus ? 100 : 0,
    },
    ...(featuredAuthorStatus
      ? [
          {
            id: 'featured',
            label: 'Featured Author',
            detail: 'Selected in Explore Featured Spotlight',
            earned: true,
            progressPct: 100,
          },
        ]
      : []),
    ...(isStaffRole(targetProfile?.role) || targetProfile?.verifiedAdminBadge
      ? [
          {
            id: 'staff',
            label: 'AUVERSE Staff',
            detail: targetProfile?.staffRoleTitle || 'Platform Governance',
            earned: true,
            progressPct: 100,
          },
        ]
      : []),
  ];

  return {
    totalViews,
    totalReads,
    totalLikes,
    totalFavorites,
    totalReposts,
    totalComments,
    followers: input.followersCount,
    following: input.followingCount,
    totalPublishedAUs,
    totalChapters,
    draftCount,
    avgReadTimeMinutes,
    completionRate,
    avgLikesPerChapter,
    avgCommentsPerChapter,
    mostPopularChapter,
    mostSharedChapter,
    readerReturnRate,
    topCountries,
    devices: {
      mobile: mobileCount,
      desktop: desktopCount,
      mobilePct,
      desktopPct,
    },
    peakReadingHours,
    peakHourSummary,
    weekdayActivity,
    mostActiveDay,
    newFollowers7d,
    newFollowers30d,
    viewsThisWeek,
    readsThisMonth,
    engagementRate,
    monthlySeries,
    verifiedStatus,
    achievementBadges,
    eventParticipation: statsDoc?.eventParticipation || (featuredAuthorStatus ? 1 : 0),
    communityRank,
    communityTotalCreators,
    communityPercentile,
    featuredAuthorStatus,
  };
}
