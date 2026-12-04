export type PanelCategory =
  | 'chat'
  | 'post'
  | 'profiles'
  | 'story'
  | 'live'
  | 'inbox'
  | 'calls'
  | 'lockscreen'
  | 'narration'
  | 'story-notes'
  | 'corpo'
  | 'browser-media';

export type ChatDesignVariant = 'classic' | 'discontinued' | 'ios-glass';
export type TextSizeOption = 'small' | 'standard' | 'large';
export type ColorOverrideOption = 'auto' | 'white' | 'black';

export interface RelationshipLink {
  targetCharacterId: string;
  type:
    | 'Friends'
    | 'Family'
    | 'Partner'
    | 'Coworkers'
    | 'Group'
    | 'Close Friends'
    | 'Blocked'
    | 'Muted';
  label: string;
}

export type PlatformHandleKey =
  | 'x'
  | 'instagram'
  | 'tiktok'
  | 'discord'
  | 'threads'
  | 'reddit'
  | 'telegram'
  | 'facebook';

export interface Character {
  id: string;
  projectId: string;
  name: string;
  nickname: string;
  username: string;
  platformUsernames?: Partial<Record<PlatformHandleKey, string>>;
  displayName: string;
  bio: string;
  avatarUrl: string;
  coverUrl: string;
  status: string;
  pronouns: string;
  colorTheme: string;
  role: string;
  verified: boolean;
  isPrivate: boolean;
  isFavorite: boolean;
  isArchived: boolean;
  order: number;
  tags: string[];
  notes: string;
  relationships: RelationshipLink[];
  createdAt: string;
  updatedAt: string;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  text: string;
  timestamp?: string;
  type?: 'text' | 'image' | 'voice' | 'event' | 'sticker' | 'file';
  eventKind?: 'time' | 'audio-call' | 'video-call' | 'system';
  callStatus?: 'ended' | 'missed' | 'declined' | 'calling';
  callDuration?: string;
  mediaUrl?: string;
  voiceDuration?: string;
  reaction?: string;
  replyToId?: string;
  replyPreviewText?: string;
  status?: 'sent' | 'delivered' | 'read' | 'seen';
}

export interface PostReply {
  id: string;
  authorId: string;
  text: string;
  timestamp: string;
  likes: string;
  reposts: string;
  replies: string;
  views?: string;
  mediaUrl?: string;
}

export interface NotificationBanner {
  enabled: boolean;
  mode: 'message' | 'app';
  appName: string;
  title: string;
  body: string;
  time: string;
  characterId?: string;
  iconUrl?: string;
}

export type StatusBarBatteryStyle = 'inside' | 'beside' | 'icon';
export type StatusBarConnection = 'wifi' | 'mobile' | 'both' | 'airplane';
export type StatusBarSimMode = 'single' | 'dual';
export type StatusBarNetworkLabel = '5G' | '4.5G' | '4G' | 'LTE' | '3G';
export type StatusBarPhoneTop = 'none' | 'notch' | 'punch-hole' | 'pill';
export type PostPrivacyAudience = 'public' | 'private';
export type XPostType = 'normal' | 'repost' | 'quote';

export interface PanelStyleSettings {
  designVariant: ChatDesignVariant;
  textSize: TextSizeOption;
  sentBubbleColor: string;
  receivedBubbleColor: string;
  senderTextColor: ColorOverrideOption;
  receiverTextColor: ColorOverrideOption;
  conversationFrame: 'full' | 'scrollable';
  showStatusBar: boolean;
  showBottomPanel: boolean;
  userBlocked: boolean;
  statusBarTime: string;
  statusBarBatteryPercent?: number;
  statusBarBatteryStyle?: StatusBarBatteryStyle;
  statusBarCharging?: boolean;
  statusBarConnection?: StatusBarConnection;
  statusBarWifiStrength?: 1 | 2 | 3;
  statusBarSimMode?: StatusBarSimMode;
  statusBarSim1Network?: StatusBarNetworkLabel;
  statusBarSim2Network?: StatusBarNetworkLabel;
  statusBarSim1Signal?: 0 | 1 | 2 | 3 | 4;
  statusBarSim2Signal?: 0 | 1 | 2 | 3 | 4;
  statusBarVolte?: boolean;
  statusBarDnd?: boolean;
  statusBarPhoneTop?: StatusBarPhoneTop;
  backBadge: string;
  typingCharacterId: string;
  unsentDraft: string;
  wallpaperUrl: string;
  wallpaperColor: string;
  fontFamily: 'system' | 'jakarta' | 'serif' | 'mono';
  cornerRadius: number;
  opacity: number;
  shadowLevel: 'none' | 'soft' | 'elevated';
  blurIntensity: number;
  notificationBanner: NotificationBanner;
}

export interface PanelPayload {
  // Chat thread shared payload
  povCharacterId: string;
  headerCharacterId: string;
  contactNameOverride: string;
  threadType: 'direct' | 'group';
  groupName: string;
  groupAvatarUrl: string;
  messages: ChatMessage[];

