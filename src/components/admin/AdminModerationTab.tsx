import React, { useState } from 'react';
import {
  Ban,
  CheckCircle2,
  Eye,
  EyeOff,
  FileWarning,
  Lock,
  MessageSquareOff,
  RotateCcw,
  Scale,
  Send,
  Star,
  Trash2,
  Unlock,
} from 'lucide-react';
import {
  deletePublishedAu,
  deletePublishedAuComment,
  deleteSupportTicket,
  isOwnerEmail,
  listPublishedAuComments,
  PublishedAuCommentRecord,
  PublishedAuRecord,
  SupportTicketRecord,
  SupportTicketStatus,
  togglePublishedAuFeatured,
  updateSupportTicketAdmin,
} from '../../lib/firestoreSync';
import {
  issueUserBanOrRestriction,
  issueUserWarning,
  liftUserBanOrRestriction,
  listAllAppealsStaff,
  listAllBansStaff,
  listAllWarningsStaff,
  moderatePublishedAu,
  reviewAppealStaff,
} from '../../lib/moderationSync';
import {
  AdminUserRecord,
  AppealRecord,
  AppealStatus,
  BanType,
  UserBanRecord,
  UserRole,
  UserWarningRecord,
} from '../../types/moderation';
import { useStudioStore } from '../../store/useStudioStore';
import { RoleTag } from '../RoleTag';

