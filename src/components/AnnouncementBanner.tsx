import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowUpRight, BadgeCheck, Megaphone, Pin, X } from 'lucide-react';
import {
  AnnouncementRecord,
  isStaffRole,
  sanitizeSafeHttpUrl,
  UserRole,
} from '../types/moderation';

const DISMISSED_KEY = 'auverse_dismissed_announcements_v1';

function getDismissedSet(): Set<string> {
  try {
    const raw = sessionStorage.getItem(DISMISSED_KEY);
    return raw ? new Set(JSON.parse(raw) as string[]) : new Set();
  } catch {
    return new Set();
  }
}

function saveDismissedId(id: string) {
  try {
    const set = getDismissedSet();
    set.add(id);
    sessionStorage.setItem(DISMISSED_KEY, JSON.stringify(Array.from(set).slice(-30)));
  } catch {
    // Ignore storage issues
  }
}

export function isAnnouncementVisibleToUser(
  ann: AnnouncementRecord,
  uid: string,
  role: UserRole,
  verifiedCreator: boolean
): boolean {
  if (!ann.active) return false;
  if (ann.scheduledFor) {
    const schedTime = new Date(ann.scheduledFor).getTime();
    if (!Number.isNaN(schedTime) && schedTime > Date.now()) {
      return false;
    }
  }
  if (ann.targetAudience === 'everyone') return true;
  if (ann.targetAudience === 'moderators') return isStaffRole(role);
  if (ann.targetAudience === 'verified_creators') {
    return verifiedCreator || role === 'verified_creator' || isStaffRole(role);
  }
  if (ann.targetAudience === 'selected_users') {
    return ann.targetUserIds.includes(uid) || isStaffRole(role);
  }
  return true;
}

export function AnnouncementBanner({
  announcements,
  currentUid,
  currentRole,
  verifiedCreator,
}: {
  announcements: AnnouncementRecord[];
  currentUid: string;
  currentRole: UserRole;
  verifiedCreator: boolean;
}) {
  const [dismissedIds, setDismissedIds] = useState<Set<string>>(() => getDismissedSet());

  const activeBanner = useMemo(() => {
    const eligible = announcements.filter(
      (a) =>
        isAnnouncementVisibleToUser(a, currentUid, currentRole, verifiedCreator) &&
        !dismissedIds.has(a.id)
    );
    return eligible[0] || null;
  }, [announcements, currentUid, currentRole, verifiedCreator, dismissedIds]);

  const dismissCurrent = (id: string) => {
    saveDismissedId(id);
    setDismissedIds((prev) => {
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  };

  useEffect(() => {
    if (!activeBanner) return;
    const timer = setTimeout(() => {
      dismissCurrent(activeBanner.id);
    }, 10000);
    return () => clearTimeout(timer);
  }, [activeBanner]);

  const safeActionUrl = activeBanner ? sanitizeSafeHttpUrl(activeBanner.actionUrl) : '';

  return (
    <div className="fixed top-3 left-0 right-0 z-50 pointer-events-none flex justify-center px-3 sm:px-6">
      <AnimatePresence mode="wait">
        {activeBanner && (
          <motion.div
            key={activeBanner.id}
            initial={{ y: -90, opacity: 0, scale: 0.96 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: -90, opacity: 0, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 320, damping: 28, mass: 0.9 }}
            className="pointer-events-auto max-w-2xl w-full rounded-2xl bg-white/80 dark:bg-[#0A101F]/80 backdrop-blur-2xl border border-slate-200/80 dark:border-white/20 shadow-[0_18px_50px_-12px_rgba(15,23,42,0.45)] overflow-hidden"
            role="status"
            aria-live="polite"
          >
            <div className="p-3.5 sm:p-4 flex items-start gap-3">
              {/* Admin Profile Picture */}
              <div className="w-10 h-10 rounded-full overflow-hidden border border-sky-400/40 bg-gradient-to-br from-sky-500 to-indigo-500 flex items-center justify-center text-white font-bold text-sm shrink-0">
                {activeBanner.authorPhotoUrl ? (
                  <img
                    src={activeBanner.authorPhotoUrl}
                    alt={activeBanner.authorName}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  (activeBanner.authorName[0] || 'A').toUpperCase()
                )}
              </div>

              {/* Content */}
              <div className="flex-1 min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  <span className="font-bold text-slate-900 dark:text-white truncate">
                    {activeBanner.authorName}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-sky-600 dark:text-sky-300">
                    <BadgeCheck className="w-3.5 h-3.5 text-sky-500" />
                    Verified Admin
                  </span>
                  {activeBanner.pinned && (
                    <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-amber-500">
                      <Pin className="w-3 h-3" /> Pinned
                    </span>
                  )}
                  <span aria-hidden="true" className="text-slate-400">
                    ·
                  </span>
                  <span className="text-[11px] font-mono-nums text-slate-500 dark:text-slate-400">
                    {new Date(activeBanner.createdAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>

                <div className="text-sm font-bold font-display text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Megaphone className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                  <span>{activeBanner.title}</span>
                </div>

                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {activeBanner.body}
                </p>

                {activeBanner.actionLabel && safeActionUrl && (
                  <div className="pt-1">
                    <a
                      href={safeActionUrl}
                      target={safeActionUrl.startsWith('/') ? undefined : '_blank'}
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-semibold transition-colors"
                    >
                      <span>{activeBanner.actionLabel}</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </a>
                  </div>
                )}
              </div>

              {/* Close Manually */}
              <button
                onClick={() => dismissCurrent(activeBanner.id)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/50 dark:hover:bg-white/10 shrink-0"
                aria-label="Dismiss announcement"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* 10s Auto-Dismiss Progress Line */}
            <motion.div
              key={`bar_${activeBanner.id}`}
              initial={{ scaleX: 1 }}
              animate={{ scaleX: 0 }}
              transition={{ duration: 10, ease: 'linear' }}
              style={{ transformOrigin: 'left' }}
              className="h-0.5 bg-gradient-to-r from-sky-400 via-cyan-400 to-indigo-400"
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
