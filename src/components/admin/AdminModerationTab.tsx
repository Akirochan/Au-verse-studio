import React, { useMemo, useState } from 'react';
import {
  Archive,
  BookOpen,
  EyeOff,
  FileText,
  Lock,
  MessageSquare,
  RotateCcw,
  Slash,
  Star,
  Tag,
  Trash2,
  Unlock,
  X,
} from 'lucide-react';
import {
  deletePublishedAu,
  deletePublishedAuComment,
  listPublishedAuComments,
  PublishedAuCommentRecord,
  PublishedAuRecord,
  togglePublishedAuFeatured,
} from '../../lib/firestoreSync';
import {
  createModerationLockForRemovedAu,
  createUserNotification,
  getFriendlyProfileErrorMessage,
  moderatePublishedAu,
  pinPublishedAuComment,
  writeAuditLog,
} from '../../lib/moderationSync';
import { useStudioStore } from '../../store/useStudioStore';
import { ModerationContentStatus } from '../../types/moderation';
import { AdminWorkspaceContext } from './adminTypes';
import { RoleTag } from '../RoleTag';
import {
  AdminActionButton,
  AdminBottomSheet,
  AdminCard,
  AdminEmptyState,
  AdminFilterChips,
  AdminSearchInput,
  AdminSkeleton,
  useSuccessPulse,
} from './AdminPrimitives';

