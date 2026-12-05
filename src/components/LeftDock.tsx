import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Eye,
  EyeOff,
  GripVertical,
  History,
  ImagePlus,
  Layers,
  LayoutTemplate,
  Lock,
  Plus,
  Search,
  Trash2,
  Unlock,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { useStudioStore } from '../store/useStudioStore';
import { CATEGORY_LABELS, TEMPLATE_CATALOG } from '../data/templateCatalog';
import { PanelCategory, PlatformHandleKey, Project } from '../types/studio';
import { AvatarCircle } from './templates/sharedPrimitives';
import { readAndCompressImage } from '../lib/imageUtils';

const PLATFORM_HANDLE_FIELDS: { key: PlatformHandleKey; label: string; placeholder: string }[] = [
  { key: 'x', label: 'X / Twitter', placeholder: '@x_handle' },
  { key: 'instagram', label: 'Instagram', placeholder: '@ig.handle' },
  { key: 'tiktok', label: 'TikTok', placeholder: '@tiktok_user' },
  { key: 'discord', label: 'Discord', placeholder: 'display_user' },
  { key: 'threads', label: 'Threads', placeholder: '@threads_id' },
  { key: 'reddit', label: 'Reddit', placeholder: 'u/username' },
];

export function LeftDock({
  project,
}: {
  project: Project;
}) {
  const {
    leftTab,
    setLeftTab,
    selectedPanelIds,
    selectPanel,
    addPanel,
    updatePanel,
    duplicatePanel,
    deletePanel,
    reorderPanels,
    addCharacter,
    updateCharacter,
    duplicateCharacter,
    deleteCharacter,
    moveCharacterOrder,
    assets,
    addAsset,
    deleteAsset,
    createVersionSnapshot,
    restoreVersionSnapshot,
    updateProjectMeta,
    isLeftDockOpen,
    setLeftDockOpen,
    editingCharacterId: editingCharId,
    setEditingCharacterId: setEditingCharId,
    panX,
    panY,
    zoom,
    setPan,
    setStyleModalOpen,
    pushToast,
  } = useStudioStore();

  const [showAssetPickerForChar, setShowAssetPickerForChar] = useState<string | null>(null);
  const [templateFilter, setTemplateFilter] = useState<PanelCategory | 'all'>('all');
  const [templateSearch, setTemplateSearch] = useState('');
  const [versionNote, setVersionNote] = useState('');
  const assetUploadRef = useRef<HTMLInputElement>(null);
  const charAvatarRef = useRef<HTMLInputElement>(null);
  const charCoverRef = useRef<HTMLInputElement>(null);
  const pendingAvatarCharIdRef = useRef<string | null>(null);
  const pendingCoverCharIdRef = useRef<string | null>(null);
  const charCardRefs = useRef<Record<string, HTMLDivElement | null>>({});

  useEffect(() => {
    if (!isLeftDockOpen || leftTab !== 'cast' || !editingCharId) return;
    const raf = window.requestAnimationFrame(() => {
      charCardRefs.current[editingCharId]?.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
      });
    });
    return () => window.cancelAnimationFrame(raf);
  }, [isLeftDockOpen, leftTab, editingCharId, project.characters.length]);

  const selectedPanel = project.panels.find((p) => p.id === selectedPanelIds[0]);

  const filteredTemplates = useMemo(() => {
    const q = templateSearch.trim().toLowerCase();
    return TEMPLATE_CATALOG.filter((t) => {
      if (templateFilter !== 'all' && t.category !== templateFilter) return false;
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) ||
        t.subtitle.toLowerCase().includes(q) ||
        t.skin.toLowerCase().includes(q) ||
        CATEGORY_LABELS[t.category].toLowerCase().includes(q)
      );
    });
  }, [templateFilter, templateSearch]);

  const handleAssetUpload = async (files: FileList | null) => {
    if (!files) return;
    let added = 0;
    for (const file of Array.from(files)) {
      if (!file.type.startsWith('image/')) continue;
      const dataUrl = await readAndCompressImage(file, { maxDimension: 1200, quality: 0.86 });
      addAsset({
        name: file.name,
        kind: 'image',
        mimeType: file.type,
        url: dataUrl,
        folder: 'Uploads',
        tags: ['upload'],
        isFavorite: false,
        sizeBytes: dataUrl.length,
      });
      added++;
    }
    if (added > 0) {
      pushToast({ type: 'success', title: `Added ${added} image(s) to Assets` });
    }
  };

  const tabs: { id: typeof leftTab; label: string; icon: React.ReactNode }[] = [
    { id: 'panels', label: 'Panels', icon: <Layers className="w-4 h-4" /> },
    { id: 'cast', label: 'Cast', icon: <Users className="w-4 h-4" /> },
    { id: 'templates', label: 'Templates', icon: <LayoutTemplate className="w-4 h-4" /> },
    { id: 'assets', label: 'Assets', icon: <ImagePlus className="w-4 h-4" /> },
    { id: 'versions', label: 'History', icon: <History className="w-4 h-4" /> },
  ];

  if (!isLeftDockOpen) return null;

  return (
    <>
      <div
        onClick={() => setLeftDockOpen(false)}
        className="fixed inset-x-0 top-0 bottom-[calc(3.5rem+env(safe-area-inset-bottom))] bg-slate-950/45 backdrop-blur-sm z-[35] lg:hidden au-fade-in"
      />
      <aside className="fixed top-14 bottom-[calc(3.5rem+env(safe-area-inset-bottom))] left-0 w-[86vw] max-w-xs z-40 lg:static lg:inset-auto lg:w-72 xl:w-80 lg:z-auto lg:shadow-none border-r border-slate-200/80 dark:border-white/12 au-glass-surface au-drawer-left lg:animate-none flex flex-col shrink-0 min-h-0">
        {/* Compact Project Name Field & Mobile Close */}
        <div className="px-3 py-2 border-b border-slate-200 dark:border-white/10 flex items-center gap-1.5">
          <input
            value={project.name}
            onChange={(e) => updateProjectMeta(project.id, { name: e.target.value })}
            placeholder="Project title..."
            aria-label="Project title"
            className="flex-1 min-w-0 text-xs font-bold font-display bg-slate-100/70 dark:bg-white/5 border border-transparent focus:border-sky-500 rounded-lg px-2.5 py-1.5 outline-none truncate"
          />
          <button
            type="button"
            onClick={() => setLeftDockOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 shrink-0"
            title="Close tools drawer"
            aria-label="Close tools drawer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Strip */}
        <div className="grid grid-cols-5 border-b border-slate-200 dark:border-white/10 p-1.5 gap-1">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setLeftTab(t.id)}
            className={`py-2 rounded-xl flex flex-col items-center justify-center gap-1 text-[10.5px] font-medium transition-colors ${
              leftTab === t.id
                ? 'bg-sky-500/15 text-sky-600 dark:text-sky-300'
                : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5'
            }`}
          >
            {t.icon}
            <span className="truncate max-w-full">{t.label}</span>
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
        {/* PANELS TAB */}
        {leftTab === 'panels' && (
          <>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Scene Panels ({project.panels.length})
              </span>
              <button
                onClick={() => setStyleModalOpen(true)}
                className="px-2.5 py-1.5 rounded-lg bg-sky-500 text-slate-950 text-xs font-semibold flex items-center gap-1 hover:bg-sky-400 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" /> Add Panel
              </button>
            </div>

            <div className="space-y-2">
              {project.panels.map((pan, idx) => {
                const isSel = selectedPanelIds.includes(pan.id);
                return (
                  <div
                    key={pan.id}
                    onClick={() => {
                      selectPanel(pan.id);
                      setPan(-pan.x + 120, -pan.y + 80);
                    }}
                    className={`p-2.5 rounded-2xl border cursor-pointer transition-all ${
                      isSel
                        ? 'bg-sky-500/10 border-sky-500/60'
                        : 'bg-slate-50 dark:bg-white/[0.03] border-slate-200 dark:border-white/10 hover:border-slate-300 dark:hover:border-white/20'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold truncate">{pan.title}</span>
                      <div
                        className="flex items-center gap-0.5 shrink-0"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {idx > 0 && (
                          <button
                            onClick={() =>
                              reorderPanels(pan.id, project.panels[idx - 1].id)
                            }
                            className="p-1 rounded text-slate-400 hover:text-white"
                            title="Move up"
                          >
                            <ArrowUp className="w-3 h-3" />
                          </button>
                        )}
                        <button
                          onClick={() => updatePanel(pan.id, { hidden: !pan.hidden })}
                          className="p-1 rounded text-slate-400 hover:text-white"
                          title={pan.hidden ? 'Show' : 'Hide'}
                        >
                          {pan.hidden ? (
                            <EyeOff className="w-3 h-3 text-amber-400" />
                          ) : (
                            <Eye className="w-3 h-3" />
                          )}
                        </button>
                        <button
                          onClick={() => updatePanel(pan.id, { locked: !pan.locked })}
                          className="p-1 rounded text-slate-400 hover:text-white"
                          title={pan.locked ? 'Unlock' : 'Lock'}
                        >
                          {pan.locked ? (
                            <Lock className="w-3 h-3 text-amber-400" />
                          ) : (
                            <Unlock className="w-3 h-3" />
                          )}
                        </button>
                        <button
                          onClick={() => duplicatePanel(pan.id)}
                          className="p-1 rounded text-slate-400 hover:text-white"
                          title="Duplicate"
                        >
                          <Copy className="w-3 h-3" />
                        </button>
                        <button
                          onClick={() => deletePanel(pan.id)}
                          className="p-1 rounded text-slate-400 hover:text-rose-400"
                          title="Delete"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-1.5">
                      <span>{CATEGORY_LABELS[pan.category]}</span>
                      <span>·</span>
                      <span className="font-mono-nums">{pan.skin}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {/* CAST TAB */}
        {leftTab === 'cast' && (
          <>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Shared Project Cast ({project.characters.length})
              </span>
              <button
                onClick={() => {
                  const id = addCharacter();
                  setEditingCharId(id);
                }}
                className="px-2.5 py-1.5 rounded-lg bg-sky-500 text-slate-950 text-xs font-semibold flex items-center gap-1 hover:bg-sky-400 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" /> New Character
              </button>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
              Your cast is linked across every panel. Edits to names, handles, or photos update all panels automatically.
            </p>

            <input
              ref={charAvatarRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                const targetId = pendingAvatarCharIdRef.current || editingCharId;
                if (!file || !targetId) return;
                const dataUrl = await readAndCompressImage(file, { maxDimension: 360, quality: 0.85 });
                updateCharacter(targetId, { avatarUrl: dataUrl });
                pushToast({ type: 'success', title: 'Updated character PFP' });
                pendingAvatarCharIdRef.current = null;
                e.target.value = '';
              }}
            />

            <input
              ref={charCoverRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                const targetId = pendingCoverCharIdRef.current || editingCharId;
                if (!file || !targetId) return;
                const dataUrl = await readAndCompressImage(file, { maxDimension: 960, quality: 0.82 });
                updateCharacter(targetId, { coverUrl: dataUrl });
                pushToast({ type: 'success', title: 'Updated profile cover photo' });
                pendingCoverCharIdRef.current = null;
                e.target.value = '';
              }}
            />

            <div className="space-y-2.5">
              {project.characters.map((char, idx) => {
                const isEditing = editingCharId === char.id;
                return (
                  <div
                    key={char.id}
                    ref={(el) => {
                      charCardRefs.current[char.id] = el;
                    }}
                    className="rounded-2xl bg-white/60 dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/10 hover:border-sky-400/40 transition-colors duration-150 p-3 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <button
                          onClick={() => {
                            pendingAvatarCharIdRef.current = char.id;
                            setEditingCharId(char.id);
                            charAvatarRef.current?.click();
                          }}
                          title="Upload character photo"
                        >
                          <AvatarCircle character={char} size={38} />
                        </button>
                        <div className="min-w-0">
                          <div className="text-sm font-semibold truncate">{char.name}</div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            @{char.username || 'handle'} · {char.role || 'Cast'}
                          </div>
                        </div>
                      </div>
                      <button
                        onClick={() => setEditingCharId(isEditing ? null : char.id)}
                        className="px-2 py-1 rounded-lg text-xs font-medium bg-slate-200/70 dark:bg-white/10 hover:bg-sky-500/20"
                      >
                        {isEditing ? 'Done' : 'Edit'}
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        disabled={idx === 0}
                        onClick={() => moveCharacterOrder(char.id, 'up')}
                        className="py-1 rounded-lg bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 text-[11px] disabled:opacity-35 flex items-center justify-center gap-1"
                      >
                        <ArrowUp className="w-3 h-3" /> Move up
                      </button>
                      <button
                        disabled={idx === project.characters.length - 1}
                        onClick={() => moveCharacterOrder(char.id, 'down')}
                        className="py-1 rounded-lg bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 text-[11px] disabled:opacity-35 flex items-center justify-center gap-1"
                      >
                        <ArrowDown className="w-3 h-3" /> Move down
                      </button>
                    </div>

                    {isEditing && (
                      <div className="pt-2.5 border-t border-slate-200 dark:border-white/10 space-y-2.5 text-xs au-fade-in">
                        {/* PFP & Cover Controls */}
                        <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-white/10 space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-[11px] text-slate-500 dark:text-slate-400">
                              Profile Picture (PFP)
                            </span>
                            {char.avatarUrl && (
                              <button
                                onClick={() => updateCharacter(char.id, { avatarUrl: '' })}
                                className="text-[11px] text-rose-400 hover:underline"
                              >
                                Remove
                              </button>
                            )}
                          </div>
                          <div className="flex gap-1.5">
                            <button
                              onClick={() => {
                                pendingAvatarCharIdRef.current = char.id;
                                setEditingCharId(char.id);
                                charAvatarRef.current?.click();
                              }}
                              className="flex-1 py-1.5 rounded-lg bg-sky-500/15 text-sky-500 dark:text-sky-300 font-semibold flex items-center justify-center gap-1 hover:bg-sky-500/25"
                            >
                              <Upload className="w-3 h-3" /> Upload PFP
                            </button>
                            <button
                              onClick={() =>
                                setShowAssetPickerForChar(
                                  showAssetPickerForChar === char.id ? null : char.id
                                )
                              }
                              className="flex-1 py-1.5 rounded-lg border border-slate-200 dark:border-white/15 font-medium hover:border-sky-400"
                            >
                              From Assets
                            </button>
                          </div>
                          {showAssetPickerForChar === char.id && assets.length > 0 && (
                            <div className="grid grid-cols-4 gap-1.5 pt-1 max-h-28 overflow-y-auto">
                              {assets.map((asset) => (
                                <button
                                  key={asset.id}
                                  onClick={() => {
                                    updateCharacter(char.id, { avatarUrl: asset.url });
                                    setShowAssetPickerForChar(null);
                                  }}
                                  className="aspect-square rounded-lg overflow-hidden border border-white/10 hover:border-sky-400"
                                  title={asset.name}
                                >
                                  <img
                                    src={asset.url}
                                    alt={asset.name}
                                    referrerPolicy="no-referrer"
                                    className="w-full h-full object-cover"
                                  />
                                </button>
                              ))}
                            </div>
                          )}
                          <input
                            value={char.avatarUrl.startsWith('data:') ? '' : char.avatarUrl}
                            onChange={(e) =>
                              updateCharacter(char.id, { avatarUrl: e.target.value })
                            }
                            placeholder="Or paste PFP image URL..."
                            className="w-full px-2 py-1 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-white/10 outline-none text-[11px]"
                          />
                          <div className="flex items-center justify-between pt-1 border-t border-slate-200 dark:border-white/10">
                            <button
                              onClick={() => {
                                pendingCoverCharIdRef.current = char.id;
                                setEditingCharId(char.id);
                                charCoverRef.current?.click();
                              }}
                              className="text-[11px] text-sky-400 hover:underline flex items-center gap-1"
                            >
                              <ImagePlus className="w-3 h-3" /> Upload Banner / Cover
                            </button>
                            {char.coverUrl && (
                              <button
                                onClick={() => updateCharacter(char.id, { coverUrl: '' })}
                                className="text-[11px] text-rose-400 hover:underline"
                              >
                                Clear Banner
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <input
                            value={char.name}
                            onChange={(e) =>
                              updateCharacter(char.id, {
                                name: e.target.value,
                                displayName: e.target.value,
                              })
                            }
                            placeholder="Name"
                            className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 outline-none"
                          />
                          <input
                            value={char.nickname}
                            onChange={(e) =>
                              updateCharacter(char.id, { nickname: e.target.value })
                            }
                            placeholder="Nickname"
                            className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 outline-none"
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            value={char.username}
                            onChange={(e) =>
                              updateCharacter(char.id, { username: e.target.value })
                            }
                            placeholder="Default @username"
                            className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 outline-none"
                          />
                          <input
                            value={char.pronouns}
                            onChange={(e) =>
                              updateCharacter(char.id, { pronouns: e.target.value })
                            }
                            placeholder="Pronouns"
                            className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 outline-none"
                          />
                        </div>

                        {/* Platform-specific Usernames */}
                        <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-white/10 space-y-1.5">
                          <span className="block font-semibold text-[11px] text-slate-500 dark:text-slate-400">
                            Usernames per Platform
                          </span>
                          <div className="grid grid-cols-2 gap-1.5">
                            {PLATFORM_HANDLE_FIELDS.map((pf) => (
                              <div key={pf.key} className="space-y-0.5">
                                <span className="block text-[10px] text-slate-400">{pf.label}</span>
                                <input
                                  value={char.platformUsernames?.[pf.key] || ''}
                                  onChange={(e) =>
                                    updateCharacter(char.id, {
                                      platformUsernames: {
                                        ...(char.platformUsernames || {}),
                                        [pf.key]: e.target.value,
                                      },
                                    })
                                  }
                                  placeholder={char.username || pf.placeholder}
                                  className="w-full px-2 py-1 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-white/10 outline-none text-[11px]"
                                />
                              </div>
                            ))}
                          </div>
                        </div>

                        <input
                          value={char.status}
                          onChange={(e) => updateCharacter(char.id, { status: e.target.value })}
                          placeholder="Status (e.g., Active now)"
                          className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 outline-none"
                        />
                        <textarea
                          value={char.bio}
                          onChange={(e) => updateCharacter(char.id, { bio: e.target.value })}
                          placeholder="Character bio..."
                          rows={2}
                          className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 outline-none resize-none"
                        />
                        <div className="flex items-center justify-between pt-1">
                          <label className="flex items-center gap-1.5 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={char.verified}
                              onChange={(e) =>
                                updateCharacter(char.id, { verified: e.target.checked })
                              }
                            />
                            <span>Verified</span>
                          </label>
                          <label className="flex items-center gap-1.5 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={char.isPrivate}
                              onChange={(e) =>
                                updateCharacter(char.id, { isPrivate: e.target.checked })
                              }
                            />
                            <span>Private 🔒</span>
                          </label>
                          <input
                            type="color"
                            value={char.colorTheme || '#38BDF8'}
                            onChange={(e) =>
                              updateCharacter(char.id, { colorTheme: e.target.value })
                            }
                            className="w-6 h-6 rounded cursor-pointer bg-transparent"
                            title="Theme color"
                          />
                        </div>
                        <div className="flex items-center justify-between pt-1">
                          <button
                            onClick={() => duplicateCharacter(char.id)}
                            className="text-sky-400 hover:underline"
                          >
                            Duplicate
                          </button>
                          <button
                            onClick={() => deleteCharacter(char.id)}
                            className="text-rose-400 hover:underline"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}

        {/* TEMPLATES TAB */}
        {leftTab === 'templates' && (
          <>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={templateSearch}
                onChange={(e) => setTemplateSearch(e.target.value)}
                placeholder="Search templates (IG Instant, iMessage, Canva)..."
                className="w-full pl-8 pr-8 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 outline-none focus:border-sky-500"
              />
              {templateSearch && (
                <button
                  onClick={() => setTemplateSearch('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                  title="Clear search"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <select
              value={templateFilter}
              onChange={(e) => setTemplateFilter(e.target.value as PanelCategory | 'all')}
              className="w-full px-3 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 outline-none"
            >
              <option value="all">All Categories ({TEMPLATE_CATALOG.length})</option>
              {(Object.keys(CATEGORY_LABELS) as PanelCategory[]).map((cat) => (
                <option key={cat} value={cat}>
                  {CATEGORY_LABELS[cat]}
                </option>
              ))}
            </select>

            <div className="space-y-2">
              {filteredTemplates.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-6">
                  No templates matched "{templateSearch}".
                </p>
              ) : (
                filteredTemplates.map((tmpl) => (
                  <div
                    key={tmpl.skin}
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.setData(
                        'application/auverse-template',
                        JSON.stringify({
                          category: tmpl.category,
                          skin: tmpl.skin,
                          name: tmpl.name,
                        })
                      );
                      e.dataTransfer.effectAllowed = 'copy';
                    }}
                    className="p-3 rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 space-y-2 cursor-grab active:cursor-grabbing hover:border-sky-400/50 transition-colors"
                    title="Drag onto canvas or tap + Insert New"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold flex items-center gap-1.5 min-w-0">
                        <GripVertical className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate">{tmpl.name}</span>
                      </span>
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: tmpl.accent }}
                      />
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {tmpl.subtitle}
                    </p>
                    <div className="flex gap-1.5">
                      <button
                        onClick={() => {
                          const targetX = Math.max(20, Math.round((-panX + 48) / zoom));
                          const targetY = Math.max(20, Math.round((-panY + 48) / zoom));
                          addPanel(tmpl.category, tmpl.skin, { x: targetX, y: targetY });
                          if (typeof window !== 'undefined' && window.innerWidth < 1024) {
                            setLeftDockOpen(false);
                          }
                        }}
                        className="flex-1 py-1.5 rounded-lg bg-sky-500 text-slate-950 text-[11px] font-semibold hover:bg-sky-400"
                      >
                        + Insert New
                      </button>
                      {selectedPanel && (
                        <button
                          onClick={() =>
                            updatePanel(selectedPanel.id, {
                              category: tmpl.category,
                              skin: tmpl.skin,
                            })
                          }
                          className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/15 text-[11px] font-medium hover:bg-white/10"
                        >
                          Apply
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </>
        )}

        {/* ASSETS TAB */}
        {leftTab === 'assets' && (
          <>
            <input
              ref={assetUploadRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => handleAssetUpload(e.target.files)}
            />
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                handleAssetUpload(e.dataTransfer.files);
              }}
              onClick={() => assetUploadRef.current?.click()}
              className="rounded-2xl border border-dashed border-slate-300 dark:border-white/20 p-5 text-center cursor-pointer hover:border-sky-400 transition-colors"
            >
              <ImagePlus className="w-6 h-6 mx-auto text-sky-400 mb-1.5" />
              <div className="text-xs font-semibold">Drop images or click to upload</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                Use as avatars, post media, or chat wallpapers
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {assets.map((asset) => (
                <div
                  key={asset.id}
                  className="rounded-xl overflow-hidden border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 group"
                >
                  <div className="aspect-square relative bg-slate-900">
                    <img
                      src={asset.url}
                      alt={asset.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    <button
                      onClick={() => deleteAsset(asset.id)}
                      className="absolute top-1.5 right-1.5 p-1 rounded-lg bg-black/60 text-white opacity-0 group-hover:opacity-100 transition-opacity"
                      title="Delete asset"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                  <div className="p-2 space-y-1">
                    <div className="text-[11px] font-medium truncate">{asset.name}</div>
                    {selectedPanel && (
                      <button
                        onClick={() => {
                          if (selectedPanel.category === 'post') {
                            updatePanel(selectedPanel.id, {
                              payload: { ...selectedPanel.payload, postMediaUrl: asset.url },
                            });
                          } else if (selectedPanel.category === 'story' || selectedPanel.category === 'live') {
                            updatePanel(selectedPanel.id, {
                              payload: { ...selectedPanel.payload, storyMediaUrl: asset.url },
                            });
                          } else if (selectedPanel.category === 'story-notes') {
                            updatePanel(selectedPanel.id, {
                              payload: { ...selectedPanel.payload, noteMediaUrl: asset.url },
                            });
                          } else if (selectedPanel.category === 'media' || selectedPanel.category === 'browser-media') {
                            updatePanel(selectedPanel.id, {
                              payload: { ...selectedPanel.payload, mediaAlbumArt: asset.url },
                            });
                          } else {
                            updatePanel(selectedPanel.id, {
                              style: { ...selectedPanel.style, wallpaperUrl: asset.url },
                            });
                          }
                          pushToast({ type: 'success', title: 'Applied asset to selected panel' });
                        }}
                        className="w-full py-1 rounded bg-sky-500/15 text-sky-400 text-[10.5px] font-semibold hover:bg-sky-500/25"
                      >
                        Apply to Panel
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {/* VERSION HISTORY TAB */}
        {leftTab === 'versions' && (
          <>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                createVersionSnapshot(versionNote);
                setVersionNote('');
              }}
              className="space-y-2"
            >
              <input
                value={versionNote}
                onChange={(e) => setVersionNote(e.target.value)}
                placeholder="Snapshot note (e.g., After Ep 01 edit)..."
                className="w-full px-3 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 outline-none focus:border-sky-500"
              />
              <button
                type="submit"
                className="w-full py-2 rounded-xl bg-sky-500 text-slate-950 text-xs font-semibold hover:bg-sky-400 transition-colors"
              >
                Save Restore Point (v{project.version + 1})
              </button>
            </form>

            <div className="space-y-2 pt-2">
              {project.versions.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400 text-center py-6">
                  No restore points yet. Save one before major edits.
                </p>
              ) : (
                project.versions.map((ver) => (
                  <div
                    key={ver.id}
                    className="p-3 rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 space-y-1.5"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold font-mono-nums">v{ver.versionNumber}</span>
                      <span className="text-[11px] text-slate-400">
                        {new Date(ver.createdAt).toLocaleTimeString()}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300">{ver.note}</p>
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[11px] text-slate-400 font-mono-nums">
                        {ver.panelCount} panels
                      </span>
                      <button
                        onClick={() => restoreVersionSnapshot(ver.id)}
                        className="text-xs font-semibold text-sky-400 hover:underline"
                      >
                        Restore
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </>
        )}
      </div>
    </aside>
    </>
  );
}
