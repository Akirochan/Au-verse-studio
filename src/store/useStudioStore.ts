import { create } from 'zustand';
import {
  Character,
  ComponentTransformStyle,
  MediaAsset,
  OverlayElement,
  OverlayElementType,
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
  cleanUserScope,
  createStarterProjectsForUser,
  FIXED_SEED_PROJECT_IDS,
  isUntouchedStarterProject,
  remapProjectWithUniqueIds,
  SEED_ASSETS,
  SEED_FOLDERS,
  SEED_PROJECTS,
} from '../data/seedProjects';
import {
  createDefaultPayload,
  createDefaultStyle,
  TEMPLATE_CATALOG,
} from '../data/templateCatalog';

const LEGACY_STORAGE_KEY = 'auverse_studio_workspace_v1';
const GUEST_STORAGE_KEY = 'auverse_studio_workspace_v1_guest';
const LEGACY_MIGRATION_KEY = 'auverse_studio_workspace_v1_migrated_to';

function getStorageKeyForUid(uid: string | null): string {
  return uid ? `auverse_studio_workspace_v1_${uid}` : GUEST_STORAGE_KEY;
}

interface HistorySnapshot {
  panels: Panel[];
  characters: Character[];
}

export type DashboardFilter =
  | 'all'
  | 'recent'
  | 'favorites'
  | 'archived'
  | 'explore'
  | 'analytics'
  | 'leaderboards';

interface StudioState {
  uiTheme: 'dark' | 'light';
  viewMode: 'dashboard' | 'editor' | 'admin';
  dashboardFilter: DashboardFilter;
  editorLayout: 'canvas' | 'storyboard';
  leftTab: 'panels' | 'cast' | 'templates' | 'assets' | 'versions';
  rightTab: 'content' | 'style' | 'layout';
  hideAllProfileEffects: boolean;
  isReadingAu: boolean;

  projects: Project[];
  folders: ProjectFolder[];
  assets: MediaAsset[];
  activeProjectId: string;
  selectedPanelIds: string[];
  selectedComponentId: string | null;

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
  dirtyProjectIds: string[];
  pendingDeleteProjectIds: string[];
  lastSyncedAtByProjectId: Record<string, string>;
  startersInitialized: boolean;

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
  setDashboardFilter: (filter: DashboardFilter) => void;
  setEditorLayout: (layout: 'canvas' | 'storyboard') => void;
  setLeftTab: (tab: StudioState['leftTab']) => void;
  setRightTab: (tab: StudioState['rightTab']) => void;
  setHideAllProfileEffects: (hide: boolean) => void;
  setIsReadingAu: (reading: boolean) => void;
  setUserUid: (uid: string | null) => void;
  setSaveStatus: (status: SaveStatus) => void;
  markProjectDirty: (projectId: string) => void;
  clearProjectDirty: (projectId: string, syncedUpdatedAt: string) => void;
  clearPendingDeleteProject: (projectId: string) => void;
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

  // Panels & Component Layers
  selectPanel: (panelId: string, multi?: boolean) => void;
  setSelectedComponentId: (componentId: string | null) => void;
  addPanel: (category?: PanelCategory, skin?: string, coords?: { x: number; y: number }) => string;
  updatePanel: (panelId: string, patch: Partial<Panel>, recordHistory?: boolean) => void;
  updatePanelPayload: (panelId: string, patch: Partial<PanelPayload>, recordHistory?: boolean) => void;
  updatePanelStyle: (panelId: string, patch: Partial<PanelStyleSettings>, recordHistory?: boolean) => void;
  updateComponentStyle: (
    panelId: string,
    componentId: string,
    patch: Partial<ComponentTransformStyle>,
    recordHistory?: boolean
  ) => void;
  addOverlayElement: (panelId: string, type: OverlayElementType) => string;
  updateOverlayElement: (
    panelId: string,
    elementId: string,
    patch: Partial<OverlayElement>,
    recordHistory?: boolean
  ) => void;
  duplicateOverlayElement: (panelId: string, elementId: string) => void;
  deleteOverlayElement: (panelId: string, elementId: string) => void;
  groupSelectedPanels: () => void;
  ungroupPanel: (panelId: string) => void;
  bringPanelForward: (panelId: string) => void;
  sendPanelBackward: (panelId: string) => void;
  duplicatePanel: (panelId: string) => void;
  deletePanel: (panelId: string) => void;
  reorderPanels: (sourceId: string, targetId: string) => void;
  replaceInProject: (
    findText: string,
    replaceText: string,
    opts?: { matchCase?: boolean; wholeWord?: boolean }
  ) => { replacedCount: number; panelsUpdated: number };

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

function addUnique(list: string[], id: string): string[] {
  if (!id || list.includes(id)) return list;
  return [...list, id];
}

function nextTimestampAfter(prevIso?: string): string {
  const prevMs = prevIso ? Date.parse(prevIso) : 0;
  const nowMs = Date.now();
  return new Date(Number.isFinite(prevMs) && nowMs <= prevMs ? prevMs + 1 : nowMs).toISOString();
}

function normalizePanelForCompare(panel: Panel) {
  return {
    id: panel.id,
    title: panel.title,
    category: panel.category,
    skin: panel.skin,
    order: panel.order,
    x: panel.x,
    y: panel.y,
    width: panel.width,
    locked: panel.locked,
    hidden: panel.hidden,
    appearance: panel.appearance,
    payload: panel.payload,
    style: panel.style,
  };
}

function normalizeCharacterForCompare(char: Character) {
  return {
    id: char.id,
    name: char.name,
    nickname: char.nickname,
    username: char.username,
    platformUsernames: char.platformUsernames || {},
    displayName: char.displayName,
    bio: char.bio,
    avatarUrl: char.avatarUrl,
    coverUrl: char.coverUrl,
    status: char.status,
    pronouns: char.pronouns,
    colorTheme: char.colorTheme,
    role: char.role,
    verified: char.verified,
    isPrivate: char.isPrivate,
    isFavorite: char.isFavorite,
    isArchived: char.isArchived,
    order: char.order,
    tags: char.tags,
    notes: char.notes,
    relationships: char.relationships,
  };
}

function areProjectsContentEqual(a: Project, b: Project): boolean {
  const norm = (p: Project) => ({
    name: p.name,
    description: p.description,
    category: p.category,
    folderId: p.folderId,
    tags: p.tags || [],
    isFavorite: Boolean(p.isFavorite),
    isArchived: Boolean(p.isArchived),
    coverColor: p.coverColor,
    panels: [...(p.panels || [])]
      .sort((x, y) => x.order - y.order)
      .map(normalizePanelForCompare),
    characters: [...(p.characters || [])]
      .sort((x, y) => x.order - y.order)
      .map(normalizeCharacterForCompare),
  });
  return JSON.stringify(norm(a)) === JSON.stringify(norm(b));
}

function persistLocal(
  state: Pick<
    StudioState,
    | 'userUid'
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
    | 'hideAllProfileEffects'
    | 'dirtyProjectIds'
    | 'pendingDeleteProjectIds'
    | 'lastSyncedAtByProjectId'
    | 'startersInitialized'
  >
) {
  try {
    localStorage.setItem(
      getStorageKeyForUid(state.userUid),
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
        hideAllProfileEffects: state.hideAllProfileEffects,
        dirtyProjectIds: state.dirtyProjectIds,
        pendingDeleteProjectIds: state.pendingDeleteProjectIds,
        lastSyncedAtByProjectId: state.lastSyncedAtByProjectId,
        startersInitialized: state.startersInitialized,
      })
    );
  } catch {
    // Ignore quota overflow silently in local storage
  }
}

