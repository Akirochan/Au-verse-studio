import { create } from 'zustand';
import {
  Character,
  MediaAsset,
  Panel,
  PanelCategory,
  PanelPayload,
  PanelStyleSettings,
  Project,
  ProjectFolder,
  ProjectVersion,
  SaveStatus,
  ToastItem,
} from '../types/studio';
import {
  SEED_ASSETS,
  SEED_FOLDERS,
  SEED_PROJECTS,
} from '../data/seedProjects';
import {
  createDefaultPayload,
  createDefaultStyle,
  TEMPLATE_CATALOG,
} from '../data/templateCatalog';

const STORAGE_KEY = 'auverse_studio_workspace_v1';

interface HistorySnapshot {
  panels: Panel[];
  characters: Character[];
}

interface StudioState {
  uiTheme: 'dark' | 'light';
  viewMode: 'dashboard' | 'editor' | 'admin';
  editorLayout: 'canvas' | 'storyboard';
  leftTab: 'panels' | 'cast' | 'templates' | 'assets' | 'ai' | 'versions';
  rightTab: 'content' | 'style' | 'layout';

  projects: Project[];
  folders: ProjectFolder[];
  assets: MediaAsset[];
  activeProjectId: string;
  selectedPanelIds: string[];

  // Canvas viewport
  zoom: number;
  panX: number;
  panY: number;
  snapGrid: boolean;
  canvasBlur: number;

  // Undo/redo per session
  past: HistorySnapshot[];
  future: HistorySnapshot[];

  // Persistence & notifications
  saveStatus: SaveStatus;
  lastSavedAt: string;
  toasts: ToastItem[];
  userUid: string | null;

  // Modals & Docks
  isStyleModalOpen: boolean;
  isExportModalOpen: boolean;
  isSearchModalOpen: boolean;
  isPreviewModalOpen: boolean;
  isCanvaModalOpen: boolean;
  isLeftDockOpen: boolean;
  isRightInspectorOpen: boolean;
  editingCharacterId: string | null;
  isAdminModalOpen: boolean;
  isSupportModalOpen: boolean;
  isPublishModalOpen: boolean;
  isNotificationsModalOpen: boolean;
  isPrivacyModalOpen: boolean;
  isTransparencyModalOpen: boolean;
  isAppealsModalOpen: boolean;
  isProfileModalOpen: boolean;
  viewingProfileUid: string | null;
  reportModalTarget: {
    contentId: string;
    contentType: 'au' | 'comment' | 'user';
    contentTitle: string;
    reportedUserId: string;
    reportedUserName: string;
  } | null;

  // Actions
  setUiTheme: (theme: 'dark' | 'light') => void;
  setViewMode: (mode: 'dashboard' | 'editor' | 'admin') => void;
  setEditorLayout: (layout: 'canvas' | 'storyboard') => void;
  setLeftTab: (tab: StudioState['leftTab']) => void;
  setRightTab: (tab: StudioState['rightTab']) => void;
  setUserUid: (uid: string | null) => void;
  setSaveStatus: (status: SaveStatus) => void;
  hydrateFromStorage: () => void;
  mergeCloudProjects: (cloudProjects: Project[]) => void;

  // Modals & Docks
  setStyleModalOpen: (open: boolean) => void;
  setExportModalOpen: (open: boolean) => void;
  setSearchModalOpen: (open: boolean) => void;
  setPreviewModalOpen: (open: boolean) => void;
  setCanvaModalOpen: (open: boolean) => void;
  setLeftDockOpen: (open: boolean) => void;
  setRightInspectorOpen: (open: boolean) => void;
  setEditingCharacterId: (id: string | null) => void;
  setAdminModalOpen: (open: boolean) => void;
  setSupportModalOpen: (open: boolean) => void;
  setPublishModalOpen: (open: boolean) => void;
  setNotificationsModalOpen: (open: boolean) => void;
  setPrivacyModalOpen: (open: boolean) => void;
  setTransparencyModalOpen: (open: boolean) => void;
  setAppealsModalOpen: (open: boolean) => void;
  setProfileModalOpen: (open: boolean) => void;
  setViewingProfileUid: (uid: string | null) => void;
  setReportModalTarget: (
    target: {
      contentId: string;
      contentType: 'au' | 'comment' | 'user';
      contentTitle: string;
      reportedUserId: string;
      reportedUserName: string;
    } | null
  ) => void;

  // Toast
  pushToast: (toast: Omit<ToastItem, 'id'>) => void;
  dismissToast: (id: string) => void;

  // Canvas
  setZoom: (zoom: number) => void;
  setPan: (x: number, y: number) => void;
  toggleSnapGrid: () => void;
  setCanvasBlur: (blur: number) => void;

