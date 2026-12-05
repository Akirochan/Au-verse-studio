export type PanelCategory =
  | 'chat'
  | 'post'
  | 'profiles'
  | 'story'
  | 'live'
  | 'inbox'
  | 'calls'
  | 'lockscreen'
  | 'notifications'
  | 'narration'
  | 'story-notes'
  | 'corpo'
  | 'media'
  | 'browser'
  | 'browser-media';

export type ChatDesignVariant = 'classic' | 'discontinued' | 'ios-glass';
export type TextSizeOption = 'small' | 'standard' | 'large';
export type ColorOverrideOption = 'auto' | 'white' | 'black';
export type StoryNotesVersion = 'classic' | 'minimal' | 'pov';
export type StoryHeaderAlign = 'left' | 'center' | 'right';

export interface NoteEntry {
  id: string;
  characterId?: string;
  username?: string;
  avatarUrl?: string;
  timestamp?: string;
  content: string;
  audienceLabel?: string;
  musicTitle?: string;
  musicArtist?: string;
  musicAlbumArt?: string;
  mood?: string;
  emoji?: string;
  bgColor?: string;
  showAvatar?: boolean;
  showUsername?: boolean;
  showTimestamp?: boolean;
  showMusicBadge?: boolean;
  showAudience?: boolean;
}

export interface ComponentTransformStyle {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  scale?: number;
  rotation?: number;
  zIndex?: number;
  opacity?: number;
  blur?: number;
  shadow?: 'none' | 'soft' | 'elevated' | 'glow';
  backgroundColor?: string;
  gradient?: string;
  textColor?: string;
  fontFamily?: 'system' | 'jakarta' | 'serif' | 'mono';
  fontSize?: number;
  animation?: 'none' | 'float' | 'pulse' | 'fade-in' | 'slide-up' | 'glow';
  locked?: boolean;
  hidden?: boolean;
  groupId?: string;
}

export type OverlayElementType =
  | 'text'
  | 'sticker'
  | 'emoji'
  | 'gif'
  | 'image'
  | 'video'
  | 'audio'
  | 'poll'
  | 'slider'
  | 'question'
  | 'mention'
  | 'hashtag'
  | 'link'
  | 'countdown'
  | 'location'
  | 'music-sticker'
  | 'music-card'
  | 'lyrics'
  | 'volume'
  | 'button'
  | 'badge';

export interface OverlayElement {
  id: string;
  type: OverlayElementType;
  x: number;
  y: number;
  width?: number;
  height?: number;
  rotation?: number;
  zIndex?: number;
  opacity?: number;
  blur?: number;
  shadow?: 'none' | 'soft' | 'elevated' | 'glow';
  gradient?: string;
  bgColor?: string;
  textColor?: string;
  fontFamily?: 'system' | 'jakarta' | 'serif' | 'mono';
  fontSize?: number;
  animation?: 'none' | 'float' | 'pulse' | 'fade-in' | 'slide-up' | 'glow';
  locked?: boolean;
  hidden?: boolean;
  groupId?: string;
  text?: string;
  emoji?: string;
  mediaUrl?: string;
  prompt?: string;
  optionA?: string;
  optionB?: string;
  sliderValue?: number;
  sliderEmoji?: string;
  targetTime?: string;
  url?: string;
  label?: string;
  musicTitle?: string;
  musicArtist?: string;
  musicAlbumArt?: string;
  musicLyrics?: string;
  musicProgress?: number;
  volumeLevel?: number;
}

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
  statusBarCarrier?: string;
  statusBarDeviceName?: string;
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
  // Enhanced canvas/panel transforms & FX (stored inside style for Firestore compatibility)
  rotation?: number;
  height?: number;
  zIndex?: number;
  groupId?: string;
  panelBlur?: number;
  backgroundGradient?: string;
  animation?: 'none' | 'float' | 'pulse' | 'fade-in' | 'slide-up' | 'glow';
  shadowColor?: string;
  componentStyles?: Record<string, ComponentTransformStyle>;
}

export interface NotificationItem {
  id: string;
  app: string;
  title: string;
  body: string;
  time: string;
  icon?: string;
  appIconBg?: string;
  imageUrl?: string;
  progress?: number;
  buttons?: string[];
  replyPlaceholder?: string;
  quickReplies?: string[];
  silent?: boolean;
  priority?: boolean;
  groupedCount?: number;
  calendarDate?: string;
  calendarTime?: string;
  calendarLocation?: string;
  subItems?: { id: string; title: string; body: string; time: string }[];
  senderName?: string;
}

