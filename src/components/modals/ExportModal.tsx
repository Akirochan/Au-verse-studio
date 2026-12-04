import React, { useState } from 'react';
import { toPng } from 'html-to-image';
import JSZip from 'jszip';
import { jsPDF } from 'jspdf';
import { Download, Loader2, X } from 'lucide-react';
import { useStudioStore } from '../../store/useStudioStore';
import { Project } from '../../types/studio';

type ExportFormat = 'png' | 'jpg' | 'webp' | 'pdf' | 'zip' | 'json';

export function ExportModal({ project }: { project: Project }) {
  const { isExportModalOpen, setExportModalOpen, selectedPanelIds, pushToast } =
    useStudioStore();

  const [format, setFormat] = useState<ExportFormat>('png');
  const [scope, setScope] = useState<'selected' | 'all'>('selected');
  const [scale, setScale] = useState<1 | 2 | 3>(2);
  const [transparentBg, setTransparentBg] = useState(false);
  const [exporting, setExporting] = useState(false);

  if (!isExportModalOpen) return null;

  const targetPanels =
    scope === 'selected'
      ? project.panels.filter((p) => selectedPanelIds.includes(p.id))
      : project.panels.filter((p) => !p.hidden);

  const capturePanelDataUrl = async (
    panelId: string,
    kind: 'png' | 'jpg' | 'webp'
  ): Promise<string> => {
    const el = document.getElementById(`export-panel-${panelId}`);
    if (!el) throw new Error('Panel element not visible on canvas. Switch out of hidden state to export.');
    const panelObj = project.panels.find((p) => p.id === panelId);
    const isDarkPanel = panelObj?.appearance === 'dark';
    const useTransparent = transparentBg && kind !== 'jpg';
    const bg = useTransparent ? undefined : isDarkPanel ? '#090D16' : '#FFFFFF';

    const rawPng = await toPng(el, {
      pixelRatio: scale,
      backgroundColor: bg,
    });

    const img = new Image();
    img.src = rawPng;
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('Failed to render exported image'));
    });

    const footerHeight = Math.round(22 * scale);
    const canvas = document.createElement('canvas');
    canvas.width = img.width;
    canvas.height = img.height + footerHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas unavailable');

    if (!useTransparent) {
      ctx.fillStyle = isDarkPanel ? '#090D16' : '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    ctx.drawImage(img, 0, 0);

    const fontSize = Math.max(10, Math.round(10 * scale));
    ctx.font = `500 ${fontSize}px -apple-system, BlinkMacSystemFont, "DM Sans", sans-serif`;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'right';
    ctx.fillStyle = useTransparent
      ? 'rgba(100, 116, 139, 0.85)'
      : isDarkPanel
        ? 'rgba(203, 213, 225, 0.65)'
        : 'rgba(71, 85, 105, 0.72)';
    ctx.fillText(
      'Fictional AU',
      canvas.width - Math.round(12 * scale),
      img.height + footerHeight / 2
    );

    if (kind === 'jpg') {
      return canvas.toDataURL('image/jpeg', 0.95);
    }
    if (kind === 'webp') {
      return canvas.toDataURL('image/webp', 0.94);
    }
    return canvas.toDataURL('image/png');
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
        for (const pan of targetPanels) {
          const dataUrl = await capturePanelDataUrl(pan.id, 'png');
          const base64 = dataUrl.split(',')[1];
          const safeTitle = pan.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
          zip.file(`${safeTitle}.png`, base64, { base64: true });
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
          const dataUrl = await capturePanelDataUrl(targetPanels[i].id, 'png');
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
      for (const pan of targetPanels) {
        const dataUrl = await capturePanelDataUrl(pan.id, format);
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
        className="max-w-md w-full rounded-[26px] bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-white/15 shadow-2xl p-6 space-y-5"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold font-display">Export Studio Panels</h2>
          <button
            onClick={() => setExportModalOpen(false)}
            className="p-1.5 rounded-xl text-slate-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-3 text-xs">
          <div>
            <span className="block font-semibold text-slate-400 mb-1.5">Format</span>
            <div className="grid grid-cols-3 gap-2">
              {(['png', 'jpg', 'webp', 'pdf', 'zip', 'json'] as ExportFormat[]).map((f) => (
                <button
                  key={f}
                  onClick={() => setFormat(f)}
                  className={`py-2 rounded-xl border font-semibold uppercase ${
                    format === f
                      ? 'border-sky-400 bg-sky-500/15 text-sky-400'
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
                <span className="block font-semibold text-slate-400 mb-1.5">Scope</span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => setScope('selected')}
                    className={`py-2 rounded-xl border font-semibold ${
                      scope === 'selected'
                        ? 'border-sky-400 bg-sky-500/15 text-sky-400'
                        : 'border-slate-200 dark:border-white/10'
                    }`}
                  >
                    Selected Panel
                  </button>
                  <button
                    onClick={() => setScope('all')}
                    className={`py-2 rounded-xl border font-semibold ${
                      scope === 'all'
                        ? 'border-sky-400 bg-sky-500/15 text-sky-400'
                        : 'border-slate-200 dark:border-white/10'
                    }`}
                  >
                    All Visible ({project.panels.filter((p) => !p.hidden).length})
                  </button>
                </div>
              </div>

              <div>
                <span className="block font-semibold text-slate-400 mb-1.5">
                  Resolution Scale
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {([1, 2, 3] as const).map((sc) => (
                    <button
                      key={sc}
                      onClick={() => setScale(sc)}
                      className={`py-2 rounded-xl border font-mono-nums font-semibold ${
                        scale === sc
                          ? 'border-sky-400 bg-sky-500/15 text-sky-400'
                          : 'border-slate-200 dark:border-white/10'
                      }`}
                    >
                      {sc}x HD
                    </button>
                  ))}
                </div>
              </div>

              <label className="flex items-center justify-between pt-1 cursor-pointer">
                <span className="font-medium">Transparent outer background</span>
                <input
                  type="checkbox"
                  checked={transparentBg}
                  onChange={(e) => setTransparentBg(e.target.checked)}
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
    </div>
  );
}
