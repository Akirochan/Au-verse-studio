import React from 'react';
import {
  BadgeCheck,
  Crown,
  Eye,
  Megaphone,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { UserRole } from '../types/moderation';

export function RoleTag({
  role,
  verifiedCreator = false,
  compact = false,
  showStandardRoles = false,
}: {
  role: UserRole;
  verifiedCreator?: boolean;
  compact?: boolean;
  showStandardRoles?: boolean;
}) {
  const sizeCls = compact
    ? 'px-1.5 py-0.5 text-[9.5px] gap-1'
    : 'px-2 py-0.5 text-[10px] gap-1';
  const iconCls = compact ? 'w-2.5 h-2.5' : 'w-3 h-3';

  const badge = (() => {
    switch (role) {
      case 'owner':
        return (
          <span
            className={`inline-flex items-center rounded-md border border-amber-500/40 bg-amber-500/15 text-amber-600 dark:text-amber-300 font-bold uppercase tracking-wider shrink-0 ${sizeCls}`}
            title="AUVERSE Studio Owner"
          >
            <Crown className={iconCls} />
            Owner
          </span>
        );
      case 'super_admin':
        return (
          <span
            className={`inline-flex items-center rounded-md border border-indigo-400/45 bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 font-bold uppercase tracking-wider shrink-0 ${sizeCls}`}
            title="AUVERSE Super Admin"
          >
            <ShieldAlert className={iconCls} />
            Super Admin
          </span>
        );
      case 'admin':
        return (
          <span
            className={`inline-flex items-center rounded-md border border-sky-500/40 bg-sky-500/15 text-sky-600 dark:text-sky-300 font-bold uppercase tracking-wider shrink-0 ${sizeCls}`}
            title="AUVERSE Studio Admin"
          >
            <ShieldCheck className={iconCls} />
            Admin
          </span>
        );
      case 'moderator':
        return (
          <span
            className={`inline-flex items-center rounded-md border border-emerald-500/40 bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 font-bold uppercase tracking-wider shrink-0 ${sizeCls}`}
            title="Community Moderator"
          >
            <Shield className={iconCls} />
            Mod
          </span>
        );
      case 'content_moderator':
        return (
          <span
            className={`inline-flex items-center rounded-md border border-teal-500/40 bg-teal-500/15 text-teal-600 dark:text-teal-300 font-bold uppercase tracking-wider shrink-0 ${sizeCls}`}
            title="Content Moderator"
          >
            <Eye className={iconCls} />
            Content Mod
          </span>
        );
      case 'community_manager':
        return (
          <span
            className={`inline-flex items-center rounded-md border border-violet-500/40 bg-violet-500/15 text-violet-600 dark:text-violet-300 font-bold uppercase tracking-wider shrink-0 ${sizeCls}`}
            title="Community Manager"
          >
            <Megaphone className={iconCls} />
            Community
          </span>
        );
      case 'verified_creator':
        return (
          <span
            className={`inline-flex items-center rounded-md border border-sky-400/40 bg-sky-500/10 text-sky-500 dark:text-sky-300 font-bold uppercase tracking-wider shrink-0 ${sizeCls}`}
            title="Verified AU Creator"
          >
            <Sparkles className={iconCls} />
            Verified
          </span>
        );
      case 'creator':
      case 'user':
        return showStandardRoles ? (
          <span
            className={`inline-flex items-center rounded-md border border-slate-300/60 dark:border-white/15 bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-300 font-semibold uppercase tracking-wider shrink-0 ${sizeCls}`}
          >
            Creator
          </span>
        ) : null;
      case 'reader':
        return showStandardRoles ? (
          <span
            className={`inline-flex items-center rounded-md border border-slate-300/60 dark:border-white/15 bg-slate-100 dark:bg-white/5 text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider shrink-0 ${sizeCls}`}
          >
            Reader
          </span>
        ) : null;
      default:
        return null;
    }
  })();

  if (!badge && !verifiedCreator) return null;

  return (
    <span className="inline-flex items-center gap-1 shrink-0">
      {badge}
      {verifiedCreator && role !== 'verified_creator' && (
        <BadgeCheck
          className={`${compact ? 'w-3.5 h-3.5' : 'w-4 h-4'} text-sky-400 shrink-0`}
          aria-label="Verified Creator"
        />
      )}
    </span>
  );
}
