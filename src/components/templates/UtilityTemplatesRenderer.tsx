import React from 'react';
import {
  Archive,
  ArrowLeft,
  Bell,
  Camera,
  CheckSquare,
  ChevronRight,
  Circle,
  Forward,
  Globe,
  Grid3X3,
  Hash,
  Headphones,
  Heart,
  Mail,
  Menu,
  Mic,
  MicOff,
  MoreHorizontal,
  Paperclip,
  Pause,
  Phone,
  PhoneMissed,
  PhoneOff,
  Play,
  Plus,
  Reply,
  Search,
  SkipBack,
  SkipForward,
  Square,
  SquarePen,
  Star,
  Sun,
  Trash2,
  UserPlus,
  Users,
  Video,
  VideoOff,
  Volume2,
  Wifi,
} from 'lucide-react';
import { Character, Panel } from '../../types/studio';
import {
  AvatarCircle,
  DiscordGamepadSvg,
  getCharacterHandle,
  IgSendPlaneSvg,
  IosStatusBar,
  SafeAreaHomeBar,
} from './sharedPrimitives';

export function UtilityTemplatesRenderer({
  panel,
  characters,
}: {
  panel: Panel;
  characters: Character[];
}) {
  const { payload, style, category, skin } = panel;
  const isDark = panel.appearance === 'dark';
  const fallbackStoryText =
    "some stories aren't meant to be finished. they're only meant to be remembered.";

  // CALLS
  if (category === 'calls') {
    const caller = characters.find((c) => c.id === payload.callCharacterId) || characters[0];
    if (skin === 'discord-call') {
      return (
        <div className="w-full bg-[#1E1F22] text-white flex flex-col justify-between select-none">
          {style.showStatusBar && <IosStatusBar time={style.statusBarTime} isDark style={style} />}
          <div className="p-4">
            <div className="flex items-center justify-between mb-3.5 text-[13px] text-slate-300">
              <span className="font-semibold flex items-center gap-1.5 min-w-0">
                <Volume2 className="w-4 h-4 text-[#23A55A] shrink-0" strokeWidth={1.85} />
                <span className="truncate">{payload.groupName || 'Voice Lounge'}</span>
              </span>
              <span className="font-mono-nums text-[12px] text-slate-400 shrink-0">
                {payload.callDuration || '04:19'}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {characters.slice(0, 4).map((c, idx) => (
                <div
                  key={c.id}
                  className={`rounded-2xl bg-[#2B2D31] p-4 flex flex-col items-center gap-2 border relative ${
                    idx === 0 ? 'border-[#23A55A] ring-1 ring-[#23A55A]/40' : 'border-white/[0.04]'
                  }`}
                >
                  <div className="relative">
                    <AvatarCircle character={c} size={50} />
                    {idx === 1 && (
                      <span className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-[#1E1F22] flex items-center justify-center">
                        <MicOff className="w-3 h-3 text-rose-400" strokeWidth={1.85} />
                      </span>
                    )}
                  </div>
                  <span className="text-[12.5px] font-medium truncate max-w-full">
                    {c.platformUsernames?.discord || c.name}
                  </span>
                </div>
              ))}
            </div>
          </div>
          <div className="mx-3 mb-3 px-4 py-2.5 rounded-2xl bg-[#2B2D31] flex items-center justify-around">
            <div className="w-10 h-10 rounded-full bg-[#383A40] flex items-center justify-center">
              <Video className="w-4 h-4" strokeWidth={1.85} />
            </div>
            <div className="w-10 h-10 rounded-full bg-[#383A40] flex items-center justify-center">
              <DiscordGamepadSvg className="w-4 h-4" />
            </div>
            <div className="w-10 h-10 rounded-full bg-[#383A40] flex items-center justify-center">
              {payload.callMuted ? (
                <MicOff className="w-4 h-4 text-rose-400" strokeWidth={1.85} />
              ) : (
                <Mic className="w-4 h-4" strokeWidth={1.85} />
              )}
            </div>
            <div className="w-10 h-10 rounded-full bg-[#383A40] flex items-center justify-center">
              <Volume2 className="w-4 h-4" strokeWidth={1.85} />
            </div>
            <div className="w-10 h-10 rounded-full bg-[#DA373C] flex items-center justify-center">
              <PhoneOff className="w-4 h-4" strokeWidth={1.85} />
            </div>
          </div>
          {style.showBottomPanel && <SafeAreaHomeBar isDark />}
        </div>
      );
    }

    const isIncoming = payload.callState === 'incoming';
    const isGroupCall = payload.callState === 'group';
    const isVideoCall = payload.callType === 'video';
    const callBgClass =
      skin === 'whatsapp-call'
        ? 'bg-gradient-to-b from-[#0B2A24] via-[#0B141A] to-black'
        : skin === 'messenger-call'
          ? 'bg-gradient-to-b from-[#00449E] via-[#0F172A] to-black'
          : skin === 'telegram-call'
            ? 'bg-gradient-to-b from-[#17466E] via-[#0E1621] to-black'
            : 'bg-gradient-to-b from-slate-800 via-slate-900 to-black';

    return (
      <div className={`w-full min-h-[540px] relative ${callBgClass} text-white flex flex-col justify-between overflow-hidden select-none`}>
        {isVideoCall && !isGroupCall && caller?.coverUrl && (
          <img
            src={caller.coverUrl}
            alt="Video feed"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover opacity-55"
          />
        )}
        <div className="relative z-10">
          {style.showStatusBar && <IosStatusBar time={style.statusBarTime} isDark style={style} />}
          {isVideoCall && !isGroupCall && (
            <div className="mt-2 mr-4 ml-auto w-20 h-28 rounded-2xl overflow-hidden border border-white/25 bg-zinc-900 shadow-xl flex items-center justify-center">
              <AvatarCircle character={characters[0]} size={42} />
            </div>
          )}
        </div>

        {isGroupCall ? (
          <div className="relative z-10 px-4 mt-2 flex-1 flex flex-col justify-center">
            <div className="text-center mb-3">
              <div className="text-[17px] font-semibold">
                {payload.groupName || 'Group FaceTime'}
              </div>
              <div className="text-[12.5px] text-slate-300 tabular-nums">
                {characters.slice(0, 4).length} people · {payload.callDuration || '04:19'}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {characters.slice(0, 4).map((member, idx) => (
                <div
                  key={member.id}
                  className="aspect-[3/4] rounded-2xl overflow-hidden relative bg-white/10 border border-white/15 flex flex-col items-center justify-center"
                >
                  {isVideoCall && member.coverUrl ? (
                    <img
                      src={member.coverUrl}
                      alt={member.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <AvatarCircle character={member} size={56} />
                  )}
                  <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between text-[11px] font-semibold bg-black/50 backdrop-blur-sm rounded-lg px-2 py-0.5">
                    <span className="truncate">{member.name}</span>
                    {idx === 1 && payload.callMuted && (
                      <MicOff className="w-3 h-3 text-rose-400 shrink-0" strokeWidth={1.85} />
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="relative z-10 flex flex-col items-center text-center px-6 mt-2">
            {(!isVideoCall || !caller?.coverUrl) && (
              <AvatarCircle character={caller} size={94} className="ring-4 ring-white/15" />
            )}
            <h3 className="text-[26px] font-semibold mt-4 tracking-tight leading-tight">
              {caller?.name || 'Caller'}
            </h3>
            <p className="text-[14px] text-slate-300 mt-1 tabular-nums">
              {payload.callState === 'connected'
                ? `${isVideoCall ? 'FaceTime Video · ' : ''}${payload.callDuration || '04:19'}`
                : isIncoming
                  ? `${skin === 'ios-call' ? (isVideoCall ? 'FaceTime Video...' : 'mobile') : `Incoming ${payload.callType} call...`}`
                  : payload.callState === 'missed'
                    ? 'Missed Call'
                    : 'calling...'}
            </p>
          </div>
        )}

        <div className="relative z-10 px-6 pb-4 pt-6">
          {isIncoming ? (
            <div className="flex items-center justify-around max-w-[260px] mx-auto">
              <div className="flex flex-col items-center gap-1.5">
                <div className="w-16 h-16 rounded-full bg-[#FF3B30] flex items-center justify-center shadow-lg">
                  <PhoneOff className="w-6 h-6" strokeWidth={1.85} />
                </div>
                <span className="text-[12px] text-white/90">Decline</span>
              </div>
              <div className="flex flex-col items-center gap-1.5">
                <div className="w-16 h-16 rounded-full bg-[#34C759] flex items-center justify-center shadow-lg">
                  <Phone className="w-6 h-6" strokeWidth={1.85} />
                </div>
                <span className="text-[12px] text-white/90">Accept</span>
              </div>
            </div>
          ) : (
            <div className="space-y-5 max-w-[270px] mx-auto">
              <div className="grid grid-cols-3 gap-y-4 gap-x-5">
                {[
                  {
                    icon: payload.callMuted ? (
                      <MicOff className="w-6 h-6 text-rose-400" strokeWidth={1.85} />
                    ) : (
                      <Mic className="w-6 h-6" strokeWidth={1.85} />
                    ),
                    label: 'mute',
                  },
                  { icon: <Grid3X3 className="w-6 h-6" strokeWidth={1.85} />, label: 'keypad' },
                  {
                    icon: <Volume2 className="w-6 h-6" strokeWidth={1.85} />,
                    label: 'audio',
                    active: payload.callSpeaker,
                  },
                  { icon: <Plus className="w-6 h-6" strokeWidth={1.85} />, label: 'add call' },
                  { icon: <Video className="w-6 h-6" strokeWidth={1.85} />, label: 'FaceTime' },
                  { icon: <Users className="w-6 h-6" strokeWidth={1.85} />, label: 'contacts' },
                ].map((btn) => (
                  <div key={btn.label} className="flex flex-col items-center gap-1.5">
                    <div
                      className={`w-14 h-14 rounded-full flex items-center justify-center backdrop-blur-md ${
                        btn.active ? 'bg-white text-slate-950' : 'bg-white/15 text-white'
                      }`}
                    >
                      {btn.icon}
                    </div>
                    <span className="text-[11px] text-slate-200">{btn.label}</span>
                  </div>
                ))}
              </div>
              <div className="flex justify-center">
                <div className="w-16 h-16 rounded-full bg-[#FF3B30] flex items-center justify-center shadow-lg">
                  <PhoneOff className="w-6 h-6" strokeWidth={1.85} />
                </div>
              </div>
            </div>
          )}
          {style.showBottomPanel && <SafeAreaHomeBar isDark />}
        </div>
      </div>
    );
  }

  // INBOX (iMessage, Instagram DM, Messenger, TikTok Inbox)
  if (category === 'inbox') {
    const isIgInbox = skin === 'ig-inbox';
    const isMsgInbox = skin === 'messenger-inbox';
    const isTikTokInbox = skin === 'tiktok-inbox';

    return (
      <div className={`w-full ${isDark ? 'bg-black text-white' : 'bg-white text-slate-900'}`}>
        {style.showStatusBar && <IosStatusBar time={style.statusBarTime} isDark={isDark} style={style} />}

        {/* Platform Inbox Header */}
        {isIgInbox ? (
          <div className="px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-2.5 font-bold text-[18px] min-w-0">
              <ArrowLeft className="w-5 h-5 shrink-0" strokeWidth={1.85} />
              <span className="truncate">{getCharacterHandle(characters[0], skin)}</span>
            </div>
            <div className="flex items-center gap-3.5 shrink-0">
              <Video className="w-5 h-5" strokeWidth={1.85} />
              <SquarePen className="w-5 h-5" strokeWidth={1.85} />
            </div>
          </div>
        ) : isMsgInbox ? (
          <div className="px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Menu className="w-5 h-5" strokeWidth={1.85} />
              <span className="text-[20px] font-bold">Chats</span>
            </div>
            <SquarePen className="w-5 h-5 text-[#0084FF]" strokeWidth={1.85} />
          </div>
        ) : isTikTokInbox ? (
          <div className="px-4 py-3 flex items-center justify-between border-b border-current/[0.08]">
            <Plus className="w-5 h-5" strokeWidth={1.85} />
            <span className="text-[16px] font-bold">Inbox</span>
            <Search className="w-5 h-5" strokeWidth={1.85} />
          </div>
        ) : (
          <div className="px-4 pt-3 pb-2 flex items-center justify-between">
            <span className="text-[14px] text-[#007AFF]">Edit</span>
            <span className="text-[17px] font-bold">Messages</span>
            <SquarePen className="w-5 h-5 text-[#007AFF]" strokeWidth={1.85} />
          </div>
        )}

        {/* Search bar */}
        <div className="px-4 pb-2.5">
          <div
            className={`rounded-xl px-3 py-1.5 flex items-center gap-2 text-[13.5px] ${
              isDark ? 'bg-zinc-900 text-zinc-400' : 'bg-slate-100 text-slate-500'
            }`}
          >
            <Search className="w-4 h-4 shrink-0" strokeWidth={1.85} />
            <span>{isIgInbox ? 'Search or ask...' : 'Search'}</span>
          </div>
        </div>

        {/* Horizontal Notes / Active Tray for IG, Messenger, TikTok */}
        {(isIgInbox || isMsgInbox || isTikTokInbox) && (
          <div className="px-4 py-2 flex items-end gap-3.5 overflow-x-auto border-b border-current/[0.06]">
            {characters.slice(0, 4).map((c, idx) => (
              <div key={c.id} className="flex flex-col items-center shrink-0 w-16">
                {(isIgInbox || isMsgInbox || idx === 0) && (
                  <div
                    className={`px-2 py-1 rounded-2xl text-[10.5px] text-center mb-1 leading-tight shadow-sm max-w-full truncate ${
                      isDark ? 'bg-zinc-800 text-white' : 'bg-slate-100 text-slate-900'
                    }`}
                  >
                    {idx === 0 ? c.status || 'Your note' : c.status || '...'}
                  </div>
                )}
                <div className="relative">
                  <AvatarCircle character={c} size={50} />
                  {isMsgInbox && (
                    <span
                      className={`absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full bg-[#31A24C] border-2 ${
                        isDark ? 'border-black' : 'border-white'
                      }`}
                    />
                  )}
                  {isTikTokInbox && idx === 0 && (
                    <span className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-[#25F4EE] text-black flex items-center justify-center border-2 border-white dark:border-black">
                      <Plus className="w-3 h-3" strokeWidth={2.5} />
                    </span>
                  )}
                </div>
                <span className="text-[11px] mt-1 opacity-75 truncate max-w-full">
                  {idx === 0 && isIgInbox ? 'Your note' : c.name}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* Section label for IG / TikTok */}
        {isIgInbox && (
          <div className="px-4 pt-2.5 pb-1 flex items-center justify-between text-[13.5px]">
            <span className="font-bold">Messages</span>
            <span className="text-[#0095F6] font-semibold text-[13px]">Requests</span>
          </div>
        )}

        {isTikTokInbox && (
          <div className="px-4 py-2 space-y-2.5 border-b border-current/[0.06]">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-full bg-[#0095F6] text-white flex items-center justify-center">
                  <UserPlus className="w-5 h-5" strokeWidth={1.85} />
                </div>
                <div>
                  <div className="text-[14px] font-semibold">New followers</div>
                  <div className="text-[12px] opacity-60">People started following you</div>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 opacity-45" strokeWidth={1.85} />
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-full bg-[#FE2C55] text-white flex items-center justify-center">
                  <Bell className="w-5 h-5" strokeWidth={1.85} />
                </div>
                <div>
                  <div className="text-[14px] font-semibold">Activity</div>
                  <div className="text-[12px] opacity-60">Likes, comments & mentions</div>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 opacity-45" strokeWidth={1.85} />
            </div>
          </div>
        )}

        {/* Thread Rows */}
        <div className="divide-y divide-current/[0.06]">
          {payload.inboxItems.map((item) => {
            const c = characters.find((ch) => ch.id === item.characterId) || characters[0];
            return (
              <div key={item.id} className="px-4 py-3 flex items-center gap-3">
                {!isIgInbox && item.unread && (
                  <span className="w-2.5 h-2.5 rounded-full bg-[#007AFF] shrink-0" />
                )}
                <AvatarCircle character={c} size={46} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[14.5px] truncate">{c?.name}</span>
                    <span className="text-[12px] opacity-55 tabular-nums shrink-0 flex items-center gap-0.5">
                      {item.time}
                      {skin === 'imessage-inbox' && (
                        <ChevronRight className="w-3.5 h-3.5 opacity-60" strokeWidth={1.85} />
                      )}
                    </span>
                  </div>
                  <p
                    className={`text-[13px] truncate ${
                      item.unread ? 'font-semibold opacity-95' : 'opacity-65'
                    }`}
                  >
                    {item.preview}
                  </p>
                </div>
                {isIgInbox && (
                  <div className="flex items-center gap-2 shrink-0">
                    {item.unread && <span className="w-2 h-2 rounded-full bg-[#0095F6]" />}
                    <Camera className="w-5 h-5 opacity-55" strokeWidth={1.85} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
        {style.showBottomPanel && <SafeAreaHomeBar isDark={isDark} />}
      </div>
    );
  }

  // STORY NOTES (Instagram Notes + Reply View, Messenger Notes)
  if (category === 'story-notes') {
    const isIgNotes = skin !== 'messenger-notes';
    const featured = characters[0];
    return (
      <div className={`w-full ${isDark ? 'bg-black text-white' : 'bg-white text-slate-900'}`}>
        {style.showStatusBar && <IosStatusBar time={style.statusBarTime} isDark={isDark} style={style} />}
        <div className="p-4 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-[15px] font-bold">
              {isIgNotes ? 'Notes' : 'Messenger Notes'}
            </span>
            <MoreHorizontal className="w-4 h-4 opacity-60" strokeWidth={1.85} />
          </div>

          <div className="flex items-end gap-3.5 overflow-x-auto pb-1">
            {characters.slice(0, 4).map((c, idx) => (
              <div key={c.id} className="flex flex-col items-center shrink-0 w-20">
                <div className="relative mb-2">
                  <div
                    className={`px-2.5 py-1.5 rounded-2xl text-[11.5px] text-center shadow-sm leading-tight max-w-[82px] ${
                      isDark ? 'bg-zinc-800 text-white' : 'bg-slate-100 text-slate-900'
                    }`}
                  >
                    {idx === 0 ? payload.storyCaption || c.status || 'tired' : c.status || '...'}
                  </div>
                  <span
                    className={`absolute -bottom-1 left-3 w-2.5 h-2.5 rounded-full ${
                      isDark ? 'bg-zinc-800' : 'bg-slate-100'
                    }`}
                  />
                </div>
                <div className="relative">
                  <AvatarCircle character={c} size={54} />
                  {!isIgNotes && (
                    <span
                      className={`absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full bg-[#31A24C] border-2 ${
                        isDark ? 'border-black' : 'border-white'
                      }`}
                    />
                  )}
                </div>
                <span className="text-[11.5px] mt-1 opacity-80 truncate max-w-full">
                  {c.name}
                </span>
              </div>
            ))}
          </div>

          {/* Focused Note Reply Card */}
          <div
            className={`rounded-2xl p-3.5 border space-y-3 ${
              isDark ? 'bg-zinc-900/80 border-white/10' : 'bg-slate-50 border-slate-200/80'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <AvatarCircle character={featured} size={38} />
              <div className="min-w-0 flex-1">
                <div className="text-[13.5px] font-semibold truncate">{featured?.name}</div>
                <div className="text-[11px] opacity-60">
                  {isIgNotes ? 'Shared with followers you follow back' : 'Active note · 1h ago'}
                </div>
              </div>
            </div>
            <p className="text-[14px] leading-snug">
              {payload.storyCaption || fallbackStoryText}
            </p>
            <div className="flex items-center gap-2 pt-1">
              <div
                className={`flex-1 rounded-full px-3.5 py-2 text-[13px] opacity-70 ${
                  isDark ? 'bg-zinc-800' : 'bg-white border border-slate-200'
                }`}
              >
                Reply to {featured?.name}...
              </div>
              <Heart className="w-5 h-5 opacity-75 shrink-0" strokeWidth={1.85} />
              <IgSendPlaneSvg className="w-5 h-5 opacity-75 shrink-0" />
            </div>
          </div>
        </div>
        {style.showBottomPanel && <SafeAreaHomeBar isDark={isDark} />}
      </div>
    );
  }

  // LOCKSCREEN / DEVICE
  if (category === 'lockscreen') {
    if (skin === 'control-center') {
      return (
        <div className="w-full bg-slate-950/95 text-white p-5 space-y-3 select-none">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-white/10 p-3.5 grid grid-cols-2 gap-2.5">
              <div className="w-10 h-10 rounded-full bg-sky-500 flex items-center justify-center">
                <Wifi className="w-5 h-5" strokeWidth={1.85} />
              </div>
              <div className="w-10 h-10 rounded-full bg-emerald-500 flex items-center justify-center">
                <Globe className="w-5 h-5" strokeWidth={1.85} />
              </div>
              <div className="w-10 h-10 rounded-full bg-indigo-500 flex items-center justify-center">
                <Headphones className="w-5 h-5" strokeWidth={1.85} />
              </div>
              <div className="w-10 h-10 rounded-full bg-white/15 flex items-center justify-center text-[11px] font-bold">
                DND
              </div>
            </div>
            <div className="rounded-2xl bg-white/10 p-3.5 flex flex-col justify-between">
              <div className="text-[12px] font-semibold truncate">{payload.mediaTrackTitle}</div>
              <div className="text-[11px] text-slate-300 truncate">{payload.mediaArtist}</div>
              <div className="flex items-center justify-around pt-1">
                <SkipBack className="w-4 h-4" strokeWidth={1.85} />
                <Play className="w-5 h-5 fill-white" strokeWidth={1.85} />
                <SkipForward className="w-4 h-4" strokeWidth={1.85} />
              </div>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-white/10 p-3 flex items-center gap-2">
              <Sun className="w-5 h-5 text-amber-300 shrink-0" strokeWidth={1.85} />
              <div className="h-2 flex-1 rounded-full bg-white/20 overflow-hidden">
                <div className="h-full w-3/4 bg-white" />
              </div>
            </div>
            <div className="rounded-2xl bg-white/10 p-3 flex items-center gap-2">
              <Volume2 className="w-5 h-5 text-sky-300 shrink-0" strokeWidth={1.85} />
              <div className="h-2 flex-1 rounded-full bg-white/20 overflow-hidden">
                <div className="h-full w-1/2 bg-white" />
              </div>
            </div>
          </div>
          {style.showBottomPanel && <SafeAreaHomeBar isDark />}
        </div>
      );
    }

    return (
      <div
        className="w-full min-h-[540px] relative text-white flex flex-col justify-between p-5 select-none"
        style={{
          background: style.wallpaperUrl
            ? `url(${style.wallpaperUrl}) center/cover`
            : 'linear-gradient(160deg, #0B132B 0%, #1C2541 55%, #0F172A 100%)',
        }}
      >
        {style.showStatusBar ? (
          <div className="-mx-5 -mt-5">
            <IosStatusBar time={style.statusBarTime} isDark style={style} />
          </div>
        ) : (
          <div className="flex items-center justify-between text-[12px] opacity-90">
            <span>{payload.carrierName || '5G'}</span>
            <div className="w-20 h-5 rounded-full bg-black" />
            <span className="tabular-nums">{payload.batteryPercent}%</span>
          </div>
        )}

        <div className="text-center mt-4 mb-auto">
          <div className="text-[14px] font-medium text-sky-100/90">
            {payload.lockDate || 'Friday, August 21'}
          </div>
          <div className="text-[64px] font-bold leading-none tracking-tight tabular-nums mt-1">
            {payload.lockTime || '2:14'}
          </div>
        </div>

        <div className="space-y-2.5 my-4">
          {payload.notifications.map((n) => (
            <div
              key={n.id}
              className="rounded-[20px] bg-slate-900/65 backdrop-blur-xl border border-white/15 px-3.5 py-3 shadow-lg"
            >
              <div className="flex items-center justify-between text-[11.5px] text-slate-300 mb-0.5">
                <span className="font-semibold flex items-center gap-1.5">
                  <Bell className="w-3.5 h-3.5 text-sky-400 shrink-0" strokeWidth={1.85} /> {n.app}
                </span>
                <span>{n.time}</span>
              </div>
              <div className="text-[13.5px] font-semibold">{n.title}</div>
              <div className="text-[13px] text-slate-200">{n.body}</div>
            </div>
          ))}
        </div>
        {style.showBottomPanel && <SafeAreaHomeBar isDark />}
      </div>
    );
  }

  // NARRATION & NOTES
  if (category === 'narration') {
    if (skin === 'canva-card') {
      const artUrl = payload.storyMediaUrl || payload.postMediaUrl;
      return (
        <div
          className={`w-full overflow-hidden ${
            isDark ? 'bg-[#0B1120] text-slate-100' : 'bg-white text-slate-900'
          }`}
        >
          {artUrl ? (
            <img
              src={artUrl}
              alt={payload.noteTitle || 'Mini Canva Poster'}
              referrerPolicy="no-referrer"
              className="w-full block object-cover"
            />
          ) : (
            <div className="aspect-square flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-slate-900 via-[#0F1E3A] to-sky-900/50 text-white">
              <div className="text-sm font-bold mb-1">{payload.noteTitle || 'Mini Canva Design'}</div>
              <p className="text-xs text-slate-300">
                Click "Edit in Mini Canva" in the right inspector to design this graphic.
              </p>
            </div>
          )}
          {payload.noteBody && (
            <div className="px-4 py-3 text-[13px] opacity-85 border-t border-current/10">
              {payload.noteBody}
            </div>
          )}
        </div>
      );
    }

    if (skin === 'notepad') {
      return (
        <div className={`w-full ${isDark ? 'bg-[#1C1C1E] text-white' : 'bg-[#FFFDF9] text-slate-900'}`}>
          {style.showStatusBar && <IosStatusBar time={style.statusBarTime} isDark={isDark} style={style} />}
          <div className="px-4 py-2.5 flex items-center justify-between text-[#F59E0B] text-[14px] font-medium">
            <span className="flex items-center gap-0.5">
              <ArrowLeft className="w-4 h-4" strokeWidth={1.85} /> Notes
            </span>
            <div className="flex items-center gap-3">
              <MoreHorizontal className="w-4 h-4" strokeWidth={1.85} />
              <span className="font-semibold">Done</span>
            </div>
          </div>
          <div className="px-5 pb-5 pt-1">
            <div className="text-center text-[11.5px] opacity-55 mb-2">
              {payload.noteDate || 'August 21, 2026 at 1:05 AM'}
            </div>
            <h3 className="text-[20px] font-bold tracking-tight mb-2">{payload.noteTitle}</h3>
            <p className="text-[14.5px] leading-[1.6] whitespace-pre-wrap">
              {payload.noteBody || fallbackStoryText}
            </p>
            {payload.noteChecklist.length > 0 && (
              <div className="mt-4 space-y-2 border-t border-current/10 pt-3">
                {payload.noteChecklist.map((item) => (
                  <div key={item.id} className="flex items-center gap-2 text-[13.5px]">
                    {item.checked ? (
                      <CheckSquare className="w-4 h-4 text-[#F59E0B] shrink-0" strokeWidth={1.85} />
                    ) : (
                      <Circle className="w-4 h-4 opacity-50 shrink-0" strokeWidth={1.85} />
                    )}
                    <span className={item.checked ? 'line-through opacity-55' : ''}>{item.text}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
          {style.showBottomPanel && <SafeAreaHomeBar isDark={isDark} />}
        </div>
      );
    }

    if (skin === 'sticky') {
      return (
        <div className="w-full bg-[#FEF08A] text-slate-900 relative overflow-hidden">
          <div className="h-7 bg-[#FDE047]/70 px-4 flex items-center justify-between text-[11px] text-amber-900/70">
            <span>{payload.noteAuthor || 'Memo'}</span>
            <span>{payload.noteDate}</span>
          </div>
          <div className="p-5">
            <h3 className="text-[18px] font-bold mb-2">{payload.noteTitle}</h3>
            <p className="text-[14.5px] leading-[1.6] whitespace-pre-wrap">
              {payload.noteBody || fallbackStoryText}
            </p>
          </div>
          <div className="absolute bottom-0 right-0 w-7 h-7 bg-gradient-to-tl from-amber-500/35 to-transparent pointer-events-none" />
        </div>
      );
    }

    if (skin === 'ruled-paper') {
      return (
        <div
          className="w-full bg-[#FFFDF7] text-slate-900 relative pl-11 pr-5 py-6"
          style={{
            backgroundImage:
              'repeating-linear-gradient(transparent, transparent 27px, rgba(59,130,246,0.22) 28px)',
          }}
        >
          <div className="absolute inset-y-0 left-8 w-[1.5px] bg-rose-300/75" />
          <div className="flex items-center justify-between text-[11.5px] text-slate-500 mb-2 leading-[28px]">
            <span>{payload.noteDate}</span>
            <span>{payload.noteAuthor}</span>
          </div>
          <h3 className="text-[19px] font-bold tracking-tight leading-[28px] mb-1">
            {payload.noteTitle}
          </h3>
          <p className="text-[14.5px] leading-[28px] whitespace-pre-wrap">
            {payload.noteBody || fallbackStoryText}
          </p>
        </div>
      );
    }

    if (skin === 'kraft-paper') {
      return (
        <div
          className="w-full bg-[#D2B48C] text-[#2C1E12] p-6"
          style={{
            backgroundImage:
              'radial-gradient(rgba(92,64,51,0.08) 1px, transparent 0), linear-gradient(135deg, rgba(255,255,255,0.12) 0%, rgba(120,80,40,0.12) 100%)',
            backgroundSize: '14px 14px, 100% 100%',
          }}
        >
          <div className="flex items-center justify-between text-[11.5px] opacity-75 mb-3">
            <span>{payload.noteDate}</span>
            <span>{payload.noteAuthor}</span>
          </div>
          <h3 className="text-[19px] font-bold tracking-tight mb-2">{payload.noteTitle}</h3>
          <p className="text-[14.5px] leading-[1.68] whitespace-pre-wrap">
            {payload.noteBody || fallbackStoryText}
          </p>
        </div>
      );
    }

    if (skin === 'crumpled-paper') {
      return (
        <div
          className="w-full bg-[#F8FAFC] text-slate-900 p-6"
          style={{
            backgroundImage:
              'linear-gradient(125deg, rgba(15,23,42,0.04) 0%, transparent 32%, rgba(15,23,42,0.05) 55%, transparent 78%, rgba(15,23,42,0.04) 100%), linear-gradient(35deg, transparent 25%, rgba(255,255,255,0.85) 50%, rgba(148,163,184,0.1) 75%)',
          }}
        >
          <div className="flex items-center justify-between text-[11.5px] text-slate-500 mb-3">
            <span>{payload.noteDate}</span>
            <span>{payload.noteAuthor}</span>
          </div>
          <h3 className="text-[19px] font-bold tracking-tight mb-2">{payload.noteTitle}</h3>
          <p className="text-[14.5px] leading-[1.68] whitespace-pre-wrap">
            {payload.noteBody || fallbackStoryText}
          </p>
        </div>
      );
    }

    // Narration Card / Creative Page / Google Keep / Notion Page
    const isRichCreative = skin === 'creative-page';
    const creativeMedia = payload.storyMediaUrl || payload.postMediaUrl;
    return (
      <div
        className={`w-full p-5 ${
          isDark ? 'bg-[#0F172A] text-slate-100' : 'bg-white text-slate-900'
        }`}
      >
        <div className="flex items-center justify-between text-[11.5px] opacity-60 mb-2">
          <span>{payload.noteDate}</span>
          <span>{payload.noteAuthor}</span>
        </div>
        <h3 className="text-[19px] font-bold tracking-tight mb-2.5">{payload.noteTitle}</h3>
        {isRichCreative && creativeMedia && (
          <img
            src={creativeMedia}
            alt={payload.noteTitle || 'Scene visual'}
            referrerPolicy="no-referrer"
            className="w-full max-h-56 object-cover rounded-xl mb-3"
          />
        )}
        <div className={isRichCreative ? 'pt-2 border-t border-current/10' : ''}>
          <p className="text-[14.5px] leading-[1.68] whitespace-pre-wrap">
            {payload.noteBody || fallbackStoryText}
          </p>
        </div>
        {payload.noteChecklist.length > 0 &&
          (skin === 'google-keep' || skin === 'creative-page') && (
            <div className="mt-4 space-y-2 border-t border-current/10 pt-3">
              {payload.noteChecklist.map((item) => (
                <div key={item.id} className="flex items-center gap-2 text-[13.5px]">
                  {item.checked ? (
                    <CheckSquare className="w-4 h-4 text-sky-500 shrink-0" strokeWidth={1.85} />
                  ) : (
                    <Square className="w-4 h-4 opacity-60 shrink-0" strokeWidth={1.85} />
                  )}
                  <span className={item.checked ? 'line-through opacity-55' : ''}>
                    {item.text}
                  </span>
                </div>
              ))}
            </div>
          )}
      </div>
    );
  }

  // CORPO & EMAIL (Gmail, Microsoft Teams)
  if (category === 'corpo') {
    if (skin === 'teams') {
      return (
        <div
          className={`w-full ${isDark ? 'bg-[#1F1F23] text-white' : 'bg-white text-slate-900'}`}
        >
          {style.showStatusBar && <IosStatusBar time={style.statusBarTime} isDark style={style} />}
          <div className="px-4 py-3 bg-[#464775] text-white flex items-center justify-between">
            <div className="flex items-center gap-2.5 min-w-0">
              <ArrowLeft className="w-4 h-4 shrink-0" strokeWidth={1.85} />
              <Hash className="w-4 h-4 text-white/80 shrink-0" strokeWidth={1.85} />
              <span className="font-semibold text-[14.5px] truncate">
                {payload.groupName || 'project-sync'}
              </span>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <Video className="w-4 h-4" strokeWidth={1.85} />
              <Phone className="w-4 h-4" strokeWidth={1.85} />
            </div>
          </div>

          <div className="p-4 space-y-3.5">
            {payload.messages.map((m) => {
              if (m.type === 'event') {
                if (m.eventKind === 'audio-call' || m.eventKind === 'video-call') {
                  const caller = characters.find((c) => c.id === m.senderId);
                  const status = m.callStatus || 'ended';
                  const isNegative = status === 'missed' || status === 'declined';
                  const isVideo = m.eventKind === 'video-call';
                  const defaultLabel =
                    status === 'missed'
                      ? isVideo
                        ? 'Missed Video Call'
                        : 'Missed Audio Call'
                      : status === 'declined'
                        ? isVideo
                          ? 'Declined Video Call'
                          : 'Declined Audio Call'
                        : status === 'calling'
                          ? isVideo
                            ? 'Video Calling...'
                            : 'Calling...'
                          : isVideo
                            ? 'Video Call'
                            : 'Audio Call';
                  const label = m.text.trim() || defaultLabel;
                  const duration = m.callDuration?.trim();
                  return (
                    <div
                      key={m.id}
                      className={`flex items-center gap-2.5 px-3 py-2 rounded-xl border ${
                        isDark
                          ? 'bg-white/[0.04] border-white/10'
                          : 'bg-slate-50 border-slate-200/80'
                      }`}
                    >
                      <div
                        className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
                          isNegative
                            ? 'bg-rose-500/15 text-rose-500'
                            : 'bg-[#464775]/15 text-[#6264A7] dark:text-indigo-300'
                        }`}
                      >
                        {isVideo ? (
                          isNegative ? (
                            <VideoOff className="w-3.5 h-3.5" strokeWidth={1.85} />
                          ) : (
                            <Video className="w-3.5 h-3.5" strokeWidth={1.85} />
                          )
                        ) : status === 'missed' ? (
                          <PhoneMissed className="w-3.5 h-3.5" strokeWidth={1.85} />
                        ) : status === 'declined' ? (
                          <PhoneOff className="w-3.5 h-3.5" strokeWidth={1.85} />
                        ) : (
                          <Phone className="w-3.5 h-3.5" strokeWidth={1.85} />
                        )}
                      </div>
                      <div className="min-w-0 flex-1 text-[12.5px]">
                        <span className="font-semibold">{caller?.name || 'User'}</span>{' '}
                        <span className="opacity-75">
                          · {label}
                          {duration ? ` (${duration})` : ''}
                        </span>
                        {m.timestamp && (
                          <span className="ml-1.5 text-[11px] opacity-55 tabular-nums">
                            {m.timestamp}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                }

                return (
                  <div key={m.id} className="flex items-center gap-2.5 py-1">
                    <div className="h-px flex-1 bg-current opacity-15" />
                    <span className="text-[11px] font-medium opacity-60 tabular-nums">
                      {m.text}
                    </span>
                    <div className="h-px flex-1 bg-current opacity-15" />
                  </div>
                );
              }

              const s = characters.find((c) => c.id === m.senderId);
              return (
                <div key={m.id} className="flex items-start gap-2.5">
                  <div className="relative shrink-0">
                    <AvatarCircle character={s} size={32} />
                    <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 border border-white dark:border-[#1F1F23]" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[12.5px] font-semibold">
                      {s?.name}{' '}
                      <span className="opacity-55 font-normal ml-1 tabular-nums">
                        {m.timestamp || '10:15 AM'}
                      </span>
                    </div>
                    {m.type === 'voice' ? (
                      <div
                        className={`mt-1 inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[12px] ${
                          isDark ? 'bg-white/[0.06]' : 'bg-slate-100'
                        }`}
                      >
                        <Mic className="w-3.5 h-3.5 text-[#6264A7] dark:text-indigo-300" />
                        <span>Voice message</span>
                        {m.voiceDuration && (
                          <span className="opacity-70 tabular-nums">{m.voiceDuration}</span>
                        )}
                      </div>
                    ) : (
                      <p className="text-[13.5px] mt-0.5 leading-snug break-words">{m.text}</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="px-4 pb-3 pt-2 border-t border-current/10">
            <div
              className={`rounded-lg px-3 py-2 text-[13px] flex items-center justify-between ${
                isDark ? 'bg-zinc-800 text-slate-400' : 'bg-slate-100 text-slate-500'
              }`}
            >
              <span>Type a new message</span>
              <Paperclip className="w-4 h-4" strokeWidth={1.85} />
            </div>
          </div>
          {style.showBottomPanel && <SafeAreaHomeBar isDark={isDark} />}
        </div>
      );
    }

    return (
      <div className={`w-full ${isDark ? 'bg-[#121212] text-[#E8EAED]' : 'bg-white text-[#202124]'}`}>
        {style.showStatusBar && <IosStatusBar time={style.statusBarTime} isDark={isDark} style={style} />}
        {/* Gmail Top Bar */}
        <div className="px-4 py-2.5 flex items-center justify-between border-b border-current/[0.08]">
          <ArrowLeft className="w-5 h-5 opacity-75" strokeWidth={1.85} />
          <div className="flex items-center gap-4 opacity-75">
            <Archive className="w-4 h-4" strokeWidth={1.85} />
            <Trash2 className="w-4 h-4" strokeWidth={1.85} />
            <Mail className="w-4 h-4" strokeWidth={1.85} />
            <MoreHorizontal className="w-4 h-4" strokeWidth={1.85} />
          </div>
        </div>

        <div className="p-4">
          <div className="flex items-start justify-between gap-2 mb-3.5">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-[18px] font-medium leading-snug">{payload.emailSubject}</h3>
              {payload.emailLabel && (
                <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-current/10 shrink-0">
                  {payload.emailLabel}
                </span>
              )}
            </div>
            <Star className="w-4 h-4 opacity-55 shrink-0 mt-1" strokeWidth={1.85} />
          </div>

          <div className="flex items-center justify-between gap-2 pb-3 border-b border-current/10 mb-3.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <AvatarCircle name={payload.emailFrom} size={36} />
              <div className="min-w-0">
                <div className="text-[13.5px] font-semibold truncate">{payload.emailFrom}</div>
                <div className="text-[12px] opacity-65 truncate">to {payload.emailTo}</div>
              </div>
            </div>
            <span className="text-[11.5px] opacity-65 tabular-nums shrink-0">
              {payload.emailTimestamp}
            </span>
          </div>

          <p className="text-[14px] leading-relaxed whitespace-pre-wrap">
            {payload.emailBody || fallbackStoryText}
          </p>

          <div className="mt-4 pt-3 border-t border-current/10 flex items-center justify-between">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-current/15 text-[12px]">
              <Paperclip className="w-3.5 h-3.5 text-[#EA4335] shrink-0" strokeWidth={1.85} />
              <span>Schedule_2026.pdf</span>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2.5">
            <div className="py-2 rounded-full border border-current/20 flex items-center justify-center gap-1.5 text-[13px] font-medium">
              <Reply className="w-4 h-4" strokeWidth={1.85} /> Reply
            </div>
            <div className="py-2 rounded-full border border-current/20 flex items-center justify-center gap-1.5 text-[13px] font-medium">
              <Forward className="w-4 h-4" strokeWidth={1.85} /> Forward
            </div>
          </div>
        </div>
        {style.showBottomPanel && <SafeAreaHomeBar isDark={isDark} />}
      </div>
    );
  }

  // BROWSER & MEDIA
  if (skin === 'google-search') {
    return (
      <div className={`w-full p-4 ${isDark ? 'bg-[#202124] text-slate-100' : 'bg-white text-slate-900'}`}>
        <div
          className={`rounded-full border px-4 py-2 flex items-center gap-2.5 mb-4 ${
            isDark ? 'border-zinc-700 bg-[#303134]' : 'border-slate-200 bg-slate-50'
          }`}
        >
          <Search className="w-4 h-4 opacity-70 shrink-0" strokeWidth={1.85} />
          <span className="text-[13.5px] truncate">{payload.searchQuery}</span>
        </div>
        <div className="space-y-4">
          {payload.searchResults.map((res) => (
            <div key={res.id}>
              <div className="text-[11.5px] opacity-65 truncate">{res.url}</div>
              <div className="text-[15.5px] font-medium text-sky-500 hover:underline leading-snug">
                {res.title}
              </div>
              <p className="text-[13px] opacity-80 mt-0.5 leading-snug">{res.snippet}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (skin === 'youtube') {
    return (
      <div className={`w-full ${isDark ? 'bg-[#0F0F0F] text-white' : 'bg-white text-slate-900'}`}>
        <div className="aspect-video bg-slate-900 relative flex items-center justify-center">
          {payload.mediaAlbumArt && (
            <img
              src={payload.mediaAlbumArt}
              alt="Video thumbnail"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          )}
          <div className="absolute w-12 h-12 rounded-full bg-black/70 flex items-center justify-center text-white">
            <Play className="w-5 h-5 fill-white translate-x-[1px]" strokeWidth={1.85} />
          </div>
          <span className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded bg-black/80 text-white text-[11px] tabular-nums">
            {payload.mediaDuration}
          </span>
        </div>
        <div className="p-3.5">
          <div className="font-bold text-[15px] leading-snug">{payload.mediaTrackTitle}</div>
          <div className="text-[12px] opacity-65 mt-1">
            {payload.mediaArtist} · {payload.postViews || '128K views'}
          </div>
        </div>
      </div>
    );
  }

  // Spotify / Apple Music
  return (
    <div className="w-full bg-gradient-to-b from-[#1E3A5F] via-[#0F172A] to-[#090D16] text-white p-5">
      <div className="aspect-square rounded-2xl overflow-hidden bg-slate-800/80 mb-4 shadow-xl flex items-center justify-center">
        {payload.mediaAlbumArt ? (
          <img
            src={payload.mediaAlbumArt}
            alt={payload.mediaTrackTitle}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        ) : (
          <Headphones className="w-14 h-14 text-sky-400/75" strokeWidth={1.85} />
        )}
      </div>
      <div className="font-bold text-[18px] leading-tight truncate">{payload.mediaTrackTitle}</div>
      <div className="text-[14px] text-slate-300 mt-0.5 truncate">{payload.mediaArtist}</div>
      <div className="mt-4">
        <div className="h-1.5 rounded-full bg-white/20 overflow-hidden">
          <div
            className="h-full bg-white rounded-full"
            style={{ width: `${Math.min(100, Math.max(0, payload.mediaProgress))}%` }}
          />
        </div>
        <div className="flex justify-between text-[11px] text-slate-400 mt-1 tabular-nums">
          <span>2:14</span>
          <span>{payload.mediaDuration || '4:12'}</span>
        </div>
      </div>
      <div className="mt-4 flex items-center justify-around">
        <SkipBack className="w-5 h-5" strokeWidth={1.85} />
        <div className="w-12 h-12 rounded-full bg-white text-slate-950 flex items-center justify-center">
          <Pause className="w-5 h-5 fill-slate-950" strokeWidth={1.85} />
        </div>
        <SkipForward className="w-5 h-5" strokeWidth={1.85} />
      </div>
    </div>
  );
}
