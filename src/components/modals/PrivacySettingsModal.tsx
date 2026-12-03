import React, { useEffect, useState } from 'react';
import { Bell, Eye, Laptop, Lock, Save, Shield, X } from 'lucide-react';
import { useStudioStore } from '../../store/useStudioStore';
import {
  listUserLoginHistory,
  updateMyPrivacyAndNotifications,
} from '../../lib/moderationSync';
import {
  AdminUserRecord,
  DEFAULT_NOTIFICATION_PREFS,
  DEFAULT_PRIVACY_SETTINGS,
  LoginHistoryRecord,
  NotificationPrefs,
  PrivacySettings,
} from '../../types/moderation';
import { BrandLogo } from '../BrandLogo';

export function PrivacySettingsModal({
  authUser,
  userProfile,
  onSaved,
}: {
  authUser: { uid: string };
  userProfile: AdminUserRecord | null;
  onSaved: () => void;
}) {
  const { isPrivacyModalOpen, setPrivacyModalOpen, pushToast } = useStudioStore();

  const [privacy, setPrivacy] = useState<PrivacySettings>(DEFAULT_PRIVACY_SETTINGS);
  const [notifPrefs, setNotifPrefs] = useState<NotificationPrefs>(DEFAULT_NOTIFICATION_PREFS);
  const [loginHistory, setLoginHistory] = useState<LoginHistoryRecord[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isPrivacyModalOpen) {
      setPrivacy(userProfile?.privacySettings || DEFAULT_PRIVACY_SETTINGS);
      setNotifPrefs(userProfile?.notificationPrefs || DEFAULT_NOTIFICATION_PREFS);
      listUserLoginHistory(authUser.uid)
        .then(setLoginHistory)
        .catch(() => setLoginHistory([]));
    }
  }, [isPrivacyModalOpen, userProfile, authUser.uid]);

  if (!isPrivacyModalOpen) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateMyPrivacyAndNotifications(authUser.uid, privacy, notifPrefs);
      pushToast({ type: 'success', title: 'Privacy & notification preferences saved' });
      onSaved();
      setPrivacyModalOpen(false);
    } catch {
      pushToast({ type: 'error', title: 'Could not save privacy settings' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-3 sm:p-4"
      onClick={() => setPrivacyModalOpen(false)}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-w-2xl w-full max-h-[90vh] rounded-[24px] bg-white dark:bg-[#0A101F] border border-slate-200 dark:border-white/15 shadow-2xl flex flex-col overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-slate-200 dark:border-white/10 flex items-center justify-between gap-3 shrink-0">
          <BrandLogo size={28} subtitle="Privacy, Notifications & Active Devices" />
          <button
            onClick={() => setPrivacyModalOpen(false)}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-900 dark:hover:text-white"
            aria-label="Close Privacy Settings"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-5 space-y-6">
          <section className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-sky-400" />
              Profile & Audience Privacy Controls
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">
                  Profile Visibility
                </label>
                <select
                  value={privacy.profileVisibility}
                  onChange={(e) =>
                    setPrivacy((p) => ({
                      ...p,
                      profileVisibility: e.target.value as 'public' | 'private',
                    }))
                  }
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 text-xs outline-none"
                >
                  <option value="public">Public Profile</option>
                  <option value="private">Private Profile</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">
                  Who Can Follow You
                </label>
                <select
                  value={privacy.whoCanFollow}
                  onChange={(e) =>
                    setPrivacy((p) => ({
                      ...p,
                      whoCanFollow: e.target.value as PrivacySettings['whoCanFollow'],
                    }))
                  }
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 text-xs outline-none"
                >
                  <option value="everyone">Everyone</option>
                  <option value="verified_only">Verified Creators Only</option>
                  <option value="nobody">Nobody</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">
                  Who Can Comment on Your AUs
                </label>
                <select
                  value={privacy.whoCanComment}
                  onChange={(e) =>
                    setPrivacy((p) => ({
                      ...p,
                      whoCanComment: e.target.value as PrivacySettings['whoCanComment'],
                    }))
                  }
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 text-xs outline-none"
                >
                  <option value="everyone">Everyone</option>
                  <option value="followers">Followers Only</option>
                  <option value="nobody">Comments Disabled</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">
                  Who Can Message You (Direct Messages)
                </label>
                <select
                  value={privacy.whoCanMessage}
                  onChange={(e) =>
                    setPrivacy((p) => ({
                      ...p,
                      whoCanMessage: e.target.value as PrivacySettings['whoCanMessage'],
                    }))
                  }
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 text-xs outline-none"
                >
                  <option value="everyone">Everyone</option>
                  <option value="followers">Followers Only</option>
                  <option value="nobody">Nobody</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">
                  Reading List Visibility
                </label>
                <select
                  value={privacy.readingListVisibility}
                  onChange={(e) =>
                    setPrivacy((p) => ({
                      ...p,
                      readingListVisibility: e.target.value as PrivacySettings['readingListVisibility'],
                    }))
                  }
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 text-xs outline-none"
                >
                  <option value="public">Public</option>
                  <option value="followers">Followers Only</option>
                  <option value="private">Private (Only Me)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">
                  Activity Visibility
                </label>
                <select
                  value={privacy.activityVisibility}
                  onChange={(e) =>
                    setPrivacy((p) => ({
                      ...p,
                      activityVisibility: e.target.value as PrivacySettings['activityVisibility'],
                    }))
                  }
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 text-xs outline-none"
                >
                  <option value="public">Public Activity</option>
                  <option value="followers">Followers Only</option>
                  <option value="hidden">Hidden</option>
                </select>
              </div>
            </div>

            <label className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 text-xs cursor-pointer">
              <span className="flex items-center gap-2 font-medium">
                <Eye className="w-3.5 h-3.5 text-sky-400" />
                Show Online Status Visibility
              </span>
              <input
                type="checkbox"
                checked={privacy.onlineStatusVisible}
                onChange={(e) =>
                  setPrivacy((p) => ({ ...p, onlineStatusVisible: e.target.checked }))
                }
                className="accent-sky-500 w-4 h-4"
              />
            </label>
          </section>

          <section className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <Bell className="w-3.5 h-3.5 text-sky-400" />
              Notification Preferences
            </h3>
            <div className="space-y-2">
              {(
                [
                  ['inApp', 'In-App Notifications (Reports, Appeals & Safety Alerts)'],
                  ['email', 'Email Notifications (Security & Account Standing)'],
                  ['push', 'Push Notifications (Upcoming Browser Support)'],
                  ['announcements', 'Studio Announcements & Updates'],
                ] as [keyof NotificationPrefs, string][]
              ).map(([key, label]) => (
                <label
                  key={key}
                  className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 text-xs cursor-pointer"
                >
                  <span className="font-medium">{label}</span>
                  <input
                    type="checkbox"
                    checked={notifPrefs[key]}
                    onChange={(e) =>
                      setNotifPrefs((n) => ({ ...n, [key]: e.target.checked }))
                    }
                    className="accent-sky-500 w-4 h-4"
                  />
                </label>
              ))}
            </div>
          </section>

          <section className="space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <Laptop className="w-3.5 h-3.5 text-sky-400" />
              Recent Login History & Devices ({loginHistory.length})
            </h3>
            {loginHistory.length === 0 ? (
              <div className="p-4 rounded-xl border border-dashed border-slate-200 dark:border-white/10 text-xs text-slate-500">
                No device sign-in records recorded yet.
              </div>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-white/10 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0D1424] overflow-hidden">
                {loginHistory.slice(0, 8).map((entry) => (
                  <div
                    key={entry.id}
                    className="px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold flex items-center gap-1.5">
                        <span className="truncate">{entry.deviceLabel}</span>
                        {entry.suspicious && (
                          <span className="text-[10px] font-bold text-amber-400 flex items-center gap-0.5">
                            <Shield className="w-3 h-3" /> New Device Alert
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 font-mono-nums">
                        {entry.timezone || 'UTC'} · {new Date(entry.createdAt).toLocaleString()}
                      </div>
                    </div>
                    <span className="text-[11px] font-mono-nums text-emerald-500 capitalize shrink-0">
                      {entry.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setPrivacyModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-slate-950 text-xs font-semibold flex items-center gap-1.5"
            >
              <Save className="w-3.5 h-3.5" />
              {saving ? 'Saving...' : 'Save Preferences'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
