import React, { useEffect } from 'react';
import {
  ArrowLeft,
  Bell,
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
  PanelLeft,
  Plus,
  Redo2,
  Rows3,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Undo2,
  User as UserIcon,
} from 'lucide-react';
import { useStudioStore } from '../store/useStudioStore';
import { UserRole } from '../lib/firestoreSync';
import { isStaffRole } from '../types/moderation';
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
  unreadNotificationsCount = 0,
  onSyncNow,
  onSignOut,
  onOpenSupport,
  onOpenAdminPanel,
  onOpenProfile,
  onOpenNotifications,
}: {
  authUser: { uid: string };
  userRole: UserRole;
  isAdmin: boolean;
  unreadNotificationsCount?: number;
  onSyncNow: () => void;
  onSignOut: () => void;
  onOpenSupport: () => void;
  onOpenAdminPanel: () => void;
  onOpenProfile?: () => void;
  onOpenNotifications?: () => void;
}) {
  const isStaff = isAdmin || isStaffRole(userRole);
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
    isLeftDockOpen,
    setLeftDockOpen,
    isRightInspectorOpen,
    setRightInspectorOpen,
    setPublishModalOpen,
  } = useStudioStore();

  const [editingTitle, setEditingTitle] = React.useState(false);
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
      <header className="h-14 px-2.5 sm:px-4 border-b border-slate-200 dark:border-white/10 bg-white/85 dark:bg-[#0A101F]/90 backdrop-blur-xl flex items-center justify-between gap-2 shrink-0 z-30">
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          <button
            onClick={() => setViewMode('dashboard')}
            className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-white/10 text-slate-500 dark:text-slate-300 transition-colors"
            title="Back to Projects"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <BrandLogo size={24} showWordmark={false} className="hidden sm:inline-flex" />
          {editingTitle ? (
            <input
              autoFocus
              value={project.name}
              onChange={(e) => updateProjectMeta(project.id, { name: e.target.value })}
              onBlur={() => setEditingTitle(false)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === 'Escape') {
                  setEditingTitle(false);
                }
              }}
              className="hidden lg:block text-sm font-bold font-display bg-slate-100 dark:bg-slate-900 outline-none border border-sky-500 rounded-lg px-2 py-1 w-[170px]"
            />
          ) : (
            <button
              type="button"
              onClick={() => setEditingTitle(true)}
              className="hidden lg:inline-flex items-center text-sm font-bold font-display hover:text-sky-400 rounded-lg px-2 py-1 max-w-[175px] truncate transition-colors"
              title="Click to rename project"
            >
              <span className="truncate">{project.name}</span>
            </button>
          )}
          <span className="text-xs text-slate-400 hidden xl:inline-flex items-center gap-1 whitespace-nowrap">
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

        <div className="flex-1 min-w-0 flex items-center justify-end gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <button
            disabled={past.length === 0}
            onClick={undo}
            className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-white/10 disabled:opacity-30 shrink-0"
            title="Undo (Ctrl+Z)"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            disabled={future.length === 0}
            onClick={redo}
            className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-white/10 disabled:opacity-30 shrink-0"
            title="Redo (Ctrl+Shift+Z)"
          >
            <Redo2 className="w-4 h-4" />
          </button>
          <button
            onClick={() => setSearchModalOpen(true)}
            className="px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-white/10 text-xs text-slate-500 dark:text-slate-300 hover:border-sky-400 hidden md:flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Search className="w-3.5 h-3.5" />
            <span>Search</span>
          </button>
          <button
            onClick={() => setCanvaModalOpen(true)}
            className="px-2.5 sm:px-3 py-1.5 rounded-xl border border-sky-500/40 bg-sky-500/10 text-xs font-semibold text-sky-500 dark:text-sky-300 hover:bg-sky-500/20 flex items-center gap-1.5 whitespace-nowrap shrink-0"
            title="Open Mini Canva Graphic Editor"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Mini Canva</span>
          </button>
          <button
            onClick={() => {
              const next = !isLeftDockOpen;
              setLeftDockOpen(next);
              if (next && typeof window !== 'undefined' && window.innerWidth < 1024) {
                setRightInspectorOpen(false);
              }
            }}
            className={`px-2.5 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
              isLeftDockOpen
                ? 'border-sky-400 bg-sky-500/15 text-sky-500 dark:text-sky-300'
                : 'border-slate-200 dark:border-white/10 hover:border-sky-400'
            }`}
            title={isLeftDockOpen ? 'Hide tools drawer' : 'Open tools & templates'}
          >
            <PanelLeft className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Tools</span>
          </button>
          <button
            onClick={() => {
              const next = !isRightInspectorOpen;
              setRightInspectorOpen(next);
              if (next && typeof window !== 'undefined' && window.innerWidth < 1024) {
                setLeftDockOpen(false);
              }
            }}
            className={`px-2.5 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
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
            className="px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-medium hidden sm:flex items-center gap-1.5 hover:border-sky-400 whitespace-nowrap shrink-0"
            title="Sync project to cloud"
          >
            <Cloud className="w-3.5 h-3.5 text-sky-400" />
            Sync
          </button>
          {onOpenNotifications && (
            <button
              onClick={onOpenNotifications}
              className="relative p-2 rounded-xl border border-slate-200 dark:border-white/10 hover:border-sky-400 shrink-0"
              title="Notifications"
            >
              <Bell className="w-4 h-4 text-sky-400" />
              {unreadNotificationsCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[15px] h-[15px] px-1 rounded-full bg-rose-500 text-white text-[9px] font-bold flex items-center justify-center">
                  {unreadNotificationsCount > 9 ? '9+' : unreadNotificationsCount}
                </span>
              )}
            </button>
          )}
          {onOpenProfile && (
            <button
              onClick={onOpenProfile}
              className="p-2 rounded-xl border border-slate-200 dark:border-white/10 hover:border-sky-400 shrink-0"
              title="Creator Profile"
            >
              <UserIcon className="w-4 h-4 text-sky-400" />
            </button>
          )}
          {isStaff && (
            <button
              onClick={onOpenAdminPanel}
              className="p-2 rounded-xl border border-sky-500/40 bg-sky-500/10 text-sky-500 dark:text-sky-300 hover:bg-sky-500/20 shrink-0"
              title="Open Staff Admin Console"
            >
              <ShieldCheck className="w-4 h-4" />
            </button>
          )}
          <button
            onClick={onSignOut}
            className="p-2 rounded-xl border border-slate-200 dark:border-white/10 hover:border-rose-400 text-slate-400 hover:text-rose-400 shrink-0"
            title="Sign out"
          >
            <LogOut className="w-4 h-4" />
          </button>
          <button
            onClick={() => setUiTheme(uiTheme === 'dark' ? 'light' : 'dark')}
            className="p-2 rounded-xl border border-slate-200 dark:border-white/10 hover:border-sky-400 shrink-0"
            title="Toggle Studio Theme"
          >
            {uiTheme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          <button
            onClick={() => setPreviewModalOpen(true)}
            className="px-2.5 sm:px-3 py-1.5 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-semibold flex items-center gap-1.5 hover:border-sky-400 whitespace-nowrap shrink-0"
            title="Preview AU"
          >
            <Eye className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Preview</span>
          </button>
          <button
            onClick={() => setPublishModalOpen(true)}
            className="px-2.5 sm:px-3 py-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 text-emerald-500 dark:text-emerald-300 text-xs font-semibold flex items-center gap-1.5 hover:bg-emerald-500/20 whitespace-nowrap shrink-0"
            title="Publish this AU online to Explore AUs"
          >
            <Globe className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Publish AU</span>
          </button>
          <button
            onClick={() => setExportModalOpen(true)}
            className="px-3 py-1.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Export</span>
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
      <footer className="h-10 px-2.5 sm:px-4 border-t border-slate-200 dark:border-white/10 bg-white/90 dark:bg-[#0A101F]/90 backdrop-blur-xl flex items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400 shrink-0 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <div className="flex items-center gap-2 sm:gap-4 shrink-0">
          <div className="flex items-center gap-1 p-0.5 rounded-lg bg-slate-100 dark:bg-white/5 shrink-0">
            <button
              onClick={() => setEditorLayout('canvas')}
              className={`px-2 py-0.5 rounded-md flex items-center gap-1 text-[11px] font-medium whitespace-nowrap ${
                editorLayout === 'canvas'
                  ? 'bg-white dark:bg-sky-500 text-slate-900 dark:text-slate-950'
                  : ''
              }`}
            >
              <LayoutGrid className="w-3 h-3" /> Canvas
            </button>
            <button
              onClick={() => setEditorLayout('storyboard')}
              className={`px-2 py-0.5 rounded-md flex items-center gap-1 text-[11px] font-medium whitespace-nowrap ${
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
            className={`flex items-center gap-1 text-[11px] font-medium whitespace-nowrap shrink-0 ${
              snapGrid ? 'text-sky-400' : ''
            }`}
          >
            <Grid className="w-3.5 h-3.5" /> <span className="hidden sm:inline">Snap Grid</span>
          </button>
        </div>

        <div className="flex items-center gap-2.5 sm:gap-4 font-mono-nums text-[11px] shrink-0">
          <span className="hidden md:inline-flex items-center gap-1.5 font-sans text-slate-400 whitespace-nowrap">
            Developer: arce <RoleTag role={userRole} compact />
          </span>
          <button
            onClick={onOpenSupport}
            className="font-sans flex items-center gap-1 text-sky-400 hover:underline font-medium whitespace-nowrap"
            title="Open Support / Admin Panel"
          >
            <LifeBuoy className="w-3 h-3" />
            Support
          </button>
          <span className="hidden sm:inline whitespace-nowrap">{project.panels.length} panels</span>
          <span className="hidden sm:inline whitespace-nowrap">v{project.version}</span>
          <div className="flex items-center gap-1 shrink-0">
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
              className="w-10 text-center font-semibold hover:text-sky-400"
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
