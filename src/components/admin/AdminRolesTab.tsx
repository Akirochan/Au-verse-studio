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
  UserRole,
} from '../../types/moderation';
import { AdminWorkspaceContext } from './adminTypes';
import { RoleTag } from '../RoleTag';
import {
  AdminActionButton,
  AdminCard,
  AdminEmptyState,
  AdminFilterChips,
  AdminSkeleton,
  AdminToggle,
  useSuccessPulse,
} from './AdminPrimitives';

export function AdminRolesTab({ ctx }: { ctx: AdminWorkspaceContext }) {
  const { pushToast } = useStudioStore();
  const [matrix, setMatrix] = useState<RolePermissionsMatrix>(
    ctx.settings.rolePermissions || DEFAULT_ROLE_PERMISSIONS
  );
  const [saving, setSaving] = useState(false);
  const savePulse = useSuccessPulse();
  const [mobileRole, setMobileRole] = useState<UserRole>('admin');
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});

  const isSuperAdminOrOwner = ctx.userRole === 'owner' || ctx.userRole === 'super_admin';
  const canEditRoleMatrix = isSuperAdminOrOwner && ctx.can('manage_admins');

  const togglePerm = (role: string, perm: PermissionKey) => {
    if (role === 'owner' || !canEditRoleMatrix) return;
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
      savePulse.triggerSuccess();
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

  if (ctx.loading) {
    return (
      <div className="space-y-6">
        <AdminSkeleton variant="cards" count={4} />
        <AdminSkeleton variant="list" count={3} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Configurable Role Permissions Matrix */}
      <AdminCard className="p-4 sm:p-5 space-y-4">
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
          {canEditRoleMatrix ? (
            <AdminActionButton
              variant="primary"
              loading={saving}
              success={savePulse.success}
              onClick={handleSaveMatrix}
            >
              <Save className="w-4 h-4 shrink-0" />
              {saving ? 'Saving...' : 'Save Role Matrix'}
            </AdminActionButton>
          ) : (
            <span className="text-[11px] font-semibold text-amber-300">
              Owner / Super Admin required to edit permissions
            </span>
          )}
        </div>

        {/* Mobile Role Selector + Smooth Animated Toggles */}
        <div className="md:hidden space-y-3">
          <AdminFilterChips
            layoutId="adminMobileRoleChips"
            value={mobileRole}
            onChange={(val) => setMobileRole(val)}
            options={CONFIGURABLE_ROLES.map((r) => ({
              value: r.role,
              label: r.label,
            }))}
          />
          <div className="space-y-2">
            {ALL_PERMISSIONS.map((perm) => {
              const enabled =
                mobileRole === 'owner' ? true : Boolean(matrix[mobileRole]?.[perm.key]);
              const locked = mobileRole === 'owner' || !canEditRoleMatrix;
              return (
                <div
                  key={perm.key}
                  className="p-3 rounded-xl bg-white/[0.03] border border-white/10 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-white">{perm.label}</div>
                    <div className="text-[10px] text-slate-400">{perm.group}</div>
                  </div>
                  <AdminToggle
                    checked={enabled}
                    disabled={locked}
                    onChange={() => togglePerm(mobileRole, perm.key)}
                  />
                </div>
              );
            })}
          </div>
        </div>

        {/* Desktop Matrix Table */}
        <div className="hidden md:block overflow-x-auto">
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
                    const locked = r.role === 'owner' || !canEditRoleMatrix;
                    return (
                      <td key={r.role} className="py-2 px-1.5 text-center">
                        <button
                          type="button"
                          disabled={locked}
                          onClick={() => togglePerm(r.role, perm.key)}
                          className={`min-h-[44px] min-w-[44px] rounded-[12px] inline-flex items-center justify-center border transition-[transform,background-color,border-color] duration-200 ease-out active:scale-[0.97] ${
                            enabled
                              ? 'bg-sky-500/20 border-sky-400/50 text-sky-300 shadow-[0_0_12px_rgba(56,189,248,0.2)]'
                              : 'bg-white/[0.02] border-white/10 text-slate-600'
                          } ${locked ? 'opacity-55 cursor-not-allowed' : 'hover:border-sky-300'}`}
                          title={`${r.label}: ${perm.label}`}
                        >
                          {enabled ? <Check className="w-4 h-4" /> : null}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </AdminCard>

      {/* Verification Requests Queue */}
      <AdminCard className="p-4 sm:p-5 space-y-4">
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
          <AdminEmptyState
            Icon={BadgeCheck}
            title="No verification requests"
            description="Creator applications for the Verified badge will appear here when submitted."
          />
        ) : (
          <div className="space-y-3">
            {ctx.verificationRequests.map((req) => (
              <div
                key={req.id}
                className="p-4 rounded-xl bg-white/[0.03] border border-white/10 space-y-3"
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
                  <div className="flex flex-col sm:flex-row gap-2.5 pt-2 border-t border-white/10">
                    <input
                      value={noteDrafts[req.id] || ''}
                      onChange={(e) =>
                        setNoteDrafts((prev) => ({ ...prev, [req.id]: e.target.value }))
                      }
                      placeholder="Optional reviewer note..."
                      className="flex-1 min-h-[44px] px-3.5 py-2 rounded-[12px] bg-slate-950/75 border border-sky-400/20 text-xs text-white outline-none focus:border-sky-400"
                    />
                    <AdminActionButton
                      variant="primary"
                      onClick={() =>
                        handleReviewVerification(req.id, req.userId, req.userName, true)
                      }
                    >
                      <Check className="w-4 h-4" /> Approve & Verify
                    </AdminActionButton>
                    <AdminActionButton
                      variant="danger"
                      onClick={() =>
                        handleReviewVerification(req.id, req.userId, req.userName, false)
                      }
                    >
                      <X className="w-4 h-4" /> Reject
                    </AdminActionButton>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </AdminCard>
    </div>
  );
}
