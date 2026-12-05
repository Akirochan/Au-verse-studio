import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  Copy,
  EyeOff,
  GripHorizontal,
  Group,
  Layers,
  LocateFixed,
  Lock,
  Moon,
  Paintbrush,
  Plus,
  RotateCw,
  SlidersHorizontal,
  Sun,
  Trash2,
  Ungroup,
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
    canvasBlur,
    selectPanel,
    setSelectedComponentId,
    addPanel,
    updatePanel,
    updatePanelStyle,
    duplicatePanel,
    deletePanel,
    bringPanelForward,
    sendPanelBackward,
    groupSelectedPanels,
    ungroupPanel,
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
  const [panelJumpOpen, setPanelJumpOpen] = useState(false);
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
    groupOrigPositions: Record<string, { x: number; y: number }>;
    moved: boolean;
  } | null>(null);
  const [resizingPanel, setResizingPanel] = useState<{
    pointerId: number;
    panelId: string;
    startClientX: number;
    startClientY: number;
    origWidth: number;
    origHeight: number;
  } | null>(null);
  const [rotatingPanel, setRotatingPanel] = useState<{
    pointerId: number;
    panelId: string;
    startClientX: number;
    origRotation: number;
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

  const visiblePanels = [...panels]
    .filter((p) => !p.hidden)
    .sort((a, b) => (a.style.zIndex ?? a.order) - (b.style.zIndex ?? b.order));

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
    if (resizingPanel && resizingPanel.pointerId === e.pointerId) {
      const dx = (e.clientX - resizingPanel.startClientX) / zoom;
      const dy = (e.clientY - resizingPanel.startClientY) / zoom;
      const nextWidth = Math.max(220, Math.min(900, Math.round(resizingPanel.origWidth + dx)));
      const nextHeight = Math.max(180, Math.min(1800, Math.round(resizingPanel.origHeight + dy)));
      updatePanel(resizingPanel.panelId, { width: nextWidth }, false);
      updatePanelStyle(resizingPanel.panelId, { height: nextHeight }, false);
      return;
    }
    if (rotatingPanel && rotatingPanel.pointerId === e.pointerId) {
      const dx = (e.clientX - rotatingPanel.startClientX) / zoom;
      let nextRot = Math.round(rotatingPanel.origRotation + dx * 0.65);
      if (nextRot > 180) nextRot -= 360;
      if (nextRot < -180) nextRot += 360;
      updatePanelStyle(rotatingPanel.panelId, { rotation: nextRot }, false);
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
        if (draggingPanel.groupOrigPositions[other.id]) continue;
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
      const deltaX = nextX - draggingPanel.origX;
      const deltaY = nextY - draggingPanel.origY;
      const groupEntries = Object.entries(draggingPanel.groupOrigPositions);
      if (groupEntries.length > 1) {
        for (const [gid, origPos] of groupEntries) {
          updatePanel(gid, { x: origPos.x + deltaX, y: origPos.y + deltaY }, false);
        }
      } else {
        updatePanel(draggingPanel.panelId, { x: nextX, y: nextY }, false);
      }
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
    setResizingPanel(null);
    setRotatingPanel(null);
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

  const activeVisibleIndex = Math.max(
    0,
    visiblePanels.findIndex((p) => p.id === selectedPanelIds[0])
  );
  const activePanel = visiblePanels[activeVisibleIndex] || visiblePanels[0];

  const focusPanel = (target: Panel, nextZoom?: number) => {
    selectPanel(target.id);
    const z = nextZoom ?? zoom;
    const cw = containerRef.current?.clientWidth || (typeof window !== 'undefined' ? window.innerWidth : 400);
    const ch = containerRef.current?.clientHeight || 560;
    const panelW = target.width || 340;
    const targetPanX = Math.round(cw / 2 - (target.x + panelW / 2) * z);
    const targetPanY = Math.round(Math.max(24, Math.min(80, ch * 0.1)) - target.y * z);
    setPan(targetPanX, targetPanY);
  };

  const handleResetView = () => {
    const target = activePanel || visiblePanels[0];
    if (target) {
      const targetZoom = typeof window !== 'undefined' && window.innerWidth < 640 ? 0.78 : 0.9;
      setZoom(targetZoom);
      focusPanel(target, targetZoom);
    } else {
      setZoom(0.9);
      setPan(40, 30);
    }
  };

  const liquidBackdrop = (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      {/* Crisp liquid light blobs behind the frosted glass veil so blur adjustment is clearly visible */}
      <div
        className={`absolute -top-24 -left-24 w-[420px] h-[420px] rounded-full ${
          uiTheme === 'dark'
            ? 'bg-gradient-to-br from-sky-500/35 via-cyan-400/20 to-transparent'
            : 'bg-gradient-to-br from-sky-400/45 via-cyan-300/30 to-transparent'
        }`}
      />
      <div
        className={`absolute top-1/4 -right-24 w-[460px] h-[460px] rounded-full ${
          uiTheme === 'dark'
            ? 'bg-gradient-to-bl from-indigo-500/32 via-violet-500/20 to-transparent'
            : 'bg-gradient-to-bl from-indigo-400/35 via-violet-300/25 to-transparent'
        }`}
      />
      <div
        className={`absolute -bottom-28 left-1/3 w-[500px] h-[380px] rounded-full ${
          uiTheme === 'dark'
            ? 'bg-gradient-to-tr from-sky-400/25 via-fuchsia-500/14 to-transparent'
            : 'bg-gradient-to-tr from-sky-300/40 via-rose-300/22 to-transparent'
        }`}
      />
      {/* Adjustable liquid glass frost layer */}
      <div
        style={{
          backdropFilter: `blur(${canvasBlur}px) saturate(170%)`,
          WebkitBackdropFilter: `blur(${canvasBlur}px) saturate(170%)`,
        }}
        className={`absolute inset-0 transition-[backdrop-filter] duration-150 ${
          uiTheme === 'dark'
            ? 'bg-[#070B14]/45 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
            : 'bg-white/40 shadow-[inset_0_1px_0_rgba(255,255,255,0.75)]'
        }`}
      />
    </div>
  );

  if (editorLayout === 'storyboard') {
    return (
      <div
        className={`flex-1 relative overflow-hidden flex flex-col ${
          uiTheme === 'dark' ? 'canvas-liquid-glass-dark' : 'canvas-liquid-glass-light'
        }`}
      >
        {liquidBackdrop}
        <div className="flex-1 overflow-y-auto p-4 sm:p-8 relative z-10">
          <div
            className="max-w-5xl mx-auto flex flex-col items-center gap-8 sm:gap-10 pb-28 sm:pb-24"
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
                  editable
                />
              </div>
            );
          })}
          </div>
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
          setSelectedComponentId(null);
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
      } ${uiTheme === 'dark' ? 'canvas-liquid-glass-dark' : 'canvas-liquid-glass-light'} ${
        isDragOver ? 'ring-2 ring-inset ring-sky-400/70' : ''
      }`}
    >
      {liquidBackdrop}
      {/* Floating Quick Panel Navigator (Left) */}
      {visiblePanels.length > 0 && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="absolute bottom-3 left-3 z-20 max-w-[calc(100%-4.5rem)] sm:max-w-md flex items-center gap-1 p-1 rounded-2xl au-glass-bar border border-slate-200/80 dark:border-white/15 shadow-lg"
        >
          <button
            type="button"
            disabled={visiblePanels.length <= 1}
            onClick={() => {
              const prevIdx =
                (activeVisibleIndex - 1 + visiblePanels.length) % visiblePanels.length;
              focusPanel(visiblePanels[prevIdx]);
            }}
            className="p-1.5 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-900/5 dark:hover:bg-white/10 disabled:opacity-35 transition-colors active:scale-90 shrink-0"
            title="Previous panel"
            aria-label="Previous panel"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>

          <div className="relative min-w-0">
            <button
              type="button"
              onClick={() => setPanelJumpOpen((v) => !v)}
              className="px-2 py-1 rounded-xl hover:bg-slate-900/5 dark:hover:bg-white/10 text-[11px] font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5 min-w-0 max-w-[155px] sm:max-w-[210px] transition-colors"
              title="Jump to any panel"
            >
              <Layers className="w-3 h-3 text-sky-500 dark:text-sky-400 shrink-0" />
              <span className="font-mono-nums text-sky-600 dark:text-sky-400 shrink-0">
                {activeVisibleIndex + 1}/{visiblePanels.length}
              </span>
              <span className="truncate">{activePanel?.title}</span>
            </button>

            {panelJumpOpen && (
              <>
                <div
                  className="fixed inset-0 z-10"
                  onClick={() => setPanelJumpOpen(false)}
                />
                <div className="absolute bottom-11 left-0 z-30 w-64 max-h-60 overflow-y-auto rounded-2xl au-glass-surface border border-slate-200/80 dark:border-white/15 p-1.5 space-y-1 au-sheet-up">
                  {visiblePanels.map((p, idx) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        setPanelJumpOpen(false);
                        focusPanel(p);
                      }}
                      className={`w-full px-2.5 py-2 rounded-xl text-left flex items-center justify-between gap-2 text-xs transition-colors ${
                        p.id === activePanel?.id
                          ? 'bg-sky-500/15 text-sky-600 dark:text-sky-300 font-semibold'
                          : 'hover:bg-slate-900/5 dark:hover:bg-white/5 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      <span className="truncate">
                        {idx + 1}. {p.title}
                      </span>
                      <span className="text-[10px] text-slate-400 shrink-0">
                        {p.skin}
                      </span>
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>

          <button
            type="button"
            disabled={visiblePanels.length <= 1}
            onClick={() => {
              const nextIdx = (activeVisibleIndex + 1) % visiblePanels.length;
              focusPanel(visiblePanels[nextIdx]);
            }}
            className="p-1.5 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-900/5 dark:hover:bg-white/10 disabled:opacity-35 transition-colors active:scale-90 shrink-0"
            title="Next panel"
            aria-label="Next panel"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setStyleModalOpen(true)}
            className="p-1.5 rounded-xl bg-sky-500/15 text-sky-600 dark:text-sky-300 hover:bg-sky-500/25 transition-colors active:scale-90 shrink-0"
            title="Add new panel"
            aria-label="Add new panel"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Floating Reset View Button */}
      <button
        type="button"
        onClick={handleResetView}
        onPointerDown={(e) => e.stopPropagation()}
        className="absolute bottom-3 right-3 z-20 px-2.5 py-2 sm:py-1.5 rounded-xl bg-white/80 dark:bg-[#0D1424]/75 backdrop-blur-xl border border-slate-200/80 dark:border-white/15 text-[11px] font-semibold text-slate-700 dark:text-slate-200 shadow-lg flex items-center gap-1.5 hover:border-sky-400 active:scale-95 transition-all duration-150"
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

        {visiblePanels.map((panel, idx) => {
          const isSelected = selectedPanelIds.includes(panel.id);
          const isBeingDragged = draggingPanel?.panelId === panel.id;

          const startPanelDrag = (e: React.PointerEvent) => {
            if (isSpacePressed) return;
            const targetEl = e.target as HTMLElement | null;
            const targetTag = targetEl?.tagName || '';
            if (
              ['INPUT', 'TEXTAREA', 'SELECT', 'OPTION'].includes(targetTag) ||
              targetEl?.isContentEditable ||
              targetEl?.closest('[data-stop-canvas-drag="true"]')
            ) {
              return;
            }
            e.stopPropagation();
            selectPanel(panel.id, e.shiftKey);
            setSelectedComponentId(null);
            if (!panel.locked) {
              try {
                (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
              } catch {
                // Ignore
              }
              const groupOrigPositions: Record<string, { x: number; y: number }> = {
                [panel.id]: { x: panel.x, y: panel.y },
              };
              if (panel.style.groupId) {
                for (const sibling of visiblePanels) {
                  if (
                    sibling.style.groupId === panel.style.groupId &&
                    !sibling.locked
                  ) {
                    groupOrigPositions[sibling.id] = { x: sibling.x, y: sibling.y };
                  }
                }
              }
              setDraggingPanel({
                pointerId: e.pointerId,
                panelId: panel.id,
                startClientX: e.clientX,
                startClientY: e.clientY,
                origX: panel.x,
                origY: panel.y,
                groupOrigPositions,
                moved: false,
              });
            }
          };

          const startPanelResize = (e: React.PointerEvent) => {
            if (panel.locked) return;
            e.stopPropagation();
            selectPanel(panel.id);
            const panelHost = document.getElementById(`export-panel-${panel.id}`);
            const currentHeight = panel.style.height || panelHost?.offsetHeight || 520;
            try {
              (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
            } catch {
              // ignore
            }
            setResizingPanel({
              pointerId: e.pointerId,
              panelId: panel.id,
              startClientX: e.clientX,
              startClientY: e.clientY,
              origWidth: panel.width || 340,
              origHeight: currentHeight,
            });
          };

          const startPanelRotate = (e: React.PointerEvent) => {
            if (panel.locked) return;
            e.stopPropagation();
            selectPanel(panel.id);
            try {
              (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
            } catch {
              // ignore
            }
            setRotatingPanel({
              pointerId: e.pointerId,
              panelId: panel.id,
              startClientX: e.clientX,
              origRotation: panel.style.rotation || 0,
            });
          };

          return (
            <div
              key={panel.id}
              style={{
                left: panel.x,
                top: panel.y,
                zIndex: isBeingDragged ? 999 : panel.style.zIndex ?? idx + 1,
                touchAction: 'none',
              }}
              className={`absolute pointer-events-auto group touch-none ${
                isBeingDragged ? 'cursor-grabbing' : ''
              }`}
              onPointerDown={startPanelDrag}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
            >
              {/* Floating Contextual Header & Dedicated Drag Handle */}
              <div className="mb-2 flex items-center justify-between gap-2 px-1">
                <div
                  className={`flex items-center gap-1.5 text-xs font-medium px-2 py-1 rounded-xl border transition-colors min-w-0 ${
                    panel.locked
                      ? 'bg-amber-500/10 border-amber-500/30 text-amber-400'
                      : 'bg-slate-900/75 border-white/10 text-slate-200 cursor-grab active:cursor-grabbing'
                  } ${isSelected ? 'max-w-[145px]' : 'max-w-[210px]'}`}
                  title={panel.locked ? 'Panel locked' : 'Drag here to move panel (Shift+click to multi-select)'}
                >
                  {panel.locked ? (
                    <Lock className="w-3 h-3 text-amber-400 shrink-0" />
                  ) : (
                    <GripHorizontal className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                  )}
                  <span className="truncate">{panel.title}</span>
                  {panel.style.groupId && (
                    <span className="px-1 py-0.2 rounded bg-sky-500/20 text-sky-300 text-[9px] font-bold shrink-0">
                      GRP
                    </span>
                  )}
                </div>

                {isSelected && (
                  <div
                    data-stop-canvas-drag="true"
                    onPointerDown={(e) => e.stopPropagation()}
                    className="flex items-center gap-0.5 rounded-xl bg-slate-900/90 backdrop-blur-md border border-white/15 px-1.5 py-1 shadow-xl text-white shrink-0"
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
                      onClick={() => bringPanelForward(panel.id)}
                      className="p-1 rounded-lg hover:bg-white/10"
                      title="Bring forward"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => sendPanelBackward(panel.id)}
                      className="p-1 rounded-lg hover:bg-white/10"
                      title="Send backward"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    {selectedPanelIds.length > 1 && (
                      <button
                        onClick={() => groupSelectedPanels()}
                        className="p-1 rounded-lg hover:bg-white/10 text-sky-300"
                        title="Group selected panels"
                      >
                        <Group className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {panel.style.groupId && (
                      <button
                        onClick={() => ungroupPanel(panel.id)}
                        className="p-1 rounded-lg hover:bg-white/10 text-amber-300"
                        title="Ungroup panel"
                      >
                        <Ungroup className="w-3.5 h-3.5" />
                      </button>
                    )}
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
                className={`relative rounded-[26px] transition-shadow ${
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
                  editable
                />

                {/* Interactive Rotate Handle (Top Center) */}
                {isSelected && !panel.locked && (
                  <div
                    data-stop-canvas-drag="true"
                    onPointerDown={startPanelRotate}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    onPointerCancel={handlePointerUp}
                    title="Drag left/right to rotate panel"
                    className="absolute -top-6 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full bg-slate-900/95 border border-sky-400/60 text-sky-300 shadow-lg cursor-ew-resize flex items-center gap-1 text-[10px] font-mono-nums z-40"
                  >
                    <RotateCw className="w-3 h-3" />
                    {(panel.style.rotation || 0) !== 0 && (
                      <span>{panel.style.rotation}°</span>
                    )}
                  </div>
                )}

                {/* Interactive Resize Handle (Bottom-Right) */}
                {isSelected && !panel.locked && (
                  <div
                    data-stop-canvas-drag="true"
                    onPointerDown={startPanelResize}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    onPointerCancel={handlePointerUp}
                    title="Drag to resize panel width & height"
                    className="absolute -bottom-2 -right-2 w-4 h-4 rounded-full bg-sky-400 border-2 border-slate-950 shadow-md cursor-nwse-resize z-40"
                  />
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
