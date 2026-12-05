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
  'story-notes': 'Notes',
  live: 'Live',
  inbox: 'Inbox',
  calls: 'Calls',
  lockscreen: 'Lockscreen',
  notifications: 'Notification Center',
  media: 'Media',
  browser: 'Browser',
  narration: 'Narration & Docs',
  corpo: 'Corpo & Email',
  'browser-media': 'Media & Browser (Legacy)',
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

  // Story (Native Mobile Full-Screen Vertical Templates + Classic/Minimal/POV)
  { skin: 'ig-story', category: 'story', name: 'Style 1 · Instagram Story', subtitle: 'Full-screen IG Story with progress bars, gradient ring & Send message pill', defaultWidth: 360, defaultAppearance: 'dark', accent: '#E1306C' },
  { skin: 'tiktok-story', category: 'story', name: 'Style 2 · TikTok Story', subtitle: 'Vertical TikTok Story with action rail, sound disc & TikTok caption UI', defaultWidth: 360, defaultAppearance: 'dark', accent: '#FE2C55' },
  { skin: 'fb-story', category: 'story', name: 'Style 3 · Facebook Story', subtitle: 'Facebook Story with #1877F2 ring & classic reaction emoji tray', defaultWidth: 360, defaultAppearance: 'dark', accent: '#1877F2' },
  { skin: 'bereal', category: 'story', name: 'Style 4 · BeReal', subtitle: 'Dual-camera rear + front selfie PiP & RealMoji reactions', defaultWidth: 360, defaultAppearance: 'dark', accent: '#FFFFFF' },
  { skin: 'story-views-ig', category: 'story', name: 'Views Style 1 · Instagram Story Views', subtitle: 'Dark-mode IG viewer sheet with eye counter, gradient rings & reactions', defaultWidth: 375, defaultAppearance: 'dark', accent: '#E1306C' },
  { skin: 'story-views-msg', category: 'story', name: 'Views Style 2 · Messenger Story Views', subtitle: 'Messenger story viewer sheet with #0084FF rings & reaction badges', defaultWidth: 375, defaultAppearance: 'dark', accent: '#0084FF' },
  { skin: 'discord-story', category: 'story', name: 'Discord-style Story', subtitle: 'Discord aesthetic story frame with Classic, Minimal & POV modes', defaultWidth: 370, defaultAppearance: 'dark', accent: '#5865F2' },
  { skin: 'messenger-story', category: 'story', name: 'Messenger Story', subtitle: 'Clean Messenger story frame with Classic, Minimal & POV modes', defaultWidth: 360, defaultAppearance: 'dark', accent: '#0084FF' },
  { skin: 'snapchat-story', category: 'story', name: 'Snapchat-inspired Story', subtitle: 'Clean Snap story frame with Classic, Minimal & POV modes', defaultWidth: 360, defaultAppearance: 'dark', accent: '#FFFC00' },
  { skin: 'custom-au-story', category: 'story', name: 'Custom AU Story', subtitle: 'Editorial AU scene story canvas with Classic, Minimal & POV modes', defaultWidth: 380, defaultAppearance: 'dark', accent: '#38BDF8' },
  { skin: 'ig-instant', category: 'story', name: 'IG Instant', subtitle: '2-in-1 New Instant camera & Reactions viewer list', defaultWidth: 360, defaultAppearance: 'dark', accent: '#FFFFFF' },

  // Notes Category (Native Mobile Inbox Views + Classic/Minimal/POV)
  { skin: 'ig-notes', category: 'story-notes', name: 'Instagram Note · Top Bubble View', subtitle: 'Dark-mode IG DM inbox horizontal notes tray & Your note + Location off', defaultWidth: 375, defaultAppearance: 'dark', accent: '#E1306C' },
  { skin: 'ig-note-reply', category: 'story-notes', name: 'Instagram Note · Active Reply View', subtitle: 'Dark-mode IG note reply sheet with 👍 😮 😢 reactions & heart icon', defaultWidth: 375, defaultAppearance: 'dark', accent: '#E1306C' },
  { skin: 'ig-note-menu', category: 'story-notes', name: 'Instagram Note · Action Menu', subtitle: 'Dark-mode popup sheet with Close Friends timer, Leave & Delete note', defaultWidth: 375, defaultAppearance: 'dark', accent: '#4A5DF9' },
  { skin: 'tiktok-notes', category: 'story-notes', name: 'TikTok Note', subtitle: 'Distinct TikTok dark inbox note pills with #FE2C55 & #25F4EE accents', defaultWidth: 375, defaultAppearance: 'dark', accent: '#FE2C55' },
  { skin: 'messenger-notes', category: 'story-notes', name: 'Messenger Note', subtitle: 'Messenger transparent bubble overlay on active-status avatars', defaultWidth: 375, defaultAppearance: 'dark', accent: '#0084FF' },
  { skin: 'discord-status', category: 'story-notes', name: 'Discord Status', subtitle: 'Clean Discord status cards with rich presence & POV mode', defaultWidth: 390, defaultAppearance: 'dark', accent: '#5865F2' },
  { skin: 'custom-status', category: 'story-notes', name: 'Custom Status', subtitle: 'Customizable AU mood & status cards with Classic, Minimal & POV', defaultWidth: 380, defaultAppearance: 'dark', accent: '#38BDF8' },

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

  // Lockscreen — iOS
  { skin: 'ios-lockscreen', category: 'lockscreen', name: 'iOS · Lock Screen', subtitle: 'SF clock, Dynamic Island, lock widgets & glass alerts', defaultWidth: 370, defaultAppearance: 'dark', accent: '#38BDF8' },
  { skin: 'ios-notifications', category: 'lockscreen', name: 'iOS · Notification Center', subtitle: 'Grouped frosted stacks & clear/summary pill', defaultWidth: 370, defaultAppearance: 'dark', accent: '#0EA5E9' },
  { skin: 'ios-media', category: 'lockscreen', name: 'iOS · Media Player', subtitle: 'Expanded album cover lock widget & AirPlay scrubber', defaultWidth: 370, defaultAppearance: 'dark', accent: '#F43F5E' },
  { skin: 'ios-live-activities', category: 'lockscreen', name: 'iOS · Live Activities', subtitle: 'Dynamic Island + live sports/rideshare/music cards', defaultWidth: 370, defaultAppearance: 'dark', accent: '#22C55E' },
  { skin: 'ios-charging', category: 'lockscreen', name: 'iOS · Charging Screen', subtitle: 'StandBy ring gauge, MagSafe percentage & clock', defaultWidth: 370, defaultAppearance: 'dark', accent: '#34C759' },
  { skin: 'ios-incoming-call', category: 'lockscreen', name: 'iOS · Incoming Call', subtitle: 'Blurred contact poster with slide-to-answer / decline', defaultWidth: 370, defaultAppearance: 'dark', accent: '#30D158' },
  { skin: 'ios-alarm', category: 'lockscreen', name: 'iOS · Alarm', subtitle: 'Full-screen iOS alarm with orange Snooze & Stop', defaultWidth: 370, defaultAppearance: 'dark', accent: '#FF9F0A' },
  { skin: 'ios-timer', category: 'lockscreen', name: 'iOS · Timer', subtitle: 'Circular countdown arc with Pause & Cancel pills', defaultWidth: 370, defaultAppearance: 'dark', accent: '#FF9F0A' },
  { skin: 'ios-focus', category: 'lockscreen', name: 'iOS · Focus Mode', subtitle: 'Tinted Do Not Disturb / Sleep / Work lock screen', defaultWidth: 370, defaultAppearance: 'dark', accent: '#8B5CF6' },
  { skin: 'control-center', category: 'lockscreen', name: 'iOS · Control Center', subtitle: 'Connectivity, music, brightness & focus toggles', defaultWidth: 370, defaultAppearance: 'dark', accent: '#38BDF8' },

  // Lockscreen — Android
  { skin: 'android-lockscreen', category: 'lockscreen', name: 'Android · Lock Screen', subtitle: 'Material You two-line clock, At a Glance & pill alerts', defaultWidth: 370, defaultAppearance: 'dark', accent: '#A8C7FA' },
  { skin: 'android-notifications', category: 'lockscreen', name: 'Android · Notification Shade', subtitle: 'Top mini tiles + Material surface notification cards', defaultWidth: 370, defaultAppearance: 'dark', accent: '#7CACF8' },
  { skin: 'android-quick-settings', category: 'lockscreen', name: 'Android · Quick Settings', subtitle: 'Large Material pill grid, brightness slider & power row', defaultWidth: 370, defaultAppearance: 'dark', accent: '#6DD58C' },
  { skin: 'android-media', category: 'lockscreen', name: 'Android · Media Controls', subtitle: 'Squiggly progress bar, artwork gradient & output chip', defaultWidth: 370, defaultAppearance: 'dark', accent: '#D0BCFF' },
  { skin: 'android-incoming-call', category: 'lockscreen', name: 'Android · Incoming Call', subtitle: 'Material avatar ring with swipe up/down call pill', defaultWidth: 370, defaultAppearance: 'dark', accent: '#6DD58C' },
  { skin: 'android-alarm', category: 'lockscreen', name: 'Android · Alarm', subtitle: 'Material pastel pill sliders for Dismiss & Snooze', defaultWidth: 370, defaultAppearance: 'dark', accent: '#F2B8B5' },
  { skin: 'android-charging', category: 'lockscreen', name: 'Android · Charging Screen', subtitle: 'Warp/Fast charging ripple badge, wattage & ETA', defaultWidth: 370, defaultAppearance: 'dark', accent: '#6DD58C' },
  { skin: 'android-pin', category: 'lockscreen', name: 'Android · PIN Screen', subtitle: 'Material tonal keypad circles, dot indicator & emergency', defaultWidth: 370, defaultAppearance: 'dark', accent: '#A8C7FA' },
  { skin: 'android-pattern', category: 'lockscreen', name: 'Android · Pattern Screen', subtitle: '3x3 gesture dot grid with connected unlock path', defaultWidth: 370, defaultAppearance: 'dark', accent: '#7CACF8' },

  // Notification Center Category
  { skin: 'notif-stacked', category: 'notifications', name: 'Stacked Notifications', subtitle: 'Layered 3D depth card stack with summary count', defaultWidth: 380, defaultAppearance: 'dark', accent: '#38BDF8' },
  { skin: 'notif-expandable', category: 'notifications', name: 'Expandable Notification', subtitle: 'Expanded rich card with hero image & action buttons', defaultWidth: 380, defaultAppearance: 'light', accent: '#6366F1' },
  { skin: 'notif-grouped', category: 'notifications', name: 'Grouped Notifications', subtitle: 'App-bundled thread alerts with collapse badge', defaultWidth: 380, defaultAppearance: 'dark', accent: '#EC4899' },
  { skin: 'notif-silent', category: 'notifications', name: 'Silent Notifications', subtitle: 'Muted low-priority delivery tray with bell-off state', defaultWidth: 380, defaultAppearance: 'dark', accent: '#94A3B8' },
  { skin: 'notif-priority', category: 'notifications', name: 'Priority Notifications', subtitle: 'High-urgency highlighted banner with quick actions', defaultWidth: 380, defaultAppearance: 'dark', accent: '#F43F5E' },
  { skin: 'notif-media', category: 'notifications', name: 'Media Notification', subtitle: 'Compact lock/shade media card with artwork & scrubber', defaultWidth: 380, defaultAppearance: 'dark', accent: '#1DB954' },
  { skin: 'notif-calendar', category: 'notifications', name: 'Calendar Notification', subtitle: 'Event card with time badge, location & Snooze/Join', defaultWidth: 380, defaultAppearance: 'light', accent: '#EA4335' },
  { skin: 'notif-messaging', category: 'notifications', name: 'Messaging Notification', subtitle: 'Inline conversation reply bar, quick pills & avatar', defaultWidth: 380, defaultAppearance: 'dark', accent: '#007AFF' },

  // Media Category (Unique Templates)
  { skin: 'media-music', category: 'media', name: 'Music Player', subtitle: 'Full-screen album art, lyrics toggle, queue & scrubber', defaultWidth: 370, defaultAppearance: 'dark', accent: '#1DB954' },
  { skin: 'media-podcast', category: 'media', name: 'Podcast Player', subtitle: 'Episode cover, 15s/30s skip, speed pill & chapter list', defaultWidth: 390, defaultAppearance: 'dark', accent: '#8B5CF6' },
  { skin: 'media-voice', category: 'media', name: 'Voice Message', subtitle: 'Standalone voice memo card with waveform & transcript', defaultWidth: 370, defaultAppearance: 'light', accent: '#EF4444' },
  { skin: 'media-gallery', category: 'media', name: 'Gallery', subtitle: 'Curated photo grid with date header & selection counter', defaultWidth: 400, defaultAppearance: 'dark', accent: '#38BDF8' },
  { skin: 'media-camera', category: 'media', name: 'Camera', subtitle: 'Viewfinder reticle, zoom pills, shutter & mode dial', defaultWidth: 360, defaultAppearance: 'dark', accent: '#FACC15' },
  { skin: 'media-video', category: 'media', name: 'Video Player', subtitle: 'Widescreen player, timeline, likes/views & chapter bar', defaultWidth: 440, defaultAppearance: 'dark', accent: '#FF0000' },
  { skin: 'media-reel', category: 'media', name: 'Reel Viewer', subtitle: 'Vertical reel stage, creator bar, sound chip & action stack', defaultWidth: 360, defaultAppearance: 'dark', accent: '#E1306C' },
  { skin: 'media-live', category: 'media', name: 'Live Stream', subtitle: 'Stream stage, viewer count, live chat feed & gift bar', defaultWidth: 420, defaultAppearance: 'dark', accent: '#9146FF' },
  { skin: 'media-album', category: 'media', name: 'Album Viewer', subtitle: 'Release header, cover art & numbered playable tracklist', defaultWidth: 390, defaultAppearance: 'dark', accent: '#EC4899' },

  // Browser Category (Unique Browser Layouts)
  { skin: 'browser-ios', category: 'browser', name: 'iOS Browser Style', subtitle: 'Bottom floating Safari URL bar, Reader icon & tab pill', defaultWidth: 390, defaultAppearance: 'light', accent: '#007AFF' },
  { skin: 'browser-android', category: 'browser', name: 'Android Browser Style', subtitle: 'Top Material pill omnibox, shield icon & tab count box', defaultWidth: 390, defaultAppearance: 'light', accent: '#4285F4' },
  { skin: 'browser-desktop', category: 'browser', name: 'Desktop Browser', subtitle: 'Traffic-light window chrome, tab strip, bookmarks & nav', defaultWidth: 540, defaultAppearance: 'light', accent: '#38BDF8' },
  { skin: 'google-search', category: 'browser', name: 'Search Results', subtitle: 'Search bar, AI/Quick tabs, suggestions & rich results', defaultWidth: 430, defaultAppearance: 'light', accent: '#4285F4' },
  { skin: 'browser-tabs', category: 'browser', name: 'Tabs Page', subtitle: '2-column open tab cards with thumbnails & + New Tab', defaultWidth: 390, defaultAppearance: 'dark', accent: '#0EA5E9' },
  { skin: 'browser-private', category: 'browser', name: 'Private Browsing', subtitle: 'Stealth dark incognito header, tracker shield & notice', defaultWidth: 390, defaultAppearance: 'dark', accent: '#A855F7' },
  { skin: 'browser-downloads', category: 'browser', name: 'Download Manager', subtitle: 'Active download progress bars, file sizes & pause controls', defaultWidth: 410, defaultAppearance: 'dark', accent: '#10B981' },
  { skin: 'browser-history', category: 'browser', name: 'Browser History', subtitle: 'Chronological visited sites grouped by Today / Earlier', defaultWidth: 400, defaultAppearance: 'light', accent: '#64748B' },
  { skin: 'browser-newtab', category: 'browser', name: 'New Tab Page', subtitle: 'Hero wallpaper, search pill & editable bookmark grid', defaultWidth: 420, defaultAppearance: 'dark', accent: '#38BDF8' },

  // Narration & Docs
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

  // Corpo & Email
  { skin: 'gmail', category: 'corpo', name: 'Email Thread (Gmail / Mail)', subtitle: 'Sender, recipients, subject, labels & attachments', defaultWidth: 460, defaultAppearance: 'light', accent: '#EA4335' },
  { skin: 'teams', category: 'corpo', name: 'Work Chat (Teams / Slack)', subtitle: 'Channel thread with timestamps & badges', defaultWidth: 450, defaultAppearance: 'dark', accent: '#6264A7' },

  // Legacy Media & Browser
  { skin: 'spotify', category: 'browser-media', name: 'Spotify / Apple Music (Legacy)', subtitle: 'Album art, track progress & lyrics mood', defaultWidth: 370, defaultAppearance: 'dark', accent: '#1DB954' },
  { skin: 'youtube', category: 'browser-media', name: 'YouTube Player (Legacy)', subtitle: 'Video player, channel, views & top comments', defaultWidth: 440, defaultAppearance: 'dark', accent: '#FF0000' },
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
  carrier: string;
  deviceName: string;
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
    carrier: style?.statusBarCarrier?.trim() || 'AUVERSE',
    deviceName: style?.statusBarDeviceName?.trim() || 'Phone 16 Pro',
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
    statusBarCarrier: 'AUVERSE',
    statusBarDeviceName: 'Phone 16 Pro',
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
    rotation: 0,
    zIndex: 1,
    panelBlur: 0,
    backgroundGradient: '',
    animation: 'none',
    shadowColor: 'rgba(0,0,0,0.42)',
    componentStyles: {},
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
    overlayElements: [],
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
    storyVersion: 'classic',
    storyHeaderAlign: 'left',
    storyShowAvatar: true,
    storyShowUsername: true,
    storyShowTimestamp: true,
    storyShowMedia: true,
    storyShowText: true,
    storyShowMusicSticker: true,
    storyShowStickers: true,
    storyShowProgressBar: true,
    storyShowChrome: true,
    storyMediaType: 'image',
    storyBgColor: '',
    storyVideoUrl: '',
    storyMediaUrl: '',
    storyCaption: "some stories aren't meant to be finished. they're only meant to be remembered.",
    storyMusicTrack: 'About You',
    storyMusicArtist: 'The 1975',
    storyMusicAlbumArt: '',
    storyMusicProgress: 48,
    storyMusicDuration: '',
    storyLyrics: '',
    storyVolume: undefined,
    storyLocation: '',
    storyMentions: '',
    storyHashtags: '',
    storyLinkLabel: '',
    storyLinkUrl: '',
    storyCountdownTitle: '',
    storyCountdownTime: '',
    storyEmojiSliderPrompt: '',
    storyEmojiSliderEmoji: '☕',
    storyEmojiSliderValue: 74,
    storyStickerType: 'none',
    storyStickerPrompt: '',
    storyStickerOptionA: '',
    storyStickerOptionB: '',
    storyViewCount: '148',
    storyLikesCount: '1,284',
    storyCommentsCount: '46',
    storySharesCount: '19',
    storyPrivacyLabel: '',
    storyProgressSegments: 3,
    storyActiveSegment: 0,
    storyViewers: [
      { id: 'sv1', characterId: charBId, name: 'Keonho', username: 'keon.h', reaction: '❤️', time: '2m ago' },
      { id: 'sv2', characterId: charAId, name: 'Ariana', username: 'ari.jpg', reaction: '😮', time: '11m ago' },
      { id: 'sv3', name: 'nico_remoto', username: 'nico_remoto', reaction: '👍', time: '18m ago' },
      { id: 'sv4', name: 'chikolit88', username: 'chikolit88', reaction: '', time: '29m ago' },
    ],
    storyCloseFriends: false,
    storyInstantMode: 'view-once',
    storyTimestamp: '15h ago',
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

    // Native Notes defaults
    noteVersion: 'classic',
    noteHeaderAlign: 'left',
    noteShowAvatar: true,
    noteShowUsername: true,
    noteShowTimestamp: true,
    noteShowText: true,
    noteShowMusicBadge: true,
    noteShowAudience: true,
    noteShowEmoji: false,
    noteShowMood: false,
    noteTimestamp: '13h',
    noteEntries: [],
    noteBgColor: '',
    noteGradient: '',
    noteEmoji: '',
    noteMood: '',
    noteVisibility: 'Shared with close friends · 19h',
    noteExpiresIn: '19h',
    noteMentions: '',
    noteHashtags: '',
    noteMusicTitle: 'Criminal',
    noteMusicArtist: 'Britney Spears',
    noteMusicAlbumArt: '',
    noteMusicProgress: 56,
    noteMusicTimestamp: '',
    noteMusicDuration: '',
    noteMusicLyrics: '',
    noteLikesCount: '',
    noteCommentsCount: '',
    noteDiscordStatus: 'online',
    noteMediaUrl: '',
    noteReplies: [],

    callCharacterId: charBId,
    callType: 'video',
    callState: 'connected',
    callDuration: '04:19',
    callMuted: false,
    callSpeaker: true,
    lockTime: '2:14',
    lockDate: 'Friday, August 21',
    batteryPercent: 86,
    carrierName: 'AUVERSE 5G',
    deviceName: 'Phone 16 Pro',
    lockWidgets: [
      { id: 'lw1', label: 'Weather', value: '64° Clear' },
      { id: 'lw2', label: 'Battery', value: '86%' },
      { id: 'lw3', label: 'Calendar', value: '8:30 Lab' },
    ],
    alarmLabel: 'Morning Lecture',
    timerRemaining: '14:52',
    timerLabel: 'Study Sprint',
    focusName: 'Deep Focus',
    focusColor: '#8B5CF6',
    pinDigits: '••••',
    patternSequence: [0, 1, 4, 7, 8],
    chargingWattage: '27W Fast Charge',
    chargingEta: '18 mins to full',
    liveActivities: [
      { id: 'la1', app: 'Transit', title: 'Bus 402 · North Gate', subtitle: 'Arriving in 3 min', progress: 78, badge: 'ON TIME' },
      { id: 'la2', app: 'Music', title: 'About You', subtitle: 'The 1975 · 1:42 left', progress: 64, badge: 'LIVE' },
    ],
    quickToggles: [
      { id: 'qt1', label: 'Wi-Fi', active: true, sub: 'Campus_5G' },
      { id: 'qt2', label: 'Bluetooth', active: true, sub: 'AirPods' },
      { id: 'qt3', label: 'Focus', active: true, sub: 'Do Not Disturb' },
      { id: 'qt4', label: 'Flashlight', active: false, sub: 'Off' },
    ],
    notifications: [
      {
        id: 'n1',
        app: 'Messages',
        title: 'Keonho',
        body: 'i am outside your building.',
        time: '2m ago',
        appIconBg: '#34C759',
        buttons: ['Reply', 'Mark Read'],
        replyPlaceholder: 'Send a quick reply...',
        quickReplies: ['On my way!', 'Give me 2 mins', 'Wait at the lobby'],
        priority: true,
        groupedCount: 3,
        senderName: 'Keonho',
      },
      {
        id: 'n2',
        app: 'Calendar',
        title: 'Midterm Review Session',
        body: 'Main Library Room 3B with Ariana & Sam',
        time: '14m ago',
        appIconBg: '#EA4335',
        calendarDate: 'Aug 21',
        calendarTime: '2:30 PM – 4:00 PM',
        calendarLocation: 'Science Hall 3B',
        buttons: ['Join', 'Snooze'],
      },
      {
        id: 'n3',
        app: 'Music',
        title: 'About You',
        body: 'The 1975 · Being Funny in a Foreign Language',
        time: 'Now',
        appIconBg: '#1DB954',
        progress: 64,
        buttons: ['Previous', 'Pause', 'Next'],
        silent: true,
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
    mediaElapsed: '3:22',
    mediaSubtitle: 'Midnight Sessions · Episode 14',
    mediaHost: 'Hosted by Ariana Reyes',
    mediaSpeed: '1.2x',
    mediaVolume: 78,
    mediaDeviceOutput: 'Studio Headphones',
    mediaViews: '128K views',
    mediaLikes: '14.2K',
    mediaChapters: [
      { id: 'mc1', title: '00:00 · Intro & Rain Ambience', time: '00:00' },
      { id: 'mc2', title: '08:40 · Unsent Drafts', time: '08:40' },
      { id: 'mc3', title: '19:15 · Listener Q&A', time: '19:15' },
    ],
    mediaGalleryImages: [
      { id: 'mg1', url: '', caption: 'Library 2AM', date: 'Aug 21' },
      { id: 'mg2', url: '', caption: 'Crosswalk Rain', date: 'Aug 20' },
      { id: 'mg3', url: '', caption: 'Iced Matcha', date: 'Aug 19' },
      { id: 'mg4', url: '', caption: 'Train Window', date: 'Aug 18' },
    ],
    mediaCameraMode: 'PHOTO',
    mediaCameraZoom: '1x',
    mediaCameraFlash: false,
    mediaReelLikes: '42.8K',
    mediaReelComments: '1,204',
    mediaReelShares: '3,890',
    mediaLiveChat: [
      { id: 'mlc1', user: 'ari.jpg', text: 'audio sounds so crisp tonight!' },
      { id: 'mlc2', user: 'keon.h', text: 'play track 3 next pls' },
    ],
    mediaTracks: [
      { id: 'mt1', num: '01', title: 'Paper Lanterns', duration: '3:18', plays: '1.2M' },
      { id: 'mt2', num: '02', title: 'About You', duration: '5:26', plays: '4.8M' },
      { id: 'mt3', num: '03', title: 'Last Train Home', duration: '4:04', plays: '980K' },
    ],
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
    browserUrl: 'auverse.studio/archive/ch-12',
    browserTitle: 'AUVERSE Archive — Chapter 12 Notes',
    browserPageBody: 'Saved readings, late-night campus transit schedules, and annotated drafts.',
    browserTabs: [
      { id: 'bt1', title: 'Campus Library Hours', url: 'campus.edu/library', active: true },
      { id: 'bt2', title: 'Flight Tracker · 402', url: 'skywatch.app/402', active: false },
      { id: 'bt3', title: 'Psychology Journal', url: 'psychologyjournal.org', active: false },
      { id: 'bt4', title: 'Playlist Drafts', url: 'music.auverse.studio', active: false },
    ],
    browserBookmarks: [
      { id: 'bb1', label: 'Campus', url: 'campus.edu', color: '#38BDF8' },
      { id: 'bb2', label: 'Transit', url: 'transit.city', color: '#22C55E' },
      { id: 'bb3', label: 'Mail', url: 'mail.edu', color: '#EA4335' },
      { id: 'bb4', label: 'Notes', url: 'notes.app', color: '#F59E0B' },
    ],
    browserSuggestions: [
      'how to know if someone is pulling away',
      'late night coffee near north campus',
      '24 hour train schedule friday',
    ],
    browserDownloads: [
      { id: 'bd1', filename: 'Finals_Schedule_Fall26.pdf', size: '2.4 MB', progress: 100, status: 'Completed' },
      { id: 'bd2', filename: 'Voice_Memo_Aug21.m4a', size: '8.1 MB', progress: 68, status: 'Downloading...' },
      { id: 'bd3', filename: 'Campus_Map_HighRes.png', size: '5.6 MB', progress: 42, status: 'Paused' },
    ],
    browserHistory: [
      { id: 'bh1', title: '24-Hour Reading Room Access — Campus Portal', url: 'campus.edu/library-hours', time: '2:11 AM' },
      { id: 'bh2', title: '7 Signs Someone Is Quietly Overwhelmed', url: 'psychologyjournal.org', time: '1:54 AM' },
      { id: 'bh3', title: 'Night Bus Route 402 Live Map', url: 'transit.city/402', time: '1:28 AM' },
    ],
  };
}
