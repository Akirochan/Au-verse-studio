import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Award,
  BadgeCheck,
  BarChart3,
  BookOpen,
  Calendar,
  Clock,
  Eye,
  FileEdit,
  Flame,
  Globe,
  Heart,
  Layers,
  Lock,
  MessageSquare,
  Monitor,
  Repeat2,
  Share2,
  Shield,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Star,
  TrendingUp,
  Trophy,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { PublishedAuRecord } from '../lib/firestoreSync';
import { getFriendlyProfileErrorMessage, updateMyProfile } from '../lib/moderationSync';
import {
  computeEffectiveStreak,
  formatDurationMinutes,
  subscribeActivityStats,
} from '../lib/leaderboardSync';
import {
  canViewerSeeStatsSection,
  computeWriterStatistics,
  saveWriterStatsPrivacy,
  subscribeWriterStats,
} from '../lib/writerStatsSync';
import { useStudioStore } from '../store/useStudioStore';
import {
  DEFAULT_STATS_PRIVACY,
  PublicProfileRecord,
  StatsPrivacySettings,
  UserActivityStatsRecord,
  WriterStatsPrivacyLevel,
  WriterStatsRecord,
} from '../types/moderation';

type MonthlyMetricKey = 'views' | 'reads' | 'engagement';

const PRIVACY_LABELS: { value: WriterStatsPrivacyLevel; label: string }[] = [
  { value: 'public', label: 'Public' },
  { value: 'followers', label: 'Followers Only' },
  { value: 'private', label: 'Private' },
];

const SECTION_PRIVACY_ROWS: {
  key: keyof Omit<StatsPrivacySettings, 'overall'>;
  label: string;
}[] = [
  { key: 'general', label: 'General Metrics' },
  { key: 'readingAnalytics', label: 'Reading Analytics' },
  { key: 'audience', label: 'Audience Breakdown' },
  { key: 'growth', label: 'Growth & Charts' },
  { key: 'achievements', label: 'Achievements & Rank' },
];

