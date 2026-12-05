import React, { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import { useStudioStore } from '../../store/useStudioStore';
import { CATEGORY_LABELS, TEMPLATE_CATALOG } from '../../data/templateCatalog';
import { PanelCategory } from '../../types/studio';

export function StylePickerModal() {
  const {
    isStyleModalOpen,
    setStyleModalOpen,
    selectedPanelIds,
    projects,
    activeProjectId,
    updatePanel,
    addPanel,
  } = useStudioStore();

  const [activeCategory, setActiveCategory] = useState<PanelCategory | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const project = projects.find((p) => p.id === activeProjectId);
  const selectedPanel = project?.panels.find((p) => p.id === selectedPanelIds[0]);
  const categories = Object.keys(CATEGORY_LABELS) as PanelCategory[];

  const items = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return TEMPLATE_CATALOG.filter((t) => {
      const catMatch = q ? true : activeCategory === 'all' || t.category === activeCategory;
      if (!catMatch) return false;
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) ||
        t.subtitle.toLowerCase().includes(q) ||
        t.skin.toLowerCase().includes(q) ||
        CATEGORY_LABELS[t.category].toLowerCase().includes(q)
      );
    });
  }, [activeCategory, searchQuery]);

  if (!isStyleModalOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={() => setStyleModalOpen(false)}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-w-3xl w-full max-h-[86vh] rounded-[26px] bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-white/15 shadow-2xl flex flex-col overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-slate-200 dark:border-white/10 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold font-display">Browse & Switch Panel Templates</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Search {TEMPLATE_CATALOG.length} skins, switch styles without losing content, or insert a new panel
            </p>
          </div>
          <button
            onClick={() => setStyleModalOpen(false)}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search Bar */}
        <div className="px-6 pt-3 pb-2">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              autoFocus
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search templates (e.g., IG Instant, iMessage, X post, Canva, Discord)..."
              className="w-full pl-10 pr-9 py-2.5 rounded-xl text-xs bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 outline-none focus:border-sky-500"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded text-slate-400 hover:text-white"
                title="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Category Tabs */}
        <div className="px-6 py-2 border-b border-slate-200 dark:border-white/10 flex items-center gap-2 overflow-x-auto">
          <button
            onClick={() => setActiveCategory('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 border transition-colors ${
              activeCategory === 'all' && !searchQuery
                ? 'border-sky-400 bg-sky-500/15 text-sky-500 dark:text-sky-300'
                : 'border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:border-white/25'
            }`}
          >
            All ({TEMPLATE_CATALOG.length})
          </button>
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => {
                setSearchQuery('');
                setActiveCategory(cat);
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 border transition-colors ${
                activeCategory === cat && !searchQuery
                  ? 'border-sky-400 bg-sky-500/15 text-sky-500 dark:text-sky-300'
                  : 'border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:border-white/25'
              }`}
            >
              {CATEGORY_LABELS[cat]}
            </button>
          ))}
        </div>

        {/* Grid of Skins */}
        <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {items.length === 0 ? (
            <div className="col-span-full py-12 text-center text-xs text-slate-400">
              No templates matched "{searchQuery}". Try searching for iMessage, IG Instant, X, Story, or Note.
            </div>
          ) : (
            items.map((tmpl) => {
              const isCurrent = selectedPanel?.skin === tmpl.skin;
              return (
                <div
                  key={tmpl.skin}
                  className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 transition-all ${
                    isCurrent
                      ? 'border-sky-400 bg-sky-500/10'
                      : 'border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.03]'
                  }`}
                >
                  {/* Schematic Preview */}
                  <div className="h-24 rounded-xl bg-slate-900/80 border border-white/10 flex items-center justify-center p-3 relative overflow-hidden">
                    <span className="absolute top-2 left-2.5 text-[10px] font-medium text-slate-400">
                      {CATEGORY_LABELS[tmpl.category]}
                    </span>
                    {tmpl.category === 'chat' ? (
                      <div className="w-28 space-y-1.5">
                        <div className="h-2.5 w-16 rounded-full bg-white/25" />
                        <div
                          className="h-2.5 w-14 rounded-full ml-auto"
                          style={{ backgroundColor: tmpl.accent }}
                        />
                        <div className="h-2.5 w-12 rounded-full bg-white/25" />
                      </div>
                    ) : tmpl.skin === 'ig-instant' ? (
                      <div className="w-12 h-16 rounded-lg bg-black border border-white/20 flex flex-col items-center justify-between p-1.5">
                        <div className="w-7 h-7 rounded-[9px] bg-white/20 border border-white/25 mt-1" />
                        <div className="w-3.5 h-3.5 rounded-full border border-white/40 bg-white" />
                      </div>
                    ) : tmpl.category === 'story' || tmpl.category === 'live' ? (
                      <div
                        className="w-10 h-16 rounded-lg border-2 p-1 flex flex-col justify-between"
                        style={{
                          backgroundColor: `${tmpl.accent}44`,
                          borderColor: 'rgba(255,255,255,0.25)',
                        }}
                      >
                        <div className="h-0.5 w-full rounded bg-white/70" />
                        <div className="h-2 w-full rounded-full bg-white/25" />
                      </div>
                    ) : tmpl.category === 'story-notes' ? (
                      <div className="flex items-center gap-2">
                        <div
                          className="px-2.5 py-1.5 rounded-2xl border border-white/20 text-[9px] font-bold text-white shadow"
                          style={{ backgroundColor: `${tmpl.accent}55` }}
                        >
                          ♪ Note
                        </div>
                        <div className="w-7 h-7 rounded-full border-2 border-white/40 bg-white/15" />
                      </div>
                    ) : tmpl.category === 'media' || (tmpl.category === 'browser-media' && tmpl.skin !== 'google-search') ? (
                      <div className="w-28 rounded-lg bg-white/5 border border-white/15 p-1.5 flex items-center gap-2">
                        <div
                          className="w-8 h-8 rounded-md shrink-0"
                          style={{ backgroundColor: tmpl.accent }}
                        />
                        <div className="flex-1 space-y-1">
                          <div className="h-2 w-14 rounded-full bg-white/45" />
                          <div className="h-1.5 w-10 rounded-full bg-white/20" />
                          <div className="h-1 w-full rounded-full bg-white/20 overflow-hidden">
                            <div className="h-full w-2/3" style={{ backgroundColor: tmpl.accent }} />
                          </div>
                        </div>
                      </div>
                    ) : tmpl.category === 'browser' || tmpl.skin === 'google-search' ? (
                      <div className="w-32 rounded-lg border border-white/15 bg-white/5 p-1.5 space-y-1.5">
                        <div className="h-2.5 w-full rounded-full bg-white/15 flex items-center px-1.5">
                          <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: tmpl.accent }} />
                        </div>
                        <div className="h-2 w-4/5 rounded-full bg-white/25" />
                        <div className="h-2 w-3/5 rounded-full bg-white/15" />
                      </div>
                    ) : tmpl.category === 'notifications' ? (
                      <div className="w-32 space-y-1">
                        <div className="h-5 rounded-lg bg-white/15 border border-white/15 px-1.5 flex items-center gap-1.5">
                          <span className="w-2.5 h-2.5 rounded" style={{ backgroundColor: tmpl.accent }} />
                          <span className="h-1.5 w-16 rounded-full bg-white/45" />
                        </div>
                        <div className="h-4 rounded-lg bg-white/10 border border-white/10 mx-1" />
                      </div>
                    ) : tmpl.category === 'lockscreen' ? (
                      <div className="w-11 h-16 rounded-xl border border-white/25 bg-white/5 flex flex-col items-center pt-2 gap-1">
                        <div className="text-[10px] font-bold text-white leading-none">2:14</div>
                        <div className="w-7 h-2.5 rounded bg-white/20" />
                        <div className="w-7 h-2.5 rounded bg-white/15" />
                      </div>
                    ) : (
                      <div className="w-32 space-y-1.5">
                        <div className="h-2 w-10 rounded-full" style={{ backgroundColor: tmpl.accent }} />
                        <div className="h-2 w-full rounded-full bg-white/20" />
                        <div className="h-2 w-4/5 rounded-full bg-white/15" />
                      </div>
                    )}
                  </div>

                  <div>
                    <div className="text-sm font-bold">{tmpl.name}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {tmpl.subtitle}
                    </div>
                  </div>

                  <div className="flex gap-2">
                    {selectedPanel && (
                      <button
                        onClick={() => {
                          updatePanel(selectedPanel.id, {
                            category: tmpl.category,
                            skin: tmpl.skin,
                            width: tmpl.defaultWidth,
                          });
                          setStyleModalOpen(false);
                        }}
                        className="flex-1 py-2 rounded-xl border border-slate-300 dark:border-white/15 text-xs font-semibold hover:border-sky-400"
                      >
                        Apply to Selected
                      </button>
                    )}
                    <button
                      onClick={() => {
                        addPanel(tmpl.category, tmpl.skin);
                        setStyleModalOpen(false);
                      }}
                      className="flex-1 py-2 rounded-xl bg-sky-500 text-slate-950 text-xs font-semibold hover:bg-sky-400"
                    >
                      + Add Panel
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
