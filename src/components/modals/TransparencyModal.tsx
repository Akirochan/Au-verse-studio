import React, { useEffect, useState } from 'react';
import { BookOpen, Copyright, FileCheck2, HelpCircle, Scale, Shield, X } from 'lucide-react';
import { useStudioStore } from '../../store/useStudioStore';
import { WebsiteSettingsRecord } from '../../types/moderation';
import { BrandLogo } from '../BrandLogo';

type PolicySection =
  | 'guidelines'
  | 'content_rules'
  | 'copyright'
  | 'plagiarism'
  | 'appeals'
  | 'tos'
  | 'privacy'
  | 'enforcement'
  | 'faq';

const SECTIONS: {
  id: PolicySection;
  label: string;
  title: string;
  Icon: React.ComponentType<{ className?: string }>;
  paragraphs: string[];
}[] = [
  {
    id: 'guidelines',
    label: 'Community Guidelines',
    title: 'AUVERSE Studio Community Guidelines',
    Icon: Shield,
    paragraphs: [
      'AUVERSE Studio is built for collaborative, creative Alternate Universe (AU) storytelling. Respect fellow writers, readers, and moderators in every AU, thread, and comment section.',
      'Harassment, targeted bullying, hate speech, doxxing, non-consensual sexual content, graphic violence, or impersonation of real creators or platform staff is strictly prohibited.',
      'Reports are confidential. Reporters never have their names, emails, or uploaded evidence revealed to the reported user.',
    ],
  },
  {
    id: 'content_rules',
    label: 'Content Rules',
    title: 'Published AU Content Rules',
    Icon: BookOpen,
    paragraphs: [
      'Clearly label AU genres and tags accurately so readers know what to expect. Explicit NSFW material, extreme violence, spam flooding, or deceptive misinformation is not permitted on the public Explore feed.',
      'Moderators may lock comment threads, disable post interactions, hide an AU from public discovery, or remove violative works while preserving an explanation for the author.',
    ],
  },
  {
    id: 'copyright',
    label: 'Copyright Policy',
    title: 'Copyright & Original Attribution Policy',
    Icon: Copyright,
    paragraphs: [
      'Creators retain ownership of the original stories, dialogue, layouts, and custom graphics they create in AUVERSE Studio. Do not upload paid fanart, edits, or commercial photography without permission or license.',
      'Verified copyright holders may file a Copyright Infringement report with reference URLs and proof of ownership for expedited review.',
    ],
  },
  {
    id: 'plagiarism',
    label: 'Plagiarism Policy',
    title: 'Zero-Tolerance Plagiarism Review Policy',
    Icon: FileCheck2,
    paragraphs: [
      'Re-uploading another writer’s AU script, panel sequence, or cast layout as your own without explicit permission and credit violates AUVERSE Studio plagiarism policy.',
      'Our Plagiarism Review workflow compares the reported AU side-by-side against referenced original works. Depending on severity and repeat offenses, moderators may request revisions, remove the AU, issue warnings, or restrict publishing privileges.',
    ],
  },
  {
    id: 'appeals',
    label: 'Appeal Policy',
    title: 'Fair Appeals Policy',
    Icon: Scale,
    paragraphs: [
      'Users impacted by an eligible warning, publishing/commenting restriction, temporary suspension, permanent ban, or content removal may submit an Appeal directly from Safety & Appeals.',
      'Appeals should include your core reason, supporting context, and optional proof URLs. Staff review appeals independently and can request additional information, reduce a penalty, restore removed content, or reinstate an account.',
    ],
  },
  {
    id: 'tos',
    label: 'Terms of Service',
    title: 'AUVERSE Studio Terms of Service',
    Icon: BookOpen,
    paragraphs: [
      'Creators retain rights to original writing and custom layouts published on AUVERSE Studio. By publishing online, you grant AUVERSE Studio permission to display your public AUs in the community Explore feed.',
    ],
  },
  {
    id: 'privacy',
    label: 'Privacy Policy',
    title: 'Privacy & Confidential Reporting Policy',
    Icon: Shield,
    paragraphs: [
      'Reports and moderator investigation notes are strictly confidential. Reporter identities are never disclosed to reported users. Private profile settings control follower, comment, and reading list visibility.',
    ],
  },
  {
    id: 'enforcement',
    label: 'Enforcement Process',
    title: 'Progressive Enforcement & Accountability',
    Icon: Shield,
    paragraphs: [
      '1. Confidential Report Intake: A unique Report ID is assigned and triaged by priority.',
      '2. Investigation: Authorized moderators review evidence, comparison links, and repeat violation history without leaking reporter identities.',
      '3. Action & Notification: Only when moderation action occurs is the affected user notified of the category (e.g. Plagiarism), resulting sanction, and appeal eligibility.',
      '4. Immutable Audit Trail: Every staff decision requires a written reason recorded permanently in platform audit logs.',
    ],
  },
  {
    id: 'faq',
    label: 'FAQ',
    title: 'Moderation & Privacy FAQ',
    Icon: HelpCircle,
    paragraphs: [
      'Will the person I report know it was me? No. Reporter identity, notes, and private evidence are strictly isolated in our database rules and never exposed to the reported user.',
      'Am I notified if someone files an unfounded report against me? No. Users are only notified if moderators take enforcement action.',
      'How do I challenge a moderation decision? Open Safety & Appeals from your dashboard or account screen to submit an appeal with supporting context.',
    ],
  },
];

