import React, { useEffect, useState } from 'react';
import { Globe, Sparkles, X } from 'lucide-react';
import { useStudioStore } from '../../store/useStudioStore';
import { publishProjectOnline, UserRole } from '../../lib/firestoreSync';
import { BrandLogo } from '../BrandLogo';
import { RoleTag } from '../RoleTag';

const GENRE_OPTIONS = [
  'Campus Romance',
  'Social Thread',
  'Visual AU',
  'Thriller / Drama',
  'Slice of Life',
  'Fantasy / Sci-Fi',
  'Mystery',
  'General AU',
];

export function PublishAuModal({
  authUser,
  userRole,
  onPublished,
}: {
  authUser: { uid: string; displayName: string | null; email: string | null; photoURL: string | null };
  userRole: UserRole;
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

  const [title, setTitle] = useState('');
  const [synopsis, setSynopsis] = useState('');
  const [category, setCategory] = useState('General AU');
  const [tagsText, setTagsText] = useState('');
  const [publishing, setPublishing] = useState(false);

  useEffect(() => {
    if (isPublishModalOpen && project) {
      setTitle(project.name || 'Untitled AU');
      setSynopsis(project.description || '');
      setCategory(project.category || 'General AU');
      setTagsText((project.tags || []).join(', '));
    }
  }, [isPublishModalOpen, project]);

  if (!isPublishModalOpen || !project) return null;

  const visiblePanelsCount = project.panels.filter((p) => !p.hidden).length;

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (visiblePanelsCount === 0) {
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
        .slice(0, 10);

      await publishProjectOnline({
        project,
        authorId: authUser.uid,
        authorName: authUser.displayName || authUser.email?.split('@')[0] || 'AU Creator',
        authorRole: userRole,
        authorPhotoUrl: authUser.photoURL,
        title,
        synopsis,
        category,
        tags,
      });

      pushToast({
        type: 'success',
        title: 'Published AU online',
        message: 'Creators can now read, like, and comment on your AU in Explore AUs.',
      });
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
        className="max-w-lg w-full rounded-[24px] bg-white dark:bg-[#0A101F] border border-slate-200 dark:border-white/15 shadow-2xl overflow-hidden flex flex-col"
      >
        <div className="px-5 py-4 border-b border-slate-200 dark:border-white/10 flex items-center justify-between gap-3">
          <BrandLogo size={28} subtitle="Publish AU Online" />
          <button
            onClick={() => setPublishModalOpen(false)}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-900 dark:hover:text-white"
            aria-label="Close Publish modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handlePublish} className="p-5 space-y-4">
          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 flex items-center justify-between gap-3 text-xs">
            <div className="min-w-0">
              <div className="text-slate-500 dark:text-slate-400">Publishing as</div>
              <div className="font-bold text-slate-900 dark:text-white flex items-center gap-2 mt-0.5">
                <span className="truncate">{authUser.displayName || authUser.email}</span>
                <RoleTag role={userRole} compact />
              </div>
            </div>
            <div className="text-right font-mono-nums text-slate-500 dark:text-slate-400 shrink-0">
              <div>{visiblePanelsCount} panels</div>
              <div>{project.characters.length} cast</div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
              AU Title
            </label>
            <input
              required
              maxLength={140}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Give your AU story a catchy title..."
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 text-sm outline-none focus:border-sky-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                Genre / Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 text-xs font-medium outline-none focus:border-sky-500"
              >
                {GENRE_OPTIONS.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                Tags (comma separated)
              </label>
              <input
                value={tagsText}
                onChange={(e) => setTagsText(e.target.value)}
                placeholder="angst, slowburn, campus"
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 text-xs outline-none focus:border-sky-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
              Synopsis / Hook
            </label>
            <textarea
              rows={3}
              maxLength={800}
              value={synopsis}
              onChange={(e) => setSynopsis(e.target.value)}
              placeholder="Write a short blurb or trigger warning for readers..."
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 text-xs outline-none focus:border-sky-500 resize-none"
            />
          </div>

          <div className="pt-2 flex items-center justify-between gap-3">
            <span className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-sky-400" />
              Re-publishing updates your existing online AU.
            </span>
            <button
              type="submit"
              disabled={publishing}
              className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-slate-950 text-xs font-semibold flex items-center gap-1.5 shrink-0"
            >
              <Globe className="w-3.5 h-3.5" />
              {publishing ? 'Publishing...' : 'Publish Online'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
