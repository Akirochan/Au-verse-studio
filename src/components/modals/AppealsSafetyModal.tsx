import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  FileWarning,
  Scale,
  Send,
  ShieldAlert,
  X,
} from 'lucide-react';
import {
  acknowledgeWarning,
  liftExpiredBansForUser,
  listMyAppeals,
  listMyBans,
  listMyReports,
  listMyWarnings,
  submitAppeal,
} from '../../lib/moderationSync';
import { useStudioStore } from '../../store/useStudioStore';
import {
  AccountStatus,
  AppealRecord,
  isBanRecordActive,
  ModerationReportRecord,
  sanitizeSafeHttpUrl,
  UserBanRecord,
  UserWarningRecord,
} from '../../types/moderation';

type SafetyTab = 'standing' | 'appeal_form' | 'history';

export function AppealsSafetyModal({
  authUser,
  userStatus = 'active',
  onOpenTransparency,
  onStandingUpdated,
}: {
  authUser: { uid: string; displayName: string | null; email: string | null };
  userStatus?: AccountStatus;
  onOpenTransparency: () => void;
  onStandingUpdated?: () => void;
}) {
  const { isAppealsModalOpen, isTransparencyModalOpen, setAppealsModalOpen, pushToast } =
    useStudioStore();
  const [tab, setTab] = useState<SafetyTab>('standing');
  const [warnings, setWarnings] = useState<UserWarningRecord[]>([]);
  const [bans, setBans] = useState<UserBanRecord[]>([]);
  const [appeals, setAppeals] = useState<AppealRecord[]>([]);
  const [myReports, setMyReports] = useState<ModerationReportRecord[]>([]);
  const [loading, setLoading] = useState(false);

  // Appeal form
  const [targetType, setTargetType] = useState<'ban' | 'warning' | 'content'>('ban');
  const [targetSummary, setTargetSummary] = useState('');
  const [reason, setReason] = useState('');
  const [details, setDetails] = useState('');
  const [proofUrl, setProofUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadSafety = useCallback(async () => {
    setLoading(true);
    try {
      const [w, b, a, r] = await Promise.all([
        listMyWarnings(authUser.uid).catch(() => [] as UserWarningRecord[]),
        listMyBans(authUser.uid).catch(() => [] as UserBanRecord[]),
        listMyAppeals(authUser.uid).catch(() => [] as AppealRecord[]),
        listMyReports(authUser.uid).catch(() => [] as ModerationReportRecord[]),
      ]);
      setWarnings(w);
      setBans(b);
      setAppeals(a);
      setMyReports(r);
      if (userStatus !== 'active' && !b.some((ban) => isBanRecordActive(ban))) {
        const lifted = await liftExpiredBansForUser(authUser.uid);
        if (lifted) {
          onStandingUpdated?.();
        }
      }
    } finally {
      setLoading(false);
    }
  }, [authUser.uid, onStandingUpdated, userStatus]);

  useEffect(() => {
    if (isAppealsModalOpen) {
      loadSafety();
    }
  }, [isAppealsModalOpen, loadSafety]);

  useEffect(() => {
    if (!isAppealsModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isTransparencyModalOpen) {
        setAppealsModalOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isAppealsModalOpen, isTransparencyModalOpen, setAppealsModalOpen]);

  if (!isAppealsModalOpen) return null;

  const handleAcknowledge = async (warningId: string) => {
    try {
      await acknowledgeWarning(warningId);
      await loadSafety();
      pushToast({ type: 'info', title: 'Warning acknowledged' });
    } catch {
      pushToast({ type: 'error', title: 'Could not acknowledge warning' });
    }
  };

  const handleSubmitAppeal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetSummary.trim() || !reason.trim()) {
      pushToast({ type: 'error', title: 'Provide target summary and appeal reason' });
      return;
    }
    setSubmitting(true);
    try {
      await submitAppeal({
        userId: authUser.uid,
        userName: authUser.displayName || authUser.email?.split('@')[0] || 'Creator',
        targetType,
        targetSummary: targetSummary.trim(),
        reason: reason.trim(),
        details: details.trim() || undefined,
        proofUrl: sanitizeSafeHttpUrl(proofUrl) || undefined,
      });
      setTargetSummary('');
      setReason('');
      setDetails('');
      setProofUrl('');
      setTab('history');
      await loadSafety();
      pushToast({
        type: 'success',
        title: 'Appeal submitted',
        message: 'You will be notified once a moderator completes review.',
      });
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Could not submit appeal',
        message: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[65] bg-black/75 backdrop-blur-md flex items-center justify-center p-3 sm:p-4"
      onClick={() => setAppealsModalOpen(false)}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-w-3xl w-full max-h-[88vh] rounded-[24px] bg-white dark:bg-[#0A101F] border border-slate-200 dark:border-white/15 shadow-2xl flex flex-col overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-slate-200 dark:border-white/10 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <Scale className="w-5 h-5 text-amber-400" />
            <div>
              <h2 className="text-sm font-bold font-display">Account Standing, Safety & Appeals</h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Standing: <strong className="uppercase">{userStatus}</strong>
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                setAppealsModalOpen(false);
                onOpenTransparency();
              }}
              className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-white/15 text-xs font-semibold hover:border-sky-400"
            >
              Policies & Guidelines
            </button>
            <button
              onClick={() => setAppealsModalOpen(false)}
              className="p-1.5 rounded-xl text-slate-400 hover:text-slate-900 dark:hover:text-white"
              aria-label="Close Safety Center"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="px-5 pt-3 flex items-center gap-5 border-b border-slate-200 dark:border-white/10 text-xs font-semibold shrink-0">
          {(
            [
              ['standing', `Standing (${warnings.length + bans.length})`],
              ['appeal_form', 'Submit Appeal'],
              ['history', `My Appeals & Reports (${appeals.length + myReports.length})`],
            ] as [SafetyTab, string][]
          ).map(([k, label]) => (
            <button
              key={k}
              onClick={() => setTab(k)}
              className={`pb-2.5 border-b-2 transition-colors ${
                tab === k
                  ? 'border-sky-500 text-slate-900 dark:text-white'
                  : 'border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4 text-xs">
          {loading ? (
            <div className="py-12 text-center text-slate-500">Loading safety records...</div>
          ) : tab === 'standing' ? (
            <>
              <div className="p-4 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.03] flex items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-bold">
                    Current Account Status:{' '}
                    <span
                      className={
                        userStatus === 'active' ? 'text-emerald-400' : 'text-rose-400'
                      }
                    >
                      {userStatus.toUpperCase()}
                    </span>
                  </div>
                  <p className="text-slate-500 dark:text-slate-400 mt-0.5">
                    {userStatus === 'active'
                      ? 'Your account is in good standing across AUVERSE Studio.'
                      : 'An enforcement action affects this account. You may review details or submit an appeal below.'}
                  </p>
                </div>
                <button
                  onClick={() => setTab('appeal_form')}
                  className="px-3.5 py-2 rounded-xl bg-sky-500 text-slate-950 font-semibold shrink-0"
                >
                  Appeal a Decision
                </button>
              </div>

              {bans.length > 0 && (
                <div className="space-y-2">
                  <div className="font-bold text-rose-400 flex items-center gap-1.5">
                    <ShieldAlert className="w-4 h-4" />
                    Bans & Restrictions
                  </div>
                  {bans.map((b) => {
                    const activeNow = isBanRecordActive(b);
                    return (
                      <div
                        key={b.id}
                        className="p-3.5 rounded-2xl border border-rose-500/30 bg-rose-500/10 space-y-1.5"
                      >
                        <div className="flex items-center justify-between font-semibold">
                          <span className="uppercase">{b.type.replace(/_/g, ' ')}</span>
                          <span>{activeNow ? 'Active' : 'Revoked / Expired'}</span>
                        </div>
                        <p className="text-slate-200">{b.reason}</p>
                        <div className="text-[11px] text-slate-400 flex items-center justify-between gap-2 flex-wrap">
                          <span>
                            Issued {new Date(b.createdAt).toLocaleDateString()}
                            {b.expiresAt ? ` · Ends ${new Date(b.expiresAt).toLocaleDateString()}` : ''}
                          </span>
                          {b.appealEligible && activeNow && (
                            <button
                              onClick={() => {
                                setTargetType('ban');
                                setTargetSummary(`${b.type.replace(/_/g, ' ')}: ${b.reason.slice(0, 80)}`);
                                setTab('appeal_form');
                              }}
                              className="text-sky-400 font-semibold hover:underline"
                            >
                              Appeal This Action
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {warnings.length > 0 && (
                <div className="space-y-2">
                  <div className="font-bold text-amber-400 flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4" />
                    Warnings ({warnings.length})
                  </div>
                  {warnings.map((w) => (
                    <div
                      key={w.id}
                      className="p-3.5 rounded-2xl border border-amber-500/30 bg-amber-500/10 flex items-start justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="font-semibold uppercase text-amber-300">
                          {w.level.replace(/_/g, ' ')}
                        </div>
                        <p className="text-slate-200">{w.reason}</p>
                        <div className="text-[11px] text-slate-400">
                          {new Date(w.createdAt).toLocaleDateString()}
                        </div>
                      </div>
                      {!w.acknowledged ? (
                        <button
                          onClick={() => handleAcknowledge(w.id)}
                          className="px-3 py-1.5 rounded-xl bg-amber-400 text-slate-950 font-semibold shrink-0"
                        >
                          Acknowledge
                        </button>
                      ) : (
                        <span className="text-[11px] text-emerald-400 inline-flex items-center gap-1 shrink-0">
                          <Check className="w-3 h-3" /> Acknowledged
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {bans.length === 0 && warnings.length === 0 && (
                <div className="py-8 text-center text-slate-500">
                  No active warnings or restrictions on your account.
                </div>
              )}
            </>
          ) : tab === 'appeal_form' ? (
            <form onSubmit={handleSubmitAppeal} className="space-y-3.5">
              <div>
                <label className="text-[11px] font-semibold text-slate-400 block mb-1">
                  Action Being Appealed
                </label>
                <select
                  value={targetType}
                  onChange={(e) => setTargetType(e.target.value as 'ban' | 'warning' | 'content')}
                  className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-white/10 outline-none"
                >
                  <option value="ban">Account Ban / Suspension / Restriction</option>
                  <option value="warning">Account Warning</option>
                  <option value="content">AU Content Removal / Hide</option>
                </select>
              </div>
              <div>
                <label className="text-[11px] font-semibold text-slate-400 block mb-1">
                  Target Summary *
                </label>
                <input
                  value={targetSummary}
                  onChange={(e) => setTargetSummary(e.target.value)}
                  placeholder="e.g. Removed AU 'Midnight Train' or Suspension on account"
                  className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-white/10 outline-none focus:border-sky-500"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-slate-400 block mb-1">
                  Core Reason *
                </label>
                <input
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Why do you believe this moderation decision should be reconsidered?"
                  className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-white/10 outline-none focus:border-sky-500"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-slate-400 block mb-1">
                  Detailed Explanation
                </label>
                <textarea
                  rows={4}
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  placeholder="Provide full context, corrections made, or authorship details..."
                  className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-white/10 outline-none focus:border-sky-500"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-slate-400 block mb-1">
                  Supporting Proof URL (optional)
                </label>
                <input
                  value={proofUrl}
                  onChange={(e) => setProofUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-white/10 outline-none focus:border-sky-500"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold inline-flex items-center gap-1.5"
              >
                <Send className="w-3.5 h-3.5" />
                {submitting ? 'Submitting...' : 'Submit Appeal'}
              </button>
            </form>
          ) : (
            <div className="space-y-5">
              <div className="space-y-2">
                <div className="font-bold text-slate-900 dark:text-white">
                  My Appeals ({appeals.length})
                </div>
                {appeals.length === 0 ? (
                  <p className="text-slate-500">No appeals submitted.</p>
                ) : (
                  appeals.map((apl) => (
                    <div
                      key={apl.id}
                      className="p-3.5 rounded-2xl border border-slate-200 dark:border-white/10 space-y-1.5"
                    >
                      <div className="flex items-center justify-between font-semibold">
                        <span>{apl.targetSummary}</span>
                        <span className="uppercase text-sky-400">{apl.status.replace('_', ' ')}</span>
                      </div>
                      <p className="text-slate-400">{apl.reason}</p>
                      {apl.staffResponse && (
                        <div className="p-2.5 rounded-xl bg-sky-500/10 border border-sky-500/20 text-sky-200">
                          Staff response: {apl.staffResponse}
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>

              <div className="space-y-2 pt-3 border-t border-slate-200 dark:border-white/10">
                <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <FileWarning className="w-4 h-4 text-sky-400" />
                  Reports I Submitted ({myReports.length})
                </div>
                {myReports.length === 0 ? (
                  <p className="text-slate-500">You have not filed any reports.</p>
                ) : (
                  myReports.map((rpt) => (
                    <div
                      key={rpt.id}
                      className="p-3.5 rounded-2xl border border-slate-200 dark:border-white/10 space-y-1"
                    >
                      <div className="flex items-center justify-between font-semibold">
                        <span>
                          {rpt.targetTitle} · {rpt.category.replace('_', ' ')}
                        </span>
                        <span className="uppercase text-amber-400">{rpt.status.replace('_', ' ')}</span>
                      </div>
                      {rpt.resolutionSummary && (
                        <p className="text-slate-400">Outcome: {rpt.resolutionSummary}</p>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
