import React from 'react';
import {
  ArrowLeft,
  Bell,
  Calendar,
  Camera,
  Eye,
  Film,
  Heart,
  LayoutGrid,
  Link as LinkIcon,
  Menu,
  MessageCircle,
  MoreHorizontal,
  Music2,
  Play,
  Plus,
  PlusSquare,
  RefreshCw,
  Search,
  Share2,
  ThumbsUp,
  UserPlus,
  X,
  Zap,
  ZapOff,
} from 'lucide-react';
import { Character, Panel } from '../../types/studio';
import {
  AvatarCircle,
  getCharacterHandle,
  IgSendPlaneSvg,
  IosStatusBar,
  SafeAreaHomeBar,
  TikTokNoteSvg,
  VerifiedOrPrivateBadge,
} from './sharedPrimitives';

export function ProfileRenderer({
  panel,
  characters,
}: {
  panel: Panel;
  characters: Character[];
}) {
  const { payload, style, skin } = panel;
  const isDark = panel.appearance === 'dark';
  const char =
    characters.find((c) => c.id === payload.profileCharacterId) || characters[0];
  const fallbackBio =
    "some stories aren't meant to be finished. they're only meant to be remembered.";

  if (skin === 'ig-profile') {
    return (
      <div
        className={`w-full ${
          isDark ? 'bg-black text-white' : 'bg-white text-slate-900'
        }`}
      >
        {style.showStatusBar && <IosStatusBar time={style.statusBarTime} isDark={isDark} style={style} />}
        <div className="px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-1.5 font-bold text-[17px] min-w-0">
            <span className="truncate">{getCharacterHandle(char, skin)}</span>
            <VerifiedOrPrivateBadge character={char} isDark={isDark} />
          </div>
          <div className="flex items-center gap-4 shrink-0">
            <PlusSquare className="w-5 h-5" strokeWidth={1.85} />
            <Menu className="w-5 h-5" strokeWidth={1.85} />
          </div>
        </div>

        <div className="px-4 flex items-center justify-between gap-4">
          <div className="p-[2px] rounded-full bg-gradient-to-tr from-[#FCAF45] via-[#E1306C] to-[#833AB4] shrink-0">
            <div className={`p-[2px] rounded-full ${isDark ? 'bg-black' : 'bg-white'}`}>
              <AvatarCircle character={char} size={74} />
            </div>
          </div>
          <div className="flex-1 grid grid-cols-3 text-center">
            <div>
              <div className="font-bold text-[16px] tabular-nums">{payload.postsCount}</div>
              <div className="text-[12px] opacity-75">Posts</div>
            </div>
            <div>
              <div className="font-bold text-[16px] tabular-nums">{payload.followersCount}</div>
              <div className="text-[12px] opacity-75">Followers</div>
            </div>
            <div>
              <div className="font-bold text-[16px] tabular-nums">{payload.followingCount}</div>
              <div className="text-[12px] opacity-75">Following</div>
            </div>
          </div>
        </div>

        <div className="px-4 pt-2.5">
          <div className="font-semibold text-[14px]">{char?.displayName || char?.name}</div>
          {char?.pronouns && <div className="text-[12px] opacity-60">{char.pronouns}</div>}
          <p className="text-[13.5px] mt-0.5 whitespace-pre-wrap leading-snug">
            {char?.bio || fallbackBio}
          </p>
          {payload.profileLink && (
            <div className="text-[13px] text-[#0095F6] mt-0.5 flex items-center gap-1">
              <LinkIcon className="w-3.5 h-3.5 shrink-0" strokeWidth={1.85} />
              <span className="truncate">{payload.profileLink}</span>
            </div>
          )}
        </div>

        <div className="px-4 py-3 flex items-center gap-1.5">
          <div className="flex-1 py-1.5 rounded-lg bg-[#0095F6] text-white text-center text-[13px] font-semibold">
            Follow
          </div>
          <div
            className={`flex-1 py-1.5 rounded-lg text-center text-[13px] font-semibold ${
              isDark ? 'bg-zinc-800 text-white' : 'bg-slate-100 text-slate-900'
            }`}
          >
            Message
          </div>
          <div
            className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
              isDark ? 'bg-zinc-800 text-white' : 'bg-slate-100 text-slate-900'
            }`}
          >
            <UserPlus className="w-4 h-4" strokeWidth={1.85} />
          </div>
        </div>

        {/* Story Highlights */}
        <div className="px-4 pb-3 flex items-center gap-3.5 overflow-x-auto">
          {payload.highlights.map((h) => (
            <div key={h.id} className="flex flex-col items-center gap-1 shrink-0">
              <div
                className={`w-14 h-14 rounded-full border p-[2px] flex items-center justify-center ${
                  isDark ? 'border-white/20' : 'border-slate-300'
                }`}
              >
                <div
                  className="w-full h-full rounded-full"
                  style={{ backgroundColor: h.color }}
                />
              </div>
              <span className="text-[11px] opacity-80 truncate max-w-[60px]">{h.title}</span>
            </div>
          ))}
        </div>

        {/* IG Profile Tabs */}
        <div className="grid grid-cols-3 border-t border-current/10">
          <div className="py-2.5 flex justify-center border-b-2 border-current">
            <LayoutGrid className="w-5 h-5" strokeWidth={1.85} />
          </div>
          <div className="py-2.5 flex justify-center opacity-45">
            <Film className="w-5 h-5" strokeWidth={1.85} />
          </div>
          <div className="py-2.5 flex justify-center opacity-45">
            <Heart className="w-5 h-5" strokeWidth={1.85} />
          </div>
        </div>

        {/* 3-col Grid */}
        <div className="grid grid-cols-3 gap-0.5">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className={`aspect-square ${
                isDark ? 'bg-zinc-900' : 'bg-slate-100'
              } flex items-center justify-center text-[11px] opacity-40`}
            >
              {char?.coverUrl && i === 0 ? (
                <img
                  src={char.coverUrl}
                  alt="Grid"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                `0${i + 1}`
              )}
            </div>
          ))}
        </div>
        {style.showBottomPanel && <SafeAreaHomeBar isDark={isDark} />}
      </div>
    );
  }

  if (skin === 'fb-profile') {
    return (
      <div
        className={`w-full ${
          isDark ? 'bg-[#18191A] text-[#E4E6EB]' : 'bg-white text-[#050505]'
        }`}
      >
        {style.showStatusBar && <IosStatusBar time={style.statusBarTime} isDark={isDark} style={style} />}
        <div
          className="h-32 w-full relative"
          style={{
            background: char?.coverUrl
              ? `url(${char.coverUrl}) center/cover`
              : `linear-gradient(135deg, #1877F2, #0F172A)`,
          }}
        >
          <div className="absolute top-3 left-3 w-8 h-8 rounded-full bg-black/45 text-white flex items-center justify-center">
            <ArrowLeft className="w-4 h-4" strokeWidth={1.85} />
          </div>
        </div>

        <div className="px-4 pb-4">
          <div className="relative z-10 flex items-end justify-between -mt-12 mb-2.5">
            <div className="relative">
              <div className={`p-1 rounded-full ${isDark ? 'bg-[#18191A]' : 'bg-white'}`}>
                <AvatarCircle character={char} size={88} />
              </div>
              <div
                className={`absolute bottom-1 right-1 w-7 h-7 rounded-full flex items-center justify-center border-2 ${
                  isDark
                    ? 'bg-[#3A3B3C] border-[#18191A] text-white'
                    : 'bg-[#E4E6EB] border-white text-black'
                }`}
              >
                <Camera className="w-3.5 h-3.5" strokeWidth={1.85} />
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 font-bold text-[21px] leading-tight">
            <span>{char?.displayName || char?.name}</span>
            <VerifiedOrPrivateBadge character={char} isDark={isDark} />
          </div>
          <div className={`text-[13.5px] font-medium mt-0.5 ${isDark ? 'text-[#B0B3B8]' : 'text-[#65676B]'}`}>
            <strong className={isDark ? 'text-white' : 'text-black'}>{payload.followersCount}</strong>{' '}
            friends
          </div>
          <p className="text-[14px] mt-2 leading-snug whitespace-pre-wrap">
            {char?.bio || fallbackBio}
          </p>

          <div className="mt-3 flex items-center gap-2">
            <div className="flex-1 py-2 rounded-lg bg-[#1877F2] text-white text-center text-[13.5px] font-semibold flex items-center justify-center gap-1.5">
              <UserPlus className="w-4 h-4" strokeWidth={1.85} /> Add friend
            </div>
            <div
              className={`flex-1 py-2 rounded-lg text-center text-[13.5px] font-semibold flex items-center justify-center gap-1.5 ${
                isDark ? 'bg-[#3A3B3C] text-white' : 'bg-[#E4E6EB] text-black'
              }`}
            >
              <MessageCircle className="w-4 h-4" strokeWidth={1.85} /> Message
            </div>
            <div
              className={`px-3 py-2 rounded-lg flex items-center justify-center ${
                isDark ? 'bg-[#3A3B3C]' : 'bg-[#E4E6EB]'
              }`}
            >
              <MoreHorizontal className="w-4 h-4" strokeWidth={1.85} />
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-current/10 flex items-center gap-2 text-[13px] font-semibold">
            <span className="px-3 py-1 rounded-full bg-[#1877F2]/15 text-[#1877F2]">Posts</span>
            <span className="px-3 py-1 opacity-70">Photos</span>
            <span className="px-3 py-1 opacity-70">Reels</span>
          </div>
        </div>
        {style.showBottomPanel && <SafeAreaHomeBar isDark={isDark} />}
      </div>
    );
  }

  if (skin === 'tiktok-profile') {
    return (
      <div
        className={`w-full ${
          isDark ? 'bg-[#000000] text-white' : 'bg-white text-slate-900'
        }`}
      >
        {style.showStatusBar && <IosStatusBar time={style.statusBarTime} isDark={isDark} style={style} />}
        <div className="px-4 py-3 flex items-center justify-between border-b border-current/[0.06]">
          <ArrowLeft className="w-5 h-5" strokeWidth={1.85} />
          <span className="font-bold text-[15.5px] truncate">
            {char?.displayName || char?.name}
          </span>
          <MoreHorizontal className="w-5 h-5" strokeWidth={1.85} />
        </div>

        <div className="px-4 pt-4 pb-3 flex flex-col items-center text-center">
          <AvatarCircle character={char} size={86} />
          <div className="mt-2 font-semibold text-[14.5px] flex items-center gap-1">
            <span>@{getCharacterHandle(char, skin)}</span>
            <VerifiedOrPrivateBadge character={char} isDark={isDark} />
          </div>

          <div className="mt-3 flex items-center justify-center gap-6">
            <div>
              <div className="font-bold text-[16px] tabular-nums">{payload.followingCount}</div>
              <div className="text-[11.5px] opacity-65">Following</div>
            </div>
            <div>
              <div className="font-bold text-[16px] tabular-nums">{payload.followersCount}</div>
              <div className="text-[11.5px] opacity-65">Followers</div>
            </div>
            <div>
              <div className="font-bold text-[16px] tabular-nums">{payload.postLikes || '48.2K'}</div>
              <div className="text-[11.5px] opacity-65">Likes</div>
            </div>
          </div>

          <div className="mt-3.5 flex items-center gap-1.5">
            <div className="px-8 py-2 rounded-md bg-[#FE2C55] text-white text-[13.5px] font-semibold">
              Follow
            </div>
            <div
              className={`px-4 py-2 rounded-md text-[13.5px] font-semibold ${
                isDark ? 'bg-zinc-800 text-white' : 'bg-slate-100 text-slate-900'
              }`}
            >
              Message
            </div>
          </div>

          <p className="text-[13px] mt-3 leading-snug whitespace-pre-wrap max-w-[280px]">
            {char?.bio || fallbackBio}
          </p>
          {payload.profileLink && (
            <div className="text-[12.5px] font-semibold mt-1 flex items-center gap-1 opacity-85">
              <LinkIcon className="w-3.5 h-3.5" strokeWidth={1.85} /> {payload.profileLink}
            </div>
          )}
        </div>

        <div className="grid grid-cols-3 border-t border-b border-current/10">
          <div className="py-2 flex justify-center border-b-2 border-current">
            <LayoutGrid className="w-4 h-4" strokeWidth={1.85} />
          </div>
          <div className="py-2 flex justify-center opacity-45">
            <RefreshCw className="w-4 h-4" strokeWidth={1.85} />
          </div>
          <div className="py-2 flex justify-center opacity-45">
            <Heart className="w-4 h-4" strokeWidth={1.85} />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-0.5">
          {['12.4K', '8.9K', '41.2K', '3.1K', '19.5K', '7.4K'].map((views, i) => (
            <div
              key={i}
              className={`aspect-[3/4] relative overflow-hidden ${
                isDark ? 'bg-zinc-900' : 'bg-slate-100'
              }`}
            >
              {char?.coverUrl && i === 0 && (
                <img
                  src={char.coverUrl}
                  alt="Video cover"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              )}
              <div className="absolute bottom-1.5 left-1.5 flex items-center gap-1 text-[11px] font-semibold text-white drop-shadow">
                <Play className="w-3 h-3 fill-white" strokeWidth={1.85} />
                <span className="tabular-nums">{views}</span>
              </div>
            </div>
          ))}
        </div>
        {style.showBottomPanel && <SafeAreaHomeBar isDark={isDark} />}
      </div>
    );
  }

  if (skin === 'threads-profile') {
    return (
      <div
        className={`w-full ${
          isDark ? 'bg-[#101010] text-white' : 'bg-white text-slate-900'
        }`}
      >
        {style.showStatusBar && <IosStatusBar time={style.statusBarTime} isDark={isDark} style={style} />}
        <div className="px-4 py-3 flex items-center justify-between">
          <ArrowLeft className="w-5 h-5" strokeWidth={1.85} />
          <MoreHorizontal className="w-5 h-5" strokeWidth={1.85} />
        </div>
        <div className="px-4 pb-3">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 font-bold text-[21px] leading-tight">
                <span className="truncate">{char?.displayName || char?.name}</span>
                <VerifiedOrPrivateBadge character={char} isDark={isDark} />
              </div>
              <div className="flex items-center gap-1.5 mt-1 text-[13.5px]">
                <span>@{getCharacterHandle(char, skin)}</span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] ${
                    isDark ? 'bg-zinc-800 text-zinc-400' : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  threads.net
                </span>
              </div>
            </div>
            <AvatarCircle character={char} size={64} />
          </div>

          <p className="text-[14px] mt-3 leading-snug whitespace-pre-wrap">
            {char?.bio || fallbackBio}
          </p>
          <div className="text-[13px] opacity-60 mt-2.5 tabular-nums">
            {payload.followersCount} followers
          </div>

          <div className="mt-3.5 grid grid-cols-2 gap-2">
            <div
              className={`py-1.5 rounded-xl text-center text-[13.5px] font-semibold ${
                isDark ? 'bg-white text-black' : 'bg-black text-white'
              }`}
            >
              Follow
            </div>
            <div
              className={`py-1.5 rounded-xl border text-center text-[13.5px] font-semibold ${
                isDark ? 'border-zinc-700 text-white' : 'border-slate-300 text-slate-900'
              }`}
            >
              Mention
            </div>
          </div>
        </div>
        <div className="grid grid-cols-3 text-center text-[13.5px] font-semibold border-b border-current/10">
          <div className="py-2.5 border-b-2 border-current">Threads</div>
          <div className="py-2.5 opacity-50">Replies</div>
          <div className="py-2.5 opacity-50">Reposts</div>
        </div>
        {style.showBottomPanel && <SafeAreaHomeBar isDark={isDark} />}
      </div>
    );
  }

  if (skin === 'pinterest-profile') {
    return (
      <div
        className={`w-full ${
          isDark ? 'bg-[#121212] text-white' : 'bg-white text-slate-900'
        }`}
      >
        {style.showStatusBar && <IosStatusBar time={style.statusBarTime} isDark={isDark} style={style} />}
        <div className="px-4 py-3 flex items-center justify-between">
          <ArrowLeft className="w-5 h-5" strokeWidth={1.85} />
          <MoreHorizontal className="w-5 h-5" strokeWidth={1.85} />
        </div>
        <div className="px-4 pb-4 flex flex-col items-center text-center">
          <AvatarCircle character={char} size={88} />
          <h3 className="text-[20px] font-bold mt-2.5">{char?.displayName || char?.name}</h3>
          <div className="text-[12.5px] opacity-65">@{getCharacterHandle(char, skin)}</div>
          <p className="text-[13.5px] mt-2 leading-snug max-w-[290px]">
            {char?.bio || fallbackBio}
          </p>
          <div className="text-[12.5px] mt-2 opacity-80 tabular-nums">
            <strong>{payload.followersCount}</strong> followers ·{' '}
            <strong>{payload.followingCount}</strong> following
          </div>
          <div className="mt-3 flex items-center gap-2">
            <span className="px-5 py-2 rounded-full bg-[#E60023] text-white text-[13px] font-semibold">
              Follow
            </span>
            <span
              className={`px-4 py-2 rounded-full text-[13px] font-semibold ${
                isDark ? 'bg-zinc-800' : 'bg-slate-100'
              }`}
            >
              Message
            </span>
          </div>
        </div>
        <div className="px-4 pb-4 grid grid-cols-2 gap-2.5">
          {payload.highlights.slice(0, 4).map((b) => (
            <div
              key={b.id}
              className={`rounded-2xl overflow-hidden border ${
                isDark ? 'border-white/10 bg-zinc-900' : 'border-slate-200 bg-slate-50'
              }`}
            >
              <div className="h-20 w-full" style={{ backgroundColor: b.color }} />
              <div className="px-2.5 py-1.5 text-[12.5px] font-semibold truncate">{b.title}</div>
            </div>
          ))}
        </div>
        {style.showBottomPanel && <SafeAreaHomeBar isDark={isDark} />}
      </div>
    );
  }

  // X (Twitter) Profile
  return (
    <div
      className={`w-full ${
        isDark ? 'bg-black text-[#E7E9EA]' : 'bg-white text-[#0F1419]'
      }`}
    >
      {style.showStatusBar && <IosStatusBar time={style.statusBarTime} isDark={isDark} style={style} />}
      <div
        className="h-28 w-full relative"
        style={{
          background: char?.coverUrl
            ? `url(${char.coverUrl}) center/cover`
            : `linear-gradient(135deg, ${char?.colorTheme || '#0EA5E9'}, #0F172A)`,
        }}
      >
        <div className="px-3 pt-3 flex items-center justify-between text-white">
          <div className="w-8 h-8 rounded-full bg-black/50 backdrop-blur-md flex items-center justify-center">
            <ArrowLeft className="w-4 h-4" strokeWidth={1.85} />
          </div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-black/50 backdrop-blur-md flex items-center justify-center">
              <Search className="w-4 h-4" strokeWidth={1.85} />
            </div>
            <div className="w-8 h-8 rounded-full bg-black/50 backdrop-blur-md flex items-center justify-center">
              <MoreHorizontal className="w-4 h-4" strokeWidth={1.85} />
            </div>
          </div>
        </div>
      </div>

      <div className="px-4 pb-3">
        <div className="relative z-10 flex items-end justify-between -mt-10 mb-2.5">
          <div className={`p-1 rounded-full ${isDark ? 'bg-black' : 'bg-white'}`}>
            <AvatarCircle character={char} size={74} />
          </div>
          <div className="flex items-center gap-2">
            <div
              className={`w-8 h-8 rounded-full border flex items-center justify-center ${
                isDark ? 'border-zinc-700 text-white' : 'border-slate-300 text-slate-900'
              }`}
            >
              <Bell className="w-4 h-4" strokeWidth={1.85} />
            </div>
            <div
              className={`px-4 py-1.5 rounded-full text-[13px] font-bold ${
                isDark ? 'bg-white text-black' : 'bg-[#0F1419] text-white'
              }`}
            >
              Following
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 font-extrabold text-[19px] leading-tight">
          <span>{char?.displayName || char?.name}</span>
          <VerifiedOrPrivateBadge character={char} isDark={isDark} />
        </div>
        <div className={`text-[14px] ${isDark ? 'text-[#71767B]' : 'text-[#536471]'}`}>
          @{getCharacterHandle(char, skin)}
        </div>
        <p className="text-[14px] mt-2 leading-snug whitespace-pre-wrap">
          {char?.bio || fallbackBio}
        </p>

        <div className={`flex flex-wrap items-center gap-3 text-[12.5px] mt-2 ${isDark ? 'text-[#71767B]' : 'text-[#536471]'}`}>
          {payload.profileLink && (
            <span className="flex items-center gap-1 text-[#1D9BF0]">
              <LinkIcon className="w-3.5 h-3.5 shrink-0" strokeWidth={1.85} /> {payload.profileLink}
            </span>
          )}
          <span className="flex items-center gap-1">
            <Calendar className="w-3.5 h-3.5 shrink-0" strokeWidth={1.85} /> Joined August 2024
          </span>
        </div>

        <div className="flex items-center gap-4 mt-2.5 text-[13.5px]">
          <span>
            <strong className="tabular-nums">{payload.followingCount}</strong>{' '}
            <span className={isDark ? 'text-[#71767B]' : 'text-[#536471]'}>Following</span>
          </span>
          <span>
            <strong className="tabular-nums">{payload.followersCount}</strong>{' '}
            <span className={isDark ? 'text-[#71767B]' : 'text-[#536471]'}>Followers</span>
          </span>
        </div>
      </div>

      {/* X Tabs */}
      <div
        className={`grid grid-cols-4 text-center text-[13px] font-semibold border-b ${
          isDark ? 'border-zinc-800 text-[#71767B]' : 'border-slate-100 text-[#536471]'
        }`}
      >
        <div className={`py-2.5 relative ${isDark ? 'text-white' : 'text-[#0F1419]'}`}>
          Posts
          <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-10 h-[3px] rounded-full bg-[#1D9BF0]" />
        </div>
        <div className="py-2.5">Replies</div>
        <div className="py-2.5">Media</div>
        <div className="py-2.5">Likes</div>
      </div>
      {style.showBottomPanel && <SafeAreaHomeBar isDark={isDark} />}
    </div>
  );
}

