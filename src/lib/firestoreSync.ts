import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import { Character, MediaAsset, Panel, Project, ProjectFolder } from '../types/studio';

function cleanId(id: string): string {
  return id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120) || 'item';
}

function stripUndefinedDeep<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefinedDeep(v);
      }
    }
    return out as T;
  }
  return value;
}

export const OWNER_EMAILS = ['adsmerbaldera@gmail.com', 'nicogerali6@gmail.com'] as const;
export const PRIMARY_OWNER_EMAIL = 'adsmerbaldera@gmail.com';

export function isOwnerEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  return (OWNER_EMAILS as readonly string[]).includes(email.trim().toLowerCase());
}

export type UserRole = 'user' | 'admin' | 'owner';

function toIso(ts: unknown): string {
  if (
    ts &&
    typeof ts === 'object' &&
    'toDate' in ts &&
    typeof (ts as { toDate: () => Date }).toDate === 'function'
  ) {
    return (ts as { toDate: () => Date }).toDate().toISOString();
  }
  return new Date().toISOString();
}

export interface AdminUserRecord {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  role: UserRole;
  createdAt: string;
  updatedAt: string;
}

export interface AdminInviteRecord {
  email: string;
  invitedBy: string;
  role: 'admin';
  createdAt: string;
}

export interface PublishedAuRecord {
  id: string;
  projectId: string;
  authorId: string;
  authorName: string;
  authorRole: UserRole;
  authorPhotoUrl?: string;
  title: string;
  synopsis: string;
  category: string;
  tags: string[];
  coverColor: string;
  panelCount: number;
  characterCount: number;
  panels: Panel[];
  characters: Character[];
  featured: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PublishedAuCommentRecord {
  id: string;
  authorId: string;
  authorName: string;
  authorRole: UserRole;
  text: string;
  createdAt: string;
}

export interface AdminProjectSummary {
  id: string;
  ownerId: string;
  name: string;
  category: string;
  panelCount: number;
  characterCount: number;
  version: number;
  isArchived: boolean;
  updatedAt: string;
}

export type SupportTicketCategory = 'bug' | 'feature' | 'account' | 'general';
export type SupportTicketStatus = 'open' | 'in_progress' | 'resolved';

export interface SupportTicketRecord {
  id: string;
  userId: string;
  userEmail: string;
  userName: string;
  category: SupportTicketCategory;
  subject: string;
  message: string;
  status: SupportTicketStatus;
  adminReply?: string;
  repliedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AnnouncementRecord {
  id: string;
  title: string;
  body: string;
  authorName: string;
  createdAt: string;
}

async function checkHasAdminInvite(lowerEmail: string): Promise<boolean> {
  try {
    const inviteSnap = await getDoc(doc(db, 'admin_invites', lowerEmail));
    return inviteSnap.exists();
  } catch {
    return false;
  }
}

export async function syncUserProfileToCloud(user: {
  uid: string;
  displayName: string | null;
  email: string | null;
  photoURL: string | null;
}) {
  if (!user.email) return;
  const userPath = `users/${user.uid}`;
  const userRef = doc(db, 'users', user.uid);
  const cleanEmail = user.email.trim().slice(0, 200);
  const lowerEmail = cleanEmail.toLowerCase();
  const ownerAccount = isOwnerEmail(cleanEmail);

  const mutableFields = {
    displayName: (user.displayName || 'AU Creator').trim().slice(0, 100) || 'AU Creator',
    email: cleanEmail,
    ...(user.photoURL ? { photoURL: user.photoURL.slice(0, 1000) } : {}),
    updatedAt: serverTimestamp(),
  };

  let snap;
  try {
    snap = await getDoc(userRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  try {
    if (!snap.exists()) {
      const invited = !ownerAccount && (await checkHasAdminInvite(lowerEmail));
      const initialRole: UserRole = ownerAccount ? 'owner' : invited ? 'admin' : 'user';
      await setDoc(userRef, {
        uid: user.uid,
        ...mutableFields,
        role: initialRole,
        createdAt: serverTimestamp(),
      });
    } else {
      const existingRole = snap.data()?.role;
      if (ownerAccount && existingRole !== 'owner') {
        await updateDoc(userRef, { ...mutableFields, role: 'owner' });
      } else if (!ownerAccount && existingRole === 'user' && (await checkHasAdminInvite(lowerEmail))) {
        await updateDoc(userRef, { ...mutableFields, role: 'admin' });
      } else {
        await updateDoc(userRef, mutableFields);
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

export async function fetchCurrentUserRole(
  uid: string,
  email: string | null | undefined
): Promise<UserRole> {
  if (isOwnerEmail(email)) {
    return 'owner';
  }
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return 'user';
    const role = snap.data()?.role;
    if (role === 'owner' || role === 'admin') return role;
    return 'user';
  } catch {
    return 'user';
  }
}

export async function fetchIsCurrentUserAdmin(
  uid: string,
  email: string | null | undefined
): Promise<boolean> {
  const role = await fetchCurrentUserRole(uid, email);
  return role === 'owner' || role === 'admin';
}

export async function loadCloudProjects(uid: string): Promise<Project[]> {
  const projectsPath = 'projects';
  let projectDocs;
  try {
    const q = query(collection(db, projectsPath), where('ownerId', '==', uid));
    projectDocs = await getDocs(q);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, projectsPath);
  }

  const projects: Project[] = [];
  for (const pDoc of projectDocs.docs) {
    const data = pDoc.data();
    const projectId = pDoc.id;

    let panels: Panel[] = [];
    const panelsPath = `projects/${projectId}/panels`;
    try {
      const pSnap = await getDocs(
        query(collection(db, panelsPath), where('ownerId', '==', uid))
      );
      panels = pSnap.docs
        .map((d) => {
          const pd = d.data();
          return {
            ...(pd as unknown as Panel),
            id: d.id,
            projectId,
            createdAt:
              typeof pd.createdAt?.toDate === 'function'
                ? pd.createdAt.toDate().toISOString()
                : new Date().toISOString(),
            updatedAt:
              typeof pd.updatedAt?.toDate === 'function'
                ? pd.updatedAt.toDate().toISOString()
                : new Date().toISOString(),
          };
        })
        .sort((a, b) => a.order - b.order);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, panelsPath);
    }

    let characters: Character[] = [];
    const charsPath = `projects/${projectId}/characters`;
    try {
      const cSnap = await getDocs(
        query(collection(db, charsPath), where('ownerId', '==', uid))
      );
      characters = cSnap.docs
        .map((d) => {
          const cd = d.data();
          return {
            ...(cd as unknown as Character),
            id: d.id,
            projectId,
            createdAt:
              typeof cd.createdAt?.toDate === 'function'
                ? cd.createdAt.toDate().toISOString()
                : new Date().toISOString(),
            updatedAt:
              typeof cd.updatedAt?.toDate === 'function'
                ? cd.updatedAt.toDate().toISOString()
                : new Date().toISOString(),
          };
        })
        .sort((a, b) => a.order - b.order);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, charsPath);
    }

    projects.push({
      id: projectId,
      name: String(data.name || 'Untitled Project'),
      description: String(data.description || ''),
      category: String(data.category || 'General'),
      folderId: String(data.folderId || ''),
      tags: Array.isArray(data.tags) ? data.tags.slice(0, 10) : [],
      isFavorite: Boolean(data.isFavorite),
      isArchived: Boolean(data.isArchived),
      version: Number(data.version || 1),
      coverColor: String(data.coverColor || 'from-sky-500/20 to-slate-900'),
      panels,
      characters,
      versions: [],
      createdAt:
        typeof data.createdAt?.toDate === 'function'
          ? data.createdAt.toDate().toISOString()
          : new Date().toISOString(),
      updatedAt:
        typeof data.updatedAt?.toDate === 'function'
          ? data.updatedAt.toDate().toISOString()
          : new Date().toISOString(),
    });
  }

  return projects;
}

export async function saveProjectToCloud(uid: string, project: Project): Promise<void> {
  const projectId = cleanId(project.id);
  const projectPath = `projects/${projectId}`;
  const projectRef = doc(db, 'projects', projectId);

  const mutableProjectFields = {
    name: (project.name || '').trim().slice(0, 120) || 'Untitled',
    description: (project.description || '').slice(0, 500),
    category: (project.category || 'General').slice(0, 60),
    folderId: (project.folderId || '').slice(0, 128),
    tags: (project.tags || []).slice(0, 10).map((t) => String(t).slice(0, 40)),
    isFavorite: Boolean(project.isFavorite),
    isArchived: Boolean(project.isArchived),
    version: Math.max(1, Number(project.version || 1)),
    panelCount: project.panels.length,
    characterCount: project.characters.length,
    coverColor: (project.coverColor || '').slice(0, 40),
    updatedAt: serverTimestamp(),
  };

  let projectExists = false;
  try {
    const existingProjectSnap = await getDoc(projectRef);
    projectExists = existingProjectSnap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, projectPath);
  }

  try {
    if (!projectExists) {
      await setDoc(projectRef, {
        id: projectId,
        ownerId: uid,
        ...mutableProjectFields,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(projectRef, mutableProjectFields);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, projectPath);
  }

  // Fetch existing panel IDs to choose create vs update and prune deleted panels
  const panelsPath = `projects/${projectId}/panels`;
  const existingPanelIds = new Set<string>();
  try {
    const pSnap = await getDocs(
      query(collection(db, panelsPath), where('ownerId', '==', uid))
    );
    for (const d of pSnap.docs) {
      existingPanelIds.add(d.id);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, panelsPath);
  }

  const nextPanelIds = new Set<string>();
  for (const panel of project.panels) {
    const panelId = cleanId(panel.id);
    nextPanelIds.add(panelId);
    const panelPath = `projects/${projectId}/panels/${panelId}`;
    const panelRef = doc(db, panelsPath, panelId);

    const mutablePanelFields = {
      title: (panel.title || '').trim().slice(0, 120) || 'Panel',
      category: (panel.category || 'chat').slice(0, 48),
      skin: (panel.skin || 'imessage').slice(0, 64),
      order: Number(panel.order || 0),
      x: Number(panel.x || 0),
      y: Number(panel.y || 0),
      width: Math.min(1200, Math.max(200, Number(panel.width || 390))),
      locked: Boolean(panel.locked),
      hidden: Boolean(panel.hidden),
      appearance: panel.appearance === 'dark' ? 'dark' : 'light',
      payload: stripUndefinedDeep(panel.payload),
      style: stripUndefinedDeep(panel.style),
      updatedAt: serverTimestamp(),
    };

    try {
      if (!existingPanelIds.has(panelId)) {
        await setDoc(panelRef, {
          id: panelId,
          ownerId: uid,
          projectId,
          ...mutablePanelFields,
          createdAt: serverTimestamp(),
        });
      } else {
        await updateDoc(panelRef, mutablePanelFields);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, panelPath);
    }
  }

  for (const stalePanelId of existingPanelIds) {
    if (!nextPanelIds.has(stalePanelId)) {
      const stalePath = `${panelsPath}/${stalePanelId}`;
      try {
        await deleteDoc(doc(db, panelsPath, stalePanelId));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, stalePath);
      }
    }
  }

  // Fetch existing character IDs to choose create vs update and prune deleted characters
  const charsPath = `projects/${projectId}/characters`;
  const existingCharIds = new Set<string>();
  try {
    const cSnap = await getDocs(
      query(collection(db, charsPath), where('ownerId', '==', uid))
    );
    for (const d of cSnap.docs) {
      existingCharIds.add(d.id);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, charsPath);
  }

  const nextCharIds = new Set<string>();
  for (const char of project.characters) {
    const charId = cleanId(char.id);
    nextCharIds.add(charId);
    const charPath = `${charsPath}/${charId}`;
    const charRef = doc(db, charsPath, charId);

    const mutableCharFields = {
      name: (char.name || '').trim().slice(0, 80) || 'Character',
      nickname: (char.nickname || '').slice(0, 80),
      username: (char.username || '').slice(0, 64),
      platformUsernames: stripUndefinedDeep(char.platformUsernames || {}),
      displayName: (char.displayName || '').slice(0, 80),
      bio: (char.bio || '').slice(0, 300),
      avatarUrl: (char.avatarUrl || '').slice(0, 150000),
      coverUrl: (char.coverUrl || '').slice(0, 150000),
      status: (char.status || '').slice(0, 100),
      pronouns: (char.pronouns || '').slice(0, 40),
      colorTheme: (char.colorTheme || '').slice(0, 32),
      role: (char.role || '').slice(0, 60),
      verified: Boolean(char.verified),
      isPrivate: Boolean(char.isPrivate),
      isFavorite: Boolean(char.isFavorite),
      isArchived: Boolean(char.isArchived),
      order: Number(char.order || 0),
      tags: (char.tags || []).slice(0, 10).map((t) => String(t).slice(0, 40)),
      notes: (char.notes || '').slice(0, 1000),
      relationships: stripUndefinedDeep((char.relationships || []).slice(0, 30)),
      updatedAt: serverTimestamp(),
    };

    try {
      if (!existingCharIds.has(charId)) {
        await setDoc(charRef, {
          id: charId,
          ownerId: uid,
          projectId,
          ...mutableCharFields,
          createdAt: serverTimestamp(),
        });
      } else {
        await updateDoc(charRef, mutableCharFields);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, charPath);
    }
  }

  for (const staleCharId of existingCharIds) {
    if (!nextCharIds.has(staleCharId)) {
      const stalePath = `${charsPath}/${staleCharId}`;
      try {
        await deleteDoc(doc(db, charsPath, staleCharId));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, stalePath);
      }
    }
  }
}

export async function deleteProjectFromCloud(projectId: string): Promise<void> {
  const clean = cleanId(projectId);
  const path = `projects/${clean}`;
  try {
    await deleteDoc(doc(db, 'projects', clean));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveFolderToCloud(uid: string, folder: ProjectFolder): Promise<void> {
  const fid = cleanId(folder.id);
  const path = `users/${uid}/folders/${fid}`;
  const folderRef = doc(db, `users/${uid}/folders`, fid);

  const mutableFields = {
    name: (folder.name || '').trim().slice(0, 80) || 'Folder',
    ...(folder.parentId ? { parentId: folder.parentId.slice(0, 128) } : {}),
    color: (folder.color || '#38BDF8').slice(0, 32),
    pinned: Boolean(folder.pinned),
    updatedAt: serverTimestamp(),
  };

  let snap;
  try {
    snap = await getDoc(folderRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  try {
    if (!snap.exists()) {
      await setDoc(folderRef, {
        id: fid,
        ownerId: uid,
        ...mutableFields,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(folderRef, mutableFields);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveAssetToCloud(uid: string, asset: MediaAsset): Promise<void> {
  const aid = cleanId(asset.id);
  const path = `users/${uid}/assets/${aid}`;
  const assetRef = doc(db, `users/${uid}/assets`, aid);

  let snap;
  try {
    snap = await getDoc(assetRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  try {
    if (!snap.exists()) {
      await setDoc(assetRef, {
        id: aid,
        ownerId: uid,
        name: (asset.name || '').trim().slice(0, 120) || 'Asset',
        kind: asset.kind,
        mimeType: (asset.mimeType || 'image/png').slice(0, 100),
        url: (asset.url || 'about:blank').slice(0, 250000),
        folder: (asset.folder || 'Uploads').slice(0, 80),
        tags: (asset.tags || []).slice(0, 10).map((t) => String(t).slice(0, 40)),
        isFavorite: Boolean(asset.isFavorite),
        sizeBytes: Math.max(0, Number(asset.sizeBytes || 0)),
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(assetRef, {
        name: (asset.name || '').trim().slice(0, 120) || 'Asset',
        folder: (asset.folder || 'Uploads').slice(0, 80),
        tags: (asset.tags || []).slice(0, 10).map((t) => String(t).slice(0, 40)),
        isFavorite: Boolean(asset.isFavorite),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function createSupportTicket(input: {
  userId: string;
  userEmail: string;
  userName: string;
  category: SupportTicketCategory;
  subject: string;
  message: string;
}): Promise<string> {
  const ticketId = cleanId(`tkt_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`);
  const path = `support_tickets/${ticketId}`;
  try {
    await setDoc(doc(db, 'support_tickets', ticketId), {
      id: ticketId,
      userId: input.userId,
      userEmail: input.userEmail.trim().slice(0, 200),
      userName: (input.userName.trim() || 'AU Creator').slice(0, 100),
      category: input.category,
      subject: input.subject.trim().slice(0, 140),
      message: input.message.trim().slice(0, 2000),
      status: 'open',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ticketId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

function mapSupportTicket(id: string, data: Record<string, unknown>): SupportTicketRecord {
  const cat = data.category;
  const status = data.status;
  return {
    id,
    userId: String(data.userId || ''),
    userEmail: String(data.userEmail || ''),
    userName: String(data.userName || 'Creator'),
    category:
      cat === 'bug' || cat === 'feature' || cat === 'account' || cat === 'general'
        ? cat
        : 'general',
    subject: String(data.subject || ''),
    message: String(data.message || ''),
    status: status === 'in_progress' || status === 'resolved' ? status : 'open',
    adminReply: typeof data.adminReply === 'string' ? data.adminReply : undefined,
    repliedBy: typeof data.repliedBy === 'string' ? data.repliedBy : undefined,
    createdAt: toIso(data.createdAt),
    updatedAt: toIso(data.updatedAt),
  };
}

export async function listMySupportTickets(uid: string): Promise<SupportTicketRecord[]> {
  const path = 'support_tickets';
  try {
    const snap = await getDocs(
      query(collection(db, path), where('userId', '==', uid))
    );
    return snap.docs
      .map((d) => mapSupportTicket(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function listAllSupportTickets(): Promise<SupportTicketRecord[]> {
  const path = 'support_tickets';
  try {
    const snap = await getDocs(collection(db, path));
    return snap.docs
      .map((d) => mapSupportTicket(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateSupportTicketAdmin(
  ticketId: string,
  patch: {
    status: SupportTicketStatus;
    adminReply?: string;
    repliedBy?: string;
  }
): Promise<void> {
  const clean = cleanId(ticketId);
  const path = `support_tickets/${clean}`;
  try {
    const updatePayload: Record<string, unknown> = {
      status: patch.status,
      updatedAt: serverTimestamp(),
    };
    if (patch.adminReply !== undefined) {
      updatePayload.adminReply = patch.adminReply.trim().slice(0, 2000);
    }
    if (patch.repliedBy !== undefined) {
      updatePayload.repliedBy = patch.repliedBy.trim().slice(0, 100);
    }
    await updateDoc(doc(db, 'support_tickets', clean), updatePayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteSupportTicket(ticketId: string): Promise<void> {
  const clean = cleanId(ticketId);
  const path = `support_tickets/${clean}`;
  try {
    await deleteDoc(doc(db, 'support_tickets', clean));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function listAllUsersAdmin(): Promise<AdminUserRecord[]> {
  const path = 'users';
  try {
    const snap = await getDocs(collection(db, path));
    return snap.docs
      .map((d) => {
        const data = d.data();
        const email = String(data.email || '');
        const rawRole = data.role;
        const role: UserRole = isOwnerEmail(email)
          ? 'owner'
          : rawRole === 'owner' || rawRole === 'admin'
            ? rawRole
            : 'user';
        return {
          uid: String(data.uid || d.id),
          displayName: String(data.displayName || 'AU Creator'),
          email,
          photoURL: typeof data.photoURL === 'string' ? data.photoURL : undefined,
          role,
          createdAt: toIso(data.createdAt),
          updatedAt: toIso(data.updatedAt),
        };
      })
      .sort((a, b) => {
        const rank = (r: UserRole) => (r === 'owner' ? 0 : r === 'admin' ? 1 : 2);
        const diff = rank(a.role) - rank(b.role);
        if (diff !== 0) return diff;
        return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
      });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateUserRoleAdmin(uid: string, role: 'user' | 'admin'): Promise<void> {
  const clean = cleanId(uid);
  const path = `users/${clean}`;
  try {
    await updateDoc(doc(db, 'users', clean), {
      role,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function listAdminInvites(): Promise<AdminInviteRecord[]> {
  const path = 'admin_invites';
  try {
    const snap = await getDocs(collection(db, path));
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          email: String(data.email || d.id),
          invitedBy: String(data.invitedBy || 'arce'),
          role: 'admin' as const,
          createdAt: toIso(data.createdAt),
        };
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addOrPromoteAdminByEmail(input: {
  email: string;
  invitedBy: string;
}): Promise<{ status: 'promoted' | 'invited' | 'already_owner' }> {
  const cleanEmail = input.email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    throw new Error('Please enter a valid email address.');
  }
  if (isOwnerEmail(cleanEmail)) {
    return { status: 'already_owner' };
  }

  // Record invite in admin_invites so the user retains/gains admin role automatically
  const invitePath = `admin_invites/${cleanEmail}`;
  try {
    await setDoc(doc(db, 'admin_invites', cleanEmail), {
      email: cleanEmail,
      invitedBy: (input.invitedBy.trim() || 'arce').slice(0, 100),
      role: 'admin',
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, invitePath);
  }

  // Also promote immediately if the user already has a profile in /users
  try {
    const existingUsers = await listAllUsersAdmin();
    const matched = existingUsers.find((u) => u.email.trim().toLowerCase() === cleanEmail);
    if (matched && matched.role === 'user') {
      await updateUserRoleAdmin(matched.uid, 'admin');
      return { status: 'promoted' };
    }
  } catch {
    // Invite is already saved even if user promotion check fails
  }

  return { status: 'invited' };
}

export async function removeAdminInvite(email: string): Promise<void> {
  const cleanEmail = email.trim().toLowerCase();
  const path = `admin_invites/${cleanEmail}`;
  try {
    await deleteDoc(doc(db, 'admin_invites', cleanEmail));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function listAllProjectsAdmin(): Promise<AdminProjectSummary[]> {
  const path = 'projects';
  try {
    const snap = await getDocs(collection(db, path));
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ownerId: String(data.ownerId || ''),
          name: String(data.name || 'Untitled Project'),
          category: String(data.category || 'General'),
          panelCount: Number(data.panelCount || 0),
          characterCount: Number(data.characterCount || 0),
          version: Number(data.version || 1),
          isArchived: Boolean(data.isArchived),
          updatedAt: toIso(data.updatedAt),
        };
      })
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function listAnnouncements(): Promise<AnnouncementRecord[]> {
  const path = 'announcements';
  try {
    const snap = await getDocs(collection(db, path));
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          title: String(data.title || ''),
          body: String(data.body || ''),
          authorName: String(data.authorName || 'arce'),
          createdAt: toIso(data.createdAt),
        };
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function publishAnnouncement(input: {
  title: string;
  body: string;
  authorName: string;
}): Promise<string> {
  const announcementId = cleanId(`ann_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`);
  const path = `announcements/${announcementId}`;
  try {
    await setDoc(doc(db, 'announcements', announcementId), {
      id: announcementId,
      title: input.title.trim().slice(0, 120),
      body: input.body.trim().slice(0, 600),
      authorName: (input.authorName.trim() || 'arce').slice(0, 80),
      createdAt: serverTimestamp(),
    });
    return announcementId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteAnnouncement(announcementId: string): Promise<void> {
  const clean = cleanId(announcementId);
  const path = `announcements/${clean}`;
  try {
    await deleteDoc(doc(db, 'announcements', clean));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function publishProjectOnline(input: {
  project: Project;
  authorId: string;
  authorName: string;
  authorRole: UserRole;
  authorPhotoUrl?: string | null;
  title: string;
  synopsis: string;
  category: string;
  tags: string[];
}): Promise<string> {
  const visiblePanels = input.project.panels
    .filter((p) => !p.hidden)
    .sort((a, b) => a.order - b.order);

  if (visiblePanels.length === 0) {
    throw new Error('Your project needs at least 1 visible panel before publishing online.');
  }

  const panelsJson = JSON.stringify(stripUndefinedDeep(visiblePanels));
  const charactersJson = JSON.stringify(stripUndefinedDeep(input.project.characters));

  if (panelsJson.length > 740000 || charactersJson.length > 145000) {
    throw new Error(
      'This project exceeds the online publishing size limit. Try compressing or removing extra large inline photos.'
    );
  }

  const publishId = cleanId(`au_${input.authorId.slice(0, 8)}_${input.project.id}`);
  const path = `published_aus/${publishId}`;
  const docRef = doc(db, 'published_aus', publishId);

  let existingSnap;
  try {
    existingSnap = await getDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  const mutableFields = {
    authorName: (input.authorName.trim() || 'AU Creator').slice(0, 100),
    authorRole: input.authorRole,
    ...(input.authorPhotoUrl ? { authorPhotoUrl: input.authorPhotoUrl.slice(0, 1000) } : {}),
    title: (input.title.trim() || input.project.name || 'Untitled AU').slice(0, 140),
    synopsis: input.synopsis.trim().slice(0, 800),
    category: (input.category.trim() || 'General AU').slice(0, 60),
    tags: input.tags.slice(0, 10).map((t) => String(t).trim().slice(0, 40)).filter(Boolean),
    coverColor: (input.project.coverColor || 'from-sky-500/25 to-slate-950').slice(0, 80),
    panelCount: visiblePanels.length,
    characterCount: input.project.characters.length,
    panelsJson,
    charactersJson,
    updatedAt: serverTimestamp(),
  };

  try {
    if (!existingSnap.exists()) {
      await setDoc(docRef, {
        id: publishId,
        projectId: cleanId(input.project.id),
        authorId: input.authorId,
        ...mutableFields,
        featured: false,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(docRef, mutableFields);
    }
    return publishId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function listPublishedAus(): Promise<PublishedAuRecord[]> {
  const path = 'published_aus';
  try {
    const snap = await getDocs(collection(db, path));
    return snap.docs
      .map((d) => {
        const data = d.data();
        let panels: Panel[] = [];
        let characters: Character[] = [];
        try {
          panels = JSON.parse(String(data.panelsJson || '[]')) as Panel[];
          characters = JSON.parse(String(data.charactersJson || '[]')) as Character[];
        } catch {
          panels = [];
          characters = [];
        }
        const rawRole = data.authorRole;
        const authorRole: UserRole =
          rawRole === 'owner' || rawRole === 'admin' ? rawRole : 'user';
        return {
          id: d.id,
          projectId: String(data.projectId || ''),
          authorId: String(data.authorId || ''),
          authorName: String(data.authorName || 'AU Creator'),
          authorRole,
          authorPhotoUrl:
            typeof data.authorPhotoUrl === 'string' ? data.authorPhotoUrl : undefined,
          title: String(data.title || 'Untitled AU'),
          synopsis: String(data.synopsis || ''),
          category: String(data.category || 'General AU'),
          tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
          coverColor: String(data.coverColor || 'from-sky-500/25 to-slate-950'),
          panelCount: Number(data.panelCount || panels.length || 0),
          characterCount: Number(data.characterCount || characters.length || 0),
          panels,
          characters,
          featured: Boolean(data.featured),
          createdAt: toIso(data.createdAt),
          updatedAt: toIso(data.updatedAt),
        };
      })
      .sort((a, b) => {
        if (a.featured !== b.featured) return a.featured ? -1 : 1;
        return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
      });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function togglePublishedAuFeatured(publishId: string, featured: boolean): Promise<void> {
  const clean = cleanId(publishId);
  const path = `published_aus/${clean}`;
  try {
    await updateDoc(doc(db, 'published_aus', clean), {
      featured,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deletePublishedAu(publishId: string): Promise<void> {
  const clean = cleanId(publishId);
  const path = `published_aus/${clean}`;
  try {
    await deleteDoc(doc(db, 'published_aus', clean));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchPublishedAuLikes(
  publishId: string,
  currentUid: string
): Promise<{ count: number; likedByMe: boolean }> {
  const clean = cleanId(publishId);
  const path = `published_aus/${clean}/likes`;
  try {
    const snap = await getDocs(collection(db, path));
    return {
      count: snap.size,
      likedByMe: snap.docs.some((d) => d.id === currentUid),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function togglePublishedAuLike(
  publishId: string,
  currentUid: string,
  currentlyLiked: boolean
): Promise<boolean> {
  const clean = cleanId(publishId);
  const likeRef = doc(db, `published_aus/${clean}/likes`, currentUid);
  const path = `published_aus/${clean}/likes/${currentUid}`;
  try {
    if (currentlyLiked) {
      await deleteDoc(likeRef);
      return false;
    } else {
      await setDoc(likeRef, {
        userId: currentUid,
        createdAt: serverTimestamp(),
      });
      return true;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function listPublishedAuComments(
  publishId: string
): Promise<PublishedAuCommentRecord[]> {
  const clean = cleanId(publishId);
  const path = `published_aus/${clean}/comments`;
  try {
    const snap = await getDocs(collection(db, path));
    return snap.docs
      .map((d) => {
        const data = d.data();
        const rawRole = data.authorRole;
        const authorRole: UserRole =
          rawRole === 'owner' || rawRole === 'admin' ? rawRole : 'user';
        return {
          id: d.id,
          authorId: String(data.authorId || ''),
          authorName: String(data.authorName || 'Creator'),
          authorRole,
          text: String(data.text || ''),
          createdAt: toIso(data.createdAt),
        };
      })
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addPublishedAuComment(
  publishId: string,
  input: {
    authorId: string;
    authorName: string;
    authorRole: UserRole;
    text: string;
  }
): Promise<string> {
  const clean = cleanId(publishId);
  const commentId = cleanId(`cmt_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`);
  const path = `published_aus/${clean}/comments/${commentId}`;
  try {
    await setDoc(doc(db, `published_aus/${clean}/comments`, commentId), {
      id: commentId,
      authorId: input.authorId,
      authorName: (input.authorName.trim() || 'Creator').slice(0, 100),
      authorRole: input.authorRole,
      text: input.text.trim().slice(0, 600),
      createdAt: serverTimestamp(),
    });
    return commentId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deletePublishedAuComment(
  publishId: string,
  commentId: string
): Promise<void> {
  const cleanPub = cleanId(publishId);
  const cleanCmt = cleanId(commentId);
  const path = `published_aus/${cleanPub}/comments/${cleanCmt}`;
  try {
    await deleteDoc(doc(db, `published_aus/${cleanPub}/comments`, cleanCmt));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
