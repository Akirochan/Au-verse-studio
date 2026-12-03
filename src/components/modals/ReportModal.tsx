import React, { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, FileText, Lock, Send, ShieldAlert, X } from 'lucide-react';
import { useStudioStore } from '../../store/useStudioStore';
import {
  listMyReports,
  notifyStaffMembers,
  replyToReportInfoRequest,
  submitModerationReport,
} from '../../lib/moderationSync';
import {
  ModerationReportRecord,
  REPORT_CATEGORIES,
  ReportCategory,
} from '../../types/moderation';
import { BrandLogo } from '../BrandLogo';
import { CaptchaChallenge } from './CaptchaChallenge';

export function ReportModal({
  authUser,
  maxReportsPerHour = 10,
}: {
  authUser: { uid: string; displayName: string | null; email: string | null };
  maxReportsPerHour?: number;
}) {
  const { reportModalTarget, setReportModalTarget, pushToast } = useStudioStore();
  const [tab, setTab] = useState<'submit' | 'my_reports'>('submit');

  const [category, setCategory] = useState<ReportCategory>('Plagiarism');
  const [reason, setReason] = useState('');
  const [additionalNotes, setAdditionalNotes] = useState('');
  const [referenceWorkUrl, setReferenceWorkUrl] = useState('');
  const [evidenceInput, setEvidenceInput] = useState('');
  const [captchaOk, setCaptchaOk] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [myReports, setMyReports] = useState<ModerationReportRecord[]>([]);
  const [loadingReports, setLoadingReports] = useState(false);
  const [infoReplyDrafts, setInfoReplyDrafts] = useState<Record<string, string>>({});
  const [sendingReplyId, setSendingReplyId] = useState<string | null>(null);

  const loadReports = useCallback(async () => {
    setLoadingReports(true);
    try {
      const list = await listMyReports(authUser.uid);
      setMyReports(list);
    } catch {
      // Ignore quietly
    } finally {
      setLoadingReports(false);
    }
  }, [authUser.uid]);

  useEffect(() => {
    if (reportModalTarget) {
      setTab(reportModalTarget.contentId === 'my_reports' ? 'my_reports' : 'submit');
      setReason('');
      setAdditionalNotes('');
      setReferenceWorkUrl('');
      setEvidenceInput('');
      setCaptchaOk(false);
      loadReports();
    }
  }, [reportModalTarget, loadReports]);

  if (!reportModalTarget) return null;

  const isPlagiarismOrCopyright =
    category === 'Plagiarism' || category === 'Copyright Infringement';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!captchaOk || !reason.trim()) return;
    setSubmitting(true);
    try {
      const evidenceUrls = evidenceInput
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 5);

      const reportId = await submitModerationReport({
        reporterId: authUser.uid,
        reporterName: authUser.displayName || authUser.email?.split('@')[0] || 'Creator',
        reporterEmail: authUser.email || undefined,
        reportedUserId: reportModalTarget.reportedUserId,
        reportedUserName: reportModalTarget.reportedUserName,
        reportedContentId: reportModalTarget.contentId,
        reportedContentType: reportModalTarget.contentType,
        reportedContentTitle: reportModalTarget.contentTitle,
        referenceWorkUrl: referenceWorkUrl.trim() || undefined,
        category,
        reason: reason.trim(),
        additionalNotes: additionalNotes.trim() || undefined,
        evidenceUrls,
        maxPerHour: maxReportsPerHour,
      });

      await notifyStaffMembers({
        title: `New ${category} Report (${reportId})`,
        message: `Target "${reportModalTarget.contentTitle}" by ${reportModalTarget.reportedUserName} awaits moderation review.`,
        category,
        actionRef: reportId,
      }).catch(() => undefined);

      pushToast({
        type: 'success',
        title: 'Confidential report submitted',
        message: `Report ID: ${reportId}. Your identity remains hidden from the reported user.`,
      });
      setReason('');
      setAdditionalNotes('');
      setReferenceWorkUrl('');
      setEvidenceInput('');
      setCaptchaOk(false);
      await loadReports();
      setTab('my_reports');
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Unable to submit report',
        message: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendAdditionalInfo = async (rpt: ModerationReportRecord) => {
    const text = (infoReplyDrafts[rpt.id] || '').trim();
    if (!text) return;
    setSendingReplyId(rpt.id);
    try {
      const mergedNotes = [rpt.additionalNotes, `Reporter Follow-up: ${text}`]
        .filter(Boolean)
        .join('\n\n');
      await replyToReportInfoRequest(rpt.id, mergedNotes, rpt.evidenceUrls);
      pushToast({ type: 'success', title: 'Additional information sent to moderators' });
      setInfoReplyDrafts((prev) => ({ ...prev, [rpt.id]: '' }));
      await loadReports();
    } catch {
      pushToast({ type: 'error', title: 'Failed to send additional information' });
    } finally {
      setSendingReplyId(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-3 sm:p-4"
      onClick={() => setReportModalTarget(null)}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-w-2xl w-full max-h-[90vh] rounded-[24px] bg-white dark:bg-[#0A101F] border border-slate-200 dark:border-white/15 shadow-2xl flex flex-col overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-slate-200 dark:border-white/10 flex items-center justify-between gap-3 shrink-0">
          <BrandLogo size={28} subtitle="Confidential Reporting & Tracking" />
          <button
            onClick={() => setReportModalTarget(null)}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-900 dark:hover:text-white"
            aria-label="Close Report Modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-5 py-2.5 border-b border-slate-200 dark:border-white/10 flex items-center gap-2 shrink-0 bg-slate-50/70 dark:bg-white/[0.02]">
          {reportModalTarget.contentId !== 'my_reports' && (
            <button
              onClick={() => setTab('submit')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 ${
                tab === 'submit'
                  ? 'bg-sky-500 text-slate-950'
                  : 'text-slate-500 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-white/10'
              }`}
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              Submit Report
            </button>
          )}
          <button
            onClick={() => setTab('my_reports')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 ${
              tab === 'my_reports'
                ? 'bg-sky-500 text-slate-950'
                : 'text-slate-500 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-white/10'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            My Reports ({myReports.length})
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {tab === 'submit' && reportModalTarget.contentId !== 'my_reports' ? (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 space-y-1">
                <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  Reporting Content
                </div>
                <div className="text-sm font-bold text-slate-900 dark:text-white">
                  {reportModalTarget.contentTitle}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Author: {reportModalTarget.reportedUserName} · Type:{' '}
                  {reportModalTarget.contentType.toUpperCase()}
                </div>
              </div>

              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/25 flex items-start gap-2.5 text-xs text-emerald-700 dark:text-emerald-300">
                <Lock className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  Reporter Privacy Guarantee: Your name, email, notes, and evidence are strictly
                  confidential and never shown to the reported user.
                </span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                  Violation Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ReportCategory)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 text-xs font-medium outline-none focus:border-sky-500"
                >
                  {REPORT_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                  Primary Reason
                </label>
                <input
                  required
                  maxLength={600}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Briefly describe the policy violation..."
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 text-xs outline-none focus:border-sky-500"
                />
              </div>

              {isPlagiarismOrCopyright && (
                <div>
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                    Referenced Original Work URL (for Plagiarism / Copyright Comparison)
                  </label>
                  <input
                    type="url"
                    maxLength={500}
                    value={referenceWorkUrl}
                    onChange={(e) => setReferenceWorkUrl(e.target.value)}
                    placeholder="https://... link to original AU, thread, or artwork"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 text-xs outline-none focus:border-sky-500"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                  Additional Context & Timestamps
                </label>
                <textarea
                  rows={3}
                  maxLength={2000}
                  value={additionalNotes}
                  onChange={(e) => setAdditionalNotes(e.target.value)}
                  placeholder="Include specific panels, quotes, or details to help moderators verify..."
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 text-xs outline-none focus:border-sky-500 resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                  Evidence URLs (Optional, one per line, max 5)
                </label>
                <textarea
                  rows={2}
                  value={evidenceInput}
                  onChange={(e) => setEvidenceInput(e.target.value)}
                  placeholder="https://example.com/screenshot-or-original-post"
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 text-xs outline-none focus:border-sky-500 resize-none"
                />
              </div>

              <CaptchaChallenge
                onVerifiedChange={setCaptchaOk}
                label="Confirm before submitting confidential report"
              />

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setReportModalTarget(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting || !captchaOk || !reason.trim()}
                  className="px-4 py-2 rounded-xl bg-rose-500 hover:bg-rose-400 disabled:opacity-40 text-white text-xs font-semibold flex items-center gap-1.5"
                >
                  <ShieldAlert className="w-3.5 h-3.5" />
                  {submitting ? 'Submitting...' : 'Submit Confidential Report'}
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-3">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Showing only your submitted reports, their current review status, moderator response,
                and outcome. Internal staff notes and moderator identities remain private.
              </div>
              {loadingReports ? (
                <div className="p-8 text-center text-xs text-slate-400">Loading your reports...</div>
              ) : myReports.length === 0 ? (
                <div className="p-8 rounded-2xl border border-dashed border-slate-200 dark:border-white/10 text-center text-xs text-slate-500">
                  You have not submitted any reports yet.
                </div>
              ) : (
                myReports.map((r) => (
                  <div
                    key={r.id}
                    className="p-4 rounded-2xl bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-xs font-bold text-slate-900 dark:text-white">
                        {r.reportedContentTitle}
                      </div>
                      <span className="font-mono-nums text-[11px] font-semibold text-sky-500 uppercase">
                        {r.status.replace('_', ' ')}
                      </span>
                    </div>
                    <div className="text-[11px] font-mono-nums text-slate-500 dark:text-slate-400">
                      ID: {r.id} · {r.category} · Submitted {new Date(r.createdAt).toLocaleString()}
                    </div>
                    {r.moderatorResponse && (
                      <div className="p-2.5 rounded-xl bg-sky-500/10 border border-sky-500/20 text-xs text-slate-700 dark:text-slate-200">
                        <span className="font-semibold">Moderator Response: </span>
                        {r.moderatorResponse}
                      </div>
                    )}
                    {r.resolutionOutcome && (
                      <div className="flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-300">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        <span>Outcome: {r.resolutionOutcome}</span>
                      </div>
                    )}
                    {r.status === 'needs_info' && (
                      <div className="pt-2 border-t border-slate-200 dark:border-white/10 flex gap-2">
                        <input
                          value={infoReplyDrafts[r.id] || ''}
                          onChange={(e) =>
                            setInfoReplyDrafts((prev) => ({ ...prev, [r.id]: e.target.value }))
                          }
                          placeholder="Provide the requested additional details..."
                          className="flex-1 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-xs outline-none focus:border-sky-500"
                        />
                        <button
                          disabled={sendingReplyId === r.id}
                          onClick={() => handleSendAdditionalInfo(r)}
                          className="px-3 py-1.5 rounded-xl bg-sky-500 text-slate-950 text-xs font-semibold flex items-center gap-1"
                        >
                          <Send className="w-3 h-3" />
                          Send
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