export function AdminModerationTab({
  authUser,
  actorRole,
  users,
  publishedAus,
  warnings,
  bans,
  appeals,
  tickets,
  onPublishedUpdated,
  onWarningsUpdated,
  onBansUpdated,
  onAppealsUpdated,
  onTicketsUpdated,
}: {
  authUser: { uid: string; displayName: string | null; email: string | null };
  actorRole: UserRole;
  users: AdminUserRecord[];
  publishedAus: PublishedAuRecord[];
  warnings: UserWarningRecord[];
  bans: UserBanRecord[];
  appeals: AppealRecord[];
  tickets: SupportTicketRecord[];
  onPublishedUpdated: () => void;
  onWarningsUpdated: (w: UserWarningRecord[]) => void;
  onBansUpdated: (b: UserBanRecord[]) => void;
  onAppealsUpdated: (a: AppealRecord[]) => void;
  onTicketsUpdated: (t: SupportTicketRecord[]) => void;
}) {
  const { pushToast } = useStudioStore();
  const [subTab, setSubTab] = useState<'aus' | 'sanctions' | 'appeals' | 'support'>('aus');
  const [modReason, setModReason] = useState('');
  const [inspectAuId, setInspectAuId] = useState<string | null>(null);
  const [auComments, setAuComments] = useState<PublishedAuCommentRecord[]>([]);

  // Sanctions form state
  const [targetUid, setTargetUid] = useState(users[0]?.uid || '');
  const [warnCategory, setWarnCategory] = useState('Community Guidelines');
  const [warnReason, setWarnReason] = useState('');
  const [warnEvidence, setWarnEvidence] = useState('');
  const [warnExpires, setWarnExpires] = useState('');
  const [banType, setBanType] = useState<BanType>('temporary');
  const [banCategory, setBanCategory] = useState('Policy Violation');
  const [banReason, setBanReason] = useState('');
  const [banDays, setBanDays] = useState('7');
  const [banAppealEligible, setBanAppealEligible] = useState(true);

  // Appeal review state
  const [appealNotes, setAppealNotes] = useState<Record<string, string>>({});
  const [penaltyDrafts, setPenaltyDrafts] = useState<Record<string, string>>({});
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const actor = {
    uid: authUser.uid,
    name: authUser.displayName || authUser.email || 'Moderator',
    role: actorRole,
  };

  const handleAuAction = async (
    au: PublishedAuRecord,
    action: 'hide' | 'remove' | 'restore' | 'lock_comments' | 'disable_interactions' | 'shadow' | 'delete'
  ) => {
    const reason = modReason.trim();
    if (!reason) {
      pushToast({ type: 'warning', title: 'Every moderation action requires a reason' });
      return;
    }
    setBusy(true);
    try {
      if (action === 'delete') {
        await deletePublishedAu(au.id);
        pushToast({ type: 'info', title: 'AU permanently deleted' });
      } else if (action === 'hide') {
        await moderatePublishedAu(au.id, au.title, au.authorId, { moderationStatus: 'hidden', moderationReason: reason }, actor, reason);
      } else if (action === 'remove') {
        await moderatePublishedAu(au.id, au.title, au.authorId, { moderationStatus: 'removed', moderationReason: reason }, actor, reason);
      } else if (action === 'restore') {
        await moderatePublishedAu(au.id, au.title, au.authorId, { moderationStatus: 'active', moderationReason: '', shadowHidden: false }, actor, reason);
      } else if (action === 'lock_comments') {
        await moderatePublishedAu(au.id, au.title, au.authorId, { commentsLocked: !au.commentsLocked }, actor, reason);
      } else if (action === 'disable_interactions') {
        await moderatePublishedAu(au.id, au.title, au.authorId, { interactionsDisabled: !au.interactionsDisabled }, actor, reason);
      } else if (action === 'shadow') {
        await moderatePublishedAu(au.id, au.title, au.authorId, { shadowHidden: !au.shadowHidden }, actor, reason);
      }
      onPublishedUpdated();
      pushToast({ type: 'success', title: 'Content moderation updated' });
    } finally {
      setBusy(false);
    }
  };

  const openAuComments = async (auId: string) => {
    if (inspectAuId === auId) {
      setInspectAuId(null);
      return;
    }
    setInspectAuId(auId);
    const list = await listPublishedAuComments(auId).catch(() => []);
    setAuComments(list);
  };

  const handleRemoveComment = async (auId: string, commentId: string) => {
    await deletePublishedAuComment(auId, commentId);
    setAuComments((prev) => prev.filter((c) => c.id !== commentId));
    pushToast({ type: 'info', title: 'Comment removed' });
  };

  const selectedTargetUser = users.find((u) => u.uid === targetUid) || users.find((u) => !isOwnerEmail(u.email));

  const handleIssueWarning = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTargetUser || !warnReason.trim()) return;
    setBusy(true);
    try {
      await issueUserWarning({
        targetUserId: selectedTargetUser.uid,
        targetUserName: selectedTargetUser.displayName,
        category: warnCategory,
        reason: warnReason.trim(),
        evidenceSummary: warnEvidence.trim() || undefined,
        expiresAt: warnExpires || undefined,
        actor,
      });
      setWarnReason('');
      setWarnEvidence('');
      onWarningsUpdated(await listAllWarningsStaff());
      pushToast({ type: 'success', title: 'Warning issued and user notified' });
    } finally {
      setBusy(false);
    }
  };

  const handleIssueBan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTargetUser || !banReason.trim()) return;
    setBusy(true);
    try {
      const expiresAt =
        banType === 'temporary' || banType === 'mute'
          ? new Date(Date.now() + Math.max(1, Number(banDays) || 7) * 86400000).toISOString()
          : undefined;
      await issueUserBanOrRestriction({
        targetUserId: selectedTargetUser.uid,
        targetUserName: selectedTargetUser.displayName,
        targetUserEmail: selectedTargetUser.email,
        banType,
        category: banCategory,
        reason: banReason.trim(),
        appealEligible: banAppealEligible,
        expiresAt,
        actor,
      });
      setBanReason('');
      onBansUpdated(await listAllBansStaff());
      pushToast({ type: 'success', title: 'Restriction / Ban applied' });
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Action blocked',
        message: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setBusy(false);
    }
  };

  const handleAppealDecision = async (
    appeal: AppealRecord,
    status: AppealStatus,
    opts?: { restoreContent?: boolean; reinstateAccount?: boolean }
  ) => {
    const note = (appealNotes[appeal.id] || '').trim();
    if (!note) {
      pushToast({ type: 'warning', title: 'Please provide a decision note for the user' });
      return;
    }
    setBusy(true);
    try {
      await reviewAppealStaff(
        appeal,
        {
          status,
          staffDecisionNote: note,
          penaltyReducedTo: penaltyDrafts[appeal.id]?.trim(),
          restoreContent: opts?.restoreContent,
          reinstateAccount: opts?.reinstateAccount,
        },
        actor
      );
      onAppealsUpdated(await listAllAppealsStaff());
      onPublishedUpdated();
      pushToast({ type: 'success', title: `Appeal updated: ${status.replace('_', ' ')}` });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-200 dark:border-white/10 pb-3">
        {(
          [
            ['aus', `Published AUs & Comments (${publishedAus.length})`],
            ['sanctions', `Warnings (${warnings.length}) & Bans (${bans.filter((b) => b.active).length})`],
            ['appeals', `Appeals (${appeals.length})`],
            ['support', `Support Tickets (${tickets.length})`],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            onClick={() => setSubTab(id)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${
              subTab === id
                ? 'bg-sky-500 text-slate-950'
                : 'bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 text-slate-500 dark:text-slate-300'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {subTab === 'aus' && (
        <div className="space-y-4">
          <input
            value={modReason}
            onChange={(e) => setModReason(e.target.value)}
            placeholder="Required reason for any AU moderation action (e.g. Plagiarism review, Spam, Author request)..."
            className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 text-xs outline-none focus:border-sky-500"
          />

          <div className="divide-y divide-slate-200 dark:divide-white/10 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/50 dark:bg-[#0D1424] overflow-hidden">
            {publishedAus.map((au) => (
              <div key={au.id} className="p-3.5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0 space-y-0.5">
                    <div className="text-xs font-bold flex items-center gap-2 flex-wrap">
                      <span className="truncate">{au.title}</span>
                      <span
                        className={`text-[10px] font-mono-nums uppercase font-bold ${
                          au.moderationStatus === 'active' ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {au.moderationStatus}
                      </span>
                      {au.commentsLocked && (
                        <span className="text-[10px] text-amber-400">Comments Locked</span>
                      )}
                      {au.interactionsDisabled && (
                        <span className="text-[10px] text-rose-400">Interactions Off</span>
                      )}
                      {au.shadowHidden && (
                        <span className="text-[10px] text-violet-400">Shadow Hidden</span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-500 flex items-center gap-1.5 flex-wrap">
                      <span>By {au.authorName}</span>
                      <RoleTag role={au.authorRole} compact />
                      <span>· {au.category} · {au.panelCount} panels</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                    <button
                      disabled={busy}
                      onClick={async () => {
                        await togglePublishedAuFeatured(au.id, !au.featured);
                        onPublishedUpdated();
                      }}
                      className="px-2 py-1 rounded-lg border border-amber-400/40 text-amber-400 font-semibold flex items-center gap-1"
                    >
                      <Star className="w-3 h-3" fill={au.featured ? 'currentColor' : 'none'} />
                      {au.featured ? 'Featured' : 'Feature'}
                    </button>
                    <button
                      disabled={busy}
                      onClick={() => openAuComments(au.id)}
                      className="px-2 py-1 rounded-lg border border-slate-200 dark:border-white/15 font-semibold"
                    >
                      Comments
                    </button>
                    <button
                      disabled={busy}
                      onClick={() => handleAuAction(au, 'lock_comments')}
                      className="px-2 py-1 rounded-lg border border-slate-200 dark:border-white/15 font-semibold flex items-center gap-1"
                    >
                      {au.commentsLocked ? <Unlock className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                      {au.commentsLocked ? 'Unlock' : 'Lock Comments'}
                    </button>
                    <button
                      disabled={busy}
                      onClick={() => handleAuAction(au, 'disable_interactions')}
                      className="px-2 py-1 rounded-lg border border-slate-200 dark:border-white/15 font-semibold flex items-center gap-1"
                    >
                      <MessageSquareOff className="w-3 h-3" />
                      {au.interactionsDisabled ? 'Enable Int.' : 'Disable Int.'}
                    </button>
                    {au.moderationStatus === 'active' ? (
                      <>
                        <button
                          disabled={busy}
                          onClick={() => handleAuAction(au, 'hide')}
                          className="px-2 py-1 rounded-lg border border-amber-500/40 text-amber-400 font-semibold flex items-center gap-1"
                        >
                          <EyeOff className="w-3 h-3" /> Hide
                        </button>
                        <button
                          disabled={busy}
                          onClick={() => handleAuAction(au, 'remove')}
                          className="px-2 py-1 rounded-lg bg-rose-500/15 border border-rose-500/40 text-rose-400 font-semibold"
                        >
                          Remove AU
                        </button>
                      </>
                    ) : (
                      <button
                        disabled={busy}
                        onClick={() => handleAuAction(au, 'restore')}
                        className="px-2 py-1 rounded-lg bg-emerald-500 text-slate-950 font-semibold flex items-center gap-1"
                      >
                        <RotateCcw className="w-3 h-3" /> Restore AU
                      </button>
                    )}
                    <button
                      disabled={busy}
                      onClick={() => handleAuAction(au, 'shadow')}
                      className="px-2 py-1 rounded-lg border border-violet-500/40 text-violet-400 font-semibold flex items-center gap-1"
                    >
                      <Eye className="w-3 h-3" /> {au.shadowHidden ? 'Unshadow' : 'Shadow Hide'}
                    </button>
                  </div>
                </div>

                {inspectAuId === au.id && (
                  <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 space-y-2 text-xs">
                    <div className="font-semibold text-slate-400">
                      Comments on {au.title} ({auComments.length})
                    </div>
                    {auComments.length === 0 ? (
                      <div className="text-slate-500">No comments on this AU.</div>
                    ) : (
                      auComments.map((c) => (
                        <div key={c.id} className="flex items-center justify-between gap-2 py-1 border-t border-white/5">
                          <div>
                            <span className="font-bold">{c.authorName}: </span>
                            <span className="text-slate-300">{c.text}</span>
                          </div>
                          <button
                            onClick={() => handleRemoveComment(au.id, c.id)}
                            className="text-rose-400 hover:underline shrink-0"
                          >
                            Remove
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {subTab === 'sanctions' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Issue Warning */}
          <form
            onSubmit={handleIssueWarning}
            className="p-4 rounded-2xl bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 space-y-3 text-xs"
          >
            <div className="font-bold flex items-center gap-1.5 text-amber-400">
              <FileWarning className="w-4 h-4" /> Issue Official Warning
            </div>
            <select
              value={selectedTargetUser?.uid || ''}
              onChange={(e) => setTargetUid(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10"
            >
              {users
                .filter((u) => !isOwnerEmail(u.email))
                .map((u) => (
                  <option key={u.uid} value={u.uid}>
                    {u.displayName} ({u.email})
                  </option>
                ))}
            </select>
            <div className="grid grid-cols-2 gap-2">
              <input
                value={warnCategory}
                onChange={(e) => setWarnCategory(e.target.value)}
                placeholder="Category (e.g. Plagiarism)"
                className="px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10"
              />
              <input
                type="date"
                value={warnExpires}
                onChange={(e) => setWarnExpires(e.target.value)}
                title="Optional expiration date"
                className="px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10"
              />
            </div>
            <textarea
              required
              rows={2}
              value={warnReason}
              onChange={(e) => setWarnReason(e.target.value)}
              placeholder="Clear warning explanation..."
              className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 resize-none"
            />
            <input
              value={warnEvidence}
              onChange={(e) => setWarnEvidence(e.target.value)}
              placeholder="Sanitized evidence reference (never include reporter PII)..."
              className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10"
            />
            <button
              type="submit"
              disabled={busy}
              className="w-full py-2 rounded-xl bg-amber-500 text-slate-950 font-semibold"
            >
              Issue Warning & Notify User
            </button>
          </form>

          {/* Apply Ban / Mute / Restriction */}
          <form
            onSubmit={handleIssueBan}
            className="p-4 rounded-2xl bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 space-y-3 text-xs"
          >
            <div className="font-bold flex items-center gap-1.5 text-rose-400">
              <Ban className="w-4 h-4" /> Suspend, Ban, Mute or Restrict User
            </div>
            <select
              value={selectedTargetUser?.uid || ''}
              onChange={(e) => setTargetUid(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10"
            >
              {users
                .filter((u) => !isOwnerEmail(u.email))
                .map((u) => (
                  <option key={u.uid} value={u.uid}>
                    {u.displayName} ({u.email})
                  </option>
                ))}
            </select>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={banType}
                onChange={(e) => setBanType(e.target.value as BanType)}
                className="px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10"
              >
                <option value="temporary">Temporary Suspension</option>
                <option value="permanent">Permanent Ban</option>
                <option value="publishing_ban">Publishing Ban</option>
                <option value="comment_ban">Comment Ban</option>
                <option value="messaging_ban">Messaging Ban</option>
                <option value="mute">Mute User</option>
                <option value="shadow_ban">Shadow Ban</option>
              </select>
              <input
                value={banCategory}
                onChange={(e) => setBanCategory(e.target.value)}
                placeholder="Violation category"
                className="px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10"
              />
            </div>
            {(banType === 'temporary' || banType === 'mute') && (
              <input
                type="number"
                min={1}
                max={365}
                value={banDays}
                onChange={(e) => setBanDays(e.target.value)}
                placeholder="Duration in days"
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10"
              />
            )}
            <textarea
              required
              rows={2}
              value={banReason}
              onChange={(e) => setBanReason(e.target.value)}
              placeholder="Written reason for enforcement action..."
              className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 resize-none"
            />
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={banAppealEligible}
                onChange={(e) => setBanAppealEligible(e.target.checked)}
                className="accent-sky-500"
              />
              <span>User is eligible to appeal this decision</span>
            </label>
            <button
              type="submit"
              disabled={busy}
              className="w-full py-2 rounded-xl bg-rose-500 text-white font-semibold"
            >
              Apply Enforcement Action
            </button>
          </form>

          {/* Active Bans List */}
          <div className="lg:col-span-2 divide-y divide-slate-200 dark:divide-white/10 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/50 dark:bg-[#0D1424] overflow-hidden">
            {bans.map((b) => (
              <div key={b.id} className="p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <div className="font-bold">
                    {b.targetUserName} · {b.banType.replace('_', ' ').toUpperCase()} ({b.category})
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {b.reason} · By {b.moderatorName}
                  </div>
                </div>
                {b.active ? (
                  <button
                    disabled={busy}
                    onClick={async () => {
                      await liftUserBanOrRestriction(b, actor, 'Admin lifted restriction');
                      onBansUpdated(await listAllBansStaff());
                      pushToast({ type: 'success', title: 'Sanction lifted' });
                    }}
                    className="px-3 py-1.5 rounded-xl border border-emerald-500/40 text-emerald-400 font-semibold"
                  >
                    Lift Sanction
                  </button>
                ) : (
                  <span className="text-[11px] font-mono-nums text-slate-400">Inactive</span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {subTab === 'appeals' && (
        <div className="space-y-3">
          {appeals.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400">No appeals submitted yet.</div>
          ) : (
            appeals.map((a) => (
              <div
                key={a.id}
                className="p-4 rounded-2xl bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 space-y-2.5 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-bold flex items-center gap-1.5">
                    <Scale className="w-3.5 h-3.5 text-sky-400" />
                    {a.userName} · {a.sanctionType.replace('_', ' ').toUpperCase()} ({a.sanctionId})
                  </div>
                  <span className="font-mono-nums uppercase text-sky-400 font-semibold">
                    {a.status.replace('_', ' ')}
                  </span>
                </div>
                <p className="text-slate-700 dark:text-slate-200">{a.reason}</p>
                {a.explanation && <p className="text-slate-400">{a.explanation}</p>}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    value={appealNotes[a.id] ?? a.staffDecisionNote ?? ''}
                    onChange={(e) =>
                      setAppealNotes((prev) => ({ ...prev, [a.id]: e.target.value }))
                    }
                    placeholder="Decision message to appellant..."
                    className="px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                  />
                  <input
                    value={penaltyDrafts[a.id] ?? ''}
                    onChange={(e) =>
                      setPenaltyDrafts((prev) => ({ ...prev, [a.id]: e.target.value }))
                    }
                    placeholder="If reducing penalty, specify new penalty..."
                    className="px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                  />
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    disabled={busy}
                    onClick={() => handleAppealDecision(a, 'needs_info')}
                    className="px-2.5 py-1.5 rounded-lg border border-amber-500/40 text-amber-400 font-semibold"
                  >
                    Request More Info
                  </button>
                  <button
                    disabled={busy}
                    onClick={() =>
                      handleAppealDecision(a, 'accepted', {
                        reinstateAccount: true,
                        restoreContent: true,
                      })
                    }
                    className="px-2.5 py-1.5 rounded-lg bg-emerald-500 text-slate-950 font-semibold flex items-center gap-1"
                  >
                    <CheckCircle2 className="w-3 h-3" /> Accept & Reinstate / Restore
                  </button>
                  <button
                    disabled={busy}
                    onClick={() => handleAppealDecision(a, 'penalty_reduced')}
                    className="px-2.5 py-1.5 rounded-lg border border-sky-500/40 text-sky-400 font-semibold"
                  >
                    Reduce Penalty
                  </button>
                  <button
                    disabled={busy}
                    onClick={() => handleAppealDecision(a, 'denied')}
                    className="px-2.5 py-1.5 rounded-lg border border-rose-500/40 text-rose-400 font-semibold"
                  >
                    Deny Appeal
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {subTab === 'support' && (
        <div className="space-y-3">
          {tickets.map((t) => (
            <div
              key={t.id}
              className="p-4 rounded-2xl bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 space-y-2.5 text-xs"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-bold">{t.subject}</div>
                  <div className="text-[11px] text-slate-400">
                    {t.userName} ({t.userEmail}) · {t.category}
                  </div>
                </div>
                <button
                  onClick={async () => {
                    await deleteSupportTicket(t.id);
                    onTicketsUpdated(tickets.filter((x) => x.id !== t.id));
                  }}
                  className="text-slate-400 hover:text-rose-400"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <p className="text-slate-300">{t.message}</p>
              <div className="flex gap-2">
                <input
                  value={replyDrafts[t.id] ?? t.adminReply ?? ''}
                  onChange={(e) =>
                    setReplyDrafts((prev) => ({ ...prev, [t.id]: e.target.value }))
                  }
                  placeholder="Write reply to creator..."
                  className="flex-1 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                />
                <button
                  onClick={async () => {
                    const reply = (replyDrafts[t.id] ?? t.adminReply ?? '').trim();
                    const nextStatus: SupportTicketStatus = reply ? 'resolved' : 'in_progress';
                    await updateSupportTicketAdmin(t.id, {
                      status: nextStatus,
                      adminReply: reply,
                      repliedBy: actor.name,
                    });
                    onTicketsUpdated(
                      tickets.map((item) =>
                        item.id === t.id
                          ? { ...item, status: nextStatus, adminReply: reply, repliedBy: actor.name }
                          : item
                      )
                    );
                    pushToast({ type: 'success', title: 'Support ticket updated' });
                  }}
                  className="px-3 py-1.5 rounded-xl bg-sky-500 text-slate-950 font-semibold flex items-center gap-1"
                >
                  <Send className="w-3 h-3" /> Reply & Resolve
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
