import React, { useMemo, useRef, useState } from 'react';
import {
  AlignCenter,
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  Download,
  ImagePlus,
  Layers,
  Palette,
  Plus,
  RotateCcw,
  Sliders,
  Sparkles,
  Square,
  Sticker,
  Trash2,
  Type,
  Undo2,
  X,
} from 'lucide-react';
import { useStudioStore } from '../../store/useStudioStore';
import { Project } from '../../types/studio';
import { readAndCompressImage } from '../../lib/imageUtils';

type AspectPreset = '1:1' | '4:5' | '9:16' | '16:9';

interface CanvaLayerBase {
  id: string;
  x: number; // percentage 0..100
  y: number; // percentage 0..100
  opacity: number; // 0..100
  rotation: number; // -45..45
}

interface CanvaTextLayer extends CanvaLayerBase {
  kind: 'text';
  text: string;
  fontSize: number;
  color: string;
  bgColor: string;
  fontFamily: string;
  bold: boolean;
  italic?: boolean;
}

interface CanvaShapeLayer extends CanvaLayerBase {
  kind: 'shape';
  shape: 'rect' | 'circle' | 'polaroid';
  width: number; // % of canvas width
  height: number; // % of canvas height
  color: string;
  radius: number;
}

interface CanvaImageLayer extends CanvaLayerBase {
  kind: 'image';
  url: string;
  width: number; // % of canvas width
  radius: number;
}

interface CanvaStickerLayer extends CanvaLayerBase {
  kind: 'sticker';
  label: string;
  color: string;
  bgColor: string;
  size: number;
}

type CanvaLayer = CanvaTextLayer | CanvaShapeLayer | CanvaImageLayer | CanvaStickerLayer;

const ASPECT_DIMS: Record<AspectPreset, { w: number; h: number; label: string }> = {
  '1:1': { w: 720, h: 720, label: '1:1 Square' },
  '4:5': { w: 720, h: 900, label: '4:5 Portrait' },
  '9:16': { w: 630, h: 1120, label: '9:16 Story' },
  '16:9': { w: 960, h: 540, label: '16:9 Banner' },
};

const STAGE_PREVIEW_DIMS: Record<AspectPreset, { w: number; h: number }> = {
  '1:1': { w: 320, h: 320 },
  '4:5': { w: 288, h: 360 },
  '9:16': { w: 234, h: 416 },
  '16:9': { w: 384, h: 216 },
};

const BG_PRESETS = [
  { label: 'Midnight Navy', value: 'linear-gradient(135deg, #0B132B 0%, #1C2541 60%, #0EA5E9 140%)' },
  { label: 'Sky Pastel', value: 'linear-gradient(135deg, #E0F2FE 0%, #BAE6FD 50%, #F8FAFC 100%)' },
  { label: 'Sunset Film', value: 'linear-gradient(135deg, #1E1B4B 0%, #9D174D 55%, #F59E0B 120%)' },
  { label: 'Paper Cream', value: '#FAF6EE' },
  { label: 'Deep Obsidian', value: '#090D16' },
];

const STICKER_PRESETS = [
  { label: '2:00 AM', color: '#FFFFFF', bgColor: '#0EA5E9' },
  { label: 'CONFIDENTIAL', color: '#FFFFFF', bgColor: '#E11D48' },
  { label: 'DRAFT', color: '#0F172A', bgColor: '#FACC15' },
  { label: '★', color: '#FACC15', bgColor: 'transparent' },
  { label: '♡', color: '#FB7185', bgColor: 'transparent' },
  { label: '📸', color: '#FFFFFF', bgColor: 'transparent' },
  { label: '✨', color: '#FFFFFF', bgColor: 'transparent' },
  { label: 'BREAKING', color: '#FFFFFF', bgColor: '#EF4444' },
];

const FILTER_PRESETS: Record<string, { b: number; c: number; s: number; g: number; label: string }> = {
  original: { b: 100, c: 100, s: 100, g: 0, label: 'Original' },
  film: { b: 96, c: 112, s: 82, g: 15, label: '35mm Film' },
  noir: { b: 98, c: 125, s: 0, g: 100, label: 'Noir B&W' },
  dreamy: { b: 108, c: 92, s: 118, g: 0, label: 'Dreamy' },
  moody: { b: 84, c: 118, s: 78, g: 10, label: 'Moody Night' },
};

const CANVA_FONTS: {
  id: string;
  label: string;
  group: string;
  stack: string;
  normalOnly?: boolean;
}[] = [
  { id: 'jakarta', label: 'Plus Jakarta Sans', group: 'Sans', stack: "'Plus Jakarta Sans', sans-serif" },
  { id: 'dm-sans', label: 'DM Sans', group: 'Sans', stack: "'DM Sans', sans-serif" },
  { id: 'outfit', label: 'Outfit', group: 'Sans', stack: "'Outfit', sans-serif" },
  { id: 'bricolage', label: 'Bricolage Grotesque', group: 'Display', stack: "'Bricolage Grotesque', sans-serif" },
  { id: 'bebas', label: 'Bebas Neue', group: 'Poster', stack: "'Bebas Neue', sans-serif", normalOnly: true },
  { id: 'anton', label: 'Anton', group: 'Poster', stack: "'Anton', sans-serif", normalOnly: true },
  { id: 'playfair', label: 'Playfair Display', group: 'Serif', stack: "'Playfair Display', Georgia, serif" },
  { id: 'cormorant', label: 'Cormorant Garamond', group: 'Serif', stack: "'Cormorant Garamond', Georgia, serif" },
  { id: 'lora', label: 'Lora', group: 'Serif', stack: "'Lora', Georgia, serif" },
  { id: 'cinzel', label: 'Cinzel', group: 'Serif', stack: "'Cinzel', Georgia, serif" },
  { id: 'caveat', label: 'Caveat', group: 'Script', stack: "'Caveat', cursive" },
  { id: 'pacifico', label: 'Pacifico', group: 'Script', stack: "'Pacifico', cursive", normalOnly: true },
  { id: 'dancing', label: 'Dancing Script', group: 'Script', stack: "'Dancing Script', cursive" },
  { id: 'patrick', label: 'Patrick Hand', group: 'Handwritten', stack: "'Patrick Hand', cursive", normalOnly: true },
  { id: 'special-elite', label: 'Special Elite', group: 'Typewriter', stack: "'Special Elite', monospace", normalOnly: true },
  { id: 'mono', label: 'JetBrains Mono', group: 'Mono', stack: "'JetBrains Mono', monospace" },
  { id: 'silkscreen', label: 'Silkscreen Pixel', group: 'Retro', stack: "'Silkscreen', monospace" },
  { id: 'fredoka', label: 'Fredoka Rounded', group: 'Cute', stack: "'Fredoka', sans-serif" },
];

