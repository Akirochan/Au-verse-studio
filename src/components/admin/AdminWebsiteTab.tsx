import React, { useState } from 'react';
import {
  AlertOctagon,
  Globe,
  Inbox,
  Save,
  Send,
  Settings2,
  Trash2,
} from 'lucide-react';
import {
  deleteSupportTicket,
  SupportTicketRecord,
  SupportTicketStatus,
  updateSupportTicketAdmin,
} from '../../lib/firestoreSync';
import {
  getFriendlyProfileErrorMessage,
  saveWebsiteSettings,
  writeAuditLog,
} from '../../lib/moderationSync';
import { useStudioStore } from '../../store/useStudioStore';
import { isFullAdminRole } from '../../types/moderation';
import { AdminWorkspaceContext } from './adminTypes';
import {
  AdminActionButton,
  AdminCard,
  AdminEmptyState,
  AdminSkeleton,
  AdminSlidingTabs,
  AdminToggle,
  useSuccessPulse,
} from './AdminPrimitives';

export function AdminWebsiteTab({ ctx }: { ctx: AdminWorkspaceContext }) {
  const { pushToast } = useStudioStore();
  const [section, setSection] = useState<'site' | 'policies' | 'support'>('site');

  const [maintenanceMode, setMaintenanceMode] = useState(ctx.settings.maintenanceMode);
  const [maintenanceMessage, setMaintenanceMessage] = useState(ctx.settings.maintenanceMessage);
  const [bannerTitle, setBannerTitle] = useState(ctx.settings.homepageBannerTitle);
  const [bannerSubtitle, setBannerSubtitle] = useState(ctx.settings.homepageBannerSubtitle);
  const [bannerCta, setBannerCta] = useState(ctx.settings.homepageBannerCta || '');
  const [categoriesText, setCategoriesText] = useState(ctx.settings.categories.join(', '));
  const [genresText, setGenresText] = useState(ctx.settings.genres.join(', '));
  const [tagsText, setTagsText] = useState(ctx.settings.popularTags.join(', '));
  const [featuredCreatorIds, setFeaturedCreatorIds] = useState<string[]>(
    ctx.settings.featuredCreatorIds || []
  );

  const [guidelines, setGuidelines] = useState(ctx.settings.communityGuidelines);
  const [tos, setTos] = useState(ctx.settings.termsOfService);
  const [privacyPolicy, setPrivacyPolicy] = useState(ctx.settings.privacyPolicy);
  const [saving, setSaving] = useState(false);
  const savePulse = useSuccessPulse();

  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>(() =>
    Object.fromEntries(ctx.tickets.map((t) => [t.id, t.adminReply || '']))
  );
  const [statusDrafts, setStatusDrafts] = useState<Record<string, SupportTicketStatus>>(() =>
    Object.fromEntries(ctx.tickets.map((t) => [t.id, t.status]))
  );

  const canEditSettings = isFullAdminRole(ctx.userRole) && ctx.can('manage_website_settings');

  const handleSaveSiteSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEditSettings) {
      pushToast({
        type: 'error',
        title: 'Administrator permission required',
        message: 'Only Admins, Super Admins, and Owners may modify website settings.',
      });
      return;
    }
    setSaving(true);
    try {
      const splitCsv = (raw: string) =>
        raw
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);

      await saveWebsiteSettings(
        {
          ...ctx.settings,
          maintenanceMode,
          maintenanceMessage,
          homepageBannerTitle: bannerTitle,
          homepageBannerSubtitle: bannerSubtitle,
          homepageBannerCta: bannerCta,
          featuredCreatorIds,
          categories: splitCsv(categoriesText),
          genres: splitCsv(genresText),
          popularTags: splitCsv(tagsText),
          communityGuidelines: guidelines,
          termsOfService: tos,
          privacyPolicy,
        },
        ctx.authUser.displayName || 'Staff'
      );
      await writeAuditLog({
        actorId: ctx.authUser.uid,
        actorName: ctx.authUser.displayName || 'Staff',
        actorRole: ctx.userRole,
        action: 'update_website_settings',
        targetType: 'settings',
        targetId: 'global',
        targetLabel: 'Website Settings & Policies',
        reason: maintenanceMode
          ? 'Saved website settings with Maintenance Mode ENABLED'
          : 'Updated homepage banners, categories, tags, and policy documents',
      });
      savePulse.triggerSuccess();
      pushToast({ type: 'success', title: 'Website settings & policies saved' });
      ctx.onSettingsChanged?.();
      await ctx.refreshAll();
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Failed to save website settings',
        message: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setSaving(false);
    }
  };

  const toggleFeaturedCreator = (uid: string) => {
    setFeaturedCreatorIds((prev) =>
      prev.includes(uid) ? prev.filter((id) => id !== uid) : [...prev, uid].slice(0, 20)
    );
  };

  const handleSaveTicket = async (t: SupportTicketRecord) => {
    try {
      await updateSupportTicketAdmin(t.id, {
        status: statusDrafts[t.id] || t.status,
        adminReply: replyDrafts[t.id] || '',
        repliedBy: ctx.authUser.displayName || 'Staff',
      });
      pushToast({ type: 'success', title: 'Support ticket updated' });
      await ctx.refreshAll();
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Failed to update ticket',
        message: getFriendlyProfileErrorMessage(err),
      });
    }
  };

  if (ctx.loading) {
    return <AdminSkeleton variant="cards" count={3} />;
  }

  return (
    <div className="space-y-6">
      {!canEditSettings && section !== 'support' && (
        <AdminCard className="p-4 border-amber-400/35 bg-amber-500/10 text-xs text-amber-200">
          Website configuration and legal policies are read-only for your current staff role.
        </AdminCard>
      )}
      <AdminSlidingTabs
        layoutId="adminWebsiteSection"
        value={section}
        onChange={setSection}
        items={[
          { key: 'site', label: 'Banners & Maintenance', Icon: Settings2 },
          { key: 'policies', label: 'Guidelines & Policies', Icon: Globe },
          { key: 'support', label: 'Support Tickets', Icon: Inbox, badge: ctx.tickets.length },
        ]}
      />

      {section === 'site' && (
        <form onSubmit={handleSaveSiteSettings} className="space-y-5">
          {/* Maintenance Mode */}
          <AdminCard
            className={`p-4 sm:p-5 space-y-3 ${
              maintenanceMode ? 'border-rose-400/45 bg-rose-500/[0.08]' : ''
            }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <AlertOctagon className="w-4 h-4 text-rose-400" />
                  Maintenance Mode
                </h3>
                <p className="text-xs text-slate-400">
                  When active, non-staff users see a clean maintenance screen while staff retain full access.
                </p>
              </div>
              <AdminToggle
                checked={maintenanceMode}
                onChange={setMaintenanceMode}
                accentDanger
                label={maintenanceMode ? 'Enabled' : 'Disabled'}
              />
            </div>
            <input
              value={maintenanceMessage}
              onChange={(e) => setMaintenanceMessage(e.target.value)}
              placeholder="Maintenance screen message..."
              className="w-full min-h-[44px] px-3.5 py-2 rounded-[12px] bg-slate-950/75 border border-sky-400/20 text-xs text-white outline-none focus:border-sky-400"
            />
          </AdminCard>

          {/* Homepage Banner & Discovery Metadata */}
          <AdminCard className="p-4 sm:p-5 space-y-4">
            <h3 className="text-sm font-bold text-white">Homepage / Explore Banner & Discovery</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Banner Title</label>
                <input
                  value={bannerTitle}
                  onChange={(e) => setBannerTitle(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-[12px] bg-slate-950/75 border border-sky-400/20 text-xs text-white outline-none focus:border-sky-400"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Banner CTA Label</label>
                <input
                  value={bannerCta}
                  onChange={(e) => setBannerCta(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-[12px] bg-slate-950/75 border border-sky-400/20 text-xs text-white outline-none focus:border-sky-400"
                />
              </div>
            </div>
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Banner Subtitle</label>
              <input
                value={bannerSubtitle}
                onChange={(e) => setBannerSubtitle(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-[12px] bg-slate-950/75 border border-sky-400/20 text-xs text-white outline-none focus:border-sky-400"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">
                  Categories (comma-separated)
                </label>
                <textarea
                  rows={3}
                  value={categoriesText}
                  onChange={(e) => setCategoriesText(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-[12px] bg-slate-950/75 border border-sky-400/20 text-xs text-white outline-none focus:border-sky-400 resize-none"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">
                  Genres (comma-separated)
                </label>
                <textarea
                  rows={3}
                  value={genresText}
                  onChange={(e) => setGenresText(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-[12px] bg-slate-950/75 border border-sky-400/20 text-xs text-white outline-none focus:border-sky-400 resize-none"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">
                  Popular Tags (comma-separated)
                </label>
                <textarea
                  rows={3}
                  value={tagsText}
                  onChange={(e) => setTagsText(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-[12px] bg-slate-950/75 border border-sky-400/20 text-xs text-white outline-none focus:border-sky-400 resize-none"
                />
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-white/10">
              <div className="text-[11px] font-semibold text-slate-300">
                Featured Creators Showcase ({featuredCreatorIds.length} selected)
              </div>
              <div className="flex flex-wrap gap-2 max-h-40 overflow-y-auto">
                {ctx.users.map((u) => {
                  const selected = featuredCreatorIds.includes(u.uid);
                  return (
                    <button
                      key={u.uid}
                      type="button"
                      onClick={() => toggleFeaturedCreator(u.uid)}
                      className={`min-h-[44px] px-3 py-2 rounded-[12px] border text-xs font-medium transition-[transform,border-color,background-color] duration-200 ease-out active:scale-[0.97] ${
                        selected
                          ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                          : 'bg-white/[0.03] border-white/10 text-slate-300 hover:border-sky-400/50'
                      }`}
                    >
                      {u.displayName} (@{u.username})
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-end">
              <AdminActionButton
                type="submit"
                variant="primary"
                loading={saving}
                disabled={!canEditSettings}
                success={savePulse.success}
              >
                <Save className="w-4 h-4" />
                {saving ? 'Saving...' : 'Save Website Configuration'}
              </AdminActionButton>
            </div>
          </AdminCard>
        </form>
      )}

      {section === 'policies' && (
        <AdminCard className="p-4 sm:p-5">
          <form onSubmit={handleSaveSiteSettings} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-white mb-1">Community Guidelines</label>
              <textarea
                rows={5}
                value={guidelines}
                onChange={(e) => setGuidelines(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-[12px] bg-slate-950/75 border border-sky-400/20 text-xs text-white outline-none focus:border-sky-400"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-white mb-1">Terms of Service</label>
              <textarea
                rows={5}
                value={tos}
                onChange={(e) => setTos(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-[12px] bg-slate-950/75 border border-sky-400/20 text-xs text-white outline-none focus:border-sky-400"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-white mb-1">Privacy Policy</label>
              <textarea
                rows={5}
                value={privacyPolicy}
                onChange={(e) => setPrivacyPolicy(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-[12px] bg-slate-950/75 border border-sky-400/20 text-xs text-white outline-none focus:border-sky-400"
              />
            </div>
            <div className="flex justify-end">
              <AdminActionButton
                type="submit"
                variant="primary"
                loading={saving}
                disabled={!canEditSettings}
                success={savePulse.success}
              >
                <Save className="w-4 h-4" />
                {saving ? 'Saving...' : 'Publish Policy Updates'}
              </AdminActionButton>
            </div>
          </form>
        </AdminCard>
      )}

      {section === 'support' && (
        <div className="space-y-3">
          {ctx.tickets.map((t) => (
            <AdminCard key={t.id} className="p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-bold text-white">{t.subject}</div>
                  <div className="text-[11px] text-slate-400">
                    {t.userName} ({t.userEmail}) · {t.category} ·{' '}
                    {new Date(t.createdAt).toLocaleString()}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={statusDrafts[t.id] || t.status}
                    onChange={(e) =>
                      setStatusDrafts((prev) => ({
                        ...prev,
                        [t.id]: e.target.value as SupportTicketStatus,
                      }))
                    }
                    className="min-h-[44px] px-3 py-1.5 rounded-[12px] bg-slate-950/75 border border-sky-400/20 text-xs text-white"
                  >
                    <option value="open">Open</option>
                    <option value="in_progress">In Progress</option>
                    <option value="resolved">Resolved</option>
                  </select>
                  <AdminActionButton
                    variant="danger"
                    iconOnly
                    onClick={async () => {
                      await deleteSupportTicket(t.id);
                      pushToast({ type: 'info', title: 'Support ticket deleted' });
                      await ctx.refreshAll();
                    }}
                    aria-label="Delete ticket"
                  >
                    <Trash2 className="w-4 h-4" />
                  </AdminActionButton>
                </div>
              </div>
              <p className="text-xs text-slate-200 whitespace-pre-wrap">{t.message}</p>
              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  value={replyDrafts[t.id] || ''}
                  onChange={(e) =>
                    setReplyDrafts((prev) => ({ ...prev, [t.id]: e.target.value }))
                  }
                  placeholder="Write support reply..."
                  className="flex-1 min-h-[44px] px-3.5 py-2 rounded-[12px] bg-slate-950/75 border border-sky-400/20 text-xs text-white outline-none focus:border-sky-400"
                />
                <AdminActionButton variant="primary" onClick={() => handleSaveTicket(t)}>
                  <Send className="w-4 h-4" /> Save
                </AdminActionButton>
              </div>
            </AdminCard>
          ))}
          {ctx.tickets.length === 0 && (
            <AdminEmptyState
              Icon={Inbox}
              title="No support tickets found"
              description="User support inquiries and bug reports submitted via Help & Support appear here."
            />
          )}
        </div>
      )}
    </div>
  );
}
