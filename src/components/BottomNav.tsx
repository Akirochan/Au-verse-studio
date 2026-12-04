import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  BookOpen,
  ChevronRight,
  Home,
  PlusSquare,
  Trophy,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useStudioStore } from '../store/useStudioStore';

export function BottomNav({
  unreadNotificationsCount = 0,
}: {
  unreadNotificationsCount?: number;
}) {
  const {
    viewMode,
    setViewMode,
    projects,
    openProject,
    createProject,
    addCharacter,
    setLeftDockOpen,
    setLeftTab,
    setRightInspectorOpen,
    setEditingCharacterId,
    setNotificationsModalOpen,
    dashboardFilter,
    setDashboardFilter,
  } = useStudioStore();

  const [storyPickerMounted, setStoryPickerMounted] = useState(false);
  const [storyPickerClosing, setStoryPickerClosing] = useState(false);
  const creatingStoryRef = useRef(false);
  const closeTimerRef = useRef<number | null>(null);

  const sortedProjects = useMemo(
    () =>
      [...projects].sort(
        (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      ),
    [projects]
  );

  const openStoryPicker = () => {
    if (closeTimerRef.current) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setStoryPickerClosing(false);
    setStoryPickerMounted(true);
  };

  const closeStoryPicker = (immediate = false) => {
    if (!storyPickerMounted) return;
    if (closeTimerRef.current) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    if (immediate) {
      setStoryPickerMounted(false);
      setStoryPickerClosing(false);
      return;
    }
    setStoryPickerClosing(true);
    closeTimerRef.current = window.setTimeout(() => {
      setStoryPickerMounted(false);
      setStoryPickerClosing(false);
      closeTimerRef.current = null;
    }, 180);
  };

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) {
        window.clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!storyPickerMounted) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeStoryPicker();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [storyPickerMounted]);

  useEffect(() => {
    if (viewMode === 'editor' && storyPickerMounted) {
      closeStoryPicker(true);
    }
  }, [viewMode, storyPickerMounted]);

  const openCastFormInEditor = () => {
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setRightInspectorOpen(false);
    }
    setLeftDockOpen(true);
    setLeftTab('cast');
    const newId = addCharacter();
    if (newId) {
      setEditingCharacterId(newId);
    }
  };

  const handleHome = () => {
    closeStoryPicker(true);
    if (viewMode === 'dashboard') {
      if (dashboardFilter === 'leaderboards') {
        setDashboardFilter('all');
      }
      window.dispatchEvent(new CustomEvent('auverse:scroll-home-top'));
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setDashboardFilter('all');
    setViewMode('dashboard');
  };

  const handleRanks = () => {
    closeStoryPicker(true);
    setDashboardFilter('leaderboards');
    setViewMode('dashboard');
    window.dispatchEvent(new CustomEvent('auverse:scroll-home-top'));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNotifications = () => {
    closeStoryPicker(true);
    setNotificationsModalOpen(true);
  };

  const handleAddCast = () => {
    if (viewMode === 'editor') {
      openCastFormInEditor();
      return;
    }
    if (storyPickerMounted && !storyPickerClosing) {
      closeStoryPicker();
    } else {
      openStoryPicker();
    }
  };

  const handleChooseStoryForCast = (projectId: string) => {
    closeStoryPicker(true);
    openProject(projectId);
    openCastFormInEditor();
  };

  const handleNewStory = () => {
    if (creatingStoryRef.current) return;
    creatingStoryRef.current = true;
    closeStoryPicker(true);
    createProject();
    window.setTimeout(() => {
      creatingStoryRef.current = false;
    }, 600);
  };

  const isLeaderboardActive = viewMode === 'dashboard' && dashboardFilter === 'leaderboards';
  const isHomeActive = viewMode === 'dashboard' && dashboardFilter !== 'leaderboards';
  const badgeLabel =
    unreadNotificationsCount > 9 ? '9+' : String(unreadNotificationsCount);

  return (
    <>
      {storyPickerMounted && (
        <div
          className={`fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4 lg:hidden ${
            storyPickerClosing ? 'au-fade-out' : 'au-fade-in'
          }`}
          onClick={() => closeStoryPicker()}
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-cast-story-picker-title"
        >
          <div
            className={`w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl au-glass-surface border-t sm:border border-slate-200/80 dark:border-white/15 overflow-hidden flex flex-col max-h-[80dvh] pb-[env(safe-area-inset-bottom)] sm:pb-0 ${
              storyPickerClosing ? 'au-sheet-down' : 'au-sheet-up'
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sm:hidden w-10 h-1 rounded-full bg-slate-300/80 dark:bg-white/20 mx-auto mt-2.5 shrink-0" />

            <div className="px-5 py-4 border-b border-slate-200/70 dark:border-white/10 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h2
                  id="add-cast-story-picker-title"
                  className="text-base font-bold font-display text-slate-900 dark:text-white flex items-center gap-2"
                >
                  <UserPlus className="w-4 h-4 text-sky-500 dark:text-sky-400 shrink-0" />
                  <span>Add Cast to Story</span>
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {sortedProjects.length === 0
                    ? 'Create a story before adding cast members.'
                    : 'Choose which story to open and add a new character to.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => closeStoryPicker()}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-white/10 transition-all duration-150 active:scale-90 shrink-0"
                aria-label="Close story picker"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 overflow-y-auto space-y-2.5">
              {sortedProjects.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300/80 dark:border-white/15 bg-white/40 dark:bg-white/[0.02] p-6 text-center space-y-3">
                  <div className="w-11 h-11 rounded-2xl bg-sky-500/15 text-sky-500 dark:text-sky-400 flex items-center justify-center mx-auto shadow-inner">
                    <BookOpen className="w-5 h-5" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      No stories yet
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Start your first story to create and edit characters.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleNewStory}
                    className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-sm inline-flex items-center justify-center gap-2 transition-all duration-150 active:scale-[0.98] shadow-lg shadow-sky-500/20"
                  >
                    <PlusSquare className="w-4 h-4" />
                    <span>New Story</span>
                  </button>
                </div>
              ) : (
                sortedProjects.map((proj) => (
                  <button
                    key={proj.id}
                    type="button"
                    onClick={() => handleChooseStoryForCast(proj.id)}
                    className="group w-full min-h-[56px] p-3.5 rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white/60 dark:bg-white/[0.04] hover:border-sky-500/50 hover:bg-sky-500/10 text-left flex items-center justify-between gap-3 transition-all duration-200 active:scale-[0.985]"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                          {proj.name}
                        </span>
                        {proj.isArchived && (
                          <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-slate-200/80 dark:bg-white/10 text-slate-600 dark:text-slate-300 shrink-0">
                            Archived
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2 mt-0.5">
                        <span className="inline-flex items-center gap-1">
                          <Users className="w-3 h-3" />
                          {proj.characters.length} cast
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{proj.panels.length} panels</span>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-sky-500 group-hover:translate-x-0.5 transition-all duration-150 shrink-0" />
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      <nav
        aria-label="Primary bottom navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 au-glass-bar border-t border-slate-200/80 dark:border-white/12 pb-[env(safe-area-inset-bottom)]"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-sky-400/45 dark:via-sky-400/35 to-transparent"
        />
        <div className="grid grid-cols-5 w-full px-1 py-1 gap-1">
          <button
            type="button"
            onClick={handleHome}
            aria-current={isHomeActive ? 'page' : undefined}
            className={`group relative min-h-[50px] py-1 px-1 rounded-2xl flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-all duration-200 ease-out active:scale-95 select-none ${
              isHomeActive
                ? 'bg-sky-500/12 dark:bg-sky-400/15 text-sky-600 dark:text-sky-300 font-semibold shadow-[inset_0_1px_0_rgba(255,255,255,0.45)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-900/5 dark:hover:bg-white/5'
            }`}
          >
            <span
              aria-hidden="true"
              className={`absolute top-0.5 left-1/2 -translate-x-1/2 h-0.5 rounded-full bg-sky-500 transition-all duration-200 ${
                isHomeActive ? 'w-6 opacity-100' : 'w-0 opacity-0'
              }`}
            />
            <Home
              className={`w-5 h-5 shrink-0 transition-transform duration-200 ${
                isHomeActive
                  ? 'scale-105'
                  : 'group-hover:-translate-y-0.5 group-active:scale-90'
              }`}
            />
            <span className="truncate max-w-full leading-none">Home</span>
          </button>

          <button
            type="button"
            onClick={handleRanks}
            aria-current={isLeaderboardActive ? 'page' : undefined}
            className={`group relative min-h-[50px] py-1 px-1 rounded-2xl flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-all duration-200 ease-out active:scale-95 select-none ${
              isLeaderboardActive
                ? 'bg-amber-500/12 dark:bg-amber-400/15 text-amber-600 dark:text-amber-300 font-semibold shadow-[inset_0_1px_0_rgba(255,255,255,0.45)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-900/5 dark:hover:bg-white/5'
            }`}
          >
            <span
              aria-hidden="true"
              className={`absolute top-0.5 left-1/2 -translate-x-1/2 h-0.5 rounded-full bg-amber-500 transition-all duration-200 ${
                isLeaderboardActive ? 'w-6 opacity-100' : 'w-0 opacity-0'
              }`}
            />
            <Trophy
              className={`w-5 h-5 shrink-0 transition-transform duration-200 ${
                isLeaderboardActive
                  ? 'scale-105'
                  : 'group-hover:-translate-y-0.5 group-active:scale-90'
              }`}
            />
            <span className="truncate max-w-full leading-none">Ranks</span>
          </button>

          <button
            type="button"
            onClick={handleNotifications}
            className="group relative min-h-[50px] py-1 px-1 rounded-2xl flex flex-col items-center justify-center gap-1 text-[11px] font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-900/5 dark:hover:bg-white/5 transition-all duration-200 ease-out active:scale-95 select-none"
          >
            <span className="relative inline-flex items-center justify-center">
              <Bell className="w-5 h-5 shrink-0 transition-transform duration-200 group-hover:-translate-y-0.5 group-active:scale-90" />
              {unreadNotificationsCount > 0 && (
                <span className="au-badge-pop absolute -top-1.5 -right-2 min-w-[16px] h-[16px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold leading-none flex items-center justify-center ring-2 ring-white/85 dark:ring-[#0A101F]/90 shadow-sm">
                  {badgeLabel}
                </span>
              )}
            </span>
            <span className="truncate max-w-full leading-none">Notifications</span>
          </button>

          <button
            type="button"
            onClick={handleAddCast}
            className={`group relative min-h-[50px] py-1 px-1 rounded-2xl flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-all duration-200 ease-out active:scale-95 select-none ${
              storyPickerMounted && !storyPickerClosing
                ? 'bg-sky-500/12 dark:bg-sky-400/15 text-sky-600 dark:text-sky-300 font-semibold'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-900/5 dark:hover:bg-white/5'
            }`}
          >
            <UserPlus className="w-5 h-5 shrink-0 transition-transform duration-200 group-hover:-translate-y-0.5 group-active:scale-90" />
            <span className="truncate max-w-full leading-none">Add Cast</span>
          </button>

          <button
            type="button"
            onClick={handleNewStory}
            className="group relative min-h-[50px] py-1 px-1 rounded-2xl flex flex-col items-center justify-center gap-1 text-[11px] font-semibold text-sky-600 dark:text-sky-300 bg-sky-500/8 dark:bg-sky-400/10 hover:bg-sky-500/16 dark:hover:bg-sky-400/18 border border-sky-500/15 dark:border-sky-400/15 transition-all duration-200 ease-out active:scale-95 select-none"
          >
            <PlusSquare className="w-5 h-5 shrink-0 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:scale-105 group-active:scale-90" />
            <span className="truncate max-w-full leading-none">New Story</span>
          </button>
        </div>
      </nav>
    </>
  );
}
