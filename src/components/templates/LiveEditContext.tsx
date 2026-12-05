import React, { createContext, useContext, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Camera,
  Copy,
  EyeOff,
  Link2,
  Lock,
  MapPin,
  Move,
  Music2,
  Play,
  RotateCw,
  Timer,
  Trash2,
  Upload,
  Volume2,
  X,
} from 'lucide-react';
import {
  Character,
  ComponentTransformStyle,
  OverlayElement,
  Panel,
  PanelPayload,
  PanelStyleSettings,
} from '../../types/studio';
import { readAndCompressImage } from '../../lib/imageUtils';

export interface LiveEditContextValue {
  editable: boolean;
  panel: Panel;
  selectedComponentId: string | null;
  onSelectComponent: (id: string | null) => void;
  onUpdatePayload: (patch: Partial<PanelPayload>, recordHistory?: boolean) => void;
  onUpdateStyle: (patch: Partial<PanelStyleSettings>, recordHistory?: boolean) => void;
  onUpdateComponentStyle: (
    componentId: string,
    patch: Partial<ComponentTransformStyle>,
    recordHistory?: boolean
  ) => void;
  onUpdateCharacter: (charId: string, patch: Partial<Character>) => void;
  onUpdateOverlayElement: (
    elementId: string,
    patch: Partial<OverlayElement>,
    recordHistory?: boolean
  ) => void;
  onDuplicateOverlayElement: (elementId: string) => void;
  onDeleteOverlayElement: (elementId: string) => void;
}

const noop = () => {};

const LiveEditContext = createContext<LiveEditContextValue>({
  editable: false,
  panel: {} as Panel,
  selectedComponentId: null,
  onSelectComponent: noop,
  onUpdatePayload: noop,
  onUpdateStyle: noop,
  onUpdateComponentStyle: noop,
  onUpdateCharacter: noop,
  onUpdateOverlayElement: noop,
  onDuplicateOverlayElement: noop,
  onDeleteOverlayElement: noop,
});

export function LiveEditProvider({
  value,
  children,
}: {
  value: LiveEditContextValue;
  children: React.ReactNode;
}) {
  return <LiveEditContext.Provider value={value}>{children}</LiveEditContext.Provider>;
}

export function useLiveEdit(): LiveEditContextValue {
  return useContext(LiveEditContext);
}

export function getAnimationClass(anim?: string): string {
  if (anim === 'float') return 'au-anim-float';
  if (anim === 'pulse') return 'au-anim-pulse';
  if (anim === 'fade-in') return 'au-anim-fade-in';
  if (anim === 'slide-up') return 'au-anim-slide-up';
  if (anim === 'glow') return 'au-anim-glow';
  return '';
}

export function resolveFontCss(font?: ComponentTransformStyle['fontFamily']): string | undefined {
  if (font === 'jakarta') return "'Plus Jakarta Sans', sans-serif";
  if (font === 'serif') return "Georgia, 'Times New Roman', serif";
  if (font === 'mono') return "'JetBrains Mono', monospace";
  if (font === 'system') return "-apple-system, BlinkMacSystemFont, 'SF Pro Text', sans-serif";
  return undefined;
}

export function getShadowCss(shadow?: ComponentTransformStyle['shadow']): string | undefined {
  if (shadow === 'soft') return '0 6px 18px rgba(0,0,0,0.18)';
  if (shadow === 'elevated') return '0 14px 32px rgba(0,0,0,0.34)';
  if (shadow === 'glow') return '0 0 22px rgba(56,189,248,0.48)';
  return undefined;
}

export function buildComponentInlineStyle(
  comp?: ComponentTransformStyle,
  base?: React.CSSProperties
): React.CSSProperties {
  if (!comp) return base || {};
  const transforms: string[] = [];
  if (comp.x || comp.y) transforms.push(`translate(${comp.x || 0}px, ${comp.y || 0}px)`);
  if (comp.rotation) transforms.push(`rotate(${comp.rotation}deg)`);
  if (comp.scale && comp.scale !== 1) transforms.push(`scale(${comp.scale})`);

  return {
    ...base,
    ...(comp.width ? { width: comp.width } : {}),
    ...(comp.height ? { height: comp.height } : {}),
    ...(transforms.length ? { transform: transforms.join(' ') } : {}),
    ...(typeof comp.zIndex === 'number' ? { zIndex: comp.zIndex, position: 'relative' } : {}),
    ...(typeof comp.opacity === 'number' ? { opacity: comp.opacity / 100 } : {}),
    ...(comp.blur ? { filter: `blur(${comp.blur}px)` } : {}),
    ...(comp.gradient
      ? { backgroundImage: comp.gradient }
      : comp.backgroundColor
        ? { backgroundColor: comp.backgroundColor }
        : {}),
    ...(comp.textColor ? { color: comp.textColor } : {}),
    ...(comp.fontFamily ? { fontFamily: resolveFontCss(comp.fontFamily) } : {}),
    ...(comp.fontSize ? { fontSize: `${comp.fontSize}px` } : {}),
    ...(comp.shadow && comp.shadow !== 'none' ? { boxShadow: getShadowCss(comp.shadow) } : {}),
  };
}