const INITIAL_LAYERS: CanvaLayer[] = [
  {
    id: 'txt_intro',
    kind: 'text',
    x: 50,
    y: 50,
    opacity: 100,
    rotation: 0,
    text: 'some stories start\nafter midnight.',
    fontSize: 24,
    color: '#FFFFFF',
    bgColor: 'transparent',
    fontFamily: 'jakarta',
    bold: true,
  },
  {
    id: 'stk_time',
    kind: 'sticker',
    x: 50,
    y: 22,
    opacity: 95,
    rotation: -4,
    label: '2:00 AM',
    color: '#FFFFFF',
    bgColor: '#0EA5E9',
    size: 13,
  },
];

function resolveCanvaFontMeta(fontId: string) {
  if (fontId === 'serif') {
    return { stack: "'Playfair Display', Georgia, serif", normalOnly: false };
  }
  const match = CANVA_FONTS.find((f) => f.id === fontId);
  return match
    ? { stack: match.stack, normalOnly: Boolean(match.normalOnly) }
    : { stack: "'Plus Jakarta Sans', sans-serif", normalOnly: false };
}

function getFontWeight(fontId: string, bold: boolean): string {
  const { normalOnly } = resolveCanvaFontMeta(fontId);
  if (normalOnly) return '400';
  return bold ? '700' : '500';
}

