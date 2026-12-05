import React, { useState } from 'react';
import { toPng } from 'html-to-image';
import JSZip from 'jszip';
import { jsPDF } from 'jspdf';
import { Download, Loader2, X } from 'lucide-react';
import { useStudioStore } from '../../store/useStudioStore';
import { Project } from '../../types/studio';
import { PanelRenderer } from '../templates/PanelRenderer';

type ExportFormat = 'png' | 'jpg' | 'webp' | 'pdf' | 'zip' | 'json';
type PhotoBackgroundChoice = 'white' | 'black' | 'auto' | 'transparent';
type SocialAspectPreset = 'original' | '4:5' | '9:16' | '16:9';

const SOCIAL_PRESETS: { id: SocialAspectPreset; label: string; sub: string; dims?: [number, number] }[] = [
  { id: 'original', label: 'Original', sub: 'Natural' },
  { id: '4:5', label: '4:5', sub: 'IG / TT', dims: [540, 675] },
  { id: '9:16', label: '9:16', sub: 'Reels / Story', dims: [540, 960] },
  { id: '16:9', label: '16:9', sub: 'X Card', dims: [800, 450] },
];

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

export function ExportModal({ project }: { project: Project }) {
  const { isExportModalOpen, setExportModalOpen, selectedPanelIds, pushToast } =
    useStudioStore();

  const [format, setFormat] = useState<ExportFormat>('png');
  const [scope, setScope] = useState<'selected' | 'all'>('selected');
  const [scale, setScale] = useState<1 | 2 | 3>(2);
  const [bgChoice, setBgChoice] = useState<PhotoBackgroundChoice>('white');
  const [aspectPreset, setAspectPreset] = useState<SocialAspectPreset>('original');
  const [showSlideCounter, setShowSlideCounter] = useState(false);
  const [showFooterLabel, setShowFooterLabel] = useState(false);
  const [exporting, setExporting] = useState(false);

  if (!isExportModalOpen) return null;

  const targetPanels =
    scope === 'selected'
      ? project.panels.filter((p) => selectedPanelIds.includes(p.id))
      : project.panels.filter((p) => !p.hidden);

  const capturePanelDataUrl = async (
    panelId: string,
    kind: 'png' | 'jpg' | 'webp',
    slideIndex?: number,
    totalSlides?: number
  ): Promise<string> => {
    const el =
      document.getElementById(`export-stage-${panelId}`) ||
      document.getElementById(`export-panel-${panelId}`);
    if (!el) throw new Error('Panel element not visible on canvas. Switch out of hidden state to export.');
    const panelObj = project.panels.find((p) => p.id === panelId);
    const isDarkPanel = panelObj?.appearance === 'dark';

    const effectiveChoice: PhotoBackgroundChoice =
      bgChoice === 'transparent' && kind === 'jpg' ? 'white' : bgChoice;
    const isFramed = effectiveChoice === 'white' || effectiveChoice === 'black';
    const useTransparent = effectiveChoice === 'transparent';

    const captureBg =
      useTransparent || isFramed
        ? undefined
        : isDarkPanel
          ? '#090D16'
          : '#FFFFFF';

    const captureWidth = Math.ceil(
      el.scrollWidth || el.getBoundingClientRect().width || panelObj?.width || 420
    );
    const captureHeight = Math.max(
      Math.ceil(el.scrollHeight || 0),
      Math.ceil(el.getBoundingClientRect().height || 0)
    );

    const rawPng = await toPng(el, {
      pixelRatio: scale,
      backgroundColor: captureBg,
      width: captureWidth,
      height: captureHeight,
      style: {
        maxHeight: 'none',
      },
    });

    const img = new Image();
    img.src = rawPng;
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('Failed to render exported image'));
    });

    const footerHeight = showFooterLabel ? Math.round(22 * scale) : 0;
    const padX = isFramed ? Math.round(36 * scale) : 0;
    const padTop = isFramed ? Math.round(64 * scale) : 0;
    const padBottom = isFramed ? Math.round(64 * scale) : 0;
    const cardRadius = isFramed ? Math.round(22 * scale) : 0;

    const baseCanvas = document.createElement('canvas');
    baseCanvas.width = img.width + padX * 2;
    baseCanvas.height = img.height + padTop + padBottom + footerHeight;
    const ctx = baseCanvas.getContext('2d');
    if (!ctx) throw new Error('Canvas unavailable');

    const fillBackdrop = (c: CanvasRenderingContext2D, w: number, h: number) => {
      if (!useTransparent) {
        if (effectiveChoice === 'white') {
          c.fillStyle = '#FFFFFF';
        } else if (effectiveChoice === 'black') {
          c.fillStyle = '#000000';
        } else {
          c.fillStyle = isDarkPanel ? '#090D16' : '#FFFFFF';
        }
        c.fillRect(0, 0, w, h);
      }
    };

    fillBackdrop(ctx, baseCanvas.width, baseCanvas.height);

    if (isFramed) {
      ctx.save();
      ctx.shadowColor =
        effectiveChoice === 'white'
          ? 'rgba(15, 23, 42, 0.16)'
          : 'rgba(0, 0, 0, 0.72)';
      ctx.shadowBlur = Math.round(32 * scale);
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = Math.round(12 * scale);
      ctx.fillStyle = isDarkPanel ? '#090D16' : '#FFFFFF';
      drawRoundedRectPath(ctx, padX, padTop, img.width, img.height, cardRadius);
      ctx.fill();
      ctx.restore();

      ctx.save();
      drawRoundedRectPath(ctx, padX, padTop, img.width, img.height, cardRadius);
      ctx.clip();
      ctx.drawImage(img, padX, padTop);
      ctx.restore();

      if (effectiveChoice === 'black' && isDarkPanel) {
        ctx.save();
        drawRoundedRectPath(ctx, padX, padTop, img.width, img.height, cardRadius);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
        ctx.lineWidth = Math.max(1, scale);
        ctx.stroke();
        ctx.restore();
      }
    } else {
      ctx.drawImage(img, 0, 0);
    }

    if (showFooterLabel) {
      const fontSize = Math.max(10, Math.round(10 * scale));
      ctx.font = `500 ${fontSize}px -apple-system, BlinkMacSystemFont, "DM Sans", sans-serif`;
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'right';
      ctx.fillStyle = useTransparent
        ? 'rgba(100, 116, 139, 0.85)'
        : effectiveChoice === 'black' || (effectiveChoice === 'auto' && isDarkPanel)
          ? 'rgba(203, 213, 225, 0.65)'
          : 'rgba(71, 85, 105, 0.72)';
      ctx.fillText(
        'Fictional AU',
        baseCanvas.width - Math.round(16 * scale),
        baseCanvas.height - footerHeight / 2
      );
    }

    let outputCanvas = baseCanvas;
    const presetMeta = SOCIAL_PRESETS.find((p) => p.id === aspectPreset);
    if (presetMeta?.dims) {
      const targetW = presetMeta.dims[0] * scale;
      const targetH = presetMeta.dims[1] * scale;
      const presetCanvas = document.createElement('canvas');
      presetCanvas.width = targetW;
      presetCanvas.height = targetH;
      const pCtx = presetCanvas.getContext('2d');
      if (pCtx) {
        fillBackdrop(pCtx, targetW, targetH);
        const margin = Math.round(Math.min(targetW, targetH) * 0.06);
        const availW = targetW - margin * 2;
        const availH = targetH - margin * 2;
        const fitRatio = Math.min(availW / baseCanvas.width, availH / baseCanvas.height);
        const drawW = Math.round(baseCanvas.width * fitRatio);
        const drawH = Math.round(baseCanvas.height * fitRatio);
        const drawX = Math.round((targetW - drawW) / 2);
        const drawY = Math.round((targetH - drawH) / 2);
        pCtx.drawImage(baseCanvas, drawX, drawY, drawW, drawH);
        outputCanvas = presetCanvas;
      }
    }

    if (
      showSlideCounter &&
      slideIndex !== undefined &&
      totalSlides !== undefined &&
      totalSlides > 1
    ) {
      const oCtx = outputCanvas.getContext('2d');
      if (oCtx) {
        const badgeText = `${slideIndex + 1}/${totalSlides}`;
        const fSize = Math.max(11, Math.round(12 * scale));
        oCtx.font = `700 ${fSize}px -apple-system, BlinkMacSystemFont, "DM Sans", sans-serif`;
        const metrics = oCtx.measureText(badgeText);
        const bPadX = Math.round(10 * scale);
        const bW = metrics.width + bPadX * 2;
        const bH = Math.round(22 * scale);
        const bX = outputCanvas.width - bW - Math.round(16 * scale);
        const bY = Math.round(16 * scale);
        oCtx.save();
        oCtx.fillStyle = 'rgba(15, 23, 42, 0.72)';
        drawRoundedRectPath(oCtx, bX, bY, bW, bH, bH / 2);
        oCtx.fill();
        oCtx.fillStyle = '#F8FAFC';
        oCtx.textAlign = 'center';
        oCtx.textBaseline = 'middle';
        oCtx.fillText(badgeText, bX + bW / 2, bY + bH / 2);
        oCtx.restore();
      }
    }

    if (kind === 'jpg') {
      return outputCanvas.toDataURL('image/jpeg', 0.95);
    }
    if (kind === 'webp') {
      return outputCanvas.toDataURL('image/webp', 0.94);
    }
    return outputCanvas.toDataURL('image/png');
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      if (format === 'json') {
        const blob = new Blob([JSON.stringify(project, null, 2)], {
          type: 'application/json',
        });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.auverse.json`;
        a.click();
        URL.revokeObjectURL(url);
        pushToast({ type: 'success', title: 'Exported AUVERSE JSON Package' });
        setExportModalOpen(false);
        return;
      }

      if (targetPanels.length === 0) {
        throw new Error('No panels selected for export.');
      }

      if (format === 'zip') {
        const zip = new JSZip();
        for (let i = 0; i < targetPanels.length; i++) {
          const pan = targetPanels[i];
          const dataUrl = await capturePanelDataUrl(pan.id, 'png', i, targetPanels.length);
          const base64 = dataUrl.split(',')[1];
          const safeTitle = pan.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
          zip.file(`${String(i + 1).padStart(2, '0')}-${safeTitle}.png`, base64, { base64: true });
        }
        zip.file('project.auverse.json', JSON.stringify(project, null, 2));
        const content = await zip.generateAsync({ type: 'blob' });
        const url = URL.createObjectURL(content);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-panels.zip`;
        a.click();
        URL.revokeObjectURL(url);
        pushToast({
          type: 'success',
          title: 'Batch ZIP export complete',
          message: `${targetPanels.length} panels packaged`,
        });
        setExportModalOpen(false);
        return;
      }

      if (format === 'pdf') {
        const pdf = new jsPDF({ orientation: 'portrait', unit: 'px', format: 'a4' });
        const pageW = pdf.internal.pageSize.getWidth();
        const pageH = pdf.internal.pageSize.getHeight();
        for (let i = 0; i < targetPanels.length; i++) {
          if (i > 0) pdf.addPage();
          const dataUrl = await capturePanelDataUrl(
            targetPanels[i].id,
            'png',
            i,
            targetPanels.length
          );
          const img = new Image();
          img.src = dataUrl;
          await new Promise<void>((res) => {
            img.onload = () => res();
          });
          const ratio = Math.min((pageW - 48) / img.width, (pageH - 48) / img.height);
          const w = img.width * ratio;
          const h = img.height * ratio;
          pdf.addImage(dataUrl, 'PNG', (pageW - w) / 2, 24, w, h);
        }
        pdf.save(`${project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.pdf`);
        pushToast({ type: 'success', title: 'PDF exported' });
        setExportModalOpen(false);
        return;
      }

      // Single or multiple PNG / JPG / WEBP
      for (let i = 0; i < targetPanels.length; i++) {
        const pan = targetPanels[i];
        const dataUrl = await capturePanelDataUrl(pan.id, format, i, targetPanels.length);
        const a = document.createElement('a');
        a.href = dataUrl;
        a.download = `${pan.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.${format}`;
        a.click();
      }
      pushToast({
        type: 'success',
        title: `Exported ${targetPanels.length} ${format.toUpperCase()} file(s)`,
      });
      setExportModalOpen(false);
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Export failed',
        message: err instanceof Error ? err.message : 'Unable to export panels',
      });
    } finally {
      setExporting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={() => setExportModalOpen(false)}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-w-md w-full rounded-[26px] au-glass-surface border border-slate-200 dark:border-white/15 shadow-2xl p-6 space-y-5 max-h-[92dvh] overflow-y-auto"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold font-display">Export Photo AU & Panels</h2>
          <button
            onClick={() => setExportModalOpen(false)}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-900 dark:hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-3.5 text-xs">
          <div>
            <span className="block font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
              Format
            </span>
            <div className="grid grid-cols-3 gap-2">
              {(['png', 'jpg', 'webp', 'pdf', 'zip', 'json'] as ExportFormat[]).map((f) => (
                <button
                  key={f}
                  onClick={() => setFormat(f)}
                  className={`py-2 rounded-xl border font-semibold uppercase transition-colors ${
                    format === f
                      ? 'border-sky-400 bg-sky-500/15 text-sky-500 dark:text-sky-300'
                      : 'border-slate-200 dark:border-white/10'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          {format !== 'json' && (
            <>
              <div>
                <span className="block font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                  Scope
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => setScope('selected')}
                    className={`py-2 rounded-xl border font-semibold ${
                      scope === 'selected'
                        ? 'border-sky-400 bg-sky-500/15 text-sky-500 dark:text-sky-300'
                        : 'border-slate-200 dark:border-white/10'
                    }`}
                  >
                    Selected Panel
                  </button>
                  <button
                    onClick={() => setScope('all')}
                    className={`py-2 rounded-xl border font-semibold ${
                      scope === 'all'
                        ? 'border-sky-400 bg-sky-500/15 text-sky-500 dark:text-sky-300'
                        : 'border-slate-200 dark:border-white/10'
                    }`}
                  >
                    All Visible ({project.panels.filter((p) => !p.hidden).length})
                  </button>
                </div>
              </div>

              <div>
                <span className="block font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                  Photo AU Background Frame
                </span>
                <div className="grid grid-cols-4 gap-2">
                  {(
                    [
                      ['white', 'White', 'bg-white text-slate-900 border-slate-300'],
                      ['black', 'Black', 'bg-black text-white border-white/25'],
                      ['auto', 'Auto', 'bg-slate-200 dark:bg-slate-800 border-slate-300 dark:border-white/15'],
                      ['transparent', 'Clear', 'bg-[conic-gradient(#cbd5e1_90deg,#f8fafc_90deg_180deg,#cbd5e1_180deg_270deg,#f8fafc_270deg)] bg-[length:10px_10px] border-slate-300'],
                    ] as [PhotoBackgroundChoice, string, string][]
                  ).map(([val, label, swatchClass]) => {
                    const disabled = val === 'transparent' && format === 'jpg';
                    return (
                      <button
                        key={val}
                        type="button"
                        disabled={disabled}
                        onClick={() => setBgChoice(val)}
                        className={`p-2 rounded-xl border flex flex-col items-center gap-1.5 transition-all disabled:opacity-40 ${
                          bgChoice === val
                            ? 'border-sky-400 bg-sky-500/15 text-sky-500 dark:text-sky-300 ring-1 ring-sky-400/50'
                            : 'border-slate-200 dark:border-white/10 hover:border-sky-400/60'
                        }`}
                      >
                        <span
                          className={`w-6 h-6 rounded-lg border shadow-sm ${swatchClass}`}
                        />
                        <span className="text-[11px] font-semibold">{label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Live Mini Frame Preview */}
                {(bgChoice === 'white' || bgChoice === 'black') && (
                  <div
                    className={`mt-2.5 rounded-2xl p-4 flex items-center justify-center border ${
                      bgChoice === 'white'
                        ? 'bg-white border-slate-200'
                        : 'bg-black border-white/15'
                    }`}
                  >
                    <div
                      className={`w-full max-w-[210px] rounded-xl px-3 py-2.5 text-[10px] ${
                        bgChoice === 'white'
                          ? 'bg-white text-slate-800 shadow-[0_8px_24px_rgba(15,23,42,0.16)] border border-slate-100'
                          : 'bg-[#0D1320] text-slate-100 shadow-[0_8px_24px_rgba(0,0,0,0.65)] border border-white/12'
                      }`}
                    >
                      <div className="font-semibold truncate">
                        {targetPanels[0]?.title || 'Photo AU Card'}
                      </div>
                      <div className="opacity-65 truncate">
                        Centered card with soft shadow on {bgChoice} canvas
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div>
                <span className="block font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                  Social Carousel Aspect Ratio
                </span>
                <div className="grid grid-cols-4 gap-2">
                  {SOCIAL_PRESETS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setAspectPreset(p.id)}
                      className={`py-2 px-1.5 rounded-xl border text-center transition-colors ${
                        aspectPreset === p.id
                          ? 'border-sky-400 bg-sky-500/15 text-sky-500 dark:text-sky-300'
                          : 'border-slate-200 dark:border-white/10'
                      }`}
                    >
                      <div className="font-bold font-mono-nums text-[11px]">{p.label}</div>
                      <div className="text-[10px] opacity-70">{p.sub}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="block font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                  Resolution Scale
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {([1, 2, 3] as const).map((sc) => (
                    <button
                      key={sc}
                      onClick={() => setScale(sc)}
                      className={`py-2 rounded-xl border font-mono-nums font-semibold ${
                        scale === sc
                          ? 'border-sky-400 bg-sky-500/15 text-sky-500 dark:text-sky-300'
                          : 'border-slate-200 dark:border-white/10'
                      }`}
                    >
                      {sc}x HD
                    </button>
                  ))}
                </div>
              </div>

              <label className="flex items-center justify-between pt-1 cursor-pointer">
                <span className="font-medium">Show slide counter badge (1/N)</span>
                <input
                  type="checkbox"
                  checked={showSlideCounter}
                  onChange={(e) => setShowSlideCounter(e.target.checked)}
                />
              </label>

              <label className="flex items-center justify-between pt-1 cursor-pointer">
                <span className="font-medium">Show &ldquo;Fictional AU&rdquo; footer label</span>
                <input
                  type="checkbox"
                  checked={showFooterLabel}
                  onChange={(e) => setShowFooterLabel(e.target.checked)}
                />
              </label>
            </>
          )}
        </div>

        <button
          disabled={exporting}
          onClick={handleExport}
          className="w-full py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-sm flex items-center justify-center gap-2 disabled:opacity-50"
        >
          {exporting ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Download className="w-4 h-4" />
          )}
          {exporting ? 'Rendering...' : `Export ${format.toUpperCase()}`}
        </button>
      </div>

      {/* Offscreen non-editable staging container so POV Story/Notes auto-expand without zoom or edit chrome */}
      {format !== 'json' && targetPanels.length > 0 && (
        <div
          aria-hidden="true"
          className="fixed left-[-100000px] top-0 pointer-events-none flex flex-col items-start gap-6 -z-10"
        >
          {targetPanels.map((p) => (
            <div key={p.id} className="shrink-0" style={{ width: p.width }}>
              <PanelRenderer
                panel={p}
                characters={project.characters}
                idAttr={`export-stage-${p.id}`}
                editable={false}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
