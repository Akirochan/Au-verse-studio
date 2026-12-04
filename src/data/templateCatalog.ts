import { PanelCategory, PanelPayload, PanelStyleSettings } from '../types/studio';

export interface TemplateDefinition {
  skin: string;
  category: PanelCategory;
  name: string;
  subtitle: string;
  defaultWidth: number;
  defaultAppearance: 'light' | 'dark';
  accent: string;
}

export const CATEGORY_LABELS: Record<PanelCategory, string> = {
  chat: 'Chat',
  post: 'Post',
  profiles: 'Profiles',
  story: 'Story',
  live: 'Live',
  inbox: 'Inbox',
  calls: 'Calls',
  lockscreen: 'Lockscreen',
  narration: 'Narration & Notes',
  'story-notes': 'Story Notes',
  corpo: 'Corpo & Email',
  'browser-media': 'Media & Browser',
};

export const TEMPLATE_CATALOG: TemplateDefinition[] = [
  // Chat
  { skin: 'imessage', category: 'chat', name: 'Style 1 · iMessage', subtitle: 'Apple Messages (Classic, Discontinued & iOS Glass)', defaultWidth: 380, defaultAppearance: 'light', accent: '#007AFF' },
  { skin: 'imessage-glass', category: 'chat', name: 'Latest iOS Glass', subtitle: 'Reflective frosted iMessage bubbles', defaultWidth: 380, defaultAppearance: 'dark', accent: '#38BDF8' },
  { skin: 'messenger', category: 'chat', name: 'Style 2 · Messenger', subtitle: 'Facebook Messenger direct & group thread', defaultWidth: 380, defaultAppearance: 'light', accent: '#0084FF' },
  { skin: 'discord', category: 'chat', name: 'Style 3 · Discord', subtitle: 'Discord channel & DM messages', defaultWidth: 420, defaultAppearance: 'dark', accent: '#5865F2' },
  { skin: 'instagram-dm', category: 'chat', name: 'Style 4 · Instagram DM', subtitle: 'Instagram Direct gradient & reply thread', defaultWidth: 380, defaultAppearance: 'light', accent: '#E1306C' },
  { skin: 'tiktok-dm', category: 'chat', name: 'Style 5 · TikTok DM', subtitle: 'TikTok direct messages', defaultWidth: 380, defaultAppearance: 'light', accent: '#FE2C55' },
  { skin: 'whatsapp', category: 'chat', name: 'Style 6 · WhatsApp', subtitle: 'WhatsApp iOS chat with wallpaper & ticks', defaultWidth: 380, defaultAppearance: 'light', accent: '#25D366' },
  { skin: 'viber', category: 'chat', name: 'Style 7 · Viber', subtitle: 'Viber iOS chat bubbles', defaultWidth: 380, defaultAppearance: 'light', accent: '#7360F2' },
  { skin: 'telegram', category: 'chat', name: 'Style 8 · Telegram', subtitle: 'Telegram cloud chat with reply bars', defaultWidth: 380, defaultAppearance: 'light', accent: '#2AABEE' },
  { skin: 'line', category: 'chat', name: 'Style 9 · LINE', subtitle: 'LINE chat with read counters', defaultWidth: 380, defaultAppearance: 'light', accent: '#06C755' },
  { skin: 'kakaotalk', category: 'chat', name: 'Style 10 · KakaoTalk', subtitle: 'KakaoTalk yellow bubbles & unread count', defaultWidth: 380, defaultAppearance: 'light', accent: '#FEE500' },
  { skin: 'signal', category: 'chat', name: 'Style 11 · Signal', subtitle: 'Signal encrypted chat thread', defaultWidth: 380, defaultAppearance: 'dark', accent: '#3A76F0' },
  { skin: 'wechat', category: 'chat', name: 'Style 12 · WeChat', subtitle: 'WeChat classic green & white bubbles', defaultWidth: 380, defaultAppearance: 'light', accent: '#07C160' },
  { skin: 'creative-collage', category: 'chat', name: 'Creative Collage Chat', subtitle: 'Editorial photo collage conversation', defaultWidth: 400, defaultAppearance: 'dark', accent: '#60A5FA' },

  // Post
  { skin: 'x-post', category: 'post', name: 'X / Twitter Post', subtitle: 'Main post with threaded replies & metrics', defaultWidth: 420, defaultAppearance: 'light', accent: '#0F172A' },
  { skin: 'instagram-post', category: 'post', name: 'Instagram Feed Post', subtitle: 'Square/portrait photo post with likes & comments', defaultWidth: 400, defaultAppearance: 'light', accent: '#E1306C' },
  { skin: 'facebook-post', category: 'post', name: 'Facebook Post', subtitle: 'Status post with reaction counters & comments', defaultWidth: 420, defaultAppearance: 'light', accent: '#1877F2' },
  { skin: 'threads-post', category: 'post', name: 'Threads Post', subtitle: 'Connected vertical reply line post', defaultWidth: 410, defaultAppearance: 'light', accent: '#101010' },
  { skin: 'tiktok-post', category: 'post', name: 'TikTok Post', subtitle: 'Vertical video frame with sidebar counters', defaultWidth: 360, defaultAppearance: 'dark', accent: '#FE2C55' },
  { skin: 'reddit-post', category: 'post', name: 'Reddit Thread', subtitle: 'Subreddit post with nested replies & upvotes', defaultWidth: 440, defaultAppearance: 'dark', accent: '#FF4500' },
  { skin: 'bluesky-post', category: 'post', name: 'Bluesky Post', subtitle: 'Bluesky post card & metrics', defaultWidth: 420, defaultAppearance: 'light', accent: '#0085FF' },
  { skin: 'tumblr-post', category: 'post', name: 'Tumblr Post', subtitle: 'Tumblr reblog & tags card', defaultWidth: 420, defaultAppearance: 'dark', accent: '#001935' },
  { skin: 'pinterest-pin', category: 'post', name: 'Pinterest Pin', subtitle: 'Moodboard pin card with save button', defaultWidth: 360, defaultAppearance: 'light', accent: '#E60023' },

  // Profiles
  { skin: 'x-profile', category: 'profiles', name: 'X Profile', subtitle: 'Banner, avatar, bio, private lock & stats', defaultWidth: 420, defaultAppearance: 'light', accent: '#0F172A' },
  { skin: 'fb-profile', category: 'profiles', name: 'Facebook Profile', subtitle: 'Cover photo, mutual friends & bio', defaultWidth: 420, defaultAppearance: 'light', accent: '#1877F2' },
  { skin: 'ig-profile', category: 'profiles', name: 'Instagram Profile', subtitle: 'Bio, story highlights & 3-column grid', defaultWidth: 400, defaultAppearance: 'light', accent: '#E1306C' },
  { skin: 'tiktok-profile', category: 'profiles', name: 'TikTok Profile', subtitle: 'Followers, likes & pinned video tabs', defaultWidth: 390, defaultAppearance: 'dark', accent: '#FE2C55' },
  { skin: 'threads-profile', category: 'profiles', name: 'Threads Profile', subtitle: 'Clean minimalist profile & follower badge', defaultWidth: 400, defaultAppearance: 'light', accent: '#101010' },
  { skin: 'pinterest-profile', category: 'profiles', name: 'Pinterest Profile', subtitle: 'Creator boards & monthly views', defaultWidth: 400, defaultAppearance: 'light', accent: '#E60023' },

  // Story
  { skin: 'ig-story', category: 'story', name: 'Instagram Story', subtitle: 'Interactive poll, countdown, music & reply bar', defaultWidth: 360, defaultAppearance: 'dark', accent: '#E1306C' },
  { skin: 'ig-instant', category: 'story', name: 'IG Instant', subtitle: '2-in-1 New Instant camera & Reactions viewer list', defaultWidth: 360, defaultAppearance: 'dark', accent: '#FFFFFF' },
  { skin: 'fb-story', category: 'story', name: 'Facebook Story', subtitle: 'Full-bleed story frame with reaction bar', defaultWidth: 360, defaultAppearance: 'dark', accent: '#1877F2' },
  { skin: 'tiktok-story', category: 'story', name: 'TikTok Story', subtitle: 'Vertical story card with music tag', defaultWidth: 360, defaultAppearance: 'dark', accent: '#25F4EE' },
  { skin: 'snapchat-story', category: 'story', name: 'Snapchat Story', subtitle: 'Classic caption bar & Bitmoji badge', defaultWidth: 360, defaultAppearance: 'dark', accent: '#FFFC00' },
  { skin: 'bereal', category: 'story', name: 'BeReal Capture', subtitle: 'Dual camera front + back card', defaultWidth: 360, defaultAppearance: 'dark', accent: '#FFFFFF' },
  { skin: 'story-views-ig', category: 'story', name: 'Instagram Story Views', subtitle: 'Viewer list & heart reactions', defaultWidth: 380, defaultAppearance: 'light', accent: '#E1306C' },
  { skin: 'story-views-msg', category: 'story', name: 'Messenger Story Views', subtitle: 'Messenger story viewer sheet', defaultWidth: 380, defaultAppearance: 'light', accent: '#0084FF' },

  // Live
  { skin: 'tiktok-live', category: 'live', name: 'TikTok Live', subtitle: 'Live badge, viewer counter & scrolling chat', defaultWidth: 360, defaultAppearance: 'dark', accent: '#FE2C55' },
  { skin: 'ig-live', category: 'live', name: 'Instagram Live', subtitle: 'Instagram Live broadcast & pinned comment', defaultWidth: 360, defaultAppearance: 'dark', accent: '#E1306C' },

  // Inbox
  { skin: 'imessage-inbox', category: 'inbox', name: 'iMessage Inbox', subtitle: 'Conversation list with unread blue dots', defaultWidth: 380, defaultAppearance: 'light', accent: '#007AFF' },
  { skin: 'ig-inbox', category: 'inbox', name: 'Instagram Inbox', subtitle: 'Notes tray + DM conversation list', defaultWidth: 380, defaultAppearance: 'light', accent: '#E1306C' },
  { skin: 'messenger-inbox', category: 'inbox', name: 'Messenger Inbox', subtitle: 'Active bubbles + chat list', defaultWidth: 380, defaultAppearance: 'light', accent: '#0084FF' },
  { skin: 'tiktok-inbox', category: 'inbox', name: 'TikTok Inbox', subtitle: 'Activity alerts, stories & messages', defaultWidth: 380, defaultAppearance: 'light', accent: '#FE2C55' },

  // Calls
  { skin: 'ios-call', category: 'calls', name: 'iOS Call / FaceTime', subtitle: 'Audio, video, incoming & group calls', defaultWidth: 360, defaultAppearance: 'dark', accent: '#34C759' },
  { skin: 'discord-call', category: 'calls', name: 'Discord Channel Call', subtitle: 'Voice channel participant tiles', defaultWidth: 420, defaultAppearance: 'dark', accent: '#5865F2' },
  { skin: 'messenger-call', category: 'calls', name: 'Messenger Call', subtitle: 'Messenger audio/video call overlay', defaultWidth: 360, defaultAppearance: 'dark', accent: '#0084FF' },
  { skin: 'whatsapp-call', category: 'calls', name: 'WhatsApp Call', subtitle: 'End-to-end encrypted voice/video call', defaultWidth: 360, defaultAppearance: 'dark', accent: '#25D366' },
  { skin: 'telegram-call', category: 'calls', name: 'Telegram Call', subtitle: 'Gradient Telegram call screen', defaultWidth: 360, defaultAppearance: 'dark', accent: '#2AABEE' },

  // Lockscreen
  { skin: 'ios-lockscreen', category: 'lockscreen', name: 'iPhone Lockscreen', subtitle: 'Clock, Dynamic Island, widgets & notifications', defaultWidth: 370, defaultAppearance: 'dark', accent: '#38BDF8' },
  { skin: 'android-lockscreen', category: 'lockscreen', name: 'Android Lockscreen', subtitle: 'Material You clock & notification stack', defaultWidth: 370, defaultAppearance: 'dark', accent: '#60A5FA' },
  { skin: 'notification-center', category: 'lockscreen', name: 'Notification Center', subtitle: 'Stacked social, message & call alerts', defaultWidth: 380, defaultAppearance: 'dark', accent: '#38BDF8' },
  { skin: 'control-center', category: 'lockscreen', name: 'Control Center', subtitle: 'Connectivity, music, brightness & focus toggles', defaultWidth: 370, defaultAppearance: 'dark', accent: '#38BDF8' },

  // Narration & Notes
  { skin: 'notepad', category: 'narration', name: 'Apple Notes', subtitle: 'Clean iOS note with checklist & timestamp', defaultWidth: 390, defaultAppearance: 'light', accent: '#F59E0B' },
  { skin: 'sticky', category: 'narration', name: 'Sticky Note', subtitle: 'Warm yellow handwritten memo card', defaultWidth: 360, defaultAppearance: 'light', accent: '#EAB308' },
  { skin: 'narration-card', category: 'narration', name: 'Narration Card', subtitle: 'Editorial scene prose card', defaultWidth: 440, defaultAppearance: 'dark', accent: '#38BDF8' },
  { skin: 'creative-page', category: 'narration', name: 'Creative Rich Page', subtitle: 'Flexible multi-block narration layout', defaultWidth: 440, defaultAppearance: 'light', accent: '#6366F1' },
  { skin: 'ruled-paper', category: 'narration', name: 'Ruled Paper', subtitle: 'Lined notebook journal sheet', defaultWidth: 400, defaultAppearance: 'light', accent: '#3B82F6' },
  { skin: 'kraft-paper', category: 'narration', name: 'Kraft Paper', subtitle: 'Warm textured kraft letter card', defaultWidth: 400, defaultAppearance: 'light', accent: '#92400E' },
  { skin: 'crumpled-paper', category: 'narration', name: 'Crumpled Paper', subtitle: 'Crushed white confession note', defaultWidth: 400, defaultAppearance: 'light', accent: '#64748B' },
  { skin: 'google-keep', category: 'narration', name: 'Google Keep', subtitle: 'Color-tagged checklist & quick note', defaultWidth: 380, defaultAppearance: 'dark', accent: '#FBBF24' },
  { skin: 'notion-page', category: 'narration', name: 'Notion Page', subtitle: 'Structured workspace document page', defaultWidth: 460, defaultAppearance: 'dark', accent: '#E2E8F0' },
  { skin: 'canva-card', category: 'narration', name: 'Mini Canva Poster', subtitle: 'Custom graphic, Polaroid & moodboard card built in Mini Canva', defaultWidth: 400, defaultAppearance: 'dark', accent: '#38BDF8' },

  // Story Notes
  { skin: 'ig-notes', category: 'story-notes', name: 'Instagram Story Notes', subtitle: 'Floating thought bubble & direct reply', defaultWidth: 380, defaultAppearance: 'dark', accent: '#E1306C' },
  { skin: 'messenger-notes', category: 'story-notes', name: 'Messenger Notes', subtitle: 'Thought note bubble & quick reply bar', defaultWidth: 380, defaultAppearance: 'light', accent: '#0084FF' },

  // Corpo & Email
  { skin: 'gmail', category: 'corpo', name: 'Email Thread (Gmail / Mail)', subtitle: 'Sender, recipients, subject, labels & attachments', defaultWidth: 460, defaultAppearance: 'light', accent: '#EA4335' },
  { skin: 'teams', category: 'corpo', name: 'Work Chat (Teams / Slack)', subtitle: 'Channel thread with timestamps & badges', defaultWidth: 450, defaultAppearance: 'dark', accent: '#6264A7' },

  // Media & Browser
  { skin: 'spotify', category: 'browser-media', name: 'Spotify / Apple Music', subtitle: 'Album art, track progress & lyrics mood', defaultWidth: 370, defaultAppearance: 'dark', accent: '#1DB954' },
  { skin: 'youtube', category: 'browser-media', name: 'YouTube Player', subtitle: 'Video player, channel, views & top comments', defaultWidth: 440, defaultAppearance: 'dark', accent: '#FF0000' },
  { skin: 'google-search', category: 'browser-media', name: 'Google Search / Safari', subtitle: 'Browser address bar, query & search results', defaultWidth: 430, defaultAppearance: 'light', accent: '#4285F4' },
];

