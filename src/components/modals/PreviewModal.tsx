import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useStudioStore } from '../../store/useStudioStore';
import { Project } from '../../types/studio';
import { PanelRenderer } from '../templates/PanelRenderer';

export function PreviewModal({ project }: { project: Project }) {
  const { isPreviewModalOpen, setPreviewModalOpen } = useStudioStore();
  const visiblePanels = project.panels.filter((p) => !p.hidden);
  const [index, setIndex] = useState(0);

  if (!isPreviewModalOpen || visiblePanels.length === 0) return null;

  const safeIndex = Math.min(index, visiblePanels.length - 1);
  const current = visiblePanels[safeIndex];

  return (
    <div className="fixed inset-0 z-50 bg-[#050811]/95 backdrop-blur-xl flex flex-col">
      <div className="h-14 px-4 sm:px-6 border-b border-white/10 flex items-center justify-between gap-3 text-white">
        <div className="text-sm font-semibold min-w-0 truncate">
          {project.name} ·{' '}
          <span className="text-slate-400 font-normal">
            Panel {safeIndex + 1} of {visiblePanels.length} ({current.title})
          </span>
        </div>
        <button
          onClick={() => setPreviewModalOpen(false)}
          className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 shrink-0"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto flex items-center justify-center p-6 gap-6">
        <button
          disabled={safeIndex === 0}
          onClick={() => setIndex((i) => Math.max(0, i - 1))}
          className="p-3 rounded-full bg-white/10 text-white hover:bg-white/20 disabled:opacity-30"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <PanelRenderer panel={current} characters={project.characters} />

        <button
          disabled={safeIndex >= visiblePanels.length - 1}
          onClick={() => setIndex((i) => Math.min(visiblePanels.length - 1, i + 1))}
          className="p-3 rounded-full bg-white/10 text-white hover:bg-white/20 disabled:opacity-30"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}