export function TransparencyModal({
  websiteSettings,
}: {
  websiteSettings?: WebsiteSettingsRecord | null;
} = {}) {
  const { isTransparencyModalOpen, setTransparencyModalOpen } = useStudioStore();
  const [active, setActive] = useState<PolicySection>('guidelines');

  useEffect(() => {
    if (!isTransparencyModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setTransparencyModalOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isTransparencyModalOpen, setTransparencyModalOpen]);

  if (!isTransparencyModalOpen) return null;

  const current = SECTIONS.find((s) => s.id === active) || SECTIONS[0];
  const liveParagraphs =
    active === 'guidelines' && websiteSettings?.communityGuidelines?.trim()
      ? websiteSettings.communityGuidelines.split(/\n+/).filter(Boolean)
      : active === 'tos' && websiteSettings?.termsOfService?.trim()
        ? websiteSettings.termsOfService.split(/\n+/).filter(Boolean)
        : active === 'privacy' && websiteSettings?.privacyPolicy?.trim()
          ? websiteSettings.privacyPolicy.split(/\n+/).filter(Boolean)
          : current.paragraphs;

  return (
    <div
      className="fixed inset-0 z-[75] bg-black/75 backdrop-blur-md flex items-center justify-center p-3 sm:p-4"
      onClick={() => setTransparencyModalOpen(false)}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-w-3xl w-full max-h-[88vh] rounded-[24px] bg-white dark:bg-[#0A101F] border border-slate-200 dark:border-white/15 shadow-2xl flex flex-col overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-slate-200 dark:border-white/10 flex items-center justify-between gap-3 shrink-0">
          <BrandLogo size={28} subtitle="Trust & Content Moderation Transparency" />
          <button
            onClick={() => setTransparencyModalOpen(false)}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-900 dark:hover:text-white"
            aria-label="Close Transparency Center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 flex flex-col md:flex-row min-h-0">
          <aside className="md:w-56 border-b md:border-b-0 md:border-r border-slate-200 dark:border-white/10 p-3 flex md:flex-col gap-1 overflow-x-auto shrink-0 bg-slate-50/70 dark:bg-white/[0.02]">
            {SECTIONS.map(({ id, label, Icon }) => (
              <button
                key={id}
                onClick={() => setActive(id)}
                className={`px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 whitespace-nowrap text-left transition-colors ${
                  active === id
                    ? 'bg-sky-500 text-slate-950'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-white/10'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{label}</span>
              </button>
            ))}
          </aside>

          <div className="flex-1 overflow-y-auto p-6 space-y-4">
            <h2 className="text-lg font-bold font-display text-slate-900 dark:text-white">
              {current.title}
            </h2>
            <div className="space-y-3">
              {liveParagraphs.map((p, i) => (
                <p
                  key={i}
                  className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-wrap"
                >
                  {p}
                </p>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