export function LiveText({
  value,
  onCommit,
  componentId,
  as = 'span',
  className = '',
  style,
  placeholder = 'Edit text...',
  multiline = false,
  hidePlaceholderWhenClean = false,
}: {
  value: string;
  onCommit: (next: string) => void;
  componentId?: string;
  as?: 'span' | 'div' | 'p' | 'h1' | 'h2' | 'h3';
  className?: string;
  style?: React.CSSProperties;
  placeholder?: string;
  multiline?: boolean;
  hidePlaceholderWhenClean?: boolean;
}) {
  const autoId = useId();
  const resolvedId = componentId || `lt:${autoId}`;
  const {
    editable,
    panel,
    selectedComponentId,
    onSelectComponent,
    onUpdateComponentStyle,
  } = useLiveEdit();
  const compStyle = panel?.style?.componentStyles?.[resolvedId];
  const elRef = useRef<HTMLElement>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [toolbarPos, setToolbarPos] = useState<{ top: number; left: number } | null>(null);

  useEffect(() => {
    const el = elRef.current;
    if (!el || isEditing) return;
    const textVal = value ?? '';
    if (el.innerText !== textVal) {
      el.innerText = textVal;
    }
  }, [value, isEditing]);

  const isSelected = Boolean(editable && selectedComponentId === resolvedId);

  useEffect(() => {
    if (!isSelected || !elRef.current || typeof window === 'undefined') {
      setToolbarPos(null);
      return;
    }
    const updatePos = () => {
      const rect = elRef.current?.getBoundingClientRect();
      if (!rect) return;
      const top = rect.top > 56 ? rect.top - 42 : rect.bottom + 8;
      const left = Math.max(12, Math.min(window.innerWidth - 310, rect.left));
      setToolbarPos({ top, left });
    };
    updatePos();
    window.addEventListener('scroll', updatePos, true);
    window.addEventListener('resize', updatePos);
    return () => {
      window.removeEventListener('scroll', updatePos, true);
      window.removeEventListener('resize', updatePos);
    };
  }, [isSelected, value, compStyle?.fontSize]);

  if (compStyle?.hidden) return null;

  const animClass = getAnimationClass(compStyle?.animation);
  const mergedStyle = buildComponentInlineStyle(compStyle, style);
  const wrapClass = multiline ? 'whitespace-pre-wrap break-words' : '';

  if (!editable) {
    if (hidePlaceholderWhenClean && !value) return null;
    const Tag = as;
    return (
      <Tag className={`${wrapClass} ${className} ${animClass}`.trim()} style={mergedStyle}>
        {value || placeholder}
      </Tag>
    );
  }

  const isLocked = Boolean(compStyle?.locked);
  const Tag = as;

  const fontOptions: Array<{ id: NonNullable<ComponentTransformStyle['fontFamily']>; label: string }> = [
    { id: 'system', label: 'Sans' },
    { id: 'jakarta', label: 'Jakarta' },
    { id: 'serif', label: 'Serif' },
    { id: 'mono', label: 'Mono' },
  ];

  const currentFont = compStyle?.fontFamily || 'system';
  const currentFontSize = compStyle?.fontSize || 14;

  return (
    <>
      <Tag
        ref={elRef as any}
        contentEditable={!isLocked}
        suppressContentEditableWarning
        data-stop-canvas-drag="true"
        data-placeholder={placeholder}
        spellCheck={false}
        onPointerDown={(e: React.PointerEvent) => {
          e.stopPropagation();
          onSelectComponent(resolvedId);
        }}
        onFocus={() => {
          setIsEditing(true);
          onSelectComponent(resolvedId);
        }}
        onBlur={(e: React.FocusEvent<HTMLElement>) => {
          setIsEditing(false);
          const nextText = e.currentTarget.innerText.replace(/\n$/, '');
          if (nextText !== (value ?? '')) {
            onCommit(nextText);
          }
        }}
        onKeyDown={(e: React.KeyboardEvent<HTMLElement>) => {
          e.stopPropagation();
          if (!multiline && e.key === 'Enter') {
            e.preventDefault();
            e.currentTarget.blur();
          }
          if (e.key === 'Escape') {
            if (elRef.current) elRef.current.innerText = value ?? '';
            e.currentTarget.blur();
            onSelectComponent(null);
          }
        }}
        style={mergedStyle}
        className={`${wrapClass} ${className} ${animClass} outline-none transition-[box-shadow,outline] cursor-text empty:before:content-[attr(data-placeholder)] empty:before:opacity-45 ${
          isSelected
            ? 'ring-1 ring-sky-400 rounded-[4px] bg-sky-500/10'
            : 'hover:outline hover:outline-1 hover:outline-dashed hover:outline-sky-400/55 rounded-[3px]'
        } ${isLocked ? 'cursor-not-allowed opacity-80' : ''}`.trim()}
        title={isLocked ? 'Locked text' : 'Click to edit text, font, size & color'}
      >
        {value}
      </Tag>

      {isSelected &&
        toolbarPos &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            data-stop-canvas-drag="true"
            onPointerDown={(e) => e.stopPropagation()}
            onMouseDown={(e) => {
              const target = e.target as HTMLElement;
              if (target.tagName !== 'INPUT' && target.tagName !== 'SELECT') {
                e.preventDefault();
              }
            }}
            style={{ top: toolbarPos.top, left: toolbarPos.left }}
            className="fixed z-[9999] flex items-center gap-1 px-2 py-1 rounded-xl bg-slate-950/95 backdrop-blur-md border border-white/20 text-white shadow-2xl text-[11px] select-none"
          >
            <select
              value={currentFont}
              onChange={(e) =>
                onUpdateComponentStyle(resolvedId, {
                  fontFamily: e.target.value as ComponentTransformStyle['fontFamily'],
                })
              }
              className="px-1.5 py-0.5 rounded-md bg-slate-900 border border-white/15 text-[10.5px] font-medium outline-none"
              title="Font family"
            >
              {fontOptions.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.label}
                </option>
              ))}
            </select>

            <div className="flex items-center rounded-md bg-slate-900 border border-white/15 overflow-hidden">
              <button
                type="button"
                onClick={() =>
                  onUpdateComponentStyle(resolvedId, {
                    fontSize: Math.max(8, currentFontSize - 1),
                  })
                }
                className="px-1.5 py-0.5 hover:bg-white/10 font-bold"
                title="Decrease font size"
              >
                -
              </button>
              <span className="px-1 text-[10px] font-mono-nums opacity-85">
                {compStyle?.fontSize ? `${compStyle.fontSize}px` : 'Auto'}
              </span>
              <button
                type="button"
                onClick={() =>
                  onUpdateComponentStyle(resolvedId, {
                    fontSize: Math.min(72, currentFontSize + 1),
                  })
                }
                className="px-1.5 py-0.5 hover:bg-white/10 font-bold"
                title="Increase font size"
              >
                +
              </button>
            </div>

            <label
              className="flex items-center gap-1 px-1 py-0.5 rounded-md bg-slate-900 border border-white/15 cursor-pointer"
              title="Text color"
            >
              <span className="text-[10px] font-bold">A</span>
              <input
                type="color"
                value={compStyle?.textColor || '#ffffff'}
                onChange={(e) =>
                  onUpdateComponentStyle(resolvedId, { textColor: e.target.value }, false)
                }
                className="w-4 h-4 rounded cursor-pointer bg-transparent border-0 p-0"
              />
            </label>

            <label
              className="flex items-center gap-1 px-1 py-0.5 rounded-md bg-slate-900 border border-white/15 cursor-pointer"
              title="Highlight / Background color"
            >
              <span className="text-[10px] font-bold opacity-80">Bg</span>
              <input
                type="color"
                value={compStyle?.backgroundColor || '#0f172a'}
                onChange={(e) =>
                  onUpdateComponentStyle(
                    resolvedId,
                    { backgroundColor: e.target.value, gradient: '' },
                    false
                  )
                }
                className="w-4 h-4 rounded cursor-pointer bg-transparent border-0 p-0"
              />
            </label>

            <button
              type="button"
              onClick={() =>
                onUpdateComponentStyle(resolvedId, {
                  fontFamily: undefined,
                  fontSize: undefined,
                  textColor: undefined,
                  backgroundColor: undefined,
                  gradient: undefined,
                })
              }
              className="px-1.5 py-0.5 rounded-md hover:bg-white/10 text-[10px] text-slate-300"
              title="Reset text styling"
            >
              Reset
            </button>

            <button
              type="button"
              onClick={() => onSelectComponent(null)}
              className="p-0.5 rounded hover:bg-white/10 text-slate-400 hover:text-white"
              title="Done"
            >
              <X className="w-3 h-3" />
            </button>
          </div>,
          document.body
        )}
    </>
  );
}