  // Social Post & Thread payload
  postAuthorId: string;
  postText: string;
  postTimestamp: string;
  postDate: string;
  postViews: string;
  postLikes: string;
  postReposts: string;
  postRepliesCount: string;
  postBookmarks: string;
  postLocation: string;
  postMediaUrl: string;
  postIsLiked: boolean;
  postIsBookmarked: boolean;
  postIsReposted?: boolean;
  postPrivacy?: PostPrivacyAudience;
  xPostType?: XPostType;
  xRepostedByCharacterId?: string;
  xQuoteUnavailable?: boolean;
  xQuoteOriginalCharacterId?: string;
  xQuoteOriginalText?: string;
  xQuoteOriginalImageUrl?: string;
  xQuoteOriginalTime?: string;
  xQuoteOriginalVerified?: boolean;
  xQuoteOriginalPrivate?: boolean;
  postReplies: PostReply[];

  // Profile payload
  profileCharacterId: string;
  followersCount: string;
  followingCount: string;
  postsCount: string;
  profileLink: string;
  profileTab: 'posts' | 'replies' | 'media' | 'likes';
  highlights: { id: string; title: string; color: string }[];

  // Story & Live payload (also powers IG Instant)
  storyCharacterId: string;
  storyMediaUrl: string;
  storyCaption: string;
  storyMusicTrack: string;
  storyStickerType: 'none' | 'poll' | 'question' | 'countdown' | 'slider';
  storyStickerPrompt: string;
  storyStickerOptionA: string;
  storyStickerOptionB: string;
  storyViewCount: string;
  storyCloseFriends?: boolean;
  storyInstantMode?: 'view-once' | 'allow-replay' | 'keep-in-chat';
  storyTimestamp?: string;
  igInstantVersion?: 'capture' | 'reactions';
  igInstantTitle?: string;
  igInstantFlashOn?: boolean;
  igInstantReactions?: {
    id: string;
    characterId: string;
    emoji: string;
    subtitle?: string;
  }[];
  igInstantStripUrls?: string[];
  igInstantActiveThumbIndex?: number;
  liveViewerCount: string;
  livePinnedComment: string;

  // Call payload
  callCharacterId: string;
  callType: 'audio' | 'video';
  callState: 'incoming' | 'outgoing' | 'connected' | 'missed' | 'group';
  callDuration: string;
  callMuted: boolean;
  callSpeaker: boolean;

  // Lockscreen & Device payload
  lockTime: string;
  lockDate: string;
  batteryPercent: number;
  carrierName: string;
  notifications: { id: string; app: string; title: string; body: string; time: string }[];

  // Narration & Notes payload
  noteTitle: string;
  noteBody: string;
  noteDate: string;
  noteAuthor: string;
  noteChecklist: { id: string; text: string; checked: boolean }[];

  // Corpo / Email / Work Chat payload
  emailFrom: string;
  emailTo: string;
  emailSubject: string;
  emailBody: string;
  emailTimestamp: string;
  emailLabel: string;

  // Inbox items
  inboxItems: {
    id: string;
    characterId: string;
    preview: string;
    time: string;
    unread: boolean;
    note?: string;
  }[];

  // Media & Browser payload
  mediaTrackTitle: string;
  mediaArtist: string;
  mediaAlbumArt: string;
  mediaProgress: number;
  mediaDuration: string;
  searchQuery: string;
  searchResults: { id: string; title: string; url: string; snippet: string }[];
}

export interface Panel {
  id: string;
  projectId: string;
  title: string;
  category: PanelCategory;
  skin: string;
  order: number;
  x: number;
  y: number;
  width: number;
  locked: boolean;
  hidden: boolean;
  appearance: 'light' | 'dark';
  payload: PanelPayload;
  style: PanelStyleSettings;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectFolder {
  id: string;
  name: string;
  parentId?: string;
  color: string;
  pinned: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface MediaAsset {
  id: string;
  name: string;
  kind: 'image' | 'avatar' | 'wallpaper' | 'sticker' | 'audio' | 'document';
  mimeType: string;
  url: string;
  folder: string;
  tags: string[];
  isFavorite: boolean;
  sizeBytes: number;
  createdAt: string;
}

export interface ProjectVersion {
  id: string;
  projectId: string;
  versionNumber: number;
  note: string;
  panelCount: number;
  panels: Panel[];
  characters: Character[];
  createdAt: string;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  category: string;
  folderId: string;
  tags: string[];
  isFavorite: boolean;
  isArchived: boolean;
  version: number;
  coverColor: string;
  panels: Panel[];
  characters: Character[];
  versions: ProjectVersion[];
  createdAt: string;
  updatedAt: string;
}

export type SaveStatus = 'saved' | 'saving' | 'syncing' | 'offline';

export interface ToastItem {
  id: string;
  type: 'success' | 'warning' | 'info' | 'error';
  title: string;
  message?: string;
}