  // Project CRUD
  openProject: (projectId: string) => void;
  createProject: (opts?: { name?: string; category?: string; folderId?: string; templateSkin?: string }) => string;
  updateProjectMeta: (projectId: string, patch: Partial<Project>) => void;
  duplicateProject: (projectId: string) => void;
  deleteProject: (projectId: string) => void;
  importProjectJson: (project: Project) => void;

  // Folders
  createFolder: (name: string, color?: string) => void;
  togglePinFolder: (folderId: string) => void;
  deleteFolder: (folderId: string) => void;

  // Panels
  selectPanel: (panelId: string, multi?: boolean) => void;
  addPanel: (category?: PanelCategory, skin?: string, coords?: { x: number; y: number }) => string;
  updatePanel: (panelId: string, patch: Partial<Panel>, recordHistory?: boolean) => void;
  updatePanelPayload: (panelId: string, patch: Partial<PanelPayload>, recordHistory?: boolean) => void;
  updatePanelStyle: (panelId: string, patch: Partial<PanelStyleSettings>, recordHistory?: boolean) => void;
  duplicatePanel: (panelId: string) => void;
  deletePanel: (panelId: string) => void;
  reorderPanels: (sourceId: string, targetId: string) => void;

  // Cast / Characters
  addCharacter: (char?: Partial<Character>) => string;
  updateCharacter: (charId: string, patch: Partial<Character>) => void;
  duplicateCharacter: (charId: string) => void;
  deleteCharacter: (charId: string) => void;
  moveCharacterOrder: (charId: string, direction: 'up' | 'down') => void;

  // Assets
  addAsset: (asset: Omit<MediaAsset, 'id' | 'createdAt'>) => string;
  toggleFavoriteAsset: (assetId: string) => void;
  deleteAsset: (assetId: string) => void;

  // Versions & History
  createVersionSnapshot: (note: string) => void;
  restoreVersionSnapshot: (versionId: string) => void;
  undo: () => void;
  redo: () => void;
}

function uid(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function isDesktopViewport(): boolean {
  return typeof window === 'undefined' ? true : window.innerWidth >= 1024;
}

function persistLocal(
  state: Pick<
    StudioState,
    | 'projects'
    | 'folders'
    | 'assets'
    | 'uiTheme'
    | 'viewMode'
    | 'activeProjectId'
    | 'selectedPanelIds'
    | 'editorLayout'
    | 'leftTab'
    | 'rightTab'
    | 'canvasBlur'
  >
) {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        projects: state.projects,
        folders: state.folders,
        assets: state.assets,
        uiTheme: state.uiTheme,
        viewMode: state.viewMode,
        activeProjectId: state.activeProjectId,
        selectedPanelIds: state.selectedPanelIds,
        editorLayout: state.editorLayout,
        leftTab: state.leftTab,
        rightTab: state.rightTab,
        canvasBlur: state.canvasBlur,
      })
    );
  } catch {
    // Ignore quota overflow silently in local storage
  }
}

