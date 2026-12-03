import React, { useEffect, useRef, useState } from 'react';
import {
  Copy,
  EyeOff,
  Lock,
  Moon,
  Paintbrush,
  SlidersHorizontal,
  Sun,
  Trash2,
  Unlock,
} from 'lucide-react';
import { useStudioStore } from '../store/useStudioStore';
import { Panel } from '../types/studio';
import { PanelRenderer } from './templates/PanelRenderer';

export function InfiniteCanvas({ panels, characters }: { panels: Panel[]; characters: any[] }) {
  const {
    uiTheme,
    editorLayout,
    selectedPanelIds,
    zoom,
    panX,
    panY,
    snapGrid,
    selectPanel,
    updatePanel,
    duplicatePanel,
    deletePanel,
    setZoom,
    setPan,
    setStyleModalOpen,
    isRightInspectorOpen,
    setRightInspectorOpen,
  } = useStudioStore();

  const containerRef = useRef<HTMLDivElement>(null);
  const [isSpacePressed, setIsSpacePressed] = useState(false);
  const [panning, setPanning] = useState<{ startX: number; startY: number; origX: number; origY: number } | null>(null);
  const [draggingPanel, setDraggingPanel] = useState<{
    panelId: string;
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
  } | null>(null);
  const [guideLines, setGuideLines] = useState<{ x: number | null; y: number | null }>({
    x: null,
    y: null,
  });

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.code === 'Space' &&
        !['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement)?.tagName)
      ) {
        setIsSpacePressed(true);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') setIsSpacePressed(false);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  const visiblePanels = panels.filter((p) => !p.hidden);

  const handleWheel = (e: React.WheelEvent) => {
    if (editorLayout !== 'canvas') return;
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      const delta = e.deltaY > 0 ? -0.08 : 0.08;
      setZoom(zoom + delta);
    } else {
      setPan(panX - e.deltaX, panY - e.deltaY);
    }
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (panning) {
      setPan(
        panning.origX + (e.clientX - panning.startX),
        panning.origY + (e.clientY - panning.startY)
      );
      return;
    }
    if (draggingPanel) {
      const dx = (e.clientX - draggingPanel.startClientX) / zoom;
      const dy = (e.clientY - draggingPanel.startClientY) / zoom;
      let nextX = draggingPanel.origX + dx;
      let nextY = draggingPanel.origY + dy;

      if (snapGrid) {
        nextX = Math.round(nextX / 20) * 20;
        nextY = Math.round(nextY / 20) * 20;
      }

      // Smart alignment guide snapping against sibling panels
      let guideX: number | null = null;
      let guideY: number | null = null;
      for (const other of visiblePanels) {
        if (other.id === draggingPanel.panelId) continue;
        if (Math.abs(other.x - nextX) < 12) {
          nextX = other.x;
          guideX = other.x;
        }
        if (Math.abs(other.y - nextY) < 12) {
          nextY = other.y;
          guideY = other.y;
        }
      }
      setGuideLines({ x: guideX, y: guideY });
      updatePanel(draggingPanel.panelId, { x: nextX, y: nextY }, false);
    }
  };

  const handlePointerUp = () => {
    setPanning(null);
    setDraggingPanel(null);
    setGuideLines({ x: null, y: null });
  };

  if (editorLayout === 'storyboard') {
    return (
      <div
        className={`flex-1 overflow-y-auto p-8 ${
          uiTheme === 'dark' ? 'canvas-dot-grid-dark' : 'canvas-dot-grid-light'
        }`}
      >
        <div
          className="max-w-5xl mx-auto flex flex-col items-center gap-10 pb-24"
          style={{ transform: `scale(${zoom})`, transformOrigin: 'top center' }}
        >
          {visiblePanels.map((panel) => {
            const selected = selectedPanelIds.includes(panel.id);
            return (
              <div
                key={panel.id}
                onClick={() => selectPanel(panel.id)}
                className={`relative transition-shadow rounded-[28px] p-1 ${
                  selected ? 'ring-2 ring-sky-400' : 'hover:ring-1 hover:ring-sky-400/40'
                }`}
              >
                <div className="mb-2 px-2 flex items-center justify-between text-xs text-slate-400">
                  <span className="font-medium">{panel.title}</span>
                  <span className="font-mono-nums">{panel.skin}</span>
                </div>
                <PanelRenderer
                  panel={panel}
                  characters={characters}
                  idAttr={`export-panel-${panel.id}`}
                />
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      onWheel={handleWheel}
      onPointerDown={(e) => {
        if (isSpacePressed || e.button === 1 || e.target === e.currentTarget) {
          setPanning({
            startX: e.clientX,
            startY: e.clientY,
            origX: panX,
            origY: panY,
          });
        }
      }}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      className={`flex-1 relative overflow-hidden select-none ${
        isSpacePressed || panning ? 'cursor-grab active:cursor-grabbing' : ''
      } ${uiTheme === 'dark' ? 'canvas-dot-grid-dark' : 'canvas-dot-grid-light'}`}
    >
      <div
        style={{
          transform: `translate(${panX}px, ${panY}px) scale(${zoom})`,
          transformOrigin: '0 0',
        }}
        className="absolute inset-0 pointer-events-none"
      >
        {/* Smart Alignment Guides */}
        {guideLines.x !== null && (
          <div
            style={{ left: guideLines.x, top: -2000, height: 6000 }}
            className="w-px bg-sky-400/80 absolute z-40"
          />
        )}
        {guideLines.y !== null && (
          <div
            style={{ top: guideLines.y, left: -2000, width: 6000 }}
            className="h-px bg-sky-400/80 absolute z-40"
          />
        )}

        {visiblePanels.map((panel) => {
          const isSelected = selectedPanelIds.includes(panel.id);
          return (
            <div
              key={panel.id}
              style={{ left: panel.x, top: panel.y }}
              className="absolute pointer-events-auto group"
              onPointerDown={(e) => {
                if (isSpacePressed) return;
                e.stopPropagation();
                selectPanel(panel.id, e.shiftKey);
                if (!panel.locked) {
                  setDraggingPanel({
                    panelId: panel.id,
                    startClientX: e.clientX,
                    startClientY: e.clientY,
                    origX: panel.x,
                    origY: panel.y,
                  });
                }
              }}
            >
              {/* Floating Contextual Header */}
              <div className="mb-2 flex items-center justify-between gap-2 px-1">
                <div className="flex items-center gap-1.5 text-xs font-medium text-slate-400 truncate max-w-[200px]">
                  {panel.locked && <Lock className="w-3 h-3 text-amber-400 shrink-0" />}
                  <span className="truncate">{panel.title}</span>
                </div>

                {isSelected && (
                  <div
                    onPointerDown={(e) => e.stopPropagation()}
                    className="flex items-center gap-1 rounded-xl bg-slate-900/90 backdrop-blur-md border border-white/15 px-1.5 py-1 shadow-xl text-white"
                  >
                    {!isRightInspectorOpen && (
                      <button
                        onClick={() => setRightInspectorOpen(true)}
                        className="px-2 py-1 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 text-sky-300 text-[11px] font-semibold flex items-center gap-1"
                        title="Open edit panel"
                      >
                        <SlidersHorizontal className="w-3 h-3" /> Edit
                      </button>
                    )}
                    <button
                      onClick={() => setStyleModalOpen(true)}
                      className="p-1 rounded-lg hover:bg-white/10 text-sky-300"
                      title="Change style"
                    >
                      <Paintbrush className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() =>
                        updatePanel(panel.id, {
                          appearance: panel.appearance === 'dark' ? 'light' : 'dark',
                        })
                      }
                      className="p-1 rounded-lg hover:bg-white/10"
                      title="Toggle panel light/dark"
                    >
                      {panel.appearance === 'dark' ? (
                        <Sun className="w-3.5 h-3.5" />
                      ) : (
                        <Moon className="w-3.5 h-3.5" />
                      )}
                    </button>
                    <button
                      onClick={() => duplicatePanel(panel.id)}
                      className="p-1 rounded-lg hover:bg-white/10"
                      title="Duplicate panel"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => updatePanel(panel.id, { locked: !panel.locked })}
                      className="p-1 rounded-lg hover:bg-white/10"
                      title={panel.locked ? 'Unlock' : 'Lock'}
                    >
                      {panel.locked ? (
                        <Lock className="w-3.5 h-3.5 text-amber-400" />
                      ) : (
                        <Unlock className="w-3.5 h-3.5" />
                      )}
                    </button>
                    <button
                      onClick={() => updatePanel(panel.id, { hidden: true })}
                      className="p-1 rounded-lg hover:bg-white/10"
                      title="Hide panel"
                    >
                      <EyeOff className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => deletePanel(panel.id)}
                      className="p-1 rounded-lg hover:bg-rose-500/20 text-rose-400"
                      title="Delete panel"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>

              <div
                className={`rounded-[26px] transition-shadow ${
                  isSelected
                    ? 'ring-2 ring-sky-400 shadow-[0_0_0_6px_rgba(56,189,248,0.14)]'
                    : 'hover:ring-1 hover:ring-sky-400/50'
                }`}
              >
                <PanelRenderer
                  panel={panel}
                  characters={characters}
                  idAttr={`export-panel-${panel.id}`}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
