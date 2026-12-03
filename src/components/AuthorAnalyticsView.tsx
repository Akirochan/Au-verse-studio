import React, { useMemo } from 'react';
import {
  Archive,
  BarChart3,
  BookOpen,
  CalendarClock,
  Eye,
  FileEdit,
  Globe,
  Heart,
  MessageSquare,
  Repeat2,
  Star,
  Trash2,
  Users,
} from 'lucide-react';
import { deletePublishedAu, PublishedAuRecord } from '../lib/firestoreSync';
import { moderatePublishedAu } from '../lib/moderationSync';
import { useStudioStore } from '../store/useStudioStore';
import { PublicProfileRecord } from '../types/moderation';

export function AuthorAnalyticsView({
  authUserUid,
  publishedAus,
  myProfile,
  onReadPublishedAu,
  onOpenPublishForProject,
  onRefreshPublished,
}: {
  authUserUid: string;
  publishedAus: PublishedAuRecord[];
  myProfile: PublicProfileRecord | null;
  onReadPublishedAu: (au: PublishedAuRecord) => void;
  onOpenPublishForProject: (projectId: string) => void;
  onRefreshPublished: () => void;
}) {
  const { pushToast } = useStudioStore();

  const myAus = useMemo(
    () =>
      publishedAus
        .filter((au) => au.authorId === authUserUid)
        .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()),
    [publishedAus, authUserUid]
  );

  const stats = useMemo(() => {
    let views = 0;
    let likes = 0;
    let favorites = 0;
    let reposts = 0;
    let comments = 0;
    let drafts = 0;
    let scheduled = 0;
    let archived = 0;
    let live = 0;
    const now = Date.now();

    for (const au of myAus) {
      views += au.viewsCount || 0;
      likes += au.likesCount || 0;
      favorites += au.favoritesCount || 0;
      reposts += au.repostsCount || 0;
      comments += au.commentsCount || 0;
      if (au.isDraft) drafts++;
      else if (au.archived) archived++;
      else if (au.scheduledPublishAt && new Date(au.scheduledPublishAt).getTime() > now) scheduled++;
      else live++;
    }
    return { views, likes, favorites, reposts, comments, drafts, scheduled, archived, live };
  }, [myAus]);

  const topAus = useMemo(
    () =>
      myAus
        .slice()
        .sort(
          (a, b) =>
            b.viewsCount +
            b.likesCount * 3 -
            (a.viewsCount + a.likesCount * 3)
        )
        .slice(0, 6),
    [myAus]
  );

  const maxScore = Math.max(
    1,
    ...topAus.map((a) => a.viewsCount + a.likesCount * 3 + a.favoritesCount * 2)
  );

  const handleToggleArchive = async (au: PublishedAuRecord) => {
    try {
      await moderatePublishedAu(au.id, { archived: !au.archived });
      onRefreshPublished();
      pushToast({
        type: 'info',
        title: au.archived ? 'AU restored from archive' : 'AU archived',
      });
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Could not update AU',
        message: err instanceof Error ? err.message : undefined,
      });
    }
  };

  const handleDeleteAu = async (au: PublishedAuRecord) => {
    try {
      await deletePublishedAu(au.id);
      onRefreshPublished();
      pushToast({ type: 'info', title: 'Published AU deleted', message: au.title });
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Delete failed',
        message: err instanceof Error ? err.message : undefined,
      });
    }
  };

  return (
    <section className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold font-display flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-sky-400" />
            Creator Analytics & Publications
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Track reader engagement, manage drafts & scheduled releases, and monitor AU performance.
          </p>
        </div>
        <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400 font-mono-nums">
          <span>{stats.live} Live</span>
          <span aria-hidden="true">·</span>
          <span>{stats.drafts} Drafts</span>
          <span aria-hidden="true">·</span>
          <span>{stats.scheduled} Scheduled</span>
          <span aria-hidden="true">·</span>
          <span>{stats.archived} Archived</span>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3.5">
        {[
          { label: 'Total Views', value: stats.views, Icon: Eye, color: 'text-sky-400' },
          { label: 'Total Likes', value: stats.likes, Icon: Heart, color: 'text-rose-400' },
          { label: 'Favorites', value: stats.favorites, Icon: Star, color: 'text-amber-400' },
          { label: 'Reposts', value: stats.reposts, Icon: Repeat2, color: 'text-emerald-400' },
          { label: 'Comments', value: stats.comments, Icon: MessageSquare, color: 'text-indigo-400' },
          {
            label: 'Followers',
            value: myProfile?.followersCount || 0,
            Icon: Users,
            color: 'text-sky-300',
          },
        ].map(({ label, value, Icon, color }) => (
          <div
            key={label}
            className="rounded-2xl bg-white dark:bg-[#0D1424]/85 border border-slate-200 dark:border-white/10 p-4 space-y-1.5"
          >
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>{label}</span>
              <Icon className={`w-4 h-4 ${color}`} />
            </div>
            <div className="text-2xl font-bold font-mono-nums text-slate-900 dark:text-white">
              {value.toLocaleString()}
            </div>
          </div>
        ))}
      </div>

      {/* Engagement Bars for Top AUs */}
      <div className="rounded-3xl bg-white dark:bg-[#0D1424]/85 border border-slate-200 dark:border-white/10 p-5 space-y-4">
        <div className="text-sm font-bold font-display">Top Performing Stories</div>
        {topAus.length === 0 ? (
          <p className="text-xs text-slate-500 py-6 text-center">
            Publish an AU online to start tracking views, likes, favorites, and reader comments.
          </p>
        ) : (
          <div className="space-y-3">
            {topAus.map((au) => {
              const score = au.viewsCount + au.likesCount * 3 + au.favoritesCount * 2;
              const pct = Math.max(6, Math.round((score / maxScore) * 100));
              return (
                <div key={au.id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <button
                      onClick={() => onReadPublishedAu(au)}
                      className="font-semibold hover:text-sky-400 truncate text-left"
                    >
                      {au.title}
                    </button>
                    <span className="font-mono-nums text-slate-400 shrink-0 ml-3">
                      {au.viewsCount} views · {au.likesCount} likes · {au.favoritesCount} favs
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 dark:bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-sky-500 to-indigo-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Author's Published, Drafts & Scheduled Table */}
      <div className="rounded-3xl bg-white dark:bg-[#0D1424]/85 border border-slate-200 dark:border-white/10 overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-white/10 flex items-center justify-between">
          <span className="text-sm font-bold font-display">
            All Your Online AUs ({myAus.length})
          </span>
        </div>

        {myAus.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-500">
            You haven&apos;t published or saved any online AU releases yet.
          </div>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-white/10">
            {myAus.map((au) => {
              const isScheduled =
                !au.isDraft &&
                au.scheduledPublishAt &&
                new Date(au.scheduledPublishAt).getTime() > Date.now();
              return (
                <div
                  key={au.id}
                  className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <button
                        onClick={() => onReadPublishedAu(au)}
                        className="text-sm font-bold hover:text-sky-400 text-left truncate"
                      >
                        {au.title}
                      </button>
                      <span className="text-[11px] font-semibold text-sky-400">
                        {au.isDraft
                          ? 'Draft'
                          : isScheduled
                            ? `Scheduled (${new Date(au.scheduledPublishAt!).toLocaleDateString()})`
                            : au.archived
                              ? 'Archived'
                              : au.visibility}
                      </span>
                      {au.moderationStatus !== 'active' && (
                        <span className="text-[11px] font-semibold text-rose-400">
                          Moderation: {au.moderationStatus}
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 font-mono-nums flex flex-wrap items-center gap-2">
                      <span>{au.category}</span>
                      <span>·</span>
                      <span>{au.panelCount} panels</span>
                      <span>·</span>
                      <span>{au.viewsCount} views</span>
                      <span>·</span>
                      <span>{au.likesCount} likes</span>
                      <span>·</span>
                      <span>{au.commentsCount} comments</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={() => onReadPublishedAu(au)}
                      className="px-2.5 py-1.5 rounded-xl bg-sky-500/15 text-sky-500 dark:text-sky-300 text-xs font-semibold flex items-center gap-1"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      Read
                    </button>
                    <button
                      onClick={() => onOpenPublishForProject(au.projectId)}
                      className="px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-semibold flex items-center gap-1 hover:border-sky-400"
                      title="Publish update or duplicate"
                    >
                      {au.isDraft ? (
                        <FileEdit className="w-3.5 h-3.5" />
                      ) : isScheduled ? (
                        <CalendarClock className="w-3.5 h-3.5" />
                      ) : (
                        <Globe className="w-3.5 h-3.5" />
                      )}
                      Update
                    </button>
                    <button
                      onClick={() => handleToggleArchive(au)}
                      className="p-1.5 rounded-xl border border-slate-200 dark:border-white/10 text-slate-400 hover:text-amber-400"
                      title={au.archived ? 'Restore from archive' : 'Archive AU'}
                    >
                      <Archive className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDeleteAu(au)}
                      className="p-1.5 rounded-xl border border-slate-200 dark:border-white/10 text-slate-400 hover:text-rose-400"
                      title="Delete online release"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