export interface PanelPayload {
  // Interactive overlay elements (draggable, resizable, rotatable, layered)
  overlayElements?: OverlayElement[];
  // Per-template customizable UI labels (buttons, tabs, headers, badges, counters)
  uiLabels?: Record<string, string>;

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
  storyVersion?: 'classic' | 'minimal' | 'pov';
  storyHeaderAlign?: 'left' | 'center' | 'right';
  storyShowAvatar?: boolean;
  storyShowUsername?: boolean;
  storyShowTimestamp?: boolean;
  storyShowMedia?: boolean;
  storyShowText?: boolean;
  storyShowMusicSticker?: boolean;
  storyShowStickers?: boolean;
  storyShowProgressBar?: boolean;
  storyShowChrome?: boolean;
  storyMediaType?: 'image' | 'video' | 'color';
  storyBgColor?: string;
  storyVideoUrl?: string;
  storyMediaUrl: string;
  storyCaption: string;
  storyMusicTrack: string;
  storyMusicArtist?: string;
  storyMusicAlbumArt?: string;
  storyMusicProgress?: number;
  storyMusicDuration?: string;
  storyLyrics?: string;
  storyVolume?: number;
  storyLocation?: string;
  storyMentions?: string;
  storyHashtags?: string;
  storyLinkLabel?: string;
  storyLinkUrl?: string;
  storyCountdownTitle?: string;
  storyCountdownTime?: string;
  storyEmojiSliderPrompt?: string;
  storyEmojiSliderEmoji?: string;
  storyEmojiSliderValue?: number;
  storyStickerType: 'none' | 'poll' | 'question' | 'countdown' | 'slider';
  storyStickerPrompt: string;
  storyStickerOptionA: string;
  storyStickerOptionB: string;
  storyViewCount: string;
  storyLikesCount?: string;
  storyCommentsCount?: string;
  storySharesCount?: string;
  storyPrivacyLabel?: string;
  storyProgressSegments?: number;
  storyActiveSegment?: number;
  storyViewers?: {
    id: string;
    characterId?: string;
    name: string;
    username?: string;
    avatarUrl?: string;
    reaction?: string;
    time: string;
  }[];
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

  // Notes category payload
  noteVersion?: 'classic' | 'minimal' | 'pov';
  noteHeaderAlign?: 'left' | 'center' | 'right';
  noteShowAvatar?: boolean;
  noteShowUsername?: boolean;
  noteShowTimestamp?: boolean;
  noteShowText?: boolean;
  noteShowMusicBadge?: boolean;
  noteShowAudience?: boolean;
  noteShowEmoji?: boolean;
  noteShowMood?: boolean;
  noteTimestamp?: string;
  noteEntries?: {
    id: string;
    characterId?: string;
    username?: string;
    avatarUrl?: string;
    timestamp?: string;
    content: string;
    audienceLabel?: string;
    musicTitle?: string;
    musicArtist?: string;
    musicAlbumArt?: string;
    mood?: string;
    emoji?: string;
    bgColor?: string;
    showAvatar?: boolean;
    showUsername?: boolean;
    showTimestamp?: boolean;
    showMusicBadge?: boolean;
    showAudience?: boolean;
  }[];
  noteBgColor?: string;
  noteGradient?: string;
  noteEmoji?: string;
  noteMood?: string;
  noteVisibility?: string;
  noteExpiresIn?: string;
  noteMentions?: string;
  noteHashtags?: string;
  noteMusicTitle?: string;
  noteMusicArtist?: string;
  noteMusicAlbumArt?: string;
  noteMusicProgress?: number;
  noteMusicTimestamp?: string;
  noteMusicDuration?: string;
  noteMusicLyrics?: string;
  noteLikesCount?: string;
  noteCommentsCount?: string;
  noteDiscordStatus?: 'online' | 'idle' | 'dnd' | 'invisible';
  noteMediaUrl?: string;
  noteReplies?: { id: string; characterId?: string; author: string; text: string; time: string }[];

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
  deviceName?: string;
  lockWidgets?: { id: string; label: string; value: string; icon?: string }[];
  alarmLabel?: string;
  timerRemaining?: string;
  timerLabel?: string;
  focusName?: string;
  focusColor?: string;
  pinDigits?: string;
  patternSequence?: number[];
  chargingWattage?: string;
  chargingEta?: string;
  liveActivities?: { id: string; app: string; title: string; subtitle: string; progress: number; badge: string }[];
  quickToggles?: { id: string; label: string; active: boolean; sub?: string }[];
  notifications: NotificationItem[];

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
  mediaElapsed?: string;
  mediaSubtitle?: string;
  mediaHost?: string;
  mediaSpeed?: string;
  mediaVolume?: number;
  mediaDeviceOutput?: string;
  mediaViews?: string;
  mediaLikes?: string;
  mediaChapters?: { id: string; title: string; time: string }[];
  mediaGalleryImages?: { id: string; url: string; caption: string; date: string }[];
  mediaCameraMode?: 'PHOTO' | 'VIDEO' | 'PORTRAIT' | 'CINEMATIC' | 'PANO';
  mediaCameraZoom?: string;
  mediaCameraFlash?: boolean;
  mediaReelLikes?: string;
  mediaReelComments?: string;
  mediaReelShares?: string;
  mediaLiveChat?: { id: string; user: string; text: string }[];
  mediaTracks?: { id: string; num: string; title: string; duration: string; plays?: string }[];

  searchQuery: string;
  searchResults: { id: string; title: string; url: string; snippet: string }[];
  browserUrl?: string;
  browserTitle?: string;
  browserPageBody?: string;
  browserTabs?: { id: string; title: string; url: string; active?: boolean }[];
  browserBookmarks?: { id: string; label: string; url: string; color?: string }[];
  browserSuggestions?: string[];
  browserDownloads?: { id: string; filename: string; size: string; progress: number; status: string }[];
  browserHistory?: { id: string; title: string; url: string; time: string }[];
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
