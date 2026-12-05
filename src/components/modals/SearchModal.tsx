import React, { useMemo, useState } from 'react';
import { Layers, Replace, Search, Users, X } from 'lucide-react';
import { useStudioStore } from '../../store/useStudioStore';
import { Project } from '../../types/studio';

export function SearchModal({ project }: { project: Project }) {
  const {
    isSearchModalOpen,
    setSearchModalOpen,
    selectPanel,
    setPan,
    setLeftTab,
    openProject,
    replaceInProject,
    projects,
  } = useStudioStore();

  const [query, setQuery] = useState('');
  const [showReplace, setShowReplace] = useState(false);
  const [replaceText, setReplaceText] = useState('');
  const [matchCase, setMatchCase] = useState(false);
  const [wholeWord, setWholeWord] = useState(false);

  const matchCount = useMemo(() => {
    const q = query;
    if (!q) return 0;
    const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(wholeWord ? `\\b${escaped}\\b` : escaped, matchCase ? 'g' : 'gi');
    const countMatches = (str: string | undefined) =>
      str ? (str.match(regex) || []).length : 0;
    let total = 0;
    for (const pan of project.panels) {
      total += countMatches(pan.title);
      total += countMatches(pan.payload.groupName);
      total += countMatches(pan.payload.contactNameOverride);
      total += countMatches(pan.payload.postText);
      total += countMatches(pan.payload.postLocation);
      total += countMatches(pan.payload.storyCaption);
      total += countMatches(pan.payload.storyStickerPrompt);
      total += countMatches(pan.payload.storyStickerOptionA);
      total += countMatches(pan.payload.storyStickerOptionB);
      total += countMatches(pan.payload.livePinnedComment);
      total += countMatches(pan.payload.noteTitle);
      total += countMatches(pan.payload.noteBody);
      total += countMatches(pan.payload.noteAuthor);
      total += countMatches(pan.payload.emailFrom);
      total += countMatches(pan.payload.emailTo);
      total += countMatches(pan.payload.emailSubject);
      total += countMatches(pan.payload.emailBody);
      for (const m of pan.payload.messages || []) {
        total += countMatches(m.text);
        total += countMatches(m.replyPreviewText);
      }
      for (const r of pan.payload.postReplies || []) {
        total += countMatches(r.text);
      }
      for (const item of pan.payload.noteChecklist || []) {
        total += countMatches(item.text);
      }
      for (const item of pan.payload.inboxItems || []) {
        total += countMatches(item.preview);
        total += countMatches(item.note);
      }
      for (const n of pan.payload.notifications || []) {
        total += countMatches(n.title);
        total += countMatches(n.body);
      }
      for (const sr of pan.payload.searchResults || []) {
        total += countMatches(sr.title);
        total += countMatches(sr.snippet);
      }
    }
    return total;
  }, [matchCase, project.panels, query, wholeWord]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return { panels: project.panels.slice(0, 5), chars: project.characters, projects: [] };
    return {
      panels: project.panels.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.skin.toLowerCase().includes(q) ||
          p.payload.postText.toLowerCase().includes(q) ||
          p.payload.noteTitle.toLowerCase().includes(q) ||
          p.payload.noteBody.toLowerCase().includes(q) ||
          p.payload.storyCaption.toLowerCase().includes(q) ||
          p.payload.emailSubject.toLowerCase().includes(q) ||
          p.payload.emailBody.toLowerCase().includes(q) ||
          p.payload.messages.some((m) => m.text.toLowerCase().includes(q)) ||
          p.payload.postReplies.some((r) => r.text.toLowerCase().includes(q))
      ),
      chars: project.characters.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.username.toLowerCase().includes(q) ||
          c.bio.toLowerCase().includes(q)
      ),
      projects: projects.filter((pr) => pr.name.toLowerCase().includes(q)),
    };
  }, [query, project, projects]);

  if (!isSearchModalOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-start justify-center pt-20 p-4"
      onClick={() => setSearchModalOpen(false)}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-w-xl w-full rounded-[24px] bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-white/15 shadow-2xl overflow-hidden"
      >
        <div className="px-4 py-3 border-b border-slate-200 dark:border-white/10 flex items-center gap-2.5">
          <Search className="w-4 h-4 text-sky-400 shrink-0" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search panels, messages, cast, or projects..."
            className="flex-1 bg-transparent text-sm outline-none min-w-0"
          />
          {query && (
            <span className="text-[11px] font-mono-nums text-slate-400 shrink-0">
              {matchCount} match{matchCount === 1 ? '' : 'es'}
            </span>
          )}
          <button
            type="button"
            onClick={() => setShowReplace((v) => !v)}
            className={`px-2 py-1 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1 shrink-0 ${
              showReplace
                ? 'border-sky-400 bg-sky-500/15 text-sky-400'
                : 'border-slate-200 dark:border-white/15 text-slate-500 dark:text-slate-300 hover:border-sky-400'
            }`}
            title="Find & Replace across project panels"
          >
            <Replace className="w-3 h-3" />
            Replace
          </button>
          <button
            onClick={() => setSearchModalOpen(false)}
            className="p-1 text-slate-400 hover:text-white shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {showReplace && (
          <div className="px-4 py-3 border-b border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.03] space-y-2 text-xs">
            <div className="flex items-center gap-2">
              <input
                value={replaceText}
                onChange={(e) => setReplaceText(e.target.value)}
                placeholder="Replace with..."
                className="flex-1 px-3 py-1.5 rounded-xl bg-white dark:bg-[#081022] border border-slate-200 dark:border-white/10 outline-none focus:border-sky-500"
              />
              <button
                type="button"
                disabled={!query || matchCount === 0}
                onClick={() => replaceInProject(query, replaceText, { matchCase, wholeWord })}
                className="px-3 py-1.5 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-45 text-slate-950 font-semibold whitespace-nowrap"
              >
                Replace All
              </button>
            </div>
            <div className="flex items-center gap-4 text-[11px] text-slate-500 dark:text-slate-400">
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={matchCase}
                  onChange={(e) => setMatchCase(e.target.checked)}
                />
                Match case
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={wholeWord}
                  onChange={(e) => setWholeWord(e.target.checked)}
                />
                Whole word
              </label>
              <span className="ml-auto text-[10px]">Supports Ctrl+Z undo</span>
            </div>
          </div>
        )}

        <div className="max-h-96 overflow-y-auto p-3 space-y-3 text-xs">
          {results.panels.length > 0 && (
            <div>
              <div className="px-2 py-1 font-semibold text-slate-400">Panels & Dialogue</div>
              {results.panels.map((p) => (
                <button
                  key={p.id}
                  onClick={() => {
                    selectPanel(p.id);
                    setPan(-p.x + 120, -p.y + 80);
                    setSearchModalOpen(false);
                  }}
                  className="w-full px-3 py-2 rounded-xl hover:bg-sky-500/15 flex items-center justify-between text-left"
                >
                  <span className="flex items-center gap-2 font-semibold">
                    <Layers className="w-3.5 h-3.5 text-sky-400" />
                    {p.title}
                  </span>
                  <span className="text-slate-400 font-mono-nums">{p.skin}</span>
                </button>
              ))}
            </div>
          )}

          {results.chars.length > 0 && (
            <div>
              <div className="px-2 py-1 font-semibold text-slate-400">Cast</div>
              {results.chars.map((c) => (
                <button
                  key={c.id}
                  onClick={() => {
                    setLeftTab('cast');
                    setSearchModalOpen(false);
                  }}
                  className="w-full px-3 py-2 rounded-xl hover:bg-sky-500/15 flex items-center justify-between text-left"
                >
                  <span className="flex items-center gap-2 font-semibold">
                    <Users className="w-3.5 h-3.5 text-sky-400" />
                    {c.name}
                  </span>
                  <span className="text-slate-400">@{c.username}</span>
                </button>
              ))}
            </div>
          )}

          {results.projects.length > 0 && (
            <div>
              <div className="px-2 py-1 font-semibold text-slate-400">Projects</div>
              {results.projects.map((pr) => (
                <button
                  key={pr.id}
                  onClick={() => {
                    openProject(pr.id);
                    setSearchModalOpen(false);
                  }}
                  className="w-full px-3 py-2 rounded-xl hover:bg-sky-500/15 flex items-center justify-between text-left"
                >
                  <span className="font-semibold">{pr.name}</span>
                  <span className="text-slate-400">{pr.panels.length} panels</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
