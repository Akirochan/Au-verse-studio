import { Character, MediaAsset, Panel, Project, ProjectFolder } from '../types/studio';
import { createDefaultPayload, createDefaultStyle } from './templateCatalog';

function svgAvatar(initials: string, bgA: string, bgB: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${bgA}"/><stop offset="100%" stop-color="${bgB}"/></linearGradient></defs><rect width="160" height="160" fill="url(#g)"/><text x="80" y="92" font-family="system-ui,sans-serif" font-size="52" font-weight="700" fill="#ffffff" text-anchor="middle">${initials}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

const now = new Date().toISOString();

export const SEED_FOLDERS: ProjectFolder[] = [
  {
    id: 'folder_campus',
    name: 'Campus Romance AUs',
    color: '#38BDF8',
    pinned: true,
    createdAt: now,
    updatedAt: now,
  },
  {
    id: 'folder_thriller',
    name: 'Mystery & Late Night',
    color: '#818CF8',
    pinned: false,
    createdAt: now,
    updatedAt: now,
  },
];

export const SEED_CHARACTERS_1: Character[] = [
  {
    id: 'char_ariana',
    projectId: 'proj_finals_week',
    name: 'Ariana',
    nickname: 'Ari',
    username: 'ari.jpg',
    displayName: 'Ariana',
    bio: 'architecture sophomore · iced coffee addict',
    avatarUrl: svgAvatar('AR', '#0EA5E9', '#1E3A8A'),
    coverUrl: '',
    status: 'studying for finals',
    pronouns: 'she/her',
    colorTheme: '#38BDF8',
    role: 'Protagonist',
    verified: false,
    isPrivate: true,
    isFavorite: true,
    isArchived: false,
    order: 0,
    tags: ['POV', 'Priv Acc'],
    notes: 'Tends to overthink when Keonho sends short replies.',
    relationships: [
      { targetCharacterId: 'char_keonho', type: 'Close Friends', label: 'Mutual pining' },
    ],
    createdAt: now,
    updatedAt: now,
  },
  {
    id: 'char_keonho',
    projectId: 'proj_finals_week',
    name: 'Keonho',
    nickname: 'Keon',
    username: 'keonho.k',
    displayName: 'Keonho',
    bio: 'med bio · always tired',
    avatarUrl: svgAvatar('KH', '#1E293B', '#0F172A'),
    coverUrl: '',
    status: 'do not disturb',
    pronouns: 'he/him',
    colorTheme: '#64748B',
    role: 'Love Interest',
    verified: false,
    isPrivate: false,
    isFavorite: true,
    isArchived: false,
    order: 1,
    tags: ['Quiet', 'Med'],
    notes: 'Going through family pressure during finals week.',
    relationships: [
      { targetCharacterId: 'char_ariana', type: 'Close Friends', label: 'Always answers her' },
    ],
    createdAt: now,
    updatedAt: now,
  },
  {
    id: 'char_martin',
    projectId: 'proj_finals_week',
    name: 'Martin',
    nickname: 'Marty',
    username: 'marty_v',
    displayName: 'Martin',
    bio: 'varsity & chaos',
    avatarUrl: svgAvatar('MT', '#6366F1', '#312E81'),
    coverUrl: '',
    status: 'online',
    pronouns: 'he/him',
    colorTheme: '#818CF8',
    role: 'Best Friend',
    verified: false,
    isPrivate: false,
    isFavorite: false,
    isArchived: false,
    order: 2,
    tags: ['GC'],
    notes: 'Comic relief in the group chat.',
    relationships: [],
    createdAt: now,
    updatedAt: now,
  },
  {
    id: 'char_james',
    projectId: 'proj_finals_week',
    name: 'James',
    nickname: 'Jay',
    username: 'james.c',
    displayName: 'James',
    bio: 'coffee first',
    avatarUrl: svgAvatar('JM', '#0284C7', '#0C4A6E'),
    coverUrl: '',
    status: 'at cafe',
    pronouns: 'he/him',
    colorTheme: '#0EA5E9',
    role: 'Friend',
    verified: false,
    isPrivate: false,
    isFavorite: false,
    isArchived: false,
    order: 3,
    tags: ['GC'],
    notes: '',
    relationships: [],
    createdAt: now,
    updatedAt: now,
  },
  {
    id: 'char_seonghyeon',
    projectId: 'proj_finals_week',
    name: 'Seonghyeon',
    nickname: 'Hyeon',
    username: 'hyeon_s',
    displayName: 'Seonghyeon',
    bio: 'music & late shifts',
    avatarUrl: svgAvatar('SH', '#334155', '#020617'),
    coverUrl: '',
    status: 'listening',
    pronouns: 'he/him',
    colorTheme: '#94A3B8',
    role: 'Friend',
    verified: false,
    isPrivate: false,
    isFavorite: false,
    isArchived: false,
    order: 4,
    tags: ['GC'],
    notes: '',
    relationships: [],
    createdAt: now,
    updatedAt: now,
  },
];

const panel1Payload = createDefaultPayload('char_ariana', 'char_keonho');
panel1Payload.messages = [
  { id: 'p1m1', senderId: 'char_ariana', text: 'GOOD MORNING! ☀️', type: 'text' },
  { id: 'p1m2', senderId: 'char_keonho', text: 'morning.', type: 'text' },
  { id: 'p1m3', senderId: 'char_ariana', text: 'everything okay?', type: 'text' },
  { id: 'p1m4', senderId: 'char_keonho', text: 'yeah. just tired.', type: 'text' },
  { id: 'p1m5', senderId: 'char_ariana', text: '...', type: 'text' },
  { id: 'p1m6', senderId: 'char_keonho', text: 'im fine. really.', type: 'text' },
  { id: 'p1m7', senderId: 'char_ariana', text: 'hmm... okay', type: 'text', status: 'read' },
];

const panel2Payload = createDefaultPayload('char_ariana', 'char_keonho');
panel2Payload.postAuthorId = 'char_ariana';
panel2Payload.postText = 'is he really that tired to leave me on read? for a couple of hours?';
panel2Payload.postTimestamp = '12:39 PM';
panel2Payload.postDate = '8/21/26';
panel2Payload.postViews = '0 Views';
panel2Payload.postRepliesCount = '2';
panel2Payload.postLikes = '';
panel2Payload.postReposts = '';
panel2Payload.postIsLiked = true;
panel2Payload.postReplies = [
  {
    id: 'p2r1',
    authorId: 'char_ariana',
    text: 'why is he like this?',
    timestamp: '1m',
    likes: '',
    reposts: '',
    replies: '',
  },
  {
    id: 'p2r2',
    authorId: 'char_ariana',
    text: 'im not used to those kind of replies, tipid masyado',
    timestamp: '1m',
    likes: '',
    reposts: '',
    replies: '',
  },
  {
    id: 'p2r3',
    authorId: 'char_ariana',
    text: 'whatever, i might be just overthinking it',
    timestamp: 'now',
    likes: '',
    reposts: '',
    replies: '',
  },
];

const panel3Payload = createDefaultPayload('char_ariana', 'char_keonho');
panel3Payload.threadType = 'group';
panel3Payload.groupName = 'WWII';
panel3Payload.messages = [
  { id: 'p3m1', senderId: 'char_james', text: 'coffee?', type: 'text' },
  {
    id: 'p3m2',
    senderId: 'char_seonghyeon',
    text: "hshshs gatas lang raw gusto n'yang si keonho",
    type: 'text',
  },
  { id: 'p3m3', senderId: 'char_martin', text: 'lala mo tol', type: 'text' },
  { id: 'p3m4', senderId: 'char_ariana', text: 'tara keon', type: 'text' },
  { id: 'p3m5', senderId: 'char_keonho', text: 'pass muna.', type: 'text' },
  { id: 'p3m6', senderId: 'char_keonho', text: 'im tired.', type: 'text' },
  { id: 'p3m7', senderId: 'char_ariana', text: 'lagi ka nalang pass 😒', type: 'text' },
  { id: 'p3m8', senderId: 'char_keonho', text: 'next time.', type: 'text', reaction: '👍' },
  { id: 'p3m9', senderId: 'char_ariana', text: 'okay...', type: 'text', status: 'read' },
];

const panel4Payload = createDefaultPayload('char_ariana', 'char_keonho');
panel4Payload.messages = [
  { id: 'p4m1', senderId: 'char_ariana', text: 'did i do something? ...', type: 'text' },
  { id: 'p4m2', senderId: 'char_keonho', text: 'no. never.', type: 'text' },
  { id: 'p4m3', senderId: 'char_ariana', text: "then why're you like this?", type: 'text' },
  { id: 'p4m4', senderId: 'char_keonho', text: 'wdym like this?', type: 'text' },
  { id: 'p4m5', senderId: 'char_keonho', text: 'im fine ari.', type: 'text' },
  { id: 'p4m6', senderId: 'char_keonho', text: "it's just", type: 'text' },
];
const panel4Style = createDefaultStyle();
panel4Style.typingCharacterId = 'char_keonho';

const panel5Payload = createDefaultPayload('char_ariana', 'char_keonho');
panel5Payload.noteTitle = 'Chapter 01 · Scene Note';
panel5Payload.noteBody =
  'At 11:42 PM, Ariana closed her laptop in the quiet corner of the third-floor library. Her phone screen lit up with one last notification she never expected.';

export const SEED_PANELS_1: Panel[] = [
  {
    id: 'panel_morning_chat',
    projectId: 'proj_finals_week',
    title: '01 · Morning Check-in',
    category: 'chat',
    skin: 'imessage',
    order: 0,
    x: 60,
    y: 60,
    width: 380,
    locked: false,
    hidden: false,
    appearance: 'light',
    payload: panel1Payload,
    style: createDefaultStyle(),
    createdAt: now,
    updatedAt: now,
  },
  {
    id: 'panel_ari_priv',
    projectId: 'proj_finals_week',
    title: '02 · Priv Account Spiral',
    category: 'post',
    skin: 'x-post',
    order: 1,
    x: 490,
    y: 60,
    width: 410,
    locked: false,
    hidden: false,
    appearance: 'light',
    payload: panel2Payload,
    style: createDefaultStyle(),
    createdAt: now,
    updatedAt: now,
  },
  {
    id: 'panel_wwii_gc',
    projectId: 'proj_finals_week',
    title: '03 · WWII Group Chat',
    category: 'chat',
    skin: 'imessage',
    order: 2,
    x: 950,
    y: 60,
    width: 380,
    locked: false,
    hidden: false,
    appearance: 'light',
    payload: panel3Payload,
    style: createDefaultStyle(),
    createdAt: now,
    updatedAt: now,
  },
  {
    id: 'panel_late_confrontation',
    projectId: 'proj_finals_week',
    title: '04 · Late Night Typing',
    category: 'chat',
    skin: 'imessage',
    order: 3,
    x: 60,
    y: 660,
    width: 380,
    locked: false,
    hidden: false,
    appearance: 'light',
    payload: panel4Payload,
    style: panel4Style,
    createdAt: now,
    updatedAt: now,
  },
  {
    id: 'panel_lockscreen_teaser',
    projectId: 'proj_finals_week',
    title: '05 · Lockscreen Cliffhanger',
    category: 'lockscreen',
    skin: 'ios-lockscreen',
    order: 4,
    x: 490,
    y: 660,
    width: 370,
    locked: false,
    hidden: false,
    appearance: 'dark',
    payload: panel5Payload,
    style: createDefaultStyle(),
    createdAt: now,
    updatedAt: now,
  },
];

const proj2Chars: Character[] = [
  {
    id: 'char_jules',
    projectId: 'proj_midnight_call',
    name: 'Jules',
    nickname: 'Jules',
    username: 'jules.fm',
    displayName: 'Jules',
    bio: 'late night radio host',
    avatarUrl: svgAvatar('JL', '#0EA5E9', '#0369A1'),
    coverUrl: '',
    status: 'on air',
    pronouns: 'he/him',
    colorTheme: '#38BDF8',
    role: 'Lead',
    verified: true,
    isPrivate: false,
    isFavorite: true,
    isArchived: false,
    order: 0,
    tags: ['Radio', 'Night'],
    notes: '',
    relationships: [],
    createdAt: now,
    updatedAt: now,
  },
  {
    id: 'char_mira',
    projectId: 'proj_midnight_call',
    name: 'Mira',
    nickname: 'Mira',
    username: 'mira.wav',
    displayName: 'Mira',
    bio: 'sound engineer',
    avatarUrl: svgAvatar('MR', '#6366F1', '#1E1B4B'),
    coverUrl: '',
    status: 'studio B',
    pronouns: 'she/her',
    colorTheme: '#818CF8',
    role: 'Co-Lead',
    verified: false,
    isPrivate: false,
    isFavorite: true,
    isArchived: false,
    order: 1,
    tags: ['Studio'],
    notes: '',
    relationships: [],
    createdAt: now,
    updatedAt: now,
  },
];

const proj2PanelPayload = createDefaultPayload('char_mira', 'char_jules');
proj2PanelPayload.messages = [
  { id: 'm1', senderId: 'char_jules', text: 'are you still awake?', type: 'text' },
  { id: 'm2', senderId: 'char_mira', text: 'unfortunately. why', type: 'text', status: 'seen' },
];
const proj2PanelStyle = createDefaultStyle();
proj2PanelStyle.designVariant = 'ios-glass';
proj2PanelStyle.showStatusBar = true;

export const SEED_PROJECTS: Project[] = [
  {
    id: 'proj_finals_week',
    name: 'Finals Week · Ep 01',
    description: 'Campus slow-burn AU featuring iMessage direct/group threads, X priv account spirals, and lockscreen cliffhangers.',
    category: 'Campus Romance',
    folderId: 'folder_campus',
    tags: ['Angst', 'Slow Burn', 'iMessage', 'Priv Acc'],
    isFavorite: true,
    isArchived: false,
    version: 3,
    coverColor: 'from-sky-500/25 via-blue-900/30 to-slate-900',
    panels: SEED_PANELS_1,
    characters: SEED_CHARACTERS_1,
    versions: [
      {
        id: 'ver_seed_1',
        projectId: 'proj_finals_week',
        versionNumber: 1,
        note: 'Initial episode 01 draft with morning chat and X thread',
        panelCount: 5,
        panels: SEED_PANELS_1,
        characters: SEED_CHARACTERS_1,
        createdAt: now,
      },
    ],
    createdAt: now,
    updatedAt: now,
  },
  {
    id: 'proj_midnight_call',
    name: '3AM Frequency',
    description: 'Two-person midnight radio AU with iOS Glass chat, FaceTime call screens, and Spotify track cards.',
    category: 'Slice of Life',
    folderId: 'folder_thriller',
    tags: ['Late Night', 'Radio', 'iOS Glass'],
    isFavorite: false,
    isArchived: false,
    version: 1,
    coverColor: 'from-indigo-500/25 via-slate-800/40 to-slate-950',
    panels: [
      {
        id: 'panel_late_night_1',
        projectId: 'proj_midnight_call',
        title: '01 · Late Night Check',
        category: 'chat',
        skin: 'imessage-glass',
        order: 0,
        x: 80,
        y: 80,
        width: 380,
        locked: false,
        hidden: false,
        appearance: 'dark',
        payload: proj2PanelPayload,
        style: proj2PanelStyle,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'panel_midnight_spotify',
        projectId: 'proj_midnight_call',
        title: '02 · On Air Track',
        category: 'browser-media',
        skin: 'spotify',
        order: 1,
        x: 520,
        y: 80,
        width: 370,
        locked: false,
        hidden: false,
        appearance: 'dark',
        payload: createDefaultPayload('char_mira', 'char_jules'),
        style: createDefaultStyle(),
        createdAt: now,
        updatedAt: now,
      },
    ],
    characters: proj2Chars,
    versions: [],
    createdAt: now,
    updatedAt: now,
  },
];

export const SEED_ASSETS: MediaAsset[] = [
  {
    id: 'asset_grad_navy',
    name: 'Midnight Navy Wallpaper',
    kind: 'wallpaper',
    mimeType: 'image/svg+xml',
    url: `data:image/svg+xml;utf8,${encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="1000"><defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#0B132B"/><stop offset="50%" stop-color="#1C2541"/><stop offset="100%" stop-color="#3A506B"/></linearGradient></defs><rect width="600" height="1000" fill="url(#bg)"/></svg>'
    )}`,
    folder: 'Wallpapers',
    tags: ['navy', 'dark', 'glass'],
    isFavorite: true,
    sizeBytes: 512,
    createdAt: now,
  },
  {
    id: 'asset_grad_sky',
    name: 'Soft Sky Mist Wallpaper',
    kind: 'wallpaper',
    mimeType: 'image/svg+xml',
    url: `data:image/svg+xml;utf8,${encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="1000"><defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#E0F2FE"/><stop offset="55%" stop-color="#BAE6FD"/><stop offset="100%" stop-color="#F8FAFC"/></linearGradient></defs><rect width="600" height="1000" fill="url(#bg)"/></svg>'
    )}`,
    folder: 'Wallpapers',
    tags: ['sky', 'light', 'soft'],
    isFavorite: false,
    sizeBytes: 512,
    createdAt: now,
  },
];

export const FIXED_SEED_PROJECT_IDS = new Set(SEED_PROJECTS.map((p) => p.id));

export function cleanUserScope(userUid: string): string {
  const cleaned = userUid.replace(/[^a-zA-Z0-9]/g, '').slice(0, 12);
  return cleaned || 'user';
}

function makeUniqueId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function deriveScopedId(
  originalId: string,
  prefix: string,
  scope: string,
  index: number
): string {
  const safeOrig = originalId.replace(/[^a-zA-Z0-9_-]/g, '_');
  const alreadyScoped = `${prefix}_${scope}_`;
  if (safeOrig.startsWith(alreadyScoped)) return safeOrig.slice(0, 120);
  const stripped = safeOrig.replace(/^(proj|char|panel|ver)_/, '');
  const candidate = `${prefix}_${scope}_${stripped || index}`;
  return candidate.slice(0, 120);
}

function remapPanelCharacterRefs(
  panel: Panel,
  charMap: Map<string, string>,
  nextProjectId: string,
  nextPanelId: string
): Panel {
  const mapChar = (id: string | undefined): string => {
    if (!id) return '';
    return charMap.get(id) ?? id;
  };
  const payload = {
    ...panel.payload,
    povCharacterId: mapChar(panel.payload.povCharacterId),
    headerCharacterId: mapChar(panel.payload.headerCharacterId),
    postAuthorId: mapChar(panel.payload.postAuthorId),
    ...(panel.payload.xRepostedByCharacterId
      ? { xRepostedByCharacterId: mapChar(panel.payload.xRepostedByCharacterId) }
      : {}),
    ...(panel.payload.xQuoteOriginalCharacterId
      ? { xQuoteOriginalCharacterId: mapChar(panel.payload.xQuoteOriginalCharacterId) }
      : {}),
    profileCharacterId: mapChar(panel.payload.profileCharacterId),
    storyCharacterId: mapChar(panel.payload.storyCharacterId),
    callCharacterId: mapChar(panel.payload.callCharacterId),
    messages: (panel.payload.messages || []).map((m) => ({
      ...m,
      senderId: mapChar(m.senderId),
    })),
    postReplies: (panel.payload.postReplies || []).map((r) => ({
      ...r,
      authorId: mapChar(r.authorId),
    })),
    ...(panel.payload.igInstantReactions
      ? {
          igInstantReactions: panel.payload.igInstantReactions.map((r) => ({
            ...r,
            characterId: mapChar(r.characterId),
          })),
        }
      : {}),
    ...(panel.payload.noteEntries
      ? {
          noteEntries: panel.payload.noteEntries.map((ne) => ({
            ...ne,
            ...(ne.characterId ? { characterId: mapChar(ne.characterId) } : {}),
          })),
        }
      : {}),
    inboxItems: (panel.payload.inboxItems || []).map((item) => ({
      ...item,
      characterId: mapChar(item.characterId),
    })),
  };

  const style = {
    ...panel.style,
    typingCharacterId: mapChar(panel.style.typingCharacterId),
    ...(panel.style.notificationBanner
      ? {
          notificationBanner: {
            ...panel.style.notificationBanner,
            ...(panel.style.notificationBanner.characterId
              ? { characterId: mapChar(panel.style.notificationBanner.characterId) }
              : {}),
          },
        }
      : {}),
  };

  return {
    ...panel,
    id: nextPanelId,
    projectId: nextProjectId,
    payload,
    style,
  };
}

export function remapProjectWithUniqueIds(
  source: Project,
  opts: { mode: 'scope' | 'unique'; scope?: string; nameOverride?: string; touchTimestamps?: boolean }
): Project {
  const cloned: Project = JSON.parse(JSON.stringify(source));
  const nowIso = new Date().toISOString();
  const scope = opts.scope ? cleanUserScope(opts.scope) : 'copy';

  const nextProjectId =
    opts.mode === 'scope'
      ? deriveScopedId(cloned.id, 'proj', scope, 0)
      : makeUniqueId('proj');

  const charIdMap = new Map<string, string>();
  cloned.characters.forEach((c, idx) => {
    const nextCharId =
      opts.mode === 'scope'
        ? deriveScopedId(c.id, 'char', scope, idx)
        : makeUniqueId('char');
    charIdMap.set(c.id, nextCharId);
  });

  const nextCharacters: Character[] = cloned.characters.map((c) => {
    const nextId = charIdMap.get(c.id) || c.id;
    return {
      ...c,
      id: nextId,
      projectId: nextProjectId,
      relationships: (c.relationships || []).map((rel) => ({
        ...rel,
        targetCharacterId: charIdMap.get(rel.targetCharacterId) ?? rel.targetCharacterId,
      })),
      ...(opts.touchTimestamps ? { createdAt: nowIso, updatedAt: nowIso } : {}),
    };
  });

  const nextPanels: Panel[] = cloned.panels.map((p, idx) => {
    const nextPanelId =
      opts.mode === 'scope'
        ? deriveScopedId(p.id, 'panel', scope, idx)
        : makeUniqueId('panel');
    const remapped = remapPanelCharacterRefs(p, charIdMap, nextProjectId, nextPanelId);
    return opts.touchTimestamps
      ? { ...remapped, createdAt: nowIso, updatedAt: nowIso }
      : remapped;
  });

  const nextVersions = (cloned.versions || []).map((v, vIdx) => {
    const nextVerId =
      opts.mode === 'scope'
        ? deriveScopedId(v.id, 'ver', scope, vIdx)
        : makeUniqueId('ver');
    return {
      ...v,
      id: nextVerId,
      projectId: nextProjectId,
      characters: (v.characters || []).map((vc) => ({
        ...vc,
        id: charIdMap.get(vc.id) ?? vc.id,
        projectId: nextProjectId,
        relationships: (vc.relationships || []).map((rel) => ({
          ...rel,
          targetCharacterId: charIdMap.get(rel.targetCharacterId) ?? rel.targetCharacterId,
        })),
      })),
      panels: (v.panels || []).map((vp, pIdx) => {
        const mappedPanelId = nextPanels[pIdx]?.id || makeUniqueId('panel');
        return remapPanelCharacterRefs(vp, charIdMap, nextProjectId, mappedPanelId);
      }),
    };
  });

  return {
    ...cloned,
    id: nextProjectId,
    ...(opts.nameOverride ? { name: opts.nameOverride } : {}),
    panels: nextPanels,
    characters: nextCharacters,
    versions: nextVersions,
    ...(opts.touchTimestamps ? { createdAt: nowIso, updatedAt: nowIso } : {}),
  };
}

export function createStarterProjectsForUser(userUid: string): Project[] {
  const scope = cleanUserScope(userUid);
  return SEED_PROJECTS.map((seed) =>
    remapProjectWithUniqueIds(seed, { mode: 'scope', scope, touchTimestamps: true })
  );
}

function normalizeForSeedCompare(project: Project) {
  return {
    name: project.name,
    description: project.description,
    category: project.category,
    folderId: project.folderId,
    tags: project.tags,
    isFavorite: project.isFavorite,
    isArchived: project.isArchived,
    coverColor: project.coverColor,
    panelSignatures: project.panels.map((p) => ({
      title: p.title,
      category: p.category,
      skin: p.skin,
      order: p.order,
      x: p.x,
      y: p.y,
      width: p.width,
      locked: p.locked,
      hidden: p.hidden,
      appearance: p.appearance,
      msgCount: p.payload.messages?.length || 0,
      postText: p.payload.postText,
    })),
    charNames: project.characters.map((c) => `${c.name}|${c.username}|${c.bio}`),
  };
}

export function isUntouchedStarterProject(project: Project): boolean {
  const norm = JSON.stringify(normalizeForSeedCompare(project));
  return SEED_PROJECTS.some(
    (seed) => JSON.stringify(normalizeForSeedCompare(seed)) === norm
  );
}