export interface ResolvedStatusBarSettings {
  time: string;
  batteryPercent: number;
  batteryStyle: NonNullable<PanelStyleSettings['statusBarBatteryStyle']>;
  charging: boolean;
  connection: NonNullable<PanelStyleSettings['statusBarConnection']>;
  wifiStrength: 1 | 2 | 3;
  simMode: NonNullable<PanelStyleSettings['statusBarSimMode']>;
  sim1Network: NonNullable<PanelStyleSettings['statusBarSim1Network']>;
  sim2Network: NonNullable<PanelStyleSettings['statusBarSim2Network']>;
  sim1Signal: 0 | 1 | 2 | 3 | 4;
  sim2Signal: 0 | 1 | 2 | 3 | 4;
  volte: boolean;
  dnd: boolean;
  phoneTop: NonNullable<PanelStyleSettings['statusBarPhoneTop']>;
}

export function resolveStatusBarSettings(
  style?: Partial<PanelStyleSettings>
): ResolvedStatusBarSettings {
  const rawPct = typeof style?.statusBarBatteryPercent === 'number' ? style.statusBarBatteryPercent : 86;
  const batteryPercent = Number.isFinite(rawPct) ? Math.min(100, Math.max(0, Math.round(rawPct))) : 86;

  const rawWifi = style?.statusBarWifiStrength;
  const wifiStrength: 1 | 2 | 3 = rawWifi === 1 || rawWifi === 2 || rawWifi === 3 ? rawWifi : 3;

  const clampSignal = (val: unknown, fallback: 0 | 1 | 2 | 3 | 4): 0 | 1 | 2 | 3 | 4 =>
    val === 0 || val === 1 || val === 2 || val === 3 || val === 4 ? val : fallback;

  const validNetworks = new Set(['5G', '4.5G', '4G', 'LTE', '3G']);
  const sim1Network =
    style?.statusBarSim1Network && validNetworks.has(style.statusBarSim1Network)
      ? style.statusBarSim1Network
      : '5G';
  const sim2Network =
    style?.statusBarSim2Network && validNetworks.has(style.statusBarSim2Network)
      ? style.statusBarSim2Network
      : '4G';

  return {
    time: style?.statusBarTime?.trim() ? style.statusBarTime : '8:46',
    batteryPercent,
    batteryStyle:
      style?.statusBarBatteryStyle === 'inside' ||
      style?.statusBarBatteryStyle === 'beside' ||
      style?.statusBarBatteryStyle === 'icon'
        ? style.statusBarBatteryStyle
        : 'icon',
    charging: Boolean(style?.statusBarCharging),
    connection:
      style?.statusBarConnection === 'wifi' ||
      style?.statusBarConnection === 'mobile' ||
      style?.statusBarConnection === 'both' ||
      style?.statusBarConnection === 'airplane'
        ? style.statusBarConnection
        : 'both',
    wifiStrength,
    simMode: style?.statusBarSimMode === 'dual' ? 'dual' : 'single',
    sim1Network,
    sim2Network,
    sim1Signal: clampSignal(style?.statusBarSim1Signal, 4),
    sim2Signal: clampSignal(style?.statusBarSim2Signal, 3),
    volte: Boolean(style?.statusBarVolte),
    dnd: Boolean(style?.statusBarDnd),
    phoneTop:
      style?.statusBarPhoneTop === 'none' ||
      style?.statusBarPhoneTop === 'notch' ||
      style?.statusBarPhoneTop === 'punch-hole' ||
      style?.statusBarPhoneTop === 'pill'
        ? style.statusBarPhoneTop
        : 'pill',
  };
}

