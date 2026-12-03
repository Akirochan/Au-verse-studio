import React, { useCallback, useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Heart,
  MessageSquare,
  Rows3,
  Send,
  Square,
  Trash2,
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
import { useStudioStore } from '../../store/useStudioStore';
import { PanelRenderer } from '../templates/PanelRenderer';
import { RoleTag } from '../RoleTag';

export function OnlineAuReaderModal({
  au,
  onClose,
  authUser,
  userRole,
  isAdmin,
  onDeleted,
}: {
  au: PublishedAuRecord | null;
  onClose: () => void;
  authUser: { uid: string; displayName: string | null; email: string | null; photoURL: string | null };
  userRole: UserRole;
  isAdmin: boolean;
  onDeleted: (publishId: string) => void;
}) {
  const { pushToast } = useStudioStore();

  const [readerMode, setReaderMode] = useState<'scroll' | 'slides'>('scroll');
  const [slideIdx, setSlideIdx] = useState(0);
  const [likesCount, setLikesCount] = useState(0);
  const [likedByMe, setLikedByMe] = useState(false);
  const [togglingLike, setTogglingLike] = useState(false);

  const [comments, setComments] = useState<PublishedAuCommentRecord[]>([]);
  const [commentText, setCommentText] = useState('');
  const [postingComment, setPostingComment] = useState(false);
  const [deletingAu, setDeletingAu] = useState(false);

  const loadInteractions = useCallback(async () => {
    if (!au) return;
    try {
      const [likeInfo, commentList] = await Promise.all([
        fetchPublishedAuLikes(au.id, authUser.uid),
        listPublishedAuComments(au.id),
      ]);
      setLikesCount(likeInfo.count);
      setLikedByMe(likeInfo.likedByMe);
      setComments(commentList);
    } catch {
      // Ignore network hiccup
    }
  }, [au, authUser.uid]);

  useEffect(() => {
    if (au) {
      setSlideIdx(0);
      loadInteractions();
    }
  }, [au, loadInteractions]);

  if (!au) return null;

  const sortedPanels = [...au.panels].sort((a, b) => a.order - b.order);
  const safeSlideIdx = Math.min(slideIdx, Math.max(0, sortedPanels.length - 1));
  const canDeleteAu = au.authorId === authUser.uid || isAdmin;

  const handleToggleLike = async () => {
    if (togglingLike) return;
    setTogglingLike(true);
    try {
      const nowLiked = await togglePublishedAuLike(au.id, authUser.uid, likedByMe);
      setLikedByMe(nowLiked);
      setLikesCount((c) => Math.max(0, c + (nowLiked ? 1 : -1)));
    } catch {
      pushToast({ type: 'error', title: 'Could not update like' });
    } finally {
      setTogglingLike(false);
    }
  };

  const handlePostComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    setPostingComment(true);
    try {
      await addPublishedAuComment(au.id, {
        authorId: authUser.uid,
        authorName: authUser.displayName || authUser.email?.split('@')[0] || 'Creator',
        authorRole: userRole,
        text: commentText.trim(),
      });
      setCommentText('');
      const latest = await listPublishedAuComments(au.id);
      setComments(latest);
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Could not post comment',
        message: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setPostingComment(false);
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    try {
      await deletePublishedAuComment(au.id, commentId);
      setComments((prev) => prev.filter((c) => c.id !== commentId));
    } catch {
      pushToast({ type: 'error', title: 'Could not delete comment' });
    }
  };

  const handleUnpublish = async () => {
    setDeletingAu(true);
    try {
      await deletePublishedAu(au.id);
      pushToast({ type: 'info', title: 'Unpublished AU from Explore' });
      onDeleted(au.id);
      onClose();
    } catch {
      pushToast({ type: 'error', title: 'Failed to unpublish AU' });
    } finally {
      setDeletingAu(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#050811]/95 backdrop-blur-xl flex flex-col text-white"
      onClick={onClose}
    >
      {/* Top Reader Bar */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="px-4 sm:px-6 py-3 border-b border-white/10 flex flex-wrap items-center justify-between gap-3 shrink-0"
      >
        <div className="min-w-0">
          <div className="text-sm sm:text-base font-bold font-display flex items-center gap-2 flex-wrap">
            <span className="truncate">{au.title}</span>
            {au.featured && (
              <span className="text-[11px] font-semibold text-amber-400">★ Featured</span>
            )}
          </div>
          <div className="text-xs text-slate-400 flex items-center gap-2 flex-wrap mt-0.5">
            <span>By {au.authorName}</span>
            <RoleTag role={au.authorRole} compact />
            <span aria-hidden="true">·</span>
            <span>{au.category}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-nums">{sortedPanels.length} panels</span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center gap-1 p-0.5 rounded-xl bg-white/5 border border-white/10">
            <button
              onClick={() => setReaderMode('scroll')}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium flex items-center gap-1 ${
                readerMode === 'scroll' ? 'bg-sky-500 text-slate-950 font-semibold' : 'text-slate-300'
              }`}
            >
              <Rows3 className="w-3.5 h-3.5" /> Thread
            </button>
            <button
              onClick={() => setReaderMode('slides')}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium flex items-center gap-1 ${
                readerMode === 'slides' ? 'bg-sky-500 text-slate-950 font-semibold' : 'text-slate-300'
              }`}
            >
              <Square className="w-3.5 h-3.5" /> Slides
            </button>
          </div>

          <button
            onClick={handleToggleLike}
            disabled={togglingLike}
            className={`px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-colors ${
              likedByMe
                ? 'border-rose-500/50 bg-rose-500/15 text-rose-300'
                : 'border-white/15 hover:border-rose-400 text-slate-200'
            }`}
          >
            <Heart className="w-3.5 h-3.5" fill={likedByMe ? 'currentColor' : 'none'} />
            <span className="font-mono-nums">{likesCount}</span>
          </button>

          {canDeleteAu && (
            <button
              onClick={handleUnpublish}
              disabled={deletingAu}
              className="p-2 rounded-xl border border-white/15 text-slate-400 hover:text-rose-400 hover:border-rose-500/40"
              title="Unpublish AU"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10"
            aria-label="Close Reader"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Main Content + Comments */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden"
      >
        {/* Story Canvas Reader */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-8 flex flex-col items-center">
          {sortedPanels.length === 0 ? (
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
                disabled={safeSlideIdx === 0}
                onClick={() => setSlideIdx((i) => Math.max(0, i - 1))}
                className="p-2.5 sm:p-3 rounded-full bg-white/10 text-white hover:bg-white/20 disabled:opacity-30 shrink-0"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>

              <div className="flex flex-col items-center gap-2">
                <div className="text-xs font-mono-nums text-slate-400">
                  Panel {safeSlideIdx + 1} / {sortedPanels.length} · {sortedPanels[safeSlideIdx].title}
                </div>
                <PanelRenderer
                  panel={sortedPanels[safeSlideIdx]}
                  characters={au.characters}
                />
              </div>

              <button
                disabled={safeSlideIdx >= sortedPanels.length - 1}
                onClick={() =>
                  setSlideIdx((i) => Math.min(sortedPanels.length - 1, i + 1))
                }
                className="p-2.5 sm:p-3 rounded-full bg-white/10 text-white hover:bg-white/20 disabled:opacity-30 shrink-0"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          )}
        </div>

        {/* Right Synopsis & Comments Rail */}
        <aside className="w-full lg:w-80 border-t lg:border-t-0 lg:border-l border-white/10 bg-[#0A101F] flex flex-col max-h-80 lg:max-h-none shrink-0">
          <div className="p-4 border-b border-white/10 space-y-2">
            <div className="text-xs font-bold text-slate-300 uppercase tracking-wider">
              About This AU
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              {au.synopsis || 'No synopsis provided by the author.'}
            </p>
            {au.tags.length > 0 && (
              <div className="text-[11px] text-sky-400">
                {au.tags.map((t) => `#${t}`).join('  ')}
              </div>
            )}
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            <div className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
              <MessageSquare className="w-3.5 h-3.5 text-sky-400" />
              Comments ({comments.length})
            </div>

            {comments.length === 0 ? (
              <div className="text-xs text-slate-500 py-4 text-center">
                No comments yet. Leave the first reaction!
              </div>
            ) : (
              <div className="space-y-2.5">
                {comments.map((c) => {
                  const canRemove = c.authorId === authUser.uid || isAdmin;
                  return (
                    <div
                      key={c.id}
                      className="p-2.5 rounded-xl bg-white/5 border border-white/10 space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="text-[11px] font-bold flex items-center gap-1.5 min-w-0">
                          <span className="truncate">{c.authorName}</span>
                          <RoleTag role={c.authorRole} compact />
                        </div>
                        {canRemove && (
                          <button
                            onClick={() => handleDeleteComment(c.id)}
                            className="text-slate-500 hover:text-rose-400"
                            title="Delete comment"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                      <p className="text-xs text-slate-200 whitespace-pre-wrap">{c.text}</p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <form onSubmit={handlePostComment} className="p-3 border-t border-white/10 flex gap-2">
            <input
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              maxLength={600}
              placeholder="Write a comment..."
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
          </form>
        </aside>
      </div>
    </div>
  );
}
