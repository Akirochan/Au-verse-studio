import React from 'react';
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  Copy,
  Eye,
  Film,
  Home,
  Menu,
  Music2,
  Plus,
  Search,
  Trash2,
  User,
} from 'lucide-react';
import {
  Character,
  NoteEntry,
  Panel,
  StoryHeaderAlign,
  StoryNotesVersion,
} from '../../types/studio';
import {
  AvatarCircle,
  DiscordGamepadSvg,
  getCharacterHandle,
  IgComposeSvg,
  IgHeartOutlineSvg,
  IgLocationPinRedSvg,
  IgMetaAiRingSvg,
  IgMusicBarsSvg,
  IgSendPlaneSvg,
  IosStatusBar,
  SafeAreaHomeBar,
  TikTokNoteSvg,
  VerifiedOrPrivateBadge,
} from './sharedPrimitives';
import {
  EditableComponent,
  EditableImage,
  LiveText,
  LiveUiLabel,
  useLiveEdit,
} from './LiveEditContext';

const DEFAULT_NOTE_TEXT =
  "some stories aren't meant to be finished. they're only meant to be remembered.";

function buildPrimaryNoteFromPayload(payload: Panel['payload']): NoteEntry {
  return {
    id: 'note_primary',
    characterId: payload.storyCharacterId,
    timestamp: payload.noteTimestamp || '13h',
    content: payload.storyCaption || DEFAULT_NOTE_TEXT,
    audienceLabel: payload.noteVisibility || 'Shared with close friends · 19h',
    musicTitle: payload.noteMusicTitle || '',
    musicArtist: payload.noteMusicArtist || '',
    musicAlbumArt: payload.noteMusicAlbumArt || '',
    mood: payload.noteMood || '',
    emoji: payload.noteEmoji || '',
    bgColor: payload.noteBgColor || '',
  };
}

export function resolveNoteEntries(payload: Panel['payload']): NoteEntry[] {
  if (Array.isArray(payload.noteEntries) && payload.noteEntries.length > 0) {
    return payload.noteEntries;
  }
  return [buildPrimaryNoteFromPayload(payload)];
}

function getNotesSkinTheme(skin: string, isDark: boolean) {
  switch (skin) {
    case 'tiktok-notes':
      return {
        canvasBg: isDark ? 'bg-[#0B0B0F] text-white' : 'bg-[#FAFAFA] text-slate-900',
        cardBg: isDark
          ? 'bg-[#161823] border-[#25F4EE]/20 text-white'
          : 'bg-white border-slate-200 text-slate-900',
        accent: '#FE2C55',
        secondaryAccent: '#25F4EE',
        useHandle: true,
        ringClass: 'bg-gradient-to-tr from-[#25F4EE] via-[#FE2C55] to-[#25F4EE]',
        badgeBg: isDark ? 'bg-white/10 text-[#25F4EE]' : 'bg-slate-100 text-slate-700',
      };
    case 'messenger-notes':
      return {
        canvasBg: isDark ? 'bg-[#000000] text-white' : 'bg-white text-slate-900',
        cardBg: isDark
          ? 'bg-[#18191A] border-white/10 text-white'
          : 'bg-[#F0F7FF] border-[#0084FF]/25 text-slate-900',
        accent: '#0084FF',
        secondaryAccent: '#31A24C',
        useHandle: false,
        ringClass: 'bg-[#0084FF]',
        badgeBg: 'bg-[#0084FF]/15 text-[#0084FF]',
      };
    case 'discord-status':
      return {
        canvasBg: isDark ? 'bg-[#111214] text-[#DBDEE1]' : 'bg-[#F2F3F5] text-slate-900',
        cardBg: isDark
          ? 'bg-[#1E1F22] border-white/[0.08] text-[#DBDEE1]'
          : 'bg-white border-slate-200 text-slate-900',
        accent: '#5865F2',
        secondaryAccent: '#23A55A',
        useHandle: true,
        ringClass: 'bg-[#5865F2]',
        badgeBg: 'bg-[#5865F2]/20 text-[#99AAB5]',
      };
    case 'custom-status':
      return {
        canvasBg: isDark ? 'bg-[#090D16] text-white' : 'bg-slate-50 text-slate-900',
        cardBg: isDark
          ? 'bg-slate-900/90 border-sky-400/20 text-white'
          : 'bg-white border-slate-200 text-slate-900',
        accent: '#38BDF8',
        secondaryAccent: '#818CF8',
        useHandle: false,
        ringClass: 'bg-gradient-to-tr from-sky-400 to-indigo-400',
        badgeBg: 'bg-sky-500/15 text-sky-400',
      };
    case 'ig-notes':
    case 'ig-note-reply':
    case 'ig-note-menu':
    default:
      return {
        canvasBg: isDark ? 'bg-[#0C0F14] text-[#F5F5F5]' : 'bg-white text-slate-900',
        cardBg: isDark
          ? 'bg-[#1E2126] border-white/[0.06] text-[#F5F5F5]'
          : 'bg-slate-50 border-slate-200/80 text-slate-900',
        accent: '#4A5DF9',
        secondaryAccent: '#E1306C',
        useHandle: true,
        ringClass: 'bg-gradient-to-tr from-[#FCAF45] via-[#E1306C] to-[#833AB4]',
        badgeBg: isDark ? 'bg-[#262A31] text-[#F5F5F5]' : 'bg-slate-200/70 text-slate-700',
      };
  }
}

