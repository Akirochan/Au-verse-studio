import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  CopyPlus,
  Eye,
  FileEdit,
  Globe,
  ImagePlus,
  Layers,
  Sparkles,
  X,
} from 'lucide-react';
import { useStudioStore } from '../../store/useStudioStore';
import {
  cleanId,
  estimatePanelsWordCount,
  listPublishedAus,
  PublishedAuRecord,
  publishProjectOnline,
  UserRole,
} from '../../lib/firestoreSync';
import { syncAuthorBaselineToWriterStats } from '../../lib/writerStatsSync';
import { readAndCompressImage } from '../../lib/imageUtils';
import {
  AuStoryStatus,
  AuVisibility,
  isStaffRole,
  PublicProfileRecord,
  ReadingDirection,
} from '../../types/moderation';
import { BrandLogo } from '../BrandLogo';
import { RoleTag } from '../RoleTag';
import { PanelRenderer } from '../templates/PanelRenderer';

const FALLBACK_GENRES = [
  'Campus Romance',
  'Social Thread',
  'Visual AU',
  'Thriller / Drama',
  'Slice of Life',
  'Fantasy / Sci-Fi',
  'Mystery',
  'General AU',
];

function isoToLocalDatetimeInput(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function PublishAuModal({
  authUser,
  userRole,
  myProfile,
  categories,
  publishedAus = [],
  publishingRestricted = false,
  restrictionReason,
  onPublished,
}: {
  authUser: { uid: string; displayName: string | null; email: string | null; photoURL: string | null };
  userRole: UserRole;
  myProfile?: PublicProfileRecord | null;
  categories?: string[];
  publishedAus?: PublishedAuRecord[];
  publishingRestricted?: boolean;
  restrictionReason?: string | null;
  onPublished: () => void;
}) {
  const {
    isPublishModalOpen,
    setPublishModalOpen,
    projects,
    activeProjectId,
    pushToast,
  } = useStudioStore();

  const project = projects.find((p) => p.id === activeProjectId) || projects[0];
  const genreOptions = useMemo(
    () => (categories && categories.length > 0 ? categories : FALLBACK_GENRES),
    [categories]
  );

  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [synopsis, setSynopsis] = useState('');
  const [category, setCategory] = useState('General AU');
  const [tagsText, setTagsText] = useState('');
  const [warningsText, setWarningsText] = useState('');
  const [coverImageUrl, setCoverImageUrl] = useState('');
  const [bannerImageUrl, setBannerImageUrl] = useState('');
  const [status, setStatus] = useState<AuStoryStatus>('ongoing');
  const [visibility, setVisibility] = useState<AuVisibility>('public');
  const [readingDirection, setReadingDirection] = useState<ReadingDirection>('ltr');
  const [language, setLanguage] = useState('English');
  const [chapterCount, setChapterCount] = useState(1);
  const [seriesTitle, setSeriesTitle] = useState('');
  const [chapterNumber, setChapterNumber] = useState(1);
  const [scheduledPublishAt, setScheduledPublishAt] = useState('');
  const [isDraft, setIsDraft] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [publishing, setPublishing] = useState(false);

  const existingSeriesTitles = useMemo(() => {
    const set = new Set<string>();
    for (const a of publishedAus) {
      if (a.authorId === authUser.uid && a.seriesTitle?.trim()) {
        set.add(a.seriesTitle.trim());
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [authUser.uid, publishedAus]);

  const isPublishBlocked = publishingRestricted && !isStaffRole(userRole);

  const initializedKeyRef = useRef<string | null>(null);

  const livePublishId = project
    ? cleanId(`au_${authUser.uid.slice(0, 8)}_${project.id}`)
    : '';
  const draftPublishId = project
    ? cleanId(`draft_${authUser.uid.slice(0, 8)}_${project.id}`)
    : '';

  const existingLiveAu = useMemo(() => {
    if (!project) return undefined;
    return (
      publishedAus.find((a) => a.id === livePublishId) ||
      publishedAus.find(
        (a) => a.authorId === authUser.uid && a.projectId === project.id && !a.isDraft
      )
    );
  }, [authUser.uid, livePublishId, project, publishedAus]);

  const existingDraftAu = useMemo(() => {
    if (!project) return undefined;
    return (
      publishedAus.find((a) => a.id === draftPublishId) ||
      publishedAus.find(
        (a) => a.authorId === authUser.uid && a.projectId === project.id && a.isDraft
      )
    );
  }, [authUser.uid, draftPublishId, project, publishedAus]);

  // Initialize form ONLY when the modal opens or switches to a different project
  useEffect(() => {
    if (!isPublishModalOpen) {
      initializedKeyRef.current = null;
      return;
    }
    if (!project) return;
    const initKey = `${authUser.uid}:${project.id}`;
    if (initializedKeyRef.current === initKey) return;
    initializedKeyRef.current = initKey;

    const existing = existingLiveAu || existingDraftAu;
    if (existing) {
      setTitle(existing.title || project.name || 'Untitled AU');
      setSubtitle(existing.subtitle || '');
      setSynopsis(existing.synopsis ?? project.description ?? '');
      setCategory(existing.category || project.category || genreOptions[0] || 'General AU');
      setTagsText((existing.tags || []).join(', '));
      setWarningsText((existing.triggerWarnings || []).join(', '));
      setCoverImageUrl(existing.coverImageUrl || '');
      setBannerImageUrl(existing.bannerImageUrl || '');
      setStatus(existing.status || 'ongoing');
      setVisibility(existing.isDraft ? 'public' : existing.visibility || 'public');
      setReadingDirection(existing.readingDirection || 'ltr');
      setLanguage(existing.language || 'English');
      setChapterCount(Math.max(1, existing.chapterCount || Math.ceil(project.panels.length / 4)));
      setSeriesTitle(existing.seriesTitle || '');
      setChapterNumber(Math.max(1, existing.chapterNumber || 1));
      setScheduledPublishAt(isoToLocalDatetimeInput(existing.scheduledPublishAt));
      setIsDraft(Boolean(existing.isDraft && !existingLiveAu));
      setShowPreview(false);
    } else {
      setTitle(project.name || 'Untitled AU');
      setSubtitle('');
      setSynopsis(project.description || '');
      setCategory(project.category || genreOptions[0] || 'General AU');
      setTagsText((project.tags || []).join(', '));
      setWarningsText('');
      setCoverImageUrl('');
      setBannerImageUrl('');
      setStatus('ongoing');
      setVisibility('public');
      setReadingDirection('ltr');
      setLanguage('English');
      setChapterCount(Math.max(1, Math.ceil(project.panels.length / 4)));
      setSeriesTitle('');
      setChapterNumber(1);
      setScheduledPublishAt('');
      setIsDraft(false);
      setShowPreview(false);
    }
  }, [authUser.uid, existingDraftAu, existingLiveAu, genreOptions, isPublishModalOpen, project]);

  const visiblePanels = useMemo(
    () => (project ? project.panels.filter((p) => !p.hidden).sort((a, b) => a.order - b.order) : []),
    [project]
  );

  if (!isPublishModalOpen || !project) return null;

  const wordCount = estimatePanelsWordCount(visiblePanels);
  const readingTimeMinutes = Math.max(1, Math.ceil(wordCount / 180));

  const handleUploadImage = async (
    e: React.ChangeEvent<HTMLInputElement>,
    setter: (url: string) => void
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await readAndCompressImage(file, {
        maxDimension: 960,
        quality: 0.78,
      });
      setter(compressed);
    } catch {
      pushToast({ type: 'error', title: 'Could not read image' });
    } finally {
      e.target.value = '';
    }
  };

  const executePublish = async (opts: { draft?: boolean; duplicateAsNew?: boolean } = {}) => {
    if (isPublishBlocked) {
      pushToast({
        type: 'error',
        title: 'Publishing restricted',
        message:
          restrictionReason ||
          'Publishing privileges are currently restricted on your account. Review Appeals & Safety.',
      });
      return;
    }
    if (visiblePanels.length === 0) {
      pushToast({
        type: 'error',
        title: 'Cannot publish empty AU',
        message: 'Add at least 1 visible panel before publishing online.',
      });
      return;
    }

    setPublishing(true);
    try {
      const tags = tagsText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
        .slice(0, 15);
      const triggerWarnings = warningsText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
        .slice(0, 15);

      const saveAsDraft = Boolean(opts.draft);
      const scheduledIso =
        scheduledPublishAt.trim() && !saveAsDraft
          ? new Date(scheduledPublishAt.trim()).toISOString()
          : undefined;

      const publishIdOverride = opts.duplicateAsNew
        ? `au_${authUser.uid.slice(0, 8)}_${project.id}_${Date.now().toString(36)}`
        : saveAsDraft
          ? draftPublishId
          : livePublishId;

      const cleanSeries = seriesTitle.trim();
      const seriesId = cleanSeries
        ? cleanId(`ser_${authUser.uid.slice(0, 8)}_${cleanSeries.toLowerCase()}`).slice(0, 100)
        : undefined;

      const pubId = await publishProjectOnline({
        project,
        authorId: authUser.uid,
        authorName:
          myProfile?.displayName ||
          authUser.displayName ||
          authUser.email?.split('@')[0] ||
          'AU Creator',
        authorUsername: myProfile?.username,
        authorRole: userRole,
        authorPhotoUrl: myProfile?.photoURL || authUser.photoURL,
        title,
        subtitle,
        synopsis,
        category,
        tags,
        triggerWarnings,
        coverImageUrl: coverImageUrl.trim() || undefined,
        bannerImageUrl: bannerImageUrl.trim() || undefined,
        status,
        visibility: saveAsDraft ? 'private' : visibility,
        readingDirection,
        language,
        chapterCount,
        seriesId,
        seriesTitle: cleanSeries || undefined,
        chapterNumber: cleanSeries ? Math.max(1, chapterNumber) : undefined,
        isDraft: saveAsDraft,
        scheduledPublishAt: scheduledIso,
        publishIdOverride,
      });

      pushToast({
        type: 'success',
        title: saveAsDraft
          ? existingLiveAu
            ? 'Saved separate private draft'
            : 'Saved AU as private draft'
          : scheduledIso
            ? 'AU scheduled for publishing'
            : opts.duplicateAsNew
              ? 'Published duplicate AU copy'
              : existingLiveAu
                ? 'Updated live AU'
                : 'Published AU online',
        message: saveAsDraft && existingLiveAu
          ? 'Your live public AU remains unchanged.'
          : `Share link ID: ?au=${pubId}`,
      });
      listPublishedAus({ uid: authUser.uid })
        .then((all) =>
          syncAuthorBaselineToWriterStats(
            authUser.uid,
            all.filter((a) => a.authorId === authUser.uid)
          )
        )
        .catch(() => undefined);

      setPublishModalOpen(false);
      onPublished();
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Publishing failed',
        message: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setPublishing(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-3 sm:p-4"
      onClick={() => setPublishModalOpen(false)}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-w-3xl w-full max-h-[92vh] rounded-[24px] bg-white dark:bg-[#0A101F] border border-slate-200 dark:border-white/15 shadow-2xl overflow-hidden flex flex-col"
      >
        <div className="px-5 py-4 border-b border-slate-200 dark:border-white/10 flex items-center justify-between gap-3 shrink-0">
          <BrandLogo size={28} subtitle="Publish & Configure Online AU" />
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowPreview((v) => !v)}
              className={`px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 ${
                showPreview
                  ? 'border-sky-400 bg-sky-500/15 text-sky-400'
                  : 'border-slate-200 dark:border-white/15 text-slate-600 dark:text-slate-300'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              {showPreview ? 'Back to Form' : 'Preview Before Publish'}
            </button>
            <button
              onClick={() => setPublishModalOpen(false)}
              className="p-1.5 rounded-xl text-slate-400 hover:text-slate-900 dark:hover:text-white"
              aria-label="Close Publish modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {showPreview ? (
          <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-[#060B17]">
            <div className="rounded-2xl border border-white/10 bg-[#0D162B] p-5 space-y-2">
              <div className="text-xs font-semibold text-sky-300 uppercase">
                {category} · {status} · {visibility}
              </div>
              <h2 className="text-xl font-bold font-display text-white">{title || 'Untitled AU'}</h2>
              {subtitle && <div className="text-sm text-slate-300">{subtitle}</div>}
              <p className="text-xs text-slate-400">{synopsis}</p>
              <div className="text-[11px] font-mono-nums text-slate-400 pt-1">
                {visiblePanels.length} panels · {wordCount} words · ~{readingTimeMinutes} min read ·{' '}
                {language}
              </div>
            </div>
            <div className="flex flex-col items-center gap-6">
              {visiblePanels.slice(0, 3).map((panel) => (
                <PanelRenderer key={panel.id} panel={panel} characters={project.characters} />
              ))}
              {visiblePanels.length > 3 && (
                <div className="text-xs text-slate-400">
                  + {visiblePanels.length - 3} more panels in full online reader
                </div>
              )}
            </div>
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              executePublish();
            }}
            className="flex-1 overflow-y-auto p-5 space-y-4"
          >
            {isPublishBlocked && (
              <div className="p-3.5 rounded-2xl bg-rose-500/15 border border-rose-500/40 flex items-start gap-2.5 text-xs text-rose-200">
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-rose-300">Publishing Restricted</div>
                  <p className="text-rose-200/90 mt-0.5">
                    {restrictionReason ||
                      'Your account currently has a publishing restriction. Open Appeals & Safety from the dashboard to review or appeal.'}
                  </p>
                </div>
              </div>
            )}

            {/* Author Strip */}
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 flex items-center justify-between gap-3 text-xs">
              <div className="min-w-0">
                <div className="text-slate-500 dark:text-slate-400">
                  Publishing as
                  {existingLiveAu && (
                    <span className="ml-2 text-emerald-500 font-semibold">
                      · Live AU ({existingLiveAu.visibility})
                    </span>
                  )}
                  {existingDraftAu && (
                    <span className="ml-2 text-amber-400 font-semibold">
                      · Draft saved separately
                    </span>
                  )}
                </div>
                <div className="font-bold text-slate-900 dark:text-white flex items-center gap-2 mt-0.5">
                  <span className="truncate">
                    {myProfile?.displayName || authUser.displayName || authUser.email}
                  </span>
                  <RoleTag
                    role={userRole}
                    verifiedCreator={myProfile?.verifiedCreator}
                    compact
                  />
                </div>
              </div>
              <div className="text-right font-mono-nums text-slate-500 dark:text-slate-400 shrink-0">
                <div>{visiblePanels.length} panels · {project.characters.length} cast</div>
                <div>{wordCount} words · ~{readingTimeMinutes} min read</div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                  AU Title *
                </label>
                <input
                  required
                  maxLength={140}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 text-sm outline-none focus:border-sky-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                  Subtitle / Tagline (Optional)
                </label>
                <input
                  maxLength={200}
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  placeholder="e.g. A 3AM rainy campus AU"
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 text-sm outline-none focus:border-sky-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                Synopsis / Story Hook
              </label>
              <textarea
                rows={3}
                maxLength={1200}
                value={synopsis}
                onChange={(e) => setSynopsis(e.target.value)}
                placeholder="Write a compelling summary for readers..."
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 text-xs outline-none focus:border-sky-500 resize-none"
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                  Category / Genre
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 text-xs outline-none"
                >
                  {genreOptions.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                  Story Status
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as AuStoryStatus)}
                  className="w-full px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 text-xs outline-none"
                >
                  <option value="ongoing">Ongoing</option>
                  <option value="completed">Completed</option>
                  <option value="hiatus">Hiatus</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                  Visibility
                </label>
                <select
                  value={visibility}
                  onChange={(e) => setVisibility(e.target.value as AuVisibility)}
                  className="w-full px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 text-xs outline-none"
                >
                  <option value="public">Public (Explore)</option>
                  <option value="unlisted">Unlisted (Link Only)</option>
                  <option value="private">Private (Only Me)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                  Direction
                </label>
                <select
                  value={readingDirection}
                  onChange={(e) => setReadingDirection(e.target.value as ReadingDirection)}
                  className="w-full px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 text-xs outline-none"
                >
                  <option value="ltr">Left to Right</option>
                  <option value="rtl">Right to Left</option>
                  <option value="vertical">Vertical Scroll</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                  Tags (comma-separated)
                </label>
                <input
                  value={tagsText}
                  onChange={(e) => setTagsText(e.target.value)}
                  placeholder="angst, slowburn, campus"
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 text-xs outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                  Content / Trigger Warnings (comma-separated)
                </label>
                <input
                  value={warningsText}
                  onChange={(e) => setWarningsText(e.target.value)}
                  placeholder="e.g. mild language, spoilers"
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 text-xs outline-none"
                />
              </div>
            </div>

            {/* Cover & Banner Uploads */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Cover Image (URL or Upload)
                  </label>
                  {coverImageUrl && (
                    <button
                      type="button"
                      onClick={() => setCoverImageUrl('')}
                      className="text-[11px] font-semibold text-rose-400 hover:underline"
                    >
                      Clear
                    </button>
                  )}
                </div>
                <div className="flex gap-1.5">
                  <input
                    value={coverImageUrl}
                    onChange={(e) => setCoverImageUrl(e.target.value)}
                    placeholder="https://... or upload"
                    className="flex-1 min-w-0 px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 text-xs outline-none"
                  />
                  <label className="px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-white/15 text-xs cursor-pointer hover:border-sky-400 flex items-center gap-1 shrink-0">
                    <ImagePlus className="w-3.5 h-3.5 text-sky-400" />
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleUploadImage(e, setCoverImageUrl)}
                    />
                  </label>
                </div>
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Banner Image (URL or Upload)
                  </label>
                  {bannerImageUrl && (
                    <button
                      type="button"
                      onClick={() => setBannerImageUrl('')}
                      className="text-[11px] font-semibold text-rose-400 hover:underline"
                    >
                      Clear
                    </button>
                  )}
                </div>
                <div className="flex gap-1.5">
                  <input
                    value={bannerImageUrl}
                    onChange={(e) => setBannerImageUrl(e.target.value)}
                    placeholder="https://... or upload"
                    className="flex-1 min-w-0 px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 text-xs outline-none"
                  />
                  <label className="px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-white/15 text-xs cursor-pointer hover:border-sky-400 flex items-center gap-1 shrink-0">
                    <ImagePlus className="w-3.5 h-3.5 text-sky-400" />
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleUploadImage(e, setBannerImageUrl)}
                    />
                  </label>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                  Language
                </label>
                <input
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                  Chapters / Parts
                </label>
                <input
                  type="number"
                  min={1}
                  max={500}
                  value={chapterCount}
                  onChange={(e) => setChapterCount(Math.max(1, Number(e.target.value) || 1))}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 outline-none"
                />
              </div>
              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1">
                    <CalendarClock className="w-3.5 h-3.5 text-sky-400" />
                    Schedule Publish
                  </label>
                  {scheduledPublishAt && (
                    <button
                      type="button"
                      onClick={() => setScheduledPublishAt('')}
                      className="text-[11px] font-semibold text-rose-400 hover:underline"
                    >
                      Clear
                    </button>
                  )}
                </div>
                <input
                  type="datetime-local"
                  value={scheduledPublishAt}
                  onChange={(e) => setScheduledPublishAt(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 outline-none"
                />
              </div>
            </div>

            {/* Series & Chapter Linking */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs p-3 rounded-2xl bg-slate-50/80 dark:bg-[#0D1424]/70 border border-slate-200 dark:border-white/10">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1 flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-sky-400" />
                  Series Name (Optional — links chapters with Prev/Next navigation)
                </label>
                <input
                  list="auverse-series-list"
                  maxLength={120}
                  value={seriesTitle}
                  onChange={(e) => setSeriesTitle(e.target.value)}
                  placeholder="e.g. Midnight Express AU"
                  className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#081022] border border-slate-200 dark:border-white/10 outline-none focus:border-sky-500"
                />
                <datalist id="auverse-series-list">
                  {existingSeriesTitles.map((s) => (
                    <option key={s} value={s} />
                  ))}
                </datalist>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                  Chapter #
                </label>
                <input
                  type="number"
                  min={1}
                  max={999}
                  disabled={!seriesTitle.trim()}
                  value={chapterNumber}
                  onChange={(e) => setChapterNumber(Math.max(1, Number(e.target.value) || 1))}
                  className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#081022] border border-slate-200 dark:border-white/10 outline-none disabled:opacity-45"
                />
              </div>
            </div>

            <div className="pt-3 border-t border-slate-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-sky-400" />
                Generates shareable public URL & updates live author profile metadata.
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={publishing || isPublishBlocked}
                  onClick={() => executePublish({ draft: true })}
                  className="px-3 py-2 rounded-xl border border-slate-200 dark:border-white/15 text-xs font-semibold hover:border-sky-400 disabled:opacity-45 flex items-center gap-1.5"
                >
                  <FileEdit className="w-3.5 h-3.5" />
                  Save Draft
                </button>
                <button
                  type="button"
                  disabled={publishing || isPublishBlocked}
                  onClick={() => executePublish({ duplicateAsNew: true, draft: false })}
                  className="px-3 py-2 rounded-xl border border-slate-200 dark:border-white/15 text-xs font-semibold hover:border-sky-400 disabled:opacity-45 flex items-center gap-1.5"
                  title="Publish as a separate standalone AU entry"
                >
                  <CopyPlus className="w-3.5 h-3.5" />
                  Publish Copy
                </button>
                <button
                  type="submit"
                  disabled={publishing || isPublishBlocked}
                  className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-slate-950 text-xs font-semibold flex items-center gap-1.5"
                >
                  <Globe className="w-3.5 h-3.5" />
                  {publishing ? 'Publishing...' : 'Publish Online'}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
