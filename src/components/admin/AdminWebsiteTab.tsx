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
import { saveWebsiteSettings, writeAuditLog } from '../../lib/moderationSync';
import { useStudioStore } from '../../store/useStudioStore';
import { AdminWorkspaceContext } from './adminTypes';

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

  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>(() =>
    Object.fromEntries(ctx.tickets.map((t) => [t.id, t.adminReply || '']))
  );
  const [statusDrafts, setStatusDrafts] = useState<Record<string, SupportTicketStatus>>(() =>
    Object.fromEntries(ctx.tickets.map((t) => [t.id, t.status]))
  );

  const handleSaveSiteSettings = async (e: React.FormEvent) => {
    e.preventDefault();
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
    await updateSupportTicketAdmin(t.id, {
      status: statusDrafts[t.id] || t.status,
      adminReply: replyDrafts[t.id] || '',
      repliedBy: ctx.authUser.displayName || 'Staff',
    });
    pushToast({ type: 'success', title: 'Support ticket updated' });
    await ctx.refreshAll();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 p-1 rounded-xl bg-[#0D162B]/85 border border-white/10 w-fit text-xs">
        <button
          type="button"
          onClick={() => setSection('site')}
          className={`px-3.5 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 ${
            section === 'site' ? 'bg-sky-500 text-slate-950' : 'text-slate-300'
          }`}
        >
          <Settings2 className="w-3.5 h-3.5" /> Banners, Categories & Maintenance
        </button>
        <button
          type="button"
          onClick={() => setSection('policies')}
          className={`px-3.5 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 ${
            section === 'policies' ? 'bg-sky-500 text-slate-950' : 'text-slate-300'
          }`}
        >
          <Globe className="w-3.5 h-3.5" /> Guidelines, ToS & Privacy
        </button>
        <button
          type="button"
          onClick={() => setSection('support')}
          className={`px-3.5 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 ${
            section === 'support' ? 'bg-sky-500 text-slate-950' : 'text-slate-300'
          }`}
        >
          <Inbox className="w-3.5 h-3.5" /> Support Tickets ({ctx.tickets.length})
        </button>
      </div>

      {section === 'site' && (
        <form onSubmit={handleSaveSiteSettings} className="space-y-5">
          {/* Maintenance Mode */}
          <div
            className={`p-5 rounded-2xl border space-y-3 ${
              maintenanceMode
                ? 'bg-rose-500/10 border-rose-400/40'
                : 'bg-[#0D162B]/85 border-white/10'
            }`}
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <AlertOctagon className="w-4 h-4 text-rose-400" />
                  Maintenance Mode
                </h3>
                <p className="text-xs text-slate-400">
                  When active, non-staff users see a clean maintenance screen while staff retain full access.
                </p>
              </div>
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-white cursor-pointer">
                <input
                  type="checkbox"
                  checked={maintenanceMode}
                  onChange={(e) => setMaintenanceMode(e.target.checked)}
                />
                {maintenanceMode ? 'Enabled' : 'Disabled'}
              </label>
            </div>
            <input
              value={maintenanceMessage}
              onChange={(e) => setMaintenanceMessage(e.target.value)}
              placeholder="Maintenance screen message..."
              className="w-full px-3 py-2 rounded-xl bg-slate-950/70 border border-white/15 text-xs text-white outline-none"
            />
          </div>

          {/* Homepage Banner & Discovery Metadata */}
          <div className="p-5 rounded-2xl bg-[#0D162B]/85 border border-white/10 space-y-4">
            <h3 className="text-sm font-bold text-white">Homepage / Explore Banner & Discovery</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Banner Title</label>
                <input
                  value={bannerTitle}
                  onChange={(e) => setBannerTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950/70 border border-white/15 text-xs text-white outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Banner CTA Label</label>
                <input
                  value={bannerCta}
                  onChange={(e) => setBannerCta(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950/70 border border-white/15 text-xs text-white outline-none"
                />
              </div>
            </div>
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Banner Subtitle</label>
              <input
                value={bannerSubtitle}
                onChange={(e) => setBannerSubtitle(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950/70 border border-white/15 text-xs text-white outline-none"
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
                  className="w-full px-3 py-2 rounded-xl bg-slate-950/70 border border-white/15 text-xs text-white outline-none resize-none"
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
                  className="w-full px-3 py-2 rounded-xl bg-slate-950/70 border border-white/15 text-xs text-white outline-none resize-none"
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
                  className="w-full px-3 py-2 rounded-xl bg-slate-950/70 border border-white/15 text-xs text-white outline-none resize-none"
                />
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-white/10">
              <div className="text-[11px] font-semibold text-slate-300">
                Featured Creators Showcase ({featuredCreatorIds.length} selected)
              </div>
              <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto">
                {ctx.users.map((u) => {
                  const selected = featuredCreatorIds.includes(u.uid);
                  return (
                    <button
                      key={u.uid}
                      type="button"
                      onClick={() => toggleFeaturedCreator(u.uid)}
                      className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium transition-colors ${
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
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-slate-950 text-xs font-semibold flex items-center gap-1.5"
              >
                <Save className="w-3.5 h-3.5" />
                {saving ? 'Saving...' : 'Save Website Configuration'}
              </button>
            </div>
          </div>
        </form>
      )}

      {section === 'policies' && (
        <form
          onSubmit={handleSaveSiteSettings}
          className="p-5 rounded-2xl bg-[#0D162B]/85 border border-white/10 space-y-4"
        >
          <div>
            <label className="block text-xs font-bold text-white mb-1">Community Guidelines</label>
            <textarea
              rows={5}
              value={guidelines}
              onChange={(e) => setGuidelines(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-950/70 border border-white/15 text-xs text-white outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-white mb-1">Terms of Service</label>
            <textarea
              rows={5}
              value={tos}
              onChange={(e) => setTos(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-950/70 border border-white/15 text-xs text-white outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-white mb-1">Privacy Policy</label>
            <textarea
              rows={5}
              value={privacyPolicy}
              onChange={(e) => setPrivacyPolicy(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-950/70 border border-white/15 text-xs text-white outline-none"
            />
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-semibold flex items-center gap-1.5"
            >
              <Save className="w-3.5 h-3.5" />
              {saving ? 'Saving...' : 'Publish Policy Updates'}
            </button>
          </div>
        </form>
      )}

      {section === 'support' && (
        <div className="space-y-3">
          {ctx.tickets.map((t) => (
            <div
              key={t.id}
              className="p-4 rounded-2xl bg-[#0D162B]/85 border border-white/10 space-y-3"
            >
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
                    className="px-2.5 py-1 rounded-lg bg-slate-950/70 border border-white/15 text-xs text-white"
                  >
                    <option value="open">Open</option>
                    <option value="in_progress">In Progress</option>
                    <option value="resolved">Resolved</option>
                  </select>
                  <button
                    type="button"
                    onClick={async () => {
                      await deleteSupportTicket(t.id);
                      await ctx.refreshAll();
                    }}
                    className="p-1.5 text-slate-400 hover:text-rose-400"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <p className="text-xs text-slate-200 whitespace-pre-wrap">{t.message}</p>
              <div className="flex gap-2">
                <input
                  value={replyDrafts[t.id] || ''}
                  onChange={(e) =>
                    setReplyDrafts((prev) => ({ ...prev, [t.id]: e.target.value }))
                  }
                  placeholder="Write support reply..."
                  className="flex-1 px-3 py-1.5 rounded-xl bg-slate-950/70 border border-white/15 text-xs text-white outline-none"
                />
                <button
                  type="button"
                  onClick={() => handleSaveTicket(t)}
                  className="px-3 py-1.5 rounded-xl bg-sky-500 text-slate-950 text-xs font-semibold flex items-center gap-1"
                >
                  <Send className="w-3.5 h-3.5" /> Save
                </button>
              </div>
            </div>
          ))}
          {ctx.tickets.length === 0 && (
            <div className="p-10 rounded-2xl border border-dashed border-white/15 text-center text-xs text-slate-400">
              No support tickets found.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
