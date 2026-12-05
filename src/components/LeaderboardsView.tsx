import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  Clock,
  Crown,
  Flame,
  Heart,
  Layers,
  Medal,
  MessageSquare,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Star,
  TrendingUp,
  Trophy,
  Users,
} from 'lucide-react';
import { PublishedAuRecord } from '../lib/firestoreSync';
import {
  fetchLeaderboardsSnapshot,
  formatDurationMinutes,
} from '../lib/leaderboardSync';
import {
  LeaderboardSnapshot,
  LeaderboardTimePeriod,
  PublicProfileRecord,
  ReaderLeaderboardEntry,
  ReaderLevel,
  WriterLeaderboardEntry,
  WriterLevel,
} from '../types/moderation';
import { RoleTag } from './RoleTag';

type LeaderboardCategoryTab = 'writers' | 'readers';

const TIME_PERIODS: { id: LeaderboardTimePeriod; label: string }[] = [
  { id: 'today', label: 'Today' },
  { id: 'week', label: 'This Week' },
  { id: 'month', label: 'This Month' },
  { id: 'year', label: 'This Year' },
  { id: 'all_time', label: 'All Time' },
];

function writerLevelBadgeClass(level: WriterLevel): string {
  switch (level) {
    case 'Legendary Author':
      return 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/35';
    case 'Master Storyteller':
      return 'bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-500/35';
    case 'Popular Writer':
      return 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/35';
    case 'Rising Writer':
      return 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/35';
    default:
      return 'bg-slate-500/12 text-slate-600 dark:text-slate-300 border-slate-500/25';
  }
}

function readerLevelBadgeClass(level: ReaderLevel): string {
  switch (level) {
    case 'Legendary Reader':
      return 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/35';
    case 'Elite Reader':
      return 'bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-500/35';
    case 'Bookworm':
      return 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/35';
    case 'Casual Reader':
      return 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/35';
    default:
      return 'bg-slate-500/12 text-slate-600 dark:text-slate-300 border-slate-500/25';
  }
}

function renderRankIndicator(rank: number) {
  if (rank === 1) {
    return (
      <span className="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-amber-400/20 border border-amber-400/50 text-amber-600 dark:text-amber-300 font-bold font-mono-nums text-xs shadow-sm">
        <Crown className="w-4 h-4" />
      </span>
    );
  }
  if (rank === 2) {
    return (
      <span className="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-slate-300/25 border border-slate-400/40 text-slate-700 dark:text-slate-200 font-bold font-mono-nums text-xs">
        <Medal className="w-4 h-4" />
      </span>
    );
  }
  if (rank === 3) {
    return (
      <span className="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-orange-500/15 border border-orange-500/40 text-orange-700 dark:text-orange-300 font-bold font-mono-nums text-xs">
        <Medal className="w-4 h-4" />
      </span>
    );
  }
  return (
    <span className="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-slate-100 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 font-bold font-mono-nums text-xs">
      #{rank}
    </span>
  );
}

