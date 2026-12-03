import React, { useCallback, useEffect, useState } from 'react';
import { AlertCircle, Check, Gavel, Scale, ShieldAlert, X } from 'lucide-react';
import { useStudioStore } from '../../store/useStudioStore';
import {
  acknowledgeWarning,
  listMyAppeals,
  listMyBans,
  listMyWarnings,
  notifyStaffMembers,
  submitAppeal,
} from '../../lib/moderationSync';
import {
  AdminUserRecord,
  AppealRecord,
  AppealSanctionType,
  UserBanRecord,
  UserWarningRecord,
} from '../../types/moderation';
import { BrandLogo } from '../BrandLogo';
import { CaptchaChallenge } from './CaptchaChallenge';

export function AppealsSafetyModal({
  authUser,
  userProfile,
}: {
  authUser: { uid: string; displayName: string | null; email: string | null };
  userProfile: AdminUserRecord | null;
}) {
  const { isAppealsModalOpen, setAppealsModalOpen, pushToast } = useStudioStore();
  const [warnings, setWarnings] = useState<UserWarningRecord[]>([]);
  const [bans, setBans] = useState<UserBanRecord[]>([]);
  const [appeals, setAppeals] = useState<AppealRecord[]>([]);
  const [loading, setLoading] = useState(false);

  const [sanctionId, setSanctionId] = useState('');
  const [sanctionType, setSanctionType] = useState<AppealSanctionType>('warning');
  const [reason, setReason] = useState('');
  const [explanation, setExplanation] = useState('');
  const [attachmentsInput, setAttachmentsInput] = useState('');
  const [captchaOk, setCaptchaOk] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const loadSafetyData = useCallback(async () => {
    setLoading(true);
    try {
      const [wList, bList, aList] = await Promise.all([
        listMyWarnings(authUser.uid),
        listMyBans(authUser.uid),
        listMyAppeals(authUser.uid),
      ]);
      setWarnings(wList);
      setBans(bList);
      setAppeals(aList);
      const firstActiveBan = bList.find((b) => b.active && b.appealEligible);
      if (firstActiveBan) {
        setSanctionId(firstActiveBan.id);
        setSanctionType(
          firstActiveBan.banType === 'temporary'
            ? 'temporary_ban'
            : firstActiveBan.banType === 'permanent'
              ? 'permanent_ban'
              : firstActiveBan.banType === 'publishing_ban'
                ? 'publishing_ban'
                : firstActiveBan.banType === 'comment_ban'
                  ? 'comment_ban'
                  : 'messaging_ban'
        );
      } else if (wList[0]) {
        setSanctionId(wList[0].id);
        setSanctionType('warning');
      }
    } catch {
      // Ignore quietly
    } finally {
      setLoading(false);
    }
  }, [authUser.uid]);

  useEffect(() => {
    if (isAppealsModalOpen) {
      loadSafetyData();
    }
  }, [isAppealsModalOpen, loadSafetyData]);

  if (!isAppealsModalOpen) return null;

  const handleAcknowledge = async (warningId: string) => {
    try {
      await acknowledgeWarning(warningId);
      setWarnings((prev) =>
        prev.map((w) => (w.id === warningId ? { ...w, acknowledged: true } : w))
      );
      pushToast({ type: 'info', title: 'Warning acknowledged' });
    } catch {
      pushToast({ type: 'error', title: 'Could not acknowledge warning' });
    }
  };

  const handleSubmitAppeal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!captchaOk || !reason.trim()) return;
    setSubmitting(true);
    try {
      const attachmentUrls = attachmentsInput
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 5);
      const appealId = await submitAppeal({
        userId: authUser.uid,
        userName: authUser.displayName || authUser.email?.split('@')[0] || 'Creator',
        userEmail: authUser.email || undefined,
        sanctionId: sanctionId.trim() || `case_${authUser.uid.slice(0, 8)}`,
        sanctionType,
        reason: reason.trim(),
        explanation: explanation.trim() || undefined,
        attachmentUrls,
      });
      await notifyStaffMembers({
        title: `New Appeal Submitted (${appealId})`,
        message: `${authUser.displayName || 'Creator'} submitted an appeal for ${sanctionType.replace('_', ' ')}.`,
        category: 'Appeal',
        actionRef: appealId,
      }).catch(() => undefined);

      pushToast({
        type: 'success',
        title: 'Appeal submitted for staff review',
        message: `Appeal ID: ${appealId}`,
      });
      setReason('');
      setExplanation('');
      setAttachmentsInput('');
      setCaptchaOk(false);
      await loadSafetyData();
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Appeal submission failed',
        message: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const activeRestrictions = [
    userProfile?.publishingRestricted && 'Publishing Restricted',
    userProfile?.commentingRestricted && 'Commenting Restricted / Muted',
    userProfile?.messagingRestricted && 'Messaging Restricted',
  ].filter(Boolean) as string[];

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-3 sm:p-4"
      onClick={() => setAppealsModalOpen(false)}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-w-3xl w-full max-h-[90vh] rounded-[24px] bg-white dark:bg-[#0A101F] border border-slate-200 dark:border-white/15 shadow-2xl flex flex-col overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-slate-200 dark:border-white/10 flex items-center justify-between gap-3 shrink-0">
          <BrandLogo size={28} subtitle="Account Standing, Warnings & Appeals" />
          <button
            onClick={() => setAppealsModalOpen(false)}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-900 dark:hover:text-white"
            aria-label="Close Safety and Appeals"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {/* Account Standing Banner */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Account Standing
              </div>
              <div className="text-sm font-bold mt-0.5 capitalize">
                {userProfile?.status || 'active'}
                {activeRestrictions.length > 0 ? ` · ${activeRestrictions.join(', ')}` : ''}
              </div>
              {userProfile?.banReason && (
                <div className="text-xs text-rose-400 mt-1">Reason: {userProfile.banReason}</div>
              )}
            </div>
            <div className="text-right font-mono-nums text-xs text-slate-500 dark:text-slate-400">
              <div>{warnings.length} warnings</div>
              <div>{appeals.length} appeals</div>
            </div>
          </div>

          {loading ? (
            <div className="p-6 text-center text-xs text-slate-400">Loading standing records...</div>
          ) : (
            <>
              {/* Active Sanctions / Bans */}
              {bans.length > 0 && (
                <section className="space-y-2.5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    <Gavel className="w-3.5 h-3.5 text-rose-400" />
                    Moderation Sanctions & Restrictions
                  </h3>
                  {bans.map((b) => (
                    <div
                      key={b.id}
                      className="p-3.5 rounded-2xl bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs font-bold">
                        <span>
                          {b.banType.replace('_', ' ').toUpperCase()} · {b.category}
                        </span>
                        <span className={b.active ? 'text-rose-400' : 'text-emerald-400'}>
                          {b.active ? 'Active' : 'Resolved / Lifted'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300">{b.reason}</p>
                      <div className="text-[11px] font-mono-nums text-slate-400 flex flex-wrap items-center justify-between gap-2">
                        <span>
                          ID: {b.id} · Issued {new Date(b.createdAt).toLocaleDateString()}
                          {b.expiresAt ? ` · Expires ${new Date(b.expiresAt).toLocaleDateString()}` : ''}
                        </span>
                        <span>{b.appealEligible ? 'Appeal Eligible' : 'Final Decision'}</span>
                      </div>
                    </div>
                  ))}
                </section>
              )}

              {/* Warning History */}
              <section className="space-y-2.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5 text-amber-400" />
                  Warnings ({warnings.length})
                </h3>
                {warnings.length === 0 ? (
                  <div className="p-4 rounded-2xl border border-dashed border-slate-200 dark:border-white/10 text-xs text-slate-500">
                    No warnings on your account.
                  </div>
                ) : (
                  warnings.map((w) => (
                    <div
                      key={w.id}
                      className="p-3.5 rounded-2xl bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-amber-500">
                          {w.category}
                        </span>
                        <span className="text-[11px] font-mono-nums text-slate-400">
                          {new Date(w.createdAt).toLocaleDateString()} · Moderator: {w.moderatorName}
                        </span>
                      </div>
                      <p className="text-xs text-slate-700 dark:text-slate-200">{w.reason}</p>
                      {w.evidenceSummary && (
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          Reference: {w.evidenceSummary}
                        </div>
                      )}
                      {!w.acknowledged && (
                        <button
                          onClick={() => handleAcknowledge(w.id)}
                          className="px-3 py-1 rounded-lg border border-sky-400/40 text-sky-500 text-xs font-semibold inline-flex items-center gap-1"
                        >
                          <Check className="w-3 h-3" />
                          Acknowledge Notice
                        </button>
                      )}
                    </div>
                  ))
                )}
              </section>

              {/* Submit Appeal Form */}
              <section className="space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                  <Scale className="w-3.5 h-3.5 text-sky-400" />
                  Submit an Appeal
                </h3>
                {userProfile?.appealEligible === false ? (
                  <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/25 text-xs text-rose-400">
                    Your account has been marked ineligible for further automated appeals.
                  </div>
                ) : (
                  <form
                    onSubmit={handleSubmitAppeal}
                    className="p-4 rounded-2xl bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 space-y-3"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-500 mb-1">
                          Action Type
                        </label>
                        <select
                          value={sanctionType}
                          onChange={(e) => setSanctionType(e.target.value as AppealSanctionType)}
                          className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-xs outline-none"
                        >
                          <option value="warning">Warning</option>
                          <option value="temporary_ban">Temporary Suspension</option>
                          <option value="permanent_ban">Permanent Ban</option>
                          <option value="publishing_ban">Publishing Restriction</option>
                          <option value="comment_ban">Commenting Restriction / Mute</option>
                          <option value="messaging_ban">Messaging Restriction</option>
                          <option value="content_removal">Removed / Hidden AU</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-500 mb-1">
                          Sanction / Content ID
                        </label>
                        <input
                          value={sanctionId}
                          onChange={(e) => setSanctionId(e.target.value)}
                          placeholder="e.g. ban_... or au_..."
                          className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-xs font-mono-nums outline-none"
                        />
                      </div>
                    </div>

                    <input
                      required
                      maxLength={600}
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      placeholder="Primary reason for appealing this moderation action..."
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-xs outline-none focus:border-sky-500"
                    />
                    <textarea
                      rows={3}
                      maxLength={2000}
                      value={explanation}
                      onChange={(e) => setExplanation(e.target.value)}
                      placeholder="Supporting context, proof of original authorship, or revisions made..."
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-xs outline-none focus:border-sky-500 resize-none"
                    />
                    <textarea
                      rows={2}
                      value={attachmentsInput}
                      onChange={(e) => setAttachmentsInput(e.target.value)}
                      placeholder="Supporting attachment links (optional, https://..., one per line)"
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-xs outline-none focus:border-sky-500 resize-none"
                    />
                    <CaptchaChallenge
                      onVerifiedChange={setCaptchaOk}
                      label="Verification required to submit an appeal"
                    />
                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={submitting || !captchaOk || !reason.trim()}
                        className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-40 text-slate-950 text-xs font-semibold flex items-center gap-1.5"
                      >
                        <ShieldAlert className="w-3.5 h-3.5" />
                        {submitting ? 'Submitting...' : 'Submit Appeal'}
                      </button>
                    </div>
                  </form>
                )}
              </section>

              {/* My Appeals History */}
              {appeals.length > 0 && (
                <section className="space-y-2.5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    My Appeals ({appeals.length})
                  </h3>
                  {appeals.map((a) => (
                    <div
                      key={a.id}
                      className="p-3.5 rounded-2xl bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs font-bold">
                        <span>{a.sanctionType.replace('_', ' ').toUpperCase()}</span>
                        <span className="font-mono-nums text-sky-500 uppercase">
                          {a.status.replace('_', ' ')}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300">{a.reason}</p>
                      {a.staffDecisionNote && (
                        <div className="p-2 rounded-xl bg-sky-500/10 border border-sky-500/20 text-xs">
                          <span className="font-semibold">Decision Note: </span>
                          {a.staffDecisionNote}
                        </div>
                      )}
                      <div className="text-[11px] font-mono-nums text-slate-400">
                        ID: {a.id} · Submitted {new Date(a.createdAt).toLocaleString()}
                      </div>
                    </div>
                  ))}
                </section>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
