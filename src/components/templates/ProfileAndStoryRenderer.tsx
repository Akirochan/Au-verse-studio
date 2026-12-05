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
import { EditableImage, LiveText, LiveUiLabel, useLiveEdit } from './LiveEditContext';

export function ProfileRenderer({
  panel,
  characters,
}: {
  panel: Panel;
  characters: Character[];
}) {
  const { payload, style, skin } = panel;
  const { onUpdatePayload, onUpdateCharacter, editable } = useLiveEdit();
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
            <LiveText
              value={getCharacterHandle(char, skin)}
              onCommit={(val) => char && onUpdateCharacter(char.id, { username: val })}
              className="truncate"
            />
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
              <div className="font-bold text-[16px] tabular-nums">
                <LiveText value={payload.postsCount} onCommit={(val) => onUpdatePayload({ postsCount: val })} />
              </div>
              <div className="text-[12px] opacity-75">
                <LiveUiLabel labelKey="igPosts" fallback="Posts" />
              </div>
            </div>
            <div>
              <div className="font-bold text-[16px] tabular-nums">
                <LiveText value={payload.followersCount} onCommit={(val) => onUpdatePayload({ followersCount: val })} />
              </div>
              <div className="text-[12px] opacity-75">
                <LiveUiLabel labelKey="igFollowers" fallback="Followers" />
              </div>
            </div>
            <div>
              <div className="font-bold text-[16px] tabular-nums">
                <LiveText value={payload.followingCount} onCommit={(val) => onUpdatePayload({ followingCount: val })} />
              </div>
              <div className="text-[12px] opacity-75">
                <LiveUiLabel labelKey="igFollowing" fallback="Following" />
              </div>
            </div>
          </div>
        </div>

        <div className="px-4 pt-2.5">
          <div className="font-semibold text-[14px]">
            <LiveText value={char?.displayName || char?.name || 'Name'} onCommit={(val) => char && onUpdateCharacter(char.id, { displayName: val })} />
          </div>
          {char?.pronouns && (
            <div className="text-[12px] opacity-60">
              <LiveText value={char.pronouns} onCommit={(val) => char && onUpdateCharacter(char.id, { pronouns: val })} />
            </div>
          )}
          <p className="text-[13.5px] mt-0.5 whitespace-pre-wrap leading-snug">
            <LiveText value={char?.bio || fallbackBio} onCommit={(val) => char && onUpdateCharacter(char.id, { bio: val })} multiline />
          </p>
          {payload.profileLink && (
            <div className="text-[13px] text-[#0095F6] mt-0.5 flex items-center gap-1">
              <LinkIcon className="w-3.5 h-3.5 shrink-0" strokeWidth={1.85} />
              <LiveText value={payload.profileLink} onCommit={(val) => onUpdatePayload({ profileLink: val })} className="truncate" />
            </div>
          )}
        </div>

        <div className="px-4 py-3 flex items-center gap-1.5">
          <div className="flex-1 py-1.5 rounded-lg bg-[#0095F6] text-white text-center text-[13px] font-semibold">
            <LiveUiLabel labelKey="profileFollow" fallback="Follow" />
          </div>
          <div
            className={`flex-1 py-1.5 rounded-lg text-center text-[13px] font-semibold ${
              isDark ? 'bg-zinc-800 text-white' : 'bg-slate-100 text-slate-900'
            }`}
          >
            <LiveUiLabel labelKey="profileMessage" fallback="Message" />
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
              <LiveText
                value={h.title}
                onCommit={(val) =>
                  onUpdatePayload({
                    highlights: payload.highlights.map((item) =>
                      item.id === h.id ? { ...item, title: val } : item
                    ),
                  })
                }
                className="text-[11px] opacity-80 truncate max-w-[60px]"
              />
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
              {i === 0 ? (
                <EditableImage
                  src={char?.coverUrl}
                  alt="Grid"
                  onChangeUrl={(url) => char && onUpdateCharacter(char.id, { coverUrl: url })}
                  className="w-full h-full"
                  placeholder={<span className="w-full h-full flex items-center justify-center">01</span>}
                />
              ) : (
                <LiveUiLabel labelKey={`igGridSlot_${i}`} fallback={`0${i + 1}`} />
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
        <div className="h-32 w-full relative overflow-hidden">
          <EditableImage
            src={char?.coverUrl}
            alt="Cover"
            onChangeUrl={(url) => char && onUpdateCharacter(char.id, { coverUrl: url })}
            className="w-full h-full"
            placeholder={
              <div
                className="w-full h-full"
                style={{ background: 'linear-gradient(135deg, #1877F2, #0F172A)' }}
              />
            }
          />
          <div className="absolute top-3 left-3 w-8 h-8 rounded-full bg-black/45 text-white flex items-center justify-center pointer-events-none">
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
            <LiveText value={char?.displayName || char?.name || 'Name'} onCommit={(val) => char && onUpdateCharacter(char.id, { displayName: val })} />
            <VerifiedOrPrivateBadge character={char} isDark={isDark} />
          </div>
          <div className={`text-[13.5px] font-medium mt-0.5 ${isDark ? 'text-[#B0B3B8]' : 'text-[#65676B]'}`}>
            <strong className={isDark ? 'text-white' : 'text-black'}>
              <LiveText value={payload.followersCount} onCommit={(val) => onUpdatePayload({ followersCount: val })} />
            </strong>{' '}
            <LiveUiLabel labelKey="fbFriends" fallback="friends" />
          </div>
          <p className="text-[14px] mt-2 leading-snug whitespace-pre-wrap">
            <LiveText value={char?.bio || fallbackBio} onCommit={(val) => char && onUpdateCharacter(char.id, { bio: val })} multiline />
          </p>

          <div className="mt-3 flex items-center gap-2">
            <div className="flex-1 py-2 rounded-lg bg-[#1877F2] text-white text-center text-[13.5px] font-semibold flex items-center justify-center gap-1.5">
              <UserPlus className="w-4 h-4" strokeWidth={1.85} />
              <LiveUiLabel labelKey="fbAddFriend" fallback="Add friend" />
            </div>
            <div
              className={`flex-1 py-2 rounded-lg text-center text-[13.5px] font-semibold flex items-center justify-center gap-1.5 ${
                isDark ? 'bg-[#3A3B3C] text-white' : 'bg-[#E4E6EB] text-black'
              }`}
            >
              <MessageCircle className="w-4 h-4" strokeWidth={1.85} />
              <LiveUiLabel labelKey="profileMessage" fallback="Message" />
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
            <LiveUiLabel labelKey="fbTabPosts" fallback="Posts" className="px-3 py-1 rounded-full bg-[#1877F2]/15 text-[#1877F2]" />
            <LiveUiLabel labelKey="fbTabPhotos" fallback="Photos" className="px-3 py-1 opacity-70" />
            <LiveUiLabel labelKey="fbTabReels" fallback="Reels" className="px-3 py-1 opacity-70" />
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
          <LiveText
            value={char?.displayName || char?.name || 'Name'}
            onCommit={(val) => char && onUpdateCharacter(char.id, { displayName: val })}
            className="font-bold text-[15.5px] truncate"
          />
          <MoreHorizontal className="w-5 h-5" strokeWidth={1.85} />
        </div>

        <div className="px-4 pt-4 pb-3 flex flex-col items-center text-center">
          <AvatarCircle character={char} size={86} />
          <div className="mt-2 font-semibold text-[14.5px] flex items-center gap-1">
            <span>
              @
              <LiveText
                value={getCharacterHandle(char, skin)}
                onCommit={(val) => char && onUpdateCharacter(char.id, { username: val })}
              />
            </span>
            <VerifiedOrPrivateBadge character={char} isDark={isDark} />
          </div>

          <div className="mt-3 flex items-center justify-center gap-6">
            <div>
              <div className="font-bold text-[16px] tabular-nums">
                <LiveText value={payload.followingCount} onCommit={(val) => onUpdatePayload({ followingCount: val })} />
              </div>
              <div className="text-[11.5px] opacity-65">
                <LiveUiLabel labelKey="ttFollowing" fallback="Following" />
              </div>
            </div>
            <div>
              <div className="font-bold text-[16px] tabular-nums">
                <LiveText value={payload.followersCount} onCommit={(val) => onUpdatePayload({ followersCount: val })} />
              </div>
              <div className="text-[11.5px] opacity-65">
                <LiveUiLabel labelKey="ttFollowers" fallback="Followers" />
              </div>
            </div>
            <div>
              <div className="font-bold text-[16px] tabular-nums">
                <LiveText value={payload.postLikes || '48.2K'} onCommit={(val) => onUpdatePayload({ postLikes: val })} />
              </div>
              <div className="text-[11.5px] opacity-65">
                <LiveUiLabel labelKey="ttLikes" fallback="Likes" />
              </div>
            </div>
          </div>

          <div className="mt-3.5 flex items-center gap-1.5">
            <div className="px-8 py-2 rounded-md bg-[#FE2C55] text-white text-[13.5px] font-semibold">
              <LiveUiLabel labelKey="profileFollow" fallback="Follow" />
            </div>
            <div
              className={`px-4 py-2 rounded-md text-[13.5px] font-semibold ${
                isDark ? 'bg-zinc-800 text-white' : 'bg-slate-100 text-slate-900'
              }`}
            >
              <LiveUiLabel labelKey="profileMessage" fallback="Message" />
            </div>
          </div>

          <p className="text-[13px] mt-3 leading-snug whitespace-pre-wrap max-w-[280px]">
            <LiveText value={char?.bio || fallbackBio} onCommit={(val) => char && onUpdateCharacter(char.id, { bio: val })} multiline />
          </p>
          {payload.profileLink && (
            <div className="text-[12.5px] font-semibold mt-1 flex items-center gap-1 opacity-85">
              <LinkIcon className="w-3.5 h-3.5 shrink-0" strokeWidth={1.85} />
              <LiveText value={payload.profileLink} onCommit={(val) => onUpdatePayload({ profileLink: val })} />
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
              {i === 0 && (
                <EditableImage
                  src={char?.coverUrl}
                  alt="Video cover"
                  onChangeUrl={(url) => char && onUpdateCharacter(char.id, { coverUrl: url })}
                  className="w-full h-full"
                  placeholder={<div className="w-full h-full" />}
                />
              )}
              <div className="absolute bottom-1.5 left-1.5 flex items-center gap-1 text-[11px] font-semibold text-white drop-shadow">
                <Play className="w-3 h-3 fill-white shrink-0" strokeWidth={1.85} />
                <LiveUiLabel labelKey={`ttGridViews_${i}`} fallback={views} className="tabular-nums" />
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
                <LiveText
                  value={char?.displayName || char?.name || 'Name'}
                  onCommit={(val) => char && onUpdateCharacter(char.id, { displayName: val })}
                  className="truncate"
                />
                <VerifiedOrPrivateBadge character={char} isDark={isDark} />
              </div>
              <div className="flex items-center gap-1.5 mt-1 text-[13.5px]">
                <span>
                  @
                  <LiveText
                    value={getCharacterHandle(char, skin)}
                    onCommit={(val) => char && onUpdateCharacter(char.id, { username: val })}
                  />
                </span>
                <LiveUiLabel
                  labelKey="threadsBadge"
                  fallback="threads.net"
                  className={`px-2 py-0.5 rounded-full text-[11px] ${
                    isDark ? 'bg-zinc-800 text-zinc-400' : 'bg-slate-100 text-slate-500'
                  }`}
                />
              </div>
            </div>
            <AvatarCircle character={char} size={64} />
          </div>

          <p className="text-[14px] mt-3 leading-snug whitespace-pre-wrap">
            <LiveText value={char?.bio || fallbackBio} onCommit={(val) => char && onUpdateCharacter(char.id, { bio: val })} multiline />
          </p>
          <div className="text-[13px] opacity-60 mt-2.5 tabular-nums">
            <LiveText value={payload.followersCount} onCommit={(val) => onUpdatePayload({ followersCount: val })} />{' '}
            <LiveUiLabel labelKey="threadsFollowers" fallback="followers" />
          </div>

          <div className="mt-3.5 grid grid-cols-2 gap-2">
            <div
              className={`py-1.5 rounded-xl text-center text-[13.5px] font-semibold ${
                isDark ? 'bg-white text-black' : 'bg-black text-white'
              }`}
            >
              <LiveUiLabel labelKey="profileFollow" fallback="Follow" />
            </div>
            <div
              className={`py-1.5 rounded-xl border text-center text-[13.5px] font-semibold ${
                isDark ? 'border-zinc-700 text-white' : 'border-slate-300 text-slate-900'
              }`}
            >
              <LiveUiLabel labelKey="threadsMention" fallback="Mention" />
            </div>
          </div>
        </div>
        <div className="grid grid-cols-3 text-center text-[13.5px] font-semibold border-b border-current/10">
          <div className="py-2.5 border-b-2 border-current">
            <LiveUiLabel labelKey="threadsTab" fallback="Threads" />
          </div>
          <div className="py-2.5 opacity-50">
            <LiveUiLabel labelKey="threadsTabReplies" fallback="Replies" />
          </div>
          <div className="py-2.5 opacity-50">
            <LiveUiLabel labelKey="threadsTabReposts" fallback="Reposts" />
          </div>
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
          <h3 className="text-[20px] font-bold mt-2.5">
            <LiveText value={char?.displayName || char?.name || 'Name'} onCommit={(val) => char && onUpdateCharacter(char.id, { displayName: val })} />
          </h3>
          <div className="text-[12.5px] opacity-65">
            @<LiveText value={getCharacterHandle(char, skin)} onCommit={(val) => char && onUpdateCharacter(char.id, { username: val })} />
          </div>
          <p className="text-[13.5px] mt-2 leading-snug max-w-[290px]">
            <LiveText value={char?.bio || fallbackBio} onCommit={(val) => char && onUpdateCharacter(char.id, { bio: val })} multiline />
          </p>
          <div className="text-[12.5px] mt-2 opacity-80 tabular-nums">
            <strong>
              <LiveText value={payload.followersCount} onCommit={(val) => onUpdatePayload({ followersCount: val })} />
            </strong>{' '}
            <LiveUiLabel labelKey="pinFollowers" fallback="followers" /> ·{' '}
            <strong>
              <LiveText value={payload.followingCount} onCommit={(val) => onUpdatePayload({ followingCount: val })} />
            </strong>{' '}
            <LiveUiLabel labelKey="pinFollowing" fallback="following" />
          </div>
          <div className="mt-3 flex items-center gap-2">
            <span className="px-5 py-2 rounded-full bg-[#E60023] text-white text-[13px] font-semibold">
              <LiveUiLabel labelKey="profileFollow" fallback="Follow" />
            </span>
            <span
              className={`px-4 py-2 rounded-full text-[13px] font-semibold ${
                isDark ? 'bg-zinc-800' : 'bg-slate-100'
              }`}
            >
              <LiveUiLabel labelKey="profileMessage" fallback="Message" />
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
              <div className="px-2.5 py-1.5 text-[12.5px] font-semibold truncate">
                <LiveText
                  value={b.title}
                  onCommit={(val) =>
                    onUpdatePayload({
                      highlights: payload.highlights.map((item) =>
                        item.id === b.id ? { ...item, title: val } : item
                      ),
                    })
                  }
                />
              </div>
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
      <div className="h-28 w-full relative overflow-hidden">
        <EditableImage
          src={char?.coverUrl}
          alt="Banner"
          onChangeUrl={(url) => char && onUpdateCharacter(char.id, { coverUrl: url })}
          className="w-full h-full"
          placeholder={
            <div
              className="w-full h-full"
              style={{
                background: `linear-gradient(135deg, ${char?.colorTheme || '#0EA5E9'}, #0F172A)`,
              }}
            />
          }
        />
        <div className="absolute inset-x-0 top-0 px-3 pt-3 flex items-center justify-between text-white pointer-events-none">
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
              <LiveUiLabel labelKey="xFollowBtn" fallback="Following" />
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 font-extrabold text-[19px] leading-tight">
          <LiveText value={char?.displayName || char?.name || 'Name'} onCommit={(val) => char && onUpdateCharacter(char.id, { displayName: val })} />
          <VerifiedOrPrivateBadge character={char} isDark={isDark} />
        </div>
        <div className={`text-[14px] ${isDark ? 'text-[#71767B]' : 'text-[#536471]'}`}>
          @<LiveText value={getCharacterHandle(char, skin)} onCommit={(val) => char && onUpdateCharacter(char.id, { username: val })} />
        </div>
        <p className="text-[14px] mt-2 leading-snug whitespace-pre-wrap">
          <LiveText value={char?.bio || fallbackBio} onCommit={(val) => char && onUpdateCharacter(char.id, { bio: val })} multiline />
        </p>

        <div className={`flex flex-wrap items-center gap-3 text-[12.5px] mt-2 ${isDark ? 'text-[#71767B]' : 'text-[#536471]'}`}>
          {payload.profileLink && (
            <span className="flex items-center gap-1 text-[#1D9BF0]">
              <LinkIcon className="w-3.5 h-3.5 shrink-0" strokeWidth={1.85} />
              <LiveText value={payload.profileLink} onCommit={(val) => onUpdatePayload({ profileLink: val })} />
            </span>
          )}
          <span className="flex items-center gap-1">
            <Calendar className="w-3.5 h-3.5 shrink-0" strokeWidth={1.85} />
            <LiveUiLabel labelKey="xJoined" fallback="Joined August 2024" />
          </span>
        </div>

        <div className="flex items-center gap-4 mt-2.5 text-[13.5px]">
          <span>
            <strong className="tabular-nums">
              <LiveText value={payload.followingCount} onCommit={(val) => onUpdatePayload({ followingCount: val })} />
            </strong>{' '}
            <LiveUiLabel labelKey="xFollowing" fallback="Following" className={isDark ? 'text-[#71767B]' : 'text-[#536471]'} />
          </span>
          <span>
            <strong className="tabular-nums">
              <LiveText value={payload.followersCount} onCommit={(val) => onUpdatePayload({ followersCount: val })} />
            </strong>{' '}
            <LiveUiLabel labelKey="xFollowers" fallback="Followers" className={isDark ? 'text-[#71767B]' : 'text-[#536471]'} />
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
          <LiveUiLabel labelKey="xTabPosts" fallback="Posts" />
          <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-10 h-[3px] rounded-full bg-[#1D9BF0]" />
        </div>
        <div className="py-2.5">
          <LiveUiLabel labelKey="xTabReplies" fallback="Replies" />
        </div>
        <div className="py-2.5">
          <LiveUiLabel labelKey="xTabMedia" fallback="Media" />
        </div>
        <div className="py-2.5">
          <LiveUiLabel labelKey="xTabLikes" fallback="Likes" />
        </div>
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
  const { onUpdatePayload, onUpdateCharacter, editable } = useLiveEdit();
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
            <LiveText
              value={payload.storyViewCount || '84'}
              onCommit={(val) => onUpdatePayload({ storyViewCount: val })}
              className="tabular-nums"
            />
            <LiveUiLabel
              labelKey={isIgViews ? 'storyViewsIgLbl' : 'storyViewsMsgLbl'}
              fallback={isIgViews ? 'Viewers' : 'Viewed by'}
              className="text-[13px] opacity-65 font-normal"
            />
          </div>
          <div className="flex items-center gap-3">
            <LiveUiLabel
              labelKey={isIgViews ? 'storyPlatformIg' : 'storyPlatformMsg'}
              fallback={isIgViews ? 'Instagram' : 'Messenger'}
              className="text-[11.5px] font-medium opacity-60"
            />
            <X className="w-4 h-4 opacity-70" strokeWidth={1.85} />
          </div>
        </div>

        <div className="px-4 py-2.5 flex items-center gap-2 border-b border-current/[0.06] bg-current/[0.02]">
          <EditableImage
            src={payload.storyMediaUrl}
            alt="Story thumb"
            onChangeUrl={(url) => onUpdatePayload({ storyMediaUrl: url })}
            className="w-10 h-14 rounded-lg overflow-hidden bg-slate-800 shrink-0"
            placeholder={
              <span className="w-full h-full flex items-center justify-center text-[10px] text-white/60">
                Story
              </span>
            }
          />
          <div className="min-w-0 flex-1">
            <div className="text-[12.5px] font-semibold truncate">
              <LiveText
                value={payload.storyCaption || "some stories aren't meant to be finished."}
                onCommit={(val) => onUpdatePayload({ storyCaption: val })}
              />
            </div>
            <div className="text-[11px] opacity-60">
              <LiveText
                value={payload.storyTimestamp || '2h ago'}
                onCommit={(val) => onUpdatePayload({ storyTimestamp: val })}
              />
            </div>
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
                  <div className="text-[13.5px] font-semibold truncate">
                    <LiveText value={c.name} onCommit={(val) => onUpdateCharacter(c.id, { name: val })} />
                  </div>
                  <div className="text-[11.5px] opacity-60 truncate">
                    @
                    <LiveText
                      value={getCharacterHandle(c, isIgViews ? 'instagram-dm' : 'messenger')}
                      onCommit={(val) => onUpdateCharacter(c.id, { username: val })}
                    />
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
        <div className="absolute inset-0">
          <EditableImage
            src={payload.storyMediaUrl}
            alt="Live stream"
            onChangeUrl={(url) => onUpdatePayload({ storyMediaUrl: url })}
            className="w-full h-full"
            imgClassName="w-full h-full object-cover opacity-80"
            placeholder={<div className="w-full h-full" />}
          />
        </div>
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
                  <LiveText
                    value={getCharacterHandle(char, skin)}
                    onCommit={(val) => char && onUpdateCharacter(char.id, { username: val })}
                  />
                </div>
                <div className="text-[10px] text-slate-300 leading-tight truncate mt-0.5">
                  <LiveText
                    value={char?.name || 'Host'}
                    onCommit={(val) => char && onUpdateCharacter(char.id, { name: val })}
                  />
                </div>
              </div>
              {isTikTokLive && (
                <LiveUiLabel
                  labelKey="liveFollowBtn"
                  fallback="Follow"
                  className="ml-1 px-2 py-0.5 rounded-full bg-[#FE2C55] text-white text-[10.5px] font-bold shrink-0"
                />
              )}
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <LiveUiLabel
                labelKey="liveBadgeText"
                fallback="LIVE"
                className={`px-2 py-0.5 rounded text-[11px] font-bold uppercase tracking-wide ${
                  isTikTokLive
                    ? 'bg-[#FE2C55]'
                    : 'bg-gradient-to-r from-[#E1306C] to-[#C13584]'
                }`}
              />
              <span className="px-2.5 py-0.5 rounded-full bg-black/50 text-[11.5px] flex items-center gap-1 tabular-nums">
                <Eye className="w-3.5 h-3.5 shrink-0" strokeWidth={1.85} />{' '}
                <LiveText value={payload.liveViewerCount || '1.8K'} onCommit={(val) => onUpdatePayload({ liveViewerCount: val })} />
              </span>
              <X className="w-5 h-5 text-white/85 ml-0.5" strokeWidth={1.85} />
            </div>
          </div>
        </div>

        <div className="relative z-10 space-y-2">
          {payload.livePinnedComment && (
            <div className="bg-black/55 backdrop-blur-md rounded-xl px-3 py-2 text-[12px] border border-white/10">
              <LiveUiLabel labelKey="livePinnedLbl" fallback="Pinned" className="text-sky-300 font-semibold mr-1.5" />
              <LiveText value={payload.livePinnedComment} onCommit={(val) => onUpdatePayload({ livePinnedComment: val })} />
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
                  <span className="font-semibold text-sky-200 shrink-0">
                    <LiveText
                      value={sender?.name || 'Viewer'}
                      onCommit={(val) => sender && onUpdateCharacter(sender.id, { name: val })}
                    />
                    :
                  </span>
                  <LiveText
                    value={m.text || fallbackLabel}
                    onCommit={(val) =>
                      onUpdatePayload({
                        messages: payload.messages.map((item) =>
                          item.id === m.id ? { ...item, text: val } : item
                        ),
                      })
                    }
                    className="text-white/95 truncate"
                  />
                </div>
              );
            })}
          </div>
          <div className="flex items-center gap-2 pt-1">
            <div className="flex-1 rounded-full bg-white/15 backdrop-blur-md px-3.5 py-2 text-[12.5px] text-white/80">
              <LiveUiLabel
                labelKey={isTikTokLive ? 'ttLiveCommentPlaceholder' : 'igLiveCommentPlaceholder'}
                fallback={isTikTokLive ? 'Add comment...' : 'Comment...'}
              />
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
            <LiveText
              value={payload.igInstantTitle || 'New instant'}
              onCommit={(val) => onUpdatePayload({ igInstantTitle: val })}
              className="text-[15.5px] font-bold tracking-tight text-white"
            />
            <LayoutGrid className="w-5 h-5 text-white shrink-0" strokeWidth={1.85} />
          </div>

          <div className="my-auto py-4 flex items-center justify-center">
            <div
              className={`w-[88%] aspect-square rounded-[52px] overflow-hidden bg-zinc-900 relative flex items-center justify-center ${
                payload.storyCloseFriends ? 'ring-2 ring-[#22C55E]' : ''
              }`}
            >
              <EditableImage
                src={payload.storyMediaUrl}
                alt="New instant"
                onChangeUrl={(url) => onUpdatePayload({ storyMediaUrl: url })}
                className="w-full h-full"
                placeholder={
                  <div className="w-full h-full flex flex-col items-center justify-center text-white/40 px-4 text-center">
                    <Camera className="w-10 h-10 mb-2" strokeWidth={1.85} />
                    <span className="text-[11.5px] font-medium">Click to add photo</span>
                  </div>
                }
              />
              {payload.storyCloseFriends && (
                <LiveUiLabel
                  labelKey="instantCloseFriends"
                  fallback="Close Friends"
                  className="absolute top-3.5 right-4 px-2 py-0.5 rounded-full bg-[#22C55E] text-black text-[10px] font-bold"
                />
              )}
            </div>
          </div>

          <div className="pb-2 pt-2 flex flex-col items-center gap-3">
            <div className="flex items-center justify-center gap-9">
              <button
                type="button"
                onClick={() =>
                  editable && onUpdatePayload({ igInstantFlashOn: !payload.igInstantFlashOn })
                }
                className="w-11 h-11 rounded-full bg-[#1C1C1E] flex items-center justify-center"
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
              <LiveUiLabel
                labelKey="instantCloseFriends"
                fallback="Close Friends"
                className="px-2 py-0.5 rounded-full bg-[#22C55E]/20 text-[#4ADE80] text-[10px] font-bold"
              />
            )}
          </div>

          <div className="px-4 pt-1 flex justify-center">
            <div
              className={`w-[80%] aspect-square rounded-[52px] overflow-hidden bg-zinc-900 flex items-center justify-center ${
                payload.storyCloseFriends ? 'ring-2 ring-[#22C55E]' : ''
              }`}
            >
              <EditableImage
                src={payload.storyMediaUrl}
                alt="IG Instant"
                onChangeUrl={(url) => onUpdatePayload({ storyMediaUrl: url })}
                className="w-full h-full"
                placeholder={
                  <div className="w-full h-full flex flex-col items-center justify-center text-white/40 px-4 text-center">
                    <Camera className="w-10 h-10 mb-2" strokeWidth={1.85} />
                    <span className="text-[11px] font-medium">Click to add photo</span>
                  </div>
                }
              />
            </div>
          </div>

          <div className="px-5 pt-5">
            <LiveUiLabel labelKey="instantReactionsTitle" fallback="Reactions" className="block text-[15.5px] font-bold text-white mb-3" />

            {reactions.length === 0 ? (
              <div className="text-[12.5px] text-white/45 py-3">
                <LiveUiLabel labelKey="instantNoReactions" fallback="No reactions yet. Add reactors in Inspector." />
              </div>
            ) : (
              <div className="space-y-3">
                {reactions.map((rx) => {
                  const reactor =
                    characters.find((c) => c.id === rx.characterId) || characters[0];
                  const handle = getCharacterHandle(reactor, 'instagram-dm');
                  const isRealReaction = Boolean(payload.igInstantReactions);
                  return (
                    <div
                      key={rx.id}
                      className="flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="relative shrink-0">
                          <AvatarCircle character={reactor} size={42} />
                          <LiveText
                            value={rx.emoji || '❤️'}
                            onCommit={(val) =>
                              onUpdatePayload({
                                igInstantReactions: (isRealReaction
                                  ? payload.igInstantReactions || []
                                  : reactions
                                ).map((item) => (item.id === rx.id ? { ...item, emoji: val } : item)),
                              })
                            }
                            className="absolute -bottom-0.5 -right-0.5 w-[20px] h-[20px] rounded-full bg-black flex items-center justify-center text-[12px] leading-none"
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="text-[13.5px] font-semibold text-white truncate leading-tight">
                            <LiveText
                              value={handle}
                              onCommit={(val) => reactor && onUpdateCharacter(reactor.id, { username: val })}
                            />
                          </div>
                          {rx.subtitle && (
                            <div className="text-[11.5px] text-white/55 truncate mt-0.5 leading-tight">
                              <LiveText
                                value={rx.subtitle}
                                onCommit={(val) =>
                                  onUpdatePayload({
                                    igInstantReactions: (isRealReaction
                                      ? payload.igInstantReactions || []
                                      : reactions
                                    ).map((item) =>
                                      item.id === rx.id ? { ...item, subtitle: val } : item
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
            {stripSlots.map((thumbUrl, idx) => {
              const isActive = idx === activeThumbIdx;
              return (
                <div
                  key={`strip_${idx}`}
                  onClick={() => editable && onUpdatePayload({ igInstantActiveThumbIndex: idx })}
                  className={`w-11 h-11 rounded-[12px] overflow-hidden bg-zinc-900 shrink-0 transition-opacity ${
                    editable ? 'cursor-pointer' : ''
                  } ${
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
            <LiveUiLabel labelKey="berealBrand" fallback="BeReal." className="text-[17px] font-extrabold tracking-tight block" />
            <div className="text-[11px] text-white/60">
              <LiveText
                value={char?.name || 'User'}
                onCommit={(val) => char && onUpdateCharacter(char.id, { name: val })}
              />{' '}
              ·{' '}
              <LiveText
                value={payload.storyTimestamp || '2h late'}
                onCommit={(val) => onUpdatePayload({ storyTimestamp: val })}
              />
            </div>
          </div>
          <MoreHorizontal className="w-5 h-5 opacity-80" strokeWidth={1.85} />
        </div>

        <div className="relative aspect-[3/4] rounded-[24px] overflow-hidden bg-zinc-900 my-1">
          <EditableImage
            src={payload.storyMediaUrl}
            alt="BeReal rear camera"
            onChangeUrl={(url) => onUpdatePayload({ storyMediaUrl: url })}
            className="w-full h-full"
            placeholder={
              <div className="w-full h-full flex flex-col items-center justify-center text-white/40 p-6 text-center">
                <Camera className="w-10 h-10 mb-2" strokeWidth={1.85} />
                <span className="text-xs">Click to add photo</span>
              </div>
            }
          />

          {/* Front-camera PiP inset */}
          <div className="absolute top-3.5 left-3.5 w-[96px] aspect-[3/4] rounded-2xl overflow-hidden border-2 border-black shadow-2xl bg-zinc-800 flex items-center justify-center z-10">
            <EditableImage
              src={char?.avatarUrl}
              alt="Front camera selfie"
              onChangeUrl={(url) => char && onUpdateCharacter(char.id, { avatarUrl: url })}
              className="w-full h-full"
              placeholder={
                <div className="w-full h-full flex items-center justify-center">
                  <AvatarCircle character={char} size={52} />
                </div>
              }
            />
          </div>
        </div>

        <div className="pt-2.5 space-y-2 text-center">
          {payload.storyCaption && (
            <p className="text-[13.5px] text-white/90">
              <LiveText value={payload.storyCaption} onCommit={(val) => onUpdatePayload({ storyCaption: val })} />
            </p>
          )}
          <div className="flex items-center justify-center gap-2 text-[12px] text-white/60">
            <LiveUiLabel labelKey="berealAddRealMoji" fallback="Add a RealMoji" />
            <span>·</span>
            <span>
              <LiveText value={payload.storyViewCount || '14'} onCommit={(val) => onUpdatePayload({ storyViewCount: val })} />{' '}
              <LiveUiLabel labelKey="berealReactionsLbl" fallback="reactions" />
            </span>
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
      <div className="absolute inset-0">
        <EditableImage
          src={payload.storyMediaUrl}
          alt="Story"
          onChangeUrl={(url) => onUpdatePayload({ storyMediaUrl: url })}
          className="w-full h-full"
          placeholder={<div className="w-full h-full" />}
        />
      </div>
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
                <LiveText
                  value={isFbStory ? char?.displayName || char?.name || 'Name' : getCharacterHandle(char, skin)}
                  onCommit={(val) =>
                    char && onUpdateCharacter(char.id, isFbStory ? { displayName: val } : { username: val })
                  }
                  className="truncate"
                />
                <LiveText
                  value={payload.storyTimestamp || '2h'}
                  onCommit={(val) => onUpdatePayload({ storyTimestamp: val })}
                  className="text-[11.5px] text-white/65 font-normal shrink-0"
                />
              </div>
              {payload.storyMusicTrack && (
                <div className="text-[11px] text-white/85 flex items-center gap-1 truncate">
                  {isTikTokStory ? (
                    <TikTokNoteSvg className="w-3 h-3 shrink-0" />
                  ) : (
                    <Music2 className="w-3.5 h-3.5 shrink-0" strokeWidth={1.85} />
                  )}
                  <LiveText
                    value={payload.storyMusicTrack}
                    onCommit={(val) => onUpdatePayload({ storyMusicTrack: val })}
                    className="truncate"
                  />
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
              <LiveText
                value={payload.storyStickerPrompt || 'still up?'}
                onCommit={(val) => onUpdatePayload({ storyStickerPrompt: val })}
              />
            </div>
            <div className="divide-y divide-slate-200 text-[13.5px] font-semibold">
              <div className="px-4 py-2.5 text-center">
                <LiveText
                  value={payload.storyStickerOptionA}
                  onCommit={(val) => onUpdatePayload({ storyStickerOptionA: val })}
                />
              </div>
              <div className="px-4 py-2.5 text-center">
                <LiveText
                  value={payload.storyStickerOptionB}
                  onCommit={(val) => onUpdatePayload({ storyStickerOptionB: val })}
                />
              </div>
            </div>
          </div>
        )}
        {payload.storyStickerType === 'question' && (
          <div className="w-full max-w-[260px] rounded-2xl bg-white text-slate-900 p-3.5 shadow-xl text-center">
            <div className="font-bold text-[14px] mb-2">
              <LiveText
                value={payload.storyStickerPrompt || 'Ask me anything'}
                onCommit={(val) => onUpdatePayload({ storyStickerPrompt: val })}
              />
            </div>
            <div className="rounded-xl bg-slate-100 py-2.5 text-[12.5px] text-slate-500">
              <LiveUiLabel labelKey="storyQuestionHint" fallback="Type something..." />
            </div>
          </div>
        )}
        {payload.storyCaption && (
          <div className="px-3.5 py-1.5 rounded-xl bg-black/55 backdrop-blur-md text-[14px] text-center">
            <LiveText
              value={payload.storyCaption}
              onCommit={(val) => onUpdatePayload({ storyCaption: val })}
              multiline
            />
          </div>
        )}
      </div>

      {/* Bottom Reply Bar */}
      <div className="relative z-10 space-y-2">
        <div className="flex items-center gap-2.5">
          <div className="flex-1 rounded-full border border-white/40 px-4 py-2 text-[13px] text-white/85">
            <LiveUiLabel
              labelKey={isFbStory ? 'fbStoryReplyPlaceholder' : 'storyReplyPlaceholder'}
              fallback={isFbStory ? 'Send a message...' : 'Send message...'}
            />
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
