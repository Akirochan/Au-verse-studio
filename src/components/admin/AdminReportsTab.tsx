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
  X,
  XCircle,
} from 'lucide-react';
import {
  addReportNote,
  createUserNotification,
  getFriendlyProfileErrorMessage,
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
  isFullAdminRole,
  isStaffRole,
  ModerationReportRecord,
  REPORT_CATEGORIES,
  ReportInternalNote,
  ReportPriority,
  ReportStatus,
  sanitizeSafeHttpUrl,
} from '../../types/moderation';
import { AdminWorkspaceContext } from './adminTypes';
import {
  AdminActionButton,
  AdminBottomSheet,
  AdminCard,
  AdminEmptyState,
  AdminFilterChips,
  AdminSearchInput,
  AdminSkeleton,
  AdminSlidingTabs,
  useSuccessPulse,
} from './AdminPrimitives';

export function AdminReportsTab({ ctx }: { ctx: AdminWorkspaceContext }) {
  const { pushToast } = useStudioStore();
  const [subView, setSubView] = useState<'reports' | 'appeals'>('reports');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ReportStatus>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  const [activeReport, setActiveReport] = useState<ModerationReportRecord | null>(null);
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);
  const [notes, setNotes] = useState<ReportInternalNote[]>([]);
  const [newNote, setNewNote] = useState('');
  const [addingNote, setAddingNote] = useState(false);
  const notePulse = useSuccessPulse();
  const [resolutionText, setResolutionText] = useState('');
  const [appealNotes, setAppealNotes] = useState<Record<string, string>>({});

  const filteredReports = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ctx.reports.filter((r) => {
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (categoryFilter !== 'all' && r.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        r.targetTitle.toLowerCase().includes(q) ||
        r.reportedUserName.toLowerCase().includes(q) ||
        r.reporterName.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q) ||
        r.id.toLowerCase().includes(q)
      );
    });
  }, [ctx.reports, search, statusFilter, categoryFilter]);

  const openReport = async (rpt: ModerationReportRecord) => {
    setActiveReport(rpt);
    setResolutionText(rpt.resolutionSummary || '');
    setMobileDetailOpen(true);
    try {
      const list = await listReportNotes(rpt.id);
      setNotes(list);
    } catch {
      setNotes([]);
    }
  };

  const handleAssignToMe = async (rpt: ModerationReportRecord) => {
    try {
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
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Could not assign report',
        message: getFriendlyProfileErrorMessage(err),
      });
    }
  };

  const handleUpdateReportStatus = async (rpt: ModerationReportRecord, nextStatus: ReportStatus) => {
    const summary = resolutionText.trim() || `Marked as ${nextStatus.replace('_', ' ')}`;
    try {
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
        deterministicId: `ntf_rpt_${rpt.id}_${nextStatus}`,
      }).catch(() => undefined);

      pushToast({ type: 'success', title: `Report marked ${nextStatus}` });
      setActiveReport((prev) =>
        prev && prev.id === rpt.id ? { ...prev, status: nextStatus, resolutionSummary: summary } : prev
      );
      await ctx.refreshAll();
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Could not update report status',
        message: getFriendlyProfileErrorMessage(err),
      });
    }
  };

  const handleAddInternalNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeReport || !newNote.trim()) return;
    setAddingNote(true);
    try {
      await addReportNote(activeReport.id, {
        authorId: ctx.authUser.uid,
        authorName: ctx.authUser.displayName || 'Moderator',
        note: newNote.trim(),
      });
      setNewNote('');
      const list = await listReportNotes(activeReport.id);
      setNotes(list);
      notePulse.triggerSuccess();
      pushToast({ type: 'success', title: 'Private staff note added' });
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Could not add internal note',
        message: getFriendlyProfileErrorMessage(err),
      });
    } finally {
      setAddingNote(false);
    }
  };

  const handleEnforceFromReport = (
    rpt: ModerationReportRecord,
    action: 'warn' | 'ban7' | 'hide_au'
  ) => {
    const targetUserRecord = ctx.users.find((u) => u.uid === rpt.reportedUserId);
    if (
      (action === 'warn' || action === 'ban7') &&
      targetUserRecord &&
      isStaffRole(targetUserRecord.role) &&
      !isFullAdminRole(ctx.userRole)
    ) {
      pushToast({
        type: 'error',
        title: 'Escalation required',
        message: 'Only Admin, Super Admin, or Owner accounts can sanction staff members.',
      });
      return;
    }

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
        try {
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
              authorId: rpt.reportedUserId,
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
        } catch (err) {
          pushToast({
            type: 'error',
            title: 'Enforcement failed',
            message: getFriendlyProfileErrorMessage(err),
          });
        }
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

    try {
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
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Could not review appeal',
        message: getFriendlyProfileErrorMessage(err),
      });
    }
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

  if (ctx.loading) {
    return <AdminSkeleton variant="list" count={5} />;
  }

  const renderReportDetailBody = (rpt: ModerationReportRecord) => (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/10 pb-3">
        <div className="min-w-0">
          <div className="text-[11px] text-sky-300 font-semibold uppercase flex items-center gap-1.5">
            <Lock className="w-3 h-3 shrink-0" /> Confidential Report · {rpt.id}
          </div>
          <h3 className="text-base font-bold text-white mt-0.5">{rpt.targetTitle}</h3>
          <div className="text-xs text-slate-400 mt-0.5">
            Reported User: <span className="text-white">{rpt.reportedUserName}</span> · Submitted by{' '}
            <span className="text-sky-300">{rpt.reporterName}</span> (Staff-Only)
          </div>
        </div>
        <AdminActionButton variant="secondary" onClick={() => handleAssignToMe(rpt)}>
          <UserCheck className="w-4 h-4 text-sky-400" />
          {rpt.assignedToName ? `Assigned: ${rpt.assignedToName}` : 'Assign to Me'}
        </AdminActionButton>
      </div>

      <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10 space-y-2">
        <div className="text-[11px] font-bold text-slate-400 uppercase">Reporter Description</div>
        <p className="text-xs text-slate-200 whitespace-pre-wrap leading-relaxed">
          {rpt.description}
        </p>
        {rpt.evidenceUrls.length > 0 && (
          <div className="pt-2 space-y-1">
            <div className="text-[11px] font-bold text-slate-400">Reference Links</div>
            {rpt.evidenceUrls.map((url, idx) => {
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
          className="w-full min-h-[44px] px-3.5 py-2 rounded-[12px] bg-slate-950/75 border border-sky-400/20 text-xs text-white outline-none focus:border-sky-400"
        />
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2">
          <AdminActionButton
            variant="primary"
            onClick={() => handleUpdateReportStatus(rpt, 'resolved')}
          >
            <CheckCircle2 className="w-4 h-4" /> Resolve
          </AdminActionButton>
          <AdminActionButton
            variant="secondary"
            onClick={() => handleUpdateReportStatus(rpt, 'escalated')}
          >
            <AlertTriangle className="w-4 h-4 text-amber-300" /> Escalate
          </AdminActionButton>
          <AdminActionButton
            variant="secondary"
            onClick={() => handleUpdateReportStatus(rpt, 'needs_info')}
          >
            Needs Info
          </AdminActionButton>
          <AdminActionButton
            variant="danger"
            onClick={() => handleUpdateReportStatus(rpt, 'rejected')}
          >
            <XCircle className="w-4 h-4" /> Reject
          </AdminActionButton>
        </div>

        <div className="grid grid-cols-1 sm:flex sm:flex-wrap gap-2 pt-2 border-t border-white/10">
          <AdminActionButton
            variant="secondary"
            onClick={() => handleEnforceFromReport(rpt, 'warn')}
          >
            <ShieldAlert className="w-4 h-4 text-amber-300" /> Issue Warning
          </AdminActionButton>
          {rpt.targetType === 'au' && (
            <AdminActionButton
              variant="danger"
              onClick={() => handleEnforceFromReport(rpt, 'hide_au')}
            >
              <EyeOff className="w-4 h-4" /> Hide AU & Resolve
            </AdminActionButton>
          )}
          <AdminActionButton
            variant="danger"
            onClick={() => handleEnforceFromReport(rpt, 'ban7')}
          >
            7-Day Ban & Resolve
          </AdminActionButton>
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
              className="p-3 rounded-xl bg-slate-950/60 border border-white/10 text-xs"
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
        <form onSubmit={handleAddInternalNote} className="flex flex-col sm:flex-row gap-2">
          <input
            value={newNote}
            onChange={(e) => setNewNote(e.target.value)}
            placeholder="Add confidential moderator note..."
            className="flex-1 min-h-[44px] px-3.5 py-2 rounded-[12px] bg-slate-950/75 border border-sky-400/20 text-xs text-white outline-none focus:border-sky-400"
          />
          <AdminActionButton
            type="submit"
            variant="primary"
            loading={addingNote}
            success={notePulse.success}
          >
            <MessageSquarePlus className="w-4 h-4" /> Add Note
          </AdminActionButton>
        </form>
      </div>
    </div>
  );

  return (
    <div className="space-y-5">
      {/* Switcher: Confidential Reports vs Appeals */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <AdminSlidingTabs
          layoutId="adminReportsSubView"
          value={subView}
          onChange={setSubView}
          items={[
            {
              key: 'reports',
              label: 'Confidential Reports',
              Icon: Flag,
              badge: ctx.reports.length,
            },
            {
              key: 'appeals',
              label: 'Appeals Queue',
              Icon: Scale,
              badge: ctx.appeals.length,
            },
          ]}
        />
      </div>

      {subView === 'reports' ? (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-2.5">
            <AdminSearchInput
              value={search}
              onChange={setSearch}
              placeholder="Search reports by title, user, category, or ID..."
              className="flex-1"
            />
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="min-h-[44px] px-3.5 py-2 rounded-[12px] bg-[#0C172E]/90 border border-sky-400/20 text-xs text-white outline-none focus:border-sky-400"
            >
              <option value="all">All Categories</option>
              {REPORT_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <AdminFilterChips
            layoutId="adminReportStatusChips"
            value={statusFilter}
            onChange={setStatusFilter}
            options={[
              { value: 'all', label: 'All', count: ctx.reports.length },
              {
                value: 'pending',
                label: 'Pending',
                count: ctx.reports.filter((r) => r.status === 'pending').length,
              },
              {
                value: 'reviewing',
                label: 'Reviewing',
                count: ctx.reports.filter((r) => r.status === 'reviewing').length,
              },
              {
                value: 'escalated',
                label: 'Escalated',
                count: ctx.reports.filter((r) => r.status === 'escalated').length,
              },
              {
                value: 'needs_info',
                label: 'Needs Info',
                count: ctx.reports.filter((r) => r.status === 'needs_info').length,
              },
              {
                value: 'resolved',
                label: 'Resolved',
                count: ctx.reports.filter((r) => r.status === 'resolved').length,
              },
              { value: 'rejected', label: 'Rejected' },
            ]}
          />

          {filteredReports.length === 0 ? (
            <AdminEmptyState
              Icon={Flag}
              title="No reports in this queue"
              description="Everything looks clean here. Reset filters or check back when new reports arrive."
              actionLabel={
                search || statusFilter !== 'all' || categoryFilter !== 'all'
                  ? 'Reset Filters'
                  : undefined
              }
              onAction={() => {
                setSearch('');
                setStatusFilter('all');
                setCategoryFilter('all');
              }}
            />
          ) : (
            <>
              {/* Phone Cards View */}
              <div className="lg:hidden space-y-3">
                {filteredReports.map((rpt) => (
                  <AdminCard key={rpt.id} className="p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className={`font-bold uppercase ${priorityBadge(rpt.priority)}`}>
                        {rpt.priority} · {rpt.category.replace('_', ' ')}
                      </span>
                      <span className="text-slate-400 uppercase font-semibold">{rpt.status}</span>
                    </div>
                    <div>
                      <div className="text-xs font-bold text-white">{rpt.targetTitle}</div>
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        Target: {rpt.reportedUserName} ({rpt.targetType})
                      </div>
                    </div>
                    <AdminActionButton
                      variant="primary"
                      onClick={() => openReport(rpt)}
                      className="w-full"
                    >
                      <Lock className="w-4 h-4" /> Inspect & Take Action
                    </AdminActionButton>
                  </AdminCard>
                ))}
              </div>

              {/* Desktop Split Queue + Inspector */}
              <div className="hidden lg:grid lg:grid-cols-5 gap-5">
                <AdminCard className="lg:col-span-2 divide-y divide-white/10 overflow-hidden h-fit max-h-[68vh] overflow-y-auto">
                  {filteredReports.map((rpt) => (
                    <button
                      key={rpt.id}
                      type="button"
                      onClick={() => openReport(rpt)}
                      className={`w-full min-h-[76px] text-left p-4 space-y-1 transition-colors ${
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
                </AdminCard>

                <AdminCard className="lg:col-span-3 p-5">
                  {!activeReport ? (
                    <AdminEmptyState
                      Icon={Lock}
                      title="Select a confidential report"
                      description="Choose a report from the queue to review evidence, private staff notes, and enforcement actions."
                    />
                  ) : (
                    renderReportDetailBody(activeReport)
                  )}
                </AdminCard>
              </div>

              {/* Phone Bottom Sheet for Active Report Detail */}
              <div className="lg:hidden">
                <AdminBottomSheet
                  open={Boolean(activeReport && mobileDetailOpen)}
                  onClose={() => setMobileDetailOpen(false)}
                  zIndexClass="z-[85]"
                >
                  {activeReport && (
                    <>
                      <div className="px-5 py-3.5 border-b border-white/10 flex items-center justify-between gap-2 shrink-0">
                        <span className="text-xs font-bold text-white truncate">
                          Inspect Report · {activeReport.targetTitle}
                        </span>
                        <AdminActionButton
                          variant="secondary"
                          iconOnly
                          onClick={() => setMobileDetailOpen(false)}
                          aria-label="Close report sheet"
                        >
                          <X className="w-4 h-4" />
                        </AdminActionButton>
                      </div>
                      <div className="flex-1 overflow-y-auto p-5">
                        {renderReportDetailBody(activeReport)}
                      </div>
                    </>
                  )}
                </AdminBottomSheet>
              </div>
            </>
          )}
        </div>
      ) : (
        /* Appeals Queue */
        <div className="space-y-3">
          {ctx.appeals.length === 0 ? (
            <AdminEmptyState
              Icon={Scale}
              title="No appeals submitted"
              description="User ban, warning, and content moderation appeals will appear here for staff review."
            />
          ) : (
            ctx.appeals.map((apl) => (
              <AdminCard key={apl.id} className="p-4 sm:p-5 space-y-3">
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
                  <div className="flex flex-col sm:flex-row gap-2.5 pt-2 border-t border-white/10">
                    <input
                      value={appealNotes[apl.id] || ''}
                      onChange={(e) =>
                        setAppealNotes((prev) => ({ ...prev, [apl.id]: e.target.value }))
                      }
                      placeholder="Staff response visible to appellant..."
                      className="flex-1 min-h-[44px] px-3.5 py-2 rounded-[12px] bg-slate-950/75 border border-sky-400/20 text-xs text-white outline-none focus:border-sky-400"
                    />
                    <AdminActionButton
                      variant="primary"
                      onClick={() =>
                        handleReviewAppeal(apl.id, apl.userId, apl.banId, 'approved')
                      }
                    >
                      Approve & Restore
                    </AdminActionButton>
                    <AdminActionButton
                      variant="secondary"
                      onClick={() =>
                        handleReviewAppeal(apl.id, apl.userId, apl.banId, 'needs_info')
                      }
                    >
                      Needs Info
                    </AdminActionButton>
                    <AdminActionButton
                      variant="danger"
                      onClick={() =>
                        handleReviewAppeal(apl.id, apl.userId, apl.banId, 'rejected')
                      }
                    >
                      Reject
                    </AdminActionButton>
                  </div>
                ) : (
                  apl.staffResponse && (
                    <div className="text-[11px] text-slate-300 pt-2 border-t border-white/10">
                      Reviewed by {apl.reviewedBy}: {apl.staffResponse}
                    </div>
                  )
                )}
              </AdminCard>
            ))
          )}
        </div>
      )}
    </div>
  );
}
