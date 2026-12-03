import React, { useMemo, useRef, useState } from 'react';
import {
  Archive,
  BookOpen,
  Copy,
  Download,
  FolderPlus,
  Globe,
  Layers,
  LifeBuoy,
  LogOut,
  Megaphone,
  Moon,
  Pin,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Star,
  Sun,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import { useStudioStore } from '../store/useStudioStore';
import { Project } from '../types/studio';
import { AnnouncementRecord, PublishedAuRecord, UserRole } from '../lib/firestoreSync';
import { BrandLogo } from './BrandLogo';
import { RoleTag } from './RoleTag';

type DashboardFilter = 'all' | 'recent' | 'favorites' | 'archived' | 'explore';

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
  latestAnnouncement,
  publishedAus,
  onRefreshPublished,
  onReadPublishedAu,
  onPublishProject,
  onSignOut,
  onOpenSupport,
  onOpenAdminPanel,
}: {
  authUser: { uid: string; displayName: string | null; email: string | null; photoURL: string | null };
  userRole: UserRole;
  isAdmin: boolean;
  latestAnnouncement: AnnouncementRecord | null;
  publishedAus: PublishedAuRecord[];
  onRefreshPublished: () => void;
  onReadPublishedAu: (au: PublishedAuRecord) => void;
  onPublishProject: (projectId: string) => void;
  onSignOut: () => void;
  onOpenSupport: () => void;
  onOpenAdminPanel: () => void;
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
    pushToast,
  } = useStudioStore();

  const [filter, setFilter] = useState<DashboardFilter>('all');
  const [selectedFolderId, setSelectedFolderId] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'updated' | 'name' | 'panels'>('updated');
  const [newFolderName, setNewFolderName] = useState('');
  const [showFolderInput, setShowFolderInput] = useState(false);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameText, setRenameText] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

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
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-[#070B14] dark:text-slate-100 flex flex-col">
      {/* Strict 3-Zone Top Bar */}
      <header className="h-16 px-4 sm:px-6 border-b border-slate-200 dark:border-white/10 bg-white/80 dark:bg-[#0A101F]/80 backdrop-blur-xl flex items-center justify-between gap-4 sm:gap-8 sticky top-0 z-30">
        <BrandLogo size={30} className="shrink-0" />

        <nav className="hidden md:flex items-center gap-5 text-sm font-medium">
          {(
            [
              ['all', 'All Projects'],
              ['recent', 'Recent'],
              ['favorites', 'Favorites'],
              ['archived', 'Archived'],
              ['explore', `Explore AUs (${publishedAus.length})`],
            ] as [DashboardFilter, string][]
          ).map(([key, label]) => (
            <button
              key={key}
              onClick={() => {
                setFilter(key);
                setSelectedFolderId('');
                if (key === 'explore') onRefreshPublished();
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
            onClick={onOpenSupport}
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-medium flex items-center gap-1.5 hover:border-sky-400 whitespace-nowrap shrink-0"
            title="Support"
          >
            <LifeBuoy className="w-3.5 h-3.5 text-sky-400" />
            <span className="hidden sm:inline">Support</span>
          </button>
          {isAdmin && (
            <button
              onClick={onOpenAdminPanel}
              className="px-2.5 sm:px-3 py-2 rounded-xl border border-sky-500/40 bg-sky-500/10 text-sky-500 dark:text-sky-300 text-xs font-semibold flex items-center gap-1.5 hover:bg-sky-500/20 whitespace-nowrap shrink-0"
              title="Open Admin Panel"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Admin</span>
            </button>
          )}
          <button
            onClick={onSignOut}
            className="lg:hidden px-2.5 py-2 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0"
            title="Sign out"
          >
            <LogOut className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => createProject()}
            className="px-3.5 sm:px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-xs transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            New Project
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
                  onClick={() => setSelectedFolderId('')}
                  className={`w-full px-2.5 py-2 rounded-xl text-left text-sm flex items-center justify-between transition-colors ${
                    !selectedFolderId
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
                          onClick={() => setSelectedFolderId(folder.id)}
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
              <div className="min-w-0">
                <div className="text-xs font-semibold flex items-center gap-1.5 flex-wrap">
                  <span className="truncate">{authUser.displayName || 'Creator'}</span>
                  <RoleTag role={userRole} compact />
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                  Cloud sync active
                </div>
              </div>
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
        <main className="flex-1 p-6 lg:p-8 overflow-y-auto space-y-8">
          {latestAnnouncement && (
            <div className="p-4 rounded-2xl bg-sky-500/10 border border-sky-500/25 flex items-start gap-3">
              <Megaphone className="w-4 h-4 text-sky-400 mt-0.5 shrink-0" />
              <div className="min-w-0 flex-1">
                <div className="text-xs font-bold text-slate-900 dark:text-white">
                  {latestAnnouncement.title}
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                  {latestAnnouncement.body}
                </p>
              </div>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 shrink-0">
                by {latestAnnouncement.authorName}
              </span>
            </div>
          )}
          {/* Mobile Tab Bar */}
          <div className="flex md:hidden items-center gap-2 overflow-x-auto pb-1">
            {(
              [
                ['all', 'Projects'],
                ['explore', `Explore AUs (${publishedAus.length})`],
                ['favorites', 'Favorites'],
                ['archived', 'Archived'],
              ] as [DashboardFilter, string][]
            ).map(([key, label]) => (
              <button
                key={key}
                onClick={() => {
                  setFilter(key);
                  setSelectedFolderId('');
                  if (key === 'explore') onRefreshPublished();
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap ${
                  filter === key
                    ? 'bg-sky-500 text-slate-950'
                    : 'bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 text-slate-500 dark:text-slate-300'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {filter === 'explore' ? (
            <section className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h1 className="text-xl font-bold font-display flex items-center gap-2">
                    <Globe className="w-5 h-5 text-sky-400" />
                    Online AU Library
                  </h1>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Read, like, and comment on AUs published online by the AUVERSE Studio community.
                  </p>
                </div>

                <div className="flex items-center gap-2">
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
                const q = searchQuery.trim().toLowerCase();
                const visibleOnline = publishedAus.filter(
                  (au) =>
                    !q ||
                    au.title.toLowerCase().includes(q) ||
                    au.authorName.toLowerCase().includes(q) ||
                    au.synopsis.toLowerCase().includes(q) ||
                    au.category.toLowerCase().includes(q) ||
                    au.tags.some((t) => t.toLowerCase().includes(q))
                );

                if (visibleOnline.length === 0) {
                  return (
                    <div className="rounded-3xl border border-dashed border-slate-300 dark:border-white/15 p-12 text-center space-y-3">
                      <p className="text-sm text-slate-500 dark:text-slate-400">
                        {publishedAus.length === 0
                          ? 'No AUs have been published online yet. Open any project and click Publish Online to be the first!'
                          : 'No published AUs match your search.'}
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
                  );
                }

                return (
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                    {visibleOnline.map((au) => (
                      <div
                        key={au.id}
                        className="rounded-3xl bg-white dark:bg-[#0D1424]/85 border border-slate-200 dark:border-white/10 overflow-hidden flex flex-col hover:border-sky-500/50 transition-all group"
                      >
                        <button
                          onClick={() => onReadPublishedAu(au)}
                          className={`h-32 w-full bg-gradient-to-br ${au.coverColor} p-4 flex flex-col justify-between text-left`}
                        >
                          <div className="flex items-center justify-between w-full">
                            <span className="text-xs font-medium text-white/85">
                              {au.category}
                            </span>
                            {au.featured && (
                              <span className="text-xs font-semibold text-amber-300">
                                ★ Featured
                              </span>
                            )}
                          </div>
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
                        </button>

                        <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                          <div>
                            <button
                              onClick={() => onReadPublishedAu(au)}
                              className="text-base font-bold font-display text-left hover:text-sky-500 transition-colors line-clamp-1"
                            >
                              {au.title}
                            </button>

                            <div className="flex items-center gap-1.5 flex-wrap mt-1 text-xs text-slate-600 dark:text-slate-300">
                              <span>by {au.authorName}</span>
                              <RoleTag role={au.authorRole} compact />
                            </div>

                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 line-clamp-2">
                              {au.synopsis || 'Tap to read this alternate universe story.'}
                            </p>

                            <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 mt-2.5 font-mono-nums">
                              <span>{au.panelCount} panels</span>
                              <span aria-hidden="true">·</span>
                              <span>{au.characterCount} cast</span>
                              <span aria-hidden="true">·</span>
                              <span>{new Date(au.updatedAt).toLocaleDateString()}</span>
                            </div>
                          </div>

                          <div className="pt-3 border-t border-slate-100 dark:border-white/10 flex items-center justify-between gap-2">
                            <button
                              onClick={() => onReadPublishedAu(au)}
                              className="w-full py-2 rounded-xl bg-sky-500/15 text-sky-600 dark:text-sky-300 text-xs font-semibold hover:bg-sky-500/25 transition-colors flex items-center justify-center gap-1.5"
                            >
                              <BookOpen className="w-3.5 h-3.5" />
                              Read AU
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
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
                      className="text-left p-4 rounded-2xl bg-white dark:bg-[#0D1424]/80 border border-slate-200 dark:border-white/10 hover:border-sky-500/60 transition-all group"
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
                          className="rounded-3xl bg-white dark:bg-[#0D1424]/85 border border-slate-200 dark:border-white/10 overflow-hidden flex flex-col hover:border-sky-500/50 transition-all group"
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
                                  onClick={() => deleteProject(project.id)}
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
            <div className="flex items-center gap-4">
              <button onClick={onOpenSupport} className="hover:text-sky-400 font-medium">
                Support
              </button>
              {isAdmin && (
                <button onClick={onOpenAdminPanel} className="text-sky-400 hover:underline font-semibold">
                  Admin Panel
                </button>
              )}
            </div>
          </footer>
        </main>
      </div>
    </div>
  );
}
