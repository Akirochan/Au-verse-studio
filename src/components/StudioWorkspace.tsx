import React, { useEffect } from 'react';
import {
  ArrowLeft,
  Bell,
  Check,
  ChevronDown,
  Cloud,
  Download,
  Droplets,
  Eye,
  Globe,
  Grid,
  LayoutGrid,
  LifeBuoy,
  LogOut,
  Minus,
  Moon,
  MoreHorizontal,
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
    openProject,
    updateProjectMeta,
    zoom,
    setZoom,
    setPan,
    snapGrid,
    toggleSnapGrid,
    canvasBlur,
    setCanvasBlur,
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
  const [storyMenuOpen, setStoryMenuOpen] = React.useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = React.useState(false);
  const [blurMenuOpen, setBlurMenuOpen] = React.useState(false);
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
    <div className="h-[100dvh] w-full overflow-hidden flex flex-col bg-slate-50 text-slate-900 dark:bg-[#070B14] dark:text-slate-100 pb-[calc(3.5rem+env(safe-area-inset-bottom))] lg:pb-0">
      {/* Top Studio Bar */}
      <header className="h-14 px-2 sm:px-4 border-b border-slate-200/80 dark:border-white/12 au-glass-bar flex items-center justify-between gap-2 shrink-0 z-30">
        <div className="flex items-center gap-1 sm:gap-2 min-w-0 flex-1 max-w-full sm:max-w-[270px] lg:max-w-[300px] relative">
          <button
            onClick={() => setViewMode('dashboard')}
            className="p-1.5 sm:p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-white/10 text-slate-500 dark:text-slate-300 transition-colors active:scale-95 shrink-0"
            title="Back to Home"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <BrandLogo size={24} showWordmark={false} className="hidden md:inline-flex shrink-0" />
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
              aria-label="Story title"
              className="text-xs sm:text-sm font-bold font-display bg-slate-100 dark:bg-slate-900 outline-none border border-sky-500 rounded-lg px-2 py-1 w-full min-w-[72px] max-w-[200px]"
            />
          ) : (
            <div className="flex items-center gap-0.5 min-w-0 flex-1">
              <button
                type="button"
                onClick={() => setEditingTitle(true)}
                className="min-w-0 flex-1 text-left text-xs sm:text-sm font-bold font-display hover:text-sky-400 rounded-lg px-1 sm:px-1.5 py-1 truncate transition-colors"
                title={`${project.name} (click to rename)`}
              >
                {project.name}
              </button>
              {projects.length > 1 && (
                <button
                  type="button"
                  onClick={() => {
                    setMoreMenuOpen(false);
                    setStoryMenuOpen((v) => !v);
                  }}
                  className="p-1 rounded-lg text-slate-400 hover:text-sky-400 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors shrink-0"
                  title="Switch story"
                  aria-label="Switch story"
                >
                  <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-150 ${storyMenuOpen ? 'rotate-180' : ''}`} />
                </button>
              )}
            </div>
          )}

          {storyMenuOpen && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setStoryMenuOpen(false)}
              />
              <div className="absolute left-0 top-12 z-50 w-64 max-h-72 overflow-y-auto rounded-2xl au-glass-surface border border-slate-200/80 dark:border-white/15 p-1.5 space-y-1 au-fade-in">
                <div className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Switch Story ({projects.length})
                </div>
                {projects.map((p) => {
                  const isCurrent = p.id === project.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        setStoryMenuOpen(false);
                        if (!isCurrent) openProject(p.id);
                      }}
                      className={`w-full px-2.5 py-2 rounded-xl text-left flex items-center justify-between gap-2 text-xs transition-colors ${
                        isCurrent
                          ? 'bg-sky-500/15 text-sky-600 dark:text-sky-300 font-semibold'
                          : 'hover:bg-slate-900/5 dark:hover:bg-white/5 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      <span className="truncate">{p.name}</span>
                      <span className="text-[10px] text-slate-400 shrink-0 font-mono-nums">
                        {p.panels.length}p
                      </span>
                    </button>
                  );
                })}
              </div>
            </>
          )}

          <span
            className="hidden sm:inline-flex items-center gap-1 text-[11px] text-slate-400 whitespace-nowrap shrink-0"
            title={
              saveStatus === 'saving'
                ? 'Saving...'
                : saveStatus === 'syncing'
                  ? 'Syncing...'
                  : saveStatus === 'offline'
                    ? 'Offline'
                    : 'Saved'
            }
          >
            {saveStatus === 'saved' ? (
              <Check className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <span
                className={`w-2 h-2 rounded-full ${
                  saveStatus === 'offline' ? 'bg-amber-400' : 'bg-sky-400 animate-pulse'
                }`}
              />
            )}
            <span className="hidden 2xl:inline">
              {saveStatus === 'saving'
                ? 'Saving...'
                : saveStatus === 'syncing'
                  ? 'Syncing...'
                  : saveStatus === 'offline'
                    ? 'Offline'
                    : 'Saved'}
            </span>
          </span>
        </div>

        <div className="shrink-0 flex items-center gap-1 sm:gap-1.5 relative">
          <button
            disabled={past.length === 0}
            onClick={undo}
            className="p-1.5 sm:p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-white/10 disabled:opacity-30 shrink-0"
            title="Undo (Ctrl+Z)"
            aria-label="Undo"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            disabled={future.length === 0}
            onClick={redo}
            className="p-1.5 sm:p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-white/10 disabled:opacity-30 shrink-0"
            title="Redo (Ctrl+Shift+Z)"
            aria-label="Redo"
          >
            <Redo2 className="w-4 h-4" />
          </button>
          <button
            onClick={() => setSearchModalOpen(true)}
            className="px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-white/10 text-xs text-slate-500 dark:text-slate-300 hover:border-sky-400 hidden xl:flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Search className="w-3.5 h-3.5" />
            <span>Search</span>
          </button>
          <button
            onClick={() => setCanvaModalOpen(true)}
            className="hidden sm:flex px-2.5 py-1.5 rounded-xl border border-sky-500/40 bg-sky-500/10 text-xs font-semibold text-sky-500 dark:text-sky-300 hover:bg-sky-500/20 items-center gap-1.5 whitespace-nowrap shrink-0"
            title="Open Mini Canva Graphic Editor"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">Mini Canva</span>
          </button>
          <button
            onClick={() => {
              const next = !isLeftDockOpen;
              setLeftDockOpen(next);
              if (next && typeof window !== 'undefined' && window.innerWidth < 1024) {
                setRightInspectorOpen(false);
              }
            }}
            className={`p-1.5 sm:px-2.5 sm:py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
              isLeftDockOpen
                ? 'border-sky-400 bg-sky-500/15 text-sky-500 dark:text-sky-300'
                : 'border-slate-200 dark:border-white/10 hover:border-sky-400'
            }`}
            title={isLeftDockOpen ? 'Hide tools drawer' : 'Open tools & templates'}
            aria-label="Tools drawer"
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
            className={`p-1.5 sm:px-2.5 sm:py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
              isRightInspectorOpen
                ? 'border-sky-400 bg-sky-500/15 text-sky-500 dark:text-sky-300'
                : 'border-slate-200 dark:border-white/10 hover:border-sky-400'
            }`}
            title={isRightInspectorOpen ? 'Hide edit panel' : 'Open edit panel'}
            aria-label="Edit panel"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span className="hidden md:inline">{isRightInspectorOpen ? 'Edit On' : 'Edit Panel'}</span>
          </button>

          <div className="hidden xl:flex items-center gap-1.5 shrink-0">
            <button
              onClick={onSyncNow}
              className="px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-medium flex items-center gap-1.5 hover:border-sky-400 whitespace-nowrap shrink-0"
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
          </div>

          <button
            onClick={() => setPreviewModalOpen(true)}
            className="p-1.5 sm:px-2.5 sm:py-1.5 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-semibold flex items-center gap-1.5 hover:border-sky-400 whitespace-nowrap shrink-0"
            title="Preview AU"
            aria-label="Preview AU"
          >
            <Eye className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">Preview</span>
          </button>
          <button
            onClick={() => setPublishModalOpen(true)}
            className="hidden sm:flex px-2.5 py-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 text-emerald-500 dark:text-emerald-300 text-xs font-semibold items-center gap-1.5 hover:bg-emerald-500/20 whitespace-nowrap shrink-0"
            title="Publish this AU online to Explore AUs"
          >
            <Globe className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">Publish AU</span>
          </button>
          <button
            onClick={() => setExportModalOpen(true)}
            className="p-1.5 sm:px-3 sm:py-1.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0"
            title="Export story"
            aria-label="Export story"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Export</span>
          </button>

          <div className="xl:hidden relative shrink-0">
            <button
              type="button"
              onClick={() => {
                setStoryMenuOpen(false);
                setMoreMenuOpen((v) => !v);
              }}
              className="relative p-1.5 sm:p-2 rounded-xl border border-slate-200 dark:border-white/10 hover:border-sky-400 shrink-0"
              title="More workspace options"
              aria-label="More workspace options"
            >
              <MoreHorizontal className="w-4 h-4" />
              {unreadNotificationsCount > 0 && (
                <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-rose-500 ring-2 ring-white dark:ring-[#070B14]" />
              )}
            </button>

            {moreMenuOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setMoreMenuOpen(false)}
                />
                <div className="absolute right-0 top-11 z-50 w-56 rounded-2xl au-glass-surface border border-slate-200/80 dark:border-white/15 p-1.5 space-y-0.5 shadow-2xl au-fade-in">
                  <button
                    type="button"
                    onClick={() => {
                      setMoreMenuOpen(false);
                      setCanvaModalOpen(true);
                    }}
                    className="sm:hidden w-full px-2.5 py-2 rounded-xl text-left flex items-center gap-2 text-xs font-semibold text-sky-500 dark:text-sky-300 hover:bg-sky-500/10"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Mini Canva</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMoreMenuOpen(false);
                      setPublishModalOpen(true);
                    }}
                    className="sm:hidden w-full px-2.5 py-2 rounded-xl text-left flex items-center gap-2 text-xs font-semibold text-emerald-500 dark:text-emerald-300 hover:bg-emerald-500/10"
                  >
                    <Globe className="w-3.5 h-3.5" />
                    <span>Publish AU</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMoreMenuOpen(false);
                      setSearchModalOpen(true);
                    }}
                    className="w-full px-2.5 py-2 rounded-xl text-left flex items-center gap-2 text-xs hover:bg-slate-900/5 dark:hover:bg-white/5"
                  >
                    <Search className="w-3.5 h-3.5 text-slate-400" />
                    <span>Search Panels</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMoreMenuOpen(false);
                      onSyncNow();
                    }}
                    className="w-full px-2.5 py-2 rounded-xl text-left flex items-center gap-2 text-xs hover:bg-slate-900/5 dark:hover:bg-white/5"
                  >
                    <Cloud className="w-3.5 h-3.5 text-sky-400" />
                    <span>Sync to Cloud</span>
                  </button>
                  {onOpenNotifications && (
                    <button
                      type="button"
                      onClick={() => {
                        setMoreMenuOpen(false);
                        onOpenNotifications();
                      }}
                      className="w-full px-2.5 py-2 rounded-xl text-left flex items-center justify-between gap-2 text-xs hover:bg-slate-900/5 dark:hover:bg-white/5"
                    >
                      <span className="flex items-center gap-2">
                        <Bell className="w-3.5 h-3.5 text-sky-400" />
                        <span>Notifications</span>
                      </span>
                      {unreadNotificationsCount > 0 && (
                        <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-bold">
                          {unreadNotificationsCount > 9 ? '9+' : unreadNotificationsCount}
                        </span>
                      )}
                    </button>
                  )}
                  {onOpenProfile && (
                    <button
                      type="button"
                      onClick={() => {
                        setMoreMenuOpen(false);
                        onOpenProfile();
                      }}
                      className="w-full px-2.5 py-2 rounded-xl text-left flex items-center gap-2 text-xs hover:bg-slate-900/5 dark:hover:bg-white/5"
                    >
                      <UserIcon className="w-3.5 h-3.5 text-sky-400" />
                      <span>Creator Profile</span>
                    </button>
                  )}
                  {isStaff && (
                    <button
                      type="button"
                      onClick={() => {
                        setMoreMenuOpen(false);
                        onOpenAdminPanel();
                      }}
                      className="w-full px-2.5 py-2 rounded-xl text-left flex items-center gap-2 text-xs font-semibold text-sky-500 dark:text-sky-300 hover:bg-sky-500/10"
                    >
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>Admin Console</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setMoreMenuOpen(false);
                      setUiTheme(uiTheme === 'dark' ? 'light' : 'dark');
                    }}
                    className="w-full px-2.5 py-2 rounded-xl text-left flex items-center gap-2 text-xs hover:bg-slate-900/5 dark:hover:bg-white/5"
                  >
                    {uiTheme === 'dark' ? (
                      <Sun className="w-3.5 h-3.5 text-amber-400" />
                    ) : (
                      <Moon className="w-3.5 h-3.5 text-slate-500" />
                    )}
                    <span>{uiTheme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
                  </button>
                  <div className="my-1 border-t border-slate-200/70 dark:border-white/10" />
                  <button
                    type="button"
                    onClick={() => {
                      setMoreMenuOpen(false);
                      onSignOut();
                    }}
                    className="w-full px-2.5 py-2 rounded-xl text-left flex items-center gap-2 text-xs text-rose-500 hover:bg-rose-500/10"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Main Workspace Area */}
      <div className="flex-1 flex min-h-0">
        <LeftDock project={project} aiSlot={<AiStoryPanel project={project} />} />
        <InfiniteCanvas panels={project.panels} characters={project.characters} />
        <RightInspector project={project} />
      </div>

      {/* Bottom Studio Control Bar */}
      <footer className="h-10 px-2.5 sm:px-4 border-t border-slate-200/80 dark:border-white/12 au-glass-bar flex items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400 shrink-0 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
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

          {/* Liquid Glass Blur Control */}
          <div className="relative flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setBlurMenuOpen((v) => !v)}
              className="sm:hidden flex items-center gap-1 text-[11px] font-medium text-sky-500 dark:text-sky-300 whitespace-nowrap"
              title="Adjust liquid glass blur"
            >
              <Droplets className="w-3.5 h-3.5" />
              <span className="font-mono-nums">{canvasBlur}px</span>
            </button>
            <div className="hidden sm:flex items-center gap-2 px-2 py-0.5 rounded-lg bg-slate-100/80 dark:bg-white/5 border border-slate-200/70 dark:border-white/10">
              <Droplets className="w-3 h-3 text-sky-400 shrink-0" />
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-300 whitespace-nowrap">
                Glass Blur
              </span>
              <input
                type="range"
                min={0}
                max={48}
                step={1}
                value={canvasBlur}
                onChange={(e) => setCanvasBlur(Number(e.target.value))}
                aria-label="Liquid glass blur intensity"
                className="w-20 accent-sky-500 cursor-pointer h-1"
              />
              <span className="font-mono-nums text-[10px] w-7 text-right text-slate-600 dark:text-slate-300">
                {canvasBlur}px
              </span>
            </div>
            {blurMenuOpen && (
              <>
                <div
                  className="fixed inset-0 z-40 sm:hidden"
                  onClick={() => setBlurMenuOpen(false)}
                />
                <div className="fixed left-3 bottom-24 z-50 sm:hidden w-60 p-3 rounded-2xl au-glass-surface border border-slate-200/80 dark:border-white/15 space-y-2 au-sheet-up">
                  <div className="flex items-center justify-between text-[11px] font-semibold">
                    <span className="flex items-center gap-1.5">
                      <Droplets className="w-3.5 h-3.5 text-sky-400" />
                      Liquid Glass Blur
                    </span>
                    <span className="font-mono-nums text-sky-400">{canvasBlur}px</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={48}
                    step={1}
                    value={canvasBlur}
                    onChange={(e) => setCanvasBlur(Number(e.target.value))}
                    className="w-full accent-sky-500 cursor-pointer"
                  />
                </div>
              </>
            )}
          </div>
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