export function NotesTemplatesRenderer({
  panel,
  characters,
}: {
  panel: Panel;
  characters: Character[];
}) {
  const { payload, style, skin } = panel;
  const isDark = panel.appearance === 'dark';
  const { editable, onUpdatePayload, onUpdateCharacter } = useLiveEdit();

  const version: StoryNotesVersion = payload.noteVersion || payload.storyVersion || 'classic';
  const align: StoryHeaderAlign = payload.noteHeaderAlign || payload.storyHeaderAlign || 'left';
  const theme = getNotesSkinTheme(skin, isDark);
  const compStyles = style.componentStyles || {};
  const entries = resolveNoteEntries(payload);
  const usingEntriesArray = Array.isArray(payload.noteEntries) && payload.noteEntries.length > 0;
  const primaryEntry = entries[0];
  const primaryChar =
    characters.find((c) => c.id === (primaryEntry?.characterId || payload.storyCharacterId)) ||
    characters[0];

  const showAvatarGlobal =
    payload.noteShowAvatar !== false && !compStyles['note-avatar']?.hidden;
  const showUsernameGlobal =
    payload.noteShowUsername !== false && !compStyles['note-username']?.hidden;
  const showTimestampGlobal =
    payload.noteShowTimestamp !== false && !compStyles['note-timestamp']?.hidden;
  const showTextGlobal =
    payload.noteShowText !== false && !compStyles['note-text']?.hidden;
  const showMusicGlobal =
    payload.noteShowMusicBadge !== false && !compStyles['note-music']?.hidden;
  const showAudienceGlobal =
    payload.noteShowAudience !== false && !compStyles['note-audience']?.hidden;

  const discordStatusColor =
    payload.noteDiscordStatus === 'idle'
      ? '#F0B232'
      : payload.noteDiscordStatus === 'dnd'
        ? '#F23F43'
        : payload.noteDiscordStatus === 'invisible'
          ? '#80848E'
          : '#23A55A';

  const commitEntryPatch = (idx: number, patch: Partial<NoteEntry>) => {
    if (usingEntriesArray) {
      const next = entries.map((item, i) => (i === idx ? { ...item, ...patch } : item));
      onUpdatePayload({ noteEntries: next });
      return;
    }

    const topPatch: Partial<Panel['payload']> = {};
    if (patch.content !== undefined) topPatch.storyCaption = patch.content;
    if (patch.timestamp !== undefined) topPatch.noteTimestamp = patch.timestamp;
    if (patch.audienceLabel !== undefined) topPatch.noteVisibility = patch.audienceLabel;
    if (patch.musicTitle !== undefined) topPatch.noteMusicTitle = patch.musicTitle;
    if (patch.musicArtist !== undefined) topPatch.noteMusicArtist = patch.musicArtist;
    if (patch.musicAlbumArt !== undefined) topPatch.noteMusicAlbumArt = patch.musicAlbumArt;
    if (patch.mood !== undefined) topPatch.noteMood = patch.mood;
    if (patch.emoji !== undefined) topPatch.noteEmoji = patch.emoji;
    if (patch.bgColor !== undefined) topPatch.noteBgColor = patch.bgColor;
    if (patch.characterId !== undefined) topPatch.storyCharacterId = patch.characterId;

    if (
      patch.username !== undefined ||
      patch.avatarUrl !== undefined ||
      patch.showAvatar !== undefined ||
      patch.showUsername !== undefined ||
      patch.showTimestamp !== undefined ||
      patch.showMusicBadge !== undefined ||
      patch.showAudience !== undefined
    ) {
      onUpdatePayload({
        ...topPatch,
        noteEntries: [{ ...entries[0], ...patch }],
      });
    } else {
      onUpdatePayload(topPatch);
    }
  };

  const addNewNote = () => {
    const baseChar = characters.find((c) => c.id === payload.storyCharacterId) || characters[0];
    const nextEntry: NoteEntry = {
      id: `note_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
      characterId: baseChar?.id,
      timestamp: 'just now',
      content: DEFAULT_NOTE_TEXT,
      audienceLabel: payload.noteVisibility || '',
      musicTitle: '',
      musicArtist: '',
      showAvatar: true,
      showUsername: true,
      showTimestamp: true,
      showMusicBadge: false,
      showAudience: Boolean(payload.noteShowAudience && payload.noteVisibility),
    };
    const baseList = usingEntriesArray ? entries : [entries[0]];
    onUpdatePayload({ noteEntries: [...baseList, nextEntry] });
  };

  const duplicateNote = (idx: number) => {
    const source = entries[idx];
    if (!source) return;
    const copy: NoteEntry = {
      ...source,
      id: `note_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
    };
    const next = [...entries];
    next.splice(idx + 1, 0, copy);
    onUpdatePayload({ noteEntries: next });
  };

  const moveNote = (idx: number, dir: -1 | 1) => {
    const targetIdx = idx + dir;
    if (targetIdx < 0 || targetIdx >= entries.length) return;
    const next = [...entries];
    const [moved] = next.splice(idx, 1);
    next.splice(targetIdx, 0, moved);
    onUpdatePayload({ noteEntries: next });
  };

  const deleteNote = (idx: number) => {
    if (entries.length <= 1) {
      onUpdatePayload({
        noteEntries: [],
        storyCaption: '',
        noteMusicTitle: '',
        noteMusicArtist: '',
        noteVisibility: '',
        noteMood: '',
        noteEmoji: '',
      });
      return;
    }
    onUpdatePayload({
      noteEntries: entries.filter((_, i) => i !== idx),
    });
  };

  // Build horizontal tray items for native inbox Note views (uses entries + character slots if < 2)
  const buildInboxTrayItems = () => {
    if (entries.length > 1) return entries;
    const extraChars = characters.filter((c) => c.id !== primaryChar?.id).slice(0, 3);
    const companionNotes: NoteEntry[] = extraChars.map((c, idx) => ({
      id: `tray_companion_${c.id}`,
      characterId: c.id,
      username: getCharacterHandle(c, skin),
      avatarUrl: c.avatarUrl,
      timestamp: `${idx + 2}h`,
      content:
        idx === 0
          ? DEFAULT_NOTE_TEXT
          : idx === 1
            ? 'late night drives'
            : 'listening...',
      musicTitle: idx === 2 ? 'rainy days' : '',
      musicArtist: idx === 2 ? 'Lil Peep' : '',
    }));
    return [primaryEntry, ...companionNotes];
  };

  const igHeaderHandle =
    primaryEntry?.username || getCharacterHandle(primaryChar, 'instagram-dm') || '_adziex';

  // =========================================================================
  // 1. INSTAGRAM NOTE — TOP BUBBLE VIEW (Classic Native Dark-Mode IG DM Inbox)
  // =========================================================================
  if (skin === 'ig-notes' && version === 'classic') {
    const trayItems = buildInboxTrayItems();
    const inboxRows =
      payload.inboxItems && payload.inboxItems.length > 0
        ? payload.inboxItems
        : characters.slice(0, 4).map((c, i) => ({
            id: `dm_${c.id}`,
            characterId: c.id,
            preview: i === 0 ? 'Liked a message · 19h' : i === 1 ? 'Sent Thursday' : 'Seen Wednesday',
            time: '',
            unread: i === 0,
            note: '',
          }));

    return (
      <div
        className={`w-full min-h-[580px] h-auto flex flex-col justify-between select-none ${
          isDark ? 'bg-[#0C0F14] text-[#F5F5F5]' : 'bg-white text-slate-900'
        }`}
      >
        <div>
          {style.showStatusBar && (
            <IosStatusBar time={style.statusBarTime} isDark={isDark} style={style} />
          )}

          {/* IG DM Header: username v • + Compose */}
          <div className="px-4 pt-2 pb-2.5 flex items-center justify-between">
            <span className="w-5" />
            <div className="flex items-center gap-1 font-bold text-[16.5px] tracking-tight">
              <LiveText
                componentId="ig-tray-owner"
                value={igHeaderHandle}
                onCommit={(val) =>
                  primaryChar && onUpdateCharacter(primaryChar.id, { username: val })
                }
              />
              <ChevronDown className="w-4 h-4 opacity-85" strokeWidth={2.2} />
              <span className="w-1.5 h-1.5 rounded-full bg-[#FF3040] ml-0.5" />
            </div>
            <IgComposeSvg className="w-[21px] h-[21px]" />
          </div>

          {/* Search or ask Meta AI */}
          <div className="px-3.5 pb-3">
            <div
              className={`rounded-full px-3.5 py-2 flex items-center gap-2.5 ${
                isDark ? 'bg-[#24282F] text-[#9EA6B2]' : 'bg-slate-100 text-slate-500'
              }`}
            >
              <IgMetaAiRingSvg className="w-4 h-4 shrink-0" />
              <LiveText
                componentId="ig-inbox-search"
                value={payload.searchQuery || 'Search or ask Meta AI'}
                onCommit={(val) => onUpdatePayload({ searchQuery: val })}
                className="text-[13.5px] truncate flex-1"
              />
            </div>
          </div>

          {/* Horizontal Scrollable Notes Bubble Tray */}
          <div className="px-3 pt-2 pb-3 flex items-start gap-3 overflow-x-auto no-scrollbar">
            {trayItems.map((item, idx) => {
              const itemChar =
                characters.find((c) => c.id === item.characterId) || characters[idx % characters.length];
              const isSelf = idx === 0;
              const isRealEntry = idx < entries.length;
              const handle =
                item.username || getCharacterHandle(itemChar, 'instagram-dm');

              return (
                <div
                  key={item.id}
                  className="flex flex-col items-center shrink-0 w-[78px] group/tray relative"
                >
                  {/* Bubble overlapping top of avatar */}
                  {showTextGlobal && (
                    <div className="relative z-10 -mb-3.5 flex flex-col items-center w-full">
                      <div
                        className={`w-full rounded-[16px] px-2.5 py-1.5 text-center shadow-[0_4px_12px_rgba(0,0,0,0.45)] border ${
                          isDark
                            ? 'bg-[#262A31] border-white/[0.04] text-[#F5F5F5]'
                            : 'bg-white border-slate-200 text-slate-900 shadow-md'
                        }`}
                      >
                        {showMusicGlobal && item.musicTitle && (
                          <div className="flex items-center justify-center gap-1 text-[9.5px] leading-tight mb-0.5">
                            <IgMusicBarsSvg className="w-2.5 h-2.5 shrink-0" />
                            <span className="font-bold truncate">{item.musicTitle}</span>
                          </div>
                        )}
                        <LiveText
                          componentId={`ig-tray-bubble-${idx}`}
                          as="div"
                          value={item.content}
                          onCommit={(val) => {
                            if (isRealEntry) {
                              commitEntryPatch(idx, { content: val });
                            } else {
                              onUpdatePayload({ noteEntries: [...entries, { ...item, content: val }] });
                            }
                          }}
                          multiline
                          placeholder="Note..."
                          className="text-[10.5px] leading-[1.22] font-normal text-center"
                        />
                      </div>
                      {/* Thought cloud dots */}
                      <div className="self-start pl-3 -mt-0.5 flex flex-col items-start gap-[1.5px]">
                        <span
                          className={`w-[8px] h-[8px] rounded-full ${
                            isDark ? 'bg-[#262A31]' : 'bg-white border border-slate-200'
                          }`}
                        />
                        <span
                          className={`w-[4.5px] h-[4.5px] rounded-full ml-1.5 ${
                            isDark ? 'bg-[#262A31]' : 'bg-white border border-slate-200'
                          }`}
                        />
                      </div>
                    </div>
                  )}

                  {/* Circular Avatar */}
                  {showAvatarGlobal && (
                    <div className="relative z-0">
                      <AvatarCircle
                        character={itemChar}
                        src={item.avatarUrl}
                        name={handle}
                        size={58}
                        className={isDark ? 'ring-1 ring-white/10' : 'ring-1 ring-slate-200'}
                        onChangeUrl={
                          isRealEntry
                            ? (url) => commitEntryPatch(idx, { avatarUrl: url })
                            : undefined
                        }
                      />
                    </div>
                  )}

                  {/* Label under avatar */}
                  {showUsernameGlobal && (
                    <div className="mt-1.5 w-full text-center">
                      {isSelf ? (
                        <>
                          <div className="text-[11px] text-[#9EA6B2] leading-tight truncate">
                            <LiveUiLabel labelKey="ig_your_note" fallback="Your note" />
                          </div>
                          <div className="flex items-center justify-center gap-0.5 mt-0.5 text-[10px] text-[#9EA6B2]">
                            <IgLocationPinRedSvg className="w-2.5 h-2.5 text-[#EF4444] shrink-0" />
                            <LiveUiLabel
                              labelKey="ig_location_off"
                              fallback="Location off"
                              className="truncate"
                            />
                          </div>
                        </>
                      ) : (
                        <div className="text-[11px] text-[#9EA6B2] leading-tight truncate">
                          <LiveText
                            value={handle}
                            onCommit={(val) => {
                              if (isRealEntry) {
                                commitEntryPatch(idx, { username: val });
                              } else if (itemChar) {
                                onUpdateCharacter(itemChar.id, { username: val });
                              }
                            }}
                          />
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}

            {editable && (
              <button
                type="button"
                data-stop-canvas-drag="true"
                onClick={(e) => {
                  e.stopPropagation();
                  addNewNote();
                }}
                className="shrink-0 w-[62px] h-[94px] rounded-2xl border border-dashed border-white/15 flex flex-col items-center justify-center gap-1 text-[10px] text-[#9EA6B2] hover:border-sky-400/50 hover:text-sky-300"
              >
                <Plus className="w-4 h-4" />
                Add
              </button>
            )}
          </div>

          {/* Messages & Requests Section */}
          <div className="px-4 pt-1 pb-2 flex items-center justify-between">
            <span className="text-[15px] font-bold">
              <LiveUiLabel labelKey="ig_messages_title" fallback="Messages" />
            </span>
            <span className="text-[13.5px] font-semibold text-[#4A5DF9]">
              <LiveUiLabel labelKey="ig_requests_btn" fallback="Requests" />
            </span>
          </div>

          <div className="px-4 space-y-3 pb-3">
            {inboxRows.slice(0, 4).map((row, idx) => {
              const rowChar =
                characters.find((c) => c.id === row.characterId) ||
                characters[idx % characters.length];
              const rowName = rowChar?.displayName || rowChar?.name || 'User';
              return (
                <div key={row.id} className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <AvatarCircle character={rowChar} size={46} />
                    <div className="min-w-0">
                      <div
                        className={`text-[13.5px] leading-tight truncate ${
                          row.unread ? 'font-bold' : 'font-medium'
                        }`}
                      >
                        <LiveText
                          value={rowName}
                          onCommit={(val) =>
                            rowChar && onUpdateCharacter(rowChar.id, { displayName: val })
                          }
                        />
                      </div>
                      <div
                        className={`text-[12.5px] leading-tight truncate mt-0.5 ${
                          row.unread
                            ? isDark
                              ? 'text-[#F5F5F5] font-semibold'
                              : 'text-slate-900 font-semibold'
                            : 'text-[#9EA6B2]'
                        }`}
                      >
                        <LiveText
                          value={row.preview}
                          onCommit={(val) =>
                            onUpdatePayload({
                              inboxItems: (payload.inboxItems || []).map((it) =>
                                it.id === row.id ? { ...it, preview: val } : it
                              ),
                            })
                          }
                        />
                      </div>
                    </div>
                  </div>
                  {row.unread && <span className="w-2 h-2 rounded-full bg-[#4A5DF9] shrink-0" />}
                </div>
              );
            })}
          </div>
        </div>

        {/* IG Bottom Navigation Bar + Safe Area */}
        <div>
          <div
            className={`px-6 py-2.5 border-t flex items-center justify-between ${
              isDark ? 'border-white/[0.06] text-white/85' : 'border-slate-200 text-slate-800'
            }`}
          >
            <Home className="w-5 h-5 opacity-80" strokeWidth={1.9} />
            <Film className="w-5 h-5 opacity-80" strokeWidth={1.9} />
            <div className="relative">
              <IgSendPlaneSvg className="w-5 h-5 text-white" />
              <span className="absolute -top-0.5 -right-1 w-2 h-2 rounded-full bg-[#FF3040]" />
            </div>
            <Search className="w-5 h-5 opacity-80" strokeWidth={1.9} />
            <AvatarCircle character={primaryChar} size={22} />
          </div>
          {style.showBottomPanel && <SafeAreaHomeBar isDark={isDark} />}
        </div>
      </div>
    );
  }

  // =========================================================================
  // 2. INSTAGRAM NOTE — ACTIVE REPLY VIEW (Dark-Mode Bottom Sheet)
  // =========================================================================
  if (skin === 'ig-note-reply' && version === 'classic') {
    const replyUser =
      primaryEntry?.username || getCharacterHandle(primaryChar, 'instagram-dm') || 'nico_remoto';

    return (
      <div
        className={`w-full min-h-[580px] h-auto flex flex-col justify-between relative overflow-hidden select-none ${
          isDark ? 'bg-[#0C0F14] text-[#F5F5F5]' : 'bg-slate-100 text-slate-900'
        }`}
      >
        {/* Dimmed IG Inbox Context Behind Bottom Sheet */}
        <div className="opacity-35 pointer-events-none">
          {style.showStatusBar && (
            <IosStatusBar time={style.statusBarTime} isDark={isDark} style={style} />
          )}
          <div className="px-4 pt-2 pb-2 flex items-center justify-between">
            <span className="w-5" />
            <div className="flex items-center gap-1 font-bold text-[16px]">
              <span>_adziex</span>
              <ChevronDown className="w-4 h-4" />
            </div>
            <IgComposeSvg className="w-5 h-5" />
          </div>
          <div className="px-3.5 pb-3">
            <div className="rounded-full px-3.5 py-2 bg-[#24282F] text-[#9EA6B2] text-[13px] flex items-center gap-2">
              <IgMetaAiRingSvg className="w-4 h-4" />
              <span>Search or ask Meta AI</span>
            </div>
          </div>
          <div className="px-4 flex items-center gap-3 pb-3">
            {characters.slice(0, 4).map((c) => (
              <div key={c.id} className="flex flex-col items-center gap-1">
                <div className="w-16 h-7 rounded-2xl bg-[#262A31]" />
                <AvatarCircle character={c} size={46} />
              </div>
            ))}
          </div>
          <div className="px-4 pt-1 space-y-3">
            <div className="text-[14px] font-bold">Messages</div>
            {characters.slice(0, 2).map((c) => (
              <div key={c.id} className="flex items-center gap-3">
                <AvatarCircle character={c} size={42} />
                <div className="space-y-1">
                  <div className="text-[13px] font-semibold">{c.name}</div>
                  <div className="text-[11.5px] text-[#9EA6B2]">Liked a message · 19h</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Scrim */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-black/45 pointer-events-none"
        />

        {/* Active Reply Bottom Sheet */}
        <div
          className={`relative z-10 mt-auto rounded-t-[24px] px-4 pt-2.5 pb-2 border-t shadow-[0_-12px_36px_rgba(0,0,0,0.6)] ${
            isDark
              ? 'bg-[#1E2126] border-white/[0.06] text-[#F5F5F5]'
              : 'bg-white border-slate-200 text-slate-900'
          }`}
        >
          {/* Drag Handle */}
          <div
            className={`w-9 h-[3.5px] rounded-full mx-auto mb-3 ${
              isDark ? 'bg-white/25' : 'bg-slate-300'
            }`}
          />

          {/* Centered Username · 13h */}
          {(showUsernameGlobal || showTimestampGlobal) && (
            <div className="text-center text-[13.5px] mb-3.5 flex items-center justify-center gap-1">
              {showUsernameGlobal && (
                <LiveText
                  componentId="ig-reply-user"
                  value={replyUser}
                  onCommit={(val) => {
                    if (usingEntriesArray || primaryEntry?.username) {
                      commitEntryPatch(0, { username: val });
                    } else if (primaryChar) {
                      onUpdateCharacter(primaryChar.id, { username: val });
                    }
                  }}
                  className="font-semibold"
                />
              )}
              {showUsernameGlobal && showTimestampGlobal && (
                <span className="text-[#9EA6B2]">·</span>
              )}
              {showTimestampGlobal && (
                <LiveText
                  componentId="ig-reply-time"
                  value={primaryEntry?.timestamp || payload.noteTimestamp || '13h'}
                  onCommit={(val) => commitEntryPatch(0, { timestamp: val })}
                  className="text-[#9EA6B2] font-normal"
                />
              )}
            </div>
          )}

          {/* Avatar + Note Speech Bubble */}
          <div className="flex items-end gap-2.5">
            {showAvatarGlobal && (
              <AvatarCircle
                character={primaryChar}
                src={primaryEntry?.avatarUrl}
                name={replyUser}
                size={40}
                onChangeUrl={
                  usingEntriesArray ? (url) => commitEntryPatch(0, { avatarUrl: url }) : undefined
                }
              />
            )}

            {showTextGlobal && (
              <div
                className={`flex-1 rounded-[18px] px-3.5 py-2.5 ${
                  isDark ? 'bg-[#2B3038] text-[#F5F5F5]' : 'bg-slate-100 text-slate-900'
                }`}
              >
                {showMusicGlobal && (primaryEntry?.musicTitle || payload.noteMusicTitle) && (
                  <div className="flex items-center gap-1.5 text-[11.5px] mb-1 opacity-90">
                    <IgMusicBarsSvg className="w-3 h-3 shrink-0" />
                    <span className="font-semibold truncate">
                      {primaryEntry?.musicTitle || payload.noteMusicTitle}
                    </span>
                    {(primaryEntry?.musicArtist || payload.noteMusicArtist) && (
                      <span className="text-[#9EA6B2] truncate">
                        · {primaryEntry?.musicArtist || payload.noteMusicArtist}
                      </span>
                    )}
                  </div>
                )}

                <LiveText
                  componentId="ig-reply-note-text"
                  as="div"
                  value={primaryEntry?.content || DEFAULT_NOTE_TEXT}
                  onCommit={(val) => commitEntryPatch(0, { content: val })}
                  multiline
                  className="text-[13.5px] leading-[1.38] font-normal w-full block"
                />

                <div className="mt-1.5 text-[11.5px] font-semibold opacity-90">
                  <LiveUiLabel labelKey="ig_see_translation" fallback="See translation" />
                </div>
              </div>
            )}
          </div>

          {/* Bottom Reply Field + Exact 3 Emojis (👍, 😮, 😢) + Heart SVG */}
          <div className="mt-4 flex items-center gap-2.5 pb-1">
            <div
              className={`flex-1 rounded-full px-4 py-2 flex items-center justify-between gap-2 ${
                isDark ? 'bg-[#2B3038]' : 'bg-slate-100'
              }`}
            >
              <div className="text-[13px] text-[#9EA6B2] truncate min-w-0">
                <LiveText
                  componentId="ig-reply-placeholder"
                  value={
                    style.unsentDraft?.trim()
                      ? style.unsentDraft
                      : `Reply to ${replyUser}`
                  }
                  onCommit={(val) => onUpdatePayload({ searchQuery: val })}
                />
              </div>
              <div className="flex items-center gap-1.5 text-[18px] leading-none shrink-0">
                <span role="img" aria-label="thumbs up">👍</span>
                <span role="img" aria-label="surprised">😮</span>
                <span role="img" aria-label="sad">😢</span>
              </div>
            </div>
            <IgHeartOutlineSvg
              className={`w-[24px] h-[24px] shrink-0 ${
                isDark ? 'text-[#F5F5F5]' : 'text-slate-900'
              }`}
            />
          </div>

          {style.showBottomPanel && <SafeAreaHomeBar isDark={isDark} />}
        </div>
      </div>
    );
  }

  // =========================================================================
  // 3. INSTAGRAM NOTE — ACTION MENU (Dark-Mode Popup Card)
  // =========================================================================
  if (skin === 'ig-note-menu' && version === 'classic') {
    const musicTitle = primaryEntry?.musicTitle || payload.noteMusicTitle || 'Criminal';
    const musicArtist = primaryEntry?.musicArtist || payload.noteMusicArtist || 'Britney Spears';
    const audienceTimeText =
      primaryEntry?.audienceLabel ||
      payload.noteVisibility ||
      'Shared with close friends · 19h';

    return (
      <div
        className={`w-full min-h-[580px] h-auto flex flex-col justify-between relative overflow-hidden select-none ${
          isDark ? 'bg-[#0C0F14] text-[#F5F5F5]' : 'bg-slate-100 text-slate-900'
        }`}
      >
        {/* Dimmed IG Inbox Backdrop */}
        <div className="opacity-35 pointer-events-none">
          {style.showStatusBar && (
            <IosStatusBar time={style.statusBarTime} isDark={isDark} style={style} />
          )}
          <div className="px-4 pt-2 pb-2 flex items-center justify-between">
            <span className="w-5" />
            <div className="flex items-center gap-1 font-bold text-[16px]">
              <span>_adziex</span>
              <ChevronDown className="w-4 h-4" />
            </div>
            <IgComposeSvg className="w-5 h-5" />
          </div>
          <div className="px-3.5 pb-3">
            <div className="rounded-full px-3.5 py-2 bg-[#24282F] text-[#9EA6B2] text-[13px] flex items-center gap-2">
              <IgMetaAiRingSvg className="w-4 h-4" />
              <span>Search or ask Meta AI</span>
            </div>
          </div>
          <div className="px-4 pt-2 space-y-3">
            {characters.slice(0, 3).map((c) => (
              <div key={c.id} className="flex items-center gap-3">
                <AvatarCircle character={c} size={42} />
                <div className="space-y-1">
                  <div className="text-[13px] font-semibold">{c.name}</div>
                  <div className="text-[11.5px] text-[#9EA6B2]">Sent Thursday</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Dim Overlay */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-black/45 pointer-events-none"
        />

        {/* IG Note Action Menu Sheet */}
        <div
          className={`relative z-10 mt-auto rounded-t-[24px] px-4 pt-2.5 pb-3 border-t shadow-[0_-12px_36px_rgba(0,0,0,0.65)] ${
            isDark
              ? 'bg-[#1E2126] border-white/[0.06] text-[#F5F5F5]'
              : 'bg-white border-slate-200 text-slate-900'
          }`}
        >
          {/* Drag Handle */}
          <div
            className={`w-9 h-[3.5px] rounded-full mx-auto mb-3 ${
              isDark ? 'bg-white/25' : 'bg-slate-300'
            }`}
          />

          {/* Centered Avatar */}
          {showAvatarGlobal && (
            <div className="flex justify-center">
              <AvatarCircle
                character={primaryChar}
                src={primaryEntry?.avatarUrl}
                name={primaryChar?.name}
                size={54}
                className={isDark ? 'ring-2 ring-[#2B3038]' : 'ring-2 ring-slate-200'}
                onChangeUrl={
                  usingEntriesArray ? (url) => commitEntryPatch(0, { avatarUrl: url }) : undefined
                }
              />
            </div>
          )}

          {/* Music Track Bar + Song · Artist */}
          {showMusicGlobal && (musicTitle || editable) && (
            <div className="mt-2.5 flex items-center justify-center gap-1.5 text-[12.5px]">
              <IgMusicBarsSvg className="w-3 h-3 shrink-0" />
              <LiveText
                componentId="ig-menu-song"
                value={musicTitle}
                onCommit={(val) => commitEntryPatch(0, { musicTitle: val })}
                className="font-semibold"
              />
              <span className="text-[#9EA6B2]">·</span>
              <LiveText
                componentId="ig-menu-artist"
                value={musicArtist}
                onCommit={(val) => commitEntryPatch(0, { musicArtist: val })}
                className="text-[#9EA6B2]"
              />
            </div>
          )}

          {/* Centered Note Body */}
          {showTextGlobal && (
            <div className="mt-2.5 px-4 text-center">
              <LiveText
                componentId="ig-menu-text"
                as="div"
                value={primaryEntry?.content || DEFAULT_NOTE_TEXT}
                onCommit={(val) => commitEntryPatch(0, { content: val })}
                multiline
                className="text-[14.5px] font-medium leading-snug text-center"
              />
            </div>
          )}

          {/* Shared with close friends · 19h > */}
          {showAudienceGlobal && (
            <div className="mt-4 flex items-center justify-center gap-0.5 text-[12px] text-[#9EA6B2]">
              <LiveText
                componentId="ig-menu-audience"
                value={audienceTimeText}
                onCommit={(val) => commitEntryPatch(0, { audienceLabel: val })}
              />
              <ChevronRight className="w-3.5 h-3.5 opacity-80 shrink-0" />
            </div>
          )}

          {/* Primary Vibrant Blue CTA Button: Leave a new note */}
          <button
            type="button"
            data-stop-canvas-drag="true"
            className="mt-3 w-full py-2.5 rounded-[12px] bg-[#4A5DF9] hover:bg-[#3E50EC] text-white font-semibold text-[14px] text-center transition-colors"
          >
            <LiveUiLabel labelKey="ig_leave_new_note" fallback="Leave a new note" />
          </button>

          {/* Delete note blue text action */}
          <button
            type="button"
            data-stop-canvas-drag="true"
            className="mt-2 w-full py-1.5 text-center text-[#5D72FF] font-semibold text-[13.5px]"
          >
            <LiveUiLabel labelKey="ig_delete_note" fallback="Delete note" />
          </button>

          {style.showBottomPanel && <SafeAreaHomeBar isDark={isDark} />}
        </div>
      </div>
    );
  }

  // =========================================================================
  // 4. TIKTOK NOTE (Distinct TikTok Native Dark Inbox + Pill Capsules)
  // =========================================================================
  if (skin === 'tiktok-notes' && version === 'classic') {
    const trayItems = buildInboxTrayItems();
    return (
      <div
        className={`w-full min-h-[580px] h-auto flex flex-col justify-between select-none ${
          isDark ? 'bg-[#0B0B0F] text-white' : 'bg-[#FAFAFA] text-slate-900'
        }`}
      >
        <div>
          {style.showStatusBar && (
            <IosStatusBar time={style.statusBarTime} isDark={isDark} style={style} />
          )}

          {/* TikTok Inbox Header */}
          <div className="px-4 pt-2 pb-2.5 flex items-center justify-between">
            <div className="w-8 h-8 rounded-full bg-white/[0.08] flex items-center justify-center">
              <Plus className="w-4 h-4" />
            </div>
            <div className="flex items-center gap-1.5 font-extrabold text-[17px] tracking-tight">
              <LiveUiLabel labelKey="tt_inbox_title" fallback="Inbox" />
              <span className="w-2 h-2 rounded-full bg-[#25F4EE]" />
            </div>
            <Search className="w-5 h-5 opacity-85" />
          </div>

          {/* TikTok Pill-Style Note Bubbles Tray */}
          <div className="px-3.5 pt-2 pb-3 flex items-start gap-3.5 overflow-x-auto no-scrollbar">
            {trayItems.map((item, idx) => {
              const itemChar =
                characters.find((c) => c.id === item.characterId) ||
                characters[idx % characters.length];
              const isSelf = idx === 0;
              const isRealEntry = idx < entries.length;
              const handle = item.username || getCharacterHandle(itemChar, 'tiktok-notes');

              return (
                <div
                  key={item.id}
                  className="flex flex-col items-center shrink-0 w-[82px]"
                >
                  {/* TikTok Rounded-Full Pill Thought Capsule */}
                  {showTextGlobal && (
                    <div
                      className={`relative z-10 -mb-2.5 px-3 py-1.5 rounded-full border text-center shadow-lg max-w-[90px] ${
                        isDark
                          ? 'bg-[#21232E] border-[#25F4EE]/30 text-white'
                          : 'bg-white border-slate-200 text-slate-900'
                      }`}
                    >
                      <LiveText
                        componentId={`tt-note-pill-${idx}`}
                        value={item.content}
                        onCommit={(val) => {
                          if (isRealEntry) {
                            commitEntryPatch(idx, { content: val });
                          } else {
                            onUpdatePayload({ noteEntries: [...entries, { ...item, content: val }] });
                          }
                        }}
                        className="text-[10px] font-semibold leading-tight line-clamp-2"
                      />
                    </div>
                  )}

                  {/* TikTok Dual Cyan/Magenta Ring Avatar */}
                  <div className="relative">
                    <div className="p-[2px] rounded-full bg-gradient-to-tr from-[#25F4EE] via-[#FE2C55] to-[#25F4EE]">
                      <div className={`p-[2px] rounded-full ${isDark ? 'bg-[#0B0B0F]' : 'bg-white'}`}>
                        <AvatarCircle character={itemChar} src={item.avatarUrl} size={52} />
                      </div>
                    </div>
                    {isSelf && (
                      <span className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-[#25F4EE] text-black flex items-center justify-center border-2 border-[#0B0B0F]">
                        <Plus className="w-3 h-3 stroke-[3]" />
                      </span>
                    )}
                  </div>

                  <span className="mt-1.5 text-[11px] font-medium opacity-75 truncate max-w-[78px]">
                    {isSelf ? 'Create' : `@${handle}`}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Featured Expanded TikTok Note Card */}
          <div className="px-4 pt-1 pb-3">
            <div
              className={`rounded-2xl border p-3.5 space-y-2.5 ${
                isDark
                  ? 'bg-[#161823] border-[#FE2C55]/25 text-white'
                  : 'bg-white border-slate-200 text-slate-900'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <AvatarCircle character={primaryChar} size={34} />
                  <div className="min-w-0">
                    <div className="text-[13px] font-bold flex items-center gap-1 truncate">
                      <span>@</span>
                      <LiveText
                        componentId="tt-card-user"
                        value={getCharacterHandle(primaryChar, 'tiktok-notes')}
                        onCommit={(val) =>
                          primaryChar && onUpdateCharacter(primaryChar.id, { username: val })
                        }
                      />
                    </div>
                    <div className="text-[10.5px] opacity-60">
                      <LiveText
                        value={primaryEntry?.timestamp || '2h ago'}
                        onCommit={(val) => commitEntryPatch(0, { timestamp: val })}
                      />
                    </div>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-[#FE2C55] text-white text-[11px] font-bold shrink-0">
                  <LiveUiLabel labelKey="tt_note_reply" fallback="Reply" />
                </span>
              </div>

              <LiveText
                componentId="tt-note-main-text"
                as="div"
                value={primaryEntry?.content || DEFAULT_NOTE_TEXT}
                onCommit={(val) => commitEntryPatch(0, { content: val })}
                multiline
                className="text-[14px] leading-[1.45] font-medium"
              />

              {showMusicGlobal && (primaryEntry?.musicTitle || payload.noteMusicTitle) && (
                <div className="flex items-center gap-1.5 text-[11.5px] text-[#25F4EE] font-medium">
                  <TikTokNoteSvg className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">
                    {primaryEntry?.musicTitle || payload.noteMusicTitle} ·{' '}
                    {primaryEntry?.musicArtist || payload.noteMusicArtist}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* TikTok Activity Rows */}
          <div className="px-4 space-y-2.5 pb-3">
            {characters.slice(1, 3).map((c, idx) => (
              <div key={c.id} className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <AvatarCircle character={c} size={42} />
                  <div className="min-w-0">
                    <div className="text-[13px] font-bold truncate">{c.name}</div>
                    <div className="text-[11.5px] opacity-60 truncate">
                      {idx === 0 ? 'Replied to your note · 1h' : 'Liked your note · 3h'}
                    </div>
                  </div>
                </div>
                <span className="w-2 h-2 rounded-full bg-[#FE2C55] shrink-0" />
              </div>
            ))}
          </div>
        </div>

        {style.showBottomPanel && <SafeAreaHomeBar isDark={isDark} />}
      </div>
    );
  }

  // =========================================================================
  // 5. MESSENGER NOTE (Transparent Bubble Overlay on Avatar + #0084FF)
  // =========================================================================
  if (skin === 'messenger-notes' && version === 'classic') {
    const trayItems = buildInboxTrayItems();
    return (
      <div
        className={`w-full min-h-[580px] h-auto flex flex-col justify-between select-none ${
          isDark ? 'bg-[#000000] text-white' : 'bg-white text-slate-900'
        }`}
      >
        <div>
          {style.showStatusBar && (
            <IosStatusBar time={style.statusBarTime} isDark={isDark} style={style} />
          )}

          {/* Messenger Chats Header */}
          <div className="px-4 pt-2 pb-2.5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center ${
                  isDark ? 'bg-[#242526]' : 'bg-slate-100'
                }`}
              >
                <Menu className="w-4 h-4" />
              </div>
              <span className="text-[21px] font-extrabold tracking-tight">
                <LiveUiLabel labelKey="msg_chats_title" fallback="Chats" />
              </span>
            </div>
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center text-[#0084FF] ${
                isDark ? 'bg-[#242526]' : 'bg-slate-100'
              }`}
            >
              <IgComposeSvg className="w-4 h-4" />
            </div>
          </div>

          {/* Search Pill */}
          <div className="px-4 pb-3">
            <div
              className={`rounded-full px-3.5 py-2 flex items-center gap-2 text-[13.5px] ${
                isDark ? 'bg-[#242526] text-[#B0B3B8]' : 'bg-slate-100 text-slate-500'
              }`}
            >
              <Search className="w-4 h-4 shrink-0" />
              <span>Search</span>
            </div>
          </div>

          {/* Messenger Horizontal Active Notes Tray (Translucent Overlay Bubble on Avatar) */}
          <div className="px-3.5 pt-2 pb-4 flex items-start gap-3.5 overflow-x-auto no-scrollbar">
            {trayItems.map((item, idx) => {
              const itemChar =
                characters.find((c) => c.id === item.characterId) ||
                characters[idx % characters.length];
              const isSelf = idx === 0;
              const isRealEntry = idx < entries.length;
              const labelName =
                item.username || itemChar?.displayName || itemChar?.name || 'Friend';

              return (
                <div
                  key={item.id}
                  className="flex flex-col items-center shrink-0 w-[82px]"
                >
                  {/* Translucent frosted bubble overlapping top of avatar */}
                  {showTextGlobal && (
                    <div
                      className={`relative z-10 -mb-4 w-full rounded-[16px] px-2.5 py-1.5 text-center backdrop-blur-md border shadow-lg ${
                        isDark
                          ? 'bg-[#2D2F34]/85 border-white/15 text-white'
                          : 'bg-white/90 border-slate-200 text-slate-900'
                      }`}
                    >
                      <LiveText
                        componentId={`msg-tray-note-${idx}`}
                        as="div"
                        value={item.content}
                        onCommit={(val) => {
                          if (isRealEntry) {
                            commitEntryPatch(idx, { content: val });
                          } else {
                            onUpdatePayload({ noteEntries: [...entries, { ...item, content: val }] });
                          }
                        }}
                        multiline
                        className="text-[10.5px] leading-[1.2] text-center"
                      />
                    </div>
                  )}

                  {/* Circular Avatar + Active Green Dot */}
                  <div className="relative z-0">
                    <AvatarCircle character={itemChar} src={item.avatarUrl} size={58} />
                    <span
                      className={`absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full bg-[#31A24C] border-[2.5px] ${
                        isDark ? 'border-black' : 'border-white'
                      }`}
                    />
                  </div>

                  <span className="mt-1.5 text-[11.5px] text-[#B0B3B8] truncate max-w-[78px] text-center">
                    {isSelf ? 'Your note' : labelName}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Messenger Chats List Preview */}
          <div className="px-4 space-y-3 pb-4">
            {characters.slice(0, 4).map((c, idx) => (
              <div key={c.id} className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="relative shrink-0">
                    <AvatarCircle character={c} size={48} />
                    <span
                      className={`absolute bottom-0 right-0 w-3 h-3 rounded-full bg-[#31A24C] border-2 ${
                        isDark ? 'border-black' : 'border-white'
                      }`}
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[14px] font-semibold truncate">{c.name}</div>
                    <div className="text-[12.5px] text-[#B0B3B8] truncate">
                      {idx === 0 ? 'Reacted ❤️ to your note · 1h' : 'Active now'}
                    </div>
                  </div>
                </div>
                {idx === 0 && <span className="w-2.5 h-2.5 rounded-full bg-[#0084FF] shrink-0" />}
              </div>
            ))}
          </div>
        </div>

        {style.showBottomPanel && <SafeAreaHomeBar isDark={isDark} />}
      </div>
    );
  }

  // =========================================================================
  // 6. MINIMAL / POV / DISCORD STATUS / CUSTOM STATUS (Flexible Multi-Note Stack)
  // =========================================================================
  const isDiscord = skin === 'discord-status';
  const isMessenger = skin === 'messenger-notes';
  const isTikTok = skin === 'tiktok-notes';
  const isIg = skin === 'ig-notes' || skin === 'ig-note-reply' || skin === 'ig-note-menu';

  return (
    <div
      className={`w-full h-auto select-none ${theme.canvasBg}`}
      style={
        payload.noteGradient
          ? { backgroundImage: payload.noteGradient }
          : payload.noteBgColor && version !== 'minimal'
            ? { backgroundColor: payload.noteBgColor }
            : undefined
      }
    >
      {style.showStatusBar && (
        <IosStatusBar time={style.statusBarTime} isDark={isDark} style={style} />
      )}

      <div className="p-4 space-y-3">
        {isTikTok && payload.noteMediaUrl && version !== 'minimal' && (
          <EditableComponent
            componentId="note-hero-media"
            label="Note Media"
            className="rounded-2xl overflow-hidden border border-current/10"
          >
            <EditableImage
              componentId="tt-note-hero"
              src={payload.noteMediaUrl}
              alt="Note media"
              onChangeUrl={(url) => onUpdatePayload({ noteMediaUrl: url })}
              className="w-full max-h-56"
            />
          </EditableComponent>
        )}

        <div className="space-y-3">
          {entries.map((entry, idx) => {
            const char =
              characters.find((c) => c.id === (entry.characterId || payload.storyCharacterId)) ||
              characters[0];

            const showAvatar =
              showAvatarGlobal && entry.showAvatar !== false;
            const showUsername =
              showUsernameGlobal && entry.showUsername !== false;
            const showTimestamp =
              showTimestampGlobal && entry.showTimestamp !== false;
            const showText = showTextGlobal;
            const showAudience =
              showAudienceGlobal &&
              entry.showAudience !== false &&
              Boolean(entry.audienceLabel);
            const showMusic =
              showMusicGlobal &&
              entry.showMusicBadge !== false &&
              Boolean(entry.musicTitle);
            const showMoodEmoji =
              (payload.noteShowEmoji === true ||
                payload.noteShowMood === true ||
                Boolean(entry.emoji || entry.mood)) &&
              !compStyles['note-mood']?.hidden;

            const displayUser =
              entry.username ||
              (theme.useHandle ? getCharacterHandle(char, skin) : char?.displayName || char?.name || 'Author');

            const cardBgStyle: React.CSSProperties | undefined = entry.bgColor
              ? { backgroundColor: entry.bgColor }
              : undefined;

            const justifyHeader =
              align === 'center'
                ? 'justify-center text-center'
                : align === 'right'
                  ? 'justify-end text-right'
                  : 'justify-between text-left';

            const avatarElement = showAvatar && (
              <div className="relative shrink-0">
                <div
                  className={
                    version === 'minimal'
                      ? ''
                      : `p-[1.5px] rounded-full ${theme.ringClass}`
                  }
                >
                  <div className={version === 'minimal' ? '' : `p-[1.5px] rounded-full ${isDark ? 'bg-slate-950' : 'bg-white'}`}>
                    <AvatarCircle
                      character={char}
                      src={entry.avatarUrl}
                      name={entry.username || char?.name}
                      size={version === 'minimal' ? 30 : 36}
                      onChangeUrl={
                        entry.avatarUrl || usingEntriesArray
                          ? (url) => commitEntryPatch(idx, { avatarUrl: url })
                          : undefined
                      }
                    />
                  </div>
                </div>
                {isMessenger && (
                  <span
                    className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-[#31A24C] border-2 ${
                      isDark ? 'border-[#0A0C10]' : 'border-white'
                    }`}
                  />
                )}
                {isDiscord && (
                  <span
                    className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 ${
                      isDark ? 'border-[#1E1F22]' : 'border-white'
                    }`}
                    style={{ backgroundColor: discordStatusColor }}
                  />
                )}
              </div>
            );

            const identityElement = (showUsername || showTimestamp) && (
              <div
                className={`min-w-0 flex flex-col ${
                  align === 'center'
                    ? 'items-center'
                    : align === 'right'
                      ? 'items-end'
                      : 'items-start'
                }`}
              >
                {showUsername && (
                  <div className="flex items-center gap-1.5 text-[13.5px] font-bold leading-tight min-w-0 max-w-full">
                    {theme.useHandle && <span className="opacity-65 text-[12px]">@</span>}
                    <LiveText
                      componentId={`note-user-${idx}`}
                      value={displayUser}
                      onCommit={(val) => {
                        const clean = val.replace(/^@+/, '');
                        if (usingEntriesArray || entry.username) {
                          commitEntryPatch(idx, { username: clean });
                        } else if (char) {
                          onUpdateCharacter(
                            char.id,
                            theme.useHandle ? { username: clean } : { displayName: clean }
                          );
                        }
                      }}
                      className="truncate"
                    />
                    <VerifiedOrPrivateBadge character={char} isDark={isDark} />
                    {isDiscord && version !== 'minimal' && (
                      <DiscordGamepadSvg className="w-3.5 h-3.5 text-[#5865F2] shrink-0" />
                    )}
                  </div>
                )}
                {showTimestamp && (
                  <div className="text-[11px] opacity-60 leading-tight mt-0.5">
                    <LiveText
                      componentId={`note-time-${idx}`}
                      value={entry.timestamp || ''}
                      onCommit={(val) => commitEntryPatch(idx, { timestamp: val })}
                      placeholder="Timestamp..."
                      hidePlaceholderWhenClean
                    />
                  </div>
                )}
              </div>
            );

            return (
              <div
                key={entry.id}
                style={{
                  ...(cardBgStyle || {}),
                  ...(isDiscord && version !== 'minimal' ? { borderLeftColor: '#5865F2' } : {}),
                }}
                className={`group/note relative transition-all ${
                  version === 'minimal'
                    ? 'py-2.5 border-b border-current/10 last:border-b-0'
                    : version === 'pov'
                      ? `rounded-2xl border p-4 space-y-3 ${theme.cardBg}`
                      : isDiscord
                        ? `rounded-2xl border border-l-[3px] p-3.5 space-y-2.5 ${theme.cardBg}`
                        : `rounded-2xl border p-3.5 space-y-2.5 ${theme.cardBg}`
                }`}
              >
                {editable && (
                  <div
                    data-stop-canvas-drag="true"
                    className="opacity-0 group-hover/note:opacity-100 transition-opacity absolute -top-2.5 right-2 z-20 flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-slate-950/90 border border-white/20 text-white shadow-lg"
                  >
                    {idx > 0 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          moveNote(idx, -1);
                        }}
                        className="p-1 hover:text-sky-300"
                        title="Move note up"
                      >
                        <ArrowUp className="w-3 h-3" />
                      </button>
                    )}
                    {idx < entries.length - 1 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          moveNote(idx, 1);
                        }}
                        className="p-1 hover:text-sky-300"
                        title="Move note down"
                      >
                        <ArrowDown className="w-3 h-3" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        duplicateNote(idx);
                      }}
                      className="p-1 hover:text-sky-300"
                      title="Duplicate note"
                    >
                      <Copy className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteNote(idx);
                      }}
                      className="p-1 hover:text-rose-400"
                      title={entries.length > 1 ? 'Delete note' : 'Clear note'}
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                )}

                {(showAvatar || showUsername || showTimestamp || showAudience || showMoodEmoji) && (
                  <div className={`flex items-center gap-2.5 ${justifyHeader}`}>
                    {align === 'right' ? (
                      <div className="flex items-center gap-2.5 min-w-0">
                        {identityElement}
                        {avatarElement}
                      </div>
                    ) : align === 'center' ? (
                      <div className="flex flex-col items-center gap-1.5 min-w-0">
                        {avatarElement}
                        {identityElement}
                      </div>
                    ) : (
                      <>
                        <div className="flex items-center gap-2.5 min-w-0">
                          {avatarElement}
                          {identityElement}
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {showMoodEmoji && (entry.emoji || entry.mood || editable) && (
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium ${theme.badgeBg}`}
                            >
                              {(entry.emoji || editable) && (
                                <LiveText
                                  value={entry.emoji || ''}
                                  onCommit={(val) => commitEntryPatch(idx, { emoji: val })}
                                  placeholder="💭"
                                  hidePlaceholderWhenClean
                                />
                              )}
                              {(entry.mood || editable) && (
                                <LiveText
                                  value={entry.mood || ''}
                                  onCommit={(val) => commitEntryPatch(idx, { mood: val })}
                                  placeholder="mood"
                                  hidePlaceholderWhenClean
                                />
                              )}
                            </span>
                          )}
                          {showAudience && (entry.audienceLabel || editable) && (
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-semibold ${theme.badgeBg}`}
                            >
                              <Eye className="w-3 h-3 shrink-0 opacity-75" />
                              <LiveText
                                componentId={`note-audience-${idx}`}
                                value={entry.audienceLabel || ''}
                                onCommit={(val) => commitEntryPatch(idx, { audienceLabel: val })}
                                placeholder="Followers"
                                hidePlaceholderWhenClean
                              />
                            </span>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                )}

                {showText && (entry.content || editable) && (
                  <div
                    className={`w-full ${
                      version === 'pov'
                        ? 'text-[14.5px] leading-[1.68] font-normal'
                        : 'text-[14.5px] leading-[1.55] font-medium'
                    }`}
                  >
                    <LiveText
                      componentId={`note-body-${idx}`}
                      as="div"
                      value={entry.content}
                      onCommit={(val) => commitEntryPatch(idx, { content: val })}
                      placeholder="Write a note..."
                      multiline
                      hidePlaceholderWhenClean
                      className="w-full block"
                    />
                  </div>
                )}

                {showMusic && (entry.musicTitle || entry.musicArtist || editable) && (
                  <div
                    className={`rounded-xl px-2.5 py-2 border flex items-center gap-2 ${
                      isDark
                        ? 'bg-black/35 border-white/10'
                        : 'bg-white/90 border-slate-200'
                    }`}
                  >
                    {isTikTok ? (
                      <TikTokNoteSvg className="w-4 h-4 text-[#25F4EE] shrink-0" />
                    ) : (
                      <Music2
                        className="w-4 h-4 shrink-0"
                        style={{ color: theme.accent }}
                      />
                    )}
                    <div className="min-w-0 flex-1 flex items-center gap-1.5 text-[12px]">
                      <LiveText
                        componentId={`note-music-title-${idx}`}
                        value={entry.musicTitle || ''}
                        onCommit={(val) => commitEntryPatch(idx, { musicTitle: val })}
                        placeholder="Song title..."
                        hidePlaceholderWhenClean
                        className="font-bold truncate"
                      />
                      {(entry.musicArtist || editable) && (
                        <>
                          <span className="opacity-45">·</span>
                          <LiveText
                            componentId={`note-music-artist-${idx}`}
                            value={entry.musicArtist || ''}
                            onCommit={(val) => commitEntryPatch(idx, { musicArtist: val })}
                            placeholder="Artist"
                            hidePlaceholderWhenClean
                            className="opacity-70 truncate"
                          />
                        </>
                      )}
                    </div>
                  </div>
                )}

                {isIg && version === 'classic' && idx === 0 && (
                  <div className="flex items-center gap-1 pl-3 -mb-1 pt-0.5 pointer-events-none">
                    <span className="w-2 h-2 rounded-full bg-[#262A31]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-[#262A31]/70" />
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {editable && (
          <button
            type="button"
            data-stop-canvas-drag="true"
            onClick={(e) => {
              e.stopPropagation();
              addNewNote();
            }}
            className={`w-full py-2 rounded-xl border border-dashed text-[11.5px] font-semibold flex items-center justify-center gap-1.5 transition-colors ${
              isDark
                ? 'border-white/15 text-slate-400 hover:text-sky-300 hover:border-sky-400/50 hover:bg-sky-500/5'
                : 'border-slate-300 text-slate-500 hover:text-sky-600 hover:border-sky-400 hover:bg-sky-50'
            }`}
          >
            <Plus className="w-3.5 h-3.5" />
            Add Note
          </button>
        )}
      </div>

      {style.showBottomPanel && <SafeAreaHomeBar isDark={isDark} />}
    </div>
  );
}