interface ParsedWorkspaceBlob {
  projects: Project[];
  folders: ProjectFolder[];
  assets: MediaAsset[];
  activeProjectId: string;
  selectedPanelIds: string[];
  viewMode: 'dashboard' | 'editor' | 'admin';
  editorLayout: 'canvas' | 'storyboard';
  leftTab: StudioState['leftTab'];
  rightTab: StudioState['rightTab'];
  uiTheme: 'dark' | 'light';
  canvasBlur: number;
  hideAllProfileEffects: boolean;
  dirtyProjectIds: string[];
  pendingDeleteProjectIds: string[];
  lastSyncedAtByProjectId: Record<string, string>;
  startersInitialized: boolean;
}

function parseWorkspaceBlob(raw: string | null): ParsedWorkspaceBlob | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    const projects: Project[] = Array.isArray(parsed.projects) ? parsed.projects : [];
    const savedProj =
      projects.find((p) => p.id === parsed.activeProjectId) || projects[0];
    const savedPanels: Panel[] = Array.isArray(savedProj?.panels) ? savedProj.panels : [];
    const validSelected = Array.isArray(parsed.selectedPanelIds)
      ? parsed.selectedPanelIds.filter((id: string) => savedPanels.some((p) => p.id === id))
      : [];
    const resolvedSelected =
      validSelected.length > 0
        ? validSelected
        : savedPanels[0]?.id
          ? [savedPanels[0].id]
          : [];

    return {
      projects,
      folders: Array.isArray(parsed.folders) ? parsed.folders : SEED_FOLDERS,
      assets: Array.isArray(parsed.assets) ? parsed.assets : SEED_ASSETS,
      activeProjectId: savedProj?.id || '',
      selectedPanelIds: resolvedSelected,
      viewMode:
        parsed.viewMode === 'editor' || parsed.viewMode === 'admin'
          ? parsed.viewMode
          : 'dashboard',
      editorLayout: parsed.editorLayout === 'storyboard' ? 'storyboard' : 'canvas',
      leftTab:
        parsed.leftTab &&
        ['panels', 'cast', 'templates', 'assets', 'versions'].includes(parsed.leftTab)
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
      hideAllProfileEffects: Boolean(parsed.hideAllProfileEffects),
      dirtyProjectIds: Array.isArray(parsed.dirtyProjectIds)
        ? parsed.dirtyProjectIds.filter((x: unknown): x is string => typeof x === 'string')
        : [],
      pendingDeleteProjectIds: Array.isArray(parsed.pendingDeleteProjectIds)
        ? parsed.pendingDeleteProjectIds.filter((x: unknown): x is string => typeof x === 'string')
        : [],
      lastSyncedAtByProjectId:
        parsed.lastSyncedAtByProjectId && typeof parsed.lastSyncedAtByProjectId === 'object'
          ? (parsed.lastSyncedAtByProjectId as Record<string, string>)
          : {},
      startersInitialized: Boolean(parsed.startersInitialized),
    };
  } catch {
    return null;
  }
}