export function StoryAndLiveRenderer({
  panel,
  characters,
}: {
  panel: Panel;
  characters: Character[];
}) {
  const { payload, style, skin } = panel;
  const isDark = panel.appearance === 'dark';
  const char =
    characters.find((c) => c.id === payload.storyCharacterId) || characters[0];

  if (skin === 'story-views-ig' || skin === 'story-views-msg') {
    const isIgViews = skin === 'story-views-ig';
    return (
      <div
        className={`w-full ${
          isDark ? 'bg-zinc-950 text-white' : 'bg-white text-slate-900'
        }`}
      >
        {style.showStatusBar && <IosStatusBar time={style.statusBarTime} isDark={isDark} style={style} />}
        {/* Story preview strip header */}
        <div className="px-4 pt-3 pb-2.5 flex items-center justify-between border-b border-current/10">
          <div className="flex items-center gap-2 font-semibold text-[15px]">
            <Eye className="w-4 h-4 shrink-0" strokeWidth={1.85} />
            <span className="tabular-nums">{payload.storyViewCount || '84'}</span>
            <span className="text-[13px] opacity-65 font-normal">
              {isIgViews ? 'Viewers' : 'Viewed by'}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-[11.5px] font-medium opacity-60">
              {isIgViews ? 'Instagram' : 'Messenger'}
            </span>
            <X className="w-4 h-4 opacity-70" strokeWidth={1.85} />
          </div>
        </div>

        <div className="px-4 py-2.5 flex items-center gap-2 border-b border-current/[0.06] bg-current/[0.02]">
          <div className="w-10 h-14 rounded-lg overflow-hidden bg-slate-800 shrink-0 flex items-center justify-center text-[10px] text-white/60">
            {payload.storyMediaUrl ? (
              <img
                src={payload.storyMediaUrl}
                alt="Story thumb"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            ) : (
              'Story'
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[12.5px] font-semibold truncate">
              {payload.storyCaption || "some stories aren't meant to be finished."}
            </div>
            <div className="text-[11px] opacity-60">{payload.storyTimestamp || '2h ago'}</div>
          </div>
        </div>

        <div className="divide-y divide-current/[0.08] px-4">
          {characters.slice(0, 5).map((c, idx) => (
            <div key={c.id} className="py-2.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className={`p-[1.5px] rounded-full shrink-0 ${
                    isIgViews
                      ? 'bg-gradient-to-tr from-[#FCAF45] via-[#E1306C] to-[#833AB4]'
                      : 'bg-[#0084FF]'
                  }`}
                >
                  <div className={`p-[1.5px] rounded-full ${isDark ? 'bg-zinc-950' : 'bg-white'}`}>
                    <AvatarCircle character={c} size={34} />
                  </div>
                </div>
                <div className="min-w-0">
                  <div className="text-[13.5px] font-semibold truncate">{c.name}</div>
                  <div className="text-[11.5px] opacity-60 truncate">
                    @{getCharacterHandle(c, isIgViews ? 'instagram-dm' : 'messenger')}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2.5 shrink-0">
                {idx === 0 && (
                  <Heart className="w-4 h-4 fill-[#FF3040] text-[#FF3040] shrink-0" strokeWidth={1.85} />
                )}
                <IgSendPlaneSvg className="w-4 h-4 opacity-60" />
                <MoreHorizontal className="w-4 h-4 opacity-60" strokeWidth={1.85} />
              </div>
            </div>
          ))}
        </div>
        {style.showBottomPanel && <SafeAreaHomeBar isDark={isDark} />}
      </div>
    );
  }

  if (skin === 'tiktok-live' || skin === 'ig-live') {
    const isTikTokLive = skin === 'tiktok-live';
    return (
      <div className="w-full h-[560px] relative bg-gradient-to-b from-slate-900 via-[#0F172A] to-black text-white flex flex-col justify-between p-3.5 overflow-hidden select-none">
        {payload.storyMediaUrl && (
          <img
            src={payload.storyMediaUrl}
            alt="Live stream"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover opacity-80"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/45 pointer-events-none" />

        <div className="relative z-10 space-y-2">
          {style.showStatusBar && <IosStatusBar time={style.statusBarTime} isDark style={style} />}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 bg-black/45 backdrop-blur-md rounded-full pl-1 pr-2.5 py-1 min-w-0">
              <div
                className={`p-[1.5px] rounded-full shrink-0 ${
                  isTikTokLive
                    ? 'bg-[#FE2C55]'
                    : 'bg-gradient-to-tr from-[#FCAF45] via-[#E1306C] to-[#833AB4]'
                }`}
              >
                <AvatarCircle character={char} size={28} />
              </div>
              <div className="min-w-0">
                <div className="text-[12.5px] font-semibold leading-none truncate">
                  {getCharacterHandle(char, skin)}
                </div>
                <div className="text-[10px] text-slate-300 leading-tight truncate mt-0.5">
                  {char?.name}
                </div>
              </div>
              {isTikTokLive && (
                <span className="ml-1 px-2 py-0.5 rounded-full bg-[#FE2C55] text-white text-[10.5px] font-bold shrink-0">
                  Follow
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <span
                className={`px-2 py-0.5 rounded text-[11px] font-bold uppercase tracking-wide ${
                  isTikTokLive
                    ? 'bg-[#FE2C55]'
                    : 'bg-gradient-to-r from-[#E1306C] to-[#C13584]'
                }`}
              >
                LIVE
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-black/50 text-[11.5px] flex items-center gap-1 tabular-nums">
                <Eye className="w-3.5 h-3.5 shrink-0" strokeWidth={1.85} />{' '}
                {payload.liveViewerCount || '1.8K'}
              </span>
              <X className="w-5 h-5 text-white/85 ml-0.5" strokeWidth={1.85} />
            </div>
          </div>
        </div>

        <div className="relative z-10 space-y-2">
          {payload.livePinnedComment && (
            <div className="bg-black/55 backdrop-blur-md rounded-xl px-3 py-2 text-[12px] border border-white/10">
              <span className="text-sky-300 font-semibold mr-1.5">Pinned</span>
              {payload.livePinnedComment}
            </div>
          )}
          <div className="space-y-1.5 max-h-40 overflow-hidden">
            {payload.messages.slice(0, 4).map((m) => {
              const sender = characters.find((c) => c.id === m.senderId);
              const fallbackLabel =
                m.type === 'event'
                  ? m.eventKind === 'video-call'
                    ? `Video Call${m.callDuration ? ` (${m.callDuration})` : ''}`
                    : m.eventKind === 'audio-call'
                      ? `Audio Call${m.callDuration ? ` (${m.callDuration})` : ''}`
                      : m.text
                  : m.text;
              return (
                <div key={m.id} className="flex items-center gap-2 text-[12.5px]">
                  <AvatarCircle character={sender} size={22} />
                  <span className="font-semibold text-sky-200 shrink-0">{sender?.name}:</span>
                  <span className="text-white/95 truncate">{m.text || fallbackLabel}</span>
                </div>
              );
            })}
          </div>
          <div className="flex items-center gap-2 pt-1">
            <div className="flex-1 rounded-full bg-white/15 backdrop-blur-md px-3.5 py-2 text-[12.5px] text-white/80">
              {isTikTokLive ? 'Add comment...' : 'Comment...'}
            </div>
            <div className="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center shrink-0">
              <Share2 className="w-4 h-4" strokeWidth={1.85} />
            </div>
            <div className="w-9 h-9 rounded-full bg-rose-500/85 flex items-center justify-center shrink-0">
              <Heart className="w-4 h-4 fill-white" strokeWidth={1.85} />
            </div>
          </div>
          {style.showBottomPanel && <SafeAreaHomeBar isDark />}
        </div>
      </div>
    );
  }

  if (skin === 'ig-instant') {
    const version = payload.igInstantVersion || 'reactions';

    if (version === 'capture') {
      return (
        <div className="w-full min-h-[580px] bg-black text-white flex flex-col justify-between px-4 py-4 select-none">
          <div className="flex items-center justify-between px-1">
            <X className="w-5 h-5 text-white shrink-0" strokeWidth={1.85} />
            <span className="text-[15.5px] font-bold tracking-tight text-white">
              {payload.igInstantTitle || 'New instant'}
            </span>
            <LayoutGrid className="w-5 h-5 text-white shrink-0" strokeWidth={1.85} />
          </div>

          <div className="my-auto py-4 flex items-center justify-center">
            <div
              className={`w-[88%] aspect-square rounded-[52px] overflow-hidden bg-zinc-900 relative flex items-center justify-center ${
                payload.storyCloseFriends ? 'ring-2 ring-[#22C55E]' : ''
              }`}
            >
              {payload.storyMediaUrl ? (
                <img
                  src={payload.storyMediaUrl}
                  alt="New instant"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="flex flex-col items-center justify-center text-white/40 px-4 text-center">
                  <Camera className="w-10 h-10 mb-2" strokeWidth={1.85} />
                  <span className="text-[11.5px] font-medium">
                    Upload or pick a photo in Inspector
                  </span>
                </div>
              )}
              {payload.storyCloseFriends && (
                <span className="absolute top-3.5 right-4 px-2 py-0.5 rounded-full bg-[#22C55E] text-black text-[10px] font-bold">
                  Close Friends
                </span>
              )}
            </div>
          </div>

          <div className="pb-2 pt-2 flex flex-col items-center gap-3">
            <div className="flex items-center justify-center gap-9">
              <div className="w-11 h-11 rounded-full bg-[#1C1C1E] flex items-center justify-center">
                {payload.igInstantFlashOn ? (
                  <Zap className="w-5 h-5 text-amber-300" strokeWidth={1.85} />
                ) : (
                  <ZapOff className="w-5 h-5 text-white" strokeWidth={1.85} />
                )}
              </div>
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

    const stripCandidates = [
      payload.storyMediaUrl || '',
      ...(payload.igInstantStripUrls || []),
    ].filter((_, i) => i < 5);
    const stripSlots = Array.from(
      { length: Math.max(4, stripCandidates.length) },
      (_, idx) => stripCandidates[idx] || ''
    );
    const activeThumbIdx = payload.igInstantActiveThumbIndex ?? 0;

    return (
      <div className="w-full min-h-[600px] bg-black text-white flex flex-col justify-between pt-2 pb-3 select-none">
        <div>
          <div className="px-4 pb-1 flex items-center justify-between">
            <X className="w-5 h-5 text-white/85 shrink-0" strokeWidth={1.85} />
            {payload.storyCloseFriends && (
              <span className="px-2 py-0.5 rounded-full bg-[#22C55E]/20 text-[#4ADE80] text-[10px] font-bold">
                Close Friends
              </span>
            )}
          </div>

          <div className="px-4 pt-1 flex justify-center">
            <div
              className={`w-[80%] aspect-square rounded-[52px] overflow-hidden bg-zinc-900 flex items-center justify-center ${
                payload.storyCloseFriends ? 'ring-2 ring-[#22C55E]' : ''
              }`}
            >
              {payload.storyMediaUrl ? (
                <img
                  src={payload.storyMediaUrl}
                  alt="IG Instant"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="flex flex-col items-center justify-center text-white/40 px-4 text-center">
                  <Camera className="w-10 h-10 mb-2" strokeWidth={1.85} />
                  <span className="text-[11px] font-medium">
                    Upload or pick a photo in Inspector
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="px-5 pt-5">
            <div className="text-[15.5px] font-bold text-white mb-3">Reactions</div>

            {reactions.length === 0 ? (
              <div className="text-[12.5px] text-white/45 py-3">
                No reactions yet. Add reactors in Inspector.
              </div>
            ) : (
              <div className="space-y-3">
                {reactions.map((rx) => {
                  const reactor =
                    characters.find((c) => c.id === rx.characterId) || characters[0];
                  const handle = getCharacterHandle(reactor, 'instagram-dm');
                  return (
                    <div
                      key={rx.id}
                      className="flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="relative shrink-0">
                          <AvatarCircle character={reactor} size={42} />
                          <span className="absolute -bottom-0.5 -right-0.5 w-[20px] h-[20px] rounded-full bg-black flex items-center justify-center text-[12px] leading-none">
                            {rx.emoji || '❤️'}
                          </span>
                        </div>
                        <div className="min-w-0">
                          <div className="text-[13.5px] font-semibold text-white truncate leading-tight">
                            {handle}
                          </div>
                          {rx.subtitle && (
                            <div className="text-[11.5px] text-white/55 truncate mt-0.5 leading-tight">
                              {rx.subtitle}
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
            {stripSlots.map((thumbUrl, idx) => {
              const isActive = idx === activeThumbIdx;
              return (
                <div
                  key={`strip_${idx}`}
                  className={`w-11 h-11 rounded-[12px] overflow-hidden bg-zinc-900 shrink-0 transition-opacity ${
                    isActive
                      ? 'ring-2 ring-white opacity-100'
                      : 'opacity-40 border border-white/10'
                  }`}
                >
                  {thumbUrl ? (
                    <img
                      src={thumbUrl}
                      alt={`Instant ${idx + 1}`}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-zinc-800 to-zinc-950" />
                  )}
                </div>
              );
            })}
          </div>
          {style.showBottomPanel && <SafeAreaHomeBar isDark />}
        </div>
      </div>
    );
  }

  if (skin === 'bereal') {
    return (
      <div className="w-full bg-black text-white flex flex-col justify-between p-3.5 select-none">
        {style.showStatusBar && <IosStatusBar time={style.statusBarTime} isDark style={style} />}
        <div className="py-2 flex items-center justify-between">
          <ArrowLeft className="w-5 h-5 opacity-80" strokeWidth={1.85} />
          <div className="text-center">
            <div className="text-[17px] font-extrabold tracking-tight">BeReal.</div>
            <div className="text-[11px] text-white/60">
              {char?.name} · {payload.storyTimestamp || '2h late'}
            </div>
          </div>
          <MoreHorizontal className="w-5 h-5 opacity-80" strokeWidth={1.85} />
        </div>

        <div className="relative aspect-[3/4] rounded-[24px] overflow-hidden bg-zinc-900 my-1">
          {payload.storyMediaUrl ? (
            <img
              src={payload.storyMediaUrl}
              alt="BeReal rear camera"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center text-white/40 p-6 text-center">
              <Camera className="w-10 h-10 mb-2" strokeWidth={1.85} />
              <span className="text-xs">Upload a photo in Inspector</span>
            </div>
          )}

          {/* Front-camera PiP inset */}
          <div className="absolute top-3.5 left-3.5 w-[96px] aspect-[3/4] rounded-2xl overflow-hidden border-2 border-black shadow-2xl bg-zinc-800 flex items-center justify-center">
            {char?.avatarUrl ? (
              <img
                src={char.avatarUrl}
                alt="Front camera selfie"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            ) : (
              <AvatarCircle character={char} size={52} />
            )}
          </div>
        </div>

        <div className="pt-2.5 space-y-2 text-center">
          {payload.storyCaption && (
            <p className="text-[13.5px] text-white/90">{payload.storyCaption}</p>
          )}
          <div className="flex items-center justify-center gap-2 text-[12px] text-white/60">
            <span>Add a RealMoji</span>
            <span>·</span>
            <span>{payload.storyViewCount || '14'} reactions</span>
          </div>
          {style.showBottomPanel && <SafeAreaHomeBar isDark />}
        </div>
      </div>
    );
  }

  // Instagram Story / Facebook Story / TikTok Story / Snapchat Story
  const isFbStory = skin === 'fb-story';
  const isTikTokStory = skin === 'tiktok-story';

  return (
    <div className="w-full h-[560px] relative bg-gradient-to-b from-slate-800 via-slate-900 to-slate-950 text-white flex flex-col justify-between p-3.5 overflow-hidden select-none">
      {payload.storyMediaUrl && (
        <img
          src={payload.storyMediaUrl}
          alt="Story"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover"
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/45 pointer-events-none" />

      {/* Top Story Progress & Author */}
      <div className="relative z-10 space-y-2.5">
        {style.showStatusBar && <IosStatusBar time={style.statusBarTime} isDark style={style} />}
        <div className="flex gap-1">
          <div className="h-[2.5px] flex-1 rounded-full bg-white" />
          <div className="h-[2.5px] flex-1 rounded-full bg-white/35" />
          <div className="h-[2.5px] flex-1 rounded-full bg-white/35" />
        </div>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 min-w-0">
            <div
              className={`p-[1.5px] rounded-full shrink-0 ${
                isFbStory
                  ? 'bg-[#1877F2]'
                  : payload.storyCloseFriends
                    ? 'bg-[#22C55E]'
                    : 'bg-gradient-to-tr from-[#FCAF45] via-[#E1306C] to-[#833AB4]'
              }`}
            >
              <div className="p-[1px] rounded-full bg-black">
                <AvatarCircle character={char} size={30} />
              </div>
            </div>
            <div className="min-w-0">
              <div className="text-[13px] font-semibold flex items-center gap-1.5">
                <span className="truncate">
                  {isFbStory ? char?.displayName || char?.name : getCharacterHandle(char, skin)}
                </span>
                <span className="text-[11.5px] text-white/65 font-normal shrink-0">
                  {payload.storyTimestamp || '2h'}
                </span>
              </div>
              {payload.storyMusicTrack && (
                <div className="text-[11px] text-white/85 flex items-center gap-1 truncate">
                  {isTikTokStory ? (
                    <TikTokNoteSvg className="w-3 h-3 shrink-0" />
                  ) : (
                    <Music2 className="w-3.5 h-3.5 shrink-0" strokeWidth={1.85} />
                  )}
                  <span className="truncate">{payload.storyMusicTrack}</span>
                </div>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <MoreHorizontal className="w-5 h-5 shrink-0" strokeWidth={1.85} />
            <X className="w-5 h-5 shrink-0" strokeWidth={1.85} />
          </div>
        </div>
      </div>

      {/* Center Sticker & Caption */}
      <div className="relative z-10 flex flex-col items-center gap-4 my-auto px-2">
        {payload.storyStickerType === 'poll' && (
          <div className="w-full max-w-[260px] rounded-2xl bg-white text-slate-900 overflow-hidden shadow-xl">
            <div className="bg-slate-900 text-white px-4 py-2.5 text-center font-bold text-[14px]">
              {payload.storyStickerPrompt || 'still up?'}
            </div>
            <div className="divide-y divide-slate-200 text-[13.5px] font-semibold">
              <div className="px-4 py-2.5 text-center">{payload.storyStickerOptionA}</div>
              <div className="px-4 py-2.5 text-center">{payload.storyStickerOptionB}</div>
            </div>
          </div>
        )}
        {payload.storyStickerType === 'question' && (
          <div className="w-full max-w-[260px] rounded-2xl bg-white text-slate-900 p-3.5 shadow-xl text-center">
            <div className="font-bold text-[14px] mb-2">
              {payload.storyStickerPrompt || 'Ask me anything'}
            </div>
            <div className="rounded-xl bg-slate-100 py-2.5 text-[12.5px] text-slate-500">
              Type something...
            </div>
          </div>
        )}
        {payload.storyCaption && (
          <div className="px-3.5 py-1.5 rounded-xl bg-black/55 backdrop-blur-md text-[14px] text-center">
            {payload.storyCaption}
          </div>
        )}
      </div>

      {/* Bottom Reply Bar */}
      <div className="relative z-10 space-y-2">
        <div className="flex items-center gap-2.5">
          <div className="flex-1 rounded-full border border-white/40 px-4 py-2 text-[13px] text-white/85">
            {isFbStory ? 'Send a message...' : 'Send message...'}
          </div>
          {isFbStory ? (
            <div className="w-9 h-9 rounded-full bg-[#1877F2] text-white flex items-center justify-center shrink-0">
              <ThumbsUp className="w-4 h-4 fill-current" strokeWidth={1.85} />
            </div>
          ) : (
            <Heart className="w-6 h-6 shrink-0" strokeWidth={1.85} />
          )}
          <IgSendPlaneSvg className="w-6 h-6 shrink-0" />
        </div>
        {style.showBottomPanel && <SafeAreaHomeBar isDark />}
      </div>
    </div>
  );
}