export function LiveUiLabel({
  labelKey,
  fallback,
  componentId,
  className = '',
  as = 'span',
  style,
}: {
  labelKey: string;
  fallback: string;
  componentId?: string;
  className?: string;
  as?: 'span' | 'div' | 'p' | 'h1' | 'h2' | 'h3';
  style?: React.CSSProperties;
}) {
  const { panel, onUpdatePayload } = useLiveEdit();
  const val = panel?.payload?.uiLabels?.[labelKey] ?? fallback;
  return (
    <LiveText
      componentId={componentId || `lbl:${labelKey}`}
      as={as}
      value={val}
      onCommit={(next) =>
        onUpdatePayload({
          uiLabels: {
            ...(panel?.payload?.uiLabels || {}),
            [labelKey]: next,
          },
        })
      }
      className={className}
      style={style}
      placeholder={fallback}
    />
  );
}

export function EditableImage({
  src,
  alt = 'Image',
  onChangeUrl,
  className = '',
  imgClassName = 'w-full h-full object-cover',
  placeholder,
  componentId,
  actionClassName = 'top-2 right-2',
}: {
  src?: string;
  alt?: string;
  onChangeUrl: (nextUrl: string) => void;
  className?: string;
  imgClassName?: string;
  placeholder?: React.ReactNode;
  componentId?: string;
  actionClassName?: string;
}) {
  const autoId = useId();
  const resolvedId = componentId || `img:${autoId}`;
  const { editable, panel, selectedComponentId, onSelectComponent } = useLiveEdit();
  const compStyle = panel?.style?.componentStyles?.[resolvedId];
  const fileRef = useRef<HTMLInputElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const [urlDraft, setUrlDraft] = useState(src || '');
  const [menuPos, setMenuPos] = useState<{ top: number; left: number } | null>(null);

  useEffect(() => {
    setUrlDraft(src || '');
  }, [src]);

  const isSelected = Boolean(editable && selectedComponentId === resolvedId);

  useEffect(() => {
    if (!isSelected || !boxRef.current || typeof window === 'undefined') {
      setMenuPos(null);
      return;
    }
    const rect = boxRef.current.getBoundingClientRect();
    setMenuPos({
      top: rect.top > 70 ? rect.top - 48 : rect.bottom + 8,
      left: Math.max(12, Math.min(window.innerWidth - 290, rect.left)),
    });
  }, [isSelected]);

  if (compStyle?.hidden) return null;

  const animClass = getAnimationClass(compStyle?.animation);
  const mergedStyle = buildComponentInlineStyle(compStyle);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await readAndCompressImage(file, { maxDimension: 1200, quality: 0.86 });
    onChangeUrl(dataUrl);
    e.target.value = '';
    onSelectComponent(null);
  };

  const hasExplicitPos = /\b(absolute|fixed|sticky)\b/.test(className);

  return (
    <div
      ref={boxRef}
      style={mergedStyle}
      onClick={
        editable
          ? (e) => {
              e.stopPropagation();
              onSelectComponent(resolvedId);
            }
          : undefined
      }
      data-stop-canvas-drag={editable ? 'true' : undefined}
      className={`${hasExplicitPos ? '' : 'relative'} group/img ${animClass} ${className} ${
        editable
          ? isSelected
            ? 'ring-2 ring-sky-400 cursor-pointer'
            : 'hover:ring-2 hover:ring-sky-400/60 cursor-pointer'
          : ''
      }`.trim()}
      title={editable ? 'Click to upload or replace image' : undefined}
    >
      {src ? (
        <img src={src} alt={alt} referrerPolicy="no-referrer" className={imgClassName} />
      ) : (
        placeholder || null
      )}

      {editable && (
        <>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleFile}
          />
          <button
            type="button"
            data-stop-canvas-drag="true"
            onClick={(e) => {
              e.stopPropagation();
              onSelectComponent(resolvedId);
              fileRef.current?.click();
            }}
            className={`opacity-0 group-hover/img:opacity-100 transition-opacity absolute ${actionClassName} z-20 px-2 py-1 rounded-lg bg-black/75 backdrop-blur-md text-white text-[10px] font-semibold flex items-center gap-1 border border-white/20 shadow-lg`}
          >
            <Camera className="w-3 h-3" />
            <span>{src ? 'Replace' : 'Upload'}</span>
          </button>
        </>
      )}

      {isSelected &&
        menuPos &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            data-stop-canvas-drag="true"
            onPointerDown={(e) => e.stopPropagation()}
            style={{ top: menuPos.top, left: menuPos.left }}
            className="fixed z-[9999] flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-950/95 backdrop-blur-md border border-white/20 text-white shadow-2xl text-[11px]"
          >
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="px-2 py-1 rounded-lg bg-sky-500 text-slate-950 font-semibold flex items-center gap-1 shrink-0"
            >
              <Upload className="w-3 h-3" />
              <span>Upload</span>
            </button>
            <input
              value={urlDraft}
              onChange={(e) => setUrlDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  onChangeUrl(urlDraft.trim());
                  onSelectComponent(null);
                }
              }}
              placeholder="Paste image URL..."
              className="w-32 px-2 py-1 rounded-lg bg-slate-900 border border-white/15 text-[10.5px] outline-none"
            />
            {src && (
              <button
                type="button"
                onClick={() => {
                  onChangeUrl('');
                  onSelectComponent(null);
                }}
                className="px-2 py-1 rounded-lg bg-rose-500/20 text-rose-300 font-semibold shrink-0"
              >
                Remove
              </button>
            )}
            <button
              type="button"
              onClick={() => onSelectComponent(null)}
              className="p-0.5 text-slate-400 hover:text-white"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>,
          document.body
        )}
    </div>
  );
}