function makeId(prefix: string) {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

export function MiniCanvaModal({ project }: { project: Project }) {
  const {
    isCanvaModalOpen,
    setCanvaModalOpen,
    selectedPanelIds,
    updatePanelPayload,
    addPanel,
    addAsset,
    assets,
    pushToast,
  } = useStudioStore();

  const [aspect, setAspect] = useState<AspectPreset>('1:1');
  const [bgStyle, setBgStyle] = useState(BG_PRESETS[0].value);
  const [bgImageUrl, setBgImageUrl] = useState('');
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [saturation, setSaturation] = useState(100);
  const [grayscale, setGrayscale] = useState(0);
  const [blurPx, setBlurPx] = useState(0);

  const [layers, setLayers] = useState<CanvaLayer[]>(INITIAL_LAYERS);
  const [history, setHistory] = useState<CanvaLayer[][]>([]);
  const [selectedLayerId, setSelectedLayerId] = useState<string | null>('txt_intro');
  const [activeToolTab, setActiveToolTab] = useState<'elements' | 'background' | 'filters' | 'layers'>('elements');
  const [rendering, setRendering] = useState(false);

  const stageRef = useRef<HTMLDivElement>(null);
  const bgUploadRef = useRef<HTMLInputElement>(null);
  const layerImgUploadRef = useRef<HTMLInputElement>(null);

  const selectedPanel = project.panels.find((p) => p.id === selectedPanelIds[0]);
  const selectedLayer = useMemo(
    () => layers.find((l) => l.id === selectedLayerId) || null,
    [layers, selectedLayerId]
  );

  if (!isCanvaModalOpen) return null;

  const stageDims = STAGE_PREVIEW_DIMS[aspect];

  const commitLayers = (next: CanvaLayer[], record = true) => {
    if (record) {
      setHistory((h) => [...h.slice(-15), layers]);
    }
    setLayers(next);
  };

  const undoLayerChange = () => {
    if (history.length === 0) return;
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setLayers(prev);
  };

  const resetCanvas = () => {
    setHistory((h) => [...h.slice(-15), layers]);
    setBgStyle(BG_PRESETS[0].value);
    setBgImageUrl('');
    setBrightness(100);
    setContrast(100);
    setSaturation(100);
    setGrayscale(0);
    setBlurPx(0);
    setLayers(INITIAL_LAYERS.map((l) => ({ ...l })));
    setSelectedLayerId('txt_intro');
    pushToast({ type: 'info', title: 'Mini Canva reset to starter layout' });
  };

  const updateSelectedLayer = (patch: Partial<CanvaLayer>, record = false) => {
    if (!selectedLayerId) return;
    commitLayers(
      layers.map((l) => (l.id === selectedLayerId ? ({ ...l, ...patch } as CanvaLayer) : l)),
      record
    );
  };

  const addTextLayer = () => {
    const id = makeId('txt');
    const next: CanvaTextLayer = {
      id,
      kind: 'text',
      x: 50,
      y: 55,
      opacity: 100,
      rotation: 0,
      text: 'Tap to edit text',
      fontSize: 22,
      color: '#FFFFFF',
      bgColor: 'transparent',
      fontFamily: 'jakarta',
      bold: true,
    };
    commitLayers([...layers, next]);
    setSelectedLayerId(id);
  };

  const addShapeLayer = (shape: CanvaShapeLayer['shape']) => {
    const id = makeId('shp');
    const next: CanvaShapeLayer = {
      id,
      kind: 'shape',
      shape,
      x: 50,
      y: 50,
      width: shape === 'polaroid' ? 76 : 44,
      height: shape === 'polaroid' ? 80 : 28,
      color: shape === 'polaroid' ? '#FFFFFF' : '#38BDF8',
      radius: shape === 'circle' ? 999 : shape === 'polaroid' ? 6 : 16,
      opacity: shape === 'polaroid' ? 95 : 85,
      rotation: 0,
    };
    commitLayers([...layers, next]);
    setSelectedLayerId(id);
  };

  const addStickerLayer = (preset: (typeof STICKER_PRESETS)[number]) => {
    const id = makeId('stk');
    const next: CanvaStickerLayer = {
      id,
      kind: 'sticker',
      x: 50,
      y: 50,
      opacity: 100,
      rotation: 0,
      label: preset.label,
      color: preset.color,
      bgColor: preset.bgColor,
      size: preset.bgColor === 'transparent' ? 34 : 14,
    };
    commitLayers([...layers, next]);
    setSelectedLayerId(id);
  };

  const addImageLayer = (url: string) => {
    const id = makeId('img');
    const next: CanvaImageLayer = {
      id,
      kind: 'image',
      x: 50,
      y: 50,
      width: 55,
      radius: 14,
      opacity: 100,
      rotation: 0,
      url,
    };
    commitLayers([...layers, next]);
    setSelectedLayerId(id);
  };

  const moveLayer = (dir: -1 | 1) => {
    if (!selectedLayerId) return;
    const idx = layers.findIndex((l) => l.id === selectedLayerId);
    const target = idx + dir;
    if (idx < 0 || target < 0 || target >= layers.length) return;
    const copy = [...layers];
    const [item] = copy.splice(idx, 1);
    copy.splice(target, 0, item);
    commitLayers(copy);
  };

  const duplicateLayer = () => {
    if (!selectedLayer) return;
    const clone: CanvaLayer = {
      ...selectedLayer,
      id: makeId('dup'),
      x: Math.min(90, selectedLayer.x + 5),
      y: Math.min(90, selectedLayer.y + 5),
    };
    commitLayers([...layers, clone]);
    setSelectedLayerId(clone.id);
  };

  const deleteLayer = () => {
    if (!selectedLayerId) return;
    commitLayers(layers.filter((l) => l.id !== selectedLayerId));
    setSelectedLayerId(null);
  };

  const startDragLayer = (e: React.PointerEvent, layer: CanvaLayer) => {
    e.stopPropagation();
    setSelectedLayerId(layer.id);
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;
    const startX = e.clientX;
    const startY = e.clientY;
    const origX = layer.x;
    const origY = layer.y;
    const preDragSnapshot = layers;
    let moved = false;

    const onMove = (ev: PointerEvent) => {
      const dxPct = ((ev.clientX - startX) / rect.width) * 100;
      const dyPct = ((ev.clientY - startY) / rect.height) * 100;
      const nx = Math.max(4, Math.min(96, Math.round((origX + dxPct) * 10) / 10));
      const ny = Math.max(4, Math.min(96, Math.round((origY + dyPct) * 10) / 10));
      if (nx !== origX || ny !== origY) {
        moved = true;
      }
      setLayers((prev) =>
        prev.map((l) => (l.id === layer.id ? ({ ...l, x: nx, y: ny } as CanvaLayer) : l))
      );
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      if (moved) {
        setHistory((h) => [...h.slice(-15), preDragSnapshot]);
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const loadHtmlImage = (src: string) =>
    new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      if (!src.startsWith('data:')) {
        img.crossOrigin = 'anonymous';
      }
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Image failed to load for rendering'));
      img.src = src;
    });

  const renderCompositeToDataUrl = async (): Promise<string> => {
    if (document.fonts) {
      await document.fonts.ready;
      await Promise.all([
        document.fonts.load("700 20px 'Plus Jakarta Sans', sans-serif").catch(() => undefined),
        ...layers
          .filter((l): l is CanvaTextLayer => l.kind === 'text')
          .map((l) => {
            const { stack } = resolveCanvaFontMeta(l.fontFamily);
            const weight = getFontWeight(l.fontFamily, l.bold);
            return document.fonts
              .load(`${l.italic ? 'italic ' : ''}${weight} 24px ${stack}`)
              .catch(() => undefined);
          }),
      ]);
    }

    const { w, h } = ASPECT_DIMS[aspect];
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D unavailable');

    // 1. Background fill / gradient
    if (bgStyle.startsWith('linear-gradient')) {
      const colors = bgStyle.match(/#[0-9A-Fa-f]{6}/g) || ['#0B132B', '#0EA5E9'];
      const grad = ctx.createLinearGradient(0, 0, w, h);
      colors.forEach((hex, idx) => {
        grad.addColorStop(idx / Math.max(1, colors.length - 1), hex);
      });
      ctx.fillStyle = grad;
    } else {
      ctx.fillStyle = bgStyle;
    }
    ctx.fillRect(0, 0, w, h);

    // 2. Background photo with CSS-equivalent filters
    if (bgImageUrl) {
      try {
        const bgImg = await loadHtmlImage(bgImageUrl);
        ctx.save();
        ctx.filter = `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturation}%) grayscale(${grayscale}%) blur(${blurPx}px)`;
        const scale = Math.max(w / bgImg.width, h / bgImg.height);
        const dw = bgImg.width * scale;
        const dh = bgImg.height * scale;
        ctx.drawImage(bgImg, (w - dw) / 2, (h - dh) / 2, dw, dh);
        ctx.restore();
      } catch {
        // Keep solid/gradient fallback if external image blocks CORS
      }
    }

    // 3. Draw layers in z-order using deterministic stage width for 1:1 scaling match
    const ratio = w / stageDims.w;

    for (const layer of layers) {
      ctx.save();
      ctx.globalAlpha = layer.opacity / 100;
      const cx = (layer.x / 100) * w;
      const cy = (layer.y / 100) * h;
      ctx.translate(cx, cy);
      ctx.rotate((layer.rotation * Math.PI) / 180);

      if (layer.kind === 'shape') {
        const sw = (layer.width / 100) * w;
        const sh = (layer.height / 100) * h;
        ctx.fillStyle = layer.color;
        if (layer.shape === 'circle') {
          ctx.beginPath();
          ctx.ellipse(0, 0, sw / 2, sh / 2, 0, 0, Math.PI * 2);
          ctx.fill();
        } else if (layer.shape === 'polaroid') {
          ctx.strokeStyle = layer.color;
          ctx.lineWidth = Math.max(12, Math.round(w * 0.032));
          ctx.strokeRect(-sw / 2, -sh / 2, sw, sh);
          ctx.fillStyle = layer.color;
          ctx.fillRect(-sw / 2, sh / 2 - sw * 0.16, sw, sw * 0.16);
        } else {
          ctx.beginPath();
          ctx.roundRect(-sw / 2, -sh / 2, sw, sh, layer.radius * ratio);
          ctx.fill();
        }
      } else if (layer.kind === 'image') {
        try {
          const img = await loadHtmlImage(layer.url);
          const iw = (layer.width / 100) * w;
          const ih = (img.height / img.width) * iw;
          ctx.beginPath();
          ctx.roundRect(-iw / 2, -ih / 2, iw, ih, layer.radius * ratio);
          ctx.clip();
          ctx.drawImage(img, -iw / 2, -ih / 2, iw, ih);
        } catch {
          // Ignore unrenderable image layer
        }
      } else if (layer.kind === 'sticker') {
        const fs = layer.size * ratio;
        ctx.font = `700 ${fs}px 'Plus Jakarta Sans', sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        if (layer.bgColor !== 'transparent') {
          const metrics = ctx.measureText(layer.label);
          const pw = metrics.width + 22 * ratio;
          const ph = fs + 14 * ratio;
          ctx.fillStyle = layer.bgColor;
          ctx.beginPath();
          ctx.roundRect(-pw / 2, -ph / 2, pw, ph, 8 * ratio);
          ctx.fill();
        }
        ctx.fillStyle = layer.color;
        ctx.fillText(layer.label, 0, 0);
      } else if (layer.kind === 'text') {
        const fs = layer.fontSize * ratio;
        const { stack } = resolveCanvaFontMeta(layer.fontFamily);
        const weight = getFontWeight(layer.fontFamily, layer.bold);
        ctx.font = `${layer.italic ? 'italic ' : ''}${weight} ${fs}px ${stack}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const lines = layer.text.split('\n');
        const lineH = fs * 1.25;
        const totalH = lines.length * lineH;

        if (layer.bgColor !== 'transparent') {
          const maxW = Math.max(...lines.map((ln) => ctx.measureText(ln).width));
          ctx.fillStyle = layer.bgColor;
          ctx.beginPath();
          ctx.roundRect(
            -maxW / 2 - 14 * ratio,
            -totalH / 2 - 8 * ratio,
            maxW + 28 * ratio,
            totalH + 16 * ratio,
            10 * ratio
          );
          ctx.fill();
        }
        ctx.fillStyle = layer.color;
        lines.forEach((ln, i) => {
          const ly = -totalH / 2 + lineH * (i + 0.5);
          ctx.fillText(ln, 0, ly);
        });
      }

      ctx.restore();
    }

    // Keep encoded payload safely within Firestore's 250KB asset ceiling
    let dataUrl = canvas.toDataURL('image/webp', 0.88);
    if (dataUrl.length > 220000) {
      dataUrl = canvas.toDataURL('image/webp', 0.72);
    }
    if (dataUrl.length > 220000) {
      dataUrl = canvas.toDataURL('image/webp', 0.55);
    }
    return dataUrl;
  };

  const handleAction = async (mode: 'download' | 'asset' | 'apply-panel' | 'new-panel') => {
    setRendering(true);
    try {
      const dataUrl = await renderCompositeToDataUrl();
      if (mode === 'download') {
        const a = document.createElement('a');
        a.href = dataUrl;
        a.download = `auverse-canva-${Date.now()}.webp`;
        a.click();
        pushToast({ type: 'success', title: 'Downloaded Mini Canva graphic' });
        return;
      }
      if (mode === 'asset') {
        addAsset({
          name: `Canva_${new Date().toLocaleTimeString().replace(/:/g, '')}.webp`,
          kind: 'image',
          mimeType: 'image/webp',
          url: dataUrl,
          folder: 'Mini Canva',
          tags: ['canva'],
          isFavorite: true,
          sizeBytes: dataUrl.length,
        });
        pushToast({ type: 'success', title: 'Saved graphic to Assets' });
        return;
      }
      if (mode === 'apply-panel' && selectedPanel) {
        if (selectedPanel.category === 'post') {
          updatePanelPayload(selectedPanel.id, { postMediaUrl: dataUrl });
        } else if (
          selectedPanel.category === 'story' ||
          selectedPanel.category === 'live' ||
          selectedPanel.skin === 'canva-card'
        ) {
          updatePanelPayload(selectedPanel.id, { storyMediaUrl: dataUrl });
        } else if (selectedPanel.category === 'chat') {
          updatePanelPayload(selectedPanel.id, {
            messages: [
              ...selectedPanel.payload.messages,
              {
                id: makeId('m'),
                senderId: selectedPanel.payload.povCharacterId || project.characters[0]?.id || '',
                text: '',
                type: 'image',
                mediaUrl: dataUrl,
              },
            ],
          });
        } else {
          updatePanelPayload(selectedPanel.id, { postMediaUrl: dataUrl, storyMediaUrl: dataUrl });
        }
        pushToast({ type: 'success', title: 'Applied Mini Canva graphic to panel' });
        setCanvaModalOpen(false);
        return;
      }
      const newId = addPanel('narration', 'canva-card');
      if (newId) {
        updatePanelPayload(newId, { storyMediaUrl: dataUrl, noteTitle: 'Mini Canva Design', noteBody: '' });
      }
      pushToast({ type: 'success', title: 'Inserted Mini Canva panel onto canvas' });
      setCanvaModalOpen(false);
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Failed to render graphic',
        message: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setRendering(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-2 sm:p-4"
      onClick={() => setCanvaModalOpen(false)}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-w-5xl w-full h-[94vh] lg:h-[88vh] rounded-[24px] bg-white dark:bg-[#0A101F] border border-slate-200 dark:border-white/15 shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Top Bar */}
        <div className="px-4 sm:px-5 py-3 border-b border-slate-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-sky-500/15 text-sky-400 flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold font-display">Mini Canva Studio</h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 hidden sm:block">
                Design photos, Polaroids, posters, and story graphics with filters & layers
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <button
              disabled={history.length === 0}
              onClick={undoLayerChange}
              className="px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-white/10 text-xs flex items-center gap-1 disabled:opacity-35 hover:border-sky-400"
            >
              <Undo2 className="w-3.5 h-3.5" /> Undo
            </button>
            <button
              onClick={resetCanvas}
              className="px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-white/10 text-xs flex items-center gap-1 hover:border-sky-400"
              title="Reset layers & filters"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset
            </button>
            <button
              disabled={rendering}
              onClick={() => handleAction('download')}
              className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-semibold flex items-center gap-1.5 hover:border-sky-400"
            >
              <Download className="w-3.5 h-3.5" /> Download
            </button>
            <button
              disabled={rendering}
              onClick={() => handleAction('asset')}
              className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-semibold hover:border-sky-400"
            >
              Save Asset
            </button>
            {selectedPanel && (
              <button
                disabled={rendering}
                onClick={() => handleAction('apply-panel')}
                className="px-3 py-1.5 rounded-xl bg-sky-500/20 text-sky-400 text-xs font-semibold flex items-center gap-1 hover:bg-sky-500/30"
              >
                <Check className="w-3.5 h-3.5" /> Apply to Panel
              </button>
            )}
            <button
              disabled={rendering}
              onClick={() => handleAction('new-panel')}
              className="px-3.5 py-1.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-semibold"
            >
              {rendering ? 'Rendering...' : '+ Insert on Canvas'}
            </button>
            <button
              onClick={() => setCanvaModalOpen(false)}
              className="p-1.5 rounded-xl text-slate-400 hover:text-slate-900 dark:hover:text-white"
              aria-label="Close Mini Canva"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Main 3-Pane Mini Canva Workspace */}
        <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-y-auto lg:overflow-hidden">
          {/* Left Tools Rail */}
          <div className="w-full lg:w-72 border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-white/10 flex flex-col min-h-0 max-h-72 lg:max-h-none shrink-0">
            <div className="grid grid-cols-4 border-b border-slate-200 dark:border-white/10 p-1.5 gap-1 shrink-0">
              {(
                [
                  ['elements', 'Add', <Plus key="p" className="w-3.5 h-3.5" />],
                  ['background', 'Backdrop', <Palette key="b" className="w-3.5 h-3.5" />],
                  ['filters', 'Filters', <Sliders key="f" className="w-3.5 h-3.5" />],
                  ['layers', 'Layers', <Layers key="l" className="w-3.5 h-3.5" />],
                ] as [typeof activeToolTab, string, React.ReactNode][]
              ).map(([id, label, icon]) => (
                <button
                  key={id}
                  onClick={() => setActiveToolTab(id)}
                  className={`py-2 rounded-xl flex flex-col items-center gap-1 text-[10px] font-semibold ${
                    activeToolTab === id
                      ? 'bg-sky-500/15 text-sky-400'
                      : 'text-slate-400 hover:bg-white/5'
                  }`}
                >
                  {icon}
                  <span>{label}</span>
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto p-3.5 space-y-4 text-xs">
              <input
                ref={bgUploadRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const url = await readAndCompressImage(file, { maxDimension: 1200, quality: 0.86 });
                  setBgImageUrl(url);
                  e.target.value = '';
                }}
              />
              <input
                ref={layerImgUploadRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const url = await readAndCompressImage(file, { maxDimension: 960, quality: 0.85 });
                  addImageLayer(url);
                  e.target.value = '';
                }}
              />

              {activeToolTab === 'elements' && (
                <>
                  <div>
                    <span className="block font-semibold text-slate-400 mb-1.5">Canvas Ratio</span>
                    <div className="grid grid-cols-2 gap-1.5">
                      {(Object.keys(ASPECT_DIMS) as AspectPreset[]).map((key) => (
                        <button
                          key={key}
                          onClick={() => setAspect(key)}
                          className={`py-1.5 rounded-lg border font-medium ${
                            aspect === key
                              ? 'border-sky-400 bg-sky-500/15 text-sky-400'
                              : 'border-slate-200 dark:border-white/10'
                          }`}
                        >
                          {ASPECT_DIMS[key].label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <span className="block font-semibold text-slate-400">Insert Layer</span>
                    <button
                      onClick={addTextLayer}
                      className="w-full py-2 rounded-xl bg-sky-500/15 text-sky-400 font-semibold flex items-center justify-center gap-1.5 hover:bg-sky-500/25"
                    >
                      <Type className="w-3.5 h-3.5" /> Add Text Block
                    </button>
                    <button
                      onClick={() => layerImgUploadRef.current?.click()}
                      className="w-full py-2 rounded-xl border border-slate-200 dark:border-white/15 font-semibold flex items-center justify-center gap-1.5 hover:border-sky-400"
                    >
                      <ImagePlus className="w-3.5 h-3.5" /> Add Photo Layer
                    </button>
                    <div className="grid grid-cols-3 gap-1.5">
                      <button
                        onClick={() => addShapeLayer('rect')}
                        className="py-1.5 rounded-lg border border-slate-200 dark:border-white/10 flex items-center justify-center gap-1 hover:border-sky-400"
                      >
                        <Square className="w-3 h-3" /> Box
                      </button>
                      <button
                        onClick={() => addShapeLayer('circle')}
                        className="py-1.5 rounded-lg border border-slate-200 dark:border-white/10 hover:border-sky-400"
                      >
                        ● Circle
                      </button>
                      <button
                        onClick={() => addShapeLayer('polaroid')}
                        className="py-1.5 rounded-lg border border-slate-200 dark:border-white/10 hover:border-sky-400"
                      >
                        Polaroid
                      </button>
                    </div>
                  </div>

                  <div>
                    <span className="block font-semibold text-slate-400 mb-1.5 flex items-center gap-1">
                      <Sticker className="w-3.5 h-3.5" /> AU Stamps & Stickers
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {STICKER_PRESETS.map((st) => (
                        <button
                          key={st.label}
                          onClick={() => addStickerLayer(st)}
                          className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-white/5 hover:border-sky-400 font-semibold text-[11px]"
                        >
                          {st.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {assets.length > 0 && (
                    <div>
                      <span className="block font-semibold text-slate-400 mb-1.5">
                        Add Photo from Project Assets
                      </span>
                      <div className="grid grid-cols-3 gap-1.5">
                        {assets.slice(0, 6).map((a) => (
                          <button
                            key={a.id}
                            onClick={() => addImageLayer(a.url)}
                            className="aspect-square rounded-lg overflow-hidden border border-white/10 hover:border-sky-400"
                          >
                            <img
                              src={a.url}
                              alt={a.name}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}

              {activeToolTab === 'background' && (
                <>
                  <div>
                    <span className="block font-semibold text-slate-400 mb-1.5">
                      Background Presets
                    </span>
                    <div className="space-y-1.5">
                      {BG_PRESETS.map((bg) => (
                        <button
                          key={bg.label}
                          onClick={() => setBgStyle(bg.value)}
                          className="w-full p-2 rounded-xl border border-slate-200 dark:border-white/10 flex items-center gap-2.5 hover:border-sky-400"
                        >
                          <span
                            className="w-6 h-6 rounded-lg border border-white/20 shrink-0"
                            style={{ background: bg.value }}
                          />
                          <span className="font-medium">{bg.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-400">Custom Color</span>
                    <input
                      type="color"
                      value={bgStyle.startsWith('#') ? bgStyle : '#0B132B'}
                      onChange={(e) => setBgStyle(e.target.value)}
                      className="w-8 h-7 rounded cursor-pointer bg-transparent"
                    />
                  </div>

                  <div className="space-y-2 pt-2 border-t border-white/10">
                    <span className="block font-semibold text-slate-400">Background Photo</span>
                    <button
                      onClick={() => bgUploadRef.current?.click()}
                      className="w-full py-2 rounded-xl bg-sky-500/15 text-sky-400 font-semibold hover:bg-sky-500/25"
                    >
                      Upload Photo Backdrop
                    </button>
                    {bgImageUrl && (
                      <button
                        onClick={() => setBgImageUrl('')}
                        className="w-full py-1.5 rounded-xl border border-rose-500/30 text-rose-400 text-[11px]"
                      >
                        Remove Photo Backdrop
                      </button>
                    )}
                    {assets.length > 0 && (
                      <div className="grid grid-cols-3 gap-1.5 pt-1">
                        {assets.slice(0, 6).map((a) => (
                          <button
                            key={a.id}
                            onClick={() => setBgImageUrl(a.url)}
                            className="aspect-square rounded-lg overflow-hidden border border-white/10 hover:border-sky-400"
                          >
                            <img
                              src={a.url}
                              alt={a.name}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}

              {activeToolTab === 'filters' && (
                <div className="space-y-3">
                  <div>
                    <span className="block font-semibold text-slate-400 mb-1.5">
                      Photo Filter Presets
                    </span>
                    <div className="grid grid-cols-2 gap-1.5">
                      {Object.entries(FILTER_PRESETS).map(([key, fp]) => (
                        <button
                          key={key}
                          onClick={() => {
                            setBrightness(fp.b);
                            setContrast(fp.c);
                            setSaturation(fp.s);
                            setGrayscale(fp.g);
                          }}
                          className="py-1.5 px-2 rounded-lg border border-slate-200 dark:border-white/10 hover:border-sky-400 font-medium"
                        >
                          {fp.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  {[
                    ['Brightness', brightness, setBrightness, 40, 160, '%'],
                    ['Contrast', contrast, setContrast, 50, 160, '%'],
                    ['Saturation', saturation, setSaturation, 0, 180, '%'],
                    ['Grayscale', grayscale, setGrayscale, 0, 100, '%'],
                    ['Backdrop Blur', blurPx, setBlurPx, 0, 16, 'px'],
                  ].map(([label, val, setter, min, max, unit]) => (
                    <div key={String(label)}>
                      <div className="flex justify-between mb-1">
                        <span className="text-slate-400">{String(label)}</span>
                        <span className="font-mono-nums">
                          {Number(val)}
                          {String(unit)}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={Number(min)}
                        max={Number(max)}
                        value={Number(val)}
                        onChange={(e) => (setter as (n: number) => void)(Number(e.target.value))}
                        className="w-full accent-sky-500"
                      />
                    </div>
                  ))}
                </div>
              )}

              {activeToolTab === 'layers' && (
                <div className="space-y-1.5">
                  {layers
                    .slice()
                    .reverse()
                    .map((l) => (
                      <button
                        key={l.id}
                        onClick={() => setSelectedLayerId(l.id)}
                        className={`w-full px-3 py-2 rounded-xl border text-left flex items-center justify-between ${
                          selectedLayerId === l.id
                            ? 'border-sky-400 bg-sky-500/15 text-sky-400'
                            : 'border-slate-200 dark:border-white/10'
                        }`}
                      >
                        <span className="font-medium truncate">
                          {l.kind === 'text'
                            ? l.text
                            : l.kind === 'sticker'
                              ? l.label
                              : l.kind === 'shape'
                                ? `Shape (${l.shape})`
                                : 'Photo layer'}
                        </span>
                        <span className="text-[10px] opacity-60 uppercase">{l.kind}</span>
                      </button>
                    ))}
                </div>
              )}
            </div>
          </div>

          {/* Center Interactive Stage */}
          <div
            className="flex-1 min-h-[300px] bg-slate-100 dark:bg-[#050811] flex items-center justify-center p-4 sm:p-6 overflow-auto"
            onClick={() => setSelectedLayerId(null)}
          >
            <div
              ref={stageRef}
              className="relative overflow-hidden shadow-2xl rounded-xl select-none shrink-0"
              style={{
                width: `${stageDims.w}px`,
                height: `${stageDims.h}px`,
                background: bgStyle,
              }}
            >
              {bgImageUrl && (
                <img
                  src={bgImageUrl}
                  alt="Backdrop"
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 w-full h-full object-cover pointer-events-none"
                  style={{
                    filter: `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturation}%) grayscale(${grayscale}%) blur(${blurPx}px)`,
                  }}
                />
              )}

              {layers.map((layer) => {
                const isSel = selectedLayerId === layer.id;
                const commonStyle: React.CSSProperties = {
                  left: `${layer.x}%`,
                  top: `${layer.y}%`,
                  opacity: layer.opacity / 100,
                  transform: `translate(-50%, -50%) rotate(${layer.rotation}deg)`,
                };

                return (
                  <div
                    key={layer.id}
                    onPointerDown={(e) => startDragLayer(e, layer)}
                    onClick={(e) => e.stopPropagation()}
                    style={commonStyle}
                    className={`absolute cursor-move touch-none ${
                      isSel ? 'ring-2 ring-sky-400 ring-offset-2 ring-offset-transparent' : ''
                    }`}
                  >
                    {layer.kind === 'shape' && (
                      <div
                        style={{
                          width: `${(layer.width / 100) * stageDims.w}px`,
                          height: `${(layer.height / 100) * stageDims.h}px`,
                          backgroundColor: layer.shape === 'polaroid' ? 'transparent' : layer.color,
                          border: layer.shape === 'polaroid' ? `12px solid ${layer.color}` : undefined,
                          borderBottomWidth: layer.shape === 'polaroid' ? '44px' : undefined,
                          borderRadius: layer.radius,
                        }}
                      />
                    )}
                    {layer.kind === 'image' && (
                      <img
                        src={layer.url}
                        alt="Layer"
                        referrerPolicy="no-referrer"
                        draggable={false}
                        style={{
                          width: `${(layer.width / 100) * stageDims.w}px`,
                          borderRadius: layer.radius,
                        }}
                        className="block pointer-events-none"
                      />
                    )}
                    {layer.kind === 'sticker' && (
                      <span
                        style={{
                          color: layer.color,
                          backgroundColor: layer.bgColor,
                          fontSize: layer.size,
                        }}
                        className={`font-bold whitespace-nowrap inline-block ${
                          layer.bgColor === 'transparent' ? '' : 'px-3 py-1 rounded-lg shadow-lg'
                        }`}
                      >
                        {layer.label}
                      </span>
                    )}
                    {layer.kind === 'text' && (
                      <div
                        style={{
                          color: layer.color,
                          backgroundColor: layer.bgColor,
                          fontSize: layer.fontSize,
                          fontFamily: resolveCanvaFontMeta(layer.fontFamily).stack,
                          fontWeight: getFontWeight(layer.fontFamily, layer.bold),
                          fontStyle: layer.italic ? 'italic' : 'normal',
                        }}
                        className="text-center whitespace-pre-wrap leading-tight px-2.5 py-1 rounded-lg"
                      >
                        {layer.text}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Selected Layer Inspector */}
          <div className="w-full lg:w-72 border-t lg:border-t-0 lg:border-l border-slate-200 dark:border-white/10 p-3.5 overflow-y-auto max-h-72 lg:max-h-none shrink-0 space-y-3 text-xs">
            <div className="font-semibold text-slate-400 uppercase tracking-wide text-[10.5px]">
              Layer Inspector
            </div>
            {!selectedLayer ? (
              <p className="text-slate-400 py-8 text-center">
                Click any text, photo, shape, or sticker on the stage to edit or drag it.
              </p>
            ) : (
              <div className="space-y-3">
                <div className="grid grid-cols-4 gap-1">
                  <button
                    onClick={() => moveLayer(1)}
                    className="p-1.5 rounded-lg border border-slate-200 dark:border-white/10 flex justify-center hover:border-sky-400"
                    title="Bring Forward"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => moveLayer(-1)}
                    className="p-1.5 rounded-lg border border-slate-200 dark:border-white/10 flex justify-center hover:border-sky-400"
                    title="Send Backward"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => updateSelectedLayer({ x: 50, y: 50 }, true)}
                    className="p-1.5 rounded-lg border border-slate-200 dark:border-white/10 flex justify-center hover:border-sky-400"
                    title="Center on canvas"
                  >
                    <AlignCenter className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={duplicateLayer}
                    className="p-1.5 rounded-lg border border-slate-200 dark:border-white/10 flex justify-center hover:border-sky-400"
                    title="Duplicate layer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                </div>

                {selectedLayer.kind === 'text' && (
                  <>
                    <textarea
                      value={selectedLayer.text}
                      onChange={(e) => updateSelectedLayer({ text: e.target.value })}
                      rows={3}
                      className="w-full px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 outline-none resize-none"
                    />
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        onClick={() => updateSelectedLayer({ bold: !selectedLayer.bold })}
                        className={`py-1.5 rounded-lg border font-bold ${
                          selectedLayer.bold
                            ? 'border-sky-400 bg-sky-500/15 text-sky-400'
                            : 'border-slate-200 dark:border-white/10'
                        }`}
                      >
                        Bold
                      </button>
                      <button
                        onClick={() => updateSelectedLayer({ italic: !selectedLayer.italic })}
                        className={`py-1.5 rounded-lg border italic ${
                          selectedLayer.italic
                            ? 'border-sky-400 bg-sky-500/15 text-sky-400'
                            : 'border-slate-200 dark:border-white/10'
                        }`}
                      >
                        Italic
                      </button>
                    </div>
                    <div>
                      <span className="block text-[11px] font-semibold text-slate-400 mb-1.5">
                        Font Library ({CANVA_FONTS.length})
                      </span>
                      <div className="max-h-44 overflow-y-auto space-y-1 pr-1">
                        {CANVA_FONTS.map((font) => {
                          const isCurrent = selectedLayer.fontFamily === font.id;
                          return (
                            <button
                              key={font.id}
                              onClick={() => updateSelectedLayer({ fontFamily: font.id }, true)}
                              className={`w-full px-2.5 py-1.5 rounded-lg border text-left flex items-center justify-between transition-colors ${
                                isCurrent
                                  ? 'border-sky-400 bg-sky-500/15 text-sky-400'
                                  : 'border-slate-200 dark:border-white/10 hover:border-white/25'
                              }`}
                            >
                              <span className="text-sm truncate" style={{ fontFamily: font.stack }}>
                                {font.label}
                              </span>
                              <span className="text-[10px] opacity-60 shrink-0 ml-2">
                                {font.group}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between mb-1">
                        <span>Font Size</span>
                        <span className="font-mono-nums">{selectedLayer.fontSize}px</span>
                      </div>
                      <input
                        type="range"
                        min={12}
                        max={64}
                        value={selectedLayer.fontSize}
                        onChange={(e) =>
                          updateSelectedLayer({ fontSize: Number(e.target.value) })
                        }
                        className="w-full accent-sky-500"
                      />
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Text Color</span>
                      <input
                        type="color"
                        value={selectedLayer.color}
                        onChange={(e) => updateSelectedLayer({ color: e.target.value })}
                        className="w-7 h-6 rounded bg-transparent cursor-pointer"
                      />
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Highlight Box</span>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="color"
                          value={
                            selectedLayer.bgColor === 'transparent'
                              ? '#0F172A'
                              : selectedLayer.bgColor
                          }
                          onChange={(e) => updateSelectedLayer({ bgColor: e.target.value })}
                          className="w-7 h-6 rounded bg-transparent cursor-pointer"
                        />
                        <button
                          onClick={() => updateSelectedLayer({ bgColor: 'transparent' })}
                          className="text-slate-400 hover:text-white"
                        >
                          None
                        </button>
                      </div>
                    </div>
                  </>
                )}

                {selectedLayer.kind === 'sticker' && (
                  <>
                    <input
                      value={selectedLayer.label}
                      onChange={(e) => updateSelectedLayer({ label: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                    />
                    <div>
                      <div className="flex justify-between mb-1">
                        <span>Size</span>
                        <span className="font-mono-nums">{selectedLayer.size}px</span>
                      </div>
                      <input
                        type="range"
                        min={10}
                        max={60}
                        value={selectedLayer.size}
                        onChange={(e) => updateSelectedLayer({ size: Number(e.target.value) })}
                        className="w-full accent-sky-500"
                      />
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Sticker Color</span>
                      <input
                        type="color"
                        value={selectedLayer.color}
                        onChange={(e) => updateSelectedLayer({ color: e.target.value })}
                        className="w-7 h-6 rounded bg-transparent cursor-pointer"
                      />
                    </div>
                  </>
                )}

                {(selectedLayer.kind === 'shape' || selectedLayer.kind === 'image') && (
                  <>
                    <div>
                      <div className="flex justify-between mb-1">
                        <span>Width</span>
                        <span className="font-mono-nums">{selectedLayer.width}%</span>
                      </div>
                      <input
                        type="range"
                        min={15}
                        max={95}
                        value={selectedLayer.width}
                        onChange={(e) => updateSelectedLayer({ width: Number(e.target.value) })}
                        className="w-full accent-sky-500"
                      />
                    </div>
                    {selectedLayer.kind === 'shape' && (
                      <>
                        <div>
                          <div className="flex justify-between mb-1">
                            <span>Height</span>
                            <span className="font-mono-nums">{selectedLayer.height}%</span>
                          </div>
                          <input
                            type="range"
                            min={5}
                            max={95}
                            value={selectedLayer.height}
                            onChange={(e) =>
                              updateSelectedLayer({ height: Number(e.target.value) })
                            }
                            className="w-full accent-sky-500"
                          />
                        </div>
                        <div className="flex items-center justify-between">
                          <span>Fill / Frame Color</span>
                          <input
                            type="color"
                            value={selectedLayer.color}
                            onChange={(e) => updateSelectedLayer({ color: e.target.value })}
                            className="w-7 h-6 rounded bg-transparent cursor-pointer"
                          />
                        </div>
                      </>
                    )}
                    <div>
                      <div className="flex justify-between mb-1">
                        <span>Corner Radius</span>
                        <span className="font-mono-nums">{selectedLayer.radius}px</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={60}
                        value={selectedLayer.radius}
                        onChange={(e) => updateSelectedLayer({ radius: Number(e.target.value) })}
                        className="w-full accent-sky-500"
                      />
                    </div>
                  </>
                )}

                {/* Common Opacity & Rotation */}
                <div>
                  <div className="flex justify-between mb-1">
                    <span>Opacity</span>
                    <span className="font-mono-nums">{selectedLayer.opacity}%</span>
                  </div>
                  <input
                    type="range"
                    min={10}
                    max={100}
                    value={selectedLayer.opacity}
                    onChange={(e) => updateSelectedLayer({ opacity: Number(e.target.value) })}
                    className="w-full accent-sky-500"
                  />
                </div>
                <div>
                  <div className="flex justify-between mb-1">
                    <span>Rotation</span>
                    <span className="font-mono-nums">{selectedLayer.rotation}°</span>
                  </div>
                  <input
                    type="range"
                    min={-45}
                    max={45}
                    value={selectedLayer.rotation}
                    onChange={(e) => updateSelectedLayer({ rotation: Number(e.target.value) })}
                    className="w-full accent-sky-500"
                  />
                </div>

                <button
                  onClick={deleteLayer}
                  className="w-full py-2 rounded-xl border border-rose-500/30 text-rose-400 font-semibold flex items-center justify-center gap-1.5 hover:bg-rose-500/10"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Delete Layer
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
