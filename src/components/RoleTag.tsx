import React from 'react';
import { Crown, ShieldCheck } from 'lucide-react';
import { UserRole } from '../lib/firestoreSync';

export function RoleTag({
  role,
  compact = false,
}: {
  role: UserRole;
  compact?: boolean;
}) {
  if (role === 'owner') {
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-md border border-amber-500/40 bg-amber-500/15 text-amber-600 dark:text-amber-300 font-bold uppercase tracking-wider shrink-0 ${
          compact ? 'px-1.5 py-0.5 text-[9.5px]' : 'px-2 py-0.5 text-[10px]'
        }`}
        title="AUVERSE Studio Owner"
      >
        <Crown className={compact ? 'w-2.5 h-2.5' : 'w-3 h-3'} />
        Owner
      </span>
    );
  }

  if (role === 'admin') {
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-md border border-sky-500/40 bg-sky-500/15 text-sky-600 dark:text-sky-300 font-bold uppercase tracking-wider shrink-0 ${
          compact ? 'px-1.5 py-0.5 text-[9.5px]' : 'px-2 py-0.5 text-[10px]'
        }`}
        title="AUVERSE Studio Admin"
      >
        <ShieldCheck className={compact ? 'w-2.5 h-2.5' : 'w-3 h-3'} />
        Admin
      </span>
    );
  }

  return null;
}
