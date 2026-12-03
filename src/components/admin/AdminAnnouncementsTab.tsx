import React, { useState } from 'react';
import { AlertTriangle, Megaphone, Pin, Plus, Trash2 } from 'lucide-react';
import {
  AnnouncementCategory,
  deleteAnnouncement,
  publishAnnouncement,
  updateAnnouncement,
} from '../../lib/firestoreSync';
import { writeAuditLog } from '../../lib/moderationSync';
import { useStudioStore } from '../../store/useStudioStore';
import { AnnouncementRecord } from '../../types/moderation';
import { AdminWorkspaceContext } from './adminTypes';
import { RoleTag } from '../RoleTag';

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

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;
    setSubmitting(true);
    try {
      const me = ctx.users.find((u) => u.uid === ctx.authUser.uid);
      const id = await publishAnnouncement({
        title: title.trim(),
        body: body.trim(),
        category,
        authorId: ctx.authUser.uid,
        authorName: me?.displayName || ctx.authUser.displayName || 'arce',
        authorUsername: me?.username || 'arce',
        authorRole: ctx.userRole,
        authorPhotoUrl: me?.photoURL || ctx.authUser.photoURL || undefined,
        pinned,
        emergency,
        active: true,
        targetAudience,
        scheduledFor: scheduledFor || undefined,
        actionLabel: actionLabel.trim() || undefined,
        actionUrl: actionUrl.trim() || undefined,
      });
      await writeAuditLog({
        actorId: ctx.authUser.uid,
        actorName: ctx.authUser.displayName || 'Staff',
        actorRole: ctx.userRole,
        action: 'publish_announcement',
        targetType: 'announcement',
        targetId: id,
        targetLabel: title.trim(),
        reason: `Broadcast ${category} to ${targetAudience}`,
      });
      setTitle('');
      setBody('');
      setPinned(false);
      setEmergency(false);
      setScheduledFor('');
      setActionLabel('');
      setActionUrl('');
      pushToast({ type: 'success', title: 'Announcement published' });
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

  return (
    <div className="space-y-6">
      <form
        onSubmit={handlePublish}
        className="p-5 rounded-2xl bg-[#0D162B]/85 border border-white/10 space-y-4"
      >
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h3 className="text-sm font-bold font-display text-white flex items-center gap-2">
            <Megaphone className="w-4 h-4 text-sky-400" />
            Create or Schedule Global Announcement Banner
          </h3>
          <span className="text-[11px] text-slate-400">
            Slides down cleanly for 10s with glassmorphism banner + automatic queue
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            required
            maxLength={140}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Announcement headline..."
            className="sm:col-span-2 px-3 py-2 rounded-xl bg-slate-950/70 border border-white/15 text-xs text-white outline-none focus:border-sky-400"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as AnnouncementCategory)}
            className="px-3 py-2 rounded-xl bg-slate-950/70 border border-white/15 text-xs text-white outline-none"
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
          placeholder="Write the message shown inside the floating announcement banner..."
          className="w-full px-3 py-2 rounded-xl bg-slate-950/70 border border-white/15 text-xs text-white outline-none focus:border-sky-400 resize-none"
        />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div>
            <label className="block text-[11px] text-slate-400 mb-1">Target Audience</label>
            <select
              value={targetAudience}
              onChange={(e) =>
                setTargetAudience(e.target.value as AnnouncementRecord['targetAudience'])
              }
              className="w-full px-3 py-2 rounded-xl bg-slate-950/70 border border-white/15 text-white outline-none"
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
              className="w-full px-3 py-2 rounded-xl bg-slate-950/70 border border-white/15 text-white outline-none"
            />
          </div>
          <div className="flex items-end gap-4 pb-2">
            <label className="inline-flex items-center gap-1.5 cursor-pointer text-slate-200">
              <input
                type="checkbox"
                checked={pinned}
                onChange={(e) => setPinned(e.target.checked)}
              />
              <Pin className="w-3.5 h-3.5 text-amber-300" /> Pin
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer text-rose-300">
              <input
                type="checkbox"
                checked={emergency}
                onChange={(e) => setEmergency(e.target.checked)}
              />
              <AlertTriangle className="w-3.5 h-3.5" /> Emergency
            </label>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            value={actionLabel}
            onChange={(e) => setActionLabel(e.target.value)}
            placeholder="Optional CTA Label (e.g. Read Patch Notes)"
            className="px-3 py-2 rounded-xl bg-slate-950/70 border border-white/15 text-xs text-white outline-none"
          />
          <input
            value={actionUrl}
            onChange={(e) => setActionUrl(e.target.value)}
            placeholder="Optional CTA URL (https://...)"
            className="px-3 py-2 rounded-xl bg-slate-950/70 border border-white/15 text-xs text-white outline-none"
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-slate-950 text-xs font-semibold flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            {submitting ? 'Broadcasting...' : 'Publish Announcement'}
          </button>
        </div>
      </form>

      {/* Active & Scheduled Announcements List */}
      <div className="space-y-2.5">
        {ctx.announcements.map((ann) => (
          <div
            key={ann.id}
            className="p-4 rounded-2xl bg-[#0D162B]/85 border border-white/10 flex items-start justify-between gap-3"
          >
            <div className="space-y-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap text-xs">
                <span className="font-bold text-sky-300 uppercase text-[10px]">
                  {ann.category}
                </span>
                {ann.pinned && <span className="text-[10px] text-amber-300">★ Pinned</span>}
                {ann.emergency && <span className="text-[10px] text-rose-400">! Emergency</span>}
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

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={async () => {
                  await updateAnnouncement(ann.id, { pinned: !ann.pinned });
                  ctx.onAnnouncementChanged?.();
                  await ctx.refreshAll();
                }}
                className={`p-1.5 rounded-lg border text-xs ${
                  ann.pinned
                    ? 'border-amber-400/50 text-amber-300'
                    : 'border-white/10 text-slate-400 hover:text-white'
                }`}
                title="Toggle pin"
              >
                <Pin className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={async () => {
                  await updateAnnouncement(ann.id, { active: !ann.active });
                  ctx.onAnnouncementChanged?.();
                  await ctx.refreshAll();
                }}
                className="px-2.5 py-1 rounded-lg border border-white/10 text-[11px] text-slate-300 hover:border-sky-400"
              >
                {ann.active ? 'Pause' : 'Resume'}
              </button>
              <button
                type="button"
                onClick={async () => {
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
                }}
                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400"
                title="Delete announcement"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
        {ctx.announcements.length === 0 && (
          <div className="p-10 rounded-2xl border border-dashed border-white/15 text-center text-xs text-slate-400">
            No announcements published yet.
          </div>
        )}
      </div>
    </div>
  );
}
