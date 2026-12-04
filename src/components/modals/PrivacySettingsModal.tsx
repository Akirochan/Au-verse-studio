import React, { useEffect, useState } from 'react';
import { Lock, Save, ShieldCheck, X } from 'lucide-react';
import { getFriendlyProfileErrorMessage, updateMyProfile } from '../../lib/moderationSync';
import { useStudioStore } from '../../store/useStudioStore';
import {
  DEFAULT_PRIVACY_SETTINGS,
  PublicProfileRecord,
  UserPrivacySettings,
} from '../../types/moderation';

export function PrivacySettingsModal({
  authUserUid,
  myProfile,
  twoFactorEnabledInitial,
  onSaved,
}: {
  authUserUid: string;
  myProfile: PublicProfileRecord | null;
  twoFactorEnabledInitial?: boolean;
  onSaved: (updatedProfile?: PublicProfileRecord | null) => void;
}) {
  const { isPrivacyModalOpen, setPrivacyModalOpen, pushToast } = useStudioStore();
  const [privacy, setPrivacy] = useState<UserPrivacySettings>(DEFAULT_PRIVACY_SETTINGS);
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isPrivacyModalOpen) {
      setPrivacy({
        ...DEFAULT_PRIVACY_SETTINGS,
        ...(myProfile?.privacy || {}),
      });
      setTwoFactorEnabled(Boolean(twoFactorEnabledInitial));
    }
  }, [isPrivacyModalOpen, myProfile, twoFactorEnabledInitial]);

  if (!isPrivacyModalOpen) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await updateMyProfile(authUserUid, {
        privacy,
        twoFactorEnabled,
      });
      onSaved(updated);
      setPrivacyModalOpen(false);
      pushToast({ type: 'success', title: 'Privacy & notification settings saved' });
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Failed to save privacy settings',
        message: getFriendlyProfileErrorMessage(err),
      });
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
        className="max-w-xl w-full max-h-[90vh] rounded-[24px] bg-white dark:bg-[#0A101F] border border-slate-200 dark:border-white/15 shadow-2xl flex flex-col overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-slate-200 dark:border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-sky-400" />
            <h2 className="text-sm font-bold font-display">Privacy, Security & Notification Preferences</h2>
          </div>
          <button
            onClick={() => setPrivacyModalOpen(false)}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-900 dark:hover:text-white"
            aria-label="Close Privacy Settings"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-5 space-y-5 text-xs">
          <div className="space-y-3">
            <div className="font-bold text-slate-900 dark:text-white">Account Privacy</div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-semibold text-slate-400 block mb-1">
                  Profile Visibility
                </label>
                <select
                  value={privacy.profileVisibility}
                  onChange={(e) =>
                    setPrivacy((p) => ({
                      ...p,
                      profileVisibility: e.target.value as UserPrivacySettings['profileVisibility'],
                    }))
                  }
                  className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-white/10 outline-none"
                >
                  <option value="public">Public (Everyone)</option>
                  <option value="private">Private (only approved followers see your works)</option>
                </select>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-400 block mb-1">
                  Who Can Follow You
                </label>
                <select
                  value={privacy.whoCanFollow}
                  onChange={(e) =>
                    setPrivacy((p) => ({
                      ...p,
                      whoCanFollow: e.target.value as UserPrivacySettings['whoCanFollow'],
                    }))
                  }
                  className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-white/10 outline-none"
                >
                  <option value="everyone">Everyone</option>
                  <option value="verified_only">Verified Creators Only</option>
                  <option value="nobody">Nobody</option>
                </select>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-400 block mb-1">
                  Who Can Comment on Your AUs
                </label>
                <select
                  value={privacy.whoCanComment}
                  onChange={(e) =>
                    setPrivacy((p) => ({
                      ...p,
                      whoCanComment: e.target.value as UserPrivacySettings['whoCanComment'],
                    }))
                  }
                  className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-white/10 outline-none"
                >
                  <option value="everyone">Everyone</option>
                  <option value="followers">Followers Only</option>
                  <option value="nobody">Nobody</option>
                </select>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-400 block mb-1">
                  Reading Lists Visibility
                </label>
                <select
                  value={privacy.whoCanViewReadingLists}
                  onChange={(e) =>
                    setPrivacy((p) => ({
                      ...p,
                      whoCanViewReadingLists:
                        e.target.value as UserPrivacySettings['whoCanViewReadingLists'],
                    }))
                  }
                  className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-white/10 outline-none"
                >
                  <option value="everyone">Everyone</option>
                  <option value="followers">Followers Only</option>
                  <option value="only_me">Only Me</option>
                </select>
              </div>
            </div>

            <div className="space-y-2 pt-1">
              {(
                [
                  ['showOnlineStatus', 'Show online status indicator'],
                  ['showActivity', 'Show activity & engagement counts publicly'],
                ] as [keyof UserPrivacySettings, string][]
              ).map(([key, label]) => (
                <label key={key} className="flex items-center justify-between gap-3 py-1 cursor-pointer">
                  <span>{label}</span>
                  <input
                    type="checkbox"
                    checked={Boolean(privacy[key])}
                    onChange={(e) =>
                      setPrivacy((p) => ({ ...p, [key]: e.target.checked }))
                    }
                    className="rounded accent-sky-500"
                  />
                </label>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-white/10 space-y-2">
            <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-sky-400" />
              Account Security
            </div>
            <label className="flex items-center justify-between gap-3 py-1 cursor-pointer">
              <span>Enable secondary session verification gate (recommended for Staff)</span>
              <input
                type="checkbox"
                checked={twoFactorEnabled}
                onChange={(e) => setTwoFactorEnabled(e.target.checked)}
                className="rounded accent-sky-500"
              />
            </label>
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-white/10 space-y-2">
            <div className="font-bold text-slate-900 dark:text-white">Notification Toggles</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {(
                [
                  ['notifyLikes', 'AU Likes'],
                  ['notifyFavorites', 'AU Favorites'],
                  ['notifyReposts', 'AU Reposts'],
                  ['notifyComments', 'New Comments'],
                  ['notifyReplies', 'Comment Replies'],
                  ['notifyFollows', 'New Followers'],
                  ['notifyFeatured', 'Featured AU Alerts'],
                  ['notifyAnnouncements', 'Platform Announcements'],
                ] as [keyof UserPrivacySettings, string][]
              ).map(([key, label]) => (
                <label key={key} className="flex items-center justify-between gap-2 py-1 cursor-pointer">
                  <span className="text-slate-600 dark:text-slate-300">{label}</span>
                  <input
                    type="checkbox"
                    checked={Boolean(privacy[key])}
                    onChange={(e) =>
                      setPrivacy((p) => ({ ...p, [key]: e.target.checked }))
                    }
                    className="rounded accent-sky-500"
                  />
                </label>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-white/10 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setPrivacyModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-white/15 font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold flex items-center gap-1.5"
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