export const useStudioStore = create<StudioState>((set, get) => ({
  uiTheme: 'dark',
  viewMode: 'dashboard',
  editorLayout: 'canvas',
  leftTab: 'panels',
  rightTab: 'content',

  projects: SEED_PROJECTS,
  folders: SEED_FOLDERS,
  assets: SEED_ASSETS,
  activeProjectId: SEED_PROJECTS[0].id,
  selectedPanelIds: [SEED_PROJECTS[0].panels[0].id],

  zoom: 0.9,
  panX: 40,
  panY: 30,
  snapGrid: true,
  canvasBlur: 24,

  past: [],
  future: [],

  saveStatus: 'saved',
  lastSavedAt: new Date().toISOString(),
  toasts: [],
  userUid: null,

  isStyleModalOpen: false,
  isExportModalOpen: false,
  isSearchModalOpen: false,
  isPreviewModalOpen: false,
  isCanvaModalOpen: false,
  isLeftDockOpen: isDesktopViewport(),
  isRightInspectorOpen: isDesktopViewport(),
  editingCharacterId: null,
  isAdminModalOpen: false,
  isSupportModalOpen: false,
  isPublishModalOpen: false,
  isNotificationsModalOpen: false,
  isPrivacyModalOpen: false,
  isTransparencyModalOpen: false,
  isAppealsModalOpen: false,
  isProfileModalOpen: false,
  viewingProfileUid: null,
  reportModalTarget: null,

  setUiTheme: (uiTheme) => {
    if (uiTheme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    set((s) => {
      const next = { ...s, uiTheme };
      persistLocal(next);
      return { uiTheme };
    });
  },

  setViewMode: (viewMode) =>
    set((s) => {
      persistLocal({ ...s, viewMode });
      return { viewMode };
    }),
  setEditorLayout: (editorLayout) =>
    set((s) => {
      persistLocal({ ...s, editorLayout });
      return { editorLayout };
    }),
  setLeftTab: (leftTab) =>
    set((s) => {
      persistLocal({ ...s, leftTab });
      return { leftTab };
    }),
  setRightTab: (rightTab) =>
    set((s) => {
      persistLocal({ ...s, rightTab });
      return { rightTab };
    }),
  setUserUid: (userUid) => set({ userUid }),
  setSaveStatus: (saveStatus) => set({ saveStatus }),

  hydrateFromStorage: () => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed.projects) && parsed.projects.length > 0) {
        const savedProj =
          parsed.projects.find((p: Project) => p.id === parsed.activeProjectId) ||
          parsed.projects[0];
        const savedPanels: Panel[] = Array.isArray(savedProj.panels) ? savedProj.panels : [];
        const validSelected = Array.isArray(parsed.selectedPanelIds)
          ? parsed.selectedPanelIds.filter((id: string) => savedPanels.some((p) => p.id === id))
          : [];
        const resolvedSelected =
          validSelected.length > 0
            ? validSelected
            : savedPanels[0]?.id
              ? [savedPanels[0].id]
              : [];

        set({
          projects: parsed.projects,
          folders: Array.isArray(parsed.folders) ? parsed.folders : SEED_FOLDERS,
          assets: Array.isArray(parsed.assets) ? parsed.assets : SEED_ASSETS,
          activeProjectId: savedProj.id,
          selectedPanelIds: resolvedSelected,
          viewMode:
            parsed.viewMode === 'editor' || parsed.viewMode === 'admin'
              ? parsed.viewMode
              : 'dashboard',
          editorLayout: parsed.editorLayout === 'storyboard' ? 'storyboard' : 'canvas',
          leftTab:
            parsed.leftTab &&
            ['panels', 'cast', 'templates', 'assets', 'ai', 'versions'].includes(parsed.leftTab)
              ? parsed.leftTab
              : 'panels',
          rightTab:
            parsed.rightTab && ['content', 'style', 'layout'].includes(parsed.rightTab)
              ? parsed.rightTab
              : 'content',
          uiTheme: parsed.uiTheme === 'light' ? 'light' : 'dark',
          canvasBlur:
            typeof parsed.canvasBlur === 'number'
              ? Math.min(48, Math.max(0, parsed.canvasBlur))
              : 24,
        });
        if (parsed.uiTheme === 'light') {
          document.documentElement.classList.remove('dark');
        } else {
          document.documentElement.classList.add('dark');
        }
      }
    } catch {
      // Fallback to seed data
    }
  },

  mergeCloudProjects: (cloudProjects) => {
    if (!cloudProjects.length) return;
    set((s) => {
      const byId = new Map(s.projects.map((p) => [p.id, p]));
      for (const cp of cloudProjects) {
        byId.set(cp.id, cp);
      }
      const merged = Array.from(byId.values());
      const activeProj = merged.find((p) => p.id === s.activeProjectId) || merged[0];
      const nextActiveId = activeProj ? activeProj.id : s.activeProjectId;
      const nextSelected =
        s.selectedPanelIds.length > 0
          ? s.selectedPanelIds
          : activeProj?.panels?.[0]?.id
            ? [activeProj.panels[0].id]
            : [];
      persistLocal({
        ...s,
        projects: merged,
        activeProjectId: nextActiveId,
        selectedPanelIds: nextSelected,
      });
      return {
        projects: merged,
        activeProjectId: nextActiveId,
        selectedPanelIds: nextSelected,
      };
    });
  },

  setStyleModalOpen: (isStyleModalOpen) => set({ isStyleModalOpen }),
  setExportModalOpen: (isExportModalOpen) => set({ isExportModalOpen }),
  setSearchModalOpen: (isSearchModalOpen) => set({ isSearchModalOpen }),
  setPreviewModalOpen: (isPreviewModalOpen) => set({ isPreviewModalOpen }),
  setCanvaModalOpen: (isCanvaModalOpen) => set({ isCanvaModalOpen }),
  setLeftDockOpen: (isLeftDockOpen) => set({ isLeftDockOpen }),
  setRightInspectorOpen: (isRightInspectorOpen) => set({ isRightInspectorOpen }),
  setEditingCharacterId: (editingCharacterId) => set({ editingCharacterId }),
  setAdminModalOpen: (isAdminModalOpen) => set({ isAdminModalOpen }),
  setSupportModalOpen: (isSupportModalOpen) => set({ isSupportModalOpen }),
  setPublishModalOpen: (isPublishModalOpen) => set({ isPublishModalOpen }),
  setNotificationsModalOpen: (isNotificationsModalOpen) => set({ isNotificationsModalOpen }),
  setPrivacyModalOpen: (isPrivacyModalOpen) => set({ isPrivacyModalOpen }),
  setTransparencyModalOpen: (isTransparencyModalOpen) => set({ isTransparencyModalOpen }),
  setAppealsModalOpen: (isAppealsModalOpen) => set({ isAppealsModalOpen }),
  setProfileModalOpen: (isProfileModalOpen) => set({ isProfileModalOpen }),
  setViewingProfileUid: (viewingProfileUid) =>
    set({ viewingProfileUid, isProfileModalOpen: Boolean(viewingProfileUid) }),
  setReportModalTarget: (reportModalTarget) => set({ reportModalTarget }),

  pushToast: (toast) => {
    const id = uid('toast');
    set((s) => ({ toasts: [...s.toasts, { ...toast, id }] }));
    setTimeout(() => {
      get().dismissToast(id);
    }, 3600);
  },

  dismissToast: (id) =>
    set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

  setZoom: (zoom) => set({ zoom: Math.min(2, Math.max(0.35, Number(zoom.toFixed(2)))) }),
  setPan: (panX, panY) => set({ panX, panY }),
  toggleSnapGrid: () => set((s) => ({ snapGrid: !s.snapGrid })),
  setCanvasBlur: (blur) => {
    const clamped = Math.min(48, Math.max(0, Math.round(blur)));
    set((s) => {
      persistLocal({ ...s, canvasBlur: clamped });
      return { canvasBlur: clamped };
    });
  },

  openProject: (projectId) => {
    const proj = get().projects.find((p) => p.id === projectId);
    if (!proj) return;
    const nextSelected = proj.panels[0]?.id ? [proj.panels[0].id] : [];
    set((s) => {
      persistLocal({
        ...s,
        activeProjectId: projectId,
        selectedPanelIds: nextSelected,
        viewMode: 'editor',
      });
      return {
        activeProjectId: projectId,
        selectedPanelIds: nextSelected,
        editingCharacterId: null,
        past: [],
        future: [],
        viewMode: 'editor',
      };
    });
  },

  createProject: (opts) => {
    const id = uid('proj');
    const now = new Date().toISOString();
    const charA: Character = {
      id: uid('char'),
      projectId: id,
      name: 'Alex',
      nickname: 'Alex',
      username: 'alex.au',
      displayName: 'Alex',
      bio: 'story protagonist',
      avatarUrl: '',
      coverUrl: '',
      status: 'active',
      pronouns: 'they/them',
      colorTheme: '#38BDF8',
      role: 'Lead',
      verified: false,
      isPrivate: false,
      isFavorite: true,
      isArchived: false,
      order: 0,
      tags: [],
      notes: '',
      relationships: [],
      createdAt: now,
      updatedAt: now,
    };
    const charB: Character = {
      id: uid('char'),
      projectId: id,
      name: 'Sam',
      nickname: 'Sam',
      username: 'sam_k',
      displayName: 'Sam',
      bio: '',
      avatarUrl: '',
      coverUrl: '',
      status: '',
      pronouns: 'he/him',
      colorTheme: '#818CF8',
      role: 'Co-Lead',
      verified: false,
      isPrivate: false,
      isFavorite: false,
      isArchived: false,
      order: 1,
      tags: [],
      notes: '',
      relationships: [],
      createdAt: now,
      updatedAt: now,
    };

    const tmpl =
      TEMPLATE_CATALOG.find((t) => t.skin === opts?.templateSkin) || TEMPLATE_CATALOG[0];

    const firstPanel: Panel = {
      id: uid('panel'),
      projectId: id,
      title: '01 · Opening Scene',
      category: tmpl.category,
      skin: tmpl.skin,
      order: 0,
      x: 80,
      y: 80,
      width: tmpl.defaultWidth,
      locked: false,
      hidden: false,
      appearance: tmpl.defaultAppearance,
      payload: createDefaultPayload(charA.id, charB.id),
      style: createDefaultStyle(),
      createdAt: now,
      updatedAt: now,
    };

    const newProj: Project = {
      id,
      name: opts?.name || 'Untitled AU Project',
      description: 'Created in AUVERSE Studio',
      category: opts?.category || 'General AU',
      folderId: opts?.folderId || '',
      tags: ['Draft'],
      isFavorite: false,
      isArchived: false,
      version: 1,
      coverColor: 'from-sky-500/25 via-slate-800/30 to-slate-950',
      panels: [firstPanel],
      characters: [charA, charB],
      versions: [],
      createdAt: now,
      updatedAt: now,
    };

    set((s) => {
      const projects = [newProj, ...s.projects];
      const nextSelected = [firstPanel.id];
      persistLocal({
        ...s,
        projects,
        activeProjectId: id,
        selectedPanelIds: nextSelected,
        viewMode: 'editor',
      });
      return {
        projects,
        activeProjectId: id,
        selectedPanelIds: nextSelected,
        editingCharacterId: null,
        past: [],
        future: [],
        viewMode: 'editor',
      };
    });
    return id;
  },

  updateProjectMeta: (projectId, patch) => {
    set((s) => {
      const projects = s.projects.map((p) =>
        p.id === projectId ? { ...p, ...patch, updatedAt: new Date().toISOString() } : p
      );
      persistLocal({ ...s, projects });
      return { projects, lastSavedAt: new Date().toISOString() };
    });
  },

  duplicateProject: (projectId) => {
    const source = get().projects.find((p) => p.id === projectId);
    if (!source) return;
    const newId = uid('proj');
    const now = new Date().toISOString();
    const clone: Project = {
      ...JSON.parse(JSON.stringify(source)),
      id: newId,
      name: `${source.name} (Copy)`,
      createdAt: now,
      updatedAt: now,
    };
    set((s) => {
      const projects = [clone, ...s.projects];
      persistLocal({ ...s, projects });
      return { projects };
    });
    get().pushToast({ type: 'success', title: 'Project duplicated' });
  },

  deleteProject: (projectId) => {
    set((s) => {
      const projects = s.projects.filter((p) => p.id !== projectId);
      const nextActive =
        s.activeProjectId === projectId ? projects[0]?.id ?? '' : s.activeProjectId;
      const nextViewMode = projects.length === 0 ? 'dashboard' : s.viewMode;
      persistLocal({ ...s, projects, activeProjectId: nextActive, viewMode: nextViewMode });
      return {
        projects,
        activeProjectId: nextActive,
        viewMode: nextViewMode,
      };
    });
    get().pushToast({ type: 'info', title: 'Project removed' });
  },

  importProjectJson: (project) => {
    const newId = uid('proj');
    const now = new Date().toISOString();
    const imported: Project = {
      ...project,
      id: newId,
      name: project.name || 'Imported AU Project',
      createdAt: now,
      updatedAt: now,
    };
    set((s) => {
      const projects = [imported, ...s.projects];
      persistLocal({ ...s, projects, activeProjectId: newId, viewMode: 'editor' });
      return { projects, activeProjectId: newId, viewMode: 'editor' };
    });
    get().pushToast({ type: 'success', title: 'Project imported', message: imported.name });
  },

  createFolder: (name, color = '#38BDF8') => {
    const now = new Date().toISOString();
    const folder: ProjectFolder = {
      id: uid('folder'),
      name: name.trim() || 'New Folder',
      color,
      pinned: false,
      createdAt: now,
      updatedAt: now,
    };
    set((s) => {
      const folders = [...s.folders, folder];
      persistLocal({ ...s, folders });
      return { folders };
    });
  },

  togglePinFolder: (folderId) => {
    set((s) => {
      const folders = s.folders.map((f) =>
        f.id === folderId ? { ...f, pinned: !f.pinned } : f
      );
      persistLocal({ ...s, folders });
      return { folders };
    });
  },

  deleteFolder: (folderId) => {
    set((s) => {
      const folders = s.folders.filter((f) => f.id !== folderId);
      const projects = s.projects.map((p) =>
        p.folderId === folderId ? { ...p, folderId: '' } : p
      );
      persistLocal({ ...s, folders, projects });
      return { folders, projects };
    });
  },

  selectPanel: (panelId, multi = false) => {
    set((s) => {
      if (!multi) return { selectedPanelIds: [panelId] };
      const exists = s.selectedPanelIds.includes(panelId);
      return {
        selectedPanelIds: exists
          ? s.selectedPanelIds.filter((id) => id !== panelId)
          : [...s.selectedPanelIds, panelId],
      };
    });
  },

  addPanel: (category = 'chat', skin = 'imessage', coords) => {
    const s = get();
    const proj = s.projects.find((p) => p.id === s.activeProjectId);
    if (!proj) return '';
    const tmpl = TEMPLATE_CATALOG.find((t) => t.skin === skin) || TEMPLATE_CATALOG[0];
    const now = new Date().toISOString();
    const idx = proj.panels.length;
    const col = idx % 3;
    const row = Math.floor(idx / 3);
    const charA = proj.characters[0]?.id || 'char_1';
    const charB = proj.characters[1]?.id || charA;
    const posX = coords ? Math.round(coords.x) : 60 + col * 440;
    const posY = coords ? Math.round(coords.y) : 60 + row * 580;

    const newPanel: Panel = {
      id: uid('panel'),
      projectId: proj.id,
      title: `${String(idx + 1).padStart(2, '0')} · ${tmpl.name.split('·').pop()?.trim() || 'Panel'}`,
      category: tmpl.category || category,
      skin: tmpl.skin,
      order: idx,
      x: posX,
      y: posY,
      width: tmpl.defaultWidth,
      locked: false,
      hidden: false,
      appearance: tmpl.defaultAppearance,
      payload: createDefaultPayload(charA, charB),
      style: createDefaultStyle(),
      createdAt: now,
      updatedAt: now,
    };

    const snapshot: HistorySnapshot = {
      panels: JSON.parse(JSON.stringify(proj.panels)),
      characters: JSON.parse(JSON.stringify(proj.characters)),
    };

    set((state) => {
      const projects = state.projects.map((p) =>
        p.id === proj.id
          ? { ...p, panels: [...p.panels, newPanel], updatedAt: now }
          : p
      );
      const nextSelected = [newPanel.id];
      persistLocal({ ...state, projects, selectedPanelIds: nextSelected });
      return {
        projects,
        selectedPanelIds: nextSelected,
        past: [...state.past.slice(-24), snapshot],
        future: [],
        lastSavedAt: now,
      };
    });
    return newPanel.id;
  },

  updatePanel: (panelId, patch, recordHistory = true) => {
    set((state) => {
      const proj = state.projects.find((p) => p.id === state.activeProjectId);
      if (!proj) return state;

      const snapshot: HistorySnapshot | null = recordHistory
        ? {
            panels: JSON.parse(JSON.stringify(proj.panels)),
            characters: JSON.parse(JSON.stringify(proj.characters)),
          }
        : null;

      const now = new Date().toISOString();
      const projects = state.projects.map((p) => {
        if (p.id !== proj.id) return p;
        return {
          ...p,
          updatedAt: now,
          panels: p.panels.map((pan) =>
            pan.id === panelId ? { ...pan, ...patch, updatedAt: now } : pan
          ),
        };
      });
      persistLocal({ ...state, projects });
      return {
        projects,
        past: snapshot ? [...state.past.slice(-24), snapshot] : state.past,
        future: snapshot ? [] : state.future,
        lastSavedAt: now,
      };
    });
  },

  updatePanelPayload: (panelId, patch, recordHistory = true) => {
    const proj = get().projects.find((p) => p.id === get().activeProjectId);
    const panel = proj?.panels.find((pan) => pan.id === panelId);
    if (!panel) return;
    get().updatePanel(
      panelId,
      { payload: { ...panel.payload, ...patch } },
      recordHistory
    );
  },

  updatePanelStyle: (panelId, patch, recordHistory = true) => {
    const proj = get().projects.find((p) => p.id === get().activeProjectId);
    const panel = proj?.panels.find((pan) => pan.id === panelId);
    if (!panel) return;
    get().updatePanel(
      panelId,
      { style: { ...panel.style, ...patch } },
      recordHistory
    );
  },

  duplicatePanel: (panelId) => {
    const state = get();
    const proj = state.projects.find((p) => p.id === state.activeProjectId);
    const target = proj?.panels.find((pan) => pan.id === panelId);
    if (!proj || !target) return;

    const now = new Date().toISOString();
    const clone: Panel = {
      ...JSON.parse(JSON.stringify(target)),
      id: uid('panel'),
      title: `${target.title} (Copy)`,
      order: proj.panels.length,
      x: target.x + 48,
      y: target.y + 48,
      createdAt: now,
      updatedAt: now,
    };

    const snapshot: HistorySnapshot = {
      panels: JSON.parse(JSON.stringify(proj.panels)),
      characters: JSON.parse(JSON.stringify(proj.characters)),
    };

    set((s) => {
      const projects = s.projects.map((p) =>
        p.id === proj.id
          ? { ...p, panels: [...p.panels, clone], updatedAt: now }
          : p
      );
      persistLocal({ ...s, projects });
      return {
        projects,
        selectedPanelIds: [clone.id],
        past: [...s.past.slice(-24), snapshot],
        future: [],
      };
    });
    get().pushToast({ type: 'success', title: 'Panel duplicated' });
  },

  deletePanel: (panelId) => {
    const state = get();
    const proj = state.projects.find((p) => p.id === state.activeProjectId);
    if (!proj) return;

    const snapshot: HistorySnapshot = {
      panels: JSON.parse(JSON.stringify(proj.panels)),
      characters: JSON.parse(JSON.stringify(proj.characters)),
    };

    const now = new Date().toISOString();
    const nextPanels = proj.panels
      .filter((pan) => pan.id !== panelId)
      .map((pan, idx) => ({ ...pan, order: idx }));

    set((s) => {
      const projects = s.projects.map((p) =>
        p.id === proj.id ? { ...p, panels: nextPanels, updatedAt: now } : p
      );
      persistLocal({ ...s, projects });
      return {
        projects,
        selectedPanelIds: nextPanels[0]?.id ? [nextPanels[0].id] : [],
        past: [...s.past.slice(-24), snapshot],
        future: [],
      };
    });
    get().pushToast({ type: 'info', title: 'Panel deleted' });
  },

  reorderPanels: (sourceId, targetId) => {
    if (sourceId === targetId) return;
    const state = get();
    const proj = state.projects.find((p) => p.id === state.activeProjectId);
    if (!proj) return;
    const list = [...proj.panels];
    const fromIdx = list.findIndex((p) => p.id === sourceId);
    const toIdx = list.findIndex((p) => p.id === targetId);
    if (fromIdx < 0 || toIdx < 0) return;
    const [moved] = list.splice(fromIdx, 1);
    list.splice(toIdx, 0, moved);
    const reordered = list.map((p, idx) => ({ ...p, order: idx }));

    set((s) => {
      const projects = s.projects.map((p) =>
        p.id === proj.id ? { ...p, panels: reordered } : p
      );
      persistLocal({ ...s, projects });
      return { projects };
    });
  },

  addCharacter: (char) => {
    const state = get();
    const proj = state.projects.find((p) => p.id === state.activeProjectId);
    if (!proj) return '';
    const now = new Date().toISOString();
    const newChar: Character = {
      id: uid('char'),
      projectId: proj.id,
      name: char?.name || 'New Character',
      nickname: char?.nickname || char?.name || 'New',
      username: char?.username || 'new.character',
      displayName: char?.displayName || char?.name || 'New Character',
      bio: char?.bio || '',
      avatarUrl: char?.avatarUrl || '',
      coverUrl: char?.coverUrl || '',
      status: char?.status || '',
      pronouns: char?.pronouns || '',
      colorTheme: char?.colorTheme || '#38BDF8',
      role: char?.role || 'Supporting',
      verified: char?.verified ?? false,
      isPrivate: char?.isPrivate ?? false,
      isFavorite: char?.isFavorite ?? false,
      isArchived: false,
      order: proj.characters.length,
      tags: char?.tags || [],
      notes: char?.notes || '',
      relationships: char?.relationships || [],
      createdAt: now,
      updatedAt: now,
    };

    set((s) => {
      const projects = s.projects.map((p) =>
        p.id === proj.id
          ? { ...p, characters: [...p.characters, newChar], updatedAt: now }
          : p
      );
      persistLocal({ ...s, projects });
      return { projects };
    });
    return newChar.id;
  },

  updateCharacter: (charId, patch) => {
    set((s) => {
      const now = new Date().toISOString();
      const projects = s.projects.map((p) => {
        if (p.id !== s.activeProjectId) return p;
        return {
          ...p,
          updatedAt: now,
          characters: p.characters.map((c) =>
            c.id === charId ? { ...c, ...patch, updatedAt: now } : c
          ),
        };
      });
      persistLocal({ ...s, projects });
      return { projects, lastSavedAt: now };
    });
  },

  duplicateCharacter: (charId) => {
    const proj = get().projects.find((p) => p.id === get().activeProjectId);
    const source = proj?.characters.find((c) => c.id === charId);
    if (!source) return;
    get().addCharacter({
      ...source,
      name: `${source.name} (Copy)`,
      displayName: `${source.displayName} (Copy)`,
    });
  },

  deleteCharacter: (charId) => {
    set((s) => {
      const projects = s.projects.map((p) =>
        p.id === s.activeProjectId
          ? {
              ...p,
              characters: p.characters.filter((c) => c.id !== charId),
              updatedAt: new Date().toISOString(),
            }
          : p
      );
      persistLocal({ ...s, projects });
      return { projects };
    });
  },

  moveCharacterOrder: (charId, direction) => {
    set((s) => {
      const proj = s.projects.find((p) => p.id === s.activeProjectId);
      if (!proj) return s;
      const list = [...proj.characters];
      const idx = list.findIndex((c) => c.id === charId);
      if (idx < 0) return s;
      const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= list.length) return s;
      const [item] = list.splice(idx, 1);
      list.splice(targetIdx, 0, item);
      const updated = list.map((c, i) => ({ ...c, order: i }));
      const projects = s.projects.map((p) =>
        p.id === proj.id ? { ...p, characters: updated } : p
      );
      persistLocal({ ...s, projects });
      return { projects };
    });
  },

  addAsset: (asset) => {
    const id = uid('asset');
    const created: MediaAsset = {
      ...asset,
      id,
      createdAt: new Date().toISOString(),
    };
    set((s) => {
      const assets = [created, ...s.assets];
      persistLocal({ ...s, assets });
      return { assets };
    });
    return id;
  },

  toggleFavoriteAsset: (assetId) => {
    set((s) => {
      const assets = s.assets.map((a) =>
        a.id === assetId ? { ...a, isFavorite: !a.isFavorite } : a
      );
      persistLocal({ ...s, assets });
      return { assets };
    });
  },

  deleteAsset: (assetId) => {
    set((s) => {
      const assets = s.assets.filter((a) => a.id !== assetId);
      persistLocal({ ...s, assets });
      return { assets };
    });
  },

  createVersionSnapshot: (note) => {
    const state = get();
    const proj = state.projects.find((p) => p.id === state.activeProjectId);
    if (!proj) return;
    const nextVersionNum = proj.version + 1;
    const ver: ProjectVersion = {
      id: uid('ver'),
      projectId: proj.id,
      versionNumber: nextVersionNum,
      note: note.trim() || `Snapshot v${nextVersionNum}`,
      panelCount: proj.panels.length,
      panels: JSON.parse(JSON.stringify(proj.panels)),
      characters: JSON.parse(JSON.stringify(proj.characters)),
      createdAt: new Date().toISOString(),
    };

    set((s) => {
      const projects = s.projects.map((p) =>
        p.id === proj.id
          ? {
              ...p,
              version: nextVersionNum,
              versions: [ver, ...p.versions.slice(0, 19)],
              updatedAt: ver.createdAt,
            }
          : p
      );
      persistLocal({ ...s, projects });
      return { projects };
    });
    get().pushToast({
      type: 'success',
      title: `Saved restore point v${nextVersionNum}`,
      message: ver.note,
    });
  },

  restoreVersionSnapshot: (versionId) => {
    const state = get();
    const proj = state.projects.find((p) => p.id === state.activeProjectId);
    const ver = proj?.versions.find((v) => v.id === versionId);
    if (!proj || !ver) return;

    const snapshot: HistorySnapshot = {
      panels: JSON.parse(JSON.stringify(proj.panels)),
      characters: JSON.parse(JSON.stringify(proj.characters)),
    };

    set((s) => {
      const projects = s.projects.map((p) =>
        p.id === proj.id
          ? {
              ...p,
              panels: JSON.parse(JSON.stringify(ver.panels)),
              characters: JSON.parse(JSON.stringify(ver.characters)),
              updatedAt: new Date().toISOString(),
            }
          : p
      );
      persistLocal({ ...s, projects });
      return {
        projects,
        past: [...s.past.slice(-24), snapshot],
        future: [],
      };
    });
    get().pushToast({
      type: 'info',
      title: `Restored version v${ver.versionNumber}`,
    });
  },

  undo: () => {
    const state = get();
    if (state.past.length === 0) return;
    const proj = state.projects.find((p) => p.id === state.activeProjectId);
    if (!proj) return;
    const previous = state.past[state.past.length - 1];
    const currentSnapshot: HistorySnapshot = {
      panels: JSON.parse(JSON.stringify(proj.panels)),
      characters: JSON.parse(JSON.stringify(proj.characters)),
    };
    set((s) => {
      const projects = s.projects.map((p) =>
        p.id === proj.id
          ? { ...p, panels: previous.panels, characters: previous.characters }
          : p
      );
      persistLocal({ ...s, projects });
      return {
        projects,
        past: s.past.slice(0, -1),
        future: [currentSnapshot, ...s.future],
      };
    });
  },

  redo: () => {
    const state = get();
    if (state.future.length === 0) return;
    const proj = state.projects.find((p) => p.id === state.activeProjectId);
    if (!proj) return;
    const next = state.future[0];
    const currentSnapshot: HistorySnapshot = {
      panels: JSON.parse(JSON.stringify(proj.panels)),
      characters: JSON.parse(JSON.stringify(proj.characters)),
    };
    set((s) => {
      const projects = s.projects.map((p) =>
        p.id === proj.id
          ? { ...p, panels: next.panels, characters: next.characters }
          : p
      );
      persistLocal({ ...s, projects });
      return {
        projects,
        past: [...s.past, currentSnapshot],
        future: s.future.slice(1),
      };
    });
  },
}));
