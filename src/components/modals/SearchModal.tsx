import React, { useMemo, useState } from 'react';
import { Layers, Search, Users, X } from 'lucide-react';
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
    projects,
  } = useStudioStore();

  const [query, setQuery] = useState('');

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return { panels: project.panels.slice(0, 5), chars: project.characters, projects: [] };
    return {
      panels: project.panels.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.skin.toLowerCase().includes(q) ||
          p.payload.postText.toLowerCase().includes(q) ||
          p.payload.messages.some((m) => m.text.toLowerCase().includes(q))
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
        <div className="px-4 py-3 border-b border-slate-200 dark:border-white/10 flex items-center gap-3">
          <Search className="w-4 h-4 text-sky-400" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search panels, messages, cast, or projects..."
            className="flex-1 bg-transparent text-sm outline-none"
          />
          <button
            onClick={() => setSearchModalOpen(false)}
            className="p-1 text-slate-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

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
