import React, { useEffect, useRef, useState } from 'react';
import {
  Copy,
  EyeOff,
  GripHorizontal,
  LocateFixed,
  Lock,
  Moon,
  Paintbrush,
  SlidersHorizontal,
  Sun,
  Trash2,
  Unlock,
} from 'lucide-react';
import { useStudioStore } from '../store/useStudioStore';
import { Panel, PanelCategory } from '../types/studio';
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
    addPanel,
    updatePanel,
    duplicatePanel,
    deletePanel,
    setZoom,
    setPan,
    setStyleModalOpen,
    isRightInspectorOpen,
    setRightInspectorOpen,
    pushToast,
  } = useStudioStore();

  const containerRef = useRef<HTMLDivElement>(null);
  const [isSpacePressed, setIsSpacePressed] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [panning, setPanning] = useState<{
    pointerId: number;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);
  const [draggingPanel, setDraggingPanel] = useState<{
    pointerId: number;
    panelId: string;
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
    moved: boolean;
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
    if (panning && panning.pointerId === e.pointerId) {
      setPan(
        panning.origX + (e.clientX - panning.startX),
        panning.origY + (e.clientY - panning.startY)
      );
      return;
    }
    if (draggingPanel && draggingPanel.pointerId === e.pointerId) {
      const rawDx = e.clientX - draggingPanel.startClientX;
      const rawDy = e.clientY - draggingPanel.startClientY;
      if (!draggingPanel.moved && Math.hypot(rawDx, rawDy) < 4) {
        return;
      }
      if (!draggingPanel.moved) {
        setDraggingPanel((prev) => (prev ? { ...prev, moved: true } : null));
      }

      const dx = rawDx / zoom;
      const dy = rawDy / zoom;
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

  const handlePointerUp = (e?: React.PointerEvent) => {
    if (e && e.currentTarget) {
      try {
        if ((e.currentTarget as HTMLElement).hasPointerCapture(e.pointerId)) {
          (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore capture release errors
      }
    }
    setPanning(null);
    setDraggingPanel(null);
    setGuideLines({ x: null, y: null });
  };

  const handleCanvasDragOver = (e: React.DragEvent) => {
    if (e.dataTransfer.types.includes('application/auverse-template')) {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'copy';
      if (!isDragOver) setIsDragOver(true);
    }
  };

  const handleCanvasDrop = (e: React.DragEvent) => {
    setIsDragOver(false);
    const raw = e.dataTransfer.getData('application/auverse-template');
    if (!raw || !containerRef.current) return;
    e.preventDefault();
    try {
      const parsed = JSON.parse(raw) as { category: PanelCategory; skin: string; name?: string };
      const rect = containerRef.current.getBoundingClientRect();
      const rawX = (e.clientX - rect.left - panX) / zoom - 160;
      const rawY = (e.clientY - rect.top - panY) / zoom - 80;
      const x = snapGrid ? Math.round(rawX / 20) * 20 : rawX;
      const y = snapGrid ? Math.round(rawY / 20) * 20 : rawY;
      addPanel(parsed.category, parsed.skin, { x, y });
      pushToast({
        type: 'success',
        title: 'Template placed',
        message: parsed.name || 'Drag handle at top to reposition',
      });
    } catch {
      // Ignore invalid drag payload
    }
  };

  const handleResetView = () => {
    const first = visiblePanels[0];
    if (first) {
      setZoom(typeof window !== 'undefined' && window.innerWidth < 640 ? 0.78 : 0.9);
      setPan(24 - first.x * 0.78, 24 - first.y * 0.78);
    } else {
      setZoom(0.9);
      setPan(40, 30);
    }
  };

  if (editorLayout === 'storyboard') {
    return (
      <div
        className={`flex-1 overflow-y-auto p-4 sm:p-8 ${
          uiTheme === 'dark' ? 'canvas-dot-grid-dark' : 'canvas-dot-grid-light'
        }`}
      >
        <div
          className="max-w-5xl mx-auto flex flex-col items-center gap-8 sm:gap-10 pb-24"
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
      onDragOver={handleCanvasDragOver}
      onDragLeave={() => setIsDragOver(false)}
      onDrop={handleCanvasDrop}
      onPointerDown={(e) => {
        if (isSpacePressed || e.button === 1 || e.target === e.currentTarget) {
          try {
            (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
          } catch {
            // Ignore
          }
          setPanning({
            pointerId: e.pointerId,
            startX: e.clientX,
            startY: e.clientY,
            origX: panX,
            origY: panY,
          });
        }
      }}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      style={{ touchAction: 'none' }}
      className={`flex-1 relative overflow-hidden select-none touch-none ${
        isSpacePressed || panning ? 'cursor-grab active:cursor-grabbing' : ''
      } ${uiTheme === 'dark' ? 'canvas-dot-grid-dark' : 'canvas-dot-grid-light'} ${
        isDragOver ? 'ring-2 ring-inset ring-sky-400/70' : ''
      }`}
    >
      {/* Floating Reset View Button */}
      <button
        type="button"
        onClick={handleResetView}
        onPointerDown={(e) => e.stopPropagation()}
        className="absolute bottom-3 right-3 z-20 px-2.5 py-1.5 rounded-xl bg-white/90 dark:bg-[#0D1424]/90 border border-slate-200 dark:border-white/15 text-[11px] font-semibold text-slate-700 dark:text-slate-200 shadow-lg flex items-center gap-1.5 hover:border-sky-400"
        title="Center view on panels"
      >
        <LocateFixed className="w-3.5 h-3.5 text-sky-400" />
        <span className="hidden sm:inline">Center View</span>
      </button>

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
          const isBeingDragged = draggingPanel?.panelId === panel.id;

          const startPanelDrag = (e: React.PointerEvent) => {
            if (isSpacePressed) return;
            const targetTag = (e.target as HTMLElement)?.tagName;
            if (['INPUT', 'TEXTAREA', 'SELECT', 'OPTION'].includes(targetTag)) return;
            e.stopPropagation();
            selectPanel(panel.id, e.shiftKey);
            if (!panel.locked) {
              try {
                (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
              } catch {
                // Ignore
              }
              setDraggingPanel({
                pointerId: e.pointerId,
                panelId: panel.id,
                startClientX: e.clientX,
                startClientY: e.clientY,
                origX: panel.x,
                origY: panel.y,
                moved: false,
              });
            }
          };

          return (
            <div
              key={panel.id}
              style={{ left: panel.x, top: panel.y, touchAction: 'none' }}
              className={`absolute pointer-events-auto group touch-none ${
                isBeingDragged ? 'z-30 cursor-grabbing' : ''
              }`}
              onPointerDown={startPanelDrag}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
            >
              {/* Floating Contextual Header & Dedicated Drag Handle */}
              <div className="mb-2 flex items-center justify-between gap-2 px-1">
                <div
                  className={`flex items-center gap-1.5 text-xs font-medium px-2 py-1 rounded-xl border transition-colors ${
                    panel.locked
                      ? 'bg-amber-500/10 border-amber-500/30 text-amber-400'
                      : 'bg-slate-900/75 border-white/10 text-slate-200 cursor-grab active:cursor-grabbing'
                  } max-w-[210px]`}
                  title={panel.locked ? 'Panel locked' : 'Drag here to move panel'}
                >
                  {panel.locked ? (
                    <Lock className="w-3 h-3 text-amber-400 shrink-0" />
                  ) : (
                    <GripHorizontal className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                  )}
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
                  panel.locked ? '' : 'cursor-grab active:cursor-grabbing'
                } ${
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