export function LeaderboardsView({
  authUserUid,
  publishedAus,
  publicProfiles,
  isStaff,
  onOpenProfile,
}: {
  authUserUid: string;
  publishedAus: PublishedAuRecord[];
  publicProfiles: Record<string, PublicProfileRecord>;
  isStaff: boolean;
  onOpenProfile: (uid: string) => void;
}) {
  const [categoryTab, setCategoryTab] = useState<LeaderboardCategoryTab>('writers');
  const [period, setPeriod] = useState<LeaderboardTimePeriod>('all_time');
  const [snapshot, setSnapshot] = useState<LeaderboardSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const profileList = useMemo(() => Object.values(publicProfiles), [publicProfiles]);

  const loadLeaderboard = useCallback(
    async (forceRefresh = false) => {
      if (forceRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      try {
        const res = await fetchLeaderboardsSnapshot(period, {
          forceRefresh,
          uid: authUserUid,
          isStaff,
          aus: publishedAus,
          profiles: profileList,
        });
        setSnapshot(res);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [period, authUserUid, isStaff, publishedAus, profileList]
  );

  useEffect(() => {
    loadLeaderboard(false);
  }, [loadLeaderboard]);

  const writers = snapshot?.writers || [];
  const readers = snapshot?.readers || [];

  const myWriterRank = useMemo(
    () => writers.find((w) => w.userId === authUserUid) || null,
    [writers, authUserUid]
  );
  const myReaderRank = useMemo(
    () => readers.find((r) => r.userId === authUserUid) || null,
    [readers, authUserUid]
  );

  const topThreeWriters = writers.slice(0, 3);
  const topThreeReaders = readers.slice(0, 3);

  const updatedLabel = snapshot?.computedAt
    ? new Date(snapshot.computedAt).toLocaleTimeString([], {
        hour: 'numeric',
        minute: '2-digit',
      })
    : 'Just now';

  return (
    <section className="space-y-6">
      {/* Hero / Controls Header */}
      <div className="rounded-3xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0D1424]/85 p-5 sm:p-6 space-y-5 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-semibold text-amber-500 dark:text-amber-300 flex items-center gap-1.5">
              <Trophy className="w-4 h-4" />
              Global Community Rankings
            </div>
            <h1 className="text-xl sm:text-2xl font-bold font-display text-slate-900 dark:text-white">
              AUVERSE Community Leaderboards
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-2xl">
              Live weighted rankings across published works, reader completion & retention, active reading hours, streaks, reviews, and community participation.
            </p>
            <p className="text-[11px] text-slate-400 dark:text-slate-500">
              Periods reset at 00:00 UTC · Private profiles &amp; hidden stats excluded
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono-nums px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10">
              Updated {updatedLabel}
            </span>
            <button
              type="button"
              onClick={() => loadLeaderboard(true)}
              disabled={refreshing}
              className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-white/15 hover:border-sky-400 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        </div>

        {/* Category Tabs + Time Period Filter Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-2 border-t border-slate-200 dark:border-white/10">
          <div className="inline-flex items-center gap-1.5 p-1 rounded-2xl bg-slate-100 dark:bg-[#070B14] border border-slate-200 dark:border-white/10 self-start">
            <button
              type="button"
              onClick={() => setCategoryTab('writers')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-2 transition-all whitespace-nowrap ${
                categoryTab === 'writers'
                  ? 'bg-sky-500 text-slate-950 shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Trophy className="w-3.5 h-3.5" />
              <span>Top Writers</span>
              <span className="text-[10px] font-mono-nums opacity-75">({writers.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setCategoryTab('readers')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-2 transition-all whitespace-nowrap ${
                categoryTab === 'readers'
                  ? 'bg-sky-500 text-slate-950 shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Top Readers</span>
              <span className="text-[10px] font-mono-nums opacity-75">({readers.length})</span>
            </button>
          </div>

          {/* Time Period Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0 [scrollbar-width:none]">
            {TIME_PERIODS.map((tp) => (
              <button
                key={tp.id}
                type="button"
                onClick={() => setPeriod(tp.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 border transition-all ${
                  period === tp.id
                    ? 'border-sky-500 bg-sky-500/15 text-sky-600 dark:text-sky-300'
                    : 'border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-white/25'
                }`}
              >
                {tp.label}
              </button>
            ))}
          </div>
        </div>

        {/* Personal Standing Summary Strip */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="p-3.5 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-white/[0.025] flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Your Writer Standing ({TIME_PERIODS.find((t) => t.id === period)?.label})
              </div>
              {myWriterRank ? (
                <div className="flex items-center gap-2 flex-wrap mt-1">
                  <span className="text-base font-bold font-mono-nums text-slate-900 dark:text-white">
                    #{myWriterRank.rank}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-md border text-[11px] font-semibold ${writerLevelBadgeClass(
                      myWriterRank.writerLevel
                    )}`}
                  >
                    {myWriterRank.writerLevel}
                  </span>
                  <span className="text-xs font-mono-nums text-sky-600 dark:text-sky-300 font-semibold">
                    {myWriterRank.totalScore.toLocaleString()} pts
                  </span>
                </div>
              ) : (
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Publish an AU or log writing time to enter the Top Writers ranking.
                </p>
              )}
            </div>
            <Sparkles className="w-5 h-5 text-sky-400 shrink-0" />
          </div>

          <div className="p-3.5 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-white/[0.025] flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Your Reader Standing ({TIME_PERIODS.find((t) => t.id === period)?.label})
              </div>
              {myReaderRank ? (
                <div className="flex items-center gap-2 flex-wrap mt-1">
                  <span className="text-base font-bold font-mono-nums text-slate-900 dark:text-white">
                    #{myReaderRank.rank}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-md border text-[11px] font-semibold ${readerLevelBadgeClass(
                      myReaderRank.readerLevel
                    )}`}
                  >
                    {myReaderRank.readerLevel}
                  </span>
                  <span className="text-xs font-mono-nums text-emerald-600 dark:text-emerald-300 font-semibold">
                    {myReaderRank.totalScore.toLocaleString()} pts ·{' '}
                    {formatDurationMinutes(myReaderRank.readingTimeMinutes)}
                  </span>
                </div>
              ) : (
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Read AUs, leave reviews, and build your daily reading streak to rank up.
                </p>
              )}
            </div>
            <BookOpen className="w-5 h-5 text-emerald-400 shrink-0" />
          </div>
        </div>
      </div>

      {/* Loading Skeleton */}
      {loading && !snapshot ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="h-44 rounded-3xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0D1424]/70 animate-pulse p-5"
            />
          ))}
        </div>
      ) : categoryTab === 'writers' ? (
        writers.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-300 dark:border-white/15 py-16 px-4 text-center space-y-2">
            <Trophy className="w-10 h-10 text-slate-400 mx-auto" />
            <div className="text-sm font-bold text-slate-900 dark:text-white">
              No ranked writers for this time period yet
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              Switch to All Time or publish an AU story to claim the #1 spot on the writer leaderboard.
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {/* Top 3 Writers Podium */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {topThreeWriters.map((entry: WriterLeaderboardEntry) => (
                <button
                  key={entry.userId}
                  type="button"
                  onClick={() => onOpenProfile(entry.userId)}
                  className={`text-left rounded-3xl border p-5 transition-all hover:-translate-y-0.5 ${
                    entry.rank === 1
                      ? 'border-amber-400/50 bg-gradient-to-br from-amber-500/12 via-white to-white dark:from-amber-500/15 dark:via-[#0D1424] dark:to-[#0A101F] shadow-lg shadow-amber-500/10'
                      : entry.rank === 2
                        ? 'border-slate-300 dark:border-slate-400/35 bg-white dark:bg-[#0D1424]/90'
                        : 'border-orange-500/35 bg-white dark:bg-[#0D1424]/90'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-12 h-12 rounded-2xl bg-slate-800 overflow-hidden flex items-center justify-center text-base font-bold text-white shrink-0 border border-white/15">
                        {entry.photoURL ? (
                          <img
                            src={entry.photoURL}
                            alt={entry.displayName}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          entry.displayName[0]?.toUpperCase() || 'W'
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-bold font-display text-sm text-slate-900 dark:text-white truncate">
                            {entry.displayName}
                          </span>
                          <RoleTag
                            role={entry.role}
                            verifiedCreator={entry.verifiedCreator}
                            verifiedAdminBadge={entry.verifiedAdminBadge}
                            ownerBadge={entry.ownerBadge}
                            moderatorBadge={entry.moderatorBadge}
                            roleBadge={entry.roleBadge}
                            compact
                          />
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono-nums truncate">
                          @{entry.username}
                        </div>
                      </div>
                    </div>
                    {renderRankIndicator(entry.rank)}
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-2 flex-wrap">
                    <span
                      className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold ${writerLevelBadgeClass(
                        entry.writerLevel
                      )}`}
                    >
                      {entry.writerLevel}
                    </span>
                    <div className="text-right">
                      <div className="text-[10px] uppercase tracking-wider text-slate-400">
                        Total Score
                      </div>
                      <div className="text-lg font-bold font-mono-nums text-sky-600 dark:text-sky-300">
                        {entry.totalScore.toLocaleString()}
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 pt-3 border-t border-slate-200 dark:border-white/10 grid grid-cols-3 gap-2 text-[11px]">
                    <div>
                      <div className="text-slate-400">Works</div>
                      <div className="font-bold font-mono-nums text-slate-900 dark:text-white">
                        {entry.publishedWorksCount} AUs
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-400">Streak</div>
                      <div className="font-bold font-mono-nums text-amber-600 dark:text-amber-300 inline-flex items-center gap-1">
                        <Flame className="w-3 h-3" />
                        {entry.currentStreak}d
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-400">Rating</div>
                      <div className="font-bold font-mono-nums text-slate-900 dark:text-white inline-flex items-center gap-1">
                        <Star className="w-3 h-3 text-amber-400" />
                        {entry.averageRating > 0 ? entry.averageRating.toFixed(1) : '—'}
                      </div>
                    </div>
                  </div>
                </button>
              ))}
            </div>

            {/* Full Writers Ranking List */}
            <div className="rounded-3xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0D1424]/85 overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 dark:border-white/10 flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Full Writer Rankings
                </span>
                <span className="text-[11px] text-slate-400">
                  Weighted score · Click any creator to view profile
                </span>
              </div>

              <div className="divide-y divide-slate-200/80 dark:divide-white/10">
                {writers.map((w: WriterLeaderboardEntry) => {
                  const isMe = w.userId === authUserUid;
                  return (
                    <button
                      key={w.userId}
                      type="button"
                      onClick={() => onOpenProfile(w.userId)}
                      className={`w-full px-4 sm:px-5 py-3.5 text-left flex flex-col md:flex-row md:items-center justify-between gap-3 transition-colors hover:bg-slate-50 dark:hover:bg-white/[0.03] ${
                        isMe ? 'bg-sky-500/[0.07]' : ''
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {renderRankIndicator(w.rank)}
                        <div className="w-10 h-10 rounded-xl bg-slate-800 overflow-hidden flex items-center justify-center text-sm font-bold text-white shrink-0">
                          {w.photoURL ? (
                            <img
                              src={w.photoURL}
                              alt={w.displayName}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            w.displayName[0]?.toUpperCase() || 'W'
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-sm font-bold text-slate-900 dark:text-white truncate">
                              {w.displayName}
                            </span>
                            <RoleTag
                              role={w.role}
                              verifiedCreator={w.verifiedCreator}
                              verifiedAdminBadge={w.verifiedAdminBadge}
                              ownerBadge={w.ownerBadge}
                              moderatorBadge={w.moderatorBadge}
                              roleBadge={w.roleBadge}
                              compact
                            />
                            <span
                              className={`px-2 py-0.5 rounded-md border text-[10px] font-semibold ${writerLevelBadgeClass(
                                w.writerLevel
                              )}`}
                            >
                              {w.writerLevel}
                            </span>
                            {isMe && (
                              <span className="px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-600 dark:text-sky-300 text-[10px] font-semibold">
                                You
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-2 flex-wrap mt-0.5">
                            <span className="font-mono-nums">@{w.username}</span>
                            <span>·</span>
                            <span className="font-mono-nums">
                              {w.totalReads.toLocaleString()} reads
                            </span>
                            <span>·</span>
                            <span className="font-mono-nums">
                              {w.totalViews.toLocaleString()} views
                            </span>
                            <span>·</span>
                            <span className="inline-flex items-center gap-0.5 font-mono-nums">
                              <Heart className="w-3 h-3 text-rose-400" />
                              {w.likesCount}
                            </span>
                            <span>·</span>
                            <span className="font-mono-nums">
                              {w.completionRatePct}% completion
                            </span>
                            {w.validReportPenalty > 0 && (
                              <>
                                <span>·</span>
                                <span className="inline-flex items-center gap-1 text-rose-500 dark:text-rose-400 font-semibold">
                                  <ShieldAlert className="w-3 h-3" />
                                  -{w.validReportPenalty * 150} penalty
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-4 sm:gap-6 shrink-0 pl-11 md:pl-0 text-xs">
                        <div className="text-right">
                          <div className="text-[10px] text-slate-400 uppercase">Published</div>
                          <div className="font-bold font-mono-nums text-slate-800 dark:text-slate-200 inline-flex items-center gap-1">
                            <Layers className="w-3 h-3 text-sky-400" />
                            {w.publishedWorksCount} AUs ({w.publishedChaptersCount} ch)
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-[10px] text-slate-400 uppercase">Streak</div>
                          <div className="font-bold font-mono-nums text-amber-600 dark:text-amber-300 inline-flex items-center gap-1">
                            <Flame className="w-3 h-3" />
                            {w.currentStreak}d
                          </div>
                        </div>
                        <div className="text-right min-w-[72px]">
                          <div className="text-[10px] text-slate-400 uppercase">Score</div>
                          <div className="text-sm font-bold font-mono-nums text-sky-600 dark:text-sky-300">
                            {w.totalScore.toLocaleString()}
                          </div>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )
      ) : readers.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 dark:border-white/15 py-16 px-4 text-center space-y-2">
          <BookOpen className="w-10 h-10 text-slate-400 mx-auto" />
          <div className="text-sm font-bold text-slate-900 dark:text-white">
            No ranked readers for this time period yet
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            Open an AU in Explore AUs, finish chapters, or write a review to appear on the Top Readers leaderboard.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Top 3 Readers Podium */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {topThreeReaders.map((entry: ReaderLeaderboardEntry) => {
              const prof = publicProfiles[entry.userId];
              return (
                <button
                  key={entry.userId}
                  type="button"
                  onClick={() => onOpenProfile(entry.userId)}
                  className={`text-left rounded-3xl border p-5 transition-all hover:-translate-y-0.5 ${
                    entry.rank === 1
                      ? 'border-amber-400/50 bg-gradient-to-br from-emerald-500/10 via-white to-white dark:from-emerald-500/12 dark:via-[#0D1424] dark:to-[#0A101F] shadow-lg shadow-emerald-500/10'
                      : 'border-slate-200 dark:border-white/10 bg-white dark:bg-[#0D1424]/90'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-12 h-12 rounded-2xl bg-slate-800 overflow-hidden flex items-center justify-center text-base font-bold text-white shrink-0 border border-white/15">
                        {entry.photoURL ? (
                          <img
                            src={entry.photoURL}
                            alt={entry.displayName}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          entry.displayName[0]?.toUpperCase() || 'R'
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-bold font-display text-sm text-slate-900 dark:text-white truncate">
                            {entry.displayName}
                          </span>
                          <RoleTag
                            role={prof?.role || entry.role}
                            verifiedCreator={prof?.verifiedCreator ?? entry.verifiedCreator}
                            verifiedAdminBadge={prof?.verifiedAdminBadge}
                            ownerBadge={prof?.ownerBadge}
                            moderatorBadge={prof?.moderatorBadge}
                            roleBadge={prof?.roleBadge}
                            compact
                          />
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono-nums truncate">
                          @{entry.username}
                        </div>
                      </div>
                    </div>
                    {renderRankIndicator(entry.rank)}
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-2 flex-wrap">
                    <span
                      className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold ${readerLevelBadgeClass(
                        entry.readerLevel
                      )}`}
                    >
                      {entry.readerLevel}
                    </span>
                    <div className="text-right">
                      <div className="text-[10px] uppercase tracking-wider text-slate-400">
                        Total Score
                      </div>
                      <div className="text-lg font-bold font-mono-nums text-emerald-600 dark:text-emerald-300">
                        {entry.totalScore.toLocaleString()}
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 pt-3 border-t border-slate-200 dark:border-white/10 grid grid-cols-3 gap-2 text-[11px]">
                    <div>
                      <div className="text-slate-400">Reading</div>
                      <div className="font-bold font-mono-nums text-slate-900 dark:text-white inline-flex items-center gap-1">
                        <Clock className="w-3 h-3 text-sky-400" />
                        {formatDurationMinutes(entry.readingTimeMinutes)}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-400">Streak</div>
                      <div className="font-bold font-mono-nums text-amber-600 dark:text-amber-300 inline-flex items-center gap-1">
                        <Flame className="w-3 h-3" />
                        {entry.currentStreak}d
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-400">Chapters</div>
                      <div className="font-bold font-mono-nums text-slate-900 dark:text-white">
                        {entry.chaptersRead} ch
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Full Readers Ranking List */}
          <div className="rounded-3xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0D1424]/85 overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-white/10 flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Full Reader Rankings
              </span>
              <span className="text-[11px] text-slate-400">
                Ranked by reading time, streak, chapters, reviews & participation
              </span>
            </div>

            <div className="divide-y divide-slate-200/80 dark:divide-white/10">
              {readers.map((r: ReaderLeaderboardEntry) => {
                const prof = publicProfiles[r.userId];
                const isMe = r.userId === authUserUid;
                return (
                  <button
                    key={r.userId}
                    type="button"
                    onClick={() => onOpenProfile(r.userId)}
                    className={`w-full px-4 sm:px-5 py-3.5 text-left flex flex-col md:flex-row md:items-center justify-between gap-3 transition-colors hover:bg-slate-50 dark:hover:bg-white/[0.03] ${
                      isMe ? 'bg-emerald-500/[0.06]' : ''
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {renderRankIndicator(r.rank)}
                      <div className="w-10 h-10 rounded-xl bg-slate-800 overflow-hidden flex items-center justify-center text-sm font-bold text-white shrink-0">
                        {r.photoURL ? (
                          <img
                            src={r.photoURL}
                            alt={r.displayName}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          r.displayName[0]?.toUpperCase() || 'R'
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-sm font-bold text-slate-900 dark:text-white truncate">
                            {r.displayName}
                          </span>
                          <RoleTag
                            role={prof?.role || r.role}
                            verifiedCreator={prof?.verifiedCreator ?? r.verifiedCreator}
                            verifiedAdminBadge={prof?.verifiedAdminBadge}
                            ownerBadge={prof?.ownerBadge}
                            moderatorBadge={prof?.moderatorBadge}
                            roleBadge={prof?.roleBadge}
                            compact
                          />
                          <span
                            className={`px-2 py-0.5 rounded-md border text-[10px] font-semibold ${readerLevelBadgeClass(
                              r.readerLevel
                            )}`}
                          >
                            {r.readerLevel}
                          </span>
                          {isMe && (
                            <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 text-[10px] font-semibold">
                              You
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-2 flex-wrap mt-0.5">
                          <span className="font-mono-nums">@{r.username}</span>
                          <span>·</span>
                          <span className="font-mono-nums">{r.ausFinished} AUs finished</span>
                          <span>·</span>
                          <span className="inline-flex items-center gap-0.5 font-mono-nums">
                            <Star className="w-3 h-3 text-amber-400" />
                            {r.reviewsWritten} reviews
                          </span>
                          <span>·</span>
                          <span className="inline-flex items-center gap-0.5 font-mono-nums">
                            <MessageSquare className="w-3 h-3 text-sky-400" />
                            {r.helpfulCommentsCount} helpful
                          </span>
                          <span>·</span>
                          <span className="inline-flex items-center gap-0.5 font-mono-nums">
                            <TrendingUp className="w-3 h-3 text-violet-400" />
                            {r.readingConsistencyDays} active days
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-4 sm:gap-6 shrink-0 pl-11 md:pl-0 text-xs">
                      <div className="text-right">
                        <div className="text-[10px] text-slate-400 uppercase">Reading Time</div>
                        <div className="font-bold font-mono-nums text-slate-800 dark:text-slate-200 inline-flex items-center gap-1">
                          <Clock className="w-3 h-3 text-sky-400" />
                          {formatDurationMinutes(r.readingTimeMinutes)}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-[10px] text-slate-400 uppercase">Streak</div>
                        <div className="font-bold font-mono-nums text-amber-600 dark:text-amber-300 inline-flex items-center gap-1">
                          <Flame className="w-3 h-3" />
                          {r.currentStreak}d
                        </div>
                      </div>
                      <div className="text-right min-w-[68px]">
                        <div className="text-[10px] text-slate-400 uppercase">Chapters</div>
                        <div className="font-bold font-mono-nums text-emerald-600 dark:text-emerald-300">
                          {r.chaptersRead.toLocaleString()}
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Level Progression Reference Footer */}
      <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white/70 dark:bg-white/[0.02] p-4 grid grid-cols-1 md:grid-cols-2 gap-4 text-[11px]">
        <div className="space-y-1.5">
          <div className="font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
            <Award className="w-3.5 h-3.5 text-sky-400" />
            Automatic Writer Levels
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                'New Writer',
                'Rising Writer',
                'Popular Writer',
                'Master Storyteller',
                'Legendary Author',
              ] as WriterLevel[]
            ).map((lvl) => (
              <span
                key={lvl}
                className={`px-2 py-0.5 rounded-md border font-semibold ${writerLevelBadgeClass(lvl)}`}
              >
                {lvl}
              </span>
            ))}
          </div>
        </div>
        <div className="space-y-1.5">
          <div className="font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-emerald-400" />
            Automatic Reader Levels
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                'Beginner Reader',
                'Casual Reader',
                'Bookworm',
                'Elite Reader',
                'Legendary Reader',
              ] as ReaderLevel[]
            ).map((lvl) => (
              <span
                key={lvl}
                className={`px-2 py-0.5 rounded-md border font-semibold ${readerLevelBadgeClass(lvl)}`}
              >
                {lvl}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
