import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  BarChart3,
  Bell,
  BookMarked,
  BookOpen,
  Copy,
  Download,
  Eye,
  Flag,
  FolderPlus,
  Globe,
  Hash,
  Heart,
  Layers,
  LifeBuoy,
  Lock,
  LogOut,
  Megaphone,
  MessageSquare,
  Moon,
  Pin,
  Plus,
  RefreshCw,
  Scale,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Sun,
  Trash2,
  Trophy,
  Upload,
  User as UserIcon,
  Users,
  X,
} from 'lucide-react';
import { DashboardFilter, useStudioStore } from '../store/useStudioStore';
import { Project } from '../types/studio';
import { AnnouncementRecord, PublishedAuRecord, UserRole } from '../lib/firestoreSync';
import {
  isStaffRole,
  PublicProfileRecord,
  ReadingProgressRecord,
  WebsiteSettingsRecord,
} from '../types/moderation';
import { AuthorAnalyticsView } from './AuthorAnalyticsView';
import { LeaderboardsView } from './LeaderboardsView';
import { BrandLogo } from './BrandLogo';
import { RoleTag } from './RoleTag';

const QUICK_TEMPLATES = [
  {
    name: 'iMessage Direct Angst',
    category: 'Campus Romance',
    skin: 'imessage',
    subtitle: 'Apple Messages · POV + Read receipts',
  },
  {
    name: 'X Priv Account Spiral',
    category: 'Social Thread',
    skin: 'x-post',
    subtitle: 'X Post + self-reply thread',
  },
  {
    name: 'Instagram Story Poll',
    category: 'Visual AU',
    skin: 'ig-story',
    subtitle: 'Vertical story + interactive sticker',
  },
  {
    name: 'Lockscreen Cliffhanger',
    category: 'Thriller / Drama',
    skin: 'ios-lockscreen',
    subtitle: 'iPhone clock + stacked alerts',
  },
];