export function AdminModerationTab({ ctx }: { ctx: AdminWorkspaceContext }) {
  const { pushToast } = useStudioStore();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ModerationContentStatus>('all');
  const [inspectAu, setInspectAu] = useState<PublishedAuRecord | null>(null);
  const [inspectComments, setInspectComments] = useState<PublishedAuCommentRecord[]>([]);
  const [loadingComments, setLoadingComments] = useState(false);

  const [editCat, setEditCat] = useState('');
  const [editTags, setEditTags] = useState('');
  const [savingMeta, setSavingMeta] = useState(false);
  const metaPulse = useSuccessPulse();

  const filteredAus = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ctx.publishedAus.filter((au) => {
      if (statusFilter !== 'all' && au.moderationStatus !== statusFilter) return false;
      if (!q) return true;
      return (
        au.title.toLowerCase().includes(q) ||
        au.authorName.toLowerCase().includes(q) ||
        au.category.toLowerCase().includes(q) ||
        au.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [ctx.publishedAus, search, statusFilter]);

  const openInspector = async (au: PublishedAuRecord) => {
    setInspectAu(au);
    setEditCat(au.category);
    setEditTags(au.tags.join(', '));
    setLoadingComments(true);
    try {
      const list = await listPublishedAuComments(au.id);
      setInspectComments(list);
    } catch {
      setInspectComments([]);
    } finally {
      setLoadingComments(false);
    }
  };

  const runAuModAction = (
    au: PublishedAuRecord,
    opts: {
      title: string;
      description: string;
      confirmLabel: string;
      destructive?: boolean;
      patch: Parameters<typeof moderatePublishedAu>[1];
      auditAction: string;
      notifyAuthor?: boolean;
    }
  ) => {
    ctx.requestConfirm({
      title: opts.title,
      description: opts.description,
      confirmLabel: opts.confirmLabel,
      destructive: opts.destructive,
      requireReason: true,
      defaultReason: 'Content moderation review.',
      onConfirm: async (reason) => {
        await moderatePublishedAu(au.id, {
          ...opts.patch,
          moderationReason: reason,
        });
        await writeAuditLog({
          actorId: ctx.authUser.uid,
          actorName: ctx.authUser.displayName || 'Staff',
          actorRole: ctx.userRole,
          action: opts.auditAction,
          targetType: 'au',
          targetId: au.id,
          targetLabel: au.title,
          reason,
        });
        if (opts.notifyAuthor) {
          await createUserNotification({
            userId: au.authorId,
            type: 'report_update',
            title: `Moderation update on "${au.title}"`,
            message: reason,
            targetType: 'au',
            targetId: au.id,
          }).catch(() => undefined);
        }
        pushToast({ type: 'success', title: `Updated "${au.title}"` });
        ctx.onPublishedChanged?.();
        await ctx.refreshAll();
        if (inspectAu?.id === au.id) {
          setInspectAu({ ...inspectAu, ...opts.patch, moderationReason: reason });
        }
      },
    });
  };

  const handleToggleFeatured = async (au: PublishedAuRecord) => {
    const next = !au.featured;
    try {
      await togglePublishedAuFeatured(au.id, next);
      await writeAuditLog({
        actorId: ctx.authUser.uid,
        actorName: ctx.authUser.displayName || 'Staff',
        actorRole: ctx.userRole,
        action: next ? 'feature_au' : 'unfeature_au',
        targetType: 'au',
        targetId: au.id,
        targetLabel: au.title,
        reason: next ? 'Featured AU on Explore feed' : 'Removed Featured status',
      });
      ctx.onPublishedChanged?.();
      await ctx.refreshAll();
      pushToast({ type: 'success', title: next ? 'AU Featured' : 'Feature removed' });
    } catch {
      pushToast({ type: 'error', title: 'Could not update featured state' });
    }
  };

  const handlePermanentDelete = (au: PublishedAuRecord) => {
    ctx.requestConfirm({
      title: `Permanently Delete AU: ${au.title}`,
      description:
        'Removes this published AU document permanently and locks its ID against republishing by the author.',
      confirmLabel: 'Delete Permanently',
      destructive: true,
      requireReason: true,
      defaultReason: 'Severe policy violation or copyright removal.',
      onConfirm: async (reason) => {
        await createModerationLockForRemovedAu({
          publishId: au.id,
          authorId: au.authorId,
          title: au.title,
          reason,
          moderatorId: ctx.authUser.uid,
        });
        await deletePublishedAu(au.id);
        await writeAuditLog({
          actorId: ctx.authUser.uid,
          actorName: ctx.authUser.displayName || 'Staff',
          actorRole: ctx.userRole,
          action: 'permanently_delete_au',
          targetType: 'au',
          targetId: au.id,
          targetLabel: au.title,
          reason,
        });
        await createUserNotification({
          userId: au.authorId,
          type: 'warning',
          title: `Your published AU "${au.title}" was removed`,
          message: reason,
        }).catch(() => undefined);
        pushToast({ type: 'info', title: 'Published AU permanently deleted' });
        setInspectAu(null);
        ctx.onPublishedChanged?.();
        await ctx.refreshAll();
      },
    });
  };

  const handleSaveTagsCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inspectAu) return;
    setSavingMeta(true);
    try {
      const tags = editTags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
        .slice(0, 15);
      await moderatePublishedAu(inspectAu.id, {
        category: editCat.trim() || inspectAu.category,
        tags,
      });
      await writeAuditLog({
        actorId: ctx.authUser.uid,
        actorName: ctx.authUser.displayName || 'Staff',
        actorRole: ctx.userRole,
        action: 'edit_au_tags_category',
        targetType: 'au',
        targetId: inspectAu.id,
        targetLabel: inspectAu.title,
        reason: `Updated category to ${editCat} and normalized tags`,
      });
      pushToast({ type: 'success', title: 'Updated AU category & tags' });
      metaPulse.triggerSuccess();
      ctx.onPublishedChanged?.();
      await ctx.refreshAll();
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Could not update AU metadata',
        message: getFriendlyProfileErrorMessage(err),
      });
    } finally {
      setSavingMeta(false);
    }
  };

  if (ctx.loading) {
    return <AdminSkeleton variant="list" count={5} />;
  }

  return (
    <div className="space-y-5">
      {/* Controls */}
      <div className="space-y-3">
        <AdminSearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search published AUs by title, author, category, or tags..."
        />
        <AdminFilterChips
          layoutId="adminModStatusChips"
          value={statusFilter}
          onChange={setStatusFilter}
          options={[
            { value: 'all', label: 'All', count: ctx.publishedAus.length },
            {
              value: 'active',
              label: 'Active',
              count: ctx.publishedAus.filter((a) => a.moderationStatus === 'active').length,
            },
            {
              value: 'hidden',
              label: 'Hidden',
              count: ctx.publishedAus.filter((a) => a.moderationStatus === 'hidden').length,
            },
            {
              value: 'removed',
              label: 'Removed',
              count: ctx.publishedAus.filter((a) => a.moderationStatus === 'removed').length,
            },
            {
              value: 'archived',
              label: 'Archived',
              count: ctx.publishedAus.filter((a) => a.moderationStatus === 'archived').length,
            },
          ]}
        />
      </div>

      {/* AU List / Cards */}
      {filteredAus.length === 0 ? (
        <AdminEmptyState
          Icon={FileText}
          title="No AUs match this filter"
          description="Try resetting your search keywords or switching the moderation status chip."
          actionLabel="Reset Filters"
          onAction={() => {
            setSearch('');
            setStatusFilter('all');
          }}
        />
      ) : (
        <div className="space-y-3">
          {filteredAus.map((au) => (
            <AdminCard
              key={au.id}
              className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-3"
            >
              <div className="min-w-0 flex-1 space-y-1">
                <div className="text-xs font-bold text-white flex items-center gap-2 flex-wrap">
                  <span className="truncate">{au.title}</span>
                  {au.featured && (
                    <span className="text-[10px] text-amber-300 font-semibold">★ Featured</span>
                  )}
                  {au.moderationStatus !== 'active' && (
                    <span className="text-[10px] uppercase font-bold text-rose-400">
                      · {au.moderationStatus}
                    </span>
                  )}
                  {au.commentsLocked && (
                    <span className="text-[10px] text-amber-300">· Comments Locked</span>
                  )}
                  {au.interactionsDisabled && (
                    <span className="text-[10px] text-amber-300">· Interactions Off</span>
                  )}
                </div>
                <div className="text-[11px] text-slate-400 flex items-center gap-1.5 flex-wrap">
                  <span>By {au.authorName}</span>
                  <RoleTag role={au.authorRole} compact />
                  <span>·</span>
                  <span>{au.category}</span>
                  <span>·</span>
                  <span className="font-mono-nums">{au.panelCount} panels</span>
                  <span>·</span>
                  <span className="font-mono-nums">{au.viewsCount} views</span>
                  <span>·</span>
                  <span className="font-mono-nums">{au.likesCount} likes</span>
                </div>
              </div>

              <div className="grid grid-cols-3 sm:flex sm:flex-wrap items-center gap-2 shrink-0">
                <AdminActionButton
                  variant="secondary"
                  onClick={() => ctx.onOpenAuReader?.(au)}
                >
                  <BookOpen className="w-4 h-4 text-sky-400 shrink-0" />
                  <span>Read</span>
                </AdminActionButton>
                <AdminActionButton
                  variant="secondary"
                  iconOnly
                  onClick={() => handleToggleFeatured(au)}
                  aria-label={au.featured ? 'Unfeature AU' : 'Feature AU'}
                  className={au.featured ? 'border-amber-400/55 text-amber-300' : ''}
                >
                  <Star
                    className="w-4 h-4"
                    fill={au.featured ? 'currentColor' : 'none'}
                  />
                </AdminActionButton>
                <AdminActionButton variant="primary" onClick={() => openInspector(au)}>
                  Moderate
                </AdminActionButton>
              </div>
            </AdminCard>
          ))}
        </div>
      )}

      {/* AU Moderation Bottom Sheet / Modal */}
      <AdminBottomSheet
        open={Boolean(inspectAu)}
        onClose={() => setInspectAu(null)}
        maxWidthClass="sm:max-w-2xl"
        zIndexClass="z-[85]"
      >
        {inspectAu && (
          <>
            <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between gap-3 shrink-0">
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-white truncate">{inspectAu.title}</h3>
                <div className="text-[11px] text-slate-400">
                  Author: {inspectAu.authorName} · Status: {inspectAu.moderationStatus}
                </div>
              </div>
              <AdminActionButton
                variant="secondary"
                iconOnly
                onClick={() => setInspectAu(null)}
                aria-label="Close moderation sheet"
              >
                <X className="w-4 h-4" />
              </AdminActionButton>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              {/* Quick Moderation Actions */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {inspectAu.moderationStatus !== 'hidden' ? (
                  <AdminActionButton
                    variant="secondary"
                    onClick={() =>
                      runAuModAction(inspectAu, {
                        title: 'Hide AU from Discovery',
                        description: 'Removes this AU from public Explore feed while retaining record.',
                        confirmLabel: 'Hide AU',
                        destructive: true,
                        patch: { moderationStatus: 'hidden', shadowHidden: true },
                        auditAction: 'hide_au',
                        notifyAuthor: true,
                      })
                    }
                  >
                    <EyeOff className="w-4 h-4 text-amber-300" /> Hide / Unlist
                  </AdminActionButton>
                ) : (
                  <AdminActionButton
                    variant="primary"
                    onClick={() =>
                      runAuModAction(inspectAu, {
                        title: 'Restore AU Visibility',
                        description: 'Returns this AU to active visibility on Explore AUs.',
                        confirmLabel: 'Restore AU',
                        patch: { moderationStatus: 'active', shadowHidden: false },
                        auditAction: 'restore_au',
                        notifyAuthor: true,
                      })
                    }
                  >
                    <RotateCcw className="w-4 h-4" /> Restore Active
                  </AdminActionButton>
                )}

                <AdminActionButton
                  variant="secondary"
                  onClick={() =>
                    runAuModAction(inspectAu, {
                      title: inspectAu.commentsLocked ? 'Unlock Comments' : 'Lock Comments',
                      description: inspectAu.commentsLocked
                        ? 'Re-enable new reader comments on this AU.'
                        : 'Prevent readers from adding new comments on this AU.',
                      confirmLabel: inspectAu.commentsLocked ? 'Unlock Comments' : 'Lock Comments',
                      patch: { commentsLocked: !inspectAu.commentsLocked },
                      auditAction: inspectAu.commentsLocked ? 'unlock_comments' : 'lock_comments',
                    })
                  }
                >
                  {inspectAu.commentsLocked ? (
                    <>
                      <Unlock className="w-4 h-4 text-emerald-400" /> Unlock Comments
                    </>
                  ) : (
                    <>
                      <Lock className="w-4 h-4 text-amber-400" /> Lock Comments
                    </>
                  )}
                </AdminActionButton>

                <AdminActionButton
                  variant="secondary"
                  onClick={() =>
                    runAuModAction(inspectAu, {
                      title: inspectAu.interactionsDisabled
                        ? 'Enable Interactions'
                        : 'Disable Interactions',
                      description: 'Toggle likes, favorites, reposts, and comments on this AU.',
                      confirmLabel: inspectAu.interactionsDisabled ? 'Enable' : 'Disable',
                      patch: { interactionsDisabled: !inspectAu.interactionsDisabled },
                      auditAction: inspectAu.interactionsDisabled
                        ? 'enable_interactions'
                        : 'disable_interactions',
                    })
                  }
                >
                  <Slash className="w-4 h-4 text-sky-400" />
                  {inspectAu.interactionsDisabled ? 'Enable Interactions' : 'Disable Interactions'}
                </AdminActionButton>

                <AdminActionButton
                  variant="secondary"
                  onClick={() =>
                    runAuModAction(inspectAu, {
                      title: 'Archive AU',
                      description: 'Marks this AU as archived by staff.',
                      confirmLabel: 'Archive AU',
                      patch: { moderationStatus: 'archived', archived: true },
                      auditAction: 'archive_au',
                    })
                  }
                >
                  <Archive className="w-4 h-4" /> Archive AU
                </AdminActionButton>

                <AdminActionButton
                  variant="danger"
                  onClick={() =>
                    runAuModAction(inspectAu, {
                      title: 'Soft Remove AU',
                      description: 'Hides and marks AU as removed for policy violation.',
                      confirmLabel: 'Remove AU',
                      destructive: true,
                      patch: { moderationStatus: 'removed', shadowHidden: true },
                      auditAction: 'soft_remove_au',
                      notifyAuthor: true,
                    })
                  }
                >
                  <Trash2 className="w-4 h-4" /> Soft Remove
                </AdminActionButton>

                {ctx.can('delete_content') && (
                  <AdminActionButton
                    variant="danger"
                    onClick={() => handlePermanentDelete(inspectAu)}
                  >
                    <Trash2 className="w-4 h-4" /> Permanent Delete
                  </AdminActionButton>
                )}
              </div>

              {/* Edit Category & Tags */}
              <form
                onSubmit={handleSaveTagsCategory}
                className="p-4 rounded-xl bg-white/[0.03] border border-white/10 space-y-3"
              >
                <div className="text-xs font-bold text-white flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5 text-sky-400" /> Edit Category & Tags
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    value={editCat}
                    onChange={(e) => setEditCat(e.target.value)}
                    placeholder="Category"
                    className="min-h-[44px] px-3 py-2 rounded-[12px] bg-slate-950/75 border border-sky-400/20 text-xs text-white outline-none focus:border-sky-400"
                  />
                  <input
                    value={editTags}
                    onChange={(e) => setEditTags(e.target.value)}
                    placeholder="Comma-separated tags"
                    className="min-h-[44px] px-3 py-2 rounded-[12px] bg-slate-950/75 border border-sky-400/20 text-xs text-white outline-none focus:border-sky-400"
                  />
                </div>
                <div className="flex justify-end">
                  <AdminActionButton
                    type="submit"
                    variant="primary"
                    loading={savingMeta}
                    success={metaPulse.success}
                  >
                    Update Metadata
                  </AdminActionButton>
                </div>
              </form>

              {/* Reader Comments Moderation */}
              <div className="space-y-2.5">
                <div className="text-xs font-bold text-white flex items-center gap-1.5">
                  <MessageSquare className="w-3.5 h-3.5 text-sky-400" />
                  Comments on this AU ({inspectComments.length})
                </div>
                {loadingComments ? (
                  <AdminSkeleton variant="list" count={2} />
                ) : inspectComments.length === 0 ? (
                  <div className="text-xs text-slate-500 py-3">
                    No comments posted on this AU.
                  </div>
                ) : (
                  inspectComments.map((c) => (
                    <div
                      key={c.id}
                      className="p-3 rounded-xl bg-white/[0.03] border border-white/10 flex flex-col sm:flex-row sm:items-start justify-between gap-2.5"
                    >
                      <div className="min-w-0">
                        <div className="text-[11px] font-bold text-white flex items-center gap-1.5">
                          <span>{c.authorName}</span>
                          <RoleTag role={c.authorRole} compact />
                          {c.pinned && <span className="text-amber-300">· Pinned</span>}
                        </div>
                        <p className="text-xs text-slate-300 mt-1">{c.text}</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <AdminActionButton
                          variant="secondary"
                          onClick={async () => {
                            try {
                              await pinPublishedAuComment(inspectAu.id, c.id, !c.pinned);
                              setInspectComments((prev) =>
                                prev.map((item) =>
                                  item.id === c.id ? { ...item, pinned: !c.pinned } : item
                                )
                              );
                            } catch (err) {
                              pushToast({
                                type: 'error',
                                title: 'Failed to update comment pin',
                                message: getFriendlyProfileErrorMessage(err),
                              });
                            }
                          }}
                        >
                          {c.pinned ? 'Unpin' : 'Pin'}
                        </AdminActionButton>
                        <AdminActionButton
                          variant="danger"
                          iconOnly
                          onClick={async () => {
                            try {
                              await deletePublishedAuComment(inspectAu.id, c.id);
                              await writeAuditLog({
                                actorId: ctx.authUser.uid,
                                actorName: ctx.authUser.displayName || 'Staff',
                                actorRole: ctx.userRole,
                                action: 'delete_comment',
                                targetType: 'comment',
                                targetId: c.id,
                                targetLabel: c.text.slice(0, 60),
                                reason: 'Comment removed by moderator',
                              });
                              setInspectComments((prev) => prev.filter((item) => item.id !== c.id));
                              pushToast({ type: 'info', title: 'Comment deleted' });
                            } catch (err) {
                              pushToast({
                                type: 'error',
                                title: 'Failed to delete comment',
                                message: getFriendlyProfileErrorMessage(err),
                              });
                            }
                          }}
                          aria-label="Delete comment"
                        >
                          <Trash2 className="w-4 h-4" />
                        </AdminActionButton>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </>
        )}
      </AdminBottomSheet>
    </div>
  );
}
