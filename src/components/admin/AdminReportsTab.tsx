import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  CheckCircle2,
  Columns2,
  ExternalLink,
  EyeOff,
  FileWarning,
  Lock,
  MessageSquare,
  Search,
  Send,
  X,
  XCircle,
} from 'lucide-react';
import { PublishedAuRecord } from '../../lib/firestoreSync';
import {
  addReportStaffNote,
  issueUserWarning,
  listAllReportsStaff,
  listReportStaffNotes,
  moderatePublishedAu,
  updateReportStaff,
} from '../../lib/moderationSync';
import {
  ModerationReportRecord,
  REPORT_CATEGORIES,
  ReportPriority,
  ReportStaffNoteRecord,
  ReportStatus,
  sanitizeSafeHttpUrl,
  UserRole,
} from '../../types/moderation';
import { useStudioStore } from '../../store/useStudioStore';

export function AdminReportsTab({
  authUser,
  actorRole,
  reports,
  publishedAus,
  onReportsUpdated,
  onPublishedUpdated,
}: {
  authUser: { uid: string; displayName: string | null; email: string | null };
  actorRole: UserRole;
  reports: ModerationReportRecord[];
  publishedAus: PublishedAuRecord[];
  onReportsUpdated: (r: ModerationReportRecord[]) => void;
  onPublishedUpdated: () => void;
}) {
  const { pushToast } = useStudioStore();
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [reporterQuery, setReporterQuery] = useState('');
  const [reportedQuery, setReportedQuery] = useState('');
  const [dateWindow, setDateWindow] = useState('all');

  const [selectedReport, setSelectedReport] = useState<ModerationReportRecord | null>(null);
  const [staffNotes, setStaffNotes] = useState<ReportStaffNoteRecord[]>([]);
  const [newInternalNote, setNewInternalNote] = useState('');
  const [comparisonSummary, setComparisonSummary] = useState('');
  const [responseDraft, setResponseDraft] = useState('');
  const [outcomeDraft, setOutcomeDraft] = useState('');
  const [actionReason, setActionReason] = useState('');
  const [priorityDraft, setPriorityDraft] = useState<ReportPriority>('medium');
  const [busy, setBusy] = useState(false);

  const actor = {
    uid: authUser.uid,
    name: authUser.displayName || authUser.email || 'Moderator',
    role: actorRole,
  };

  const repeatCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of reports) {
      map.set(r.reportedUserId, (map.get(r.reportedUserId) || 0) + 1);
    }
    return map;
  }, [reports]);

  const filteredReports = useMemo(() => {
    const rq = reporterQuery.trim().toLowerCase();
    const rdq = reportedQuery.trim().toLowerCase();
    const now = Date.now();
    return reports.filter((r) => {
      if (priorityFilter !== 'all' && r.priority !== priorityFilter) return false;
      if (categoryFilter !== 'all' && r.category !== categoryFilter) return false;
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (dateWindow === 'today' && now - new Date(r.createdAt).getTime() > 86400000) return false;
      if (dateWindow === '7d' && now - new Date(r.createdAt).getTime() > 7 * 86400000) return false;
      if (rq && !r.reporterName.toLowerCase().includes(rq) && !(r.reporterEmail || '').toLowerCase().includes(rq)) {
        return false;
      }
      if (rdq && !r.reportedUserName.toLowerCase().includes(rdq) && !r.reportedContentTitle.toLowerCase().includes(rdq)) {
        return false;
      }
      return true;
    });
  }, [reports, priorityFilter, categoryFilter, statusFilter, reporterQuery, reportedQuery, dateWindow]);

  useEffect(() => {
    if (selectedReport) {
      setResponseDraft(selectedReport.moderatorResponse || '');
      setOutcomeDraft(selectedReport.resolutionOutcome || '');
      setPriorityDraft(selectedReport.priority);
      setActionReason('');
      listReportStaffNotes(selectedReport.id)
        .then(setStaffNotes)
        .catch(() => setStaffNotes([]));
    }
  }, [selectedReport]);

  const reloadReports = async () => {
    const latest = await listAllReportsStaff();
    onReportsUpdated(latest);
    if (selectedReport) {
      setSelectedReport(latest.find((x) => x.id === selectedReport.id) || null);
    }
  };

  const handleStatusUpdate = async (nextStatus: ReportStatus) => {
    if (!selectedReport) return;
    const reason = actionReason.trim() || `Report status updated to ${nextStatus}`;
    setBusy(true);
    try {
      await updateReportStaff(
        selectedReport,
        {
          status: nextStatus,
          priority: priorityDraft,
          moderatorResponse: responseDraft,
          resolutionOutcome: outcomeDraft || `Marked ${nextStatus.replace('_', ' ')}`,
        },
        actor,
        reason
      );
      await reloadReports();
      pushToast({ type: 'success', title: `Report ${nextStatus.replace('_', ' ')}` });
    } catch {
      pushToast({ type: 'error', title: 'Could not update report' });
    } finally {
      setBusy(false);
    }
  };

  const handleAddInternalNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReport || !newInternalNote.trim()) return;
    setBusy(true);
    try {
      await addReportStaffNote(selectedReport.id, {
        staffId: actor.uid,
        staffName: actor.name,
        note: newInternalNote.trim(),
        comparisonSummary: comparisonSummary.trim() || undefined,
      });
      setNewInternalNote('');
      setComparisonSummary('');
      const notes = await listReportStaffNotes(selectedReport.id);
      setStaffNotes(notes);
      pushToast({ type: 'success', title: 'Internal staff note saved' });
    } finally {
      setBusy(false);
    }
  };

  const targetAu = selectedReport
    ? publishedAus.find((a) => a.id === selectedReport.reportedContentId)
    : undefined;

  const handlePlagiarismModerationAction = async (
    mode: 'revision_requested' | 'removed' | 'warn'
  ) => {
    if (!selectedReport) return;
    const reason = actionReason.trim();
    if (!reason) {
      pushToast({ type: 'warning', title: 'Enter a moderation reason first' });
      return;
    }
    setBusy(true);
    try {
      if (mode === 'warn') {
        await issueUserWarning({
          targetUserId: selectedReport.reportedUserId,
          targetUserName: selectedReport.reportedUserName,
          category: selectedReport.category,
          reason,
          evidenceSummary: selectedReport.referenceWorkUrl
            ? `Comparison Ref: ${selectedReport.referenceWorkUrl}`
            : undefined,
          relatedContentId: selectedReport.reportedContentId,
          relatedContentTitle: selectedReport.reportedContentTitle,
          actor,
        });
        pushToast({ type: 'success', title: 'Warning issued & user notified' });
      } else if (targetAu) {
        await moderatePublishedAu(
          targetAu.id,
          targetAu.title,
          targetAu.authorId,
          { moderationStatus: mode, moderationReason: reason },
          actor,
          reason
        );
        onPublishedUpdated();
        pushToast({
          type: 'success',
          title: mode === 'removed' ? 'Content removed' : 'Revisions requested from author',
        });
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Multi-Filters */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
        <select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          className="px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 text-xs"
        >
          <option value="all">All Priorities</option>
          <option value="critical">Critical</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 text-xs"
        >
          <option value="all">All Categories</option>
          {REPORT_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 text-xs"
        >
          <option value="all">All Statuses</option>
          <option value="submitted">Submitted</option>
          <option value="under_review">Under Review</option>
          <option value="needs_info">Needs Info</option>
          <option value="accepted">Accepted</option>
          <option value="rejected">Rejected</option>
          <option value="resolved">Resolved</option>
          <option value="archived">Archived</option>
        </select>

        <div className="relative">
          <Search className="w-3 h-3 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            value={reporterQuery}
            onChange={(e) => setReporterQuery(e.target.value)}
            placeholder="Reporter..."
            className="w-full pl-7 pr-2.5 py-2 rounded-xl bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 text-xs outline-none"
          />
        </div>

        <div className="relative">
          <Search className="w-3 h-3 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            value={reportedQuery}
            onChange={(e) => setReportedQuery(e.target.value)}
            placeholder="Reported user/AU..."
            className="w-full pl-7 pr-2.5 py-2 rounded-xl bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 text-xs outline-none"
          />
        </div>

        <select
          value={dateWindow}
          onChange={(e) => setDateWindow(e.target.value)}
          className="px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 text-xs"
        >
          <option value="all">Any Date</option>
          <option value="today">Today</option>
          <option value="7d">Last 7 Days</option>
        </select>
      </div>

      {/* Reports Queue */}
      <div className="divide-y divide-slate-200 dark:divide-white/10 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/50 dark:bg-[#0D1424] overflow-hidden">
        {filteredReports.map((r) => {
          const repeats = repeatCounts.get(r.reportedUserId) || 1;
          return (
            <div
              key={r.id}
              className="p-3.5 flex flex-wrap items-center justify-between gap-3 hover:bg-slate-100/70 dark:hover:bg-white/[0.03]"
            >
              <div className="min-w-0 space-y-0.5">
                <div className="text-xs font-bold flex items-center gap-2 flex-wrap">
                  <span
                    className={`uppercase font-mono-nums ${
                      r.priority === 'critical'
                        ? 'text-rose-500'
                        : r.priority === 'high'
                          ? 'text-amber-500'
                          : 'text-sky-500'
                    }`}
                  >
                    [{r.priority}]
                  </span>
                  <span>{r.category}</span>
                  <span aria-hidden="true">·</span>
                  <span className="truncate">{r.reportedContentTitle}</span>
                  {repeats > 1 && (
                    <span className="text-[11px] font-mono-nums text-rose-400">
                      ({repeats} reports on user)
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono-nums">
                  {r.id} · Reported: {r.reportedUserName} · Confidential Reporter: {r.reporterName} ·{' '}
                  {new Date(r.createdAt).toLocaleString()}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span className="text-[11px] font-mono-nums uppercase text-sky-500 font-semibold">
                  {r.status.replace('_', ' ')}
                </span>
                <button
                  onClick={() => setSelectedReport(r)}
                  className="px-3 py-1.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-semibold"
                >
                  Review Case
                </button>
              </div>
            </div>
          );
        })}
        {filteredReports.length === 0 && (
          <div className="p-8 text-center text-xs text-slate-400">
            No moderation reports match these filters.
          </div>
        )}
      </div>

      {/* Report Review & Plagiarism Comparison Modal */}
      {selectedReport && (
        <div
          className="fixed inset-0 z-[60] bg-black/80 backdrop-blur-md flex items-center justify-center p-3"
          onClick={() => setSelectedReport(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-4xl w-full max-h-[92vh] rounded-[24px] bg-white dark:bg-[#0A101F] border border-slate-200 dark:border-white/15 shadow-2xl flex flex-col overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-slate-200 dark:border-white/10 flex items-center justify-between gap-3">
              <div>
                <div className="text-sm font-bold flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-400" />
                  Case {selectedReport.id} · {selectedReport.category}
                </div>
                <div className="text-[11px] font-mono-nums text-slate-400">
                  Target: {selectedReport.reportedContentTitle} by {selectedReport.reportedUserName}{' '}
                  ({repeatCounts.get(selectedReport.reportedUserId) || 1} total user reports)
                </div>
              </div>
              <button
                onClick={() => setSelectedReport(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              {/* Confidential Staff-Only Details */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 space-y-2 text-xs">
                  <div className="font-bold flex items-center gap-1.5 text-emerald-500">
                    <Lock className="w-3.5 h-3.5" />
                    Staff-Only Reporter Details (Hidden From Reported User)
                  </div>
                  <div>
                    <span className="text-slate-400">Reporter: </span>
                    <span className="font-semibold">{selectedReport.reporterName}</span>
                    {selectedReport.reporterEmail ? ` (${selectedReport.reporterEmail})` : ''}
                  </div>
                  <div>
                    <span className="text-slate-400">Reason: </span>
                    <span>{selectedReport.reason}</span>
                  </div>
                  {selectedReport.additionalNotes && (
                    <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 whitespace-pre-wrap">
                      {selectedReport.additionalNotes}
                    </div>
                  )}
                  {selectedReport.evidenceUrls.length > 0 && (
                    <div className="space-y-1">
                      <div className="text-slate-400">Evidence Links:</div>
                      {selectedReport.evidenceUrls.map((url, idx) => {
                        const safe = sanitizeSafeHttpUrl(url);
                        if (!safe) return null;
                        return (
                          <a
                            key={idx}
                            href={safe}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-1 text-sky-400 hover:underline truncate"
                          >
                            <ExternalLink className="w-3 h-3 shrink-0" />
                            <span className="truncate">{safe}</span>
                          </a>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Plagiarism / Side-by-Side Comparison Workspace */}
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 space-y-2.5 text-xs">
                  <div className="font-bold flex items-center gap-1.5 text-sky-400">
                    <Columns2 className="w-3.5 h-3.5" />
                    Plagiarism & Content Comparison
                  </div>
                  {targetAu ? (
                    <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 space-y-1 max-h-40 overflow-y-auto">
                      <div className="font-bold">Reported AU: {targetAu.title}</div>
                      <div className="text-[11px] text-slate-400">
                        {targetAu.panelCount} panels · Status: {targetAu.moderationStatus}
                      </div>
                      <p className="text-[11px] text-slate-300">
                        {targetAu.synopsis || 'No synopsis'}
                      </p>
                      {targetAu.panels.slice(0, 3).map((p) => (
                        <div key={p.id} className="text-[11px] text-slate-400 pt-1 border-t border-white/5">
                          [{p.skin}] {p.title}: {p.payload.postText || p.payload.noteBody || p.payload.messages?.[0]?.text || 'Panel media'}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-slate-400">
                      Reported item snapshot: {selectedReport.reportedContentTitle}
                    </div>
                  )}

                  {selectedReport.referenceWorkUrl && sanitizeSafeHttpUrl(selectedReport.referenceWorkUrl) && (
                    <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/25 space-y-1">
                      <div className="font-semibold text-amber-400">Referenced Original Work</div>
                      <a
                        href={sanitizeSafeHttpUrl(selectedReport.referenceWorkUrl)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1 text-sky-400 hover:underline truncate"
                      >
                        <ExternalLink className="w-3 h-3 shrink-0" />
                        <span className="truncate">{selectedReport.referenceWorkUrl}</span>
                      </a>
                    </div>
                  )}

                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {targetAu && (
                      <>
                        <button
                          disabled={busy}
                          onClick={() => handlePlagiarismModerationAction('revision_requested')}
                          className="px-2.5 py-1.5 rounded-lg border border-amber-500/40 text-amber-400 font-semibold"
                        >
                          Request Revisions
                        </button>
                        <button
                          disabled={busy}
                          onClick={() => handlePlagiarismModerationAction('removed')}
                          className="px-2.5 py-1.5 rounded-lg bg-rose-500/15 border border-rose-500/40 text-rose-400 font-semibold flex items-center gap-1"
                        >
                          <EyeOff className="w-3 h-3" /> Remove AU
                        </button>
                      </>
                    )}
                    <button
                      disabled={busy}
                      onClick={() => handlePlagiarismModerationAction('warn')}
                      className="px-2.5 py-1.5 rounded-lg border border-amber-500/40 text-amber-400 font-semibold flex items-center gap-1"
                    >
                      <FileWarning className="w-3 h-3" /> Issue Warning
                    </button>
                  </div>
                </div>
              </div>

              {/* Resolution & Status Controls */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 space-y-3 text-xs">
                <div className="font-bold">Case Decision & Safe Reporter Update</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">Priority</label>
                    <select
                      value={priorityDraft}
                      onChange={(e) => setPriorityDraft(e.target.value as ReportPriority)}
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                    >
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                      <option value="critical">Critical</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">
                      Audit Reason (Internal Log)
                    </label>
                    <input
                      value={actionReason}
                      onChange={(e) => setActionReason(e.target.value)}
                      placeholder="Required audit note for this decision..."
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 outline-none"
                    />
                  </div>
                </div>
                <input
                  value={responseDraft}
                  onChange={(e) => setResponseDraft(e.target.value)}
                  placeholder="Sanitized message shown to the reporter (never exposes staff notes or handler ID)..."
                  className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 outline-none"
                />
                <input
                  value={outcomeDraft}
                  onChange={(e) => setOutcomeDraft(e.target.value)}
                  placeholder="Resolution outcome summary (e.g. Policy violation confirmed and content removed)..."
                  className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 outline-none"
                />
                <div className="flex flex-wrap gap-2">
                  <button
                    disabled={busy}
                    onClick={() => handleStatusUpdate('under_review')}
                    className="px-3 py-1.5 rounded-xl border border-sky-500/40 text-sky-400 font-semibold"
                  >
                    Mark Under Review
                  </button>
                  <button
                    disabled={busy}
                    onClick={() => handleStatusUpdate('needs_info')}
                    className="px-3 py-1.5 rounded-xl border border-amber-500/40 text-amber-400 font-semibold"
                  >
                    Request Additional Info
                  </button>
                  <button
                    disabled={busy}
                    onClick={() => handleStatusUpdate('accepted')}
                    className="px-3 py-1.5 rounded-xl bg-emerald-500 text-slate-950 font-semibold flex items-center gap-1"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Accept
                  </button>
                  <button
                    disabled={busy}
                    onClick={() => handleStatusUpdate('rejected')}
                    className="px-3 py-1.5 rounded-xl border border-rose-500/40 text-rose-400 font-semibold flex items-center gap-1"
                  >
                    <XCircle className="w-3.5 h-3.5" /> Reject
                  </button>
                  <button
                    disabled={busy}
                    onClick={() => handleStatusUpdate('resolved')}
                    className="px-3 py-1.5 rounded-xl bg-sky-500 text-slate-950 font-semibold"
                  >
                    Mark Resolved
                  </button>
                  <button
                    disabled={busy}
                    onClick={() => handleStatusUpdate('archived')}
                    className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-white/15 font-semibold flex items-center gap-1"
                  >
                    <Archive className="w-3.5 h-3.5" /> Archive
                  </button>
                </div>
              </div>

              {/* Strictly Isolated Staff-Only Internal Notes */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 space-y-3 text-xs">
                <div className="font-bold flex items-center gap-1.5">
                  <MessageSquare className="w-3.5 h-3.5 text-sky-400" />
                  Internal Staff Notes (Never Visible to Reporters or Reported Users)
                </div>
                <form onSubmit={handleAddInternalNote} className="space-y-2">
                  <input
                    value={comparisonSummary}
                    onChange={(e) => setComparisonSummary(e.target.value)}
                    placeholder="Comparison / Plagiarism match summary (optional)..."
                    className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 outline-none"
                  />
                  <div className="flex gap-2">
                    <input
                      required
                      value={newInternalNote}
                      onChange={(e) => setNewInternalNote(e.target.value)}
                      placeholder="Add internal moderator note..."
                      className="flex-1 px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 outline-none"
                    />
                    <button
                      type="submit"
                      disabled={busy}
                      className="px-3.5 py-2 rounded-xl bg-sky-500 text-slate-950 font-semibold flex items-center gap-1"
                    >
                      <Send className="w-3.5 h-3.5" /> Save Note
                    </button>
                  </div>
                </form>

                {staffNotes.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-white/10">
                    {staffNotes.map((n) => (
                      <div
                        key={n.id}
                        className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 space-y-1"
                      >
                        <div className="flex justify-between text-[11px] font-mono-nums text-slate-400">
                          <span className="font-semibold text-sky-400">{n.staffName}</span>
                          <span>{new Date(n.createdAt).toLocaleString()}</span>
                        </div>
                        {n.comparisonSummary && (
                          <div className="text-[11px] text-amber-400">
                            Comparison: {n.comparisonSummary}
                          </div>
                        )}
                        <div className="text-slate-700 dark:text-slate-200">{n.note}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
