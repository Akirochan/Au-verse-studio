import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  EyeOff,
  Flag,
  Lock,
  MessageSquarePlus,
  Scale,
  ShieldAlert,
  UserCheck,
  XCircle,
} from 'lucide-react';
import {
  addReportNote,
  createUserNotification,
  issueBan,
  issueWarning,
  listReportNotes,
  moderatePublishedAu,
  reviewAppealAdmin,
  revokeBan,
  updateReportAdmin,
  writeAuditLog,
} from '../../lib/moderationSync';
import { useStudioStore } from '../../store/useStudioStore';
import {
  AppealStatus,
  ModerationReportRecord,
  REPORT_CATEGORIES,
  ReportInternalNote,
  ReportPriority,
  ReportStatus,
  sanitizeSafeHttpUrl,
} from '../../types/moderation';
import { AdminWorkspaceContext } from './adminTypes';

export function AdminReportsTab({ ctx }: { ctx: AdminWorkspaceContext }) {
  const { pushToast } = useStudioStore();
  const [subView, setSubView] = useState<'reports' | 'appeals'>('reports');
  const [statusFilter, setStatusFilter] = useState<'all' | ReportStatus>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  const [activeReport, setActiveReport] = useState<ModerationReportRecord | null>(null);
  const [notes, setNotes] = useState<ReportInternalNote[]>([]);
  const [newNote, setNewNote] = useState('');
  const [resolutionText, setResolutionText] = useState('');
  const [appealNotes, setAppealNotes] = useState<Record<string, string>>({});

  const filteredReports = useMemo(() => {
    return ctx.reports.filter((r) => {
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (categoryFilter !== 'all' && r.category !== categoryFilter) return false;
      return true;
    });
  }, [ctx.reports, statusFilter, categoryFilter]);

  const openReport = async (rpt: ModerationReportRecord) => {
    setActiveReport(rpt);
    setResolutionText(rpt.resolutionSummary || '');
    try {
      const list = await listReportNotes(rpt.id);
      setNotes(list);
    } catch {
      setNotes([]);
    }
  };

  const handleAssignToMe = async (rpt: ModerationReportRecord) => {
    await updateReportAdmin(rpt.id, {
      assignedToUid: ctx.authUser.uid,
      assignedToName: ctx.authUser.displayName || 'Moderator',
      status: rpt.status === 'pending' ? 'reviewing' : rpt.status,
    });
    await writeAuditLog({
      actorId: ctx.authUser.uid,
      actorName: ctx.authUser.displayName || 'Staff',
      actorRole: ctx.userRole,
      action: 'assign_report',
      targetType: 'report',
      targetId: rpt.id,
      targetLabel: rpt.targetTitle,
      reason: 'Assigned report for moderation review',
    });
    pushToast({ type: 'info', title: 'Report assigned to you' });
    await ctx.refreshAll();
  };

  const handleUpdateReportStatus = async (rpt: ModerationReportRecord, nextStatus: ReportStatus) => {
    const summary = resolutionText.trim() || `Marked as ${nextStatus.replace('_', ' ')}`;
    await updateReportAdmin(rpt.id, {
      status: nextStatus,
      resolutionSummary: summary,
    });
    await writeAuditLog({
      actorId: ctx.authUser.uid,
      actorName: ctx.authUser.displayName || 'Staff',
      actorRole: ctx.userRole,
      action: `report_${nextStatus}`,
      targetType: 'report',
      targetId: rpt.id,
      targetLabel: rpt.targetTitle,
      reason: summary,
    });
    // Notify reporter anonymously without leaking internal notes
    await createUserNotification({
      userId: rpt.reporterId,
      type: 'report_update',
      title: `Report ${nextStatus.replace('_', ' ')}`,
      message: `Your confidential report (${rpt.id}) status is now ${nextStatus.replace('_', ' ')}.`,
      targetType: 'report',
      targetId: rpt.id,
    }).catch(() => undefined);

    pushToast({ type: 'success', title: `Report marked ${nextStatus}` });
    setActiveReport((prev) =>
      prev && prev.id === rpt.id ? { ...prev, status: nextStatus, resolutionSummary: summary } : prev
    );
    await ctx.refreshAll();
  };

  const handleAddInternalNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeReport || !newNote.trim()) return;
    await addReportNote(activeReport.id, {
      authorId: ctx.authUser.uid,
      authorName: ctx.authUser.displayName || 'Moderator',
      note: newNote.trim(),
    });
    setNewNote('');
    const list = await listReportNotes(activeReport.id);
    setNotes(list);
    pushToast({ type: 'success', title: 'Private staff note added' });
  };

  const handleEnforceFromReport = (
    rpt: ModerationReportRecord,
    action: 'warn' | 'ban7' | 'hide_au'
  ) => {
    ctx.requestConfirm({
      title:
        action === 'warn'
          ? `Issue Warning to ${rpt.reportedUserName}`
          : action === 'ban7'
            ? `7-Day Ban for ${rpt.reportedUserName}`
            : `Hide Reported AU: ${rpt.targetTitle}`,
      description: `Action taken from Confidential Report ${rpt.id} (${rpt.category}). Reporter identity remains strictly confidential.`,
      confirmLabel: 'Confirm Enforcement',
      destructive: true,
      requireReason: true,
      defaultReason: `Confirmed violation under ${rpt.category.replace('_', ' ')}.`,
      onConfirm: async (reason) => {
        if (action === 'warn') {
          await issueWarning({
            userId: rpt.reportedUserId,
            userName: rpt.reportedUserName,
            level: 'first_warning',
            reason,
            moderatorId: ctx.authUser.uid,
            moderatorName: ctx.authUser.displayName || 'Moderator',
          });
        } else if (action === 'ban7') {
          await issueBan({
            userId: rpt.reportedUserId,
            userName: rpt.reportedUserName,
            type: 'temporary_ban',
            reason,
            durationDays: 7,
            appealEligible: true,
            moderatorId: ctx.authUser.uid,
            moderatorName: ctx.authUser.displayName || 'Moderator',
          });
        } else if (action === 'hide_au' && rpt.targetType === 'au') {
          await moderatePublishedAu(rpt.targetId, {
            moderationStatus: 'hidden',
            moderationReason: reason,
            shadowHidden: true,
          });
        }
        await updateReportAdmin(rpt.id, {
          status: 'resolved',
          resolutionSummary: reason,
        });
        await writeAuditLog({
          actorId: ctx.authUser.uid,
          actorName: ctx.authUser.displayName || 'Staff',
          actorRole: ctx.userRole,
          action: `report_enforce_${action}`,
          targetType: 'report',
          targetId: rpt.id,
          targetLabel: rpt.reportedUserName,
          reason,
        });
        pushToast({ type: 'success', title: 'Enforcement action applied & report resolved' });
        ctx.onPublishedChanged?.();
        await ctx.refreshAll();
      },
    });
  };

  const handleReviewAppeal = async (
    appealId: string,
    targetUserId: string,
    banId: string | undefined,
    status: AppealStatus
  ) => {
    const response =
      appealNotes[appealId]?.trim() ||
      (status === 'approved'
        ? 'Appeal approved and account standing restored.'
        : status === 'needs_info'
          ? 'Please provide additional clarification or original drafts.'
          : 'Appeal reviewed and original decision upheld.');

    await reviewAppealAdmin(appealId, {
      status,
      staffResponse: response,
      reviewedBy: ctx.authUser.displayName || 'Staff',
      targetUserId,
    });
    if (status === 'approved' && banId) {
      await revokeBan(banId, targetUserId).catch(() => undefined);
    }
    await writeAuditLog({
      actorId: ctx.authUser.uid,
      actorName: ctx.authUser.displayName || 'Staff',
      actorRole: ctx.userRole,
      action: `appeal_${status}`,
      targetType: 'appeal',
      targetId: appealId,
      targetLabel: appealId,
      reason: response,
    });
    pushToast({ type: 'success', title: `Appeal marked ${status}` });
    await ctx.refreshAll();
  };

  const priorityBadge = (p: ReportPriority) => {
    switch (p) {
      case 'critical':
        return 'text-rose-400';
      case 'high':
        return 'text-amber-300';
      case 'medium':
        return 'text-sky-300';
      default:
        return 'text-slate-400';
    }
  };

  return (
    <div className="space-y-5">
      {/* Switcher: Confidential Reports vs Appeals */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 p-1 rounded-xl bg-[#0D162B]/85 border border-white/10 text-xs">
          <button
            type="button"
            onClick={() => setSubView('reports')}
            className={`px-3.5 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 ${
              subView === 'reports' ? 'bg-sky-500 text-slate-950' : 'text-slate-300'
            }`}
          >
            <Flag className="w-3.5 h-3.5" />
            Confidential Reports ({ctx.reports.length})
          </button>
          <button
            type="button"
            onClick={() => setSubView('appeals')}
            className={`px-3.5 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 ${
              subView === 'appeals' ? 'bg-sky-500 text-slate-950' : 'text-slate-300'
            }`}
          >
            <Scale className="w-3.5 h-3.5" />
            Appeals Queue ({ctx.appeals.length})
          </button>
        </div>

        {subView === 'reports' && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | ReportStatus)}
              className="px-3 py-1.5 rounded-xl bg-[#0D162B]/85 border border-white/15 text-white outline-none"
            >
              <option value="all">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="reviewing">Reviewing</option>
              <option value="needs_info">Needs Info</option>
              <option value="escalated">Escalated</option>
              <option value="resolved">Resolved</option>
              <option value="rejected">Rejected</option>
            </select>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-3 py-1.5 rounded-xl bg-[#0D162B]/85 border border-white/15 text-white outline-none"
            >
              <option value="all">All Categories</option>
              {REPORT_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {subView === 'reports' ? (
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
          {/* Reports List */}
          <div className="lg:col-span-2 divide-y divide-white/10 rounded-2xl border border-white/10 overflow-hidden bg-[#0D162B]/85 h-fit max-h-[68vh] overflow-y-auto">
            {filteredReports.map((rpt) => (
              <button
                key={rpt.id}
                type="button"
                onClick={() => openReport(rpt)}
                className={`w-full text-left p-4 space-y-1 transition-colors ${
                  activeReport?.id === rpt.id ? 'bg-sky-500/15' : 'hover:bg-white/[0.03]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className={`font-bold uppercase ${priorityBadge(rpt.priority)}`}>
                    {rpt.priority} · {rpt.category.replace('_', ' ')}
                  </span>
                  <span className="text-slate-400 uppercase font-semibold">{rpt.status}</span>
                </div>
                <div className="text-xs font-bold text-white truncate">{rpt.targetTitle}</div>
                <div className="text-[11px] text-slate-400 truncate">
                  Target: {rpt.reportedUserName} ({rpt.targetType})
                </div>
              </button>
            ))}
            {filteredReports.length === 0 && (
              <div className="p-8 text-center text-xs text-slate-400">
                No reports match your filter.
              </div>
            )}
          </div>

          {/* Active Report Detail Workspace */}
          <div className="lg:col-span-3 p-5 rounded-2xl bg-[#0D162B]/85 border border-white/10 space-y-4">
            {!activeReport ? (
              <div className="py-16 text-center text-xs text-slate-400 space-y-2">
                <Lock className="w-6 h-6 mx-auto text-sky-400 opacity-75" />
                <div>Select a confidential report from the left queue to inspect evidence and take action.</div>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/10 pb-3">
                  <div>
                    <div className="text-[11px] text-sky-300 font-semibold uppercase flex items-center gap-1.5">
                      <Lock className="w-3 h-3" /> Confidential Report · {activeReport.id}
                    </div>
                    <h3 className="text-base font-bold text-white mt-0.5">
                      {activeReport.targetTitle}
                    </h3>
                    <div className="text-xs text-slate-400 mt-0.5">
                      Reported User: <span className="text-white">{activeReport.reportedUserName}</span> ·
                      Submitted by <span className="text-sky-300">{activeReport.reporterName}</span> (Staff-Only)
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleAssignToMe(activeReport)}
                    className="px-3 py-1.5 rounded-xl border border-white/15 hover:border-sky-400 text-xs font-medium text-slate-200 flex items-center gap-1.5"
                  >
                    <UserCheck className="w-3.5 h-3.5 text-sky-400" />
                    {activeReport.assignedToName ? `Assigned: ${activeReport.assignedToName}` : 'Assign to Me'}
                  </button>
                </div>

                <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10 space-y-2">
                  <div className="text-[11px] font-bold text-slate-400 uppercase">
                    Reporter Description
                  </div>
                  <p className="text-xs text-slate-200 whitespace-pre-wrap leading-relaxed">
                    {activeReport.description}
                  </p>
                  {activeReport.evidenceUrls.length > 0 && (
                    <div className="pt-2 space-y-1">
                      <div className="text-[11px] font-bold text-slate-400">Reference Links</div>
                      {activeReport.evidenceUrls.map((url, idx) => {
                        const safe = sanitizeSafeHttpUrl(url);
                        return safe ? (
                          <a
                            key={idx}
                            href={safe}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="block text-xs text-sky-400 hover:underline truncate"
                          >
                            {safe}
                          </a>
                        ) : null;
                      })}
                    </div>
                  )}
                </div>

                {/* Staff Triage & Enforcement Controls */}
                <div className="space-y-3">
                  <input
                    value={resolutionText}
                    onChange={(e) => setResolutionText(e.target.value)}
                    placeholder="Internal resolution summary or request for info..."
                    className="w-full px-3 py-2 rounded-xl bg-slate-950/70 border border-white/15 text-xs text-white outline-none focus:border-sky-400"
                  />
                  <div className="flex flex-wrap gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => handleUpdateReportStatus(activeReport, 'resolved')}
                      className="px-3 py-1.5 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 font-semibold flex items-center gap-1"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Resolve
                    </button>
                    <button
                      type="button"
                      onClick={() => handleUpdateReportStatus(activeReport, 'escalated')}
                      className="px-3 py-1.5 rounded-xl bg-amber-500/20 border border-amber-400/40 text-amber-300 font-semibold flex items-center gap-1"
                    >
                      <AlertTriangle className="w-3.5 h-3.5" /> Escalate
                    </button>
                    <button
                      type="button"
                      onClick={() => handleUpdateReportStatus(activeReport, 'needs_info')}
                      className="px-3 py-1.5 rounded-xl bg-sky-500/15 border border-sky-400/35 text-sky-300 font-semibold"
                    >
                      Needs Info
                    </button>
                    <button
                      type="button"
                      onClick={() => handleUpdateReportStatus(activeReport, 'rejected')}
                      className="px-3 py-1.5 rounded-xl bg-white/5 border border-white/15 text-slate-300 font-semibold flex items-center gap-1"
                    >
                      <XCircle className="w-3.5 h-3.5" /> Reject
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-2 pt-2 border-t border-white/10 text-xs">
                    <button
                      type="button"
                      onClick={() => handleEnforceFromReport(activeReport, 'warn')}
                      className="px-3 py-1.5 rounded-xl border border-amber-400/40 text-amber-300 hover:bg-amber-500/10 flex items-center gap-1"
                    >
                      <ShieldAlert className="w-3.5 h-3.5" /> Issue Warning
                    </button>
                    {activeReport.targetType === 'au' && (
                      <button
                        type="button"
                        onClick={() => handleEnforceFromReport(activeReport, 'hide_au')}
                        className="px-3 py-1.5 rounded-xl border border-rose-400/40 text-rose-300 hover:bg-rose-500/10 flex items-center gap-1"
                      >
                        <EyeOff className="w-3.5 h-3.5" /> Hide AU & Resolve
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleEnforceFromReport(activeReport, 'ban7')}
                      className="px-3 py-1.5 rounded-xl border border-rose-500/50 bg-rose-500/15 text-rose-200 hover:bg-rose-500/25"
                    >
                      7-Day Ban & Resolve
                    </button>
                  </div>
                </div>

                {/* Staff-Only Private Investigation Notes */}
                <div className="pt-3 border-t border-white/10 space-y-2.5">
                  <div className="text-xs font-bold text-slate-300">
                    Private Moderator Investigation Notes (Never Visible to Users)
                  </div>
                  <div className="space-y-2 max-h-40 overflow-y-auto">
                    {notes.map((n) => (
                      <div
                        key={n.id}
                        className="p-2.5 rounded-xl bg-slate-950/60 border border-white/10 text-xs"
                      >
                        <div className="text-[10px] text-sky-300 font-semibold">
                          {n.authorName} · {new Date(n.createdAt).toLocaleString()}
                        </div>
                        <div className="text-slate-200 mt-0.5">{n.note}</div>
                      </div>
                    ))}
                    {notes.length === 0 && (
                      <div className="text-[11px] text-slate-500">No internal notes yet.</div>
                    )}
                  </div>
                  <form onSubmit={handleAddInternalNote} className="flex gap-2">
                    <input
                      value={newNote}
                      onChange={(e) => setNewNote(e.target.value)}
                      placeholder="Add confidential moderator note..."
                      className="flex-1 px-3 py-1.5 rounded-xl bg-slate-950/70 border border-white/15 text-xs text-white outline-none"
                    />
                    <button
                      type="submit"
                      className="px-3 py-1.5 rounded-xl bg-sky-500 text-slate-950 text-xs font-semibold flex items-center gap-1"
                    >
                      <MessageSquarePlus className="w-3.5 h-3.5" /> Add Note
                    </button>
                  </form>
                </div>
              </>
            )}
          </div>
        </div>
      ) : (
        /* Appeals Queue */
        <div className="space-y-3">
          {ctx.appeals.length === 0 ? (
            <div className="p-10 rounded-2xl border border-dashed border-white/15 text-center text-xs text-slate-400">
              No appeals have been submitted.
            </div>
          ) : (
            ctx.appeals.map((apl) => (
              <div
                key={apl.id}
                className="p-4 rounded-2xl bg-[#0D162B]/85 border border-white/10 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-white">
                      {apl.userName} · {apl.targetSummary}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Type: {apl.targetType} · Status:{' '}
                      <span className="text-sky-300 uppercase font-semibold">{apl.status}</span> ·{' '}
                      {new Date(apl.createdAt).toLocaleString()}
                    </div>
                  </div>
                </div>
                <p className="text-xs text-slate-200">{apl.reason}</p>
                {apl.details && (
                  <p className="text-xs text-slate-400 whitespace-pre-wrap">{apl.details}</p>
                )}
                {apl.status === 'pending' || apl.status === 'needs_info' ? (
                  <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-white/10">
                    <input
                      value={appealNotes[apl.id] || ''}
                      onChange={(e) =>
                        setAppealNotes((prev) => ({ ...prev, [apl.id]: e.target.value }))
                      }
                      placeholder="Staff response visible to appellant..."
                      className="flex-1 px-3 py-1.5 rounded-xl bg-slate-950/70 border border-white/15 text-xs text-white outline-none"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        handleReviewAppeal(apl.id, apl.userId, apl.banId, 'approved')
                      }
                      className="px-3 py-1.5 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-xs font-semibold"
                    >
                      Approve & Restore
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleReviewAppeal(apl.id, apl.userId, apl.banId, 'needs_info')
                      }
                      className="px-3 py-1.5 rounded-xl bg-sky-500/15 border border-sky-400/35 text-sky-300 text-xs font-semibold"
                    >
                      Needs Info
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleReviewAppeal(apl.id, apl.userId, apl.banId, 'rejected')
                      }
                      className="px-3 py-1.5 rounded-xl bg-rose-500/15 border border-rose-400/35 text-rose-300 text-xs font-semibold"
                    >
                      Reject
                    </button>
                  </div>
                ) : (
                  apl.staffResponse && (
                    <div className="text-[11px] text-slate-300 pt-1 border-t border-white/10">
                      Reviewed by {apl.reviewedBy}: {apl.staffResponse}
                    </div>
                  )
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
