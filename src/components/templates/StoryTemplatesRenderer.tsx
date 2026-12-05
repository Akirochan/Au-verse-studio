import React, { useRef } from 'react';
import {
  ArrowLeft,
  Camera,
  ChevronDown,
  Eye,
  Film,
  Globe,
  Link2,
  MapPin,
  MoreHorizontal,
  Music2,
  Plus,
  RefreshCw,
  Search,
  Share2,
  Star,
  Timer,
  Trash2,
  X,
  Zap,
  ZapOff,
} from 'lucide-react';
import { Character, Panel, StoryHeaderAlign, StoryNotesVersion } from '../../types/studio';
import {
  AvatarCircle,
  DiscordGamepadSvg,
  getCharacterHandle,
  IgHeartOutlineSvg,
  IgSendPlaneSvg,
  IosStatusBar,
  SafeAreaHomeBar,
  TikTokBookmarkFilledSvg,
  TikTokCommentFilledSvg,
  TikTokHeartFilledSvg,
  TikTokNoteSvg,
  TikTokShareFilledSvg,
  VerifiedOrPrivateBadge,
} from './sharedPrimitives';
import {
  EditableComponent,
  EditableImage,
  LiveText,
  LiveUiLabel,
  useLiveEdit,
} from './LiveEditContext';

function sanitizeStoryPayload(payload: Panel['payload']) {
  const hasLegacyBundle =
    payload.storyMusicTrack === 'Oceans & Engines' &&
    payload.storyLocation === 'North Campus Library' &&
    payload.storyStickerPrompt === 'still up studying?';

  if (!hasLegacyBundle) {
    return payload;
  }

  return {
    ...payload,
    storyCaption:
      payload.storyCaption === '2am library coffee runs hit different' ? '' : payload.storyCaption,
    storyMusicTrack: '',
    storyMusicArtist: '',
    storyLyrics: '',
    storyLocation: '',
    storyMentions: '',
    storyHashtags: '',
    storyLinkLabel: '',
    storyLinkUrl: '',
    storyCountdownTitle: '',
    storyCountdownTime: '',
    storyEmojiSliderPrompt: '',
    storyStickerType: 'none' as const,
    storyStickerPrompt: '',
    storyStickerOptionA: '',
    storyStickerOptionB: '',
    storyPrivacyLabel: payload.storyPrivacyLabel === 'Friends' ? '' : payload.storyPrivacyLabel,
    storyVolume: payload.storyVolume === 72 ? undefined : payload.storyVolume,
  };
}

function StoryBlockRemoveBtn({ onRemove }: { onRemove: () => void }) {
  const { editable } = useLiveEdit();
  if (!editable) return null;
  return (
    <button
      type="button"
      data-stop-canvas-drag="true"
      onClick={(e) => {
        e.stopPropagation();
        onRemove();
      }}
      className="opacity-0 group-hover/blk:opacity-100 transition-opacity absolute -top-2 -right-2 z-30 w-5 h-5 rounded-full bg-slate-950/90 border border-white/25 text-white hover:bg-rose-500 flex items-center justify-center shadow-lg"
      title="Hide / remove element"
    >
      <X className="w-3 h-3" />
    </button>
  );
}

interface StoryThemeMeta {
  backdrop: string;
  accent: string;
  cardSurface: string;
  headerSurface: string;
  textColor: string;
  mutedTextColor: string;
  badgeLabel: string;
  ringClass: string;
  useHandle: boolean;
  isLightDefault?: boolean;
}

function getStoryThemeMeta(
  skin: string,
  isDark: boolean,
  closeFriends?: boolean
): StoryThemeMeta {
  switch (skin) {
    case 'tiktok-story':
      return {
        backdrop: isDark
          ? 'linear-gradient(165deg, #0D0D12 0%, #161823 55%, #09090B 100%)'
          : 'linear-gradient(165deg, #F8FAFC 0%, #F1F5F9 100%)',
        accent: '#25F4EE',
        cardSurface: isDark
          ? 'bg-black/55 border-white/15 text-white'
          : 'bg-white/85 border-slate-200 text-slate-900',
        headerSurface: isDark ? 'text-white' : 'text-slate-900',
        textColor: isDark ? 'text-white' : 'text-slate-900',
        mutedTextColor: isDark ? 'text-white/65' : 'text-slate-500',
        badgeLabel: 'TikTok',
        ringClass: 'bg-gradient-to-tr from-[#25F4EE] via-[#FE2C55] to-[#25F4EE]',
        useHandle: true,
      };
    case 'discord-story':
      return {
        backdrop: isDark
          ? 'linear-gradient(170deg, #1E1F22 0%, #2B2D31 60%, #111214 100%)'
          : 'linear-gradient(170deg, #F2F3F5 0%, #E3E5E8 100%)',
        accent: '#5865F2',
        cardSurface: isDark
          ? 'bg-[#2B2D31]/90 border-white/10 text-[#DBDEE1]'
          : 'bg-white/95 border-slate-200 text-slate-900',
        headerSurface: isDark ? 'text-[#F2F3F5]' : 'text-slate-900',
        textColor: isDark ? 'text-[#DBDEE1]' : 'text-slate-900',
        mutedTextColor: isDark ? 'text-[#949BA4]' : 'text-slate-500',
        badgeLabel: 'Discord',
        ringClass: 'bg-[#5865F2]',
        useHandle: true,
      };
    case 'fb-story':
      return {
        backdrop: isDark
          ? 'linear-gradient(170deg, #0D1B2E 0%, #182742 55%, #0B111C 100%)'
          : 'linear-gradient(170deg, #F0F2F5 0%, #E4E6EB 100%)',
        accent: '#1877F2',
        cardSurface: isDark
          ? 'bg-black/50 border-white/15 text-white'
          : 'bg-white/90 border-slate-200 text-slate-900',
        headerSurface: isDark ? 'text-white' : 'text-slate-900',
        textColor: isDark ? 'text-white' : 'text-slate-900',
        mutedTextColor: isDark ? 'text-white/65' : 'text-slate-500',
        badgeLabel: 'Facebook',
        ringClass: 'bg-[#1877F2]',
        useHandle: false,
      };
    case 'messenger-story':
      return {
        backdrop: isDark
          ? 'linear-gradient(170deg, #0B101B 0%, #121E36 55%, #090D16 100%)'
          : 'linear-gradient(170deg, #EFF6FF 0%, #E0E7FF 100%)',
        accent: '#0084FF',
        cardSurface: isDark
          ? 'bg-[#131B2E]/85 border-[#0084FF]/30 text-white'
          : 'bg-white/95 border-[#0084FF]/25 text-slate-900',
        headerSurface: isDark ? 'text-white' : 'text-slate-900',
        textColor: isDark ? 'text-white' : 'text-slate-900',
        mutedTextColor: isDark ? 'text-white/65' : 'text-slate-500',
        badgeLabel: 'Messenger',
        ringClass: 'bg-gradient-to-tr from-[#0084FF] to-[#A033FF]',
        useHandle: false,
      };
    case 'snapchat-story':
      return {
        backdrop: isDark
          ? 'linear-gradient(170deg, #141416 0%, #1F1F24 55%, #09090B 100%)'
          : 'linear-gradient(170deg, #FEFCE8 0%, #FEF9C3 100%)',
        accent: '#FFFC00',
        cardSurface: isDark
          ? 'bg-black/65 border-white/15 text-white'
          : 'bg-white/95 border-slate-200 text-slate-900',
        headerSurface: isDark ? 'text-white' : 'text-slate-900',
        textColor: isDark ? 'text-white' : 'text-slate-900',
        mutedTextColor: isDark ? 'text-white/65' : 'text-slate-500',
        badgeLabel: 'Snapchat',
        ringClass: 'bg-[#FFFC00]',
        useHandle: false,
      };
    case 'custom-au-story':
      return {
        backdrop: isDark
          ? 'linear-gradient(170deg, #090D16 0%, #131D33 55%, #05080F 100%)'
          : 'linear-gradient(170deg, #F8FAFC 0%, #E2E8F0 100%)',
        accent: '#38BDF8',
        cardSurface: isDark
          ? 'bg-slate-950/70 border-sky-400/20 text-slate-100'
          : 'bg-white/90 border-slate-200 text-slate-900',
        headerSurface: isDark ? 'text-white' : 'text-slate-900',
        textColor: isDark ? 'text-slate-100' : 'text-slate-900',
        mutedTextColor: isDark ? 'text-slate-400' : 'text-slate-500',
        badgeLabel: 'AU Story',
        ringClass: 'bg-sky-400',
        useHandle: false,
      };
    case 'ig-story':
    default:
      return {
        backdrop: isDark
          ? 'linear-gradient(170deg, #161224 0%, #1E1B2E 52%, #0C0E16 100%)'
          : 'linear-gradient(170deg, #FDF2F8 0%, #F8FAFC 100%)',
        accent: '#E1306C',
        cardSurface: isDark
          ? 'bg-black/50 border-white/15 text-white'
          : 'bg-white/90 border-slate-200 text-slate-900',
        headerSurface: isDark ? 'text-white' : 'text-slate-900',
        textColor: isDark ? 'text-white' : 'text-slate-900',
        mutedTextColor: isDark ? 'text-white/65' : 'text-slate-500',
        badgeLabel: 'Instagram',
        ringClass: closeFriends
          ? 'bg-[#22C55E]'
          : 'bg-gradient-to-tr from-[#FCAF45] via-[#E1306C] to-[#833AB4]',
        useHandle: true,
      };
  }
}