export function DashboardView({
  authUser,
  userRole,
  isAdmin,
  myProfile,
  myFollowingIds,
  publicProfiles,
  websiteSettings,
  unreadNotificationsCount,
  latestAnnouncement,
  publishedAus,
  onRefreshPublished,
  onReadPublishedAu,
  onPublishProject,
  onSignOut,
  onOpenSupport,
  onOpenAdminPanel,
  onOpenProfile,
  onOpenNotifications,
  onOpenPrivacy,
  onOpenAppeals,
  onOpenTransparency,
}: {
  authUser: { uid: string; displayName: string | null; email: string | null; photoURL: string | null };
  userRole: UserRole;
  isAdmin: boolean;
  myProfile: PublicProfileRecord | null;
  myFollowingIds?: Set<string>;
  publicProfiles: Record<string, PublicProfileRecord>;
  websiteSettings: WebsiteSettingsRecord | null;
  unreadNotificationsCount: number;
  latestAnnouncement: AnnouncementRecord | null;
  publishedAus: PublishedAuRecord[];
  onRefreshPublished: () => void;
  onReadPublishedAu: (au: PublishedAuRecord) => void;
  onPublishProject: (projectId: string) => void;
  onSignOut: () => void;
  onOpenSupport: () => void;
  onOpenAdminPanel: () => void;
  onOpenProfile: (uid?: string) => void;
  onOpenNotifications: () => void;
  onOpenPrivacy: () => void;
  onOpenAppeals: () => void;
  onOpenTransparency: () => void;
}) {
  const {
    uiTheme,
    setUiTheme,
    projects,
    folders,
    openProject,
    createProject,
    updateProjectMeta,
    duplicateProject,
    deleteProject,
    importProjectJson,
    createFolder,
    togglePinFolder,
    deleteFolder,
    setReportModalTarget,
    pushToast,
    dashboardFilter: filter,
    setDashboardFilter: setFilter,
  } = useStudioStore();

  const [selectedFolderId, setSelectedFolderId] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [exploreCategory, setExploreCategory] = useState<string>('all');
  const [exploreFollowingOnly, setExploreFollowingOnly] = useState(false);
  const [hideTriggerWarnings, setHideTriggerWarnings] = useState<boolean>(() => {
    try {
      return localStorage.getItem('auverse_hide_tw_v1') === 'true';
    } catch {
      return false;
    }
  });
  const [selectedTag, setSelectedTag] = useState<string>('');
  const [readingProgressList, setReadingProgressList] = useState<ReadingProgressRecord[]>([]);
  const [sortBy, setSortBy] = useState<'updated' | 'name' | 'panels'>('updated');
  const [newFolderName, setNewFolderName] = useState('');
  const [showFolderInput, setShowFolderInput] = useState(false);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameText, setRenameText] = useState('');
  const [confirmDeleteProjectId, setConfirmDeleteProjectId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const mainScrollRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const loadProgress = () => {
      try {
        const raw = localStorage.getItem(`auverse_read_progress_v1_${authUser.uid}`);
        const parsed = raw ? (JSON.parse(raw) as ReadingProgressRecord[]) : [];
        setReadingProgressList(Array.isArray(parsed) ? parsed : []);
      } catch {
        setReadingProgressList([]);
      }
    };
    loadProgress();
    window.addEventListener('auverse:reading-progress-updated', loadProgress);
    return () => window.removeEventListener('auverse:reading-progress-updated', loadProgress);
  }, [authUser.uid]);

  useEffect(() => {
    try {
      localStorage.setItem('auverse_hide_tw_v1', hideTriggerWarnings ? 'true' : 'false');
    } catch {
      // Ignore storage error
    }
  }, [hideTriggerWarnings]);

  useEffect(() => {
    const onScrollTop = () => {
      mainScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    window.addEventListener('auverse:scroll-home-top', onScrollTop);
    return () => window.removeEventListener('auverse:scroll-home-top', onScrollTop);
  }, []);

  const isStaff = isAdmin || isStaffRole(userRole);

  const publicFeedAus = useMemo(() => {
    const now = Date.now();
    return publishedAus.filter((au) => {
      if (au.isDraft || au.archived || au.shadowHidden) return false;
      if (au.moderationStatus === 'removed' || au.moderationStatus === 'hidden') return false;
      if (au.visibility && au.visibility !== 'public') return false;
      if (au.scheduledPublishAt) {
        const ts = new Date(au.scheduledPublishAt).getTime();
        if (!Number.isNaN(ts) && ts > now) return false;
      }
      return true;
    });
  }, [publishedAus]);

  const filteredProjects = useMemo(() => {
    return projects
      .filter((p) => {
        if (filter === 'archived') return p.isArchived;
        if (p.isArchived) return false;
        if (filter === 'favorites' && !p.isFavorite) return false;
        if (selectedFolderId && p.folderId !== selectedFolderId) return false;
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          return (
            p.name.toLowerCase().includes(q) ||
            p.description.toLowerCase().includes(q) ||
            p.tags.some((t) => t.toLowerCase().includes(q))
          );
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'name') return a.name.localeCompare(b.name);
        if (sortBy === 'panels') return b.panels.length - a.panels.length;
        return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
      });
  }, [projects, filter, selectedFolderId, searchQuery, sortBy]);

  const totalPanels = useMemo(
    () => projects.reduce((acc, p) => acc + p.panels.length, 0),
    [projects]
  );
  const totalCharacters = useMemo(
    () => projects.reduce((acc, p) => acc + p.characters.length, 0),
    [projects]
  );

  const featuredCreators = useMemo(() => {
    if (!websiteSettings?.featuredCreatorIds?.length) return [];
    return websiteSettings.featuredCreatorIds
      .map((id) => publicProfiles[id])
      .filter(Boolean);
  }, [websiteSettings, publicProfiles]);

  const handleExportProjectJson = (proj: Project) => {
    const blob = new Blob([JSON.stringify(proj, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${proj.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.auverse.json`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast({ type: 'success', title: 'Project JSON exported', message: proj.name });
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (parsed && Array.isArray(parsed.panels)) {
        importProjectJson(parsed);
      } else {
        pushToast({ type: 'error', title: 'Invalid AUVERSE project file' });
      }
    } catch {
      pushToast({ type: 'error', title: 'Failed to parse project file' });
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="min-h-[100dvh] bg-slate-50 text-slate-900 dark:bg-[#070B14] dark:text-slate-100 flex flex-col overflow-x-clip">
      {/* Strict 3-Zone Top Bar */}
      <header className="h-16 px-4 sm:px-6 border-b border-slate-200/80 dark:border-white/12 au-glass-bar flex items-center justify-between gap-4 sm:gap-6 sticky top-0 z-30">
        <BrandLogo size={30} className="shrink-0" />

        <nav className="hidden lg:flex items-center gap-5 text-sm font-medium overflow-x-auto [scrollbar-width:none]">
          {(
            [
              ['all', 'All Projects'],
              ['recent', 'Recent'],
              ['favorites', 'Favorites'],
              ['archived', 'Archived'],
              ['explore', `Explore AUs (${publicFeedAus.length})`],
              ['leaderboards', 'Leaderboards'],
              ['analytics', 'Analytics'],
            ] as [DashboardFilter, string][]
          ).map(([key, label]) => (
            <button
              key={key}
              onClick={() => {
                setFilter(key);
                setSelectedFolderId('');
                if (key === 'explore' || key === 'analytics' || key === 'leaderboards') {
                  onRefreshPublished();
                }
              }}
              className={`whitespace-nowrap shrink-0 pb-0.5 transition-colors border-b-2 ${
                filter === key && !selectedFolderId
                  ? 'border-sky-500 text-slate-900 dark:text-white'
                  : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={onOpenNotifications}
            className="relative p-2 rounded-xl border border-slate-200 dark:border-white/10 hover:border-sky-400 shrink-0"
            title="Notifications"
            aria-label="Notifications"
          >
            <Bell className="w-4 h-4 text-sky-400" />
            {unreadNotificationsCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
                {unreadNotificationsCount > 9 ? '9+' : unreadNotificationsCount}
              </span>
            )}
          </button>

          <button
            onClick={() => onOpenProfile(authUser.uid)}
            className="px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-medium flex items-center gap-1.5 hover:border-sky-400 whitespace-nowrap shrink-0"
            title="Your Creator Profile"
          >
            {myProfile?.photoURL || authUser.photoURL ? (
              <img
                src={myProfile?.photoURL || authUser.photoURL || ''}
                alt={myProfile?.displayName || authUser.displayName || 'Profile'}
                referrerPolicy="no-referrer"
                className="w-4 h-4 rounded-full object-cover"
              />
            ) : (
              <UserIcon className="w-3.5 h-3.5 text-sky-400" />
            )}
            <span className="hidden sm:inline">Profile</span>
          </button>

          <button
            onClick={onOpenSupport}
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-medium hidden sm:flex items-center gap-1.5 hover:border-sky-400 whitespace-nowrap shrink-0"
            title="Support"
          >
            <LifeBuoy className="w-3.5 h-3.5 text-sky-400" />
            <span>Support</span>
          </button>

          {isStaff && (
            <button
              onClick={onOpenAdminPanel}
              className="px-2.5 sm:px-3 py-2 rounded-xl border border-sky-500/40 bg-sky-500/10 text-sky-500 dark:text-sky-300 text-xs font-semibold flex items-center gap-1.5 hover:bg-sky-500/20 whitespace-nowrap shrink-0"
              title="Open Staff Admin Console"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Admin</span>
            </button>
          )}

          <button
            onClick={() => setUiTheme(uiTheme === 'dark' ? 'light' : 'dark')}
            className="lg:hidden p-2 rounded-xl border border-slate-200 dark:border-white/10 hover:border-sky-400 shrink-0 transition-colors active:scale-95"
            title={uiTheme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            aria-label={uiTheme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {uiTheme === 'dark' ? <Sun className="w-4 h-4 text-amber-300" /> : <Moon className="w-4 h-4 text-slate-600" />}
          </button>

          <button
            onClick={onSignOut}
            className="lg:hidden px-2.5 py-2 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0"
            title="Sign out"
          >
            <LogOut className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={() => createProject()}
            className="px-3 sm:px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-xs transition-all active:scale-95 flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span className="sm:hidden">New</span>
            <span className="hidden sm:inline">New Project</span>
          </button>
        </div>
      </header>

      <div className="flex-1 flex min-h-0">
        {/* Left Workspace Rail */}
        <aside className="w-64 border-r border-slate-200 dark:border-white/10 bg-white/60 dark:bg-[#0A101F]/50 p-4 hidden lg:flex flex-col justify-between shrink-0">
          <div className="space-y-6">
            <div>
              <div className="flex items-center justify-between px-2 mb-2">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Folders
                </span>
                <button
                  onClick={() => setShowFolderInput((v) => !v)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-white/10"
                  title="New folder"
                >
                  <FolderPlus className="w-4 h-4" />
                </button>
              </div>

              {showFolderInput && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!newFolderName.trim()) return;
                    createFolder(newFolderName);
                    setNewFolderName('');
                    setShowFolderInput(false);
                  }}
                  className="mb-2 flex gap-1.5"
                >
                  <input
                    value={newFolderName}
                    onChange={(e) => setNewFolderName(e.target.value)}
                    placeholder="Folder name..."
                    className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 outline-none focus:border-sky-500"
                  />
                  <button
                    type="submit"
                    className="px-2.5 py-1.5 rounded-lg bg-sky-500 text-slate-950 text-xs font-semibold"
                  >
                    Add
                  </button>
                </form>
              )}

              <div className="space-y-1">
                <button
                  onClick={() => {
                    setSelectedFolderId('');
                    if (filter === 'explore' || filter === 'analytics' || filter === 'leaderboards') {
                      setFilter('all');
                    }
                  }}
                  className={`w-full px-2.5 py-2 rounded-xl text-left text-sm flex items-center justify-between transition-colors ${
                    !selectedFolderId &&
                    filter !== 'explore' &&
                    filter !== 'analytics' &&
                    filter !== 'leaderboards'
                      ? 'bg-sky-500/10 text-sky-600 dark:text-sky-300 font-medium'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/50 dark:hover:bg-white/5'
                  }`}
                >
                  <span className="truncate">All Workspace</span>
                  <span className="text-xs font-mono-nums opacity-70">{projects.length}</span>
                </button>

                {folders
                  .slice()
                  .sort((a, b) => Number(b.pinned) - Number(a.pinned))
                  .map((folder) => {
                    const count = projects.filter((p) => p.folderId === folder.id).length;
                    return (
                      <div
                        key={folder.id}
                        className={`group flex items-center justify-between px-2.5 py-2 rounded-xl text-sm transition-colors ${
                          selectedFolderId === folder.id
                            ? 'bg-sky-500/10 text-sky-600 dark:text-sky-300 font-medium'
                            : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/50 dark:hover:bg-white/5'
                        }`}
                      >
                        <button
                          onClick={() => {
                            setSelectedFolderId(folder.id);
                            setFilter('all');
                          }}
                          className="flex items-center gap-2 min-w-0 flex-1 text-left"
                        >
                          <span
                            className="w-2.5 h-2.5 rounded-sm shrink-0"
                            style={{ backgroundColor: folder.color }}
                          />
                          <span className="truncate">{folder.name}</span>
                        </button>
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => togglePinFolder(folder.id)}
                            className={`p-1 rounded opacity-0 group-hover:opacity-100 transition-opacity ${
                              folder.pinned ? 'opacity-100 text-sky-400' : 'text-slate-400'
                            }`}
                            title="Pin folder"
                          >
                            <Pin className="w-3 h-3" />
                          </button>
                          <button
                            onClick={() => deleteFolder(folder.id)}
                            className="p-1 rounded opacity-0 group-hover:opacity-100 text-slate-400 hover:text-rose-400"
                            title="Delete folder"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                          <span className="text-xs font-mono-nums opacity-60 ml-1">{count}</span>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>

            {/* Workspace Statistics */}
            <div className="pt-4 border-t border-slate-200 dark:border-white/10 space-y-2.5 px-2">
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Studio Overview
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5" /> Panels
                </span>
                <span className="font-mono-nums font-semibold">{totalPanels}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5" /> Cast Profiles
                </span>
                <span className="font-mono-nums font-semibold">{totalCharacters}</span>
              </div>
              <button
                onClick={() => {
                  setFilter('analytics');
                  onRefreshPublished();
                }}
                className="w-full mt-1 px-2.5 py-2 rounded-xl bg-sky-500/10 text-sky-500 dark:text-sky-300 text-xs font-semibold flex items-center gap-2 hover:bg-sky-500/20"
              >
                <BarChart3 className="w-3.5 h-3.5" />
                Creator Analytics
              </button>
              <button
                onClick={() => {
                  setFilter('leaderboards');
                  onRefreshPublished();
                }}
                className="w-full mt-1 px-2.5 py-2 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-300 text-xs font-semibold flex items-center gap-2 hover:bg-amber-500/20"
              >
                <Trophy className="w-3.5 h-3.5" />
                Community Leaderboards
              </button>
            </div>

            {/* Safety, Privacy & Transparency */}
            <div className="pt-4 border-t border-slate-200 dark:border-white/10 space-y-1 px-1">
              <button
                onClick={onOpenPrivacy}
                className="w-full px-2 py-1.5 rounded-xl text-xs text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white flex items-center gap-2 text-left"
              >
                <Lock className="w-3.5 h-3.5 text-sky-400" />
                Privacy & Security
              </button>
              <button
                onClick={onOpenAppeals}
                className="w-full px-2 py-1.5 rounded-xl text-xs text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white flex items-center gap-2 text-left"
              >
                <Scale className="w-3.5 h-3.5 text-amber-400" />
                Safety & Appeals
              </button>
              <button
                onClick={onOpenTransparency}
                className="w-full px-2 py-1.5 rounded-xl text-xs text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white flex items-center gap-2 text-left"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                Guidelines & Policies
              </button>
            </div>
          </div>

          {/* Account, Appearance & Developer Attribution */}
          <div className="pt-4 border-t border-slate-200 dark:border-white/10 space-y-2">
            <button
              onClick={() => setUiTheme(uiTheme === 'dark' ? 'light' : 'dark')}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-medium flex items-center justify-between hover:bg-slate-100 dark:hover:bg-white/5 transition-colors"
            >
              <span>{uiTheme === 'dark' ? 'Dark Mode' : 'Light Mode'}</span>
              {uiTheme === 'dark' ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
            </button>

            <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-white/5 flex items-center justify-between gap-2">
              <button
                onClick={() => onOpenProfile(authUser.uid)}
                className="min-w-0 text-left flex-1"
              >
                <div className="text-xs font-semibold flex items-center gap-1.5 flex-wrap">
                  <span className="truncate hover:text-sky-400">
                    {myProfile?.displayName || authUser.displayName || 'Creator'}
                  </span>
                  <RoleTag
                    role={myProfile?.role || userRole}
                    verifiedCreator={myProfile?.verifiedCreator}
                    verifiedAdminBadge={myProfile?.verifiedAdminBadge}
                    ownerBadge={myProfile?.ownerBadge}
                    moderatorBadge={myProfile?.moderatorBadge}
                    roleBadge={myProfile?.roleBadge}
                    compact
                  />
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                  @{myProfile?.username || 'creator'} · Cloud sync active
                </div>
              </button>
              <button
                onClick={onSignOut}
                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-white/10"
                title="Sign out"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="pt-1 flex items-center justify-between px-1 text-[11px] text-slate-500 dark:text-slate-400">
              <span>Developer: arce</span>
              <button
                onClick={onOpenSupport}
                className="text-sky-500 hover:underline font-medium"
              >
                Support
              </button>
            </div>
          </div>
        </aside>

        {/* Main Workspace Viewport */}
        <main
          ref={mainScrollRef}
          className="flex-1 p-4 sm:p-6 lg:p-8 pb-[calc(5.5rem+env(safe-area-inset-bottom))] lg:pb-8 overflow-y-auto space-y-8"
        >
          {latestAnnouncement && (
            <div className="p-4 rounded-2xl bg-sky-500/10 border border-sky-500/25 flex items-start gap-3">
              <Megaphone className="w-4 h-4 text-sky-400 mt-0.5 shrink-0" />
              <div className="min-w-0 flex-1">
                <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-2 flex-wrap">
                  <span>{latestAnnouncement.title}</span>
                  <span className="text-[11px] font-normal text-sky-400">
                    {latestAnnouncement.category}
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                  {latestAnnouncement.body}
                </p>
              </div>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 shrink-0">
                by {publicProfiles[latestAnnouncement.authorId]?.displayName || latestAnnouncement.authorName}
              </span>
            </div>
          )}

          {/* Mobile Navigation & Folder Strip */}
          <div className="lg:hidden space-y-2">
            <div className="flex items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {(
                [
                  ['all', 'Projects'],
                  ['explore', `Explore AUs (${publicFeedAus.length})`],
                  ['leaderboards', 'Leaderboards'],
                  ['analytics', 'Analytics'],
                  ['favorites', 'Favorites'],
                  ['archived', 'Archived'],
                ] as [DashboardFilter, string][]
              ).map(([key, label]) => (
                <button
                  key={key}
                  onClick={() => {
                    setFilter(key);
                    setSelectedFolderId('');
                    if (key === 'explore' || key === 'analytics' || key === 'leaderboards') {
                      onRefreshPublished();
                    }
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all active:scale-95 shrink-0 ${
                    filter === key && !selectedFolderId
                      ? 'bg-sky-500 text-slate-950 shadow-sm'
                      : 'bg-white/80 dark:bg-[#0D1424]/80 backdrop-blur-md border border-slate-200/80 dark:border-white/10 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {folders.length > 0 &&
              filter !== 'explore' &&
              filter !== 'analytics' &&
              filter !== 'leaderboards' && (
              <div className="flex items-center gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                <button
                  onClick={() => setSelectedFolderId('')}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                    !selectedFolderId
                      ? 'bg-sky-500/15 text-sky-600 dark:text-sky-300 border border-sky-500/30'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  All folders
                </button>
                {folders
                  .slice()
                  .sort((a, b) => Number(b.pinned) - Number(a.pinned))
                  .map((folder) => (
                    <button
                      key={folder.id}
                      onClick={() => {
                        setSelectedFolderId(folder.id);
                        setFilter('all');
                      }}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition-colors ${
                        selectedFolderId === folder.id
                          ? 'bg-sky-500/15 text-sky-600 dark:text-sky-300 border border-sky-500/30'
                          : 'bg-white/60 dark:bg-white/[0.04] border border-slate-200/70 dark:border-white/10 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      <span
                        className="w-2 h-2 rounded-sm shrink-0"
                        style={{ backgroundColor: folder.color }}
                      />
                      <span>{folder.name}</span>
                    </button>
                  ))}
              </div>
            )}
          </div>

          {filter === 'leaderboards' ? (
            <LeaderboardsView
              authUserUid={authUser.uid}
              publishedAus={publishedAus}
              publicProfiles={publicProfiles}
              isStaff={isStaff}
              onOpenProfile={onOpenProfile}
            />
          ) : filter === 'analytics' ? (
            <AuthorAnalyticsView
              authUserUid={authUser.uid}
              publishedAus={publishedAus}
              myProfile={myProfile}
              onReadPublishedAu={onReadPublishedAu}
              onOpenPublishForProject={onPublishProject}
              onRefreshPublished={onRefreshPublished}
            />
          ) : filter === 'explore' ? (
            <section className="space-y-6">
              {websiteSettings && (
                <div className="rounded-3xl bg-gradient-to-br from-[#0D1B38] via-[#0B152C] to-[#081022] border border-sky-400/25 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-white">
                  <div className="space-y-1">
                    <div className="text-xs font-semibold text-sky-300 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5" />
                      Community Spotlight
                    </div>
                    <h2 className="text-lg font-bold font-display">
                      {websiteSettings.homepageBannerTitle}
                    </h2>
                    <p className="text-xs text-slate-300 max-w-2xl">
                      {websiteSettings.homepageBannerSubtitle}
                    </p>
                  </div>
                  {projects[0] && (
                    <button
                      onClick={() => onPublishProject(projects[0].id)}
                      className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-semibold shrink-0"
                    >
                      Publish an AU
                    </button>
                  )}
                </div>
              )}

              {featuredCreators.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    Featured Creators
                  </div>
                  <div className="flex items-center gap-3 overflow-x-auto pb-1">
                    {featuredCreators.map((creator) => (
                      <button
                        key={creator.uid}
                        onClick={() => onOpenProfile(creator.uid)}
                        className="px-3 py-2 rounded-2xl bg-white dark:bg-[#0D1424]/85 border border-slate-200 dark:border-white/10 hover:border-sky-500/50 flex items-center gap-2.5 shrink-0"
                      >
                        <div className="w-7 h-7 rounded-full bg-slate-800 overflow-hidden flex items-center justify-center text-xs font-bold text-white">
                          {creator.photoURL ? (
                            <img
                              src={creator.photoURL}
                              alt={creator.displayName}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            creator.displayName[0]?.toUpperCase()
                          )}
                        </div>
                        <div className="text-left">
                          <div className="text-xs font-bold flex items-center gap-1">
                            <span>{creator.displayName}</span>
                            <RoleTag
                              role={creator.role}
                              verifiedCreator={creator.verifiedCreator}
                              verifiedAdminBadge={creator.verifiedAdminBadge}
                              ownerBadge={creator.ownerBadge}
                              moderatorBadge={creator.moderatorBadge}
                              roleBadge={creator.roleBadge}
                              compact
                            />
                          </div>
                          <div className="text-[11px] text-slate-500">@{creator.username}</div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h1 className="text-xl font-bold font-display flex items-center gap-2">
                    <Globe className="w-5 h-5 text-sky-400" />
                    Online AU Library
                  </h1>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Read, like, favorite, repost, bookmark, and comment on community AUs.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setExploreFollowingOnly((v) => !v)}
                    className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                      exploreFollowingOnly
                        ? 'border-sky-500 bg-sky-500/15 text-sky-600 dark:text-sky-300'
                        : 'border-slate-200 dark:border-white/10 bg-white dark:bg-[#0D1424] text-slate-600 dark:text-slate-300 hover:border-sky-400'
                    }`}
                  >
                    Following
                  </button>
                  <button
                    type="button"
                    onClick={() => setHideTriggerWarnings((v) => !v)}
                    className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                      hideTriggerWarnings
                        ? 'border-amber-500 bg-amber-500/15 text-amber-600 dark:text-amber-300'
                        : 'border-slate-200 dark:border-white/10 bg-white dark:bg-[#0D1424] text-slate-600 dark:text-slate-300 hover:border-amber-400'
                    }`}
                    title="Hide AUs marked with Content / Trigger Warnings"
                  >
                    {hideTriggerWarnings ? 'TW Hidden' : 'Hide TW'}
                  </button>
                  {selectedTag && (
                    <button
                      type="button"
                      onClick={() => setSelectedTag('')}
                      className="px-2.5 py-2 rounded-xl text-xs font-semibold border border-sky-500/50 bg-sky-500/15 text-sky-600 dark:text-sky-300 inline-flex items-center gap-1"
                    >
                      <Hash className="w-3 h-3" />
                      <span>{selectedTag}</span>
                      <X className="w-3 h-3 ml-0.5" />
                    </button>
                  )}
                  <select
                    value={exploreCategory}
                    onChange={(e) => setExploreCategory(e.target.value)}
                    className="px-3 py-2 rounded-xl text-xs bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 outline-none"
                  >
                    <option value="all">All Categories</option>
                    {(websiteSettings?.categories || []).map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <div className="relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search AUs or authors..."
                      className="pl-9 pr-3 py-2 rounded-xl text-sm bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 outline-none focus:border-sky-500 w-52 sm:w-64"
                    />
                  </div>
                  <button
                    onClick={onRefreshPublished}
                    className="p-2 rounded-xl border border-slate-200 dark:border-white/10 hover:border-sky-400"
                    title="Refresh online feed"
                  >
                    <RefreshCw className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {(() => {
                const auById = new Map<string, PublishedAuRecord>();
                for (const au of publishedAus) auById.set(au.id, au);
                const continueItems = readingProgressList
                  .map((p) => ({ progress: p, au: auById.get(p.publishId) }))
                  .filter(
                    (entry): entry is { progress: ReadingProgressRecord; au: PublishedAuRecord } =>
                      Boolean(entry.au)
                  )
                  .slice(0, 6);

                const q = searchQuery.trim().toLowerCase();
                const matchingCreators = q
                  ? Object.values(publicProfiles)
                      .filter(
                        (p) =>
                          p.displayName.toLowerCase().includes(q) ||
                          p.username.toLowerCase().includes(q)
                      )
                      .slice(0, 12)
                  : [];

                const visibleOnline = publicFeedAus
                  .filter((au) => exploreCategory === 'all' || au.category === exploreCategory)
                  .filter((au) => !exploreFollowingOnly || Boolean(myFollowingIds?.has(au.authorId)))
                  .filter(
                    (au) =>
                      !hideTriggerWarnings || !au.triggerWarnings || au.triggerWarnings.length === 0
                  )
                  .filter(
                    (au) =>
                      !selectedTag ||
                      au.tags.some((t) => t.toLowerCase() === selectedTag.toLowerCase())
                  )
                  .filter(
                    (au) =>
                      !q ||
                      au.title.toLowerCase().includes(q) ||
                      (au.subtitle || '').toLowerCase().includes(q) ||
                      (au.seriesTitle || '').toLowerCase().includes(q) ||
                      au.authorName.toLowerCase().includes(q) ||
                      au.synopsis.toLowerCase().includes(q) ||
                      au.category.toLowerCase().includes(q) ||
                      au.tags.some((t) => t.toLowerCase().includes(q))
                  );

                return (
                  <div className="space-y-6">
                    {continueItems.length > 0 && (
                      <div className="space-y-2">
                        <div className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                          <BookMarked className="w-3.5 h-3.5 text-sky-400" />
                          Continue Reading
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                          {continueItems.map(({ progress, au }) => {
                            const pct = Math.min(
                              100,
                              Math.max(
                                5,
                                Math.round(
                                  ((progress.panelIndex + 1) / Math.max(1, progress.totalPanels)) * 100
                                )
                              )
                            );
                            return (
                              <button
                                key={au.id}
                                onClick={() => onReadPublishedAu(au)}
                                className="p-3 rounded-2xl bg-white/90 dark:bg-[#0D1424]/85 border border-slate-200 dark:border-white/10 hover:border-sky-500/50 text-left space-y-2 transition-colors"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-xs font-bold truncate">{au.title}</span>
                                  <span className="text-[11px] font-mono-nums text-sky-400 shrink-0">
                                    {progress.panelIndex + 1}/{progress.totalPanels}
                                  </span>
                                </div>
                                <div className="h-1.5 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                                  <div
                                    className="h-full bg-sky-500 rounded-full transition-all"
                                    style={{ width: `${pct}%` }}
                                  />
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                    {matchingCreators.length > 0 && (
                      <div className="space-y-2">
                        <div className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                          People ({matchingCreators.length})
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                          {matchingCreators.map((creator) => {
                            const isPrivateAccount =
                              creator.privacy?.profileVisibility === 'private';
                            return (
                              <button
                                key={creator.uid}
                                onClick={() => onOpenProfile(creator.uid)}
                                className="p-3 rounded-2xl bg-white dark:bg-[#0D1424]/85 border border-slate-200 dark:border-white/10 hover:border-sky-500/50 flex items-center gap-3 text-left transition-colors"
                              >
                                <div className="w-10 h-10 rounded-full bg-slate-800 overflow-hidden flex items-center justify-center text-xs font-bold text-white shrink-0">
                                  {creator.photoURL ? (
                                    <img
                                      src={creator.photoURL}
                                      alt={creator.displayName}
                                      referrerPolicy="no-referrer"
                                      className="w-full h-full object-cover"
                                    />
                                  ) : (
                                    creator.displayName[0]?.toUpperCase() || 'A'
                                  )}
                                </div>
                                <div className="min-w-0 flex-1">
                                  <div className="text-xs font-bold flex items-center gap-1.5 flex-wrap">
                                    <span className="truncate">{creator.displayName}</span>
                                    <RoleTag
                                      role={creator.role}
                                      verifiedCreator={creator.verifiedCreator}
                                      verifiedAdminBadge={creator.verifiedAdminBadge}
                                      ownerBadge={creator.ownerBadge}
                                      moderatorBadge={creator.moderatorBadge}
                                      roleBadge={creator.roleBadge}
                                      compact
                                    />
                                  </div>
                                  <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5 truncate mt-0.5">
                                    <span>@{creator.username}</span>
                                    {isPrivateAccount && (
                                      <span className="inline-flex items-center gap-0.5 text-slate-400">
                                        · <Lock className="w-2.5 h-2.5" /> Private
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {visibleOnline.length === 0 ? (
                      <div className="rounded-3xl border border-dashed border-slate-300 dark:border-white/15 p-12 text-center space-y-3">
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                          {publicFeedAus.length === 0
                            ? 'No AUs have been published online yet. Open any project and click Publish AU to be the first!'
                            : 'No published AUs match your current filters.'}
                        </p>
                        {projects[0] && (
                          <button
                            onClick={() => onPublishProject(projects[0].id)}
                            className="px-4 py-2 rounded-xl bg-sky-500 text-slate-950 font-semibold text-xs hover:bg-sky-400"
                          >
                            Publish Your AU Online
                          </button>
                        )}
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                    {visibleOnline.map((au) => {
                      const liveAuthor = publicProfiles[au.authorId];
                      const displayAuthor = liveAuthor?.displayName || au.authorName;
                      const displayRole = liveAuthor?.role || au.authorRole;
                      const verified = liveAuthor?.verifiedCreator;
                      return (
                        <div
                          key={au.id}
                          className="rounded-3xl bg-white/85 dark:bg-[#0D1424]/75 backdrop-blur-xl border border-slate-200/80 dark:border-white/12 overflow-hidden flex flex-col hover:border-sky-500/50 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-sky-500/10 transition-all duration-200 group"
                        >
                          <button
                            onClick={() => onReadPublishedAu(au)}
                            className={`h-32 w-full bg-gradient-to-br ${au.coverColor} p-4 flex flex-col justify-between text-left relative overflow-hidden`}
                            style={
                              au.coverImageUrl
                                ? {
                                    backgroundImage: `linear-gradient(to top, rgba(7,11,20,0.85), rgba(7,11,20,0.25)), url(${au.coverImageUrl})`,
                                    backgroundSize: 'cover',
                                    backgroundPosition: 'center',
                                  }
                                : undefined
                            }
                          >
                            <div className="flex items-center justify-between w-full">
                              <span className="text-xs font-medium text-white/90">
                                {au.category}
                              </span>
                              {au.featured && (
                                <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-300">
                                  <Star className="w-3.5 h-3.5 fill-current shrink-0" strokeWidth={1.85} />
                                  <span>Featured</span>
                                </span>
                              )}
                            </div>
                            <div className="flex items-center justify-between w-full">
                              <div className="flex items-center gap-1.5">
                                {au.characters.slice(0, 4).map((c) => (
                                  <div
                                    key={c.id}
                                    className="w-7 h-7 rounded-full border-2 border-slate-900/60 overflow-hidden bg-slate-800 flex items-center justify-center text-[10px] font-bold text-white"
                                  >
                                    {c.avatarUrl ? (
                                      <img
                                        src={c.avatarUrl}
                                        alt={c.name}
                                        referrerPolicy="no-referrer"
                                        className="w-full h-full object-cover"
                                      />
                                    ) : (
                                      c.name[0]
                                    )}
                                  </div>
                                ))}
                              </div>
                              <span className="text-[11px] font-medium text-white/80 capitalize">
                                {au.status}
                              </span>
                            </div>
                          </button>

                          <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                            <div>
                              <button
                                onClick={() => onReadPublishedAu(au)}
                                className="text-base font-bold font-display text-left hover:text-sky-500 transition-colors line-clamp-1"
                              >
                                {au.title}
                              </button>
                              {au.seriesTitle && (
                                <div className="text-[11px] font-semibold text-indigo-400 line-clamp-1 mt-0.5">
                                  {au.seriesTitle}
                                  {au.chapterNumber ? ` · Ch. ${au.chapterNumber}` : ''}
                                </div>
                              )}
                              {au.subtitle && (
                                <div className="text-[11px] text-sky-400 line-clamp-1 mt-0.5">
                                  {au.subtitle}
                                </div>
                              )}

                              <div className="flex items-center gap-1.5 flex-wrap mt-1 text-xs text-slate-600 dark:text-slate-300">
                                <button
                                  onClick={() => onOpenProfile(au.authorId)}
                                  className="hover:text-sky-400 hover:underline font-medium"
                                >
                                  by {displayAuthor}
                                </button>
                                <RoleTag
                                  role={displayRole}
                                  verifiedCreator={verified}
                                  verifiedAdminBadge={liveAuthor?.verifiedAdminBadge}
                                  ownerBadge={liveAuthor?.ownerBadge}
                                  moderatorBadge={liveAuthor?.moderatorBadge}
                                  roleBadge={liveAuthor?.roleBadge}
                                  compact
                                />
                              </div>

                              <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 line-clamp-2">
                                {au.synopsis || 'Tap to read this alternate universe story.'}
                              </p>

                              {au.tags && au.tags.length > 0 && (
                                <div className="flex flex-wrap items-center gap-1.5 mt-2">
                                  {au.tags.slice(0, 3).map((tag) => (
                                    <button
                                      key={tag}
                                      type="button"
                                      onClick={() =>
                                        setSelectedTag((prev) =>
                                          prev.toLowerCase() === tag.toLowerCase() ? '' : tag
                                        )
                                      }
                                      className={`text-[11px] hover:text-sky-400 transition-colors ${
                                        selectedTag.toLowerCase() === tag.toLowerCase()
                                          ? 'text-sky-400 font-semibold underline'
                                          : 'text-slate-400'
                                      }`}
                                    >
                                      #{tag}
                                    </button>
                                  ))}
                                </div>
                              )}

                              {au.triggerWarnings && au.triggerWarnings.length > 0 && (
                                <div className="mt-2 text-[11px] text-amber-400 flex items-center gap-1">
                                  <AlertTriangle className="w-3 h-3 shrink-0" />
                                  <span className="truncate">
                                    CW: {au.triggerWarnings.join(', ')}
                                  </span>
                                </div>
                              )}

                              <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400 mt-2.5 font-mono-nums">
                                <span className="inline-flex items-center gap-1">
                                  <Eye className="w-3 h-3" /> {au.viewsCount}
                                </span>
                                <span className="inline-flex items-center gap-1">
                                  <Heart className="w-3 h-3 text-rose-400" /> {au.likesCount}
                                </span>
                                <span className="inline-flex items-center gap-1">
                                  <MessageSquare className="w-3 h-3" /> {au.commentsCount}
                                </span>
                                <span>· {au.panelCount} panels</span>
                                <span>· {au.readingTimeMinutes || 1}m read</span>
                              </div>
                            </div>

                            <div className="pt-3 border-t border-slate-100 dark:border-white/10 flex items-center gap-2">
                              <button
                                onClick={() => onReadPublishedAu(au)}
                                className="flex-1 py-2 rounded-xl bg-sky-500/15 text-sky-600 dark:text-sky-300 text-xs font-semibold hover:bg-sky-500/25 transition-colors flex items-center justify-center gap-1.5"
                              >
                                <BookOpen className="w-3.5 h-3.5" />
                                Read AU
                              </button>
                              <button
                                onClick={() =>
                                  setReportModalTarget({
                                    contentId: au.id,
                                    contentType: 'au',
                                    contentTitle: au.title,
                                    reportedUserId: au.authorId,
                                    reportedUserName: displayAuthor,
                                  })
                                }
                                className="p-2 rounded-xl border border-slate-200 dark:border-white/10 text-slate-400 hover:text-rose-400"
                                title="Report AU confidentially"
                              >
                                <Flag className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                      </div>
                    )}
                  </div>
                );
              })()}
            </section>
          ) : (
            <>
              {/* Quick Start Templates */}
              <section>
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-base font-semibold font-display">Start from a Story Format</h2>
                  <div className="flex items-center gap-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".json,.auverse.json"
                      className="hidden"
                      onChange={handleImportJson}
                    />
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-medium flex items-center gap-1.5 hover:bg-slate-100 dark:hover:bg-white/5 transition-colors whitespace-nowrap"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      Import Project JSON
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                  {QUICK_TEMPLATES.map((qt) => (
                    <button
                      key={qt.name}
                      onClick={() =>
                        createProject({
                          name: qt.name,
                          category: qt.category,
                          templateSkin: qt.skin,
                        })
                      }
                      className="text-left p-4 rounded-2xl bg-white/85 dark:bg-[#0D1424]/75 backdrop-blur-xl border border-slate-200/80 dark:border-white/12 hover:border-sky-500/60 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-sky-500/10 active:scale-[0.985] transition-all duration-200 group"
                    >
                      <div className="text-sm font-semibold group-hover:text-sky-500 transition-colors">
                        {qt.name}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                        {qt.subtitle}
                      </div>
                    </button>
                  ))}
                </div>
              </section>

              {/* Search & Sort Controls */}
              <section className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <h1 className="text-xl font-bold font-display">
                    {selectedFolderId
                      ? folders.find((f) => f.id === selectedFolderId)?.name || 'Projects'
                      : filter === 'favorites'
                        ? 'Favorite Projects'
                        : filter === 'archived'
                          ? 'Archived Projects'
                          : 'Recent AU Projects'}
                  </h1>

                  <div className="flex items-center gap-2.5">
                    <div className="relative">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search projects or tags..."
                        className="pl-9 pr-3 py-2 rounded-xl text-sm bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 outline-none focus:border-sky-500 w-56 sm:w-64"
                      />
                    </div>
                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as 'updated' | 'name' | 'panels')}
                      className="px-3 py-2 rounded-xl text-sm bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 outline-none"
                    >
                      <option value="updated">Last Modified</option>
                      <option value="name">Name (A-Z)</option>
                      <option value="panels">Panel Count</option>
                    </select>
                  </div>
                </div>

                {filteredProjects.length === 0 ? (
                  <div className="rounded-3xl border border-dashed border-slate-300 dark:border-white/15 p-12 text-center space-y-3">
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      No projects match your current filter.
                    </p>
                    <button
                      onClick={() => createProject()}
                      className="px-4 py-2 rounded-xl bg-sky-500 text-slate-950 font-semibold text-sm hover:bg-sky-400 transition-colors"
                    >
                      Create New AU Project
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                    {filteredProjects.map((project) => {
                      const approxKb = Math.max(
                        4,
                        Math.round(JSON.stringify(project).length / 1024)
                      );
                      return (
                        <div
                          key={project.id}
                          className="rounded-3xl bg-white/85 dark:bg-[#0D1424]/75 backdrop-blur-xl border border-slate-200/80 dark:border-white/12 overflow-hidden flex flex-col hover:border-sky-500/50 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-sky-500/10 transition-all duration-200 group"
                        >
                          {/* Cover Thumbnail */}
                          <button
                            onClick={() => openProject(project.id)}
                            className={`h-32 w-full bg-gradient-to-br ${project.coverColor} p-4 flex flex-col justify-between text-left relative overflow-hidden`}
                          >
                            <div className="flex items-center justify-between w-full">
                              <span className="text-xs font-medium text-white/80">
                                {project.category}
                              </span>
                              <span className="text-xs font-mono-nums text-white/75">
                                v{project.version}
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              {project.characters.slice(0, 4).map((c) => (
                                <div
                                  key={c.id}
                                  className="w-7 h-7 rounded-full border-2 border-slate-900/60 overflow-hidden bg-slate-800 flex items-center justify-center text-[10px] font-bold text-white"
                                >
                                  {c.avatarUrl ? (
                                    <img
                                      src={c.avatarUrl}
                                      alt={c.name}
                                      referrerPolicy="no-referrer"
                                      className="w-full h-full object-cover"
                                    />
                                  ) : (
                                    c.name[0]
                                  )}
                                </div>
                              ))}
                            </div>
                          </button>

                          {/* Card Body */}
                          <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                            <div>
                              {renamingId === project.id ? (
                                <form
                                  onSubmit={(e) => {
                                    e.preventDefault();
                                    updateProjectMeta(project.id, {
                                      name: renameText.trim() || project.name,
                                    });
                                    setRenamingId(null);
                                  }}
                                  className="flex gap-1.5"
                                >
                                  <input
                                    autoFocus
                                    value={renameText}
                                    onChange={(e) => setRenameText(e.target.value)}
                                    onBlur={() => setRenamingId(null)}
                                    className="flex-1 px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-sky-500 text-sm font-semibold outline-none"
                                  />
                                </form>
                              ) : (
                                <button
                                  onClick={() => openProject(project.id)}
                                  onDoubleClick={() => {
                                    setRenamingId(project.id);
                                    setRenameText(project.name);
                                  }}
                                  className="text-base font-bold font-display text-left hover:text-sky-500 transition-colors line-clamp-1"
                                >
                                  {project.name}
                                </button>
                              )}

                              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                                {project.description}
                              </p>

                              {/* Unboxed Metadata (Zero-Pill Rule) */}
                              <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 mt-2.5 font-mono-nums">
                                <span>{project.panels.length} panels</span>
                                <span aria-hidden="true">·</span>
                                <span>{project.characters.length} cast</span>
                                <span aria-hidden="true">·</span>
                                <span>{approxKb} KB</span>
                                <span aria-hidden="true">·</span>
                                <span>
                                  {new Date(project.updatedAt).toLocaleDateString()}
                                </span>
                              </div>
                            </div>

                            {/* Actions Bar */}
                            <div className="pt-3 border-t border-slate-100 dark:border-white/10 flex items-center justify-between gap-2">
                              <button
                                onClick={() => openProject(project.id)}
                                className="px-3 py-1.5 rounded-lg bg-sky-500/15 text-sky-600 dark:text-sky-300 text-xs font-semibold hover:bg-sky-500/25 transition-colors"
                              >
                                Open Studio
                              </button>

                              <div className="flex items-center gap-1">
                                <button
                                  onClick={() => onPublishProject(project.id)}
                                  className="p-1.5 rounded-lg text-slate-400 hover:text-sky-400"
                                  title="Publish AU Online"
                                >
                                  <Globe className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() =>
                                    updateProjectMeta(project.id, {
                                      isFavorite: !project.isFavorite,
                                    })
                                  }
                                  className={`p-1.5 rounded-lg transition-colors ${
                                    project.isFavorite
                                      ? 'text-amber-400'
                                      : 'text-slate-400 hover:text-slate-900 dark:hover:text-white'
                                  }`}
                                  title="Favorite"
                                >
                                  <Star
                                    className="w-3.5 h-3.5"
                                    fill={project.isFavorite ? 'currentColor' : 'none'}
                                  />
                                </button>
                                <button
                                  onClick={() => duplicateProject(project.id)}
                                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white"
                                  title="Duplicate"
                                >
                                  <Copy className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => handleExportProjectJson(project)}
                                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white"
                                  title="Export JSON"
                                >
                                  <Download className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() =>
                                    updateProjectMeta(project.id, {
                                      isArchived: !project.isArchived,
                                    })
                                  }
                                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white"
                                  title={project.isArchived ? 'Restore' : 'Archive'}
                                >
                                  <Archive className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => setConfirmDeleteProjectId(project.id)}
                                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400"
                                  title="Delete"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </>
          )}

          <footer className="pt-4 border-t border-slate-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span>AUVERSE Studio · Developer: arce</span>
            <div className="flex flex-wrap items-center gap-4">
              <button onClick={onOpenPrivacy} className="hover:text-sky-400 font-medium">
                Privacy
              </button>
              <button onClick={onOpenAppeals} className="hover:text-sky-400 font-medium">
                Safety & Appeals
              </button>
              <button onClick={onOpenTransparency} className="hover:text-sky-400 font-medium">
                Guidelines
              </button>
              <button onClick={onOpenSupport} className="hover:text-sky-400 font-medium">
                Support
              </button>
              {isStaff && (
                <button onClick={onOpenAdminPanel} className="text-sky-400 hover:underline font-semibold">
                  Admin Console
                </button>
              )}
            </div>
          </footer>
        </main>
      </div>

      {confirmDeleteProjectId && (() => {
        const target = projects.find((p) => p.id === confirmDeleteProjectId);
        if (!target) return null;
        return (
          <div
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4"
            onClick={() => setConfirmDeleteProjectId(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="max-w-sm w-full rounded-[22px] bg-white dark:bg-[#0A101F] border border-slate-200 dark:border-white/15 p-5 shadow-2xl space-y-4"
            >
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-500/15 text-rose-400 flex items-center justify-center shrink-0">
                  <Trash2 className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-bold font-display">Delete project?</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    “{target.name}” will be removed from this device and your cloud workspace.
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setConfirmDeleteProjectId(null)}
                  className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-white/15 text-xs font-semibold hover:border-sky-400"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const idToDelete = target.id;
                    setConfirmDeleteProjectId(null);
                    deleteProject(idToDelete);
                  }}
                  className="px-3.5 py-2 rounded-xl bg-rose-500 hover:bg-rose-400 text-white text-xs font-semibold"
                >
                  Delete Project
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
