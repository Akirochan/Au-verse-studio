import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignHorizontalJustifyCenter,
  AlignHorizontalJustifyEnd,
  AlignHorizontalJustifyStart,
  AlignLeft,
  AlignRight,
  AlignVerticalJustifyCenter,
  AlignVerticalJustifyEnd,
  AlignVerticalJustifyStart,
  ArrowDown,
  ArrowUp,
  Check,
  ChevronsDown,
  ChevronsUp,
  Copy,
  Download,
  Eye,
  EyeOff,
  FlipHorizontal2,
  ImagePlus,
  Layers,
  LayoutTemplate,
  Lock,
  Minus,
  Palette,
  Plus,
  Redo2,
  RotateCcw,
  RotateCw,
  Search,
  Sliders,
  Sparkles,
  Square,
  Sticker,
  Trash2,
  Type,
  Undo2,
  Unlock,
  Upload,
  X,
} from 'lucide-react';
import { useStudioStore } from '../../store/useStudioStore';
import { Project } from '../../types/studio';
import { readAndCompressImage } from '../../lib/imageUtils';

type AspectPreset = '1:1' | '4:5' | '9:16' | '16:9';
type ToolTab = 'templates' | 'text' | 'elements' | 'uploads' | 'background' | 'filters' | 'layers';

interface CanvaLayerBase {
  id: string;
  x: number; // percentage 0..100
  y: number; // percentage 0..100
  opacity: number; // 0..100
  rotation: number; // -180..180
  locked?: boolean;
  hidden?: boolean;
  flipX?: boolean;
  shadow?: boolean;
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
  uppercase?: boolean;
  align?: 'left' | 'center' | 'right';
  lineHeight?: number;
  letterSpacing?: number;
}

interface CanvaShapeLayer extends CanvaLayerBase {
  kind: 'shape';
  shape: 'rect' | 'circle' | 'pill' | 'polaroid' | 'glass' | 'divider';
  width: number; // % of canvas width
  height: number; // % of canvas height
  color: string;
  borderColor?: string;
  borderWidth?: number;
  radius: number;
}

interface CanvaImageLayer extends CanvaLayerBase {
  kind: 'image';
  url: string;
  width: number; // % of canvas width
  radius: number;
  borderColor?: string;
  borderWidth?: number;
}

interface CanvaStickerLayer extends CanvaLayerBase {
  kind: 'sticker';
  label: string;
  color: string;
  bgColor: string;
  size: number;
}

type CanvaLayer = CanvaTextLayer | CanvaShapeLayer | CanvaImageLayer | CanvaStickerLayer;

interface CanvaSnapshot {
  layers: CanvaLayer[];
  bgStyle: string;
  bgImageUrl: string;
  aspect: AspectPreset;
}

interface CanvaTemplateDef {
  id: string;
  name: string;
  subtitle: string;
  aspect: AspectPreset;
  bgStyle: string;
  layers: CanvaLayer[];
}

const ASPECT_DIMS: Record<AspectPreset, { w: number; h: number; label: string }> = {
  '1:1': { w: 720, h: 720, label: '1:1 Square' },
  '4:5': { w: 720, h: 900, label: '4:5 Portrait' },
  '9:16': { w: 630, h: 1120, label: '9:16 Story' },
  '16:9': { w: 960, h: 540, label: '16:9 Banner' },
};

const STAGE_PREVIEW_DIMS: Record<AspectPreset, { w: number; h: number }> = {
  '1:1': { w: 340, h: 340 },
  '4:5': { w: 300, h: 375 },
  '9:16': { w: 236, h: 420 },
  '16:9': { w: 400, h: 225 },
};

const BG_PRESETS = [
  { label: 'Midnight Navy', value: 'linear-gradient(135deg, #0B132B 0%, #1C2541 60%, #0EA5E9 140%)' },
  { label: 'Sky Pastel', value: 'linear-gradient(135deg, #E0F2FE 0%, #BAE6FD 50%, #F8FAFC 100%)' },
  { label: 'Sunset Film', value: 'linear-gradient(135deg, #1E1B4B 0%, #9D174D 55%, #F59E0B 120%)' },
  { label: 'Aurora Mint', value: 'linear-gradient(135deg, #042F2E 0%, #0F766E 50%, #38BDF8 120%)' },
  { label: 'Rose Velvet', value: 'linear-gradient(135deg, #1F102E 0%, #831843 55%, #FDA4AF 130%)' },
  { label: 'Paper Cream', value: '#FAF6EE' },
  { label: 'Deep Obsidian', value: '#090D16' },
  { label: 'Pure White', value: '#FFFFFF' },
  { label: 'Pure Black', value: '#000000' },
];

const STICKER_PRESETS = [
  { label: '2:00 AM', color: '#FFFFFF', bgColor: '#0EA5E9' },
  { label: 'CONFIDENTIAL', color: '#FFFFFF', bgColor: '#E11D48' },
  { label: 'DRAFT', color: '#0F172A', bgColor: '#FACC15' },
  { label: 'BREAKING', color: '#FFFFFF', bgColor: '#EF4444' },
  { label: 'CHAPTER 01', color: '#0F172A', bgColor: '#E0F2FE' },
  { label: '★', color: '#FACC15', bgColor: 'transparent' },
  { label: '♡', color: '#FB7185', bgColor: 'transparent' },
  { label: '📸', color: '#FFFFFF', bgColor: 'transparent' },
  { label: '✨', color: '#FFFFFF', bgColor: 'transparent' },
];

const FILTER_PRESETS: Record<
  string,
  { b: number; c: number; s: number; g: number; sep: number; label: string }