function formatCompact(num: number): string {
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M`;
  if (num >= 10_000) return `${(num / 1_000).toFixed(1)}K`;
  return num.toLocaleString();
}

function LockedSectionCard({
  title,
  requiresFollower,
}: {
  title: string;
  requiresFollower: boolean;
}) {
  return (
    <div className="p-4 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.02] flex items-center justify-between gap-3">
      <div className="flex items-center gap-2.5 min-w-0">
        <Lock className="w-4 h-4 text-slate-400 shrink-0" />
        <div className="min-w-0">
          <div className="text-xs font-bold text-slate-800 dark:text-slate-200">{title}</div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400">
            {requiresFollower
              ? 'Visible to followers only. Follow this creator to unlock.'
              : 'This creator has set this statistics section to private.'}
          </div>
        </div>
      </div>
    </div>
  );
}

export function WriterStatisticsTab({
  authUserUid,
  targetUid,
  targetProfile,
  allPublishedAus,
  allPublicProfiles,
  followersCount,
  followingCount,
  isOwnProfile,
  isStaff,
  isFollower,
  onOpenAu,
  onPrivacyUpdated,
}: {
  authUserUid: string;
  targetUid: string;
  targetProfile: PublicProfileRecord | null;
  allPublishedAus: PublishedAuRecord[];
  allPublicProfiles: Record<string, PublicProfileRecord>;
  followersCount: number;
  followingCount: number;
  isOwnProfile: boolean;
  isStaff: boolean;
  isFollower: boolean;
  onOpenAu: (au: PublishedAuRecord) => void;
  onPrivacyUpdated?: (updatedProfile?: PublicProfileRecord | null) => void;
}) {
  const { projects, pushToast } = useStudioStore();
  const [statsDoc, setStatsDoc] = useState<WriterStatsRecord | null>(null);
  const [activityStats, setActivityStats] = useState<UserActivityStatsRecord | null>(null);
  const [permissionBlocked, setPermissionBlocked] = useState(false);
  const [privacyDraft, setPrivacyDraft] = useState<StatsPrivacySettings>(() => ({
    ...DEFAULT_STATS_PRIVACY,
    ...(targetProfile?.statsPrivacy || {}),
  }));
  const [showSectionPrivacy, setShowSectionPrivacy] = useState(false);
  const [savingPrivacy, setSavingPrivacy] = useState(false);
  const [chartMetric, setChartMetric] = useState<MonthlyMetricKey>('views');
  const [hoveredMonthIdx, setHoveredMonthIdx] = useState<number | null>(null);

  useEffect(() => {
    setPrivacyDraft({
      ...DEFAULT_STATS_PRIVACY,
      ...(statsDoc?.sectionPrivacy || targetProfile?.statsPrivacy || {}),
    });
  }, [statsDoc?.sectionPrivacy, targetProfile?.statsPrivacy]);

  // Pre-check profile privacy hint so unauthorized viewers don't attach failing listeners
  const profileOverallHint: WriterStatsPrivacyLevel =
    targetProfile?.statsPrivacy?.overall || 'public';
  const preAllowed =
    isOwnProfile ||
    isStaff ||
    profileOverallHint === 'public' ||
    (profileOverallHint === 'followers' && isFollower);

  useEffect(() => {
    if (!targetUid || !preAllowed) {
      setStatsDoc(null);
      setActivityStats(null);
      setPermissionBlocked(!preAllowed);
      return;
    }
    setPermissionBlocked(false);
    const unsub = subscribeWriterStats(
      targetUid,
      (record) => {
        setStatsDoc(record);
        setPermissionBlocked(false);
      },
      () => {
        setPermissionBlocked(true);
      }
    );
    const unsubActivity = subscribeActivityStats(targetUid, setActivityStats);
    return () => {
      unsub();
      unsubActivity();
    };
  }, [targetUid, preAllowed]);

  const effectivePrivacy: StatsPrivacySettings = useMemo(
    () => ({
      ...DEFAULT_STATS_PRIVACY,
      ...(statsDoc?.sectionPrivacy || targetProfile?.statsPrivacy || {}),
    }),
    [statsDoc?.sectionPrivacy, targetProfile?.statsPrivacy]
  );

  const stats = useMemo(
    () =>
      computeWriterStatistics({
        targetUid,
        targetProfile,
        statsDoc,
        allPublishedAus,
        allPublicProfiles,
        followersCount,
        followingCount,
        ownerStudioProjects: isOwnProfile ? projects : undefined,
        isOwnProfile,
      }),
    [
      targetUid,
      targetProfile,
      statsDoc,
      allPublishedAus,
      allPublicProfiles,
      followersCount,
      followingCount,
      isOwnProfile,
      projects,
    ]
  );

  const canSeeGeneral = canViewerSeeStatsSection({
    privacy: effectivePrivacy,
    section: 'general',
    isOwnProfile,
    isStaff,
    isFollower,
  });
  const canSeeReading = canViewerSeeStatsSection({
    privacy: effectivePrivacy,
    section: 'readingAnalytics',
    isOwnProfile,
    isStaff,
    isFollower,
  });
  const canSeeAudience = canViewerSeeStatsSection({
    privacy: effectivePrivacy,
    section: 'audience',
    isOwnProfile,
    isStaff,
    isFollower,
  });
  const canSeeGrowth = canViewerSeeStatsSection({
    privacy: effectivePrivacy,
    section: 'growth',
    isOwnProfile,
    isStaff,
    isFollower,
  });
  const canSeeAchievements = canViewerSeeStatsSection({
    privacy: effectivePrivacy,
    section: 'achievements',
    isOwnProfile,
    isStaff,
    isFollower,
  });

  const handleSavePrivacy = async (next: StatsPrivacySettings) => {
    if (!isOwnProfile || !authUserUid) return;
    const prevDraft = privacyDraft;
    setPrivacyDraft(next);
    setSavingPrivacy(true);
    try {
      const [cleaned] = await Promise.all([
        saveWriterStatsPrivacy(authUserUid, next),
        updateMyProfile(authUserUid, { statsPrivacy: next }),
      ]);
      setPrivacyDraft(cleaned);
      onPrivacyUpdated?.(
        targetProfile
          ? {
              ...targetProfile,
              statsPrivacy: cleaned,
            }
          : undefined
      );
      pushToast({
        type: 'success',
        title: 'Statistics privacy updated',
        message: `Overall visibility is now "${
          PRIVACY_LABELS.find((p) => p.value === cleaned.overall)?.label || cleaned.overall
        }".`,
      });
    } catch (err) {
      setPrivacyDraft(prevDraft);
      pushToast({
        type: 'error',
        title: 'Could not save statistics privacy',
        message: getFriendlyProfileErrorMessage(err),
      });
    } finally {
      setSavingPrivacy(false);
    }
  };

  const handleOpenAuById = (id?: string) => {
    if (!id) return;
    const match = allPublishedAus.find((a) => a.id === id);
    if (match) onOpenAu(match);
  };

  if (permissionBlocked && !isOwnProfile && !isStaff) {
    return (
      <div className="py-12 px-4 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.02] text-center space-y-2.5">
        <Lock className="w-8 h-8 text-slate-400 mx-auto" />
        <div className="text-sm font-bold text-slate-900 dark:text-white">
          Writer Statistics Are{' '}
          {effectivePrivacy.overall === 'followers' ? 'Followers Only' : 'Private'}
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
          {effectivePrivacy.overall === 'followers'
            ? 'Follow this creator to view their public reading analytics, audience trends, and milestones.'
            : 'This writer has chosen to keep their creator statistics private.'}
        </p>
      </div>
    );
  }

  // Monthly SVG dual Bar + Line Chart geometry
  const chartValues = stats.monthlySeries.map((m) => m[chartMetric]);
  const chartMax = Math.max(4, ...chartValues);
  const svgW = 540;
  const svgH = 165;
  const padX = 28;
  const padTop = 18;
  const padBottom = 26;
  const plotW = svgW - padX * 2;
  const plotH = svgH - padTop - padBottom;

  const linePoints = stats.monthlySeries
    .map((m, i) => {
      const x =
        padX +
        (stats.monthlySeries.length > 1
          ? (i / (stats.monthlySeries.length - 1)) * plotW
          : plotW / 2);
      const val = m[chartMetric];
      const y = padTop + plotH - (val / chartMax) * plotH;
      return `${x},${y}`;
    })
    .join(' ');

  const peakHourlyMax = Math.max(1, ...stats.peakReadingHours.map((h) => h.count));
  const weekdayMax = Math.max(1, ...stats.weekdayActivity.map((d) => d.count));

  const generalCards = [
    { label: 'Total Views', value: formatCompact(stats.totalViews), icon: Eye, tone: 'text-sky-500 dark:text-sky-400' },
    { label: 'Total Reads', value: formatCompact(stats.totalReads), icon: BookOpen, tone: 'text-indigo-500 dark:text-indigo-400' },
    { label: 'Total Likes', value: formatCompact(stats.totalLikes), icon: Heart, tone: 'text-rose-500 dark:text-rose-400' },
    { label: 'Total Favorites', value: formatCompact(stats.totalFavorites), icon: Star, tone: 'text-amber-500 dark:text-amber-400' },
    { label: 'Total Reposts', value: formatCompact(stats.totalReposts), icon: Repeat2, tone: 'text-emerald-500 dark:text-emerald-400' },
    { label: 'Total Comments', value: formatCompact(stats.totalComments), icon: MessageSquare, tone: 'text-cyan-500 dark:text-cyan-400' },
    { label: 'Followers', value: formatCompact(stats.followers), icon: Users, tone: 'text-violet-500 dark:text-violet-400' },
    { label: 'Following', value: formatCompact(stats.following), icon: UserCheck, tone: 'text-slate-500 dark:text-slate-300' },
    { label: 'Published AUs', value: formatCompact(stats.totalPublishedAUs), icon: Sparkles, tone: 'text-sky-500 dark:text-sky-400' },
    { label: 'Total Chapters', value: formatCompact(stats.totalChapters), icon: Layers, tone: 'text-teal-500 dark:text-teal-400' },
    { label: 'Reading Time', value: formatDurationMinutes(activityStats?.readingTimeMinutes || 0), icon: BookOpen, tone: 'text-emerald-500 dark:text-emerald-400' },
    { label: 'Writing Time', value: formatDurationMinutes(activityStats?.writingTimeMinutes || 0), icon: Clock, tone: 'text-sky-500 dark:text-sky-400' },
    { label: 'Total Screen Time', value: formatDurationMinutes(activityStats?.screenTimeMinutes || 0), icon: Monitor, tone: 'text-indigo-500 dark:text-indigo-400' },
    {
      label: 'Daily · Best Streak',
      value: `${computeEffectiveStreak(activityStats)}d · Best ${activityStats?.longestStreak || 0}d`,
      icon: Flame,
      tone: 'text-amber-500 dark:text-amber-400',
    },
  ];

  return (
    <div className="space-y-5 text-xs">
      {/* Header + Owner Privacy Controls */}
      <div className="p-4 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-white/[0.03] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <div className="text-sm font-bold font-display text-slate-900 dark:text-white flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-sky-500 dark:text-sky-400" />
              <span>Writer Statistics</span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Live creator analytics cached for fast loading & automatic interaction tracking.
            </p>
          </div>

          {isOwnProfile && (
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#0D162B] p-0.5">
                {PRIVACY_LABELS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    disabled={savingPrivacy}
                    onClick={() =>
                      handleSavePrivacy({
                        ...privacyDraft,
                        overall: opt.value,
                      })
                    }
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                      privacyDraft.overall === opt.value
                        ? 'bg-sky-500 text-slate-950'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setShowSectionPrivacy((v) => !v)}
                className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-semibold flex items-center gap-1.5 transition-colors ${
                  showSectionPrivacy
                    ? 'border-sky-500 bg-sky-500/15 text-sky-600 dark:text-sky-300'
                    : 'border-slate-200 dark:border-white/15 text-slate-600 dark:text-slate-300 hover:border-sky-400'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                Granular Privacy
              </button>
            </div>
          )}
        </div>

        {isOwnProfile && showSectionPrivacy && (
          <div className="pt-3 border-t border-slate-200 dark:border-white/10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {SECTION_PRIVACY_ROWS.map((row) => (
              <div
                key={row.key}
                className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-white dark:bg-[#0D162B] border border-slate-200 dark:border-white/10"
              >
                <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                  {row.label}
                </span>
                <select
                  disabled={savingPrivacy}
                  value={privacyDraft[row.key]}
                  onChange={(e) =>
                    handleSavePrivacy({
                      ...privacyDraft,
                      [row.key]: e.target.value as WriterStatsPrivacyLevel,
                    })
                  }
                  className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-[11px] font-medium outline-none"
                >
                  {PRIVACY_LABELS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* SECTION 1: GENERAL */}
      {canSeeGeneral ? (
        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-sky-400" />
              General Overview
            </h3>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
            {generalCards.map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.label}
                  className="p-3 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.025] flex items-start justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {card.label}
                    </div>
                    <div className="text-base font-bold font-mono-nums text-slate-900 dark:text-white mt-0.5">
                      {card.value}
                    </div>
                  </div>
                  <Icon className={`w-4 h-4 shrink-0 mt-0.5 ${card.tone}`} />
                </div>
              );
            })}

            {/* Private Draft Count (Strictly Owner-Only) */}
            {isOwnProfile && (
              <div className="p-3 rounded-2xl border border-amber-500/35 bg-amber-500/[0.07] flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[11px] text-amber-700 dark:text-amber-300 font-semibold flex items-center gap-1 truncate">
                    <Lock className="w-3 h-3 shrink-0" />
                    Draft Count (Private)
                  </div>
                  <div className="text-base font-bold font-mono-nums text-slate-900 dark:text-white mt-0.5">
                    {stats.draftCount.toLocaleString()}
                  </div>
                </div>
                <FileEdit className="w-4 h-4 shrink-0 mt-0.5 text-amber-500 dark:text-amber-400" />
              </div>
            )}
          </div>
        </section>
      ) : (
        <LockedSectionCard
          title="General Overview"
          requiresFollower={effectivePrivacy.general === 'followers'}
        />
      )}

      {/* SECTION 2: READING ANALYTICS */}
      {canSeeReading ? (
        <section className="space-y-2.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <BookOpen className="w-3.5 h-3.5 text-indigo-400" />
            Reading Analytics
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            <div className="p-3.5 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.025] space-y-1">
              <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-between">
                <span>Average Read Time</span>
                <Clock className="w-3.5 h-3.5 text-sky-400" />
              </div>
              <div className="text-base font-bold font-mono-nums text-slate-900 dark:text-white">
                {stats.avgReadTimeMinutes} min
              </div>
            </div>

            <div className="p-3.5 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.025] space-y-1.5">
              <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-between">
                <span>Completion Rate</span>
                <span className="font-mono-nums font-bold text-emerald-500 dark:text-emerald-400">
                  {stats.completionRate}%
                </span>
              </div>
              <div className="h-2 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all"
                  style={{ width: `${stats.completionRate}%` }}
                />
              </div>
            </div>

            <div className="p-3.5 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.025] space-y-1">
              <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-between">
                <span>Avg Likes / Chapter</span>
                <Heart className="w-3.5 h-3.5 text-rose-400" />
              </div>
              <div className="text-base font-bold font-mono-nums text-slate-900 dark:text-white">
                {stats.avgLikesPerChapter}
              </div>
            </div>

            <div className="p-3.5 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.025] space-y-1">
              <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-between">
                <span>Avg Comments / Chapter</span>
                <MessageSquare className="w-3.5 h-3.5 text-cyan-400" />
              </div>
              <div className="text-base font-bold font-mono-nums text-slate-900 dark:text-white">
                {stats.avgCommentsPerChapter}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            <div className="p-3.5 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.025] space-y-1">
              <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-between">
                <span>Most Popular Chapter</span>
                <Flame className="w-3.5 h-3.5 text-amber-400" />
              </div>
              {stats.mostPopularChapter.id ? (
                <button
                  type="button"
                  onClick={() => handleOpenAuById(stats.mostPopularChapter.id)}
                  className="text-xs font-bold text-slate-900 dark:text-white hover:text-sky-500 dark:hover:text-sky-400 text-left line-clamp-1"
                >
                  {stats.mostPopularChapter.title}
                </button>
              ) : (
                <div className="text-xs font-semibold text-slate-500">
                  {stats.mostPopularChapter.title}
                </div>
              )}
              <div className="text-[11px] font-mono-nums text-slate-500 dark:text-slate-400">
                {stats.mostPopularChapter.views.toLocaleString()} views ·{' '}
                {stats.mostPopularChapter.likes.toLocaleString()} likes
              </div>
            </div>

            <div className="p-3.5 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.025] space-y-1">
              <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-between">
                <span>Most Shared Chapter</span>
                <Share2 className="w-3.5 h-3.5 text-sky-400" />
              </div>
              {stats.mostSharedChapter.id ? (
                <button
                  type="button"
                  onClick={() => handleOpenAuById(stats.mostSharedChapter.id)}
                  className="text-xs font-bold text-slate-900 dark:text-white hover:text-sky-500 dark:hover:text-sky-400 text-left line-clamp-1"
                >
                  {stats.mostSharedChapter.title}
                </button>
              ) : (
                <div className="text-xs font-semibold text-slate-500">
                  {stats.mostSharedChapter.title}
                </div>
              )}
              <div className="text-[11px] font-mono-nums text-slate-500 dark:text-slate-400">
                {stats.mostSharedChapter.shares.toLocaleString()} shares
              </div>
            </div>

            <div className="p-3.5 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.025] flex flex-col justify-between space-y-2">
              <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-between">
                <span>Reader Return Rate</span>
                <span className="font-mono-nums font-bold text-sky-500 dark:text-sky-400">
                  {stats.readerReturnRate}%
                </span>
              </div>
              <div className="h-2 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full bg-sky-500 transition-all"
                  style={{ width: `${stats.readerReturnRate}%` }}
                />
              </div>
              <div className="text-[10px] text-slate-400">
                Share of readers returning to continue your AUs
              </div>
            </div>
          </div>
        </section>
      ) : (
        <LockedSectionCard
          title="Reading Analytics"
          requiresFollower={effectivePrivacy.readingAnalytics === 'followers'}
        />
      )}

      {/* SECTION 3: AUDIENCE */}
      {canSeeAudience ? (
        <section className="space-y-2.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <Globe className="w-3.5 h-3.5 text-emerald-400" />
            Audience Insights
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {/* Top Countries */}
            <div className="p-4 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.025] space-y-3">
              <div className="font-bold text-slate-900 dark:text-white flex items-center justify-between">
                <span>Top Countries</span>
                <span className="text-[10px] font-normal text-slate-400">Reader Regions</span>
              </div>
              {stats.topCountries.length === 0 ? (
                <div className="py-4 text-[11px] text-slate-400 text-center">
                  Region breakdown will populate as readers open your stories.
                </div>
              ) : (
                <div className="space-y-2">
                  {stats.topCountries.map((row) => (
                    <div key={row.country} className="space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-medium text-slate-700 dark:text-slate-200">
                          {row.country}
                        </span>
                        <span className="font-mono-nums text-slate-500 dark:text-slate-400">
                          {row.pct}% ({row.count.toLocaleString()})
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-sky-500"
                          style={{ width: `${row.pct}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Devices & Most Active Day */}
            <div className="p-4 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.025] space-y-4">
              <div className="space-y-2">
                <div className="font-bold text-slate-900 dark:text-white flex items-center justify-between">
                  <span>Top Devices</span>
                  <span className="text-[10px] font-normal text-slate-400">Mobile vs Desktop</span>
                </div>
                {stats.devices.mobile + stats.devices.desktop === 0 ? (
                  <div className="text-[11px] text-slate-400">
                    Device stats appear automatically from reader sessions.
                  </div>
                ) : (
                  <>
                    <div className="h-2.5 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden flex">
                      <div
                        className="h-full bg-sky-500"
                        style={{ width: `${stats.devices.mobilePct}%` }}
                        title={`Mobile ${stats.devices.mobilePct}%`}
                      />
                      <div
                        className="h-full bg-indigo-500"
                        style={{ width: `${stats.devices.desktopPct}%` }}
                        title={`Desktop ${stats.devices.desktopPct}%`}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[11px] font-mono-nums">
                      <span className="inline-flex items-center gap-1 text-sky-600 dark:text-sky-400 font-semibold">
                        <Smartphone className="w-3.5 h-3.5" />
                        Mobile {stats.devices.mobilePct}% ({stats.devices.mobile})
                      </span>
                      <span className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-400 font-semibold">
                        <Monitor className="w-3.5 h-3.5" />
                        Desktop {stats.devices.desktopPct}% ({stats.devices.desktop})
                      </span>
                    </div>
                  </>
                )}
              </div>

              <div className="pt-3 border-t border-slate-200 dark:border-white/10 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-amber-400" />
                    Most Active Day
                  </span>
                  <span className="font-bold text-amber-600 dark:text-amber-300">
                    {stats.mostActiveDay}
                  </span>
                </div>
                <div className="grid grid-cols-7 gap-1.5 items-end h-14 pt-1">
                  {stats.weekdayActivity.map((d) => {
                    const hPct = Math.max(10, Math.round((d.count / weekdayMax) * 100));
                    const isBest = d.day === stats.mostActiveDay && d.count > 0;
                    return (
                      <div key={d.day} className="flex flex-col items-center gap-1 h-full justify-end">
                        <div className="w-full flex-1 flex items-end">
                          <div
                            className={`w-full rounded-t-md transition-all ${
                              isBest
                                ? 'bg-amber-400'
                                : d.count > 0
                                  ? 'bg-sky-500/65'
                                  : 'bg-slate-200 dark:bg-white/10'
                            }`}
                            style={{ height: `${hPct}%` }}
                            title={`${d.day}: ${d.count} views`}
                          />
                        </div>
                        <span className="text-[10px] font-mono-nums text-slate-400">{d.day}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Peak Reading Hours Bar Chart */}
          <div className="p-4 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.025] space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold text-slate-900 dark:text-white">Peak Reading Hours (24h)</span>
              <span className="text-[11px] font-mono-nums font-semibold text-sky-500 dark:text-sky-400">
                Peak: {stats.peakHourSummary}
              </span>
            </div>
            <div className="flex items-end gap-1 h-16 pt-1">
              {stats.peakReadingHours.map((slot) => {
                const pct = slot.count > 0 ? Math.max(14, Math.round((slot.count / peakHourlyMax) * 100)) : 8;
                return (
                  <div
                    key={slot.hour}
                    className="flex-1 h-full flex flex-col justify-end group"
                    title={`${slot.label}: ${slot.count} reads`}
                  >
                    <div
                      className={`w-full rounded-t transition-all ${
                        slot.count > 0
                          ? 'bg-sky-500 group-hover:bg-sky-400'
                          : 'bg-slate-200 dark:bg-white/10'
                      }`}
                      style={{ height: `${pct}%` }}
                    />
                  </div>
                );
              })}
            </div>
            <div className="flex justify-between text-[10px] font-mono-nums text-slate-400">
              <span>12a</span>
              <span>6a</span>
              <span>12p</span>
              <span>6p</span>
              <span>11p</span>
            </div>
          </div>
        </section>
      ) : (
        <LockedSectionCard
          title="Audience Insights"
          requiresFollower={effectivePrivacy.audience === 'followers'}
        />
      )}

      {/* SECTION 4: GROWTH & MONTHLY CHART */}
      {canSeeGrowth ? (
        <section className="space-y-2.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
            Growth & Monthly Performance
          </h3>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="p-3 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.025]">
              <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-between">
                <span>New Followers (7d / 30d)</span>
                <UserPlus className="w-3.5 h-3.5 text-violet-400" />
              </div>
              <div className="text-base font-bold font-mono-nums text-slate-900 dark:text-white mt-0.5">
                +{stats.newFollowers7d} / +{stats.newFollowers30d}
              </div>
            </div>

            <div className="p-3 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.025]">
              <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-between">
                <span>Views This Week</span>
                <Eye className="w-3.5 h-3.5 text-sky-400" />
              </div>
              <div className="text-base font-bold font-mono-nums text-slate-900 dark:text-white mt-0.5">
                {formatCompact(stats.viewsThisWeek)}
              </div>
            </div>

            <div className="p-3 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.025]">
              <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-between">
                <span>Reads This Month</span>
                <BookOpen className="w-3.5 h-3.5 text-indigo-400" />
              </div>
              <div className="text-base font-bold font-mono-nums text-slate-900 dark:text-white mt-0.5">
                {formatCompact(stats.readsThisMonth)}
              </div>
            </div>

            <div className="p-3 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.025]">
              <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-between">
                <span>Engagement Rate</span>
                <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
              </div>
              <div className="text-base font-bold font-mono-nums text-emerald-600 dark:text-emerald-400 mt-0.5">
                {stats.engagementRate}%
              </div>
            </div>
          </div>

          {/* Monthly Growth Chart (SVG Bar + Line Chart) */}
          <div className="p-4 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.025] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="font-bold text-slate-900 dark:text-white">
                  Monthly Growth Chart (6 Months)
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  {hoveredMonthIdx !== null && stats.monthlySeries[hoveredMonthIdx]
                    ? `${stats.monthlySeries[hoveredMonthIdx].label}: ${stats.monthlySeries[hoveredMonthIdx][chartMetric].toLocaleString()} ${chartMetric}`
                    : 'Bars + trend line across recent monthly cycles'}
                </div>
              </div>
              <div className="flex items-center gap-1 rounded-xl border border-slate-200 dark:border-white/10 p-0.5 bg-slate-100 dark:bg-[#0D162B]">
                {(
                  [
                    ['views', 'Views'],
                    ['reads', 'Reads'],
                    ['engagement', 'Engagement'],
                  ] as [MonthlyMetricKey, string][]
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setChartMetric(key)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                      chartMetric === key
                        ? 'bg-sky-500 text-slate-950'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="w-full overflow-x-auto">
              <svg
                viewBox={`0 0 ${svgW} ${svgH}`}
                className="w-full h-44 min-w-[360px]"
                role="img"
                aria-label="Monthly Growth Line and Bar Chart"
              >
                {/* Horizontal gridlines */}
                {[0.25, 0.5, 0.75, 1].map((frac) => {
                  const y = padTop + plotH - frac * plotH;
                  return (
                    <line
                      key={frac}
                      x1={padX}
                      y1={y}
                      x2={svgW - padX}
                      y2={y}
                      stroke="currentColor"
                      className="text-slate-200 dark:text-white/10"
                      strokeDasharray="3 3"
                    />
                  );
                })}

                {/* Bars */}
                {stats.monthlySeries.map((m, i) => {
                  const cx =
                    padX +
                    (stats.monthlySeries.length > 1
                      ? (i / (stats.monthlySeries.length - 1)) * plotW
                      : plotW / 2);
                  const val = m[chartMetric];
                  const barH = Math.max(3, (val / chartMax) * plotH);
                  const barW = 28;
                  const y = padTop + plotH - barH;
                  const isHovered = hoveredMonthIdx === i;
                  return (
                    <g
                      key={m.month}
                      onMouseEnter={() => setHoveredMonthIdx(i)}
                      onMouseLeave={() => setHoveredMonthIdx(null)}
                      className="cursor-pointer"
                    >
                      <rect
                        x={cx - barW / 2}
                        y={y}
                        width={barW}
                        height={barH}
                        rx={6}
                        className={
                          isHovered
                            ? 'fill-sky-400/55 transition-colors'
                            : 'fill-sky-500/25 transition-colors'
                        }
                      />
                      <text
                        x={cx}
                        y={svgH - 6}
                        textAnchor="middle"
                        className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono"
                      >
                        {m.label}
                      </text>
                    </g>
                  );
                })}

                {/* Trend Line */}
                <polyline
                  fill="none"
                  stroke="#0EA5E9"
                  strokeWidth={2.5}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={linePoints}
                />

                {/* Line Dots */}
                {stats.monthlySeries.map((m, i) => {
                  const cx =
                    padX +
                    (stats.monthlySeries.length > 1
                      ? (i / (stats.monthlySeries.length - 1)) * plotW
                      : plotW / 2);
                  const val = m[chartMetric];
                  const cy = padTop + plotH - (val / chartMax) * plotH;
                  return (
                    <circle
                      key={`dot-${m.month}`}
                      cx={cx}
                      cy={cy}
                      r={hoveredMonthIdx === i ? 5 : 3.5}
                      className="fill-sky-400 stroke-white dark:stroke-[#0A101F]"
                      strokeWidth={2}
                    />
                  );
                })}
              </svg>
            </div>
          </div>
        </section>
      ) : (
        <LockedSectionCard
          title="Growth & Monthly Performance"
          requiresFollower={effectivePrivacy.growth === 'followers'}
        />
      )}

      {/* SECTION 5: ACHIEVEMENT STATISTICS */}
      {canSeeAchievements ? (
        <section className="space-y-2.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <Trophy className="w-3.5 h-3.5 text-amber-400" />
            Achievement Statistics
          </h3>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="p-3 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.025]">
              <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-between">
                <span>Verified Status</span>
                <BadgeCheck
                  className={`w-4 h-4 ${
                    stats.verifiedStatus ? 'text-sky-400' : 'text-slate-400'
                  }`}
                />
              </div>
              <div className="text-sm font-bold text-slate-900 dark:text-white mt-1">
                {stats.verifiedStatus ? 'Verified Creator' : 'Standard Creator'}
              </div>
            </div>

            <div className="p-3 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.025]">
              <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-between">
                <span>Community Rank</span>
                <Trophy className="w-4 h-4 text-amber-400" />
              </div>
              <div className="text-sm font-bold font-mono-nums text-slate-900 dark:text-white mt-1">
                #{stats.communityRank}{' '}
                <span className="text-[11px] font-normal text-slate-400">
                  / {stats.communityTotalCreators} (Top {stats.communityPercentile}%)
                </span>
              </div>
            </div>

            <div className="p-3 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.025]">
              <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-between">
                <span>Event Participation</span>
                <Sparkles className="w-4 h-4 text-violet-400" />
              </div>
              <div className="text-sm font-bold font-mono-nums text-slate-900 dark:text-white mt-1">
                {Math.max(stats.eventParticipation, activityStats?.eventParticipation || 0)}{' '}
                {Math.max(stats.eventParticipation, activityStats?.eventParticipation || 0) === 1
                  ? 'Event'
                  : 'Events'}
              </div>
            </div>

            <div className="p-3 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.025]">
              <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-between">
                <span>Featured Author</span>
                <Shield
                  className={`w-4 h-4 ${
                    stats.featuredAuthorStatus ? 'text-amber-400' : 'text-slate-400'
                  }`}
                />
              </div>
              <div className="text-sm font-bold text-slate-900 dark:text-white mt-1">
                {stats.featuredAuthorStatus ? 'Featured Spotlight' : 'Not Featured Yet'}
              </div>
            </div>
          </div>

          {/* Achievement Badges Grid with Progress */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {stats.achievementBadges.map((badge) => (
              <div
                key={badge.id}
                className={`p-3 rounded-2xl border space-y-2 ${
                  badge.earned
                    ? 'border-amber-500/35 bg-amber-500/[0.06]'
                    : 'border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.02]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                      <Award
                        className={`w-3.5 h-3.5 shrink-0 ${
                          badge.earned ? 'text-amber-400' : 'text-slate-400'
                        }`}
                      />
                      <span className="truncate">{badge.label}</span>
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      {badge.detail}
                    </div>
                  </div>
                  <span
                    className={`text-[10px] font-bold shrink-0 ${
                      badge.earned
                        ? 'text-amber-600 dark:text-amber-300'
                        : 'text-slate-400'
                    }`}
                  >
                    {badge.earned ? 'Earned' : `${badge.progressPct}%`}
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      badge.earned ? 'bg-amber-400' : 'bg-sky-500'
                    }`}
                    style={{ width: `${badge.progressPct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : (
        <LockedSectionCard
          title="Achievement Statistics"
          requiresFollower={effectivePrivacy.achievements === 'followers'}
        />
      )}
    </div>
  );
}