export const useStudioStore = create<StudioState>((set, get) => ({
  uiTheme: 'dark',
  viewMode: 'dashboard',
  dashboardFilter: 'all',
  editorLayout: 'canvas',
  leftTab: 'panels',
  rightTab: 'content',
  hideAllProfileEffects: false,
  isReadingAu: false,

  projects: SEED_PROJECTS,
  folders: SEED_FOLDERS,
  assets: SEED_ASSETS,
  activeProjectId: SEED_PROJECTS[0].id,
  selectedPanelIds: [SEED_PROJECTS[0].panels[0].id],
  selectedComponentId: null,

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
  dirtyProjectIds: [],
  pendingDeleteProjectIds: [],
  lastSyncedAtByProjectId: {},
  startersInitialized: false,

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
  setDashboardFilter: (dashboardFilter) => set({ dashboardFilter }),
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
  setHideAllProfileEffects: (hideAllProfileEffects) =>
    set((s) => {
      persistLocal({ ...s, hideAllProfileEffects });
      return { hideAllProfileEffects };
    }),
  setIsReadingAu: (isReadingAu) => set({ isReadingAu }),
  setUserUid: (nextUid) => {
    const currentState = get();
    if (nextUid === currentState.userUid) return;

    if (!nextUid) {
      // Signed out: keep Account A's per-UID storage untouched on disk, but reset in-memory workspace cleanly to guest
      const guestParsed = parseWorkspaceBlob(localStorage.getItem(GUEST_STORAGE_KEY));
      const nextProjects =
        guestParsed && guestParsed.projects.length > 0 ? guestParsed.projects : SEED_PROJECTS;
      const nextActive =
        nextProjects.find((p) => p.id === guestParsed?.activeProjectId)?.id ||
        nextProjects[0]?.id ||
        '';
      const activePanels = nextProjects.find((p) => p.id === nextActive)?.panels || [];
      set({
        userUid: null,
        projects: nextProjects,
        folders: guestParsed?.folders || SEED_FOLDERS,
        assets: guestParsed?.assets || SEED_ASSETS,
        activeProjectId: nextActive,
        selectedPanelIds: activePanels[0]?.id ? [activePanels[0].id] : [],
        dirtyProjectIds: [],
        pendingDeleteProjectIds: [],
        lastSyncedAtByProjectId: {},
        startersInitialized: false,
        past: [],
        future: [],
        editingCharacterId: null,
        viewMode: 'dashboard',
      });
      return;
    }

    const userKey = getStorageKeyForUid(nextUid);
    const existingUserBlob = parseWorkspaceBlob(localStorage.getItem(userKey));
    if (existingUserBlob) {
      const nextActive =
        existingUserBlob.projects.find((p) => p.id === existingUserBlob.activeProjectId)?.id ||
        existingUserBlob.projects[0]?.id ||
        '';
      set({
        userUid: nextUid,
        projects: existingUserBlob.projects,
        folders: existingUserBlob.folders,
        assets: existingUserBlob.assets,
        activeProjectId: nextActive,
        selectedPanelIds: existingUserBlob.selectedPanelIds,
        viewMode: existingUserBlob.viewMode,
        editorLayout: existingUserBlob.editorLayout,
        leftTab: existingUserBlob.leftTab,
        rightTab: existingUserBlob.rightTab,
        uiTheme: existingUserBlob.uiTheme,
        canvasBlur: existingUserBlob.canvasBlur,
        hideAllProfileEffects: existingUserBlob.hideAllProfileEffects,
        dirtyProjectIds: existingUserBlob.dirtyProjectIds,
        pendingDeleteProjectIds: existingUserBlob.pendingDeleteProjectIds,
        lastSyncedAtByProjectId: existingUserBlob.lastSyncedAtByProjectId,
        startersInitialized: existingUserBlob.startersInitialized,
        past: [],
        future: [],
        editingCharacterId: null,
      });
      if (existingUserBlob.uiTheme === 'light') {
        document.documentElement.classList.remove('dark');
      } else {
        document.documentElement.classList.add('dark');
      }
      return;
    }

    // First sign-in on this device for nextUid under per-UID storage
    const scope = cleanUserScope(nextUid);
    const scopedStarters = createStarterProjectsForUser(nextUid);
    let initialProjects = scopedStarters;
    let initialFolders = SEED_FOLDERS;
    let initialAssets = SEED_ASSETS;
    let initialDirtyIds: string[] = [];
    let migratedFromLegacy = false;

    const alreadyMigratedTo = localStorage.getItem(LEGACY_MIGRATION_KEY);
    if (!alreadyMigratedTo) {
      const legacyBlob = parseWorkspaceBlob(localStorage.getItem(LEGACY_STORAGE_KEY));
      if (legacyBlob && legacyBlob.projects.length > 0) {
        const hasModifiedOrCustom = legacyBlob.projects.some(
          (p) => !FIXED_SEED_PROJECT_IDS.has(p.id) || !isUntouchedStarterProject(p)
        );
        if (hasModifiedOrCustom) {
          initialProjects = legacyBlob.projects.map((p) => {
            if (FIXED_SEED_PROJECT_IDS.has(p.id) && isUntouchedStarterProject(p)) {
              return remapProjectWithUniqueIds(p, {
                mode: 'scope',
                scope,
                touchTimestamps: true,
              });
            }
            return p;
          });
          initialDirtyIds = initialProjects
            .filter((p) => !isUntouchedStarterProject(p))
            .map((p) => p.id);
          initialFolders = legacyBlob.folders;
          initialAssets = legacyBlob.assets;
        }
        migratedFromLegacy = true;
      }
      localStorage.setItem(LEGACY_MIGRATION_KEY, nextUid);
      localStorage.removeItem(LEGACY_STORAGE_KEY);
    }

    if (!migratedFromLegacy) {
      const guestBlob = parseWorkspaceBlob(localStorage.getItem(GUEST_STORAGE_KEY));
      if (guestBlob && guestBlob.projects.length > 0) {
        const guestEdits = guestBlob.projects.filter(
          (p) => !FIXED_SEED_PROJECT_IDS.has(p.id) || !isUntouchedStarterProject(p)
        );
        if (guestEdits.length > 0) {
          const migratedGuestEdits = guestEdits.map((p) =>
            FIXED_SEED_PROJECT_IDS.has(p.id)
              ? remapProjectWithUniqueIds(p, {
                  mode: 'scope',
                  scope,
                  touchTimestamps: true,
                })
              : p
          );
          const migratedIds = new Set(migratedGuestEdits.map((p) => p.id));
          initialProjects = [
            ...migratedGuestEdits,
            ...scopedStarters.filter((sp) => !migratedIds.has(sp.id)),
          ];
          initialDirtyIds = migratedGuestEdits.map((p) => p.id);
          localStorage.removeItem(GUEST_STORAGE_KEY);
        }
      }
    }

    const firstProj = initialProjects[0];
    set((s) => {
      const nextState = {
        ...s,
        userUid: nextUid,
        projects: initialProjects,
        folders: initialFolders,
        assets: initialAssets,
        activeProjectId: firstProj?.id || '',
        selectedPanelIds: firstProj?.panels?.[0]?.id ? [firstProj.panels[0].id] : [],
        dirtyProjectIds: initialDirtyIds,
        pendingDeleteProjectIds: [],
        lastSyncedAtByProjectId: {},
        startersInitialized: true,
        past: [],
        future: [],
        editingCharacterId: null,
      };
      persistLocal(nextState);
      return {
        userUid: nextUid,
        projects: initialProjects,
        folders: initialFolders,
        assets: initialAssets,
        activeProjectId: firstProj?.id || '',
        selectedPanelIds: firstProj?.panels?.[0]?.id ? [firstProj.panels[0].id] : [],
        dirtyProjectIds: initialDirtyIds,
        pendingDeleteProjectIds: [],
        lastSyncedAtByProjectId: {},
        startersInitialized: true,
        past: [],
        future: [],
        editingCharacterId: null,
      };
    });
  },
  setSaveStatus: (saveStatus) => set({ saveStatus }),
  markProjectDirty: (projectId) =>
    set((s) => {
      if (!projectId) return s;
      const dirtyProjectIds = addUnique(s.dirtyProjectIds, projectId);
      persistLocal({ ...s, dirtyProjectIds });
      return { dirtyProjectIds };
    }),
  clearProjectDirty: (projectId, syncedUpdatedAt) =>
    set((s) => {
      const current = s.projects.find((p) => p.id === projectId);
      // Do not clear dirty if user made another edit while the upload was in-flight
      if (current && current.updatedAt !== syncedUpdatedAt) {
        const lastSyncedAtByProjectId = {
          ...s.lastSyncedAtByProjectId,
          [projectId]: syncedUpdatedAt,
        };
        persistLocal({ ...s, lastSyncedAtByProjectId });
        return { lastSyncedAtByProjectId };
      }
      const dirtyProjectIds = s.dirtyProjectIds.filter((id) => id !== projectId);
      const lastSyncedAtByProjectId = {
        ...s.lastSyncedAtByProjectId,
        [projectId]: syncedUpdatedAt,
      };
      persistLocal({ ...s, dirtyProjectIds, lastSyncedAtByProjectId });
      return { dirtyProjectIds, lastSyncedAtByProjectId };
    }),
  clearPendingDeleteProject: (projectId) =>
    set((s) => {
      const pendingDeleteProjectIds = s.pendingDeleteProjectIds.filter((id) => id !== projectId);
      persistLocal({ ...s, pendingDeleteProjectIds });
      return { pendingDeleteProjectIds };
    }),

  hydrateFromStorage: () => {
    const uid = get().userUid;
    const parsed = parseWorkspaceBlob(localStorage.getItem(getStorageKeyForUid(uid)));
    if (!parsed) return;
    if (parsed.projects.length > 0 || parsed.startersInitialized) {
      set({
        projects: parsed.projects,
        folders: parsed.folders,
        assets: parsed.assets,
        activeProjectId: parsed.activeProjectId,
        selectedPanelIds: parsed.selectedPanelIds,
        viewMode: parsed.viewMode,
        editorLayout: parsed.editorLayout,
        leftTab: parsed.leftTab,
        rightTab: parsed.rightTab,
        uiTheme: parsed.uiTheme,
        canvasBlur: parsed.canvasBlur,
        hideAllProfileEffects: parsed.hideAllProfileEffects,
        dirtyProjectIds: parsed.dirtyProjectIds,
        pendingDeleteProjectIds: parsed.pendingDeleteProjectIds,
        lastSyncedAtByProjectId: parsed.lastSyncedAtByProjectId,
        startersInitialized: parsed.startersInitialized,
      });
      if (parsed.uiTheme === 'light') {
        document.documentElement.classList.remove('dark');
      } else {
        document.documentElement.classList.add('dark');
      }
    }
  },

  mergeCloudProjects: (cloudProjects) => {
    let conflictCount = 0;
    set((s) => {
      const pendingDeleteSet = new Set(s.pendingDeleteProjectIds);
      const cloudById = new Map<string, Project>();
      for (const cp of cloudProjects) {
        if (!pendingDeleteSet.has(cp.id)) {
          cloudById.set(cp.id, cp);
        }
      }

      const nextDirty = new Set(s.dirtyProjectIds);
      const nextLastSynced = { ...s.lastSyncedAtByProjectId };
      const byId = new Map<string, Project>();

      // Process existing local projects carefully without blindly overwriting
      for (const local of s.projects) {
        if (pendingDeleteSet.has(local.id)) continue;

        // Replace untouched fixed-ID starter projects if not owned in cloud so they don't collide across accounts
        if (
          s.userUid &&
          FIXED_SEED_PROJECT_IDS.has(local.id) &&
          isUntouchedStarterProject(local) &&
          !cloudById.has(local.id)
        ) {
          if (cloudById.size === 0 || !s.startersInitialized) {
            const scoped = remapProjectWithUniqueIds(local, {
              mode: 'scope',
              scope: cleanUserScope(s.userUid),
            });
            if (!cloudById.has(scoped.id) && !byId.has(scoped.id)) {
              byId.set(scoped.id, scoped);
            }
          }
          nextDirty.delete(local.id);
          continue;
        }

        const cp = cloudById.get(local.id);
        if (!cp) {
          // Local-only project (either unsaved draft or legacy modified starter): preserve!
          if (
            s.userUid &&
            FIXED_SEED_PROJECT_IDS.has(local.id) &&
            !isUntouchedStarterProject(local)
          ) {
            // Re-scope modified legacy fixed-ID starter not yet in user's cloud so saving won't collide
            const scoped = remapProjectWithUniqueIds(local, {
              mode: 'scope',
              scope: cleanUserScope(s.userUid),
            });
            byId.set(scoped.id, scoped);
            nextDirty.delete(local.id);
            nextDirty.add(scoped.id);
          } else {
            byId.set(local.id, local);
          }
          continue;
        }

        // Both local and cloud exist for this project ID
        cloudById.delete(local.id);
        const isDirty = nextDirty.has(local.id);
        const localTs = Date.parse(local.updatedAt) || 0;
        const cloudTs = Date.parse(cp.updatedAt) || 0;
        const lastSyncedTs = Date.parse(nextLastSynced[local.id] || '') || 0;
        const untouchedLocal = isUntouchedStarterProject(local);
        const contentEqual = areProjectsContentEqual(local, cp);

        if (contentEqual) {
          byId.set(cp.id, cp);
          nextDirty.delete(cp.id);
          nextLastSynced[cp.id] = cp.updatedAt;
        } else if (untouchedLocal || (!isDirty && cloudTs >= localTs)) {
          byId.set(cp.id, cp);
          nextDirty.delete(cp.id);
          nextLastSynced[cp.id] = cp.updatedAt;
        } else if (lastSyncedTs > 0 && cloudTs <= lastSyncedTs && (isDirty || localTs > cloudTs)) {
          // Only local changed since last sync
          byId.set(local.id, local);
          nextDirty.add(local.id);
        } else {
          // Conflict: both local and cloud have distinct unmerged edits -> keep BOTH!
          byId.set(cp.id, cp);
          nextDirty.delete(cp.id);
          nextLastSynced[cp.id] = cp.updatedAt;

          const conflictCopy = remapProjectWithUniqueIds(local, {
            mode: 'unique',
            nameOverride: local.name.endsWith('(Conflict Copy)')
              ? local.name
              : `${local.name} (Conflict Copy)`,
          });
          byId.set(conflictCopy.id, conflictCopy);
          nextDirty.add(conflictCopy.id);
          conflictCount += 1;
        }
      }

      // Add remaining cloud projects not present locally
      for (const cp of cloudById.values()) {
        byId.set(cp.id, cp);
        nextDirty.delete(cp.id);
        nextLastSynced[cp.id] = cp.updatedAt;
      }

      const merged = Array.from(byId.values());
      const activeProj = merged.find((p) => p.id === s.activeProjectId) || merged[0];
      const nextActiveId = activeProj ? activeProj.id : '';
      const activePanelIds = new Set((activeProj?.panels || []).map((p) => p.id));
      const keptSelected = s.selectedPanelIds.filter((id) => activePanelIds.has(id));
      const nextSelected =
        keptSelected.length > 0
          ? keptSelected
          : activeProj?.panels?.[0]?.id
            ? [activeProj.panels[0].id]
            : [];
      const dirtyProjectIds = Array.from(nextDirty);

      persistLocal({
        ...s,
        projects: merged,
        activeProjectId: nextActiveId,
        selectedPanelIds: nextSelected,
        dirtyProjectIds,
        lastSyncedAtByProjectId: nextLastSynced,
        startersInitialized: true,
      });

      return {
        projects: merged,
        activeProjectId: nextActiveId,
        selectedPanelIds: nextSelected,
        dirtyProjectIds,
        lastSyncedAtByProjectId: nextLastSynced,
        startersInitialized: true,
      };
    });

    if (conflictCount > 0) {
      get().pushToast({
        type: 'warning',
        title: 'Sync conflict preserved both versions',
        message: `Created ${conflictCount} "(Conflict Copy)" project${conflictCount > 1 ? 's' : ''} so no edits were lost.`,
      });
    }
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
      const dirtyProjectIds = addUnique(s.dirtyProjectIds, id);
      persistLocal({
        ...s,
        projects,
        activeProjectId: id,
        selectedPanelIds: nextSelected,
        viewMode: 'editor',
        dirtyProjectIds,
      });
      return {
        projects,
        activeProjectId: id,
        selectedPanelIds: nextSelected,
        editingCharacterId: null,
        past: [],
        future: [],
        viewMode: 'editor',
        dirtyProjectIds,
        lastSavedAt: now,
      };
    });
    return id;
  },

  updateProjectMeta: (projectId, patch) => {
    set((s) => {
      const target = s.projects.find((p) => p.id === projectId);
      const now = nextTimestampAfter(target?.updatedAt);
      const projects = s.projects.map((p) =>
        p.id === projectId ? { ...p, ...patch, updatedAt: now } : p
      );
      const dirtyProjectIds = addUnique(s.dirtyProjectIds, projectId);
      persistLocal({ ...s, projects, dirtyProjectIds });
      return { projects, dirtyProjectIds, lastSavedAt: now };
    });
  },

  duplicateProject: (projectId) => {
    const source = get().projects.find((p) => p.id === projectId);
    if (!source) return;
    const clone = remapProjectWithUniqueIds(source, {
      mode: 'unique',
      nameOverride: `${source.name} (Copy)`,
      touchTimestamps: true,
    });
    set((s) => {
      const projects = [clone, ...s.projects];
      const dirtyProjectIds = addUnique(s.dirtyProjectIds, clone.id);
      persistLocal({ ...s, projects, dirtyProjectIds });
      return { projects, dirtyProjectIds, lastSavedAt: clone.updatedAt };
    });
    get().pushToast({ type: 'success', title: 'Project duplicated' });
  },

  deleteProject: (projectId) => {
    set((s) => {
      const projects = s.projects.filter((p) => p.id !== projectId);
      const nextActive =
        s.activeProjectId === projectId ? projects[0]?.id ?? '' : s.activeProjectId;
      const nextViewMode = projects.length === 0 ? 'dashboard' : s.viewMode;
      const dirtyProjectIds = s.dirtyProjectIds.filter((id) => id !== projectId);
      const pendingDeleteProjectIds = addUnique(s.pendingDeleteProjectIds, projectId);
      persistLocal({
        ...s,
        projects,
        activeProjectId: nextActive,
        viewMode: nextViewMode,
        dirtyProjectIds,
        pendingDeleteProjectIds,
      });
      return {
        projects,
        activeProjectId: nextActive,
        viewMode: nextViewMode,
        dirtyProjectIds,
        pendingDeleteProjectIds,
      };
    });
    get().pushToast({ type: 'info', title: 'Project removed' });
  },

  importProjectJson: (project) => {
    const imported = remapProjectWithUniqueIds(project, {
      mode: 'unique',
      nameOverride: project.name || 'Imported AU Project',
      touchTimestamps: true,
    });
    set((s) => {
      const projects = [imported, ...s.projects];
      const nextSelected = imported.panels?.[0]?.id ? [imported.panels[0].id] : [];
      const dirtyProjectIds = addUnique(s.dirtyProjectIds, imported.id);
      persistLocal({
        ...s,
        projects,
        activeProjectId: imported.id,
        selectedPanelIds: nextSelected,
        viewMode: 'editor',
        dirtyProjectIds,
      });
      return {
        projects,
        activeProjectId: imported.id,
        selectedPanelIds: nextSelected,
        viewMode: 'editor',
        dirtyProjectIds,
        lastSavedAt: imported.updatedAt,
      };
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
      let dirtyProjectIds = s.dirtyProjectIds;
      const projects = s.projects.map((p) => {
        if (p.folderId !== folderId) return p;
        dirtyProjectIds = addUnique(dirtyProjectIds, p.id);
        return { ...p, folderId: '', updatedAt: nextTimestampAfter(p.updatedAt) };
      });
      persistLocal({ ...s, folders, projects, dirtyProjectIds });
      return { folders, projects, dirtyProjectIds };
    });
  },

  selectPanel: (panelId, multi = false) => {
    set((s) => {
      if (!multi) {
        const same = s.selectedPanelIds.length === 1 && s.selectedPanelIds[0] === panelId;
        return {
          selectedPanelIds: [panelId],
          selectedComponentId: same ? s.selectedComponentId : null,
        };
      }
      const exists = s.selectedPanelIds.includes(panelId);
      return {
        selectedPanelIds: exists
          ? s.selectedPanelIds.filter((id) => id !== panelId)
          : [...s.selectedPanelIds, panelId],
        selectedComponentId: null,
      };
    });
  },

  setSelectedComponentId: (selectedComponentId) => set({ selectedComponentId }),

  addPanel: (category = 'chat', skin = 'imessage', coords) => {
    const s = get();
    const proj = s.projects.find((p) => p.id === s.activeProjectId);
    if (!proj) return '';
    const tmpl = TEMPLATE_CATALOG.find((t) => t.skin === skin) || TEMPLATE_CATALOG[0];
    const now = nextTimestampAfter(proj.updatedAt);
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
      style: {
        ...createDefaultStyle(),
        ...(tmpl.category === 'story' || tmpl.category === 'story-notes'
          ? { showStatusBar: true, showBottomPanel: true }
          : {}),
        zIndex: idx + 1,
      },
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
      const dirtyProjectIds = addUnique(state.dirtyProjectIds, proj.id);
      persistLocal({ ...state, projects, selectedPanelIds: nextSelected, dirtyProjectIds });
      return {
        projects,
        selectedPanelIds: nextSelected,
        selectedComponentId: null,
        dirtyProjectIds,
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

      const now = nextTimestampAfter(proj.updatedAt);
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
      const dirtyProjectIds = addUnique(state.dirtyProjectIds, proj.id);
      persistLocal({ ...state, projects, dirtyProjectIds });
      return {
        projects,
        dirtyProjectIds,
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

  updateComponentStyle: (panelId, componentId, patch, recordHistory = true) => {
    const proj = get().projects.find((p) => p.id === get().activeProjectId);
    const panel = proj?.panels.find((pan) => pan.id === panelId);
    if (!panel) return;
    const prevMap = panel.style.componentStyles || {};
    const prevEntry = prevMap[componentId] || {};
    get().updatePanelStyle(
      panelId,
      {
        componentStyles: {
          ...prevMap,
          [componentId]: { ...prevEntry, ...patch },
        },
      },
      recordHistory
    );
  },

  addOverlayElement: (panelId, type) => {
    const proj = get().projects.find((p) => p.id === get().activeProjectId);
    const panel = proj?.panels.find((pan) => pan.id === panelId);
    if (!panel) return '';
    const existing = panel.payload.overlayElements || [];
    const offset = (existing.length % 5) * 18;
    const id = uid('ov');

    const defaultsByType: Record<OverlayElementType, Partial<OverlayElement>> = {
      text: { text: 'Tap to edit text', fontSize: 18, textColor: '#FFFFFF', bgColor: 'rgba(15,23,42,0.72)', width: 190 },
      sticker: { text: 'MIDNIGHT MOOD', emoji: '✨', bgColor: '#FFFFFF', textColor: '#0F172A', width: 170 },
      emoji: { emoji: '❤️‍🔥', fontSize: 42, width: 64, height: 64 },
      gif: { text: 'GIF', label: 'late night vibe', bgColor: '#0F172A', textColor: '#38BDF8', width: 160, height: 110 },
      image: { label: 'Photo Sticker', bgColor: '#1E293B', textColor: '#FFFFFF', width: 160, height: 120 },
      video: { label: 'CLIP 00:14', bgColor: '#0F172A', textColor: '#FFFFFF', width: 170, height: 115 },
      audio: { label: 'Voice Note', text: '0:24', bgColor: '#0EA5E9', textColor: '#FFFFFF', width: 190 },
      poll: { prompt: 'still awake?', optionA: 'Yes', optionB: 'Barely', bgColor: '#FFFFFF', textColor: '#0F172A', width: 230 },
      slider: { prompt: 'vibe check', sliderEmoji: '🔥', sliderValue: 75, bgColor: '#FFFFFF', textColor: '#0F172A', width: 220 },
      question: { prompt: 'Ask me anything', text: 'Type something...', bgColor: '#FFFFFF', textColor: '#0F172A', width: 220 },
      mention: { text: '@keon.h', bgColor: 'rgba(255,255,255,0.92)', textColor: '#E1306C', width: 130 },
      hashtag: { text: '#auverse', bgColor: 'rgba(56,189,248,0.2)', textColor: '#38BDF8', width: 125 },
      link: { label: 'Read More', url: 'auverse.studio', bgColor: '#FFFFFF', textColor: '#007AFF', width: 165 },
      countdown: { prompt: 'Midnight Drop', targetTime: '04h : 12m', bgColor: '#111827', textColor: '#FFFFFF', width: 210 },
      location: { text: 'NORTH CAMPUS', bgColor: 'rgba(15,23,42,0.82)', textColor: '#FFFFFF', width: 170 },
      'music-sticker': { musicTitle: 'About You', musicArtist: 'The 1975', bgColor: 'rgba(15,23,42,0.88)', textColor: '#FFFFFF', width: 205 },
      'music-card': { musicTitle: 'Oceans & Engines', musicArtist: 'NIKI', musicProgress: 60, bgColor: '#18181B', textColor: '#FFFFFF', width: 235 },
      lyrics: { musicLyrics: 'do you think i have forgotten about you?', bgColor: 'rgba(0,0,0,0.65)', textColor: '#FFFFFF', width: 240 },
      volume: { volumeLevel: 76, bgColor: 'rgba(15,23,42,0.85)', textColor: '#FFFFFF', width: 130 },
      button: { label: 'Tap Action', bgColor: '#38BDF8', textColor: '#0F172A', width: 140 },
      badge: { label: 'FEATURED', bgColor: '#FE2C55', textColor: '#FFFFFF', width: 120 },
    };

    const newElement: OverlayElement = {
      id,
      type,
      x: 42 + offset,
      y: 120 + offset,
      rotation: 0,
      zIndex: existing.length + 20,
      opacity: 100,
      blur: 0,
      shadow: 'elevated',
      animation: 'none',
      locked: false,
      hidden: false,
      ...defaultsByType[type],
    };

    get().updatePanelPayload(panelId, {
      overlayElements: [...existing, newElement],
    });
    set({ selectedComponentId: `ov:${id}` });
    return id;
  },

  updateOverlayElement: (panelId, elementId, patch, recordHistory = true) => {
    const proj = get().projects.find((p) => p.id === get().activeProjectId);
    const panel = proj?.panels.find((pan) => pan.id === panelId);
    if (!panel) return;
    const list = panel.payload.overlayElements || [];
    const next = list.map((el) => (el.id === elementId ? { ...el, ...patch } : el));
    get().updatePanelPayload(panelId, { overlayElements: next }, recordHistory);
  },

  duplicateOverlayElement: (panelId, elementId) => {
    const proj = get().projects.find((p) => p.id === get().activeProjectId);
    const panel = proj?.panels.find((pan) => pan.id === panelId);
    if (!panel) return;
    const list = panel.payload.overlayElements || [];
    const target = list.find((el) => el.id === elementId);
    if (!target) return;
    const newId = uid('ov');
    const copy: OverlayElement = {
      ...JSON.parse(JSON.stringify(target)),
      id: newId,
      x: (target.x || 0) + 18,
      y: (target.y || 0) + 18,
      zIndex: (target.zIndex || 20) + 1,
    };
    get().updatePanelPayload(panelId, { overlayElements: [...list, copy] });
    set({ selectedComponentId: `ov:${newId}` });
  },

  deleteOverlayElement: (panelId, elementId) => {
    const proj = get().projects.find((p) => p.id === get().activeProjectId);
    const panel = proj?.panels.find((pan) => pan.id === panelId);
    if (!panel) return;
    const list = (panel.payload.overlayElements || []).filter((el) => el.id !== elementId);
    get().updatePanelPayload(panelId, { overlayElements: list });
    if (get().selectedComponentId === `ov:${elementId}`) {
      set({ selectedComponentId: null });
    }
  },

  groupSelectedPanels: () => {
    const state = get();
    if (state.selectedPanelIds.length < 2) return;
    const proj = state.projects.find((p) => p.id === state.activeProjectId);
    if (!proj) return;
    const groupId = uid('grp');
    const now = nextTimestampAfter(proj.updatedAt);
    const snapshot: HistorySnapshot = {
      panels: JSON.parse(JSON.stringify(proj.panels)),
      characters: JSON.parse(JSON.stringify(proj.characters)),
    };
    const selectedSet = new Set(state.selectedPanelIds);
    set((s) => {
      const projects = s.projects.map((p) =>
        p.id === proj.id
          ? {
              ...p,
              updatedAt: now,
              panels: p.panels.map((pan) =>
                selectedSet.has(pan.id)
                  ? { ...pan, style: { ...pan.style, groupId }, updatedAt: now }
                  : pan
              ),
            }
          : p
      );
      const dirtyProjectIds = addUnique(s.dirtyProjectIds, proj.id);
      persistLocal({ ...s, projects, dirtyProjectIds });
      return {
        projects,
        dirtyProjectIds,
        past: [...s.past.slice(-24), snapshot],
        future: [],
        lastSavedAt: now,
      };
    });
    get().pushToast({ type: 'success', title: `Grouped ${state.selectedPanelIds.length} panels` });
  },

  ungroupPanel: (panelId) => {
    const proj = get().projects.find((p) => p.id === get().activeProjectId);
    const panel = proj?.panels.find((pan) => pan.id === panelId);
    if (!panel?.style.groupId) return;
    get().updatePanelStyle(panelId, { groupId: '' });
    get().pushToast({ type: 'info', title: 'Panel ungrouped' });
  },

  bringPanelForward: (panelId) => {
    const proj = get().projects.find((p) => p.id === get().activeProjectId);
    const panel = proj?.panels.find((pan) => pan.id === panelId);
    if (!proj || !panel) return;
    const maxZ = Math.max(1, ...proj.panels.map((p) => p.style.zIndex ?? p.order + 1));
    const currentZ = panel.style.zIndex ?? panel.order + 1;
    get().updatePanelStyle(panelId, { zIndex: Math.max(currentZ + 1, maxZ + 1) });
  },

  sendPanelBackward: (panelId) => {
    const proj = get().projects.find((p) => p.id === get().activeProjectId);
    const panel = proj?.panels.find((pan) => pan.id === panelId);
    if (!panel) return;
    const currentZ = panel.style.zIndex ?? panel.order + 1;
    get().updatePanelStyle(panelId, { zIndex: Math.max(0, currentZ - 1) });
  },

  duplicatePanel: (panelId) => {
    const state = get();
    const proj = state.projects.find((p) => p.id === state.activeProjectId);
    const target = proj?.panels.find((pan) => pan.id === panelId);
    if (!proj || !target) return;

    const now = nextTimestampAfter(proj.updatedAt);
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
      const dirtyProjectIds = addUnique(s.dirtyProjectIds, proj.id);
      persistLocal({ ...s, projects, dirtyProjectIds });
      return {
        projects,
        dirtyProjectIds,
        selectedPanelIds: [clone.id],
        past: [...s.past.slice(-24), snapshot],
        future: [],
        lastSavedAt: now,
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

    const now = nextTimestampAfter(proj.updatedAt);
    const nextPanels = proj.panels
      .filter((pan) => pan.id !== panelId)
      .map((pan, idx) => ({ ...pan, order: idx }));

    set((s) => {
      const projects = s.projects.map((p) =>
        p.id === proj.id ? { ...p, panels: nextPanels, updatedAt: now } : p
      );
      const dirtyProjectIds = addUnique(s.dirtyProjectIds, proj.id);
      persistLocal({ ...s, projects, dirtyProjectIds });
      return {
        projects,
        dirtyProjectIds,
        selectedPanelIds: nextPanels[0]?.id ? [nextPanels[0].id] : [],
        past: [...s.past.slice(-24), snapshot],
        future: [],
        lastSavedAt: now,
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
    const now = nextTimestampAfter(proj.updatedAt);
    const reordered = list.map((p, idx) => ({ ...p, order: idx }));

    set((s) => {
      const projects = s.projects.map((p) =>
        p.id === proj.id ? { ...p, panels: reordered, updatedAt: now } : p
      );
      const dirtyProjectIds = addUnique(s.dirtyProjectIds, proj.id);
      persistLocal({ ...s, projects, dirtyProjectIds });
      return { projects, dirtyProjectIds, lastSavedAt: now };
    });
  },

  addCharacter: (char) => {
    const state = get();
    const proj = state.projects.find((p) => p.id === state.activeProjectId);
    if (!proj) return '';
    const now = nextTimestampAfter(proj.updatedAt);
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
      const dirtyProjectIds = addUnique(s.dirtyProjectIds, proj.id);
      persistLocal({ ...s, projects, dirtyProjectIds });
      return { projects, dirtyProjectIds, lastSavedAt: now };
    });
    return newChar.id;
  },

  updateCharacter: (charId, patch) => {
    set((s) => {
      const proj = s.projects.find((p) => p.id === s.activeProjectId);
      if (!proj) return s;
      const now = nextTimestampAfter(proj.updatedAt);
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
      const dirtyProjectIds = addUnique(s.dirtyProjectIds, s.activeProjectId);
      persistLocal({ ...s, projects, dirtyProjectIds });
      return { projects, dirtyProjectIds, lastSavedAt: now };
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
      const proj = s.projects.find((p) => p.id === s.activeProjectId);
      if (!proj) return s;
      const now = nextTimestampAfter(proj.updatedAt);
      const projects = s.projects.map((p) =>
        p.id === s.activeProjectId
          ? {
              ...p,
              characters: p.characters.filter((c) => c.id !== charId),
              updatedAt: now,
            }
          : p
      );
      const dirtyProjectIds = addUnique(s.dirtyProjectIds, s.activeProjectId);
      persistLocal({ ...s, projects, dirtyProjectIds });
      return { projects, dirtyProjectIds, lastSavedAt: now };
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
      const now = nextTimestampAfter(proj.updatedAt);
      const updated = list.map((c, i) => ({ ...c, order: i }));
      const projects = s.projects.map((p) =>
        p.id === proj.id ? { ...p, characters: updated, updatedAt: now } : p
      );
      const dirtyProjectIds = addUnique(s.dirtyProjectIds, proj.id);
      persistLocal({ ...s, projects, dirtyProjectIds });
      return { projects, dirtyProjectIds, lastSavedAt: now };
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
    const now = nextTimestampAfter(proj.updatedAt);
    const ver: ProjectVersion = {
      id: uid('ver'),
      projectId: proj.id,
      versionNumber: nextVersionNum,
      note: note.trim() || `Snapshot v${nextVersionNum}`,
      panelCount: proj.panels.length,
      panels: JSON.parse(JSON.stringify(proj.panels)),
      characters: JSON.parse(JSON.stringify(proj.characters)),
      createdAt: now,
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
      const dirtyProjectIds = addUnique(s.dirtyProjectIds, proj.id);
      persistLocal({ ...s, projects, dirtyProjectIds });
      return { projects, dirtyProjectIds, lastSavedAt: ver.createdAt };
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
    const now = nextTimestampAfter(proj.updatedAt);

    set((s) => {
      const projects = s.projects.map((p) =>
        p.id === proj.id
          ? {
              ...p,
              panels: JSON.parse(JSON.stringify(ver.panels)),
              characters: JSON.parse(JSON.stringify(ver.characters)),
              updatedAt: now,
            }
          : p
      );
      const dirtyProjectIds = addUnique(s.dirtyProjectIds, proj.id);
      persistLocal({ ...s, projects, dirtyProjectIds });
      return {
        projects,
        dirtyProjectIds,
        past: [...s.past.slice(-24), snapshot],
        future: [],
        lastSavedAt: now,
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
    const now = nextTimestampAfter(proj.updatedAt);
    set((s) => {
      const projects = s.projects.map((p) =>
        p.id === proj.id
          ? { ...p, panels: previous.panels, characters: previous.characters, updatedAt: now }
          : p
      );
      const dirtyProjectIds = addUnique(s.dirtyProjectIds, proj.id);
      persistLocal({ ...s, projects, dirtyProjectIds });
      return {
        projects,
        dirtyProjectIds,
        past: s.past.slice(0, -1),
        future: [currentSnapshot, ...s.future],
        lastSavedAt: now,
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
    const now = nextTimestampAfter(proj.updatedAt);
    set((s) => {
      const projects = s.projects.map((p) =>
        p.id === proj.id
          ? { ...p, panels: next.panels, characters: next.characters, updatedAt: now }
          : p
      );
      const dirtyProjectIds = addUnique(s.dirtyProjectIds, proj.id);
      persistLocal({ ...s, projects, dirtyProjectIds });
      return {
        projects,
        dirtyProjectIds,
        past: [...s.past, currentSnapshot],
        future: s.future.slice(1),
        lastSavedAt: now,
      };
    });
  },

  replaceInProject: (findText, replaceText, opts) => {
    const query = findText;
    if (!query) return { replacedCount: 0, panelsUpdated: 0 };

    const state = get();
    const proj = state.projects.find((p) => p.id === state.activeProjectId);
    if (!proj) return { replacedCount: 0, panelsUpdated: 0 };

    const escapeRegex = (str: string) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const pattern = opts?.wholeWord ? `\\b${escapeRegex(query)}\\b` : escapeRegex(query);
    const flags = opts?.matchCase ? 'g' : 'gi';
    const regex = new RegExp(pattern, flags);

    let replacedCount = 0;
    let panelsUpdated = 0;

    const applyReplace = (input: string | undefined): string => {
      if (!input || typeof input !== 'string') return input || '';
      let localHits = 0;
      const out = input.replace(regex, () => {
        localHits += 1;
        return replaceText;
      });
      if (localHits > 0) replacedCount += localHits;
      return out;
    };

    const nextPanels = proj.panels.map((pan) => {
      const beforeCount = replacedCount;
      const nextTitle = applyReplace(pan.title);
      const nextPayload: PanelPayload = {
        ...pan.payload,
        groupName: applyReplace(pan.payload.groupName),
        contactNameOverride: applyReplace(pan.payload.contactNameOverride),
        postText: applyReplace(pan.payload.postText),
        postLocation: applyReplace(pan.payload.postLocation),
        storyCaption: applyReplace(pan.payload.storyCaption),
        storyMusicTrack: applyReplace(pan.payload.storyMusicTrack),
        storyMusicArtist: pan.payload.storyMusicArtist ? applyReplace(pan.payload.storyMusicArtist) : pan.payload.storyMusicArtist,
        storyLyrics: pan.payload.storyLyrics ? applyReplace(pan.payload.storyLyrics) : pan.payload.storyLyrics,
        storyLocation: pan.payload.storyLocation ? applyReplace(pan.payload.storyLocation) : pan.payload.storyLocation,
        storyMentions: pan.payload.storyMentions ? applyReplace(pan.payload.storyMentions) : pan.payload.storyMentions,
        storyHashtags: pan.payload.storyHashtags ? applyReplace(pan.payload.storyHashtags) : pan.payload.storyHashtags,
        storyLinkLabel: pan.payload.storyLinkLabel ? applyReplace(pan.payload.storyLinkLabel) : pan.payload.storyLinkLabel,
        storyCountdownTitle: pan.payload.storyCountdownTitle ? applyReplace(pan.payload.storyCountdownTitle) : pan.payload.storyCountdownTitle,
        storyEmojiSliderPrompt: pan.payload.storyEmojiSliderPrompt ? applyReplace(pan.payload.storyEmojiSliderPrompt) : pan.payload.storyEmojiSliderPrompt,
        storyStickerPrompt: applyReplace(pan.payload.storyStickerPrompt),
        storyStickerOptionA: applyReplace(pan.payload.storyStickerOptionA),
        storyStickerOptionB: applyReplace(pan.payload.storyStickerOptionB),
        livePinnedComment: applyReplace(pan.payload.livePinnedComment),
        noteTitle: applyReplace(pan.payload.noteTitle),
        noteBody: applyReplace(pan.payload.noteBody),
        noteAuthor: applyReplace(pan.payload.noteAuthor),
        noteTimestamp: pan.payload.noteTimestamp ? applyReplace(pan.payload.noteTimestamp) : pan.payload.noteTimestamp,
        noteMood: pan.payload.noteMood ? applyReplace(pan.payload.noteMood) : pan.payload.noteMood,
        noteMentions: pan.payload.noteMentions ? applyReplace(pan.payload.noteMentions) : pan.payload.noteMentions,
        noteHashtags: pan.payload.noteHashtags ? applyReplace(pan.payload.noteHashtags) : pan.payload.noteHashtags,
        noteMusicTitle: pan.payload.noteMusicTitle ? applyReplace(pan.payload.noteMusicTitle) : pan.payload.noteMusicTitle,
        noteMusicArtist: pan.payload.noteMusicArtist ? applyReplace(pan.payload.noteMusicArtist) : pan.payload.noteMusicArtist,
        noteMusicLyrics: pan.payload.noteMusicLyrics ? applyReplace(pan.payload.noteMusicLyrics) : pan.payload.noteMusicLyrics,
        mediaTrackTitle: applyReplace(pan.payload.mediaTrackTitle),
        mediaArtist: applyReplace(pan.payload.mediaArtist),
        mediaSubtitle: pan.payload.mediaSubtitle ? applyReplace(pan.payload.mediaSubtitle) : pan.payload.mediaSubtitle,
        mediaHost: pan.payload.mediaHost ? applyReplace(pan.payload.mediaHost) : pan.payload.mediaHost,
        browserTitle: pan.payload.browserTitle ? applyReplace(pan.payload.browserTitle) : pan.payload.browserTitle,
        browserUrl: pan.payload.browserUrl ? applyReplace(pan.payload.browserUrl) : pan.payload.browserUrl,
        browserPageBody: pan.payload.browserPageBody ? applyReplace(pan.payload.browserPageBody) : pan.payload.browserPageBody,
        searchQuery: applyReplace(pan.payload.searchQuery),
        alarmLabel: pan.payload.alarmLabel ? applyReplace(pan.payload.alarmLabel) : pan.payload.alarmLabel,
        timerLabel: pan.payload.timerLabel ? applyReplace(pan.payload.timerLabel) : pan.payload.timerLabel,
        focusName: pan.payload.focusName ? applyReplace(pan.payload.focusName) : pan.payload.focusName,
        emailFrom: applyReplace(pan.payload.emailFrom),
        emailTo: applyReplace(pan.payload.emailTo),
        emailSubject: applyReplace(pan.payload.emailSubject),
        emailBody: applyReplace(pan.payload.emailBody),
        uiLabels: pan.payload.uiLabels
          ? Object.fromEntries(
              Object.entries(pan.payload.uiLabels).map(([k, v]) => [k, applyReplace(v)])
            )
          : pan.payload.uiLabels,
        messages: (pan.payload.messages || []).map((m) => ({
          ...m,
          text: applyReplace(m.text),
          replyPreviewText: m.replyPreviewText ? applyReplace(m.replyPreviewText) : m.replyPreviewText,
        })),
        postReplies: (pan.payload.postReplies || []).map((r) => ({
          ...r,
          text: applyReplace(r.text),
        })),
        noteChecklist: (pan.payload.noteChecklist || []).map((item) => ({
          ...item,
          text: applyReplace(item.text),
        })),
        noteReplies: (pan.payload.noteReplies || []).map((nr) => ({
          ...nr,
          author: applyReplace(nr.author),
          text: applyReplace(nr.text),
          time: applyReplace(nr.time),
        })),
        ...(pan.payload.noteEntries
          ? {
              noteEntries: pan.payload.noteEntries.map((ne) => ({
                ...ne,
                username: ne.username ? applyReplace(ne.username) : ne.username,
                timestamp: ne.timestamp ? applyReplace(ne.timestamp) : ne.timestamp,
                content: applyReplace(ne.content),
                audienceLabel: ne.audienceLabel ? applyReplace(ne.audienceLabel) : ne.audienceLabel,
                musicTitle: ne.musicTitle ? applyReplace(ne.musicTitle) : ne.musicTitle,
                musicArtist: ne.musicArtist ? applyReplace(ne.musicArtist) : ne.musicArtist,
                mood: ne.mood ? applyReplace(ne.mood) : ne.mood,
              })),
            }
          : {}),
        inboxItems: (pan.payload.inboxItems || []).map((item) => ({
          ...item,
          preview: applyReplace(item.preview),
          note: item.note ? applyReplace(item.note) : item.note,
        })),
        notifications: (pan.payload.notifications || []).map((n) => ({
          ...n,
          app: applyReplace(n.app),
          title: applyReplace(n.title),
          body: applyReplace(n.body),
          senderName: n.senderName ? applyReplace(n.senderName) : n.senderName,
          replyPlaceholder: n.replyPlaceholder ? applyReplace(n.replyPlaceholder) : n.replyPlaceholder,
          quickReplies: n.quickReplies ? n.quickReplies.map((qr) => applyReplace(qr)) : n.quickReplies,
          calendarDate: n.calendarDate ? applyReplace(n.calendarDate) : n.calendarDate,
          calendarTime: n.calendarTime ? applyReplace(n.calendarTime) : n.calendarTime,
          calendarLocation: n.calendarLocation ? applyReplace(n.calendarLocation) : n.calendarLocation,
          subItems: n.subItems
            ? n.subItems.map((si) => ({
                ...si,
                title: applyReplace(si.title),
                body: applyReplace(si.body),
                time: applyReplace(si.time),
              }))
            : n.subItems,
        })),
        searchResults: (pan.payload.searchResults || []).map((sr) => ({
          ...sr,
          title: applyReplace(sr.title),
          url: applyReplace(sr.url),
          snippet: applyReplace(sr.snippet),
        })),
        mediaChapters: (pan.payload.mediaChapters || []).map((mc) => ({
          ...mc,
          title: applyReplace(mc.title),
          time: applyReplace(mc.time),
        })),
        mediaGalleryImages: (pan.payload.mediaGalleryImages || []).map((mg) => ({
          ...mg,
          caption: applyReplace(mg.caption),
          date: applyReplace(mg.date),
        })),
        mediaLiveChat: (pan.payload.mediaLiveChat || []).map((lc) => ({
          ...lc,
          user: applyReplace(lc.user),
          text: applyReplace(lc.text),
        })),
        mediaTracks: (pan.payload.mediaTracks || []).map((mt) => ({
          ...mt,
          title: applyReplace(mt.title),
          plays: mt.plays ? applyReplace(mt.plays) : mt.plays,
        })),
        browserTabs: (pan.payload.browserTabs || []).map((bt) => ({
          ...bt,
          title: applyReplace(bt.title),
          url: applyReplace(bt.url),
        })),
        browserBookmarks: (pan.payload.browserBookmarks || []).map((bm) => ({
          ...bm,
          label: applyReplace(bm.label),
          url: applyReplace(bm.url),
        })),
        browserSuggestions: (pan.payload.browserSuggestions || []).map((bs) => applyReplace(bs)),
        browserDownloads: (pan.payload.browserDownloads || []).map((bd) => ({
          ...bd,
          filename: applyReplace(bd.filename),
          status: applyReplace(bd.status),
        })),
        browserHistory: (pan.payload.browserHistory || []).map((bh) => ({
          ...bh,
          title: applyReplace(bh.title),
          url: applyReplace(bh.url),
          time: applyReplace(bh.time),
        })),
        liveActivities: (pan.payload.liveActivities || []).map((la) => ({
          ...la,
          app: applyReplace(la.app),
          title: applyReplace(la.title),
          subtitle: applyReplace(la.subtitle),
          badge: applyReplace(la.badge),
        })),
        quickToggles: (pan.payload.quickToggles || []).map((qt) => ({
          ...qt,
          label: applyReplace(qt.label),
          sub: qt.sub ? applyReplace(qt.sub) : qt.sub,
        })),
        lockWidgets: (pan.payload.lockWidgets || []).map((lw) => ({
          ...lw,
          label: applyReplace(lw.label),
          value: applyReplace(lw.value),
        })),
        overlayElements: (pan.payload.overlayElements || []).map((ov) => ({
          ...ov,
          text: ov.text ? applyReplace(ov.text) : ov.text,
          prompt: ov.prompt ? applyReplace(ov.prompt) : ov.prompt,
          optionA: ov.optionA ? applyReplace(ov.optionA) : ov.optionA,
          optionB: ov.optionB ? applyReplace(ov.optionB) : ov.optionB,
          label: ov.label ? applyReplace(ov.label) : ov.label,
          musicTitle: ov.musicTitle ? applyReplace(ov.musicTitle) : ov.musicTitle,
          musicArtist: ov.musicArtist ? applyReplace(ov.musicArtist) : ov.musicArtist,
          musicLyrics: ov.musicLyrics ? applyReplace(ov.musicLyrics) : ov.musicLyrics,
        })),
      };
      if (replacedCount > beforeCount) {
        panelsUpdated += 1;
        return {
          ...pan,
          title: nextTitle,
          payload: nextPayload,
          updatedAt: nextTimestampAfter(proj.updatedAt),
        };
      }
      return pan;
    });

    if (replacedCount === 0) {
      return { replacedCount: 0, panelsUpdated: 0 };
    }

    const snapshot: HistorySnapshot = {
      panels: JSON.parse(JSON.stringify(proj.panels)),
      characters: JSON.parse(JSON.stringify(proj.characters)),
    };
    const now = nextTimestampAfter(proj.updatedAt);

    set((s) => {
      const projects = s.projects.map((p) =>
        p.id === proj.id ? { ...p, panels: nextPanels, updatedAt: now } : p
      );
      const dirtyProjectIds = addUnique(s.dirtyProjectIds, proj.id);
      persistLocal({ ...s, projects, dirtyProjectIds });
      return {
        projects,
        dirtyProjectIds,
        past: [...s.past.slice(-24), snapshot],
        future: [],
        lastSavedAt: now,
      };
    });

    get().pushToast({
      type: 'success',
      title: `Replaced ${replacedCount} match${replacedCount === 1 ? '' : 'es'}`,
      message: `Updated ${panelsUpdated} panel${panelsUpdated === 1 ? '' : 's'} (Ctrl+Z to undo)`,
    });
    return { replacedCount, panelsUpdated };
  },
}));
