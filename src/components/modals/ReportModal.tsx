import React, { useEffect, useState } from 'react';
import { Flag, Lock, Send, X } from 'lucide-react';
import { createReport } from '../../lib/moderationSync';
import { useStudioStore } from '../../store/useStudioStore';
import {
  REPORT_CATEGORIES,
  ReportCategory,
  sanitizeSafeHttpUrl,
} from '../../types/moderation';

export function ReportModal({
  authUser,
}: {
  authUser: { uid: string; displayName: string | null; email: string | null };
}) {
  const { reportModalTarget, setReportModalTarget, pushToast } = useStudioStore();
  const [category, setCategory] = useState<ReportCategory>('plagiarism');
  const [description, setDescription] = useState('');
  const [evidenceText, setEvidenceText] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (reportModalTarget) {
      setCategory('plagiarism');
      setDescription('');
      setEvidenceText('');
    }
  }, [reportModalTarget]);

  useEffect(() => {
    if (!reportModalTarget) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setReportModalTarget(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [reportModalTarget, setReportModalTarget]);

  if (!reportModalTarget) return null;

  const selectedMeta =
    REPORT_CATEGORIES.find((c) => c.id === category) || REPORT_CATEGORIES[0];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim()) {
      pushToast({ type: 'error', title: 'Please provide details for your report' });
      return;
    }

    const evidenceUrls = evidenceText
      .split(/\s+/)
      .map((u) => sanitizeSafeHttpUrl(u))
      .filter(Boolean)
      .slice(0, 5);

    setSubmitting(true);
    try {
      await createReport({
        category,
        reporterId: authUser.uid,
        reporterName: authUser.displayName || authUser.email?.split('@')[0] || 'Creator',
        reportedUserId: reportModalTarget.reportedUserId,
        reportedUserName: reportModalTarget.reportedUserName,
        targetType: reportModalTarget.contentType,
        targetId: reportModalTarget.contentId,
        targetTitle: reportModalTarget.contentTitle,
        description: description.trim(),
        evidenceUrls,
        priority: selectedMeta.defaultPriority,
      });
      setReportModalTarget(null);
      pushToast({
        type: 'success',
        title: 'Confidential report submitted',
        message: 'Moderators will review it privately. Your identity is protected.',
      });
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Failed to submit report',
        message: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[65] bg-black/75 backdrop-blur-md flex items-center justify-center p-3 sm:p-4"
      onClick={() => setReportModalTarget(null)}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-w-lg w-full rounded-[24px] bg-white dark:bg-[#0A101F] border border-slate-200 dark:border-white/15 shadow-2xl overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-slate-200 dark:border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Flag className="w-4 h-4 text-rose-400" />
            <div>
              <h2 className="text-sm font-bold font-display">Submit Confidential Report</h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[320px]">
                Target: {reportModalTarget.contentTitle}
              </p>
            </div>
          </div>
          <button
            onClick={() => setReportModalTarget(null)}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-900 dark:hover:text-white"
            aria-label="Close Report Modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs">
          <div className="p-3 rounded-2xl bg-sky-500/10 border border-sky-500/25 flex items-start gap-2.5 text-slate-600 dark:text-slate-300">
            <Lock className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
            <span>
              Reports are strictly confidential. Your name, account, and evidence links are never
              shared with the reported user.
            </span>
          </div>

          <div>
            <label className="text-[11px] font-semibold text-slate-400 block mb-1">
              Violation Category
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as ReportCategory)}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-white/10 outline-none focus:border-sky-500"
            >
              {REPORT_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-[11px] font-semibold text-slate-400 block mb-1">
              Details & Context *
            </label>
            <textarea
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={2000}
              placeholder="Explain what happened, specific chapters/panels involved, or original work reference for plagiarism checks..."
              className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-white/10 outline-none focus:border-sky-500"
            />
          </div>

          <div>
            <label className="text-[11px] font-semibold text-slate-400 block mb-1">
              Evidence / Reference URLs (optional, space-separated)
            </label>
            <input
              value={evidenceText}
              onChange={(e) => setEvidenceText(e.target.value)}
              placeholder="https://original-au-link..."
              className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-white/10 outline-none focus:border-sky-500"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setReportModalTarget(null)}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-white/15 font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-xl bg-rose-500 hover:bg-rose-400 text-white font-semibold flex items-center gap-1.5 disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              {submitting ? 'Submitting...' : 'Submit Report'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