export function createDefaultStyle(): PanelStyleSettings {
  return {
    designVariant: 'classic',
    textSize: 'standard',
    sentBubbleColor: '#007AFF',
    receivedBubbleColor: '',
    senderTextColor: 'auto',
    receiverTextColor: 'auto',
    conversationFrame: 'full',
    showStatusBar: false,
    showBottomPanel: true,
    userBlocked: false,
    statusBarTime: '8:46',
    statusBarBatteryPercent: 86,
    statusBarBatteryStyle: 'icon',
    statusBarCharging: false,
    statusBarConnection: 'both',
    statusBarWifiStrength: 3,
    statusBarSimMode: 'single',
    statusBarSim1Network: '5G',
    statusBarSim2Network: '4G',
    statusBarSim1Signal: 4,
    statusBarSim2Signal: 3,
    statusBarVolte: false,
    statusBarDnd: false,
    statusBarPhoneTop: 'pill',
    backBadge: '',
    typingCharacterId: '',
    unsentDraft: '',
    wallpaperUrl: '',
    wallpaperColor: '',
    fontFamily: 'system',
    cornerRadius: 24,
    opacity: 100,
    shadowLevel: 'elevated',
    blurIntensity: 16,
    notificationBanner: {
      enabled: false,
      mode: 'message',
      appName: 'Messages',
      title: 'Keonho',
      body: 'are you awake?',
      time: 'now',
    },
  };
}

