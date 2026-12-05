import React, { useState } from 'react';
import { AlertTriangle, Megaphone, Pin, Plus, Trash2 } from 'lucide-react';
import {
  AnnouncementCategory,
  deleteAnnouncement,
  publishAnnouncement,
  updateAnnouncement,
} from '../../lib/firestoreSync';
import {
  broadcastAnnouncementNotifications,
  getFriendlyProfileErrorMessage,
  writeAuditLog,
} from '../../lib/moderationSync';
import { useStudioStore } from '../../store/useStudioStore';
import { AnnouncementRecord, isFullAdminRole } from '../../types/moderation';
import { AdminWorkspaceContext } from './adminTypes';
import { RoleTag } from '../RoleTag';
import {
  AdminActionButton,
  AdminCard,
  AdminEmptyState,
  AdminSkeleton,
  AdminToggle,
  useSuccessPulse,
} from './AdminPrimitives';

const CATEGORIES: AnnouncementCategory[] = [
  'Announcement',
  'Website News',
  'Update',
  'Patch Notes',
  'Event',
  'Maintenance Notice',
  'Community Guidelines',
  'Emergency Notice',
];

export function AdminAnnouncementsTab({ ctx }: { ctx: AdminWorkspaceContext }) {
  const { pushToast } = useStudioStore();
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [category, setCategory] = useState<AnnouncementCategory>('Announcement');
  const [pinned, setPinned] = useState(false);
  const [emergency, setEmergency] = useState(false);
  const [targetAudience, setTargetAudience] =
    useState<AnnouncementRecord['targetAudience']>('everyone');
  const [scheduledFor, setScheduledFor] = useState('');
  const [actionLabel, setActionLabel] = useState('');
  const [actionUrl, setActionUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const publishPulse = useSuccessPulse();

  const canSendAnnouncements =
    (isFullAdminRole(ctx.userRole) || ctx.userRole === 'community_manager') &&
    (ctx.can('send_announcements') || ctx.can('edit_announcements'));

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSendAnnouncements) {
      pushToast({
        type: 'error',
        title: 'Insufficient clearance',
        message: 'Only Admins, Owners, and Community Managers can broadcast announcements.',
      });
      return;
    }
    if (!title.trim() || !body.trim()) return;
    setSubmitting(true);
    try {
      const me = ctx.users.find((u) => u.uid === ctx.authUser.uid);
      const authorName = me?.displayName || ctx.authUser.displayName || 'arce';
      const authorUsername = me?.username || 'arce';
      const authorPhotoUrl = me?.photoURL || ctx.authUser.photoURL || undefined;
      const nowIso = new Date().toISOString();

      const id = await publishAnnouncement({
        title: title.trim(),
        body: body.trim(),
        category,
        authorId: ctx.authUser.uid,
        authorName,
        authorUsername,
        authorRole: ctx.userRole,
        authorPhotoUrl,
        pinned,
        emergency,
        active: true,
        targetAudience,
        scheduledFor: scheduledFor || undefined,
        actionLabel: actionLabel.trim() || undefined,
        actionUrl: actionUrl.trim() || undefined,
      });

      const publishedRecord: AnnouncementRecord = {
        id,
        title: title.trim(),
        body: body.trim(),
        category,
        authorId: ctx.authUser.uid,
        authorName,
        authorUsername,
        authorRole: ctx.userRole,
        authorPhotoUrl,
        pinned,
        emergency,
        active: true,
        targetAudience,
        targetUserIds: [],
        scheduledFor: scheduledFor || undefined,
        actionLabel: actionLabel.trim() || undefined,
        actionUrl: actionUrl.trim() || undefined,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      const sentCount = await broadcastAnnouncementNotifications({
        announcement: publishedRecord,
        recipients: ctx.users,
      }).catch(() => 0);

      await writeAuditLog({
        actorId: ctx.authUser.uid,
        actorName: ctx.authUser.displayName || 'Staff',
        actorRole: ctx.userRole,
        action: 'publish_announcement',
        targetType: 'announcement',
        targetId: id,
        targetLabel: title.trim(),
        reason: `Broadcast ${category} to ${targetAudience} (notified ${sentCount} users)`,
      });

      setTitle('');
      setBody('');
      setPinned(false);
      setEmergency(false);
      setScheduledFor('');
      setActionLabel('');
      setActionUrl('');
      publishPulse.triggerSuccess();
      pushToast({
        type: 'success',
        title: 'Announcement published',
        message:
          sentCount > 0
            ? `Delivered as an important notification to ${sentCount} accounts.`
            : 'Added to Notification Center & global banner queue.',
      });
      ctx.onAnnouncementChanged?.();
      await ctx.refreshAll();
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Failed to publish announcement',
        message: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (ctx.loading) {
    return <AdminSkeleton variant="cards" count={3} />;
  }

  return (
    <div className="space-y-6">
      {!canSendAnnouncements && (
        <AdminCard className="p-4 border-amber-400/35 bg-amber-500/10 text-xs text-amber-200">
          Global announcements are managed by Owners, Admins, and Community Managers.
        </AdminCard>
      )}
      {canSendAnnouncements && (
      <AdminCard className="p-4 sm:p-5">
        <form onSubmit={handlePublish} className="space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h3 className="text-sm font-bold font-display text-white flex items-center gap-2">
              <Megaphone className="w-4 h-4 text-sky-400" />
              Create or Schedule Global Announcement
            </h3>
            <span className="text-[11px] text-slate-400">
              Publishes banner + delivers Important Notification to Notification Center
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              required
              maxLength={140}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Announcement headline..."
              className="sm:col-span-2 min-h-[44px] px-3.5 py-2 rounded-[12px] bg-slate-950/75 border border-sky-400/20 text-xs text-white outline-none focus:border-sky-400"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as AnnouncementCategory)}
              className="min-h-[44px] px-3.5 py-2 rounded-[12px] bg-slate-950/75 border border-sky-400/20 text-xs text-white outline-none focus:border-sky-400"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <textarea
            required
            rows={3}
            maxLength={1200}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Write the message shown inside the floating announcement banner & important notifications..."
            className="w-full px-3.5 py-2.5 rounded-[12px] bg-slate-950/75 border border-sky-400/20 text-xs text-white outline-none focus:border-sky-400 resize-none"
          />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs items-end">
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Target Audience</label>
              <select
                value={targetAudience}
                onChange={(e) =>
                  setTargetAudience(e.target.value as AnnouncementRecord['targetAudience'])
                }
                className="w-full min-h-[44px] px-3.5 py-2 rounded-[12px] bg-slate-950/75 border border-sky-400/20 text-white outline-none focus:border-sky-400"
              >
                <option value="everyone">All Signed-in Users</option>
                <option value="verified_creators">Verified Creators Only</option>
                <option value="moderators">Moderators & Staff Only</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">
                Schedule Publish (Optional)
              </label>
              <input
                type="datetime-local"
                value={scheduledFor}
                onChange={(e) => setScheduledFor(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-[12px] bg-slate-950/75 border border-sky-400/20 text-white outline-none focus:border-sky-400"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <AdminToggle
                checked={pinned}
                onChange={setPinned}
                label="Pin"
              />
              <AdminToggle
                checked={emergency}
                onChange={setEmergency}
                accentDanger
                label="Emergency"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              value={actionLabel}
              onChange={(e) => setActionLabel(e.target.value)}
              placeholder="Optional CTA Label (e.g. Read Patch Notes)"
              className="min-h-[44px] px-3.5 py-2 rounded-[12px] bg-slate-950/75 border border-sky-400/20 text-xs text-white outline-none focus:border-sky-400"
            />
            <input
              value={actionUrl}
              onChange={(e) => setActionUrl(e.target.value)}
              placeholder="Optional CTA URL (https://...)"
              className="min-h-[44px] px-3.5 py-2 rounded-[12px] bg-slate-950/75 border border-sky-400/20 text-xs text-white outline-none focus:border-sky-400"
            />
          </div>

          <div className="flex justify-end">
            <AdminActionButton
              type="submit"
              variant="primary"
              loading={submitting}
              success={publishPulse.success}
            >
              <Plus className="w-4 h-4" />
              {submitting ? 'Broadcasting...' : 'Publish Announcement'}
            </AdminActionButton>
          </div>
        </form>
      </AdminCard>
      )}

      {/* Active & Scheduled Announcements List */}
      <div className="space-y-3">
        {ctx.announcements.map((ann) => (
          <AdminCard
            key={ann.id}
            className="p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3"
          >
            <div className="space-y-1 min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap text-xs">
                <span className="font-bold text-sky-300 uppercase text-[10px]">
                  {ann.category}
                </span>
                {ann.pinned && (
                  <span className="text-[10px] text-amber-300 inline-flex items-center gap-1">
                    <Pin className="w-3 h-3" /> Pinned
                  </span>
                )}
                {ann.emergency && (
                  <span className="text-[10px] text-rose-400 inline-flex items-center gap-1 font-semibold">
                    <AlertTriangle className="w-3 h-3" /> Emergency Important
                  </span>
                )}
                {!ann.active && <span className="text-[10px] text-slate-400">Paused</span>}
                <span className="text-[10px] text-slate-400">· Audience: {ann.targetAudience}</span>
              </div>
              <div className="text-sm font-bold text-white">{ann.title}</div>
              <p className="text-xs text-slate-300 whitespace-pre-wrap">{ann.body}</p>
              <div className="text-[11px] text-slate-400 flex items-center gap-2 flex-wrap pt-1">
                <span>by {ann.authorName}</span>
                <RoleTag role={ann.authorRole} compact />
                <span>·</span>
                <span>{new Date(ann.createdAt).toLocaleString()}</span>
              </div>
            </div>

            {canSendAnnouncements && (
            <div className="flex items-center gap-2 shrink-0">
              <AdminActionButton
                variant="secondary"
                iconOnly
                onClick={async () => {
                  try {
                    await updateAnnouncement(ann.id, { pinned: !ann.pinned });
                    ctx.onAnnouncementChanged?.();
                    await ctx.refreshAll();
                  } catch (err) {
                    pushToast({
                      type: 'error',
                      title: 'Failed to update announcement',
                      message: getFriendlyProfileErrorMessage(err),
                    });
                  }
                }}
                className={ann.pinned ? 'border-amber-400/55 text-amber-300' : ''}
                aria-label="Toggle pin announcement"
              >
                <Pin className="w-4 h-4" />
              </AdminActionButton>
              <AdminActionButton
                variant="secondary"
                onClick={async () => {
                  try {
                    const nextActive = !ann.active;
                    await updateAnnouncement(ann.id, { active: nextActive });
                    if (nextActive) {
                      await broadcastAnnouncementNotifications({
                        announcement: { ...ann, active: true },
                        recipients: ctx.users,
                      }).catch(() => undefined);
                    }
                    ctx.onAnnouncementChanged?.();
                    await ctx.refreshAll();
                  } catch (err) {
                    pushToast({
                      type: 'error',
                      title: 'Failed to update announcement',
                      message: getFriendlyProfileErrorMessage(err),
                    });
                  }
                }}
              >
                {ann.active ? 'Pause' : 'Resume'}
              </AdminActionButton>
              <AdminActionButton
                variant="danger"
                iconOnly
                onClick={async () => {
                  try {
                    await deleteAnnouncement(ann.id);
                    await writeAuditLog({
                      actorId: ctx.authUser.uid,
                      actorName: ctx.authUser.displayName || 'Staff',
                      actorRole: ctx.userRole,
                      action: 'delete_announcement',
                      targetType: 'announcement',
                      targetId: ann.id,
                      targetLabel: ann.title,
                      reason: 'Deleted announcement banner',
                    });
                    ctx.onAnnouncementChanged?.();
                    await ctx.refreshAll();
                    pushToast({ type: 'info', title: 'Announcement deleted' });
                  } catch (err) {
                    pushToast({
                      type: 'error',
                      title: 'Failed to delete announcement',
                      message: getFriendlyProfileErrorMessage(err),
                    });
                  }
                }}
                aria-label="Delete announcement"
              >
                <Trash2 className="w-4 h-4" />
              </AdminActionButton>
            </div>
            )}
          </AdminCard>
        ))}
        {ctx.announcements.length === 0 && (
          <AdminEmptyState
            Icon={Megaphone}
            title="No announcements published yet"
            description="Announcements you create above appear as top banners and important notifications for users."
          />
        )}
      </div>
    </div>
  );
}