export function EditableComponent({
  componentId,
  label,
  className = '',
  style,
  children,
}: {
  componentId: string;
  label?: string;
  className?: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
}) {
  const { editable, panel, selectedComponentId, onSelectComponent } = useLiveEdit();
  const compStyle = panel?.style?.componentStyles?.[componentId];
  if (compStyle?.hidden) return null;

  const animClass = getAnimationClass(compStyle?.animation);
  const mergedStyle = buildComponentInlineStyle(compStyle, style);

  if (!editable) {
    return (
      <div className={`${className} ${animClass}`.trim()} style={mergedStyle}>
        {children}
      </div>
    );
  }

  const isSelected = selectedComponentId === componentId;

  return (
    <div
      data-component-id={componentId}
      onClick={(e) => {
        e.stopPropagation();
        onSelectComponent(componentId);
      }}
      style={mergedStyle}
      className={`${className} ${animClass} relative transition-shadow ${
        isSelected
          ? 'ring-2 ring-sky-400/90 rounded-xl shadow-[0_0_0_3px_rgba(56,189,248,0.18)]'
          : 'hover:ring-1 hover:ring-sky-400/45 rounded-xl'
      }`.trim()}
      title={label ? `Click to select ${label}` : 'Click to select component'}
    >
      {children}
    </div>
  );
}