export function createDefaultPayload(
  charAId = 'char_ariana',
  charBId = 'char_keonho'
): PanelPayload {
  return {
    povCharacterId: charAId,
    headerCharacterId: charBId,
    contactNameOverride: '',
    threadType: 'direct',
    groupName: 'Late Night GC',
    groupAvatarUrl: '',
    messages: [
      {
        id: 'm1',
        senderId: charAId,
        text: 'hey, are you still awake?',
        type: 'text',
      },
      {
        id: 'm2',
        senderId: charBId,
        text: 'yeah. why?',
        type: 'text',
      },
      {
        id: 'm3',
        senderId: charAId,
        text: 'just wanted to check on you.',
        type: 'text',
        status: 'read',
      },
    ],
    postAuthorId: charAId,
    postText: "some stories aren't meant to be finished. they're only meant to be remembered.",
    postTimestamp: '12:39 PM',
    postDate: '8/21/26',
    postViews: '538 Views',
    postLikes: '1.4K',
    postReposts: '455',
    postRepliesCount: '58',
    postBookmarks: '120',
    postLocation: '',
    postMediaUrl: '',
    postIsLiked: true,
    postIsBookmarked: false,
    postIsReposted: false,
    postPrivacy: 'public',
    xPostType: 'normal',
    xRepostedByCharacterId: charBId,
    xQuoteUnavailable: false,
    xQuoteOriginalCharacterId: charBId,
    xQuoteOriginalText: "i don't want to end this yet, im still not ready.",
    xQuoteOriginalImageUrl: '',
    xQuoteOriginalTime: '2h',
    xQuoteOriginalVerified: false,
    xQuoteOriginalPrivate: false,
    postReplies: [
      {
        id: 'r1',
        authorId: charAId,
        text: "maybe i'm just overthinking everything tonight.",
        timestamp: '2m',
        likes: '12',
        reposts: '1',
        replies: '0',
      },
    ],
    profileCharacterId: charAId,
    followersCount: '1,248',
    followingCount: '184',
    postsCount: '312',
    profileLink: 'auverse.studio/ari',
    profileTab: 'posts',
    highlights: [
      { id: 'h1', title: 'campus', color: '#38BDF8' },
      { id: 'h2', title: 'midnight', color: '#1E293B' },
      { id: 'h3', title: 'playlists', color: '#6366F1' },
    ],
    storyCharacterId: charAId,
    storyMediaUrl: '',
    storyCaption: '2am library coffee runs hit different',
    storyMusicTrack: 'NIKI · Oceans & Engines',
    storyStickerType: 'poll',
    storyStickerPrompt: 'still up studying?',
    storyStickerOptionA: 'unfortunately yes',
    storyStickerOptionB: 'already asleep',
    storyViewCount: '84',
    storyCloseFriends: false,
    storyInstantMode: 'view-once',
    storyTimestamp: 'Just now',
    igInstantVersion: 'reactions',
    igInstantTitle: 'New instant',
    igInstantFlashOn: false,
    igInstantReactions: [
      { id: 'igr1', characterId: charBId, emoji: '😍', subtitle: '' },
      { id: 'igr2', characterId: charAId, emoji: '❤️', subtitle: '' },
    ],
    igInstantStripUrls: [],
    igInstantActiveThumbIndex: 0,
    liveViewerCount: '1.8K',
    livePinnedComment: 'Welcome! Ask anything about chapter 12.',
    callCharacterId: charBId,
    callType: 'video',
    callState: 'connected',
    callDuration: '04:19',
    callMuted: false,
    callSpeaker: true,
    lockTime: '2:14',
    lockDate: 'Friday, August 21',
    batteryPercent: 42,
    carrierName: '5G',
    notifications: [
      {
        id: 'n1',
        app: 'Messages',
        title: 'Keonho',
        body: 'i am outside your building.',
        time: '2m ago',
      },
      {
        id: 'n2',
        app: 'X',
        title: '@ari.jpg posted',
        body: 'is he really that tired to leave me on read?',
        time: '14m ago',
      },
    ],
    noteTitle: 'Untitled Note',
    noteBody:
      "some stories aren't meant to be finished. they're only meant to be remembered.",
    noteDate: 'August 21, 2026 at 1:05 AM',
    noteAuthor: 'Ariana',
    noteChecklist: [
      { id: 'c1', text: 'Finish finals review in the library', checked: true },
      { id: 'c2', text: 'Bring iced matcha for Keon', checked: false },
    ],
    emailFrom: 'registrar@university.edu',
    emailTo: 'ariana.reyes@university.edu',
    emailSubject: 'Final Exam Schedule & Room Assignment',
    emailBody:
      "some stories aren't meant to be finished. they're only meant to be remembered.",
    emailTimestamp: '10:15 AM',
    emailLabel: 'Important',
    inboxItems: [
      {
        id: 'i1',
        characterId: charBId,
        preview: 'im fine. really.',
        time: '4:21 PM',
        unread: true,
        note: 'tired af',
      },
      {
        id: 'i2',
        characterId: charAId,
        preview: 'See you at the library!',
        time: '2:10 PM',
        unread: false,
        note: 'coffee?',
      },
    ],
    mediaTrackTitle: 'About You',
    mediaArtist: 'The 1975',
    mediaAlbumArt: '',
    mediaProgress: 64,
    mediaDuration: '5:26',
    searchQuery: 'how to know if someone is pulling away',
    searchResults: [
      {
        id: 's1',
        title: '7 Signs Someone Is Quietly Overwhelmed — Psychology Journal',
        url: 'psychologyjournal.org/signs-overwhelmed',
        snippet: 'Short one-word replies and sudden distance often mask exhaustion rather than disinterest...',
      },
      {
        id: 's2',
        title: 'Late Night Library Hours — Campus Portal',
        url: 'campus.edu/library-hours',
        snippet: 'Main Reading Room remains open 24 hours during finals week with student ID access.',
      },
    ],
  };
}