> = {
  original: { b: 100, c: 100, s: 100, g: 0, sep: 0, label: 'Original' },
  film: { b: 96, c: 112, s: 82, g: 15, sep: 8, label: '35mm Film' },
  noir: { b: 98, c: 128, s: 0, g: 100, sep: 0, label: 'Noir B&W' },
  dreamy: { b: 108, c: 92, s: 118, g: 0, sep: 0, label: 'Dreamy' },
  moody: { b: 84, c: 118, s: 78, g: 10, sep: 0, label: 'Moody Night' },
  warm: { b: 103, c: 105, s: 115, g: 0, sep: 26, label: 'Warm Gold' },
  fade: { b: 106, c: 86, s: 78, g: 8, sep: 14, label: 'Vintage Fade' },
  vivid: { b: 104, c: 122, s: 135, g: 0, sep: 0, label: 'High Pop' },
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

const DESIGN_TEMPLATES: CanvaTemplateDef[] = [
  {
    id: 'midnight-quote',
    name: 'Midnight Confession',
    subtitle: 'Moody 1:1 AU scene card',
    aspect: '1:1',
    bgStyle: 'linear-gradient(135deg, #0B132B 0%, #1C2541 60%, #0EA5E9 140%)',
    layers: [
      {
        id: 'tpl_g1',
        kind: 'shape',
        shape: 'glass',
        x: 50,
        y: 52,
        width: 82,
        height: 60,
        color: '#FFFFFF',
        borderColor: '#FFFFFF',
        borderWidth: 1,
        radius: 22,
        opacity: 100,
        rotation: 0,
      },
      {
        id: 'tpl_s1',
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
      {
        id: 'tpl_t1',
        kind: 'text',
        x: 50,
        y: 51,
        opacity: 100,
        rotation: 0,
        text: 'some stories start\nafter midnight.',
        fontSize: 24,
        color: '#FFFFFF',
        bgColor: 'transparent',
        fontFamily: 'playfair',
        bold: true,
        italic: true,
        align: 'center',
        lineHeight: 1.25,
        shadow: true,
      },
      {
        id: 'tpl_t2',
        kind: 'text',
        x: 50,
        y: 71,
        opacity: 80,
        rotation: 0,
        text: 'CHAPTER 01 · UNSENT DRAFT',
        fontSize: 11,
        color: '#BAE6FD',
        bgColor: 'transparent',
        fontFamily: 'mono',
        bold: false,
        letterSpacing: 1.5,
      },
    ],
  },
  {
    id: 'polaroid-memory',
    name: 'Polaroid Memory',
    subtitle: 'Classic tilted photo frame',
    aspect: '4:5',
    bgStyle: 'linear-gradient(135deg, #1E1B4B 0%, #9D174D 55%, #F59E0B 120%)',
    layers: [
      {
        id: 'pol_frame',
        kind: 'shape',
        shape: 'polaroid',
        x: 50,
        y: 47,
        width: 78,
        height: 76,
        color: '#FAF6EE',
        radius: 6,
        opacity: 98,
        rotation: -3,
        shadow: true,
      },
      {
        id: 'pol_txt',
        kind: 'text',
        x: 50,
        y: 76,
        opacity: 95,
        rotation: -3,
        text: 'rain check at the station ♡',
        fontSize: 22,
        color: '#0F172A',
        bgColor: 'transparent',
        fontFamily: 'caveat',
        bold: true,
      },
      {
        id: 'pol_stk',
        kind: 'sticker',
        x: 78,
        y: 16,
        opacity: 100,
        rotation: 8,
        label: '★',
        color: '#FACC15',
        bgColor: 'transparent',
        size: 32,
      },
    ],
  },
  {
    id: 'breaking-news',
    name: 'Breaking Dispatch',
    subtitle: 'High-impact tabloid headline',
    aspect: '16:9',
    bgStyle: '#090D16',
    layers: [
      {
        id: 'brk_stk',
        kind: 'sticker',
        x: 50,
        y: 23,
        opacity: 100,
        rotation: 0,
        label: 'BREAKING',
        color: '#FFFFFF',
        bgColor: '#EF4444',
        size: 13,
      },
      {
        id: 'brk_title',
        kind: 'text',
        x: 50,
        y: 52,
        opacity: 100,
        rotation: 0,
        text: 'LAST TRAIN SEEN LEAVING PLATFORM 9',
        fontSize: 26,
        color: '#FFFFFF',
        bgColor: 'transparent',
        fontFamily: 'anton',
        bold: false,
        uppercase: true,
        letterSpacing: 1,
      },
      {
        id: 'brk_div',
        kind: 'shape',
        shape: 'divider',
        x: 50,
        y: 72,
        width: 45,
        height: 2,
        color: '#EF4444',
        radius: 99,
        opacity: 100,
        rotation: 0,
      },
      {
        id: 'brk_sub',
        kind: 'text',
        x: 50,
        y: 83,
        opacity: 80,
        rotation: 0,
        text: 'LIVE WITNESS THREAD · 01:47 AM',
        fontSize: 11,
        color: '#CBD5E1',
        bgColor: 'transparent',
        fontFamily: 'mono',
        bold: false,
        letterSpacing: 1.5,
      },
    ],
  },
  {
    id: 'classified-dossier',
    name: 'Classified File',
    subtitle: 'Typewriter paper dossier',
    aspect: '4:5',
    bgStyle: '#FAF6EE',
    layers: [
      {
        id: 'cls_stamp',
        kind: 'sticker',
        x: 68,
        y: 18,
        opacity: 92,
        rotation: 9,
        label: 'CONFIDENTIAL',
        color: '#FFFFFF',
        bgColor: '#E11D48',
        size: 12,
      },
      {
        id: 'cls_head',
        kind: 'text',
        x: 50,
        y: 38,
        opacity: 95,
        rotation: 0,
        text: 'INCIDENT REPORT #404',
        fontSize: 20,
        color: '#0F172A',
        bgColor: 'transparent',
        fontFamily: 'special-elite',
        bold: false,
      },
      {
        id: 'cls_line',
        kind: 'shape',
        shape: 'divider',
        x: 50,
        y: 47,
        width: 68,
        height: 1.5,
        color: '#0F172A',
        radius: 4,
        opacity: 40,
        rotation: 0,
      },
      {
        id: 'cls_body',
        kind: 'text',
        x: 50,
        y: 62,
        opacity: 85,
        rotation: 0,
        text: 'No one remembers who sent\nthe first message.',
        fontSize: 15,
        color: '#334155',
        bgColor: 'transparent',
        fontFamily: 'special-elite',
        bold: false,
        lineHeight: 1.4,
      },
    ],
  },
  {
    id: 'lockscreen-story',
    name: '9:16 Lockscreen',
    subtitle: 'Vertical story wallpaper',
    aspect: '9:16',
    bgStyle: 'linear-gradient(135deg, #042F2E 0%, #0F766E 50%, #38BDF8 120%)',
    layers: [
      {
        id: 'lck_date',
        kind: 'text',
        x: 50,
        y: 18,
        opacity: 88,
        rotation: 0,
        text: 'Friday, December 4',
        fontSize: 13,
        color: '#E0F2FE',
        bgColor: 'transparent',
        fontFamily: 'dm-sans',
        bold: true,
      },
      {
        id: 'lck_time',
        kind: 'text',
        x: 50,
        y: 28,
        opacity: 98,
        rotation: 0,
        text: '02:14',
        fontSize: 52,
        color: '#FFFFFF',
        bgColor: 'transparent',
        fontFamily: 'outfit',
        bold: true,
        shadow: true,
      },
      {
        id: 'lck_card',
        kind: 'shape',
        shape: 'glass',
        x: 50,
        y: 66,
        width: 84,
        height: 18,
        color: '#FFFFFF',
        borderColor: '#FFFFFF',
        borderWidth: 1,
        radius: 18,
        opacity: 100,
        rotation: 0,
      },
      {
        id: 'lck_msg',
        kind: 'text',
        x: 50,
        y: 66,
        opacity: 98,
        rotation: 0,
        text: 'New Message\n"don’t check your phone yet."',
        fontSize: 13,
        color: '#FFFFFF',
        bgColor: 'transparent',
        fontFamily: 'jakarta',
        bold: false,
        lineHeight: 1.35,
      },
    ],
  },
  {
    id: 'pastel-mood',
    name: 'Soft Moodboard',
    subtitle: 'Light airy quote poster',
    aspect: '1:1',
    bgStyle: 'linear-gradient(135deg, #E0F2FE 0%, #BAE6FD 50%, #F8FAFC 100%)',
    layers: [
      {
        id: 'pst_card',
        kind: 'shape',
        shape: 'rect',
        x: 50,
        y: 50,
        width: 78,
        height: 68,
        color: '#FFFFFF',
        borderColor: '#BAE6FD',
        borderWidth: 2,
        radius: 26,
        opacity: 90,
        rotation: 0,
        shadow: true,
      },
      {
        id: 'pst_heart',
        kind: 'sticker',
        x: 50,
        y: 28,
        opacity: 100,
        rotation: 0,
        label: '♡',
        color: '#FB7185',
        bgColor: 'transparent',
        size: 32,
      },
      {
        id: 'pst_quote',
        kind: 'text',
        x: 50,
        y: 52,
        opacity: 95,
        rotation: 0,
        text: 'we met in every\nother universe.',
        fontSize: 22,
        color: '#0F172A',
        bgColor: 'transparent',
        fontFamily: 'cormorant',
        bold: true,
        italic: true,
      },
      {
        id: 'pst_tag',
        kind: 'text',
        x: 50,
        y: 72,
        opacity: 65,
        rotation: 0,
        text: '@auverse.archive',
        fontSize: 11,
        color: '#0284C7',
        bgColor: 'transparent',
        fontFamily: 'dm-sans',
        bold: true,
      },
    ],
  },
];

const INITIAL_LAYERS: CanvaLayer[] = DESIGN_TEMPLATES[0].layers.map((l) => ({ ...l }));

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

function layerSummary(l: CanvaLayer): string {
  if (l.kind === 'text') return l.text.trim() || 'Empty Text';
  if (l.kind === 'sticker') return l.label;
  if (l.kind === 'shape') {
    if (l.shape === 'glass') return 'Glass Card';
    if (l.shape === 'divider') return 'Divider Line';
    if (l.shape === 'polaroid') return 'Polaroid Frame';
    return `Shape (${l.shape})`;
  }
  return 'Photo Layer';
}

function parseLinearGradient(cssValue: string): { angle: number; colors: string[] } | null {
  if (!cssValue.startsWith('linear-gradient')) return null;
  const angleMatch = cssValue.match(/(-?\d+(?:\.\d+)?)deg/);
  const angle = angleMatch ? Number(angleMatch[1]) : 135;
  const colors = cssValue.match(/#[0-9A-Fa-f]{6}/g) || ['#0B132B', '#0EA5E9'];
  return { angle, colors };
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
  const [gradColorA, setGradColorA] = useState('#0B132B');
  const [gradColorB, setGradColorB] = useState('#0EA5E9');
  const [gradAngle, setGradAngle] = useState(135);

  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [saturation, setSaturation] = useState(100);
  const [grayscale, setGrayscale] = useState(0);
  const [sepia, setSepia] = useState(0);
  const [blurPx, setBlurPx] = useState(0);

  const [layers, setLayers] = useState<CanvaLayer[]>(INITIAL_LAYERS);
  const [history, setHistory] = useState<CanvaSnapshot[]>([]);
  const [future, setFuture] = useState<CanvaSnapshot[]>([]);
  const [selectedLayerId, setSelectedLayerId] = useState<string | null>(
    INITIAL_LAYERS[2]?.id || INITIAL_LAYERS[0]?.id || null
  );
  const [inlineEditId, setInlineEditId] = useState<string | null>(null);
  const [activeToolTab, setActiveToolTab] = useState<ToolTab>('templates');
  const [mobilePane, setMobilePane] = useState<'tools' | 'inspector'>('tools');
  const [fontSearch, setFontSearch] = useState('');
  const [customStickerText, setCustomStickerText] = useState('');
  const [stageZoom, setStageZoom] = useState<number>(1);
  const [autoFitScale, setAutoFitScale] = useState<number>(1);
  const [snapGuides, setSnapGuides] = useState<{ x: number | null; y: number | null }>({
    x: null,
    y: null,
  });
  const [rotatingDeg, setRotatingDeg] = useState<number | null>(null);
  const [rendering, setRendering] = useState(false);

  const stageViewportRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const bgUploadRef = useRef<HTMLInputElement>(null);
  const layerImgUploadRef = useRef<HTMLInputElement>(null);

  const selectedPanel = project.panels.find((p) => p.id === selectedPanelIds[0]);
  const selectedLayer = useMemo(
    () => layers.find((l) => l.id === selectedLayerId) || null,
    [layers, selectedLayerId]
  );

  const filteredFonts = useMemo(() => {
    const q = fontSearch.trim().toLowerCase();
    if (!q) return CANVA_FONTS;
    return CANVA_FONTS.filter(
      (f) => f.label.toLowerCase().includes(q) || f.group.toLowerCase().includes(q)
    );
  }, [fontSearch]);

  const stageDims = STAGE_PREVIEW_DIMS[aspect];

  // Auto-fit stage inside center viewport on phones/tablets
  useEffect(() => {
    if (!isCanvaModalOpen) return;
    const updateFit = () => {
      const el = stageViewportRef.current;
      if (!el) return;
      const availW = Math.max(200, el.clientWidth - 36);
      const availH = Math.max(180, el.clientHeight - 52);
      const fit = Math.min(1, availW / stageDims.w, availH / stageDims.h);
      setAutoFitScale(Number(Math.max(0.48, fit).toFixed(3)));
    };
    updateFit();
    window.addEventListener('resize', updateFit);
    return () => window.removeEventListener('resize', updateFit);
  }, [isCanvaModalOpen, stageDims.w, stageDims.h, mobilePane]);

  const makeSnapshot = (): CanvaSnapshot => ({
    layers: layers.map((l) => ({ ...l })),
    bgStyle,
    bgImageUrl,
    aspect,
  });

  const commitLayers = (next: CanvaLayer[], record = true) => {
    if (record) {
      setHistory((h) => [...h.slice(-20), makeSnapshot()]);
      setFuture([]);
    }
    setLayers(next);
  };

  const applySnapshot = (snap: CanvaSnapshot) => {
    setLayers(snap.layers);
    setBgStyle(snap.bgStyle);
    setBgImageUrl(snap.bgImageUrl);
    setAspect(snap.aspect);
    if (selectedLayerId && !snap.layers.some((l) => l.id === selectedLayerId)) {
      setSelectedLayerId(snap.layers[0]?.id ?? null);
    }
  };

  const undoLayerChange = () => {
    if (history.length === 0) return;
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setFuture((f) => [...f.slice(-20), makeSnapshot()]);
    applySnapshot(prev);
  };

  const redoLayerChange = () => {
    if (future.length === 0) return;
    const next = future[future.length - 1];
    setFuture((f) => f.slice(0, -1));
    setHistory((h) => [...h.slice(-20), makeSnapshot()]);
    applySnapshot(next);
  };

  const updateSelectedLayer = (patch: Partial<CanvaLayer>, record = false) => {
    if (!selectedLayerId) return;
    commitLayers(
      layers.map((l) => (l.id === selectedLayerId ? ({ ...l, ...patch } as CanvaLayer) : l)),
      record
    );
  };

  const duplicateLayer = () => {
    if (!selectedLayer) return;
    const clone: CanvaLayer = {
      ...selectedLayer,
      id: makeId('dup'),
      x: Math.min(90, selectedLayer.x + 5),
      y: Math.min(90, selectedLayer.y + 5),
      locked: false,
    };
    commitLayers([...layers, clone]);
    setSelectedLayerId(clone.id);
  };

  const deleteLayer = () => {
    if (!selectedLayerId) return;
    const target = layers.find((l) => l.id === selectedLayerId);
    if (target?.locked) {
      pushToast({ type: 'info', title: 'Unlock layer before deleting' });
      return;
    }
    commitLayers(layers.filter((l) => l.id !== selectedLayerId));
    setSelectedLayerId(null);
    setInlineEditId(null);
  };

  // Canva keyboard shortcuts
  useEffect(() => {
    if (!isCanvaModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      const isEditingField = ['INPUT', 'TEXTAREA', 'SELECT'].includes(tag);

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        if (isEditingField) return;
        e.preventDefault();
        if (e.shiftKey) redoLayerChange();
        else undoLayerChange();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'y') {
        if (isEditingField) return;
        e.preventDefault();
        redoLayerChange();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'd') {
        if (isEditingField) return;
        e.preventDefault();
        duplicateLayer();
        return;
      }
      if (e.key === 'Escape') {
        if (inlineEditId) {
          setInlineEditId(null);
        } else if (selectedLayerId) {
          setSelectedLayerId(null);
        } else {
          setCanvaModalOpen(false);
        }
        return;
      }
      if (isEditingField || !selectedLayer || selectedLayer.locked) return;

      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        deleteLayer();
        return;
      }
      const step = e.shiftKey ? 2.5 : 0.6;
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        updateSelectedLayer({ x: Math.max(2, Number((selectedLayer.x - step).toFixed(1))) }, true);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        updateSelectedLayer({ x: Math.min(98, Number((selectedLayer.x + step).toFixed(1))) }, true);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        updateSelectedLayer({ y: Math.max(2, Number((selectedLayer.y - step).toFixed(1))) }, true);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        updateSelectedLayer({ y: Math.min(98, Number((selectedLayer.y + step).toFixed(1))) }, true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  if (!isCanvaModalOpen) return null;

  const effectiveScale = Number((autoFitScale * stageZoom).toFixed(3));

  const applyTemplate = (tpl: CanvaTemplateDef) => {
    setHistory((h) => [...h.slice(-20), makeSnapshot()]);
    setFuture([]);
    setAspect(tpl.aspect);
    setBgStyle(tpl.bgStyle);
    const cloned = tpl.layers.map((l) => ({ ...l, id: makeId(l.kind.slice(0, 3)) }));
    setLayers(cloned);
    setSelectedLayerId(cloned[cloned.length - 1]?.id ?? null);
    setInlineEditId(null);
    pushToast({ type: 'success', title: `Applied "${tpl.name}" template` });
  };

  const resetCanvas = () => {
    setHistory((h) => [...h.slice(-20), makeSnapshot()]);
    setFuture([]);
    setAspect(DESIGN_TEMPLATES[0].aspect);
    setBgStyle(BG_PRESETS[0].value);
    setBgImageUrl('');
    setBrightness(100);
    setContrast(100);
    setSaturation(100);
    setGrayscale(0);
    setSepia(0);
    setBlurPx(0);
    const cloned = DESIGN_TEMPLATES[0].layers.map((l) => ({ ...l, id: makeId(l.kind.slice(0, 3)) }));
    setLayers(cloned);
    setSelectedLayerId(cloned[2]?.id || cloned[0]?.id || null);
    setInlineEditId(null);
    pushToast({ type: 'info', title: 'Mini Canva reset to starter design' });
  };

  const addTextLayer = (preset?: {
    text: string;
    fontSize: number;
    fontFamily?: string;
    bold?: boolean;
    italic?: boolean;
  }) => {
    const id = makeId('txt');
    const next: CanvaTextLayer = {
      id,
      kind: 'text',
      x: 50,
      y: 52,
      opacity: 100,
      rotation: 0,
      text: preset?.text || 'Double-tap to edit text',
      fontSize: preset?.fontSize || 22,
      color: '#FFFFFF',
      bgColor: 'transparent',
      fontFamily: preset?.fontFamily || 'jakarta',
      bold: preset?.bold ?? true,
      italic: preset?.italic ?? false,
      align: 'center',
      lineHeight: 1.25,
      letterSpacing: 0,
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
      width: shape === 'polaroid' ? 76 : shape === 'glass' ? 78 : shape === 'divider' ? 56 : 44,
      height: shape === 'polaroid' ? 78 : shape === 'divider' ? 2 : shape === 'pill' ? 16 : 32,
      color:
        shape === 'polaroid'
          ? '#FAF6EE'
          : shape === 'glass'
            ? '#FFFFFF'
            : shape === 'divider'
              ? '#38BDF8'
              : '#38BDF8',
      borderColor: shape === 'glass' ? '#FFFFFF' : '#FFFFFF',
      borderWidth: shape === 'glass' ? 1 : 0,
      radius:
        shape === 'circle' || shape === 'pill' || shape === 'divider'
          ? 999
          : shape === 'polaroid'
            ? 6
            : shape === 'glass'
              ? 20
              : 16,
      opacity: shape === 'polaroid' ? 96 : shape === 'glass' ? 100 : 88,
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
      size: preset.bgColor === 'transparent' ? 34 : 13,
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
      width: 56,
      radius: 14,
      borderColor: '#FFFFFF',
      borderWidth: 0,
      opacity: 100,
      rotation: 0,
      url,
    };
    commitLayers([...layers, next]);
    setSelectedLayerId(id);
  };

  const moveLayer = (dir: -1 | 1 | 'front' | 'back', layerIdOverride?: string) => {
    const targetId = layerIdOverride || selectedLayerId;
    if (!targetId) return;
    const idx = layers.findIndex((l) => l.id === targetId);
    if (idx < 0) return;
    const copy = [...layers];
    const [item] = copy.splice(idx, 1);
    if (dir === 'front') {
      copy.push(item);
    } else if (dir === 'back') {
      copy.unshift(item);
    } else {
      const target = idx + dir;
      if (target < 0 || target >= layers.length) return;
      copy.splice(target, 0, item);
    }
    commitLayers(copy);
  };

  const toggleLayerLock = (id: string) => {
    commitLayers(
      layers.map((l) => (l.id === id ? ({ ...l, locked: !l.locked } as CanvaLayer) : l))
    );
  };

  const toggleLayerHidden = (id: string) => {
    commitLayers(
      layers.map((l) => (l.id === id ? ({ ...l, hidden: !l.hidden } as CanvaLayer) : l))
    );
  };

  const startDragLayer = (e: React.PointerEvent, layer: CanvaLayer) => {
    e.stopPropagation();
    setSelectedLayerId(layer.id);
    if (layer.locked || inlineEditId === layer.id) return;
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;
    const startX = e.clientX;
    const startY = e.clientY;
    const origX = layer.x;
    const origY = layer.y;
    const preDragSnapshot = makeSnapshot();
    let moved = false;

    const siblingXs = layers.filter((o) => o.id !== layer.id && !o.hidden).map((o) => o.x);
    const siblingYs = layers.filter((o) => o.id !== layer.id && !o.hidden).map((o) => o.y);

    const onMove = (ev: PointerEvent) => {
      const dxPct = ((ev.clientX - startX) / rect.width) * 100;
      const dyPct = ((ev.clientY - startY) / rect.height) * 100;
      let nx = Math.max(3, Math.min(97, Math.round((origX + dxPct) * 10) / 10));
      let ny = Math.max(3, Math.min(97, Math.round((origY + dyPct) * 10) / 10));

      let guideX: number | null = null;
      let guideY: number | null = null;

      if (Math.abs(nx - 50) < 1.8) {
        nx = 50;
        guideX = 50;
      } else {
        for (const sx of siblingXs) {
          if (Math.abs(nx - sx) < 1.5) {
            nx = sx;
            guideX = sx;
            break;
          }
        }
      }

      if (Math.abs(ny - 50) < 1.8) {
        ny = 50;
        guideY = 50;
      } else {
        for (const sy of siblingYs) {
          if (Math.abs(ny - sy) < 1.5) {
            ny = sy;
            guideY = sy;
            break;
          }
        }
      }

      setSnapGuides({ x: guideX, y: guideY });
      if (nx !== origX || ny !== origY) moved = true;
      setLayers((prev) =>
        prev.map((l) => (l.id === layer.id ? ({ ...l, x: nx, y: ny } as CanvaLayer) : l))
      );
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      setSnapGuides({ x: null, y: null });
      if (moved) {
        setHistory((h) => [...h.slice(-20), preDragSnapshot]);
        setFuture([]);
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const startResizeCorner = (e: React.PointerEvent, layer: CanvaLayer) => {
    e.stopPropagation();
    if (layer.locked) return;
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;
    const centerPxX = rect.left + (layer.x / 100) * rect.width;
    const centerPxY = rect.top + (layer.y / 100) * rect.height;
    const startDist = Math.max(12, Math.hypot(e.clientX - centerPxX, e.clientY - centerPxY));
    const preSnapshot = makeSnapshot();
    let changed = false;

    const origWidth = layer.kind === 'shape' || layer.kind === 'image' ? layer.width : 0;
    const origHeight = layer.kind === 'shape' ? layer.height : 0;
    const origFont = layer.kind === 'text' ? layer.fontSize : 0;
    const origSize = layer.kind === 'sticker' ? layer.size : 0;

    const onMove = (ev: PointerEvent) => {
      const dist = Math.max(10, Math.hypot(ev.clientX - centerPxX, ev.clientY - centerPxY));
      const factor = dist / startDist;
      changed = true;
      setLayers((prev) =>
        prev.map((l) => {
          if (l.id !== layer.id) return l;
          if (l.kind === 'text') {
            return { ...l, fontSize: Math.max(10, Math.min(72, Math.round(origFont * factor))) };
          }
          if (l.kind === 'sticker') {
            return { ...l, size: Math.max(10, Math.min(64, Math.round(origSize * factor))) };
          }
          if (l.kind === 'image') {
            return { ...l, width: Math.max(12, Math.min(96, Math.round(origWidth * factor))) };
          }
          return {
            ...l,
            width: Math.max(10, Math.min(96, Math.round(origWidth * factor))),
            height:
              l.shape === 'divider'
                ? l.height
                : Math.max(6, Math.min(96, Math.round(origHeight * factor))),
          };
        })
      );
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      if (changed) {
        setHistory((h) => [...h.slice(-20), preSnapshot]);
        setFuture([]);
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const startRotateHandle = (e: React.PointerEvent, layer: CanvaLayer) => {
    e.stopPropagation();
    if (layer.locked) return;
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;
    const centerPxX = rect.left + (layer.x / 100) * rect.width;
    const centerPxY = rect.top + (layer.y / 100) * rect.height;
    const startAngle = Math.atan2(e.clientY - centerPxY, e.clientX - centerPxX) * (180 / Math.PI);
    const origRot = layer.rotation;
    const preSnapshot = makeSnapshot();
    let changed = false;

    const onMove = (ev: PointerEvent) => {
      const curAngle =
        Math.atan2(ev.clientY - centerPxY, ev.clientX - centerPxX) * (180 / Math.PI);
      let nextRot = Math.round(origRot + (curAngle - startAngle));
      while (nextRot > 180) nextRot -= 360;
      while (nextRot < -180) nextRot += 360;
      for (const snapAngle of [0, 45, -45, 90, -90, 135, -135, 180, -180]) {
        if (Math.abs(nextRot - snapAngle) <= 4) {
          nextRot = snapAngle;
          break;
        }
      }
      changed = true;
      setRotatingDeg(nextRot);
      setLayers((prev) =>
        prev.map((l) => (l.id === layer.id ? ({ ...l, rotation: nextRot } as CanvaLayer) : l))
      );
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      setRotatingDeg(null);
      if (changed) {
        setHistory((h) => [...h.slice(-20), preSnapshot]);
        setFuture([]);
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
          .filter((l): l is CanvaTextLayer => l.kind === 'text' && !l.hidden)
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

    // 1. Background fill / gradient with angle parity
    const parsedGrad = parseLinearGradient(bgStyle);
    if (parsedGrad) {
      const rad = ((parsedGrad.angle - 90) * Math.PI) / 180;
      const halfDiag = Math.hypot(w, h) / 2;
      const gx = Math.cos(rad) * halfDiag;
      const gy = Math.sin(rad) * halfDiag;
      const grad = ctx.createLinearGradient(w / 2 - gx, h / 2 - gy, w / 2 + gx, h / 2 + gy);
      parsedGrad.colors.forEach((hex, idx) => {
        grad.addColorStop(idx / Math.max(1, parsedGrad.colors.length - 1), hex);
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
        ctx.filter = `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturation}%) grayscale(${grayscale}%) sepia(${sepia}%) blur(${blurPx}px)`;
        const scale = Math.max(w / bgImg.width, h / bgImg.height);
        const dw = bgImg.width * scale;
        const dh = bgImg.height * scale;
        ctx.drawImage(bgImg, (w - dw) / 2, (h - dh) / 2, dw, dh);
        ctx.restore();
      } catch {
        // Keep solid/gradient fallback if external image blocks CORS
      }
    }

    // 3. Draw visible layers in z-order using deterministic stage ratio
    const ratio = w / stageDims.w;

    for (const layer of layers) {
      if (layer.hidden) continue;
      ctx.save();
      ctx.globalAlpha = layer.opacity / 100;
      const cx = (layer.x / 100) * w;
      const cy = (layer.y / 100) * h;
      ctx.translate(cx, cy);
      ctx.rotate((layer.rotation * Math.PI) / 180);
      if (layer.flipX) ctx.scale(-1, 1);

      if (layer.shadow) {
        ctx.shadowColor = 'rgba(0, 0, 0, 0.42)';
        ctx.shadowBlur = 18 * ratio;
        ctx.shadowOffsetY = 6 * ratio;
      }

      if (layer.kind === 'shape') {
        const sw = (layer.width / 100) * w;
        const sh =
          layer.shape === 'divider'
            ? Math.max(2 * ratio, (layer.height / 100) * h)
            : (layer.height / 100) * h;

        if (layer.shape === 'circle') {
          ctx.fillStyle = layer.color;
          ctx.beginPath();
          ctx.ellipse(0, 0, sw / 2, sh / 2, 0, 0, Math.PI * 2);
          ctx.fill();
          if (layer.borderWidth && layer.borderWidth > 0) {
            ctx.lineWidth = layer.borderWidth * ratio;
            ctx.strokeStyle = layer.borderColor || '#FFFFFF';
            ctx.stroke();
          }
        } else if (layer.shape === 'polaroid') {
          ctx.strokeStyle = layer.color;
          ctx.lineWidth = Math.max(12, Math.round(w * 0.032));
          ctx.strokeRect(-sw / 2, -sh / 2, sw, sh);
          ctx.fillStyle = layer.color;
          ctx.fillRect(-sw / 2, sh / 2 - sw * 0.16, sw, sw * 0.16);
        } else if (layer.shape === 'glass') {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
          ctx.beginPath();
          ctx.roundRect(-sw / 2, -sh / 2, sw, sh, layer.radius * ratio);
          ctx.fill();
          ctx.lineWidth = Math.max(1, layer.borderWidth || 1) * ratio;
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
          ctx.stroke();
        } else {
          ctx.fillStyle = layer.color;
          ctx.beginPath();
          ctx.roundRect(-sw / 2, -sh / 2, sw, sh, layer.radius * ratio);
          ctx.fill();
          if (layer.borderWidth && layer.borderWidth > 0) {
            ctx.lineWidth = layer.borderWidth * ratio;
            ctx.strokeStyle = layer.borderColor || '#FFFFFF';
            ctx.stroke();
          }
        }
      } else if (layer.kind === 'image') {
        try {
          const img = await loadHtmlImage(layer.url);
          const iw = (layer.width / 100) * w;
          const ih = (img.height / img.width) * iw;
          ctx.save();
          ctx.beginPath();
          ctx.roundRect(-iw / 2, -ih / 2, iw, ih, layer.radius * ratio);
          ctx.clip();
          ctx.drawImage(img, -iw / 2, -ih / 2, iw, ih);
          ctx.restore();
          if (layer.borderWidth && layer.borderWidth > 0) {
            ctx.lineWidth = layer.borderWidth * ratio;
            ctx.strokeStyle = layer.borderColor || '#FFFFFF';
            ctx.beginPath();
            ctx.roundRect(-iw / 2, -ih / 2, iw, ih, layer.radius * ratio);
            ctx.stroke();
          }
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
          const pw = metrics.width + 24 * ratio;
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
        const align = layer.align || 'center';
        ctx.textAlign = align;
        ctx.textBaseline = 'middle';
        const rawText = layer.uppercase ? layer.text.toUpperCase() : layer.text;
        const lines = rawText.split('\n');
        const lineH = fs * (layer.lineHeight || 1.25);
        const totalH = lines.length * lineH;
        const letterSp = (layer.letterSpacing || 0) * ratio;

        if ('letterSpacing' in ctx) {
          (ctx as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = `${letterSp}px`;
        }

        const maxW = Math.max(12, ...lines.map((ln) => ctx.measureText(ln).width));
        if (layer.bgColor !== 'transparent') {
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
        const anchorX = align === 'left' ? -maxW / 2 : align === 'right' ? maxW / 2 : 0;
        lines.forEach((ln, i) => {
          const ly = -totalH / 2 + lineH * (i + 0.5);
          ctx.fillText(ln, anchorX, ly);
        });
      }

      ctx.restore();
    }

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

  const applyCustomGradient = (c1 = gradColorA, c2 = gradColorB, ang = gradAngle) => {
    setBgStyle(`linear-gradient(${ang}deg, ${c1} 0%, ${c2} 100%)`);
  };

  const toolTabDefs: { id: ToolTab; label: string; icon: React.ReactNode }[] = [
    { id: 'templates', label: 'Templates', icon: <LayoutTemplate className="w-3.5 h-3.5" /> },
    { id: 'text', label: 'Text', icon: <Type className="w-3.5 h-3.5" /> },
    { id: 'elements', label: 'Elements', icon: <Square className="w-3.5 h-3.5" /> },
    { id: 'uploads', label: 'Photos', icon: <Upload className="w-3.5 h-3.5" /> },
    { id: 'background', label: 'Backdrop', icon: <Palette className="w-3.5 h-3.5" /> },
    { id: 'filters', label: 'Filters', icon: <Sliders className="w-3.5 h-3.5" /> },
    { id: 'layers', label: 'Layers', icon: <Layers className="w-3.5 h-3.5" /> },
  ];

  const renderToolsContent = () => (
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

      {activeToolTab === 'templates' && (
        <>
          <div>
            <span className="block font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
              Canvas Aspect Ratio
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              {(Object.keys(ASPECT_DIMS) as AspectPreset[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setAspect(key)}
                  className={`py-1.5 px-2 rounded-xl border font-medium transition-colors ${
                    aspect === key
                      ? 'border-sky-400 bg-sky-500/15 text-sky-600 dark:text-sky-300'
                      : 'border-slate-200 dark:border-white/10 hover:border-sky-400/50'
                  }`}
                >
                  {ASPECT_DIMS[key].label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <span className="block font-semibold text-slate-500 dark:text-slate-400">
              1-Click AU Starter Designs ({DESIGN_TEMPLATES.length})
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2">
              {DESIGN_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => applyTemplate(tpl)}
                  className="p-2.5 rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white/60 dark:bg-white/[0.03] hover:border-sky-400 text-left flex items-center gap-3 transition-all active:scale-[0.985]"
                >
                  <div
                    className="w-11 h-11 rounded-xl border border-white/20 shrink-0 flex items-center justify-center text-[10px] font-bold text-white shadow-sm"
                    style={{ background: tpl.bgStyle }}
                  >
                    {tpl.aspect}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-slate-900 dark:text-white truncate">
                      {tpl.name}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {tpl.subtitle}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </>
      )}

      {activeToolTab === 'text' && (
        <div className="space-y-2.5">
          <button
            type="button"
            onClick={() => addTextLayer({ text: 'Add a heading', fontSize: 28, bold: true })}
            className="w-full py-2.5 px-3 rounded-xl bg-sky-500 text-slate-950 font-bold text-sm hover:bg-sky-400 transition-colors text-left"
          >
            + Add a Heading
          </button>
          <button
            type="button"
            onClick={() => addTextLayer({ text: 'Add a subheading', fontSize: 18, bold: true })}
            className="w-full py-2 px-3 rounded-xl bg-sky-500/15 text-sky-600 dark:text-sky-300 font-semibold text-xs hover:bg-sky-500/25 transition-colors text-left"
          >
            + Add a Subheading
          </button>
          <button
            type="button"
            onClick={() =>
              addTextLayer({ text: 'Add a little bit of body text', fontSize: 13, bold: false })
            }
            className="w-full py-2 px-3 rounded-xl border border-slate-200 dark:border-white/15 font-medium text-xs hover:border-sky-400 transition-colors text-left"
          >
            + Add body text
          </button>

          <div className="pt-2 border-t border-slate-200/70 dark:border-white/10 space-y-2">
            <span className="block font-semibold text-slate-500 dark:text-slate-400">
              Font Style Pairings
            </span>
            <button
              type="button"
              onClick={() =>
                addTextLayer({
                  text: 'Unsent at 3 AM',
                  fontSize: 26,
                  fontFamily: 'playfair',
                  bold: true,
                  italic: true,
                })
              }
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-white/10 hover:border-sky-400 text-left"
            >
              <div className="text-base italic font-bold" style={{ fontFamily: "'Playfair Display', serif" }}>
                Editorial Quote
              </div>
              <div className="text-[10.5px] text-slate-400">Playfair Display · Italic</div>
            </button>
            <button
              type="button"
              onClick={() =>
                addTextLayer({
                  text: 'see you at the station',
                  fontSize: 24,
                  fontFamily: 'caveat',
                  bold: true,
                })
              }
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-white/10 hover:border-sky-400 text-left"
            >
              <div className="text-lg font-bold" style={{ fontFamily: "'Caveat', cursive" }}>
                Handwritten Polaroid
              </div>
              <div className="text-[10.5px] text-slate-400">Caveat Script</div>
            </button>
            <button
              type="button"
              onClick={() =>
                addTextLayer({
                  text: 'CASE FILE NO. 09',
                  fontSize: 18,
                  fontFamily: 'special-elite',
                  bold: false,
                })
              }
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-white/10 hover:border-sky-400 text-left"
            >
              <div className="text-sm" style={{ fontFamily: "'Special Elite', monospace" }}>
                Typewriter Dossier
              </div>
              <div className="text-[10.5px] text-slate-400">Special Elite</div>
            </button>
          </div>
        </div>
      )}

      {activeToolTab === 'elements' && (
        <>
          <div className="space-y-2">
            <span className="block font-semibold text-slate-500 dark:text-slate-400">
              Shapes & Frames
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => addShapeLayer('rect')}
                className="py-2 rounded-xl border border-slate-200 dark:border-white/10 flex items-center justify-center gap-1.5 hover:border-sky-400"
              >
                <Square className="w-3.5 h-3.5" /> Rectangle
              </button>
              <button
                type="button"
                onClick={() => addShapeLayer('circle')}
                className="py-2 rounded-xl border border-slate-200 dark:border-white/10 hover:border-sky-400"
              >
                ● Circle
              </button>
              <button
                type="button"
                onClick={() => addShapeLayer('pill')}
                className="py-2 rounded-xl border border-slate-200 dark:border-white/10 hover:border-sky-400"
              >
                ▭ Rounded Pill
              </button>
              <button
                type="button"
                onClick={() => addShapeLayer('polaroid')}
                className="py-2 rounded-xl border border-slate-200 dark:border-white/10 hover:border-sky-400"
              >
                Polaroid Frame
              </button>
              <button
                type="button"
                onClick={() => addShapeLayer('glass')}
                className="py-2 rounded-xl border border-sky-500/30 bg-sky-500/10 text-sky-600 dark:text-sky-300 font-semibold hover:bg-sky-500/20"
              >
                Glass Card
              </button>
              <button
                type="button"
                onClick={() => addShapeLayer('divider')}
                className="py-2 rounded-xl border border-slate-200 dark:border-white/10 hover:border-sky-400"
              >
                — Divider Line
              </button>
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-slate-200/70 dark:border-white/10">
            <span className="block font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1">
              <Sticker className="w-3.5 h-3.5" /> AU Stamps & Stickers
            </span>
            <div className="flex flex-wrap gap-1.5">
              {STICKER_PRESETS.map((st) => (
                <button
                  key={st.label}
                  type="button"
                  onClick={() => addStickerLayer(st)}
                  className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-white/5 hover:border-sky-400 font-semibold text-[11px]"
                >
                  {st.label}
                </button>
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const val = customStickerText.trim();
                if (!val) return;
                addStickerLayer({ label: val, color: '#FFFFFF', bgColor: '#0EA5E9' });
                setCustomStickerText('');
              }}
              className="flex gap-1.5 pt-1"
            >
              <input
                value={customStickerText}
                onChange={(e) => setCustomStickerText(e.target.value)}
                placeholder="Custom badge label..."
                className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 outline-none focus:border-sky-400"
              />
              <button
                type="submit"
                className="px-2.5 py-1.5 rounded-lg bg-sky-500 text-slate-950 font-semibold"
              >
                Add
              </button>
            </form>
          </div>
        </>
      )}

      {activeToolTab === 'uploads' && (
        <div className="space-y-3">
          <button
            type="button"
            onClick={() => layerImgUploadRef.current?.click()}
            className="w-full py-2.5 rounded-xl bg-sky-500 text-slate-950 font-semibold flex items-center justify-center gap-1.5 hover:bg-sky-400"
          >
            <ImagePlus className="w-4 h-4" /> Upload Photo Layer
          </button>
          <button
            type="button"
            onClick={() => bgUploadRef.current?.click()}
            className="w-full py-2 rounded-xl border border-slate-200 dark:border-white/15 font-semibold hover:border-sky-400"
          >
            Set Photo as Backdrop
          </button>

          <div>
            <span className="block font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
              Photo AU Background
            </span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setBgImageUrl('');
                  setBgStyle('#FFFFFF');
                }}
                className={`py-2 px-2.5 rounded-xl border flex items-center justify-center gap-2 font-semibold transition-colors ${
                  !bgImageUrl && bgStyle === '#FFFFFF'
                    ? 'border-sky-400 bg-sky-500/10 text-sky-500 dark:text-sky-300'
                    : 'border-slate-200 dark:border-white/15 hover:border-sky-400'
                }`}
              >
                <span className="w-4 h-4 rounded-md bg-white border border-slate-300 shrink-0" />
                White BG
              </button>
              <button
                type="button"
                onClick={() => {
                  setBgImageUrl('');
                  setBgStyle('#000000');
                }}
                className={`py-2 px-2.5 rounded-xl border flex items-center justify-center gap-2 font-semibold transition-colors ${
                  !bgImageUrl && bgStyle === '#000000'
                    ? 'border-sky-400 bg-sky-500/10 text-sky-500 dark:text-sky-300'
                    : 'border-slate-200 dark:border-white/15 hover:border-sky-400'
                }`}
              >
                <span className="w-4 h-4 rounded-md bg-black border border-white/25 shrink-0" />
                Black BG
              </button>
            </div>
          </div>

          {assets.length > 0 ? (
            <div>
              <span className="block font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                Project Assets (Click to Insert)
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                {assets.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => addImageLayer(a.url)}
                    className="aspect-square rounded-xl overflow-hidden border border-slate-200 dark:border-white/10 hover:border-sky-400 transition-transform active:scale-95"
                    title={`Insert ${a.name}`}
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
          ) : (
            <p className="text-slate-400 text-center py-4">
              Upload photos above or save assets in your project to reuse them here.
            </p>
          )}
        </div>
      )}

      {activeToolTab === 'background' && (
        <>
          <div>
            <span className="block font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
              Background Presets
            </span>
            <div className="space-y-1.5">
              {BG_PRESETS.map((bg) => (
                <button
                  key={bg.label}
                  type="button"
                  onClick={() => setBgStyle(bg.value)}
                  className={`w-full p-2 rounded-xl border flex items-center gap-2.5 transition-colors ${
                    bgStyle === bg.value
                      ? 'border-sky-400 bg-sky-500/10'
                      : 'border-slate-200 dark:border-white/10 hover:border-sky-400'
                  }`}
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

          <div className="p-2.5 rounded-xl border border-slate-200 dark:border-white/10 space-y-2">
            <span className="block font-semibold text-slate-500 dark:text-slate-400">
              Custom Gradient Builder
            </span>
            <div className="flex items-center justify-between gap-2">
              <label className="flex items-center gap-1.5">
                <span>Start</span>
                <input
                  type="color"
                  value={gradColorA}
                  onChange={(e) => {
                    setGradColorA(e.target.value);
                    applyCustomGradient(e.target.value, gradColorB, gradAngle);
                  }}
                  className="w-7 h-6 rounded bg-transparent cursor-pointer"
                />
              </label>
              <label className="flex items-center gap-1.5">
                <span>End</span>
                <input
                  type="color"
                  value={gradColorB}
                  onChange={(e) => {
                    setGradColorB(e.target.value);
                    applyCustomGradient(gradColorA, e.target.value, gradAngle);
                  }}
                  className="w-7 h-6 rounded bg-transparent cursor-pointer"
                />
              </label>
            </div>
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-slate-400">Angle</span>
                <span className="font-mono-nums">{gradAngle}°</span>
              </div>
              <input
                type="range"
                min={0}
                max={360}
                value={gradAngle}
                onChange={(e) => {
                  const ang = Number(e.target.value);
                  setGradAngle(ang);
                  applyCustomGradient(gradColorA, gradColorB, ang);
                }}
                className="w-full accent-sky-500"
              />
            </div>
          </div>

          <div className="flex items-center justify-between">
            <span className="font-semibold text-slate-500 dark:text-slate-400">Solid Color</span>
            <input
              type="color"
              value={bgStyle.startsWith('#') ? bgStyle : '#0B132B'}
              onChange={(e) => setBgStyle(e.target.value)}
              className="w-8 h-7 rounded cursor-pointer bg-transparent"
            />
          </div>

          <div className="space-y-2 pt-2 border-t border-slate-200/70 dark:border-white/10">
            <span className="block font-semibold text-slate-500 dark:text-slate-400">
              Background Photo
            </span>
            <button
              type="button"
              onClick={() => bgUploadRef.current?.click()}
              className="w-full py-2 rounded-xl bg-sky-500/15 text-sky-500 dark:text-sky-300 font-semibold hover:bg-sky-500/25"
            >
              Upload Photo Backdrop
            </button>
            {bgImageUrl && (
              <button
                type="button"
                onClick={() => setBgImageUrl('')}
                className="w-full py-1.5 rounded-xl border border-rose-500/30 text-rose-400 text-[11px]"
              >
                Remove Photo Backdrop
              </button>
            )}
          </div>
        </>
      )}

      {activeToolTab === 'filters' && (
        <div className="space-y-3">
          <div>
            <span className="block font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
              Photo Filter Presets
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              {Object.entries(FILTER_PRESETS).map(([key, fp]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setBrightness(fp.b);
                    setContrast(fp.c);
                    setSaturation(fp.s);
                    setGrayscale(fp.g);
                    setSepia(fp.sep);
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
            ['Sepia Warmth', sepia, setSepia, 0, 100, '%'],
            ['Backdrop Blur', blurPx, setBlurPx, 0, 16, 'px'],
          ].map(([label, val, setter, min, max, unit]) => (
            <div key={String(label)}>
              <div className="flex justify-between mb-1">
                <span className="text-slate-500 dark:text-slate-400">{String(label)}</span>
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
          {layers.length === 0 ? (
            <p className="text-slate-400 text-center py-6">No layers yet.</p>
          ) : (
            layers
              .slice()
              .reverse()
              .map((l) => (
                <div
                  key={l.id}
                  onClick={() => setSelectedLayerId(l.id)}
                  className={`w-full px-2.5 py-2 rounded-xl border text-left flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                    selectedLayerId === l.id
                      ? 'border-sky-400 bg-sky-500/15 text-sky-600 dark:text-sky-300'
                      : 'border-slate-200 dark:border-white/10 hover:border-sky-400/40'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="font-medium truncate">{layerSummary(l)}</div>
                    <div className="text-[10px] opacity-60 uppercase">{l.kind}</div>
                  </div>
                  <div
                    className="flex items-center gap-0.5 shrink-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => moveLayer(1, l.id)}
                      className="p-1 rounded hover:bg-white/10"
                      title="Move up"
                    >
                      <ArrowUp className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveLayer(-1, l.id)}
                      className="p-1 rounded hover:bg-white/10"
                      title="Move down"
                    >
                      <ArrowDown className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleLayerHidden(l.id)}
                      className="p-1 rounded hover:bg-white/10"
                      title={l.hidden ? 'Show layer' : 'Hide layer'}
                    >
                      {l.hidden ? (
                        <EyeOff className="w-3 h-3 text-amber-400" />
                      ) : (
                        <Eye className="w-3 h-3" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleLayerLock(l.id)}
                      className="p-1 rounded hover:bg-white/10"
                      title={l.locked ? 'Unlock layer' : 'Lock layer'}
                    >
                      {l.locked ? (
                        <Lock className="w-3 h-3 text-amber-400" />
                      ) : (
                        <Unlock className="w-3 h-3" />
                      )}
                    </button>
                  </div>
                </div>
              ))
          )}
        </div>
      )}
    </div>
  );

  const renderInspectorContent = () => (
    <div className="p-3.5 overflow-y-auto space-y-3 text-xs flex-1">
      <div className="flex items-center justify-between">
        <span className="font-semibold text-slate-400 uppercase tracking-wide text-[10.5px]">
          Layer Inspector
        </span>
        {selectedLayer && (
          <button
            type="button"
            onClick={() => toggleLayerLock(selectedLayer.id)}
            className={`px-2 py-0.5 rounded-lg border text-[11px] flex items-center gap-1 ${
              selectedLayer.locked
                ? 'border-amber-400/50 bg-amber-500/15 text-amber-400'
                : 'border-slate-200 dark:border-white/10 text-slate-400'
            }`}
          >
            {selectedLayer.locked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
            {selectedLayer.locked ? 'Locked' : 'Lock'}
          </button>
        )}
      </div>

      {!selectedLayer ? (
        <p className="text-slate-400 py-8 text-center leading-relaxed">
          Click any layer on the stage to resize, rotate, align, or style it. Double-click text to
          type directly on the canvas.
        </p>
      ) : (
        <div className="space-y-3">
          {/* Quick Order & Actions */}
          <div className="grid grid-cols-5 gap-1">
            <button
              type="button"
              onClick={() => moveLayer('front')}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-white/10 flex justify-center hover:border-sky-400"
              title="Bring to Front"
            >
              <ChevronsUp className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => moveLayer(1)}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-white/10 flex justify-center hover:border-sky-400"
              title="Bring Forward"
            >
              <ArrowUp className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => moveLayer(-1)}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-white/10 flex justify-center hover:border-sky-400"
              title="Send Backward"
            >
              <ArrowDown className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => moveLayer('back')}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-white/10 flex justify-center hover:border-sky-400"
              title="Send to Back"
            >
              <ChevronsDown className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={duplicateLayer}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-white/10 flex justify-center hover:border-sky-400"
              title="Duplicate (Ctrl+D)"
            >
              <Copy className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Canva Position / Page Alignment */}
          <div className="p-2 rounded-xl bg-slate-50/70 dark:bg-white/[0.03] border border-slate-200/70 dark:border-white/10 space-y-1.5">
            <span className="block text-[10.5px] font-semibold text-slate-400">
              Align to Page
            </span>
            <div className="grid grid-cols-6 gap-1">
              <button
                type="button"
                onClick={() => updateSelectedLayer({ x: 18 }, true)}
                className="p-1.5 rounded-lg border border-slate-200 dark:border-white/10 flex justify-center hover:border-sky-400"
                title="Align Left"
              >
                <AlignHorizontalJustifyStart className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => updateSelectedLayer({ x: 50 }, true)}
                className="p-1.5 rounded-lg border border-slate-200 dark:border-white/10 flex justify-center hover:border-sky-400"
                title="Center Horizontally"
              >
                <AlignHorizontalJustifyCenter className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => updateSelectedLayer({ x: 82 }, true)}
                className="p-1.5 rounded-lg border border-slate-200 dark:border-white/10 flex justify-center hover:border-sky-400"
                title="Align Right"
              >
                <AlignHorizontalJustifyEnd className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => updateSelectedLayer({ y: 18 }, true)}
                className="p-1.5 rounded-lg border border-slate-200 dark:border-white/10 flex justify-center hover:border-sky-400"
                title="Align Top"
              >
                <AlignVerticalJustifyStart className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => updateSelectedLayer({ y: 50 }, true)}
                className="p-1.5 rounded-lg border border-slate-200 dark:border-white/10 flex justify-center hover:border-sky-400"
                title="Center Vertically"
              >
                <AlignVerticalJustifyCenter className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => updateSelectedLayer({ y: 82 }, true)}
                className="p-1.5 rounded-lg border border-slate-200 dark:border-white/10 flex justify-center hover:border-sky-400"
                title="Align Bottom"
              >
                <AlignVerticalJustifyEnd className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {selectedLayer.kind === 'text' && (
            <>
              <textarea
                value={selectedLayer.text}
                onChange={(e) => updateSelectedLayer({ text: e.target.value })}
                rows={3}
                className="w-full px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 outline-none resize-none focus:border-sky-400"
              />

              <div className="grid grid-cols-6 gap-1">
                <button
                  type="button"
                  onClick={() => updateSelectedLayer({ bold: !selectedLayer.bold }, true)}
                  className={`py-1.5 rounded-lg border font-bold ${
                    selectedLayer.bold
                      ? 'border-sky-400 bg-sky-500/15 text-sky-500 dark:text-sky-300'
                      : 'border-slate-200 dark:border-white/10'
                  }`}
                  title="Bold"
                >
                  B
                </button>
                <button
                  type="button"
                  onClick={() => updateSelectedLayer({ italic: !selectedLayer.italic }, true)}
                  className={`py-1.5 rounded-lg border italic ${
                    selectedLayer.italic
                      ? 'border-sky-400 bg-sky-500/15 text-sky-500 dark:text-sky-300'
                      : 'border-slate-200 dark:border-white/10'
                  }`}
                  title="Italic"
                >
                  I
                </button>
                <button
                  type="button"
                  onClick={() => updateSelectedLayer({ uppercase: !selectedLayer.uppercase }, true)}
                  className={`py-1.5 rounded-lg border font-semibold ${
                    selectedLayer.uppercase
                      ? 'border-sky-400 bg-sky-500/15 text-sky-500 dark:text-sky-300'
                      : 'border-slate-200 dark:border-white/10'
                  }`}
                  title="Uppercase"
                >
                  AA
                </button>
                <button
                  type="button"
                  onClick={() => updateSelectedLayer({ align: 'left' }, true)}
                  className={`p-1.5 rounded-lg border flex justify-center ${
                    selectedLayer.align === 'left'
                      ? 'border-sky-400 bg-sky-500/15 text-sky-500 dark:text-sky-300'
                      : 'border-slate-200 dark:border-white/10'
                  }`}
                  title="Align Left"
                >
                  <AlignLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => updateSelectedLayer({ align: 'center' }, true)}
                  className={`p-1.5 rounded-lg border flex justify-center ${
                    !selectedLayer.align || selectedLayer.align === 'center'
                      ? 'border-sky-400 bg-sky-500/15 text-sky-500 dark:text-sky-300'
                      : 'border-slate-200 dark:border-white/10'
                  }`}
                  title="Align Center"
                >
                  <AlignCenter className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => updateSelectedLayer({ align: 'right' }, true)}
                  className={`p-1.5 rounded-lg border flex justify-center ${
                    selectedLayer.align === 'right'
                      ? 'border-sky-400 bg-sky-500/15 text-sky-500 dark:text-sky-300'
                      : 'border-slate-200 dark:border-white/10'
                  }`}
                  title="Align Right"
                >
                  <AlignRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11px] font-semibold text-slate-400">
                    Fonts ({filteredFonts.length})
                  </span>
                </div>
                <div className="relative mb-1.5">
                  <Search className="w-3 h-3 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    value={fontSearch}
                    onChange={(e) => setFontSearch(e.target.value)}
                    placeholder="Search fonts..."
                    className="w-full pl-7 pr-2 py-1 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 outline-none text-[11px]"
                  />
                </div>
                <div className="max-h-36 overflow-y-auto space-y-1 pr-1">
                  {filteredFonts.map((font) => {
                    const isCurrent = selectedLayer.fontFamily === font.id;
                    return (
                      <button
                        key={font.id}
                        type="button"
                        onClick={() => updateSelectedLayer({ fontFamily: font.id }, true)}
                        className={`w-full px-2.5 py-1.5 rounded-lg border text-left flex items-center justify-between transition-colors ${
                          isCurrent
                            ? 'border-sky-400 bg-sky-500/15 text-sky-500 dark:text-sky-300'
                            : 'border-slate-200 dark:border-white/10 hover:border-sky-400/40'
                        }`}
                      >
                        <span className="text-sm truncate" style={{ fontFamily: font.stack }}>
                          {font.label}
                        </span>
                        <span className="text-[10px] opacity-60 shrink-0 ml-2">{font.group}</span>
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
                  min={10}
                  max={72}
                  value={selectedLayer.fontSize}
                  onChange={(e) => updateSelectedLayer({ fontSize: Number(e.target.value) })}
                  className="w-full accent-sky-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <div className="flex justify-between mb-1">
                    <span>Line Height</span>
                    <span className="font-mono-nums">{(selectedLayer.lineHeight || 1.25).toFixed(2)}</span>
                  </div>
                  <input
                    type="range"
                    min={0.9}
                    max={2.0}
                    step={0.05}
                    value={selectedLayer.lineHeight || 1.25}
                    onChange={(e) => updateSelectedLayer({ lineHeight: Number(e.target.value) })}
                    className="w-full accent-sky-500"
                  />
                </div>
                <div>
                  <div className="flex justify-between mb-1">
                    <span>Spacing</span>
                    <span className="font-mono-nums">{selectedLayer.letterSpacing || 0}px</span>
                  </div>
                  <input
                    type="range"
                    min={-2}
                    max={10}
                    step={0.5}
                    value={selectedLayer.letterSpacing || 0}
                    onChange={(e) =>
                      updateSelectedLayer({ letterSpacing: Number(e.target.value) })
                    }
                    className="w-full accent-sky-500"
                  />
                </div>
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
                      selectedLayer.bgColor === 'transparent' ? '#0F172A' : selectedLayer.bgColor
                    }
                    onChange={(e) => updateSelectedLayer({ bgColor: e.target.value })}
                    className="w-7 h-6 rounded bg-transparent cursor-pointer"
                  />
                  <button
                    type="button"
                    onClick={() => updateSelectedLayer({ bgColor: 'transparent' })}
                    className="text-slate-400 hover:text-sky-400"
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
                  max={64}
                  value={selectedLayer.size}
                  onChange={(e) => updateSelectedLayer({ size: Number(e.target.value) })}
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
                <span>Badge Fill</span>
                <div className="flex items-center gap-1.5">
                  <input
                    type="color"
                    value={
                      selectedLayer.bgColor === 'transparent' ? '#0EA5E9' : selectedLayer.bgColor
                    }
                    onChange={(e) => updateSelectedLayer({ bgColor: e.target.value })}
                    className="w-7 h-6 rounded bg-transparent cursor-pointer"
                  />
                  <button
                    type="button"
                    onClick={() => updateSelectedLayer({ bgColor: 'transparent' })}
                    className="text-slate-400 hover:text-sky-400"
                  >
                    None
                  </button>
                </div>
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
                  min={10}
                  max={96}
                  value={selectedLayer.width}
                  onChange={(e) => updateSelectedLayer({ width: Number(e.target.value) })}
                  className="w-full accent-sky-500"
                />
              </div>
              {selectedLayer.kind === 'shape' && selectedLayer.shape !== 'divider' && (
                <div>
                  <div className="flex justify-between mb-1">
                    <span>Height</span>
                    <span className="font-mono-nums">{selectedLayer.height}%</span>
                  </div>
                  <input
                    type="range"
                    min={5}
                    max={96}
                    value={selectedLayer.height}
                    onChange={(e) => updateSelectedLayer({ height: Number(e.target.value) })}
                    className="w-full accent-sky-500"
                  />
                </div>
              )}
              {selectedLayer.kind === 'shape' && selectedLayer.shape !== 'glass' && (
                <div className="flex items-center justify-between">
                  <span>Fill / Frame Color</span>
                  <input
                    type="color"
                    value={selectedLayer.color}
                    onChange={(e) => updateSelectedLayer({ color: e.target.value })}
                    className="w-7 h-6 rounded bg-transparent cursor-pointer"
                  />
                </div>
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
              <div>
                <div className="flex justify-between mb-1">
                  <span>Outline Border</span>
                  <span className="font-mono-nums">{selectedLayer.borderWidth || 0}px</span>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="range"
                    min={0}
                    max={10}
                    value={selectedLayer.borderWidth || 0}
                    onChange={(e) => updateSelectedLayer({ borderWidth: Number(e.target.value) })}
                    className="flex-1 accent-sky-500"
                  />
                  <input
                    type="color"
                    value={selectedLayer.borderColor || '#FFFFFF'}
                    onChange={(e) => updateSelectedLayer({ borderColor: e.target.value })}
                    className="w-6 h-5 rounded bg-transparent cursor-pointer"
                    title="Border color"
                  />
                </div>
              </div>
            </>
          )}

          {/* Common Opacity, Rotation, Flip, Shadow */}
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => updateSelectedLayer({ shadow: !selectedLayer.shadow }, true)}
              className={`py-1.5 rounded-lg border font-medium transition-colors ${
                selectedLayer.shadow
                  ? 'border-sky-400 bg-sky-500/15 text-sky-500 dark:text-sky-300'
                  : 'border-slate-200 dark:border-white/10'
              }`}
            >
              Drop Shadow
            </button>
            <button
              type="button"
              onClick={() => updateSelectedLayer({ flipX: !selectedLayer.flipX }, true)}
              className={`py-1.5 rounded-lg border font-medium flex items-center justify-center gap-1 transition-colors ${
                selectedLayer.flipX
                  ? 'border-sky-400 bg-sky-500/15 text-sky-500 dark:text-sky-300'
                  : 'border-slate-200 dark:border-white/10'
              }`}
            >
              <FlipHorizontal2 className="w-3.5 h-3.5" /> Flip
            </button>
          </div>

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
              min={-180}
              max={180}
              value={selectedLayer.rotation}
              onChange={(e) => updateSelectedLayer({ rotation: Number(e.target.value) })}
              className="w-full accent-sky-500"
            />
          </div>

          <button
            type="button"
            onClick={deleteLayer}
            className="w-full py-2 rounded-xl border border-rose-500/30 text-rose-400 font-semibold flex items-center justify-center gap-1.5 hover:bg-rose-500/10"
          >
            <Trash2 className="w-3.5 h-3.5" /> Delete Layer
          </button>
        </div>
      )}
    </div>
  );

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-md flex items-center justify-center p-1.5 sm:p-4 au-fade-in"
      onClick={() => setCanvaModalOpen(false)}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-w-6xl w-full h-[96dvh] lg:h-[90dvh] rounded-[24px] au-glass-surface border border-slate-200/80 dark:border-white/15 flex flex-col overflow-hidden au-sheet-up"
      >
        {/* Top Canva Bar */}
        <div className="px-3 sm:px-5 py-2.5 border-b border-slate-200/75 dark:border-white/10 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-sky-500/25 to-indigo-500/25 border border-sky-400/30 text-sky-500 dark:text-sky-300 flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold font-display truncate">Mini Canva Studio</h2>
                <span className="hidden sm:inline text-[11px] font-mono-nums text-slate-400">
                  {ASPECT_DIMS[aspect].w}×{ASPECT_DIMS[aspect].h}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 hidden md:block">
                Drag corners to resize · Drag knob to rotate · Double-click text to edit
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              disabled={history.length === 0}
              onClick={undoLayerChange}
              className="p-1.5 sm:px-2.5 sm:py-1.5 rounded-xl border border-slate-200/80 dark:border-white/12 text-xs flex items-center gap-1 disabled:opacity-35 hover:border-sky-400 transition-colors"
              title="Undo (Ctrl+Z)"
            >
              <Undo2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Undo</span>
            </button>
            <button
              type="button"
              disabled={future.length === 0}
              onClick={redoLayerChange}
              className="p-1.5 sm:px-2.5 sm:py-1.5 rounded-xl border border-slate-200/80 dark:border-white/12 text-xs flex items-center gap-1 disabled:opacity-35 hover:border-sky-400 transition-colors"
              title="Redo (Ctrl+Shift+Z)"
            >
              <Redo2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Redo</span>
            </button>
            <button
              type="button"
              onClick={resetCanvas}
              className="p-1.5 sm:px-2.5 sm:py-1.5 rounded-xl border border-slate-200/80 dark:border-white/12 text-xs flex items-center gap-1 hover:border-sky-400 transition-colors"
              title="Reset layers & filters"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Reset</span>
            </button>
            <button
              type="button"
              disabled={rendering}
              onClick={() => handleAction('download')}
              className="px-2.5 sm:px-3 py-1.5 rounded-xl border border-slate-200/80 dark:border-white/12 text-xs font-semibold flex items-center gap-1.5 hover:border-sky-400 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Download</span>
            </button>
            <button
              type="button"
              disabled={rendering}
              onClick={() => handleAction('asset')}
              className="px-2.5 py-1.5 rounded-xl border border-slate-200/80 dark:border-white/12 text-xs font-semibold hover:border-sky-400 hidden sm:inline-flex"
            >
              Save Asset
            </button>
            {selectedPanel && (
              <button
                type="button"
                disabled={rendering}
                onClick={() => handleAction('apply-panel')}
                className="px-2.5 sm:px-3 py-1.5 rounded-xl bg-sky-500/18 text-sky-600 dark:text-sky-300 text-xs font-semibold flex items-center gap-1 hover:bg-sky-500/28 transition-colors"
              >
                <Check className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Apply to Panel</span>
                <span className="sm:hidden">Apply</span>
              </button>
            )}
            <button
              type="button"
              disabled={rendering}
              onClick={() => handleAction('new-panel')}
              className="px-3 py-1.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-semibold transition-all active:scale-95"
            >
              {rendering ? 'Rendering...' : '+ Insert'}
            </button>
            <button
              type="button"
              onClick={() => setCanvaModalOpen(false)}
              className="p-1.5 rounded-xl text-slate-400 hover:text-slate-900 dark:hover:text-white"
              aria-label="Close Mini Canva"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Main Canva Body */}
        <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden">
          {/* Desktop Left Rail + Tools Panel */}
          <div className="hidden lg:flex w-80 border-r border-slate-200/75 dark:border-white/10 min-h-0 shrink-0">
            <div className="w-16 border-r border-slate-200/75 dark:border-white/10 p-1.5 flex flex-col gap-1 shrink-0">
              {toolTabDefs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveToolTab(tab.id)}
                  className={`py-2.5 px-1 rounded-xl flex flex-col items-center gap-1 text-[10px] font-semibold transition-colors ${
                    activeToolTab === tab.id
                      ? 'bg-sky-500/15 text-sky-600 dark:text-sky-300'
                      : 'text-slate-500 dark:text-slate-400 hover:bg-slate-900/5 dark:hover:bg-white/5'
                  }`}
                >
                  {tab.icon}
                  <span className="truncate max-w-full">{tab.label}</span>
                </button>
              ))}
            </div>
            <div className="flex-1 min-w-0 flex flex-col min-h-0">{renderToolsContent()}</div>
          </div>

          {/* Center Interactive Stage */}
          <div
            ref={stageViewportRef}
            className="flex-1 min-h-[240px] relative bg-slate-100/80 dark:bg-[#050811]/90 flex flex-col items-center justify-center p-3 sm:p-6 overflow-hidden"
            onClick={() => {
              setSelectedLayerId(null);
              setInlineEditId(null);
            }}
          >
            {/* Floating Quick Action Bar when a layer is selected */}
            {selectedLayer && (
              <div
                onClick={(e) => e.stopPropagation()}
                className="mb-2.5 px-2 py-1 rounded-2xl au-glass-bar border border-slate-200/80 dark:border-white/15 flex items-center gap-1 text-[11px] z-20 au-fade-in"
              >
                {selectedLayer.kind === 'text' && (
                  <button
                    type="button"
                    onClick={() => setInlineEditId(selectedLayer.id)}
                    className="px-2 py-1 rounded-lg bg-sky-500/15 text-sky-600 dark:text-sky-300 font-semibold hover:bg-sky-500/25"
                  >
                    Edit Text
                  </button>
                )}
                <button
                  type="button"
                  onClick={duplicateLayer}
                  className="p-1.5 rounded-lg hover:bg-slate-900/5 dark:hover:bg-white/10"
                  title="Duplicate layer"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => moveLayer(1)}
                  className="p-1.5 rounded-lg hover:bg-slate-900/5 dark:hover:bg-white/10"
                  title="Bring forward"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => moveLayer(-1)}
                  className="p-1.5 rounded-lg hover:bg-slate-900/5 dark:hover:bg-white/10"
                  title="Send backward"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => toggleLayerLock(selectedLayer.id)}
                  className="p-1.5 rounded-lg hover:bg-slate-900/5 dark:hover:bg-white/10"
                  title={selectedLayer.locked ? 'Unlock' : 'Lock'}
                >
                  {selectedLayer.locked ? (
                    <Lock className="w-3.5 h-3.5 text-amber-400" />
                  ) : (
                    <Unlock className="w-3.5 h-3.5" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={deleteLayer}
                  className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/15"
                  title="Delete layer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setMobilePane('inspector')}
                  className="lg:hidden px-2 py-1 rounded-lg bg-slate-900/10 dark:bg-white/10 font-semibold"
                >
                  Style
                </button>
              </div>
            )}

            {/* Scaled Artboard Wrapper */}
            <div
              style={{
                width: `${stageDims.w * effectiveScale}px`,
                height: `${stageDims.h * effectiveScale}px`,
              }}
              className="relative shrink-0 flex items-center justify-center"
            >
              <div
                ref={stageRef}
                className="relative overflow-hidden shadow-2xl rounded-xl select-none shrink-0"
                style={{
                  width: `${stageDims.w}px`,
                  height: `${stageDims.h}px`,
                  transform: `scale(${effectiveScale})`,
                  transformOrigin: 'center center',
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
                      filter: `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturation}%) grayscale(${grayscale}%) sepia(${sepia}%) blur(${blurPx}px)`,
                    }}
                  />
                )}

                {/* Canva Smart Alignment Magenta Guides */}
                {snapGuides.x !== null && (
                  <div
                    style={{ left: `${snapGuides.x}%` }}
                    className="absolute inset-y-0 w-px bg-pink-500/90 pointer-events-none z-40"
                  />
                )}
                {snapGuides.y !== null && (
                  <div
                    style={{ top: `${snapGuides.y}%` }}
                    className="absolute inset-x-0 h-px bg-pink-500/90 pointer-events-none z-40"
                  />
                )}

                {layers.map((layer) => {
                  if (layer.hidden) return null;
                  const isSel = selectedLayerId === layer.id;
                  const isInlineEditing = inlineEditId === layer.id;

                  return (
                    <div
                      key={layer.id}
                      onPointerDown={(e) => startDragLayer(e, layer)}
                      onDoubleClick={(e) => {
                        e.stopPropagation();
                        if (layer.kind === 'text' && !layer.locked) {
                          setSelectedLayerId(layer.id);
                          setInlineEditId(layer.id);
                        }
                      }}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedLayerId(layer.id);
                      }}
                      style={{
                        left: `${layer.x}%`,
                        top: `${layer.y}%`,
                        opacity: layer.opacity / 100,
                        transform: `translate(-50%, -50%) rotate(${layer.rotation}deg)`,
                      }}
                      className={`absolute touch-none ${
                        layer.locked ? 'cursor-default' : 'cursor-move'
                      } ${
                        isSel
                          ? 'ring-2 ring-sky-400 ring-offset-2 ring-offset-transparent z-30'
                          : 'hover:ring-1 hover:ring-sky-400/50'
                      }`}
                    >
                      <div
                        style={{
                          transform: layer.flipX ? 'scaleX(-1)' : undefined,
                          filter: layer.shadow ? 'drop-shadow(0 6px 14px rgba(0,0,0,0.42))' : undefined,
                        }}
                      >
                        {layer.kind === 'shape' && (
                          <div
                            style={{
                              width: `${(layer.width / 100) * stageDims.w}px`,
                              height:
                                layer.shape === 'divider'
                                  ? `${Math.max(2, (layer.height / 100) * stageDims.h)}px`
                                  : `${(layer.height / 100) * stageDims.h}px`,
                              backgroundColor:
                                layer.shape === 'polaroid'
                                  ? 'transparent'
                                  : layer.shape === 'glass'
                                    ? 'rgba(255, 255, 255, 0.14)'
                                    : layer.color,
                              backdropFilter:
                                layer.shape === 'glass' ? 'blur(14px) saturate(160%)' : undefined,
                              border:
                                layer.shape === 'polaroid'
                                  ? `12px solid ${layer.color}`
                                  : layer.shape === 'glass'
                                    ? `${Math.max(1, layer.borderWidth || 1)}px solid rgba(255,255,255,0.28)`
                                    : layer.borderWidth && layer.borderWidth > 0
                                      ? `${layer.borderWidth}px solid ${layer.borderColor || '#FFFFFF'}`
                                      : undefined,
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
                              border:
                                layer.borderWidth && layer.borderWidth > 0
                                  ? `${layer.borderWidth}px solid ${layer.borderColor || '#FFFFFF'}`
                                  : undefined,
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
                        {layer.kind === 'text' &&
                          (isInlineEditing ? (
                            <textarea
                              autoFocus
                              value={layer.text}
                              onChange={(e) => updateSelectedLayer({ text: e.target.value })}
                              onBlur={() => setInlineEditId(null)}
                              onPointerDown={(e) => e.stopPropagation()}
                              rows={Math.max(1, layer.text.split('\n').length)}
                              style={{
                                color: layer.color,
                                backgroundColor:
                                  layer.bgColor === 'transparent'
                                    ? 'rgba(15, 23, 42, 0.45)'
                                    : layer.bgColor,
                                fontSize: layer.fontSize,
                                fontFamily: resolveCanvaFontMeta(layer.fontFamily).stack,
                                fontWeight: getFontWeight(layer.fontFamily, layer.bold),
                                fontStyle: layer.italic ? 'italic' : 'normal',
                                textAlign: layer.align || 'center',
                                lineHeight: layer.lineHeight || 1.25,
                                letterSpacing: layer.letterSpacing ? `${layer.letterSpacing}px` : undefined,
                              }}
                              className="min-w-[160px] px-2.5 py-1 rounded-lg outline-none ring-2 ring-sky-400 resize-none"
                            />
                          ) : (
                            <div
                              style={{
                                color: layer.color,
                                backgroundColor: layer.bgColor,
                                fontSize: layer.fontSize,
                                fontFamily: resolveCanvaFontMeta(layer.fontFamily).stack,
                                fontWeight: getFontWeight(layer.fontFamily, layer.bold),
                                fontStyle: layer.italic ? 'italic' : 'normal',
                                textTransform: layer.uppercase ? 'uppercase' : 'none',
                                textAlign: layer.align || 'center',
                                lineHeight: layer.lineHeight || 1.25,
                                letterSpacing: layer.letterSpacing ? `${layer.letterSpacing}px` : undefined,
                              }}
                              className="whitespace-pre-wrap px-2.5 py-1 rounded-lg"
                            >
                              {layer.text}
                            </div>
                          ))}
                      </div>

                      {/* Canva Corner Resize Knobs + Bottom Rotate Handle */}
                      {isSel && !layer.locked && !isInlineEditing && (
                        <>
                          {(['-top-1.5 -left-1.5 cursor-nwse-resize', '-top-1.5 -right-1.5 cursor-nesw-resize', '-bottom-1.5 -left-1.5 cursor-nesw-resize', '-bottom-1.5 -right-1.5 cursor-nwse-resize'] as const).map(
                            (pos, idx) => (
                              <span
                                key={idx}
                                onPointerDown={(e) => startResizeCorner(e, layer)}
                                className={`absolute ${pos} w-3 h-3 rounded-full bg-white border-2 border-sky-500 shadow-md`}
                                title="Drag to resize"
                              />
                            )
                          )}
                          <button
                            type="button"
                            onPointerDown={(e) => startRotateHandle(e, layer)}
                            onClick={(e) => e.stopPropagation()}
                            className="absolute -bottom-8 left-1/2 -translate-x-1/2 w-5 h-5 rounded-full bg-white text-slate-900 border border-sky-500 shadow-md flex items-center justify-center cursor-grab active:cursor-grabbing"
                            title="Drag to rotate"
                          >
                            <RotateCw className="w-3 h-3" />
                          </button>
                          {rotatingDeg !== null && (
                            <span className="absolute -bottom-14 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded bg-slate-900/90 text-white text-[10px] font-mono-nums whitespace-nowrap">
                              {rotatingDeg}°
                            </span>
                          )}
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Stage Bottom Zoom Strip */}
            <div
              onClick={(e) => e.stopPropagation()}
              className="mt-2.5 px-2.5 py-1 rounded-xl au-glass-bar border border-slate-200/80 dark:border-white/12 flex items-center gap-2 text-[11px]"
            >
              <button
                type="button"
                onClick={() => setStageZoom((z) => Math.max(0.6, Number((z - 0.1).toFixed(2))))}
                className="p-1 rounded hover:bg-slate-900/5 dark:hover:bg-white/10"
                title="Zoom out stage"
              >
                <Minus className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => setStageZoom(1)}
                className="font-mono-nums font-semibold min-w-[44px] text-center hover:text-sky-400"
                title="Reset stage zoom"
              >
                {Math.round(stageZoom * 100)}%
              </button>
              <button
                type="button"
                onClick={() => setStageZoom((z) => Math.min(1.5, Number((z + 0.1).toFixed(2))))}
                className="p-1 rounded hover:bg-slate-900/5 dark:hover:bg-white/10"
                title="Zoom in stage"
              >
                <Plus className="w-3 h-3" />
              </button>
            </div>
          </div>

          {/* Desktop Right Inspector */}
          <div className="hidden lg:flex w-76 border-l border-slate-200/75 dark:border-white/10 flex-col min-h-0 shrink-0">
            {renderInspectorContent()}
          </div>

          {/* Mobile & Tablet Bottom Tool / Inspector Drawer */}
          <div className="lg:hidden border-t border-slate-200/75 dark:border-white/10 flex flex-col max-h-[36dvh] shrink-0 bg-white/50 dark:bg-white/[0.02]">
            <div className="flex items-center gap-1 p-1.5 border-b border-slate-200/75 dark:border-white/10 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden shrink-0">
              {toolTabDefs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setMobilePane('tools');
                    setActiveToolTab(tab.id);
                  }}
                  className={`px-2.5 py-1.5 rounded-xl flex items-center gap-1.5 text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    mobilePane === 'tools' && activeToolTab === tab.id
                      ? 'bg-sky-500/15 text-sky-600 dark:text-sky-300'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                </button>
              ))}
              <button
                type="button"
                onClick={() => setMobilePane('inspector')}
                className={`ml-auto px-2.5 py-1.5 rounded-xl flex items-center gap-1 text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  mobilePane === 'inspector'
                    ? 'bg-sky-500 text-slate-950'
                    : 'border border-slate-200 dark:border-white/15 text-slate-600 dark:text-slate-300'
                }`}
              >
                <Sliders className="w-3.5 h-3.5" />
                <span>Edit Layer</span>
              </button>
            </div>

            {mobilePane === 'inspector' ? renderInspectorContent() : renderToolsContent()}
          </div>
        </div>
      </div>
    </div>
  );
}
