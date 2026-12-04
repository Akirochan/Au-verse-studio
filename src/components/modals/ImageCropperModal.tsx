import React, { useEffect, useRef, useState } from 'react';
import { Check, RotateCw, RotateCcw, X, ZoomIn, ZoomOut } from 'lucide-react';

interface ImageCropperModalProps {
  open: boolean;
  imageSrc: string;
  mode: 'avatar' | 'banner';
  title?: string;
  onCancel: () => void;
  onApply: (croppedDataUrl: string) => void;
}

export function ImageCropperModal({
  open,
  imageSrc,
  mode,
  title,
  onCancel,
  onApply,
}: ImageCropperModalProps) {
  const isAvatar = mode === 'avatar';
  const frameW = isAvatar ? 280 : 480;
  const frameH = isAvatar ? 280 : 160;
  const exportW = isAvatar ? 512 : 960;
  const exportH = isAvatar ? 512 : 320;

  const [zoom, setZoom] = useState(1);
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(0);
  const [imgSize, setImgSize] = useState<{ w: number; h: number } | null>(null);
  const [dragging, setDragging] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [loadError, setLoadError] = useState('');

  const dragStartRef = useRef<{ x: number; y: number; startX: number; startY: number } | null>(
    null
  );
  const imgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    if (!open || !imageSrc) return;
    setZoom(1);
    setOffsetX(0);
    setOffsetY(0);
    setLoadError('');

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      imgRef.current = img;
      setImgSize({ w: img.naturalWidth || 1, h: img.naturalHeight || 1 });
    };
    img.onerror = () => {
      setLoadError('Could not load this image for cropping.');
    };
    img.src = imageSrc;
  }, [open, imageSrc]);

  if (!open) return null;

  const baseScale = imgSize
    ? Math.max(frameW / imgSize.w, frameH / imgSize.h)
    : 1;
  const effectiveScale = baseScale * zoom;
  const drawnW = imgSize ? imgSize.w * effectiveScale : frameW;
  const drawnH = imgSize ? imgSize.h * effectiveScale : frameH;

  const clampOffsets = (nx: number, ny: number, nextZoom = zoom) => {
    if (!imgSize) return { x: 0, y: 0 };
    const s = baseScale * nextZoom;
    const dw = imgSize.w * s;
    const dh = imgSize.h * s;
    const maxPanX = Math.max(0, (dw - frameW) / 2);
    const maxPanY = Math.max(0, (dh - frameH) / 2);
    return {
      x: Math.max(-maxPanX, Math.min(maxPanX, nx)),
      y: Math.max(-maxPanY, Math.min(maxPanY, ny)),
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      startX: offsetX,
      startY: offsetY,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging || !dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    const clamped = clampOffsets(
      dragStartRef.current.startX + dx,
      dragStartRef.current.startY + dy
    );
    setOffsetX(clamped.x);
    setOffsetY(clamped.y);
  };

  const handlePointerUp = () => {
    setDragging(false);
    dragStartRef.current = null;
  };

  const handleZoomChange = (nextZoom: number) => {
    const z = Math.max(1, Math.min(3, nextZoom));
    setZoom(z);
    const clamped = clampOffsets(offsetX, offsetY, z);
    setOffsetX(clamped.x);
    setOffsetY(clamped.y);
  };

  const handleExport = () => {
    const img = imgRef.current;
    if (!img || !imgSize) return;
    setExporting(true);
    try {
      const canvas = document.createElement('canvas');
      canvas.width = exportW;
      canvas.height = exportH;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.fillStyle = '#0A101F';
      ctx.fillRect(0, 0, exportW, exportH);

      const ratio = exportW / frameW;
      const drawX = (frameW / 2 + offsetX - drawnW / 2) * ratio;
      const drawY = (frameH / 2 + offsetY - drawnH / 2) * ratio;
      ctx.drawImage(img, drawX, drawY, drawnW * ratio, drawnH * ratio);

      let out = canvas.toDataURL('image/webp', 0.86);
      if (out.length > 210000) {
        out = canvas.toDataURL('image/jpeg', 0.8);
      }
      if (out.length > 225000) {
        out = canvas.toDataURL('image/jpeg', 0.65);
      }
      onApply(out);
    } catch {
      setLoadError('Unable to export cropped image. Try uploading a local image file.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[80] bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
      onClick={onCancel}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-w-lg w-full rounded-3xl bg-white dark:bg-[#0A101F] border border-slate-200 dark:border-white/15 shadow-2xl overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-slate-200 dark:border-white/10 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold font-display text-slate-900 dark:text-white">
              {title || (isAvatar ? 'Crop Profile Picture' : 'Crop Banner Image')}
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Drag to reposition and use the slider to zoom
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-900 dark:hover:text-white"
            aria-label="Close cropper"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {loadError ? (
            <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-400 text-center">
              {loadError}
            </div>
          ) : (
            <>
              <div className="flex justify-center">
                <div
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerCancel={handlePointerUp}
                  style={{ width: frameW, height: frameH, maxWidth: '100%' }}
                  className={`relative overflow-hidden bg-slate-950 select-none touch-none border border-white/15 ${
                    isAvatar ? 'rounded-full' : 'rounded-2xl'
                  } ${dragging ? 'cursor-grabbing' : 'cursor-grab'}`}
                >
                  {imgSize && (
                    <img
                      src={imageSrc}
                      alt="Crop preview"
                      draggable={false}
                      style={{
                        width: drawnW,
                        height: drawnH,
                        maxWidth: 'none',
                        left: frameW / 2 + offsetX - drawnW / 2,
                        top: frameH / 2 + offsetY - drawnH / 2,
                      }}
                      className="absolute pointer-events-none select-none"
                    />
                  )}
                  <div
                    className={`absolute inset-0 pointer-events-none ring-2 ring-inset ring-sky-400/70 ${
                      isAvatar ? 'rounded-full' : 'rounded-2xl'
                    }`}
                  />
                </div>
              </div>

              <div className="flex items-center gap-3 px-2">
                <button
                  type="button"
                  onClick={() => handleZoomChange(zoom - 0.15)}
                  className="p-1.5 rounded-lg border border-slate-200 dark:border-white/15 text-slate-500 hover:text-sky-400"
                  aria-label="Zoom out"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <input
                  type="range"
                  min={1}
                  max={3}
                  step={0.05}
                  value={zoom}
                  onChange={(e) => handleZoomChange(Number(e.target.value))}
                  className="flex-1 accent-sky-500 cursor-pointer"
                />
                <button
                  type="button"
                  onClick={() => handleZoomChange(zoom + 0.15)}
                  className="p-1.5 rounded-lg border border-slate-200 dark:border-white/15 text-slate-500 hover:text-sky-400"
                  aria-label="Zoom in"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
                <span className="text-[11px] font-mono-nums text-slate-500 w-10 text-right">
                  {zoom.toFixed(1)}x
                </span>
              </div>
            </>
          )}

          <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-white/10">
            <button
              type="button"
              onClick={() => {
                setZoom(1);
                setOffsetX(0);
                setOffsetY(0);
              }}
              className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-white/15 text-xs font-medium text-slate-500 hover:text-slate-900 dark:hover:text-white flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Framing
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onCancel}
                className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-white/15 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={Boolean(loadError) || !imgSize || exporting}
                onClick={handleExport}
                className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-45 text-slate-950 text-xs font-semibold flex items-center gap-1.5"
              >
                {exporting ? <RotateCw className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                Apply Crop
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