function hasStoryVisualMedia(panel: Panel, cleanPayload: Panel['payload']): boolean {
  const compStyles = panel.style.componentStyles || {};
  const showMedia = cleanPayload.storyShowMedia !== false && !compStyles['story-bg']?.hidden;
  if (!showMedia) return false;
  const mediaType =
    cleanPayload.storyMediaType ||
    (cleanPayload.storyVideoUrl ? 'video' : cleanPayload.storyMediaUrl ? 'image' : 'color');
  if (mediaType === 'image') return Boolean(cleanPayload.storyMediaUrl);
  if (mediaType === 'video') return Boolean(cleanPayload.storyVideoUrl);
  return false;
}

function StoryTopHeader({
  panel,
  cleanPayload,
  char,
  theme,
  version,
  hasVisualMedia = false,
  rightChrome,
}: {
  panel: Panel;
  cleanPayload: Panel['payload'];
  char?: Character;
  theme: StoryThemeMeta;
  version: StoryNotesVersion;
  hasVisualMedia?: boolean;
  rightChrome?: React.ReactNode;
}) {
  const { style, skin } = panel;
  const { onUpdatePayload, onUpdateCharacter } = useLiveEdit();
  const isDark = panel.appearance === 'dark';
  const forceLightInk = isDark || hasVisualMedia;
  const compStyles = style.componentStyles || {};

  const showAvatar =
    cleanPayload.storyShowAvatar !== false && !compStyles['story-header-avatar']?.hidden;
  const showUsername =
    cleanPayload.storyShowUsername !== false && !compStyles['story-header-username']?.hidden;
  const showTimestamp =
    cleanPayload.storyShowTimestamp !== false && !compStyles['story-header-timestamp']?.hidden;

  if (!showAvatar && !showUsername && !showTimestamp && !rightChrome) return null;

  const align: StoryHeaderAlign = cleanPayload.storyHeaderAlign || 'left';
  const isSnap = skin === 'snapchat-story';
  const isDiscord = skin === 'discord-story';
  const isMessenger = skin === 'messenger-story';

  const displayHandle = theme.useHandle
    ? getCharacterHandle(char, skin)
    : char?.displayName || char?.name || 'Author';

  const avatarNode = showAvatar && (
    <EditableComponent
      componentId="story-header-avatar"
      label="Profile Picture"
      className="shrink-0"
    >
      {isSnap ? (
        <div
          className={`p-[2px] rounded-xl shrink-0 ${
            version === 'minimal' ? 'bg-[#FFFC00]/80' : 'bg-[#FFFC00]'
          }`}
        >
          <AvatarCircle
            character={char}
            size={version === 'minimal' ? 28 : 34}
            className="rounded-[9px]"
          />
        </div>
      ) : isDiscord ? (
        <div className="relative shrink-0">
          <AvatarCircle
            character={char}
            size={version === 'minimal' ? 28 : 34}
            className="ring-2 ring-[#5865F2]/70"
          />
          <span
            className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#23A55A] border-2 ${
              forceLightInk ? 'border-[#1E1F22]' : 'border-white'
            }`}
          />
        </div>
      ) : (
        <div
          className={`p-[1.5px] rounded-full shrink-0 ${
            version === 'minimal' ? 'bg-current/25' : theme.ringClass
          }`}
        >
          <div className={`p-[1.5px] rounded-full ${forceLightInk ? 'bg-slate-950' : 'bg-white'}`}>
            <AvatarCircle character={char} size={version === 'minimal' ? 28 : 34} />
          </div>
        </div>
      )}
    </EditableComponent>
  );

  const textStack = (showUsername || showTimestamp) && (
    <div
      className={`min-w-0 flex flex-col ${
        align === 'center'
          ? 'items-center text-center'
          : align === 'right'
            ? 'items-end text-right'
            : 'items-start text-left'
      }`}
    >
      {showUsername && (
        <EditableComponent
          componentId="story-header-username"
          label="Username"
          className="flex items-center gap-1.5 text-[13.5px] font-bold leading-tight min-w-0 max-w-full"
        >
          {theme.useHandle && <span className="opacity-75 text-[12px]">@</span>}
          <LiveText
            componentId="story-username-text"
            value={displayHandle}
            onCommit={(val) => {
              if (!char) return;
              if (theme.useHandle) {
                onUpdateCharacter(char.id, { username: val.replace(/^@+/, '') });
              } else {
                onUpdateCharacter(char.id, { displayName: val });
              }
            }}
            className="truncate"
          />
          <VerifiedOrPrivateBadge character={char} isDark={forceLightInk} />
          {isDiscord && version !== 'minimal' && (
            <DiscordGamepadSvg className="w-3.5 h-3.5 text-[#5865F2] shrink-0" />
          )}
        </EditableComponent>
      )}
      {showTimestamp && (
        <EditableComponent
          componentId="story-header-timestamp"
          label="Timestamp"
          className={`text-[11px] leading-tight mt-0.5 flex items-center gap-1.5 ${
            hasVisualMedia ? 'text-white/80' : theme.mutedTextColor
          }`}
        >
          <LiveText
            componentId="story-timestamp-text"
            value={cleanPayload.storyTimestamp || '2h'}
            onCommit={(val) => onUpdatePayload({ storyTimestamp: val })}
            placeholder="Time..."
            hidePlaceholderWhenClean
          />
          {cleanPayload.storyCloseFriends && (
            <span className="px-1.5 py-[1px] rounded bg-[#22C55E] text-black text-[9.5px] font-bold">
              <LiveUiLabel labelKey="close_friends" fallback="Close Friends" />
            </span>
          )}
          {cleanPayload.storyPrivacyLabel && (
            <span className="opacity-85">
              ·{' '}
              <LiveText
                value={cleanPayload.storyPrivacyLabel}
                onCommit={(val) => onUpdatePayload({ storyPrivacyLabel: val })}
              />
            </span>
          )}
        </EditableComponent>
      )}
    </div>
  );

  const justifyClass =
    align === 'center'
      ? 'justify-center'
      : align === 'right'
        ? 'justify-end'
        : 'justify-between';

  return (
    <EditableComponent
      componentId="story-header"
      label="Story Header"
      className={`relative z-20 shrink-0 w-full flex items-center gap-2.5 ${justifyClass} ${
        hasVisualMedia ? 'text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.75)]' : theme.headerSurface
      }`}
    >
      {align === 'right' ? (
        <div className="flex items-center gap-2.5 min-w-0">
          {textStack}
          {avatarNode}
        </div>
      ) : align === 'center' ? (
        <div className="flex items-center gap-2.5 min-w-0 justify-center">
          {avatarNode}
          {textStack}
        </div>
      ) : (
        <>
          <div className="flex items-center gap-2.5 min-w-0">
            {avatarNode}
            {textStack}
          </div>
          {rightChrome ? (
            <div className="flex items-center gap-2 shrink-0">{rightChrome}</div>
          ) : (
            version === 'classic' &&
            isMessenger && (
              <span className="w-2 h-2 rounded-full bg-[#31A24C] shrink-0" title="Active" />
            )
          )}
        </>
      )}
    </EditableComponent>
  );
}

function StoryMediaBackground({
  panel,
  cleanPayload,
  theme,
}: {
  panel: Panel;
  cleanPayload: Panel['payload'];
  theme: StoryThemeMeta;
}) {
  const { editable, onUpdatePayload } = useLiveEdit();
  const videoFileRef = useRef<HTMLInputElement>(null);
  const compStyles = panel.style.componentStyles || {};
  const showMedia = cleanPayload.storyShowMedia !== false && !compStyles['story-bg']?.hidden;

  const mediaType =
    cleanPayload.storyMediaType ||
    (cleanPayload.storyVideoUrl ? 'video' : cleanPayload.storyMediaUrl ? 'image' : 'color');

  const hasImage = showMedia && mediaType === 'image' && Boolean(cleanPayload.storyMediaUrl);
  const hasVideo = showMedia && mediaType === 'video' && Boolean(cleanPayload.storyVideoUrl);
  const hasVisualMedia = hasImage || hasVideo;

  return (
    <>
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: cleanPayload.storyBgColor || theme.backdrop,
        }}
      />

      {showMedia && mediaType === 'video' && (
        <div
          onClick={
            editable
              ? (e) => {
                  e.stopPropagation();
                  videoFileRef.current?.click();
                }
              : undefined
          }
          data-stop-canvas-drag={editable ? 'true' : undefined}
          className="absolute inset-0 z-0 w-full h-full overflow-hidden group/vid"
        >
          {cleanPayload.storyVideoUrl ? (
            <video
              src={cleanPayload.storyVideoUrl}
              autoPlay
              loop
              muted
              playsInline
              className="w-full h-full object-cover"
            />
          ) : (
            editable && (
              <div className="w-full h-full flex flex-col items-center justify-center text-white/45 gap-1.5 cursor-pointer">
                <Film className="w-7 h-7" />
                <span className="text-[11px] font-medium">Click to upload video</span>
              </div>
            )
          )}
          {editable && (
            <>
              <input
                ref={videoFileRef}
                type="file"
                accept="video/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const url = URL.createObjectURL(file);
                  onUpdatePayload({ storyVideoUrl: url, storyMediaType: 'video' });
                  e.target.value = '';
                }}
              />
              {cleanPayload.storyVideoUrl && (
                <button
                  type="button"
                  data-stop-canvas-drag="true"
                  onClick={(e) => {
                    e.stopPropagation();
                    onUpdatePayload({ storyVideoUrl: '' });
                  }}
                  className="opacity-0 group-hover/vid:opacity-100 transition-opacity absolute bottom-16 right-2 z-20 px-2 py-1 rounded-lg bg-black/75 text-rose-300 text-[10px] font-semibold border border-white/20"
                >
                  Remove Video
                </button>
              )}
            </>
          )}
        </div>
      )}

      {showMedia && mediaType === 'image' && (
        <div className="absolute inset-0 z-0 overflow-hidden">
          <EditableImage
            componentId="story-bg"
            src={cleanPayload.storyMediaUrl}
            alt="Story background"
            onChangeUrl={(url) =>
              onUpdatePayload({ storyMediaUrl: url, storyMediaType: url ? 'image' : 'color' })
            }
            className="w-full h-full"
            imgClassName="w-full h-full object-cover"
            actionClassName="bottom-14 right-3"
          />
        </div>
      )}

      {hasVisualMedia && (
        <div
          className={`absolute inset-0 z-[1] pointer-events-none ${
            cleanPayload.storyVersion === 'pov'
              ? 'bg-gradient-to-b from-black/75 via-black/50 to-black/80'
              : 'bg-gradient-to-b from-black/65 via-black/10 to-black/75'
          }`}
        />
      )}
    </>
  );
}

function StoryInteractiveBlocks({
  panel,
  cleanPayload,
  theme,
}: {
  panel: Panel;
  cleanPayload: Panel['payload'];
  theme: StoryThemeMeta;
}) {
  const payload = cleanPayload;
  const { onUpdatePayload } = useLiveEdit();
  const compStyles = panel.style.componentStyles || {};

  const showMusic =
    payload.storyShowMusicSticker !== false &&
    !compStyles['story-music-block']?.hidden &&
    (Boolean(payload.storyMusicTrack) || Boolean(payload.storyLyrics) || payload.storyShowMusicSticker === true);

  const showStickers =
    payload.storyShowStickers !== false && !compStyles['story-stickers-wrap']?.hidden;

  const hasChips =
    showStickers &&
    Boolean(
      payload.storyLocation ||
        payload.storyLinkLabel ||
        payload.storyMentions ||
        payload.storyHashtags
    );

  const hasInteractiveSticker =
    showStickers && Boolean(payload.storyStickerType && payload.storyStickerType !== 'none');

  if (!showMusic && !hasChips && !hasInteractiveSticker) return null;

  return (
    <div className="space-y-2.5 w-full">
      {/* Optional Compact Music Sticker */}
      {showMusic && (
        <EditableComponent
          componentId="story-music-block"
          label="Music Sticker"
          className="group/blk relative rounded-2xl bg-black/55 backdrop-blur-md border border-white/15 px-3 py-2 text-white shadow-lg"
        >
          <StoryBlockRemoveBtn
            onRemove={() =>
              onUpdatePayload({
                storyShowMusicSticker: false,
                storyMusicTrack: '',
                storyMusicArtist: '',
                storyLyrics: '',
                storyMusicAlbumArt: '',
              })
            }
          />
          <div className="flex items-center gap-2.5">
            <EditableImage
              componentId="story-music-art"
              src={payload.storyMusicAlbumArt}
              alt="Album"
              onChangeUrl={(url) => onUpdatePayload({ storyMusicAlbumArt: url })}
              className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 overflow-hidden"
              placeholder={
                <div
                  className="w-full h-full flex items-center justify-center"
                  style={{ backgroundColor: theme.accent }}
                >
                  <Music2 className="w-4 h-4 text-slate-950" />
                </div>
              }
            />
            <div className="min-w-0 flex-1">
              <div className="text-[12px] font-bold truncate">
                <LiveText
                  componentId="story-music-title"
                  value={payload.storyMusicTrack}
                  onCommit={(val) => onUpdatePayload({ storyMusicTrack: val })}
                  placeholder="Song title..."
                />
              </div>
              {(payload.storyMusicArtist || payload.storyShowMusicSticker) && (
                <div className="text-[10.5px] text-white/75 truncate">
                  <LiveText
                    componentId="story-music-artist"
                    value={payload.storyMusicArtist || ''}
                    onCommit={(val) => onUpdatePayload({ storyMusicArtist: val })}
                    placeholder="Artist..."
                    hidePlaceholderWhenClean
                  />
                </div>
              )}
            </div>
          </div>
          {payload.storyLyrics && (
            <div className="mt-1.5 pt-1.5 border-t border-white/10 text-[11.5px] italic text-white/90 text-center leading-snug">
              <LiveText
                componentId="story-lyrics"
                value={payload.storyLyrics}
                onCommit={(val) => onUpdatePayload({ storyLyrics: val })}
                multiline
              />
            </div>
          )}
        </EditableComponent>
      )}

      {/* Optional Mentions / Hashtags / Location / Link Stickers */}
      {hasChips && (
        <div className="flex flex-wrap items-center justify-center gap-1.5">
          {payload.storyLocation && (
            <EditableComponent
              componentId="story-location-chip"
              label="Location Sticker"
              className="group/blk relative inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white text-slate-900 text-[11px] font-extrabold tracking-wide shadow-md"
            >
              <StoryBlockRemoveBtn onRemove={() => onUpdatePayload({ storyLocation: '' })} />
              <MapPin className="w-3 h-3 text-rose-500 shrink-0" />
              <LiveText
                value={payload.storyLocation}
                onCommit={(val) => onUpdatePayload({ storyLocation: val })}
              />
            </EditableComponent>
          )}
          {payload.storyLinkLabel && (
            <EditableComponent
              componentId="story-link-chip"
              label="Link Sticker"
              className="group/blk relative inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white text-[#007AFF] text-[11px] font-bold shadow-md"
            >
              <StoryBlockRemoveBtn
                onRemove={() => onUpdatePayload({ storyLinkLabel: '', storyLinkUrl: '' })}
              />
              <Link2 className="w-3 h-3 shrink-0" />
              <LiveText
                value={payload.storyLinkLabel}
                onCommit={(val) => onUpdatePayload({ storyLinkLabel: val })}
              />
            </EditableComponent>
          )}
          {payload.storyMentions && (
            <EditableComponent
              componentId="story-mentions-chip"
              label="Mentions"
              className="group/blk relative inline-flex items-center px-2.5 py-1 rounded-md bg-black/55 text-sky-300 text-[11.5px] font-semibold backdrop-blur-sm"
            >
              <StoryBlockRemoveBtn onRemove={() => onUpdatePayload({ storyMentions: '' })} />
              <LiveText
                value={payload.storyMentions}
                onCommit={(val) => onUpdatePayload({ storyMentions: val })}
              />
            </EditableComponent>
          )}
          {payload.storyHashtags && (
            <EditableComponent
              componentId="story-hashtags-chip"
              label="Hashtags"
              className="group/blk relative inline-flex items-center px-2.5 py-1 rounded-md bg-black/55 text-amber-200 text-[11.5px] font-semibold backdrop-blur-sm"
            >
              <StoryBlockRemoveBtn onRemove={() => onUpdatePayload({ storyHashtags: '' })} />
              <LiveText
                value={payload.storyHashtags}
                onCommit={(val) => onUpdatePayload({ storyHashtags: val })}
              />
            </EditableComponent>
          )}
        </div>
      )}

      {/* Interactive Poll / Question / Countdown / Emoji Slider */}
      {showStickers && payload.storyStickerType === 'poll' && (
        <EditableComponent
          componentId="story-poll-sticker"
          label="Poll Sticker"
          className="group/blk relative mx-auto w-[88%] rounded-2xl overflow-visible shadow-xl bg-white text-slate-900"
        >
          <StoryBlockRemoveBtn onRemove={() => onUpdatePayload({ storyStickerType: 'none' })} />
          <div className="rounded-2xl overflow-hidden">
            <div className="bg-slate-900 text-white px-3 py-2 text-center font-bold text-[12.5px]">
              <LiveText
                value={payload.storyStickerPrompt || 'Poll question'}
                onCommit={(val) => onUpdatePayload({ storyStickerPrompt: val })}
              />
            </div>
            <div className="grid grid-cols-2 divide-x divide-slate-200 text-[12.5px] font-bold">
              <div className="py-2 text-center">
                <LiveText
                  value={payload.storyStickerOptionA || 'Yes'}
                  onCommit={(val) => onUpdatePayload({ storyStickerOptionA: val })}
                />
              </div>
              <div className="py-2 text-center">
                <LiveText
                  value={payload.storyStickerOptionB || 'No'}
                  onCommit={(val) => onUpdatePayload({ storyStickerOptionB: val })}
                />
              </div>
            </div>
          </div>
        </EditableComponent>
      )}

      {showStickers && payload.storyStickerType === 'question' && (
        <EditableComponent
          componentId="story-question-sticker"
          label="Question Sticker"
          className="group/blk relative mx-auto w-[88%] rounded-2xl bg-white text-slate-900 p-3 shadow-xl text-center space-y-1.5"
        >
          <StoryBlockRemoveBtn onRemove={() => onUpdatePayload({ storyStickerType: 'none' })} />
          <div className="text-[12.5px] font-bold">
            <LiveText
              value={payload.storyStickerPrompt || 'Ask a question'}
              onCommit={(val) => onUpdatePayload({ storyStickerPrompt: val })}
            />
          </div>
          <div className="rounded-xl bg-slate-100 py-2 px-3 text-[11.5px] text-slate-500">
            <LiveText
              value={payload.storyStickerOptionA || 'Write your answer...'}
              onCommit={(val) => onUpdatePayload({ storyStickerOptionA: val })}
            />
          </div>
        </EditableComponent>
      )}

      {showStickers && payload.storyStickerType === 'countdown' && (
        <EditableComponent
          componentId="story-countdown-sticker"
          label="Countdown Sticker"
          className="group/blk relative mx-auto w-[84%] rounded-2xl bg-zinc-900/95 border border-white/15 text-white p-3 shadow-xl text-center"
        >
          <StoryBlockRemoveBtn onRemove={() => onUpdatePayload({ storyStickerType: 'none' })} />
          <div className="flex items-center justify-center gap-1 text-[10.5px] font-bold uppercase tracking-wider text-sky-300">
            <Timer className="w-3.5 h-3.5" />
            <LiveText
              value={payload.storyCountdownTitle || payload.storyStickerPrompt || 'Countdown'}
              onCommit={(val) => onUpdatePayload({ storyCountdownTitle: val })}
            />
          </div>
          <div className="text-[19px] font-extrabold font-mono-nums mt-0.5 tracking-tight">
            <LiveText
              value={payload.storyCountdownTime || '02h : 14m : 09s'}
              onCommit={(val) => onUpdatePayload({ storyCountdownTime: val })}
            />
          </div>
        </EditableComponent>
      )}

      {showStickers && payload.storyStickerType === 'slider' && (
        <EditableComponent
          componentId="story-slider-sticker"
          label="Emoji Slider"
          className="group/blk relative mx-auto w-[86%] rounded-2xl bg-white text-slate-900 px-3.5 py-2.5 shadow-xl space-y-2"
        >
          <StoryBlockRemoveBtn onRemove={() => onUpdatePayload({ storyStickerType: 'none' })} />
          <div className="text-[12px] font-bold text-center">
            <LiveText
              value={payload.storyEmojiSliderPrompt || payload.storyStickerPrompt || 'Mood slider'}
              onCommit={(val) => onUpdatePayload({ storyEmojiSliderPrompt: val })}
            />
          </div>
          <div className="relative h-2 rounded-full bg-slate-200">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-400 via-rose-500 to-fuchsia-500"
              style={{ width: `${payload.storyEmojiSliderValue ?? 78}%` }}
            />
            <span
              className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 text-lg leading-none"
              style={{ left: `${payload.storyEmojiSliderValue ?? 78}%` }}
            >
              <LiveText
                value={payload.storyEmojiSliderEmoji || '🔥'}
                onCommit={(val) => onUpdatePayload({ storyEmojiSliderEmoji: val })}
              />
            </span>
          </div>
        </EditableComponent>
      )}
    </div>
  );
}

export function StoryTemplatesRenderer({
  panel,
  characters,
}: {
  panel: Panel;
  characters: Character[];
}) {
  const { payload: rawPayload, style, skin } = panel;
  const payload = sanitizeStoryPayload(rawPayload);
  const isDark = panel.appearance === 'dark';
  const { editable, onUpdatePayload, onUpdateStyle, onUpdateCharacter } = useLiveEdit();
  const char =
    characters.find((c) => c.id === payload.storyCharacterId) || characters[0];
  const segments = Math.min(8, Math.max(1, payload.storyProgressSegments ?? 3));
  const activeSeg = Math.min(segments - 1, Math.max(0, payload.storyActiveSegment ?? 0));

  const defaultCaption =
    payload.storyCaption ||
    "some stories aren't meant to be finished. they're only meant to be remembered.";

  // 1. STORY VIEWS (IG / MESSENGER)
  if (skin === 'story-views-ig' || skin === 'story-views-msg') {
    const isIgViews = skin === 'story-views-ig';
    const viewers =
      payload.storyViewers && payload.storyViewers.length > 0
        ? payload.storyViewers
        : characters.slice(0, 5).map((c, idx) => ({
            id: c.id,
            characterId: c.id,
            name: c.name,
            username: getCharacterHandle(c, isIgViews ? 'instagram-dm' : 'messenger'),
            avatarUrl: c.avatarUrl,
            reaction: idx === 0 ? '❤️' : idx === 1 ? '😮' : idx === 2 ? '👍' : '',
            time: `${idx + 1}m`,
          }));

    return (
      <div
        className={`w-full min-h-[600px] h-auto flex flex-col justify-between select-none ${
          isDark
            ? isIgViews
              ? 'bg-[#000000] text-white'
              : 'bg-[#18191A] text-white'
            : 'bg-white text-slate-900'
        }`}
      >
        <div>
          {style.showStatusBar && (
            <IosStatusBar time={style.statusBarTime} isDark={isDark} style={style} />
          )}

          {/* Top Story Preview Strip */}
          <div
            className={`px-4 pt-3 pb-4 flex items-center justify-center gap-3 border-b ${
              isDark ? 'border-white/[0.08] bg-[#0B0C0E]' : 'border-slate-200 bg-slate-50'
            }`}
          >
            <div className="relative w-[68px] aspect-[9/16] rounded-xl overflow-hidden bg-zinc-900 ring-2 ring-white/25 shadow-lg shrink-0">
              <EditableImage
                componentId="sv-thumb"
                src={payload.storyMediaUrl}
                alt="Story preview"
                onChangeUrl={(url) => onUpdatePayload({ storyMediaUrl: url })}
                className="w-full h-full flex items-center justify-center text-[10px] text-white/60"
                placeholder={
                  <div className="w-full h-full bg-gradient-to-br from-zinc-800 to-zinc-950 flex items-center justify-center p-1 text-center text-[9px] text-white/60">
                    Story
                  </div>
                }
              />
            </div>

            <div className="w-[54px] aspect-[9/16] rounded-xl border border-dashed border-current/20 flex flex-col items-center justify-center gap-1 opacity-55 shrink-0">
              <Plus className="w-4 h-4" />
              <span className="text-[9px] font-medium">Add</span>
            </div>
          </div>

          {/* Views Summary Header */}
          <div className="px-4 py-3 flex items-center justify-between border-b border-current/[0.08]">
            <div className="flex items-center gap-2 font-semibold text-[15px]">
              <Eye
                className={`w-[18px] h-[18px] shrink-0 ${
                  isIgViews ? '' : 'text-[#0084FF]'
                }`}
                strokeWidth={2}
              />
              <LiveText
                componentId="sv-count"
                value={payload.storyViewCount || '148'}
                onCommit={(val) => onUpdatePayload({ storyViewCount: val })}
                className="tabular-nums font-bold text-[15.5px]"
              />
              <span className="text-[13px] opacity-65 font-normal">
                <LiveUiLabel
                  labelKey={isIgViews ? 'sv_viewers' : 'sv_viewed_by'}
                  fallback={isIgViews ? 'Viewers' : 'Viewed by'}
                />
              </span>
            </div>
            <div className="flex items-center gap-3.5">
              {isIgViews ? (
                <>
                  <Share2 className="w-4 h-4 opacity-75" strokeWidth={1.85} />
                  <Trash2 className="w-4 h-4 opacity-75" strokeWidth={1.85} />
                </>
              ) : (
                <LiveText
                  value={payload.storyPrivacyLabel || 'Friends'}
                  onCommit={(val) => onUpdatePayload({ storyPrivacyLabel: val })}
                  className="text-[11.5px] font-semibold px-2 py-0.5 rounded-full bg-[#0084FF]/15 text-[#0084FF]"
                />
              )}
              <X className="w-4 h-4 opacity-75" strokeWidth={2} />
            </div>
          </div>

          {/* Viewer List */}
          <div className="px-4 py-2 space-y-3">
            {viewers.map((v) => {
              const linked = characters.find((c) => c.id === v.characterId);
              return (
                <div key={v.id} className="flex items-center justify-between gap-2.5">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="relative shrink-0">
                      <div
                        className={`p-[1.5px] rounded-full ${
                          isIgViews
                            ? 'bg-gradient-to-tr from-[#FEDA75] via-[#D62976] to-[#4F5BD5]'
                            : 'bg-[#0084FF]'
                        }`}
                      >
                        <div
                          className={`p-[1.5px] rounded-full ${
                            isDark ? (isIgViews ? 'bg-black' : 'bg-[#18191A]') : 'bg-white'
                          }`}
                        >
                          <AvatarCircle character={linked} src={v.avatarUrl} name={v.name} size={40} />
                        </div>
                      </div>
                      {v.reaction && (
                        <span
                          className={`absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full flex items-center justify-center text-[11px] leading-none shadow ${
                            isDark ? 'bg-[#1E2126] ring-1 ring-black' : 'bg-white ring-1 ring-slate-200'
                          }`}
                        >
                          <LiveText
                            value={v.reaction}
                            onCommit={(val) =>
                              onUpdatePayload({
                                storyViewers: viewers.map((it) =>
                                  it.id === v.id ? { ...it, reaction: val } : it
                                ),
                              })
                            }
                          />
                        </span>
                      )}
                      {!isIgViews && !v.reaction && (
                        <span
                          className={`absolute bottom-0 right-0 w-3 h-3 rounded-full bg-[#31A24C] border-2 ${
                            isDark ? 'border-[#18191A]' : 'border-white'
                          }`}
                        />
                      )}
                    </div>

                    <div className="min-w-0">
                      <div className="text-[13.5px] font-semibold truncate leading-tight">
                        <LiveText
                          value={isIgViews ? v.username || v.name : v.name}
                          onCommit={(val) =>
                            onUpdatePayload({
                              storyViewers: viewers.map((it) =>
                                it.id === v.id
                                  ? isIgViews
                                    ? { ...it, username: val }
                                    : { ...it, name: val }
                                  : it
                              ),
                            })
                          }
                        />
                      </div>
                      <div className="text-[11.5px] opacity-60 truncate mt-0.5 leading-tight">
                        <LiveText
                          value={isIgViews ? v.name : v.time || 'Seen'}
                          onCommit={(val) =>
                            onUpdatePayload({
                              storyViewers: viewers.map((it) =>
                                it.id === v.id
                                  ? isIgViews
                                    ? { ...it, name: val }
                                    : { ...it, time: val }
                                  : it
                              ),
                            })
                          }
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <IgSendPlaneSvg
                      className={`w-[18px] h-[18px] ${
                        isIgViews ? 'opacity-75' : 'text-[#0084FF]'
                      }`}
                    />
                    <MoreHorizontal className="w-4 h-4 opacity-60" strokeWidth={1.85} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {style.showBottomPanel && <SafeAreaHomeBar isDark={isDark} />}
      </div>
    );
  }

  // 2. IG INSTANT
  if (skin === 'ig-instant') {
    const version = payload.igInstantVersion || 'reactions';
    if (version === 'capture') {
      return (
        <div className="w-full min-h-[580px] bg-black text-white flex flex-col justify-between px-4 py-4 select-none">
          <div className="flex items-center justify-between px-1">
            <X className="w-5 h-5 text-white shrink-0" strokeWidth={1.85} />
            <LiveText
              value={payload.igInstantTitle || 'New instant'}
              onCommit={(val) => onUpdatePayload({ igInstantTitle: val })}
              className="text-[15.5px] font-bold tracking-tight text-white"
            />
            <span className="w-5" />
          </div>

          <div className="my-auto py-4 flex items-center justify-center">
            <div
              className={`w-[88%] aspect-square rounded-[52px] overflow-hidden bg-zinc-900 relative flex items-center justify-center ${
                payload.storyCloseFriends ? 'ring-2 ring-[#22C55E]' : ''
              }`}
            >
              <EditableImage
                componentId="igi-capture-media"
                src={payload.storyMediaUrl}
                alt="New instant"
                onChangeUrl={(url) => onUpdatePayload({ storyMediaUrl: url })}
                className="w-full h-full flex items-center justify-center"
                placeholder={
                  <div className="flex flex-col items-center justify-center text-white/40 px-4 text-center">
                    <Camera className="w-10 h-10 mb-2" strokeWidth={1.85} />
                    <LiveUiLabel
                      labelKey="igi_upload_hint"
                      fallback="Click to add photo"
                      className="text-[11.5px] font-medium"
                    />
                  </div>
                }
              />
              {payload.storyCloseFriends && (
                <span className="absolute top-3.5 right-4 px-2 py-0.5 rounded-full bg-[#22C55E] text-black text-[10px] font-bold">
                  <LiveUiLabel labelKey="close_friends" fallback="Close Friends" />
                </span>
              )}
            </div>
          </div>

          <div className="pb-2 pt-2 flex flex-col items-center gap-3">
            <div className="flex items-center justify-center gap-9">
              <button
                type="button"
                data-stop-canvas-drag="true"
                onClick={() => onUpdatePayload({ igInstantFlashOn: !payload.igInstantFlashOn })}
                className="w-11 h-11 rounded-full bg-[#1C1C1E] flex items-center justify-center cursor-pointer"
              >
                {payload.igInstantFlashOn ? (
                  <Zap className="w-5 h-5 text-amber-300" strokeWidth={1.85} />
                ) : (
                  <ZapOff className="w-5 h-5 text-white" strokeWidth={1.85} />
                )}
              </button>
              <div className="w-[74px] h-[74px] rounded-full border-[4px] border-white/30 p-1 flex items-center justify-center">
                <div className="w-full h-full rounded-full bg-white" />
              </div>
              <div className="w-11 h-11 rounded-full bg-[#1C1C1E] flex items-center justify-center">
                <RefreshCw className="w-5 h-5 text-white" strokeWidth={1.85} />
              </div>
            </div>
            {style.showBottomPanel && <SafeAreaHomeBar isDark />}
          </div>
        </div>
      );
    }

    const reactions =
      payload.igInstantReactions !== undefined
        ? payload.igInstantReactions
        : characters.slice(0, 2).map((c, idx) => ({
            id: `fallback_${c.id}`,
            characterId: c.id,
            emoji: idx === 0 ? '😍' : '❤️',
            subtitle: '',
          }));

    const stripCandidates = [payload.storyMediaUrl || '', ...(payload.igInstantStripUrls || [])].filter(
      (_, i) => i < 5
    );
    const stripSlots = Array.from({ length: Math.max(4, stripCandidates.length) }, (_, idx) => stripCandidates[idx] || '');
    const activeThumbIdx = payload.igInstantActiveThumbIndex ?? 0;

    return (
      <div className="w-full min-h-[600px] bg-black text-white flex flex-col justify-between pt-2 pb-3 select-none">
        <div>
          <div className="px-4 pb-1 flex items-center justify-between">
            <X className="w-5 h-5 text-white/85 shrink-0" strokeWidth={1.85} />
            {payload.storyCloseFriends && (
              <span className="px-2 py-0.5 rounded-full bg-[#22C55E]/20 text-[#4ADE80] text-[10px] font-bold">
                <LiveUiLabel labelKey="close_friends" fallback="Close Friends" />
              </span>
            )}
          </div>
          <div className="px-4 pt-1 flex justify-center">
            <div
              className={`w-[80%] aspect-square rounded-[52px] overflow-hidden bg-zinc-900 flex items-center justify-center ${
                payload.storyCloseFriends ? 'ring-2 ring-[#22C55E]' : ''
              }`}
            >
              <EditableImage
                componentId="igi-main-media"
                src={payload.storyMediaUrl}
                alt="IG Instant"
                onChangeUrl={(url) => onUpdatePayload({ storyMediaUrl: url })}
                className="w-full h-full flex items-center justify-center"
                placeholder={
                  <div className="flex flex-col items-center justify-center text-white/40 px-4 text-center">
                    <Camera className="w-10 h-10 mb-2" strokeWidth={1.85} />
                    <LiveUiLabel
                      labelKey="igi_upload_hint"
                      fallback="Click to add photo"
                      className="text-[11.5px] font-medium"
                    />
                  </div>
                }
              />
            </div>
          </div>

          <div className="px-5 pt-5">
            <div className="text-[15.5px] font-bold text-white mb-3">
              <LiveUiLabel labelKey="igi_reactions_title" fallback="Reactions" />
            </div>
            {reactions.length === 0 ? (
              <div className="text-[12.5px] text-white/45 py-3">
                <LiveUiLabel labelKey="igi_no_reactions" fallback="No reactions yet." />
              </div>
            ) : (
              <div className="space-y-3">
                {reactions.map((rx) => {
                  const reactor = characters.find((c) => c.id === rx.characterId) || characters[0];
                  return (
                    <div key={rx.id} className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="relative shrink-0">
                          <AvatarCircle character={reactor} size={42} />
                          <span className="absolute -bottom-0.5 -right-0.5 w-[20px] h-[20px] rounded-full bg-black flex items-center justify-center text-[12px] leading-none">
                            <LiveText
                              value={rx.emoji || '❤️'}
                              onCommit={(val) =>
                                onUpdatePayload({
                                  igInstantReactions: reactions.map((it) =>
                                    it.id === rx.id ? { ...it, emoji: val } : it
                                  ),
                                })
                              }
                            />
                          </span>
                        </div>
                        <div className="min-w-0">
                          <div className="text-[13.5px] font-semibold text-white truncate leading-tight">
                            <LiveText
                              value={getCharacterHandle(reactor, 'instagram-dm')}
                              onCommit={(val) =>
                                reactor && onUpdateCharacter(reactor.id, { username: val })
                              }
                            />
                          </div>
                          {rx.subtitle && (
                            <div className="text-[11.5px] text-white/55 truncate mt-0.5 leading-tight">
                              <LiveText
                                value={rx.subtitle}
                                onCommit={(val) =>
                                  onUpdatePayload({
                                    igInstantReactions: reactions.map((it) =>
                                      it.id === rx.id ? { ...it, subtitle: val } : it
                                    ),
                                  })
                                }
                              />
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-3.5 text-white/90 shrink-0">
                        <MoreHorizontal className="w-4 h-4 shrink-0" strokeWidth={1.85} />
                        <IgSendPlaneSvg className="w-4 h-4 shrink-0" />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="space-y-2">
          <div className="px-4 pt-5 flex items-center justify-end gap-2 overflow-hidden">
            {stripSlots.map((thumbUrl, idx) => (
              <div
                key={`strip_${idx}`}
                data-stop-canvas-drag="true"
                onClick={() => onUpdatePayload({ igInstantActiveThumbIndex: idx })}
                className={`w-11 h-11 rounded-[12px] overflow-hidden bg-zinc-900 shrink-0 cursor-pointer ${
                  idx === activeThumbIdx ? 'ring-2 ring-white opacity-100' : 'opacity-40 border border-white/10'
                }`}
              >
                {thumbUrl ? (
                  <img src={thumbUrl} alt={`Instant ${idx + 1}`} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-zinc-800 to-zinc-950" />
                )}
              </div>
            ))}
          </div>
          {style.showBottomPanel && <SafeAreaHomeBar isDark />}
        </div>
      </div>
    );
  }

  // 3. STYLE 4 · BEREAL (Pure #000000 Dual-Camera + RealMoji Reactions)
  if (skin === 'bereal') {
    return (
      <div className="w-full min-h-[640px] h-auto bg-black text-white flex flex-col justify-between px-3.5 pb-2 select-none">
        <div>
          {style.showStatusBar && (
            <div className="-mx-3.5">
              <IosStatusBar time={style.statusBarTime} isDark style={style} />
            </div>
          )}

          <div className="py-2 flex items-center justify-between">
            <ArrowLeft className="w-5 h-5 opacity-85" strokeWidth={2} />
            <div className="text-center">
              <div className="text-[18px] font-extrabold tracking-tight leading-tight">
                <LiveUiLabel labelKey="bereal_brand" fallback="BeReal." />
              </div>
              <div className="text-[11px] text-white/60 flex items-center justify-center gap-1">
                <LiveText
                  value={char?.name || 'User'}
                  onCommit={(val) => char && onUpdateCharacter(char.id, { name: val })}
                />
                <span>·</span>
                <LiveText
                  value={payload.storyTimestamp || '2h late'}
                  onCommit={(val) => onUpdatePayload({ storyTimestamp: val })}
                />
              </div>
            </div>
            <MoreHorizontal className="w-5 h-5 opacity-85" strokeWidth={2} />
          </div>

          <div className="relative aspect-[3/4] rounded-[22px] overflow-hidden bg-zinc-900 my-1">
            <EditableImage
              componentId="bereal-rear"
              src={payload.storyMediaUrl}
              alt="BeReal rear"
              onChangeUrl={(url) => onUpdatePayload({ storyMediaUrl: url })}
              className="w-full h-full flex items-center justify-center"
              placeholder={
                <div className="w-full h-full flex flex-col items-center justify-center text-white/40 p-6 text-center">
                  <Camera className="w-10 h-10 mb-2" strokeWidth={1.85} />
                  <LiveUiLabel labelKey="bereal_upload_hint" fallback="Click to upload photo" className="text-xs" />
                </div>
              }
            />
            <div className="absolute top-3 left-3 w-[94px] aspect-[3/4] rounded-[16px] overflow-hidden border-[2.5px] border-black shadow-2xl bg-zinc-800 flex items-center justify-center">
              <EditableImage
                componentId="bereal-front"
                src={char?.avatarUrl}
                alt="Front selfie"
                onChangeUrl={(url) => char && onUpdateCharacter(char.id, { avatarUrl: url })}
                className="w-full h-full flex items-center justify-center"
                placeholder={<AvatarCircle character={char} size={52} />}
              />
            </div>
          </div>

          <div className="pt-2.5 px-1 text-center">
            <LiveText
              componentId="bereal-caption"
              as="div"
              value={defaultCaption}
              onCommit={(val) => onUpdatePayload({ storyCaption: val })}
              placeholder="Add a caption..."
              multiline
              className="text-[13.5px] leading-[1.45] text-white/95"
            />
          </div>
        </div>

        <div className="pt-3 space-y-2">
          <div className="flex items-center justify-center gap-2.5">
            {['⚡', '👍', '😍', '😂'].map((em) => (
              <span
                key={em}
                className="w-10 h-10 rounded-full bg-[#1C1C1E] border border-white/10 flex items-center justify-center text-[17px]"
              >
                {em}
              </span>
            ))}
            <span className="w-10 h-10 rounded-full bg-white text-black flex items-center justify-center font-bold">
              <Plus className="w-4 h-4 stroke-[2.5]" />
            </span>
          </div>
          {style.showBottomPanel && <SafeAreaHomeBar isDark />}
        </div>
      </div>
    );
  }

  // 4. NATIVE STORY TEMPLATES (Style 1 IG Story, Style 2 TikTok Story, Style 3 FB Story, + Discord/Messenger/Snap/Custom)
  const version: StoryNotesVersion = payload.storyVersion || 'classic';
  const theme = getStoryThemeMeta(skin, isDark, payload.storyCloseFriends);
  const compStyles = style.componentStyles || {};
  const showText = payload.storyShowText !== false && !compStyles['story-text-block']?.hidden;
  const showProgressBar = payload.storyShowProgressBar !== false;
  const showChrome = payload.storyShowChrome !== false;

  const isIg = skin === 'ig-story';
  const isTikTok = skin === 'tiktok-story';
  const isFb = skin === 'fb-story';
  const isMessenger = skin === 'messenger-story';
  const isSnap = skin === 'snapchat-story';
  const isDiscord = skin === 'discord-story';

  const hasVisualMedia = hasStoryVisualMedia(panel, payload);
  const showHeaderAvatar =
    payload.storyShowAvatar !== false && !compStyles['story-header-avatar']?.hidden;
  const showHeaderUsername =
    payload.storyShowUsername !== false && !compStyles['story-header-username']?.hidden;
  const showHeaderTimestamp =
    payload.storyShowTimestamp !== false && !compStyles['story-header-timestamp']?.hidden;
  const headerAlign: StoryHeaderAlign = payload.storyHeaderAlign || 'left';

  const containerMinHeight =
    version === 'pov'
      ? 'min-h-[480px]'
      : version === 'minimal'
        ? 'min-h-[480px]'
        : 'min-h-[640px]';

  // STYLE 2 · TIKTOK STORY (Top Profile + Username Placement, Distinct TikTok Vertical Rail & Sound UI)
  if (isTikTok && version === 'classic') {
    const ttHandle = getCharacterHandle(char, 'tiktok-story');
    const ttAvatarNode = showHeaderAvatar && (
      <EditableComponent
        componentId="story-header-avatar"
        label="Profile Picture"
        className="shrink-0"
      >
        <div className="relative">
          <div className="p-[1.5px] rounded-full bg-gradient-to-tr from-[#25F4EE] via-[#FE2C55] to-[#25F4EE]">
            <div className="p-[1.5px] rounded-full bg-[#0B0B0F]">
              <AvatarCircle character={char} size={32} />
            </div>
          </div>
          <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-[#FE2C55] text-white flex items-center justify-center border border-[#0B0B0F]">
            <Plus className="w-2 h-2 stroke-[3]" />
          </span>
        </div>
      </EditableComponent>
    );
    const ttTextNode = (showHeaderUsername || showHeaderTimestamp) && (
      <div
        className={`min-w-0 flex flex-col ${
          headerAlign === 'center'
            ? 'items-center text-center'
            : headerAlign === 'right'
              ? 'items-end text-right'
              : 'items-start text-left'
        }`}
      >
        <div className="flex items-center gap-1.5 min-w-0 max-w-full">
          {showHeaderUsername && (
            <EditableComponent
              componentId="story-header-username"
              label="Username"
              className="flex items-center gap-1 text-[13.5px] font-bold leading-tight min-w-0"
            >
              <span>@</span>
              <LiveText
                componentId="story-username-text"
                value={ttHandle}
                onCommit={(val) =>
                  char && onUpdateCharacter(char.id, { username: val.replace(/^@+/, '') })
                }
                className="truncate"
              />
              <VerifiedOrPrivateBadge character={char} isDark />
            </EditableComponent>
          )}
          {showHeaderTimestamp && (
            <EditableComponent
              componentId="story-header-timestamp"
              label="Timestamp"
              className="text-[11.5px] text-white/70 font-normal shrink-0"
            >
              <LiveText
                componentId="story-timestamp-text"
                value={payload.storyTimestamp || '15h ago'}
                onCommit={(val) => onUpdatePayload({ storyTimestamp: val })}
              />
            </EditableComponent>
          )}
        </div>
      </div>
    );

    return (
      <div
        className={`w-full ${containerMinHeight} h-auto relative overflow-hidden flex flex-col justify-between select-none bg-[#0B0B0F] text-white`}
      >
        <StoryMediaBackground panel={panel} cleanPayload={payload} theme={theme} />

        {/* Top Bar: Progress + Profile & Username + TikTok Story Controls */}
        <div className="relative z-20 shrink-0 px-3.5 pt-3 pb-1 space-y-2.5">
          {style.showStatusBar && (
            <div className="-mx-3.5 -mt-3 mb-1">
              <IosStatusBar time={style.statusBarTime} isDark style={style} />
            </div>
          )}

          {showProgressBar && (
            <div className="flex gap-1.5">
              {Array.from({ length: segments }).map((_, idx) => (
                <div
                  key={idx}
                  data-stop-canvas-drag="true"
                  onClick={() => onUpdatePayload({ storyActiveSegment: idx })}
                  className="h-[2.5px] flex-1 rounded-full cursor-pointer"
                  style={{
                    backgroundColor: idx <= activeSeg ? '#FFFFFF' : 'rgba(255,255,255,0.28)',
                  }}
                />
              ))}
            </div>
          )}

          {(showHeaderAvatar || showHeaderUsername || showHeaderTimestamp) ? (
            <EditableComponent
              componentId="story-header"
              label="Story Header"
              className={`flex items-center gap-2.5 drop-shadow-[0_1px_3px_rgba(0,0,0,0.75)] ${
                headerAlign === 'center'
                  ? 'justify-center'
                  : headerAlign === 'right'
                    ? 'justify-end'
                    : 'justify-between'
              }`}
            >
              {headerAlign === 'right' ? (
                <div className="flex items-center gap-2.5 min-w-0">
                  {ttTextNode}
                  {ttAvatarNode}
                </div>
              ) : headerAlign === 'center' ? (
                <div className="flex items-center gap-2.5 min-w-0 justify-center">
                  {ttAvatarNode}
                  {ttTextNode}
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-2.5 min-w-0">
                    {ttAvatarNode}
                    {ttTextNode}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="px-2 py-0.5 rounded-full bg-white/15 backdrop-blur-md text-[10.5px] font-bold tracking-wide">
                      <LiveUiLabel labelKey="tt_story_badge" fallback="Story" />
                    </span>
                    <Search className="w-4 h-4 text-white/90" strokeWidth={2} />
                    <X className="w-5 h-5 text-white/95" strokeWidth={2.2} />
                  </div>
                </>
              )}
            </EditableComponent>
          ) : (
            <div className="flex items-center justify-between pt-0.5">
              <ArrowLeft className="w-5 h-5 text-white" strokeWidth={2} />
              <span className="px-3 py-0.5 rounded-full bg-white/15 backdrop-blur-md text-[12px] font-bold tracking-wide">
                <LiveUiLabel labelKey="tt_story_badge" fallback="Story" />
              </span>
              <Search className="w-5 h-5 text-white" strokeWidth={2} />
            </div>
          )}
        </div>

        {/* Center/Bottom Stage + TikTok Vertical Action Rail */}
        <div className="relative z-10 flex-1 flex items-end justify-between px-3.5 pb-3 pt-6 gap-2">
          {/* Bottom-Left TikTok Caption & Music Info */}
          <div className="flex-1 min-w-0 space-y-2 pb-1">
            {showText && (
              <LiveText
                componentId="story-caption-text"
                as="div"
                value={defaultCaption}
                onCommit={(val) => onUpdatePayload({ storyCaption: val })}
                multiline
                className="text-[13.5px] leading-[1.45] font-normal text-white/95 drop-shadow"
              />
            )}

            <StoryInteractiveBlocks panel={panel} cleanPayload={payload} theme={theme} />

            {payload.storyShowMusicSticker !== false && (
              <div className="flex items-center gap-1.5 text-[12px] text-white/90 font-medium pt-0.5">
                <TikTokNoteSvg className="w-3.5 h-3.5 text-[#25F4EE] shrink-0" />
                <span className="truncate">
                  {payload.storyMusicTrack || 'original sound'} · {payload.storyMusicArtist || ttHandle}
                </span>
              </div>
            )}
          </div>

          {/* Right Vertical TikTok Rail */}
          <div className="flex flex-col items-center gap-4 shrink-0 pb-1">
            <div className="flex flex-col items-center gap-0.5">
              <TikTokHeartFilledSvg className="w-7 h-7 text-white drop-shadow" />
              <LiveText
                value={payload.storyLikesCount || '1,284'}
                onCommit={(val) => onUpdatePayload({ storyLikesCount: val })}
                className="text-[11px] font-semibold"
              />
            </div>

            <div className="flex flex-col items-center gap-0.5">
              <TikTokCommentFilledSvg className="w-7 h-7 text-white drop-shadow" />
              <LiveText
                value={payload.storyCommentsCount || '46'}
                onCommit={(val) => onUpdatePayload({ storyCommentsCount: val })}
                className="text-[11px] font-semibold"
              />
            </div>

            <div className="flex flex-col items-center gap-0.5">
              <TikTokBookmarkFilledSvg className="w-6 h-6 text-white drop-shadow" />
              <span className="text-[10.5px] font-semibold">Save</span>
            </div>

            <div className="flex flex-col items-center gap-0.5">
              <TikTokShareFilledSvg className="w-7 h-7 text-white drop-shadow" />
              <LiveText
                value={payload.storySharesCount || '19'}
                onCommit={(val) => onUpdatePayload({ storySharesCount: val })}
                className="text-[11px] font-semibold"
              />
            </div>

            <div className="w-9 h-9 rounded-full bg-zinc-900 border-[6px] border-zinc-800 flex items-center justify-center shadow-lg">
              <TikTokNoteSvg className="w-3.5 h-3.5 text-white/80" />
            </div>
          </div>
        </div>

        {/* Bottom Comment Pill + Safe Area */}
        {(showChrome || style.showBottomPanel) && (
          <div className="relative z-10 shrink-0 px-3.5 pb-2 pt-1 bg-black/45">
            {showChrome && (
              <div className="rounded-full bg-white/15 backdrop-blur-md px-4 py-2 text-[12.5px] text-white/75 flex items-center justify-between">
                <LiveText
                  value={style.unsentDraft || 'Add comment...'}
                  onCommit={(val) => onUpdateStyle({ unsentDraft: val })}
                />
                <span className="text-[14px]">😊</span>
              </div>
            )}
            {style.showBottomPanel && <SafeAreaHomeBar isDark />}
          </div>
        )}
      </div>
    );
  }

  const headerTextInk = hasVisualMedia || isDark ? 'text-white' : theme.headerSurface;
  const headerMutedInk = hasVisualMedia || isDark ? 'text-white/75' : theme.mutedTextColor;
  const hasTopMusicSubtitle =
    payload.storyShowMusicSticker !== false &&
    Boolean(payload.storyMusicTrack || payload.storyMusicArtist);

  const igFbAvatarNode = showHeaderAvatar && (
    <EditableComponent
      componentId="story-header-avatar"
      label="Profile Picture"
      className="shrink-0"
    >
      <div
        className={`p-[2px] rounded-full shrink-0 ${
          isFb
            ? 'bg-[#1877F2]'
            : payload.storyCloseFriends
              ? 'bg-[#22C55E]'
              : 'bg-gradient-to-tr from-[#FEDA75] via-[#D62976] to-[#4F5BD5]'
        }`}
      >
        <div
          className={`p-[1.5px] rounded-full ${
            hasVisualMedia || isDark ? 'bg-[#121216]' : 'bg-white'
          }`}
        >
          <AvatarCircle character={char} size={32} />
        </div>
      </div>
    </EditableComponent>
  );

  const igFbTextNode = (showHeaderUsername || showHeaderTimestamp || (isIg && hasTopMusicSubtitle)) && (
    <div
      className={`min-w-0 flex flex-col ${
        headerAlign === 'center'
          ? 'items-center text-center'
          : headerAlign === 'right'
            ? 'items-end text-right'
            : 'items-start text-left'
      }`}
    >
      {(showHeaderUsername || (isIg && showHeaderTimestamp)) && (
        <div className="flex items-center gap-1.5 text-[13.5px] font-bold leading-tight min-w-0 max-w-full">
          {showHeaderUsername && (
            <EditableComponent
              componentId="story-header-username"
              label="Username"
              className="flex items-center gap-1 min-w-0"
            >
              <LiveText
                componentId="story-username-text"
                value={
                  isIg
                    ? getCharacterHandle(char, 'ig-story')
                    : char?.displayName || char?.name || 'Author'
                }
                onCommit={(val) => {
                  if (!char) return;
                  if (isIg) {
                    onUpdateCharacter(char.id, { username: val.replace(/^@+/, '') });
                  } else {
                    onUpdateCharacter(char.id, { displayName: val });
                  }
                }}
                className="truncate"
              />
              <VerifiedOrPrivateBadge character={char} isDark={hasVisualMedia || isDark} />
            </EditableComponent>
          )}
          {isIg && showHeaderTimestamp && (
            <EditableComponent
              componentId="story-header-timestamp"
              label="Timestamp"
              className={`text-[12px] font-normal shrink-0 ${headerMutedInk}`}
            >
              <LiveText
                componentId="story-timestamp-text"
                value={payload.storyTimestamp || '16h'}
                onCommit={(val) => onUpdatePayload({ storyTimestamp: val })}
              />
            </EditableComponent>
          )}
        </div>
      )}

      {isIg && hasTopMusicSubtitle && (
        <div className={`flex items-center gap-1 text-[11px] leading-tight mt-0.5 min-w-0 max-w-full ${headerMutedInk}`}>
          <Music2 className="w-2.5 h-2.5 shrink-0 opacity-90" />
          <span className="truncate">
            {payload.storyMusicArtist ? (
              <>
                <LiveText
                  value={payload.storyMusicArtist}
                  onCommit={(val) => onUpdatePayload({ storyMusicArtist: val })}
                />
                {payload.storyMusicTrack ? ' · ' : ''}
              </>
            ) : null}
            {payload.storyMusicTrack && (
              <LiveText
                value={payload.storyMusicTrack}
                onCommit={(val) => onUpdatePayload({ storyMusicTrack: val })}
              />
            )}
          </span>
        </div>
      )}

      {isFb && showHeaderTimestamp && (
        <EditableComponent
          componentId="story-header-timestamp"
          label="Timestamp"
          className={`flex items-center gap-1 text-[11px] mt-0.5 ${headerMutedInk}`}
        >
          <LiveText
            componentId="story-timestamp-text"
            value={payload.storyTimestamp || '4h'}
            onCommit={(val) => onUpdatePayload({ storyTimestamp: val })}
          />
          <span>·</span>
          <Globe className="w-3 h-3 opacity-80" />
        </EditableComponent>
      )}
    </div>
  );

  return (
    <div
      className={`w-full ${containerMinHeight} h-auto relative overflow-hidden flex flex-col justify-between select-none ${
        hasVisualMedia ? 'text-white' : theme.textColor
      }`}
    >
      <StoryMediaBackground panel={panel} cleanPayload={payload} theme={theme} />

      {/* Top Section: Status Bar + Segmented Progress Bars + Profile & Username Header */}
      <div className="relative z-20 shrink-0 px-3.5 pt-3 pb-2 space-y-2.5">
        {style.showStatusBar && (
          <div className="-mx-3.5 -mt-3 mb-1">
            <IosStatusBar time={style.statusBarTime} isDark={isDark || hasVisualMedia} style={style} />
          </div>
        )}

        {showProgressBar && (
          <div className="flex gap-1.5">
            {Array.from({ length: segments }).map((_, idx) => (
              <div
                key={idx}
                data-stop-canvas-drag="true"
                onClick={() => onUpdatePayload({ storyActiveSegment: idx })}
                className="h-[2.5px] flex-1 rounded-full cursor-pointer transition-opacity"
                style={{
                  backgroundColor:
                    idx <= activeSeg
                      ? '#FFFFFF'
                      : isDark || hasVisualMedia
                        ? 'rgba(255,255,255,0.34)'
                        : 'rgba(15,23,42,0.2)',
                }}
              />
            ))}
          </div>
        )}

        {/* Native Header row: Avatar/User/Time at Top + Right Chrome for IG / FB */}
        {version === 'classic' && (isIg || isFb) ? (
          (showHeaderAvatar || showHeaderUsername || showHeaderTimestamp) && (
            <EditableComponent
              componentId="story-header"
              label="Story Header"
              className={`flex items-center gap-2.5 ${headerTextInk} ${
                hasVisualMedia ? 'drop-shadow-[0_1px_3px_rgba(0,0,0,0.75)]' : ''
              } ${
                headerAlign === 'center'
                  ? 'justify-center'
                  : headerAlign === 'right'
                    ? 'justify-end'
                    : 'justify-between'
              }`}
            >
              {headerAlign === 'right' ? (
                <div className="flex items-center gap-2.5 min-w-0">
                  {igFbTextNode}
                  {igFbAvatarNode}
                </div>
              ) : headerAlign === 'center' ? (
                <div className="flex items-center gap-2.5 min-w-0 justify-center">
                  {igFbAvatarNode}
                  {igFbTextNode}
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-2.5 min-w-0">
                    {igFbAvatarNode}
                    {igFbTextNode}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {isIg && payload.storyCloseFriends && (
                      <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-[#22C55E] text-white shadow-sm">
                        <Star className="w-3 h-3 fill-white" />
                        <ChevronDown className="w-3 h-3" strokeWidth={2.5} />
                      </span>
                    )}
                    <MoreHorizontal className="w-5 h-5 opacity-90" strokeWidth={2} />
                    <X className="w-5 h-5 opacity-95" strokeWidth={2.2} />
                  </div>
                </>
              )}
            </EditableComponent>
          )
        ) : (
          <StoryTopHeader
            panel={panel}
            cleanPayload={payload}
            char={char}
            theme={theme}
            version={version}
            hasVisualMedia={hasVisualMedia}
          />
        )}
      </div>

      {/* Main Storytelling Stage */}
      <div
        className={`relative z-10 flex-1 flex flex-col px-4 ${
          version === 'pov'
            ? 'justify-start py-3 gap-4'
            : isMessenger && version === 'classic'
              ? 'justify-between py-2 gap-3'
              : 'justify-center py-4 gap-3.5'
        }`}
      >
        {version === 'pov' ? (
          <>
            {(showText && (Boolean(defaultCaption) || editable)) && (
              <EditableComponent
                componentId="story-text-block"
                label="POV Story Text"
                className={`w-full rounded-2xl p-4 border backdrop-blur-md transition-colors ${theme.cardSurface}`}
                style={{
                  borderLeftWidth: isDiscord ? '3px' : undefined,
                  borderLeftColor: isDiscord ? '#5865F2' : undefined,
                }}
              >
                <LiveText
                  componentId="story-caption-text"
                  as="div"
                  value={defaultCaption}
                  onCommit={(val) => onUpdatePayload({ storyCaption: val })}
                  placeholder="Write your POV scene, letter, or narration..."
                  multiline
                  className="text-[14.5px] leading-[1.68] font-normal w-full block"
                />
              </EditableComponent>
            )}
            <StoryInteractiveBlocks panel={panel} cleanPayload={payload} theme={theme} />
          </>
        ) : version === 'minimal' ? (
          <>
            {(showText && (Boolean(defaultCaption) || editable)) && (
              <EditableComponent
                componentId="story-text-block"
                label="Story Text"
                className="w-full py-2"
              >
                <LiveText
                  componentId="story-caption-text"
                  as="div"
                  value={defaultCaption}
                  onCommit={(val) => onUpdatePayload({ storyCaption: val })}
                  placeholder="Click to write story text..."
                  multiline
                  className="text-[15.5px] leading-[1.6] font-medium text-center w-full block"
                />
              </EditableComponent>
            )}
            <StoryInteractiveBlocks panel={panel} cleanPayload={payload} theme={theme} />
          </>
        ) : (
          <div
            className={`w-full flex-1 flex flex-col justify-center gap-3.5 ${
              isMessenger
                ? 'rounded-[22px] border border-[#0084FF]/35 bg-black/25 backdrop-blur-sm p-3.5'
                : isDiscord
                  ? 'rounded-2xl border border-[#5865F2]/30 bg-[#1E1F22]/45 backdrop-blur-sm p-3.5'
                  : ''
            }`}
          >
            <StoryInteractiveBlocks panel={panel} cleanPayload={payload} theme={theme} />

            {showText && (
              <EditableComponent
                componentId="story-text-block"
                label="Story Text"
                className={
                  isSnap
                    ? 'w-full -mx-4 px-4 py-2.5 bg-black/70 text-white text-center self-center'
                    : isDiscord
                      ? 'w-full rounded-xl bg-[#2B2D31]/90 border-l-[3px] border-[#5865F2] px-3.5 py-2.5'
                      : isIg || isFb
                        ? 'w-full px-3 py-3 text-center'
                        : `w-full rounded-2xl border backdrop-blur-md px-3.5 py-2.5 text-center ${theme.cardSurface}`
                }
              >
                <LiveText
                  componentId="story-caption-text"
                  as="div"
                  value={defaultCaption}
                  onCommit={(val) => onUpdatePayload({ storyCaption: val })}
                  placeholder="Click to write story caption..."
                  multiline
                  className={
                    isIg || isFb
                      ? 'text-[15px] leading-[1.52] font-semibold text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.8)] w-full block'
                      : 'text-[14.5px] leading-[1.52] font-medium w-full block'
                  }
                />
              </EditableComponent>
            )}
          </div>
        )}
      </div>

      {/* Native Footer Controls + Safe Area Home Bar */}
      {(showChrome || style.showBottomPanel) && (
        <div className="relative z-10 shrink-0 px-3.5 pb-2 pt-1 space-y-2">
          {showChrome && isIg && version === 'classic' ? (
            <div className="flex items-center gap-3">
              <div className="flex-1 rounded-full px-4 py-2.5 text-[13px] border border-white/30 bg-black/35 backdrop-blur-md text-white/85 flex items-center justify-between gap-2">
                <LiveText
                  value={style.unsentDraft || 'Send message'}
                  onCommit={(val) => onUpdateStyle({ unsentDraft: val })}
                />
              </div>
              <IgHeartOutlineSvg className="w-[24px] h-[24px] text-white shrink-0" />
              <IgSendPlaneSvg className="w-[23px] h-[23px] text-white shrink-0" />
            </div>
          ) : showChrome && isFb && version === 'classic' ? (
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
              <div className="flex-1 min-w-[120px] rounded-full px-3.5 py-2 text-[12.5px] border border-white/25 bg-black/35 backdrop-blur-md text-white/85 truncate">
                <LiveText
                  value={style.unsentDraft || 'Send message...'}
                  onCommit={(val) => onUpdateStyle({ unsentDraft: val })}
                />
              </div>
              <div className="flex items-center gap-1 shrink-0">
                {['👍', '❤️', '😆', '😮', '😢'].map((rx) => (
                  <span
                    key={rx}
                    className="w-8 h-8 rounded-full bg-black/45 border border-white/15 flex items-center justify-center text-[15px]"
                  >
                    {rx}
                  </span>
                ))}
              </div>
            </div>
          ) : (
            showChrome && (
              <div className="flex items-center gap-2">
                <div
                  className={`flex-1 rounded-full px-4 py-2 text-[12.5px] border backdrop-blur-md ${
                    isDark
                      ? 'bg-black/45 border-white/25 text-white/80'
                      : 'bg-white/80 border-slate-300 text-slate-700'
                  }`}
                >
                  <LiveText
                    value={style.unsentDraft || 'Send message...'}
                    onCommit={(val) => onUpdateStyle({ unsentDraft: val })}
                  />
                </div>
              </div>
            )
          )}
          {style.showBottomPanel && <SafeAreaHomeBar isDark={isDark} />}
        </div>
      )}
    </div>
  );
}
