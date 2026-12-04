import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertTriangle, Megaphone, Pin, X } from 'lucide-react';
import {
  AnnouncementRecord,
  isStaffRole,
  PublicProfileRecord,
  sanitizeSafeHttpUrl,
  UserRole,
} from '../types/moderation';
import { RoleTag } from './RoleTag';

const DISMISSED_STORAGE_KEY = 'auverse_dismissed_announcements_v1';

function readDismissedMap(): Record<string, string> {
  try {
    const raw = localStorage.getItem(DISMISSED_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, string>) : {};
  } catch {
    return {};
  }
}

function markAnnouncementDismissed(id: string, updatedAt: string) {
  try {
    const current = readDismissedMap();
    current[id] = updatedAt;
    localStorage.setItem(DISMISSED_STORAGE_KEY, JSON.stringify(current));
  } catch {
    // Ignore storage issues
  }
}

export function AnnouncementBanner({
  announcements,
  currentUid,
  currentRole,
  isVerifiedCreator,
  publicProfiles,
  onViewProfile,
}: {
  announcements: AnnouncementRecord[];
  currentUid: string;
  currentRole: UserRole;
  isVerifiedCreator?: boolean;
  publicProfiles: Record<string, PublicProfileRecord>;
  onViewProfile?: (uid: string) => void;
}) {
  const [dismissedIds, setDismissedIds] = useState<Record<string, string>>(() =>
    readDismissedMap()
  );
  const [activeIdx, setActiveIdx] = useState(0);

  const visibleQueue = useMemo(() => {
    const now = Date.now();
    return announcements.filter((ann) => {
      if (ann.active === false) return false;
      if (ann.scheduledFor) {
        const sched = new Date(ann.scheduledFor).getTime();
        if (!Number.isNaN(sched) && sched > now) return false;
      }
      if (ann.targetAudience === 'verified_creators' && !isVerifiedCreator && !isStaffRole(currentRole)) {
        return false;
      }
      if (ann.targetAudience === 'moderators' && !isStaffRole(currentRole)) {
        return false;
      }
      if (
        ann.targetAudience === 'selected_users' &&
        !ann.targetUserIds.includes(currentUid) &&
        !isStaffRole(currentRole)
      ) {
        return false;
      }
      if (!ann.emergency && dismissedIds[ann.id] === ann.updatedAt) {
        return false;
      }
      return true;
    });
  }, [announcements, currentRole, currentUid, dismissedIds, isVerifiedCreator]);

  const safeIdx = Math.min(activeIdx, Math.max(0, visibleQueue.length - 1));
  const current = visibleQueue[safeIdx] || null;

  useEffect(() => {
    if (!current) return;
    const timeoutMs = current.emergency ? 14000 : 10000;
    const timer = window.setTimeout(() => {
      markAnnouncementDismissed(current.id, current.updatedAt);
      setDismissedIds((prev) => ({ ...prev, [current.id]: current.updatedAt }));
      setActiveIdx(0);
    }, timeoutMs);
    return () => window.clearTimeout(timer);
  }, [current]);

  const handleDismiss = (ann: AnnouncementRecord) => {
    markAnnouncementDismissed(ann.id, ann.updatedAt);
    setDismissedIds((prev) => ({ ...prev, [ann.id]: ann.updatedAt }));
    setActiveIdx(0);
  };

  const authorProfile = current?.authorId ? publicProfiles[current.authorId] : undefined;
  const authorName = authorProfile?.displayName || current?.authorName || 'AUVERSE Staff';
  const authorAvatar = authorProfile?.photoURL || current?.authorPhotoUrl;
  const authorRole = authorProfile?.role || current?.authorRole || 'admin';
  const safeActionUrl = sanitizeSafeHttpUrl(current?.actionUrl);

  return (
    <div className="fixed top-3 left-1/2 -translate-x-1/2 z-[70] w-[min(94vw,680px)] pointer-events-none">
      <AnimatePresence mode="wait">
        {current && (
          <motion.div
            key={`${current.id}-${current.updatedAt}`}
            initial={{ opacity: 0, y: -28, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -24, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            className={`pointer-events-auto relative overflow-hidden rounded-2xl border backdrop-blur-2xl shadow-2xl px-4 py-3.5 ${
              current.emergency
                ? 'bg-[#1A0D16]/90 border-rose-400/50 text-white shadow-rose-950/50'
                : 'bg-[#0B1528]/90 border-sky-400/35 text-white shadow-sky-950/50'
            }`}
          >
            <div className="flex items-start gap-3">
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
                  current.emergency
                    ? 'bg-rose-500/20 border-rose-400/40 text-rose-300'
                    : 'bg-sky-500/20 border-sky-400/40 text-sky-300'
                }`}
              >
                {current.emergency ? (
                  <AlertTriangle className="w-4 h-4" />
                ) : (
                  <Megaphone className="w-4 h-4" />
                )}
              </div>

              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span
                    className={`text-[10px] font-bold uppercase tracking-wider ${
                      current.emergency ? 'text-rose-300' : 'text-sky-300'
                    }`}
                  >
                    {current.category}
                  </span>
                  {current.pinned && (
                    <span className="inline-flex items-center gap-0.5 text-[10px] text-amber-300 font-semibold">
                      <Pin className="w-2.5 h-2.5" /> Pinned
                    </span>
                  )}
                  {visibleQueue.length > 1 && (
                    <span className="text-[10px] text-slate-400 font-mono-nums">
                      · {safeIdx + 1} of {visibleQueue.length}
                    </span>
                  )}
                </div>

                <div className="text-sm font-bold font-display leading-snug text-white">
                  {current.title}
                </div>
                <p className="text-xs text-slate-200/90 leading-relaxed whitespace-pre-wrap">
                  {current.body}
                </p>

                <div className="pt-1 flex items-center justify-between gap-3 flex-wrap">
                  <button
                    type="button"
                    onClick={() =>
                      current.authorId && onViewProfile?.(current.authorId)
                    }
                    className="inline-flex items-center gap-2 text-[11px] text-slate-300 hover:text-white transition-colors"
                  >
                    {authorAvatar ? (
                      <img
                        src={authorAvatar}
                        alt={authorName}
                        referrerPolicy="no-referrer"
                        className="w-4 h-4 rounded-full object-cover border border-white/20"
                      />
                    ) : (
                      <span className="w-4 h-4 rounded-full bg-sky-500/30 text-[9px] font-bold flex items-center justify-center">
                        {authorName[0]?.toUpperCase() || 'A'}
                      </span>
                    )}
                    <span className="font-medium">{authorName}</span>
                    <RoleTag
                      role={authorRole}
                      verifiedCreator={authorProfile?.verifiedCreator}
                      verifiedAdminBadge={authorProfile?.verifiedAdminBadge}
                      ownerBadge={authorProfile?.ownerBadge}
                      moderatorBadge={authorProfile?.moderatorBadge}
                      roleBadge={authorProfile?.roleBadge}
                      compact
                    />
                  </button>

                  {safeActionUrl && current.actionLabel && (
                    <a
                      href={safeActionUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-semibold text-sky-300 hover:text-sky-200 underline underline-offset-2"
                    >
                      {current.actionLabel}
                    </a>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleDismiss(current)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors shrink-0"
                aria-label="Dismiss announcement"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* 10s Auto-Dismiss Progress Bar */}
            <motion.div
              key={`bar-${current.id}-${current.updatedAt}`}
              initial={{ scaleX: 1 }}
              animate={{ scaleX: 0 }}
              transition={{
                duration: current.emergency ? 14 : 10,
                ease: 'linear',
              }}
              style={{ transformOrigin: 'left' }}
              className={`absolute bottom-0 left-0 right-0 h-0.5 ${
                current.emergency ? 'bg-rose-400' : 'bg-sky-400'
              }`}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
