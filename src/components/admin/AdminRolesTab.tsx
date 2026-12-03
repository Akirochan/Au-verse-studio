import React, { useState } from 'react';
import { BadgeCheck, Check, Save, ShieldCheck, X } from 'lucide-react';
import {
  reviewVerificationRequest,
  saveWebsiteSettings,
  writeAuditLog,
} from '../../lib/moderationSync';
import { useStudioStore } from '../../store/useStudioStore';
import {
  ALL_PERMISSIONS,
  CONFIGURABLE_ROLES,
  DEFAULT_ROLE_PERMISSIONS,
  PermissionKey,
  RolePermissionsMatrix,
} from '../../types/moderation';
import { AdminWorkspaceContext } from './adminTypes';
import { RoleTag } from '../RoleTag';

export function AdminRolesTab({ ctx }: { ctx: AdminWorkspaceContext }) {
  const { pushToast } = useStudioStore();
  const [matrix, setMatrix] = useState<RolePermissionsMatrix>(
    ctx.settings.rolePermissions || DEFAULT_ROLE_PERMISSIONS
  );
  const [saving, setSaving] = useState(false);
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});

  const togglePerm = (role: string, perm: PermissionKey) => {
    if (role === 'owner') return;
    setMatrix((prev) => ({
      ...prev,
      [role]: {
        ...(prev[role] || {}),
        [perm]: !prev[role]?.[perm],
      },
    }));
  };

  const handleSaveMatrix = async () => {
    setSaving(true);
    try {
      await saveWebsiteSettings(
        { ...ctx.settings, rolePermissions: matrix },
        ctx.authUser.displayName || 'Staff'
      );
      await writeAuditLog({
        actorId: ctx.authUser.uid,
        actorName: ctx.authUser.displayName || 'Staff',
        actorRole: ctx.userRole,
        action: 'update_rbac_matrix',
        targetType: 'settings',
        targetId: 'global',
        targetLabel: 'Role Permissions Matrix',
        reason: 'Updated configurable role permissions across platform roles',
      });
      pushToast({ type: 'success', title: 'Role permissions matrix saved' });
      ctx.onSettingsChanged?.();
      await ctx.refreshAll();
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Failed to save permissions',
        message: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setSaving(false);
    }
  };

  const handleReviewVerification = async (
    reqId: string,
    userId: string,
    userName: string,
    approved: boolean
  ) => {
    try {
      await reviewVerificationRequest({
        reqId,
        userId,
        approved,
        reviewedBy: ctx.authUser.displayName || 'Staff',
        reviewNote: noteDrafts[reqId] || undefined,
      });
      await writeAuditLog({
        actorId: ctx.authUser.uid,
        actorName: ctx.authUser.displayName || 'Staff',
        actorRole: ctx.userRole,
        action: approved ? 'approve_verification' : 'reject_verification',
        targetType: 'verification',
        targetId: reqId,
        targetLabel: userName,
        reason: noteDrafts[reqId] || (approved ? 'Approved creator verification' : 'Rejected request'),
      });
      pushToast({
        type: 'success',
        title: approved ? `Verified ${userName}` : `Rejected verification for ${userName}`,
      });
      await ctx.refreshAll();
    } catch {
      pushToast({ type: 'error', title: 'Failed to update verification request' });
    }
  };

  return (
    <div className="space-y-6">
      {/* Configurable Role Permissions Matrix */}
      <div className="p-5 rounded-2xl bg-[#0D162B]/85 border border-white/10 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold font-display text-white flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-sky-400" />
              Role-Based Access Control Matrix (9 Roles · 18 Permissions)
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Customize granular permissions per role. Owner retains unrestricted authority.
            </p>
          </div>
          {ctx.can('manage_admins') && (
            <button
              type="button"
              disabled={saving}
              onClick={handleSaveMatrix}
              className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-slate-950 text-xs font-semibold flex items-center gap-1.5"
            >
              <Save className="w-3.5 h-3.5" />
              {saving ? 'Saving...' : 'Save Role Matrix'}
            </button>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-white/10 text-slate-400">
                <th className="py-2.5 pr-4 font-semibold min-w-[200px]">Permission</th>
                {CONFIGURABLE_ROLES.map((r) => (
                  <th key={r.role} className="py-2.5 px-2 text-center font-semibold whitespace-nowrap">
                    <RoleTag role={r.role} showStandardRoles compact />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {ALL_PERMISSIONS.map((perm) => (
                <tr key={perm.key} className="hover:bg-white/[0.02]">
                  <td className="py-2.5 pr-4">
                    <div className="font-medium text-white">{perm.label}</div>
                    <div className="text-[10px] text-slate-500">{perm.group}</div>
                  </td>
                  {CONFIGURABLE_ROLES.map((r) => {
                    const enabled =
                      r.role === 'owner' ? true : Boolean(matrix[r.role]?.[perm.key]);
                    const locked = r.role === 'owner' || !ctx.can('manage_admins');
                    return (
                      <td key={r.role} className="py-2.5 px-2 text-center">
                        <button
                          type="button"
                          disabled={locked}
                          onClick={() => togglePerm(r.role, perm.key)}
                          className={`w-6 h-6 rounded-md inline-flex items-center justify-center border transition-colors ${
                            enabled
                              ? 'bg-sky-500/20 border-sky-400/50 text-sky-300'
                              : 'bg-white/[0.02] border-white/10 text-slate-600'
                          } ${locked ? 'opacity-60 cursor-not-allowed' : 'hover:border-sky-300'}`}
                          title={`${r.label}: ${perm.label}`}
                        >
                          {enabled ? <Check className="w-3.5 h-3.5" /> : null}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Verification Requests Queue */}
      <div className="p-5 rounded-2xl bg-[#0D162B]/85 border border-white/10 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold font-display text-white flex items-center gap-2">
              <BadgeCheck className="w-4 h-4 text-sky-400" />
              Creator Verification Requests ({ctx.verificationRequests.length})
            </h3>
            <p className="text-xs text-slate-400">
              Review Verified Creator applications and grant official verified badges.
            </p>
          </div>
        </div>

        {ctx.verificationRequests.length === 0 ? (
          <div className="text-xs text-slate-400 py-8 text-center border border-dashed border-white/10 rounded-xl">
            No creator verification requests submitted yet.
          </div>
        ) : (
          <div className="space-y-3">
            {ctx.verificationRequests.map((req) => (
              <div
                key={req.id}
                className="p-4 rounded-xl bg-white/[0.03] border border-white/10 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-white">
                      {req.userName}{' '}
                      <span className="font-normal text-slate-400">@{req.username}</span>
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Submitted {new Date(req.createdAt).toLocaleString()} · Status:{' '}
                      <span className="text-sky-300 font-semibold uppercase">{req.status}</span>
                    </div>
                  </div>
                  {req.portfolioUrl && (
                    <span className="text-[11px] text-sky-400 truncate max-w-xs">
                      {req.portfolioUrl}
                    </span>
                  )}
                </div>

                <p className="text-xs text-slate-200">{req.reason}</p>

                {req.status === 'pending' && ctx.can('manage_verification_requests') && (
                  <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-white/10">
                    <input
                      value={noteDrafts[req.id] || ''}
                      onChange={(e) =>
                        setNoteDrafts((prev) => ({ ...prev, [req.id]: e.target.value }))
                      }
                      placeholder="Optional reviewer note..."
                      className="flex-1 px-3 py-1.5 rounded-xl bg-slate-950/70 border border-white/15 text-xs text-white outline-none"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        handleReviewVerification(req.id, req.userId, req.userName, true)
                      }
                      className="px-3 py-1.5 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-xs font-semibold hover:bg-emerald-500/30 flex items-center gap-1"
                    >
                      <Check className="w-3.5 h-3.5" /> Approve & Verify
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleReviewVerification(req.id, req.userId, req.userName, false)
                      }
                      className="px-3 py-1.5 rounded-xl bg-rose-500/15 border border-rose-400/35 text-rose-300 text-xs font-semibold hover:bg-rose-500/25 flex items-center gap-1"
                    >
                      <X className="w-3.5 h-3.5" /> Reject
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