export function OverlayElementsLayer({ panel }: { panel: Panel }) {
  const {
    editable,
    selectedComponentId,
    onSelectComponent,
    onUpdateOverlayElement,
    onDuplicateOverlayElement,
    onDeleteOverlayElement,
  } = useLiveEdit();

  const elements = panel.payload.overlayElements || [];
  const [dragState, setDragState] = useState<{
    id: string;
    mode: 'move' | 'resize' | 'rotate';
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    origW: number;
    origH: number;
    origRot: number;
  } | null>(null);

  if (elements.length === 0) return null;

  return (
    <div className="absolute inset-0 pointer-events-none z-30 overflow-visible">
      {elements.map((el) => {
        if (el.hidden) return null;
        const compKey = `ov:${el.id}`;
        const isSelected = editable && selectedComponentId === compKey;
        const animClass = getAnimationClass(el.animation);

        const startOp = (e: React.PointerEvent, mode: 'move' | 'resize' | 'rotate') => {
          if (!editable || el.locked) return;
          e.stopPropagation();
          onSelectComponent(compKey);
          try {
            (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
          } catch {
            // ignore
          }
          setDragState({
            id: el.id,
            mode,
            startX: e.clientX,
            startY: e.clientY,
            origX: el.x || 0,
            origY: el.y || 0,
            origW: el.width || 180,
            origH: el.height || 48,
            origRot: el.rotation || 0,
          });
        };

        const onMove = (e: React.PointerEvent) => {
          if (!dragState || dragState.id !== el.id) return;
          e.stopPropagation();
          const dx = e.clientX - dragState.startX;
          const dy = e.clientY - dragState.startY;
          if (dragState.mode === 'move') {
            onUpdateOverlayElement(
              el.id,
              { x: Math.round(dragState.origX + dx), y: Math.round(dragState.origY + dy) },
              false
            );
          } else if (dragState.mode === 'resize') {
            onUpdateOverlayElement(
              el.id,
              {
                width: Math.max(56, Math.round(dragState.origW + dx)),
                ...(el.height ? { height: Math.max(32, Math.round(dragState.origH + dy)) } : {}),
              },
              false
            );
          } else if (dragState.mode === 'rotate') {
            onUpdateOverlayElement(
              el.id,
              { rotation: Math.round(dragState.origRot + dx * 0.8) },
              false
            );
          }
        };

        const onEnd = (e: React.PointerEvent) => {
          if (dragState && dragState.id === el.id) {
            e.stopPropagation();
            try {
              (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
            } catch {
              // ignore
            }
            setDragState(null);
          }
        };

        const boxStyle: React.CSSProperties = {
          left: el.x,
          top: el.y,
          width: el.width,
          height: el.height,
          zIndex: el.zIndex ?? 25,
          opacity: (el.opacity ?? 100) / 100,
          transform: el.rotation ? `rotate(${el.rotation}deg)` : undefined,
          filter: el.blur ? `blur(${el.blur}px)` : undefined,
          boxShadow: el.shadow && el.shadow !== 'none' ? getShadowCss(el.shadow) : undefined,
          fontFamily: resolveFontCss(el.fontFamily),
          color: el.textColor,
          backgroundImage: el.gradient || undefined,
          backgroundColor: el.gradient ? undefined : el.bgColor,
        };

        const renderBody = () => {
          switch (el.type) {
            case 'emoji':
              return (
                <div className="flex items-center justify-center w-full h-full select-none">
                  <LiveText
                    value={el.emoji || '❤️‍🔥'}
                    onCommit={(val) => onUpdateOverlayElement(el.id, { emoji: val })}
                    style={{ fontSize: `${el.fontSize || 42}px`, lineHeight: 1 }}
                  />
                </div>
              );
            case 'poll':
              return (
                <div className="rounded-2xl overflow-hidden shadow-xl border border-black/10 text-slate-900 bg-white">
                  <div className="bg-slate-900 text-white px-3 py-2 text-center font-bold text-[12.5px]">
                    <LiveText
                      value={el.prompt || 'still awake?'}
                      onCommit={(val) => onUpdateOverlayElement(el.id, { prompt: val })}
                    />
                  </div>
                  <div className="grid grid-cols-2 divide-x divide-slate-200 text-[12px] font-semibold">
                    <div className="py-2 px-2 text-center">
                      <LiveText
                        value={el.optionA || 'Yes'}
                        onCommit={(val) => onUpdateOverlayElement(el.id, { optionA: val })}
                      />
                    </div>
                    <div className="py-2 px-2 text-center">
                      <LiveText
                        value={el.optionB || 'No'}
                        onCommit={(val) => onUpdateOverlayElement(el.id, { optionB: val })}
                      />
                    </div>
                  </div>
                </div>
              );
            case 'slider':
              return (
                <div className="rounded-2xl px-3.5 py-2.5 bg-white text-slate-900 shadow-xl space-y-1.5">
                  <div className="text-[12px] font-bold text-center">
                    <LiveText
                      value={el.prompt || 'vibe check'}
                      onCommit={(val) => onUpdateOverlayElement(el.id, { prompt: val })}
                    />
                  </div>
                  <div className="relative h-2 rounded-full bg-slate-200">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-amber-400 via-rose-500 to-violet-500"
                      style={{ width: `${el.sliderValue ?? 75}%` }}
                    />
                    <span
                      className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 text-base"
                      style={{ left: `${el.sliderValue ?? 75}%` }}
                    >
                      {el.sliderEmoji || '🔥'}
                    </span>
                  </div>
                </div>
              );
            case 'question':
              return (
                <div className="rounded-2xl p-3 bg-white text-slate-900 shadow-xl text-center space-y-1.5">
                  <div className="text-[12.5px] font-bold">
                    <LiveText
                      value={el.prompt || 'Ask me anything'}
                      onCommit={(val) => onUpdateOverlayElement(el.id, { prompt: val })}
                    />
                  </div>
                  <div className="rounded-xl bg-slate-100 py-2 px-2.5 text-[11.5px] text-slate-500">
                    <LiveText
                      value={el.text || 'Type something...'}
                      onCommit={(val) => onUpdateOverlayElement(el.id, { text: val })}
                    />
                  </div>
                </div>
              );
            case 'countdown':
              return (
                <div className="rounded-2xl px-3.5 py-2.5 bg-zinc-900 text-white shadow-xl text-center border border-white/15">
                  <div className="flex items-center justify-center gap-1 text-[10.5px] uppercase tracking-wider text-sky-300 font-bold">
                    <Timer className="w-3 h-3" />
                    <LiveText
                      value={el.prompt || 'Countdown'}
                      onCommit={(val) => onUpdateOverlayElement(el.id, { prompt: val })}
                    />
                  </div>
                  <div className="text-[16px] font-extrabold font-mono-nums mt-0.5">
                    <LiveText
                      value={el.targetTime || '04h : 12m'}
                      onCommit={(val) => onUpdateOverlayElement(el.id, { targetTime: val })}
                    />
                  </div>
                </div>
              );
            case 'location':
              return (
                <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11.5px] font-bold tracking-wide shadow-lg w-full justify-center">
                  <MapPin className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                  <LiveText
                    value={el.text || 'NORTH CAMPUS'}
                    onCommit={(val) => onUpdateOverlayElement(el.id, { text: val })}
                  />
                </div>
              );
            case 'link':
              return (
                <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white text-[#007AFF] text-[12px] font-bold shadow-lg w-full justify-center">
                  <Link2 className="w-3.5 h-3.5 shrink-0" />
                  <LiveText
                    value={el.label || 'Read More'}
                    onCommit={(val) => onUpdateOverlayElement(el.id, { label: val })}
                  />
                </div>
              );
            case 'music-sticker':
            case 'music-card':
              return (
                <div className="rounded-2xl p-2.5 flex items-center gap-2.5 shadow-xl border border-white/15">
                  <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-rose-500 to-indigo-600 flex items-center justify-center shrink-0 overflow-hidden">
                    {el.musicAlbumArt ? (
                      <img src={el.musicAlbumArt} alt="Art" className="w-full h-full object-cover" />
                    ) : (
                      <Music2 className="w-4 h-4 text-white" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[12px] font-bold truncate">
                      <LiveText
                        value={el.musicTitle || 'About You'}
                        onCommit={(val) => onUpdateOverlayElement(el.id, { musicTitle: val })}
                      />
                    </div>
                    <div className="text-[10.5px] opacity-75 truncate">
                      <LiveText
                        value={el.musicArtist || 'The 1975'}
                        onCommit={(val) => onUpdateOverlayElement(el.id, { musicArtist: val })}
                      />
                    </div>
                    {el.type === 'music-card' && (
                      <div className="mt-1 h-1 rounded-full bg-white/20 overflow-hidden">
                        <div
                          className="h-full bg-white rounded-full"
                          style={{ width: `${el.musicProgress ?? 60}%` }}
                        />
                      </div>
                    )}
                  </div>
                </div>
              );
            case 'lyrics':
              return (
                <div className="rounded-xl px-3 py-2 text-center italic text-[13px] font-medium leading-snug backdrop-blur-md border border-white/15">
                  <LiveText
                    value={el.musicLyrics || 'do you think i have forgotten about you?'}
                    onCommit={(val) => onUpdateOverlayElement(el.id, { musicLyrics: val })}
                    multiline
                  />
                </div>
              );
            case 'volume':
              return (
                <div className="rounded-full px-3 py-1.5 flex items-center gap-2 border border-white/15">
                  <Volume2 className="w-3.5 h-3.5 shrink-0" />
                  <div className="flex-1 h-1.5 rounded-full bg-white/25 overflow-hidden">
                    <div
                      className="h-full bg-white rounded-full"
                      style={{ width: `${el.volumeLevel ?? 76}%` }}
                    />
                  </div>
                  <span className="text-[10px] font-mono-nums">{el.volumeLevel ?? 76}%</span>
                </div>
              );
            case 'gif':
            case 'image':
            case 'video':
              return (
                <div className="w-full h-full rounded-2xl overflow-hidden border border-white/20 relative flex items-center justify-center bg-slate-900">
                  {el.mediaUrl ? (
                    <img
                      src={el.mediaUrl}
                      alt={el.label || el.type}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="text-center p-2">
                      {el.type === 'video' && <Play className="w-5 h-5 mx-auto mb-1 text-white" />}
                      <div className="text-[11px] font-bold">
                        <LiveText
                          value={el.label || el.type.toUpperCase()}
                          onCommit={(val) => onUpdateOverlayElement(el.id, { label: val })}
                        />
                      </div>
                    </div>
                  )}
                  {el.type === 'gif' && (
                    <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-black/75 text-[9px] font-extrabold text-sky-300">
                      GIF
                    </span>
                  )}
                </div>
              );
            case 'audio':
              return (
                <div className="rounded-full px-3 py-1.5 flex items-center gap-2 shadow-lg">
                  <Play className="w-3.5 h-3.5 fill-current shrink-0" />
                  <div className="flex-1 flex items-center gap-0.5 h-3">
                    {[6, 10, 14, 8, 12, 7, 13, 9, 5, 11].map((h, i) => (
                      <span
                        key={i}
                        style={{ height: `${h}px` }}
                        className="w-[2px] rounded-full bg-current opacity-85"
                      />
                    ))}
                  </div>
                  <LiveText
                    value={el.text || '0:24'}
                    onCommit={(val) => onUpdateOverlayElement(el.id, { text: val })}
                    className="text-[11px] font-mono-nums"
                  />
                </div>
              );
            case 'sticker':
              return (
                <div className="rounded-2xl px-3 py-1.5 flex items-center justify-center gap-1.5 font-extrabold text-[12px] tracking-wide shadow-lg">
                  <LiveText
                    value={el.emoji || '✨'}
                    onCommit={(val) => onUpdateOverlayElement(el.id, { emoji: val })}
                  />
                  <LiveText
                    value={el.text || 'STICKER'}
                    onCommit={(val) => onUpdateOverlayElement(el.id, { text: val })}
                  />
                </div>
              );
            case 'mention':
            case 'hashtag':
              return (
                <div className="rounded-lg px-2.5 py-1 text-center font-bold text-[13px] shadow-md">
                  <LiveText
                    value={el.text || (el.type === 'mention' ? '@username' : '#tag')}
                    onCommit={(val) => onUpdateOverlayElement(el.id, { text: val })}
                  />
                </div>
              );
            case 'button':
            case 'badge':
              return (
                <div
                  className={`${
                    el.type === 'button' ? 'rounded-full px-3.5 py-1.5 text-[12px]' : 'rounded-md px-2.5 py-1 text-[10.5px] tracking-wider'
                  } font-bold text-center shadow-md`}
                >
                  <LiveText
                    value={el.label || 'Label'}
                    onCommit={(val) => onUpdateOverlayElement(el.id, { label: val })}
                  />
                </div>
              );
            case 'text':
            default:
              return (
                <div
                  className="rounded-xl px-2.5 py-1.5 leading-snug font-semibold"
                  style={{ fontSize: `${el.fontSize || 16}px` }}
                >
                  <LiveText
                    value={el.text || 'Tap to edit'}
                    onCommit={(val) => onUpdateOverlayElement(el.id, { text: val })}
                    multiline
                  />
                </div>
              );
          }
        };

        return (
          <div
            key={el.id}
            data-stop-canvas-drag="true"
            style={boxStyle}
            onPointerDown={(e) => startOp(e, 'move')}
            onPointerMove={onMove}
            onPointerUp={onEnd}
            onPointerCancel={onEnd}
            className={`absolute pointer-events-auto ${animClass} ${
              editable ? (el.locked ? 'cursor-not-allowed' : 'cursor-move') : ''
            } ${
              isSelected ? 'ring-2 ring-sky-400 rounded-xl' : editable ? 'hover:ring-1 hover:ring-sky-400/60 rounded-xl' : ''
            }`}
          >
            {isSelected && (
              <div
                data-stop-canvas-drag="true"
                onPointerDown={(e) => e.stopPropagation()}
                className="absolute -top-8 left-0 flex items-center gap-1 px-1.5 py-0.5 rounded-lg bg-slate-900/95 border border-white/15 text-white text-[10px] shadow-xl z-40 whitespace-nowrap"
              >
                <span
                  onPointerDown={(e) => startOp(e, 'move')}
                  className="p-0.5 cursor-grab text-sky-300"
                  title="Drag element"
                >
                  <Move className="w-3 h-3" />
                </span>
                <span
                  onPointerDown={(e) => startOp(e, 'rotate')}
                  className="p-0.5 cursor-ew-resize text-amber-300"
                  title="Drag horizontally to rotate"
                >
                  <RotateCw className="w-3 h-3" />
                </span>
                <button
                  type="button"
                  onClick={() => onDuplicateOverlayElement(el.id)}
                  className="p-0.5 hover:text-sky-300"
                  title="Duplicate layer"
                >
                  <Copy className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateOverlayElement(el.id, { locked: !el.locked })}
                  className="p-0.5 hover:text-amber-300"
                  title="Lock/Unlock"
                >
                  <Lock className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateOverlayElement(el.id, { hidden: true })}
                  className="p-0.5 hover:text-slate-300"
                  title="Hide layer"
                >
                  <EyeOff className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteOverlayElement(el.id)}
                  className="p-0.5 text-rose-400 hover:text-rose-300"
                  title="Delete layer"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            )}

            {renderBody()}

            {isSelected && !el.locked && (
              <div
                data-stop-canvas-drag="true"
                onPointerDown={(e) => startOp(e, 'resize')}
                className="absolute -bottom-1.5 -right-1.5 w-3.5 h-3.5 rounded-full bg-sky-400 border-2 border-slate-950 cursor-nwse-resize z-40"
                title="Resize element"
              />
            )}
          </div>
        );
      })}
    </div>
  );
}
