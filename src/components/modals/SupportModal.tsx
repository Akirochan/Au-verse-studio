import React, { useCallback, useEffect, useState } from 'react';
import { LifeBuoy, Send, ShieldCheck, Trash2, X } from 'lucide-react';
import { useStudioStore } from '../../store/useStudioStore';
import {
  createSupportTicket,
  deleteSupportTicket,
  listMySupportTickets,
  SupportTicketCategory,
  SupportTicketRecord,
} from '../../lib/firestoreSync';
import { BrandLogo } from '../BrandLogo';

const CATEGORY_LABELS: Record<SupportTicketCategory, string> = {
  bug: 'Bug Report',
  feature: 'Feature Request',
  account: 'Account & Sign-In',
  general: 'General Support',
};

const STATUS_LABELS: Record<SupportTicketRecord['status'], string> = {
  open: 'Open · In Admin Queue',
  in_progress: 'In Progress',
  resolved: 'Resolved',
};

export function SupportModal({
  authUser,
  isAdmin,
  onOpenAdminPanel,
}: {
  authUser: { uid: string; displayName: string | null; email: string | null } | null;
  isAdmin: boolean;
  onOpenAdminPanel: () => void;
}) {
  const { isSupportModalOpen, setSupportModalOpen, pushToast } = useStudioStore();

  const [category, setCategory] = useState<SupportTicketCategory>('general');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [loadingTickets, setLoadingTickets] = useState(false);
  const [myTickets, setMyTickets] = useState<SupportTicketRecord[]>([]);

  const loadTickets = useCallback(async () => {
    if (!authUser) return;
    setLoadingTickets(true);
    try {
      const list = await listMySupportTickets(authUser.uid);
      setMyTickets(list);
    } catch {
      // Silently ignore if offline or unverified
    } finally {
      setLoadingTickets(false);
    }
  }, [authUser]);

  useEffect(() => {
    if (isSupportModalOpen && authUser) {
      loadTickets();
    }
  }, [isSupportModalOpen, authUser, loadTickets]);

  if (!isSupportModalOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authUser || !authUser.email) {
      pushToast({ type: 'error', title: 'Sign in required to send support tickets' });
      return;
    }
    if (!subject.trim() || !message.trim()) {
      pushToast({ type: 'error', title: 'Please fill in both subject and message' });
      return;
    }

    setSubmitting(true);
    try {
      await createSupportTicket({
        userId: authUser.uid,
        userEmail: authUser.email,
        userName: authUser.displayName || authUser.email.split('@')[0] || 'Creator',
        category,
        subject: subject.trim(),
        message: message.trim(),
      });
      setSubject('');
      setMessage('');
      setCategory('general');
      pushToast({
        type: 'success',
        title: 'Sent to Support',
        message: 'Your ticket was routed directly to the Admin Panel.',
      });
      await loadTickets();
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Could not submit ticket',
        message: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (ticketId: string) => {
    try {
      await deleteSupportTicket(ticketId);
      setMyTickets((prev) => prev.filter((t) => t.id !== ticketId));
      pushToast({ type: 'info', title: 'Ticket removed' });
    } catch {
      pushToast({ type: 'error', title: 'Failed to remove ticket' });
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-md flex items-center justify-center p-3 sm:p-4"
      onClick={() => setSupportModalOpen(false)}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-w-2xl w-full max-h-[88vh] rounded-[24px] bg-white dark:bg-[#0A101F] border border-slate-200 dark:border-white/15 shadow-2xl flex flex-col overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-slate-200 dark:border-white/10 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <BrandLogo size={32} subtitle="Support Desk · Developer: arce" />
          </div>

          <div className="flex items-center gap-2">
            {isAdmin && (
              <button
                onClick={() => {
                  setSupportModalOpen(false);
                  onOpenAdminPanel();
                }}
                className="px-3 py-1.5 rounded-xl bg-sky-500 text-slate-950 text-xs font-semibold flex items-center gap-1.5 hover:bg-sky-400"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                Open Admin Panel
              </button>
            )}
            <button
              onClick={() => setSupportModalOpen(false)}
              className="p-1.5 rounded-xl text-slate-400 hover:text-slate-900 dark:hover:text-white"
              aria-label="Close Support"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          <div className="flex items-start justify-between gap-4 border-b border-slate-200 dark:border-white/10 pb-4">
            <div>
              <h2 className="text-base font-bold font-display flex items-center gap-2">
                <LifeBuoy className="w-4 h-4 text-sky-400" />
                Contact Support
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Messages submitted here go straight into the developer&apos;s Admin Panel inbox for review.
              </p>
            </div>
            <div className="text-right text-xs text-slate-500 dark:text-slate-400 shrink-0">
              <div className="font-semibold text-slate-700 dark:text-slate-200">Developer: arce</div>
              <div>AUVERSE Studio</div>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                  Topic
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as SupportTicketCategory)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 text-xs font-medium outline-none focus:border-sky-500"
                >
                  {(Object.keys(CATEGORY_LABELS) as SupportTicketCategory[]).map((key) => (
                    <option key={key} value={key}>
                      {CATEGORY_LABELS[key]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                  Subject
                </label>
                <input
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  maxLength={140}
                  required
                  placeholder="Short summary..."
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 text-xs outline-none focus:border-sky-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                Message
              </label>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                rows={4}
                maxLength={2000}
                required
                placeholder="Describe the issue, feedback, or question..."
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 text-xs outline-none focus:border-sky-500 resize-none"
              />
            </div>

            <div className="flex items-center justify-end">
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-slate-950 text-xs font-semibold flex items-center gap-1.5"
              >
                <Send className="w-3.5 h-3.5" />
                {submitting ? 'Sending...' : 'Send to Admin Support'}
              </button>
            </div>
          </form>

          <div className="pt-4 border-t border-slate-200 dark:border-white/10 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Your Support Requests
              </h3>
              <span className="text-xs font-mono-nums text-slate-400">{myTickets.length} total</span>
            </div>

            {loadingTickets ? (
              <div className="text-xs text-slate-400 py-4 text-center">Loading your requests...</div>
            ) : myTickets.length === 0 ? (
              <div className="text-xs text-slate-500 dark:text-slate-400 py-6 text-center rounded-2xl border border-dashed border-slate-200 dark:border-white/10">
                No tickets submitted yet.
              </div>
            ) : (
              <div className="space-y-2.5">
                {myTickets.map((t) => (
                  <div
                    key={t.id}
                    className="p-3.5 rounded-2xl bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-xs font-bold text-slate-900 dark:text-white">
                          {t.subject}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                          {CATEGORY_LABELS[t.category]} · {STATUS_LABELS[t.status]} ·{' '}
                          {new Date(t.createdAt).toLocaleDateString()}
                        </div>
                      </div>
                      <button
                        onClick={() => handleDelete(t.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400"
                        title="Delete request"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 whitespace-pre-wrap">
                      {t.message}
                    </p>
                    {t.adminReply && (
                      <div className="p-2.5 rounded-xl bg-sky-500/10 border border-sky-500/20 text-xs">
                        <div className="font-semibold text-sky-500 dark:text-sky-300 mb-0.5">
                          Reply from {t.repliedBy || 'arce'}:
                        </div>
                        <div className="text-slate-700 dark:text-slate-200 whitespace-pre-wrap">
                          {t.adminReply}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
