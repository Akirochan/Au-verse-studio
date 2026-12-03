import React, { useEffect } from 'react';
import {
  ArrowLeft,
  Check,
  Cloud,
  Download,
  Eye,
  Globe,
  Grid,
  LayoutGrid,
  LifeBuoy,
  LogOut,
  Minus,
  Moon,
  Plus,
  Redo2,
  Rows3,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Undo2,
} from 'lucide-react';
import { useStudioStore } from '../store/useStudioStore';
import { UserRole } from '../lib/firestoreSync';
import { LeftDock } from './LeftDock';
import { InfiniteCanvas } from './InfiniteCanvas';
import { RightInspector } from './RightInspector';
import { AiStoryPanel } from './AiStoryPanel';
import { BrandLogo } from './BrandLogo';
import { RoleTag } from './RoleTag';
import { StylePickerModal } from './modals/StylePickerModal';
import { ExportModal } from './modals/ExportModal';
import { SearchModal } from './modals/SearchModal';
import { PreviewModal } from './modals/PreviewModal';
import { MiniCanvaModal } from './modals/MiniCanvaModal';

export function StudioWorkspace({
  userRole,
  isAdmin,
  onSyncNow,
  onSignOut,
  onOpenSupport,
  onOpenAdminPanel,
}: {
  authUser: { uid: string };
  userRole: UserRole;
  isAdmin: boolean;
  onSyncNow: () => void;
  onSignOut: () => void;
  onOpenSupport: () => void;
  onOpenAdminPanel: () => void;
}) {
  const {
    uiTheme,
    setUiTheme,
    setViewMode,
    editorLayout,
    setEditorLayout,
    projects,
    activeProjectId,
    updateProjectMeta,
    zoom,
    setZoom,
    setPan,
    snapGrid,
    toggleSnapGrid,
    past,
    future,
    undo,
    redo,
    saveStatus,
    setExportModalOpen,
    setSearchModalOpen,
    setPreviewModalOpen,
    setCanvaModalOpen,
    isRightInspectorOpen,
    setRightInspectorOpen,
    setPublishModalOpen,
  } = useStudioStore();

  const project = projects.find((p) => p.id === activeProjectId) || projects[0];

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchModalOpen(true);
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)) return;
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [undo, redo, setSearchModalOpen]);

  if (!project) return null;

  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col bg-slate-50 text-slate-900 dark:bg-[#070B14] dark:text-slate-100">
      {/* Top Studio Bar */}
      <header className="h-14 px-4 border-b border-slate-200 dark:border-white/10 bg-white/85 dark:bg-[#0A101F]/90 backdrop-blur-xl flex items-center justify-between gap-4 shrink-0 z-30">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            onClick={() => setViewMode('dashboard')}
            className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-white/10 text-slate-500 dark:text-slate-300 transition-colors"
            title="Back to Projects"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <BrandLogo size={24} showWordmark={false} className="hidden sm:inline-flex" />
          <input
            value={project.name}
            onChange={(e) => updateProjectMeta(project.id, { name: e.target.value })}
            className="text-sm font-bold font-display bg-transparent outline-none border border-transparent focus:border-sky-500 rounded-lg px-2 py-1 min-w-[140px] max-w-[260px] truncate"
          />
          <span className="text-xs text-slate-400 hidden sm:inline-flex items-center gap-1 whitespace-nowrap">
            {saveStatus === 'saved' && <Check className="w-3.5 h-3.5 text-emerald-400" />}
            {saveStatus === 'saving'
              ? 'Saving...'
              : saveStatus === 'syncing'
                ? 'Syncing...'
                : saveStatus === 'offline'
                  ? 'Offline'
                  : 'Saved'}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            disabled={past.length === 0}
            onClick={undo}
            className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-white/10 disabled:opacity-30"
            title="Undo (Ctrl+Z)"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            disabled={future.length === 0}
            onClick={redo}
            className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-white/10 disabled:opacity-30"
            title="Redo (Ctrl+Shift+Z)"
          >
            <Redo2 className="w-4 h-4" />
          </button>
          <button
            onClick={() => setSearchModalOpen(true)}
            className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-white/10 text-xs text-slate-500 dark:text-slate-300 hover:border-sky-400 hidden md:flex items-center gap-2 whitespace-nowrap"
          >
            <Search className="w-3.5 h-3.5" />
            <span>Search</span>
          </button>
          <button
            onClick={() => setCanvaModalOpen(true)}
            className="px-3 py-1.5 rounded-xl border border-sky-500/40 bg-sky-500/10 text-xs font-semibold text-sky-500 dark:text-sky-300 hover:bg-sky-500/20 flex items-center gap-1.5 whitespace-nowrap"
            title="Open Mini Canva Graphic Editor"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Mini Canva</span>
          </button>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => setRightInspectorOpen(!isRightInspectorOpen)}
            className={`px-2.5 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap transition-colors ${
              isRightInspectorOpen
                ? 'border-sky-400 bg-sky-500/15 text-sky-500 dark:text-sky-300'
                : 'border-slate-200 dark:border-white/10 hover:border-sky-400'
            }`}
            title={isRightInspectorOpen ? 'Hide edit panel' : 'Open edit panel'}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span className="hidden md:inline">{isRightInspectorOpen ? 'Edit On' : 'Edit Panel'}</span>
          </button>
          <button
            onClick={onSyncNow}
            className="px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-medium hidden sm:flex items-center gap-1.5 hover:border-sky-400 whitespace-nowrap"
            title="Sync project to cloud"
          >
            <Cloud className="w-3.5 h-3.5 text-sky-400" />
            Sync
          </button>
          {isAdmin && (
            <button
              onClick={onOpenAdminPanel}
              className="p-2 rounded-xl border border-sky-500/40 bg-sky-500/10 text-sky-500 dark:text-sky-300 hover:bg-sky-500/20"
              title="Open Admin Panel"
            >
              <ShieldCheck className="w-4 h-4" />
            </button>
          )}
          <button
            onClick={onSignOut}
            className="p-2 rounded-xl border border-slate-200 dark:border-white/10 hover:border-rose-400 text-slate-400 hover:text-rose-400"
            title="Sign out"
          >
            <LogOut className="w-4 h-4" />
          </button>
          <button
            onClick={() => setUiTheme(uiTheme === 'dark' ? 'light' : 'dark')}
            className="p-2 rounded-xl border border-slate-200 dark:border-white/10 hover:border-sky-400"
            title="Toggle Studio Theme"
          >
            {uiTheme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          <button
            onClick={() => setPreviewModalOpen(true)}
            className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-semibold flex items-center gap-1.5 hover:border-sky-400 whitespace-nowrap"
          >
            <Eye className="w-3.5 h-3.5" /> Preview
          </button>
          <button
            onClick={() => setPublishModalOpen(true)}
            className="px-3 py-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 text-emerald-500 dark:text-emerald-300 text-xs font-semibold flex items-center gap-1.5 hover:bg-emerald-500/20 whitespace-nowrap"
            title="Publish this AU online to Explore AUs"
          >
            <Globe className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Publish AU</span>
          </button>
          <button
            onClick={() => setExportModalOpen(true)}
            className="px-3.5 py-1.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" /> Export
          </button>
        </div>
      </header>

      {/* Main Workspace Area */}
      <div className="flex-1 flex min-h-0">
        <LeftDock project={project} aiSlot={<AiStoryPanel project={project} />} />
        <InfiniteCanvas panels={project.panels} characters={project.characters} />
        <RightInspector project={project} />
      </div>

      {/* Bottom Studio Control Bar */}
      <footer className="h-10 px-4 border-t border-slate-200 dark:border-white/10 bg-white/90 dark:bg-[#0A101F]/90 backdrop-blur-xl flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 shrink-0">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1 p-0.5 rounded-lg bg-slate-100 dark:bg-white/5">
            <button
              onClick={() => setEditorLayout('canvas')}
              className={`px-2 py-0.5 rounded-md flex items-center gap-1 text-[11px] font-medium ${
                editorLayout === 'canvas'
                  ? 'bg-white dark:bg-sky-500 text-slate-900 dark:text-slate-950'
                  : ''
              }`}
            >
              <LayoutGrid className="w-3 h-3" /> Canvas
            </button>
            <button
              onClick={() => setEditorLayout('storyboard')}
              className={`px-2 py-0.5 rounded-md flex items-center gap-1 text-[11px] font-medium ${
                editorLayout === 'storyboard'
                  ? 'bg-white dark:bg-sky-500 text-slate-900 dark:text-slate-950'
                  : ''
              }`}
            >
              <Rows3 className="w-3 h-3" /> Storyboard
            </button>
          </div>

          <button
            onClick={toggleSnapGrid}
            className={`flex items-center gap-1 text-[11px] font-medium ${
              snapGrid ? 'text-sky-400' : ''
            }`}
          >
            <Grid className="w-3.5 h-3.5" /> Snap Grid
          </button>
        </div>

        <div className="flex items-center gap-3 sm:gap-4 font-mono-nums text-[11px]">
          <span className="hidden md:inline-flex items-center gap-1.5 font-sans text-slate-400">
            Developer: arce <RoleTag role={userRole} compact />
          </span>
          <button
            onClick={onOpenSupport}
            className="font-sans flex items-center gap-1 text-sky-400 hover:underline font-medium"
            title="Open Support / Admin Panel"
          >
            <LifeBuoy className="w-3 h-3" />
            Support
          </button>
          <span className="hidden sm:inline">{project.panels.length} panels</span>
          <span className="hidden sm:inline">v{project.version}</span>
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setZoom(zoom - 0.1)}
              className="p-1 rounded hover:bg-white/10"
              title="Zoom out"
            >
              <Minus className="w-3 h-3" />
            </button>
            <button
              onClick={() => {
                setZoom(1);
                setPan(40, 30);
              }}
              className="w-11 text-center font-semibold hover:text-sky-400"
              title="Reset zoom to 100%"
            >
              {Math.round(zoom * 100)}%
            </button>
            <button
              onClick={() => setZoom(zoom + 0.1)}
              className="p-1 rounded hover:bg-white/10"
              title="Zoom in"
            >
              <Plus className="w-3 h-3" />
            </button>
          </div>
        </div>
      </footer>

      <StylePickerModal />
      <ExportModal project={project} />
      <SearchModal project={project} />
      <PreviewModal project={project} />
      <MiniCanvaModal project={project} />
    </div>
  );
}
