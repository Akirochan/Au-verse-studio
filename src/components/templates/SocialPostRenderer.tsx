import React from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  BadgeCheck,
  BarChart2,
  Bookmark,
  Disc3,
  Globe,
  Heart,
  Lock,
  MessageCircle,
  MoreHorizontal,
  Plus,
  Repeat2,
  Search,
  Share,
  ThumbsUp,
} from 'lucide-react';
import { Character, Panel, PanelStyleSettings } from '../../types/studio';
import {
  AvatarCircle,
  getCharacterHandle,
  getTextSizeClass,
  IgSendPlaneSvg,
  IosStatusBar,
  SafeAreaHomeBar,
  TikTokNoteSvg,
  VerifiedOrPrivateBadge,
  XLogoSvg,
} from './sharedPrimitives';

function SocialWallpaperFrame({
  style,
  isDark,
  children,
}: {
  style: PanelStyleSettings;
  isDark: boolean;
  children: React.ReactNode;
}) {
  if (!style.wallpaperUrl) {
    return <>{children}</>;
  }

  return (
    <div
      className="w-full relative overflow-hidden"
      style={{
        backgroundImage: `url(${style.wallpaperUrl})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      {style.showStatusBar && (
        <div className="bg-black/35 backdrop-blur-sm text-white">
          <IosStatusBar time={style.statusBarTime} isDark style={style} />
        </div>
      )}
      <div className="p-3.5">
        <div
          className={`rounded-2xl overflow-hidden shadow-2xl border ${
            isDark ? 'border-white/15' : 'border-black/10'
          }`}
        >
          {children}
        </div>
      </div>
      {style.showBottomPanel && <SafeAreaHomeBar isDark />}
    </div>
  );
}

export function SocialPostRenderer({
  panel,
  characters,
}: {
  panel: Panel;
  characters: Character[];
}) {
  const { payload, style, skin } = panel;
  const isDark = panel.appearance === 'dark';
  const author =
    characters.find((c) => c.id === payload.postAuthorId) || characters[0];
  const textClass = getTextSizeClass(style.textSize);
  const fallbackStoryLine =
    "some stories aren't meant to be finished. they're only meant to be remembered.";
  const postBody = payload.postText || fallbackStoryLine;
  const hasWallpaper = Boolean(style.wallpaperUrl);
  const isPrivatePost = payload.postPrivacy === 'private';

  if (skin === 'instagram-post') {
    return (
      <SocialWallpaperFrame style={style} isDark={isDark}>
        <div
          className={`w-full ${
            isDark ? 'bg-black text-white' : 'bg-white text-slate-900'
          }`}
        >
          {!hasWallpaper && style.showStatusBar && (
            <IosStatusBar time={style.statusBarTime} isDark={isDark} style={style} />
          )}
          <div className="px-3.5 py-2.5 flex items-center justify-between border-b border-current/[0.06]">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="p-[1.5px] rounded-full bg-gradient-to-tr from-[#FCAF45] via-[#E1306C] to-[#833AB4] shrink-0">
                <div className={`p-[1.5px] rounded-full ${isDark ? 'bg-black' : 'bg-white'}`}>
                  <AvatarCircle character={author} size={30} />
                </div>
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1 text-[13.5px] font-semibold leading-tight">
                  <span className="truncate">{getCharacterHandle(author, skin)}</span>
                  <VerifiedOrPrivateBadge
                    character={author}
                    isDark={isDark}
                    forcePrivate={isPrivatePost}
                  />
                </div>
                {payload.postLocation && (
                  <div className="text-[11px] opacity-65 truncate">{payload.postLocation}</div>
                )}
              </div>
            </div>
            <MoreHorizontal className="w-5 h-5 opacity-75 shrink-0" strokeWidth={1.85} />
          </div>

          <div
            className={`w-full aspect-square flex items-center justify-center overflow-hidden ${
              isDark ? 'bg-zinc-900' : 'bg-slate-100'
            }`}
          >
            {payload.postMediaUrl ? (
              <img
                src={payload.postMediaUrl}
                alt="Post media"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="p-8 text-center">
                <p className="text-sm opacity-50">Upload an image or select from Assets</p>
              </div>
            )}
          </div>

          <div className="px-3.5 py-2.5 space-y-1.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <Heart
                  className={`w-[22px] h-[22px] shrink-0 ${
                    payload.postIsLiked ? 'fill-[#FF3040] text-[#FF3040]' : ''
                  }`}
                  strokeWidth={1.85}
                />
                <MessageCircle className="w-[22px] h-[22px] shrink-0" strokeWidth={1.85} />
                <IgSendPlaneSvg
                  className={`w-[21px] h-[21px] shrink-0 ${
                    isPrivatePost ? 'opacity-30' : ''
                  }`}
                />
              </div>
              <Bookmark
                className={`w-[22px] h-[22px] shrink-0 ${payload.postIsBookmarked ? 'fill-current' : ''}`}
                strokeWidth={1.85}
              />
            </div>
            <div className="text-[13px] font-semibold tabular-nums">
              {payload.postLikes || '1,402'} likes
            </div>
            <p className="text-[13.5px] leading-snug break-words">
              <span className="font-semibold mr-1.5">{getCharacterHandle(author, skin)}</span>
              {postBody}
            </p>
            {payload.postReplies.map((r) => {
              const ra = characters.find((c) => c.id === r.authorId) || author;
              return (
                <p key={r.id} className="text-[13px] opacity-90 break-words">
                  <span className="font-semibold mr-1.5">{getCharacterHandle(ra, skin)}</span>
                  {r.text}
                </p>
              );
            })}
            <div className="text-[10.5px] uppercase opacity-50 pt-0.5">
              {payload.postDate || 'August 21'}
            </div>
          </div>
          {!hasWallpaper && style.showBottomPanel && <SafeAreaHomeBar isDark={isDark} />}
        </div>
      </SocialWallpaperFrame>
    );
  }

  if (skin === 'tiktok-post') {
    return (
      <div className="w-full h-[560px] relative bg-[#0A0A0D] text-white flex flex-col justify-between overflow-hidden select-none">
        {payload.postMediaUrl ? (
          <img
            src={payload.postMediaUrl}
            alt="TikTok video"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover"
          />
        ) : style.wallpaperUrl ? (
          <img
            src={style.wallpaperUrl}
            alt="Wallpaper"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-b from-slate-900 via-[#10131C] to-black" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/40 pointer-events-none" />

        <div className="relative z-10">
          {style.showStatusBar && <IosStatusBar time={style.statusBarTime} isDark style={style} />}
          <div className="px-4 pt-2.5 flex items-center justify-between text-[14px]">
            <span className="w-6" />
            <div className="flex items-center gap-4 font-semibold">
              <span className="text-white/60">Following</span>
              <span className="relative text-white pb-1">
                For You
                <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-7 h-[2.5px] rounded-full bg-white" />
              </span>
            </div>
            <Search className="w-5 h-5 text-white shrink-0" strokeWidth={1.85} />
          </div>
        </div>

        <div className="relative z-10 px-3.5 pb-3 flex items-end justify-between gap-3">
          <div className="min-w-0 flex-1 space-y-2 pb-1">
            <div className="flex items-center gap-1 font-semibold text-[15px]">
              <span className="truncate">@{getCharacterHandle(author, skin)}</span>
              <VerifiedOrPrivateBadge
                character={author}
                isDark
                forcePrivate={isPrivatePost}
              />
            </div>
            <p className="text-[13.5px] leading-snug text-white/95 whitespace-pre-wrap break-words line-clamp-4">
              {postBody}
            </p>
            <div className="flex items-center gap-1.5 text-[12px] text-white/90">
              <TikTokNoteSvg className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">
                {payload.storyMusicTrack || `original sound - ${author?.name || 'user'}`}
              </span>
            </div>
          </div>

          <div className="flex flex-col items-center gap-4 shrink-0 pb-1">
            <div className="relative mb-1">
              <div className="p-[1.5px] rounded-full bg-white">
                <AvatarCircle character={author} size={42} />
              </div>
              <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-5 h-5 rounded-full bg-[#FE2C55] text-white flex items-center justify-center">
                <Plus className="w-3 h-3" strokeWidth={2.4} />
              </span>
            </div>
            <div className="flex flex-col items-center gap-0.5">
              <Heart
                className={`w-7 h-7 ${
                  payload.postIsLiked ? 'fill-[#FE2C55] text-[#FE2C55]' : 'fill-white/90 text-white'
                }`}
                strokeWidth={1.85}
              />
              <span className="text-[11px] font-semibold tabular-nums">
                {payload.postLikes || '1.4K'}
              </span>
            </div>
            <div className="flex flex-col items-center gap-0.5">
              <MessageCircle className="w-7 h-7 fill-white/90 text-white" strokeWidth={1.85} />
              <span className="text-[11px] font-semibold tabular-nums">
                {payload.postRepliesCount || '58'}
              </span>
            </div>
            <div className="flex flex-col items-center gap-0.5">
              <Bookmark
                className={`w-7 h-7 ${
                  payload.postIsBookmarked ? 'fill-[#FACE15] text-[#FACE15]' : 'fill-white/90 text-white'
                }`}
                strokeWidth={1.85}
              />
              <span className="text-[11px] font-semibold tabular-nums">
                {payload.postBookmarks || '120'}
              </span>
            </div>
            <div className={`flex flex-col items-center gap-0.5 ${isPrivatePost ? 'opacity-30' : ''}`}>
              <Share className="w-6 h-6 text-white" strokeWidth={1.85} />
              <span className="text-[11px] font-semibold tabular-nums">
                {payload.postReposts || '455'}
              </span>
            </div>
            <div className="w-9 h-9 rounded-full bg-zinc-900 border-[6px] border-zinc-700 flex items-center justify-center">
              <Disc3 className="w-4 h-4 text-white/80" strokeWidth={1.85} />
            </div>
          </div>
        </div>
        {style.showBottomPanel && <SafeAreaHomeBar isDark />}
      </div>
    );
  }

  if (skin === 'facebook-post') {
    return (
      <SocialWallpaperFrame style={style} isDark={isDark}>
        <div
          className={`w-full ${
            isDark ? 'bg-[#242526] text-[#E4E6EB]' : 'bg-white text-[#050505]'
          }`}
        >
          {!hasWallpaper && style.showStatusBar && (
            <IosStatusBar time={style.statusBarTime} isDark={isDark} style={style} />
          )}
          <div className="p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <AvatarCircle character={author} size={40} />
                <div className="min-w-0">
                  <div className="font-semibold text-[15px] leading-tight flex items-center gap-1">
                    <span className="truncate">{author?.displayName || author?.name || 'User'}</span>
                    <VerifiedOrPrivateBadge
                      character={author}
                      isDark={isDark}
                      forcePrivate={isPrivatePost}
                    />
                  </div>
                  <div
                    className={`text-[12px] flex items-center gap-1 mt-0.5 ${
                      isDark ? 'text-[#B0B3B8]' : 'text-[#65676B]'
                    }`}
                  >
                    <span>{payload.postTimestamp || '12:39 PM'}</span>
                    <span>·</span>
                    <span>{payload.postLocation || (isPrivatePost ? 'Only me' : 'Public')}</span>
                    {isPrivatePost ? (
                      <Lock className="w-3 h-3 shrink-0 ml-0.5" strokeWidth={1.85} />
                    ) : (
                      <Globe className="w-3 h-3 shrink-0 ml-0.5" strokeWidth={1.85} />
                    )}
                  </div>
                </div>
              </div>
              <MoreHorizontal
                className={`w-5 h-5 shrink-0 ${isDark ? 'text-[#B0B3B8]' : 'text-[#65676B]'}`}
                strokeWidth={1.85}
              />
            </div>

            <p className={`${textClass} whitespace-pre-wrap break-words mb-3`}>{postBody}</p>

            {payload.postMediaUrl && (
              <img
                src={payload.postMediaUrl}
                alt="Facebook post"
                referrerPolicy="no-referrer"
                className="w-full rounded-xl mb-3 max-h-64 object-cover"
              />
            )}

            <div
              className={`flex items-center justify-between text-[13px] pb-2.5 border-b ${
                isDark ? 'border-white/10 text-[#B0B3B8]' : 'border-slate-200/80 text-[#65676B]'
              }`}
            >
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-flex items-center -space-x-1">
                  <span className="w-4 h-4 rounded-full bg-[#1877F2] text-white flex items-center justify-center ring-1 ring-white dark:ring-[#242526]">
                    <ThumbsUp className="w-2.5 h-2.5 fill-current" strokeWidth={1.85} />
                  </span>
                  <span className="w-4 h-4 rounded-full bg-[#F33E58] text-white flex items-center justify-center ring-1 ring-white dark:ring-[#242526]">
                    <Heart className="w-2.5 h-2.5 fill-current" strokeWidth={1.85} />
                  </span>
                </span>
                <span className="tabular-nums">{payload.postLikes || '1.4K'}</span>
              </span>
              <span className="tabular-nums">
                {payload.postRepliesCount || '58'} comments · {payload.postReposts || '45'} shares
              </span>
            </div>

            <div
              className={`grid grid-cols-3 pt-1.5 text-[13px] font-semibold text-center ${
                isDark ? 'text-[#B0B3B8]' : 'text-[#65676B]'
              }`}
            >
              <div
                className={`flex items-center justify-center gap-1.5 py-1.5 ${
                  payload.postIsLiked ? 'text-[#1877F2]' : ''
                }`}
              >
                <ThumbsUp
                  className={`w-4 h-4 shrink-0 ${payload.postIsLiked ? 'fill-[#1877F2]' : ''}`}
                  strokeWidth={1.85}
                />
                <span>Like</span>
              </div>
              <div className="flex items-center justify-center gap-1.5 py-1.5">
                <MessageCircle className="w-4 h-4 shrink-0" strokeWidth={1.85} />
                <span>Comment</span>
              </div>
              <div
                className={`flex items-center justify-center gap-1.5 py-1.5 ${
                  isPrivatePost ? 'opacity-30 cursor-not-allowed' : ''
                }`}
                aria-disabled={isPrivatePost || undefined}
              >
                <Share className="w-4 h-4 shrink-0" strokeWidth={1.85} />
                <span>Share</span>
              </div>
            </div>

            {payload.postReplies.length > 0 && (
              <div
                className={`mt-2 pt-2.5 border-t space-y-2 ${
                  isDark ? 'border-white/10' : 'border-slate-200/80'
                }`}
              >
                {payload.postReplies.map((r) => {
                  const ra = characters.find((c) => c.id === r.authorId) || author;
                  return (
                    <div key={r.id} className="flex items-start gap-2">
                      <AvatarCircle character={ra} size={28} />
                      <div
                        className={`px-3 py-2 rounded-2xl text-[13px] max-w-full ${
                          isDark ? 'bg-[#3A3B3C] text-[#E4E6EB]' : 'bg-[#F0F2F5] text-[#050505]'
                        }`}
                      >
                        <div className="font-semibold text-[12.5px]">
                          {ra?.displayName || ra?.name}
                        </div>
                        <p className="leading-snug break-words">{r.text}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
          {!hasWallpaper && style.showBottomPanel && <SafeAreaHomeBar isDark={isDark} />}
        </div>
      </SocialWallpaperFrame>
    );
  }

  if (skin === 'reddit-post') {
    return (
      <SocialWallpaperFrame style={style} isDark={isDark}>
        <div
          className={`w-full ${
            isDark ? 'bg-[#0B1416] text-slate-100' : 'bg-white text-slate-900'
          }`}
        >
          {!hasWallpaper && style.showStatusBar && (
            <IosStatusBar time={style.statusBarTime} isDark={isDark} style={style} />
          )}
          <div className="p-4">
            <div className="flex items-center gap-1.5 text-[12px] opacity-80 mb-2 flex-wrap">
              <AvatarCircle character={author} size={22} />
              <span className="font-semibold">r/offmychest</span>
              <span>·</span>
              <span>u/{getCharacterHandle(author, skin)}</span>
              <VerifiedOrPrivateBadge
                character={author}
                isDark={isDark}
                forcePrivate={isPrivatePost}
              />
              <span>·</span>
              <span>{payload.postTimestamp}</span>
            </div>
            <p className="text-[16px] font-bold leading-snug mb-2">{postBody}</p>
            {payload.postMediaUrl && (
              <img
                src={payload.postMediaUrl}
                alt="Reddit post media"
                referrerPolicy="no-referrer"
                className="w-full rounded-xl mb-3 max-h-64 object-cover border border-current/10"
              />
            )}
            <div className="flex items-center gap-4 text-[12.5px] opacity-80 pb-3 border-b border-current/10">
              <span className="inline-flex items-center gap-1 bg-current/10 px-2.5 py-1 rounded-full tabular-nums">
                <ArrowUp className="w-3.5 h-3.5 text-[#FF4500] shrink-0" strokeWidth={1.85} />
                {payload.postLikes || '2.4k'}
                <ArrowDown className="w-3.5 h-3.5 shrink-0" strokeWidth={1.85} />
              </span>
              <span className="inline-flex items-center gap-1 tabular-nums">
                <MessageCircle className="w-3.5 h-3.5 shrink-0" strokeWidth={1.85} />{' '}
                {payload.postRepliesCount || '84'}
              </span>
            </div>
            <div className="pt-3 space-y-2.5">
              {payload.postReplies.map((r) => {
                const ra = characters.find((c) => c.id === r.authorId) || author;
                return (
                  <div key={r.id} className="pl-3 border-l-2 border-slate-600/40">
                    <div className="text-[11.5px] font-semibold opacity-75">
                      u/{getCharacterHandle(ra, skin)} · {r.timestamp}
                    </div>
                    <p className="text-[13.5px] mt-0.5">{r.text}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </SocialWallpaperFrame>
    );
  }

  if (skin === 'pinterest-pin') {
    return (
      <SocialWallpaperFrame style={style} isDark={isDark}>
        <div className={`w-full ${isDark ? 'bg-[#121212] text-white' : 'bg-white text-slate-900'}`}>
          {!hasWallpaper && style.showStatusBar && (
            <IosStatusBar time={style.statusBarTime} isDark={isDark} style={style} />
          )}
          <div className="p-3.5">
            <div className="flex items-center justify-between mb-2.5">
              <ArrowLeft className="w-5 h-5 shrink-0" strokeWidth={1.85} />
              <div className="flex items-center gap-2">
                <MoreHorizontal className="w-5 h-5 shrink-0" strokeWidth={1.85} />
                <span className="px-4 py-1.5 rounded-full bg-[#E60023] text-white text-[13px] font-semibold">
                  Save
                </span>
              </div>
            </div>
            <div className="rounded-3xl overflow-hidden bg-slate-100 dark:bg-zinc-900 mb-3">
              {payload.postMediaUrl ? (
                <img
                  src={payload.postMediaUrl}
                  alt="Pinterest pin"
                  referrerPolicy="no-referrer"
                  className="w-full max-h-80 object-cover"
                />
              ) : (
                <div className="aspect-[3/4] flex items-center justify-center p-6 text-center text-sm opacity-60">
                  {postBody}
                </div>
              )}
            </div>
            <div className="flex items-center gap-2.5">
              <AvatarCircle character={author} size={34} />
              <div className="min-w-0">
                <div className="text-[13.5px] font-semibold flex items-center gap-1">
                  <span className="truncate">{author?.name}</span>
                  <VerifiedOrPrivateBadge
                    character={author}
                    isDark={isDark}
                    forcePrivate={isPrivatePost}
                  />
                </div>
                <div className="text-[11.5px] opacity-65 tabular-nums">
                  {payload.followersCount || '1.2K'} followers
                </div>
              </div>
            </div>
            {payload.postMediaUrl && <p className="mt-2.5 text-[14px] leading-snug">{postBody}</p>}
          </div>
        </div>
      </SocialWallpaperFrame>
    );
  }

  if (skin === 'tumblr-post') {
    return (
      <SocialWallpaperFrame style={style} isDark={isDark}>
        <div className={`w-full ${isDark ? 'bg-[#001935] text-white' : 'bg-white text-slate-900'}`}>
          {!hasWallpaper && style.showStatusBar && (
            <IosStatusBar time={style.statusBarTime} isDark={isDark} style={style} />
          )}
          <div className="p-4">
            <div className="flex items-center justify-between pb-2.5 border-b border-current/10 mb-3">
              <div className="flex items-center gap-2 min-w-0">
                <AvatarCircle character={author} size={32} />
                <span className="font-bold text-[14px] truncate">
                  {getCharacterHandle(author, skin)}
                </span>
                <VerifiedOrPrivateBadge
                  character={author}
                  isDark={isDark}
                  forcePrivate={isPrivatePost}
                />
              </div>
              <span className="text-[12px] font-semibold text-[#00B8FF] shrink-0">Follow</span>
            </div>
            {payload.postMediaUrl && (
              <img
                src={payload.postMediaUrl}
                alt="Tumblr"
                referrerPolicy="no-referrer"
                className="w-full rounded-xl mb-3 max-h-64 object-cover"
              />
            )}
            <p className="text-[15px] leading-relaxed whitespace-pre-wrap">{postBody}</p>
            <div className="mt-3 text-[12px] opacity-65">
              #{payload.postLocation || 'au'} #storytelling
            </div>
            <div className="mt-3 pt-2.5 border-t border-current/10 flex items-center justify-between text-[13px] opacity-80">
              <span className="font-semibold tabular-nums">{payload.postLikes || '1,402'} notes</span>
              <div className="flex items-center gap-4">
                <MessageCircle className="w-4 h-4 shrink-0" strokeWidth={1.85} />
                <Repeat2
                  className={`w-4 h-4 shrink-0 ${
                    isPrivatePost ? 'opacity-30 cursor-not-allowed' : ''
                  }`}
                  strokeWidth={1.85}
                />
                <Heart
                  className={`w-4 h-4 shrink-0 ${
                    payload.postIsLiked ? 'fill-[#FF492F] text-[#FF492F]' : ''
                  }`}
                  strokeWidth={1.85}
                />
              </div>
            </div>
          </div>
        </div>
      </SocialWallpaperFrame>
    );
  }

  // X (Twitter) / Threads / Bluesky Post
  const isThreads = skin === 'threads-post';
  const isBluesky = skin === 'bluesky-post';
  const isX = !isThreads && !isBluesky;
  const xPostType = isX ? payload.xPostType || 'normal' : 'normal';
  const reposter =
    characters.find((c) => c.id === payload.xRepostedByCharacterId) ||
    characters.find((c) => c.id !== author?.id) ||
    author;
  const quoteAuthor =
    characters.find((c) => c.id === payload.xQuoteOriginalCharacterId) ||
    characters.find((c) => c.id !== author?.id) ||
    author;
  const isRepostedByMe = Boolean(isX && payload.postIsReposted && !isPrivatePost);

  return (
    <SocialWallpaperFrame style={style} isDark={isDark}>
      <div
        className={`w-full ${
          isDark ? 'bg-black text-[#E7E9EA]' : 'bg-white text-[#0F1419]'
        }`}
      >
        {!hasWallpaper && style.showStatusBar && (
          <IosStatusBar time={style.statusBarTime} isDark={isDark} style={style} />
        )}

        {/* Header */}
        <div
          className={`px-4 py-3 flex items-center justify-between border-b ${
            isDark ? 'border-zinc-800/80' : 'border-slate-100'
          }`}
        >
          <div className="flex items-center gap-4">
            <ArrowLeft className="w-5 h-5 shrink-0" strokeWidth={1.85} />
            <span className="text-[17px] font-bold tracking-tight">
              {isThreads ? 'Thread' : 'Post'}
            </span>
          </div>
          {isX && <XLogoSvg className="w-4 h-4 shrink-0 opacity-85" />}
          {isBluesky && <span className="text-[12px] font-semibold text-[#0085FF]">Bluesky</span>}
        </div>

        {/* Main Post */}
        <div className="px-4 pt-3.5 pb-2.5">
          {/* X Repost banner */}
          {isX && xPostType === 'repost' && (
            <div
              className={`flex items-center gap-2 text-[13px] font-bold mb-2 pl-6 ${
                isDark ? 'text-[#71767B]' : 'text-[#536471]'
              }`}
            >
              <Repeat2 className="w-3.5 h-3.5 shrink-0" strokeWidth={2.1} />
              <span className="truncate">
                {reposter?.displayName || reposter?.name || 'Someone'} reposted
              </span>
            </div>
          )}

          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <AvatarCircle character={author} size={42} />
              <div className="min-w-0">
                <div className="flex items-center gap-1 font-bold text-[15px] leading-tight">
                  <span className="truncate">{author?.displayName || author?.name || 'Author'}</span>
                  <VerifiedOrPrivateBadge
                    character={author}
                    isDark={isDark}
                    forcePrivate={isPrivatePost}
                  />
                </div>
                <div
                  className={`text-[14px] leading-tight mt-0.5 truncate ${
                    isDark ? 'text-[#71767B]' : 'text-[#536471]'
                  }`}
                >
                  @{getCharacterHandle(author, skin)}
                </div>
              </div>
            </div>
            <MoreHorizontal
              className={`w-5 h-5 shrink-0 ${isDark ? 'text-[#71767B]' : 'text-[#536471]'}`}
              strokeWidth={1.85}
            />
          </div>

          <p className="mt-3 text-[16.5px] leading-[1.42] whitespace-pre-wrap break-words">
            {postBody}
          </p>

          {payload.postMediaUrl && (
            <img
              src={payload.postMediaUrl}
              alt="Attached post media"
              referrerPolicy="no-referrer"
              className="mt-3 rounded-2xl w-full max-h-64 object-cover border border-current/10"
            />
          )}

          {/* X Quote Post card */}
          {isX && xPostType === 'quote' && (
            payload.xQuoteUnavailable ? (
              <div
                className={`mt-3 rounded-2xl border px-3.5 py-3 text-[14px] ${
                  isDark
                    ? 'border-zinc-800 bg-zinc-900/60 text-[#71767B]'
                    : 'border-slate-200 bg-slate-50 text-[#536471]'
                }`}
              >
                This post is unavailable.
              </div>
            ) : (
              <div
                className={`mt-3 rounded-2xl border overflow-hidden ${
                  isDark ? 'border-zinc-800 bg-black' : 'border-slate-200 bg-white'
                }`}
              >
                <div className="p-3">
                  <div className="flex items-center gap-1.5 text-[13.5px] leading-tight min-w-0">
                    <AvatarCircle character={quoteAuthor} size={20} />
                    <span className="font-bold truncate">
                      {quoteAuthor?.displayName || quoteAuthor?.name || 'Author'}
                    </span>
                    {payload.xQuoteOriginalVerified && (
                      <BadgeCheck
                        className="w-3.5 h-3.5 text-[#1D9BF0] shrink-0"
                        strokeWidth={1.9}
                        aria-label="Verified"
                      />
                    )}
                    {payload.xQuoteOriginalPrivate && (
                      <Lock
                        className={`w-3 h-3 shrink-0 ${
                          isDark ? 'text-slate-200' : 'text-slate-900'
                        }`}
                        strokeWidth={1.9}
                        aria-label="Private account"
                      />
                    )}
                    <span
                      className={`truncate ${
                        isDark ? 'text-[#71767B]' : 'text-[#536471]'
                      }`}
                    >
                      @{getCharacterHandle(quoteAuthor, 'x-post')}
                    </span>
                    {payload.xQuoteOriginalTime && (
                      <span
                        className={`shrink-0 ${
                          isDark ? 'text-[#71767B]' : 'text-[#536471]'
                        }`}
                      >
                        · {payload.xQuoteOriginalTime}
                      </span>
                    )}
                  </div>
                  {payload.xQuoteOriginalText && (
                    <p className="mt-1.5 text-[14px] leading-[1.38] whitespace-pre-wrap break-words">
                      {payload.xQuoteOriginalText}
                    </p>
                  )}
                </div>
                {payload.xQuoteOriginalImageUrl && (
                  <img
                    src={payload.xQuoteOriginalImageUrl}
                    alt="Quoted post media"
                    referrerPolicy="no-referrer"
                    className={`w-full max-h-56 object-cover border-t ${
                      isDark ? 'border-zinc-800' : 'border-slate-200'
                    }`}
                  />
                )}
              </div>
            )
          )}

          <div
            className={`mt-3 text-[13.5px] tabular-nums ${
              isDark ? 'text-[#71767B]' : 'text-[#536471]'
            }`}
          >
            <span>{payload.postTimestamp || '12:39 PM'}</span>
            <span className="mx-1.5">·</span>
            <span>{payload.postDate || '8/21/26'}</span>
            {payload.postViews && (
              <>
                <span className="mx-1.5">·</span>
                <span className={isDark ? 'text-[#E7E9EA] font-semibold' : 'text-[#0F1419] font-semibold'}>
                  {payload.postViews}
                </span>
              </>
            )}
          </div>

          {/* Action Bar */}
          <div
            className={`mt-3 pt-2.5 pb-1 border-t flex items-center justify-between px-1 text-[13px] tabular-nums ${
              isDark
                ? 'border-zinc-800/80 text-[#71767B]'
                : 'border-slate-100 text-[#536471]'
            }`}
          >
            <div className="flex items-center gap-1.5">
              <MessageCircle className="w-[18px] h-[18px] shrink-0" strokeWidth={1.85} />
              {payload.postRepliesCount && <span>{payload.postRepliesCount}</span>}
            </div>
            <div
              className={`flex items-center gap-1.5 ${
                isPrivatePost
                  ? 'opacity-30 cursor-not-allowed'
                  : isRepostedByMe
                    ? 'text-[#00BA7C] font-medium'
                    : ''
              }`}
              aria-disabled={isPrivatePost || undefined}
            >
              <Repeat2 className="w-[18px] h-[18px] shrink-0" strokeWidth={1.85} />
              {payload.postReposts && <span>{payload.postReposts}</span>}
            </div>
            <div
              className={`flex items-center gap-1.5 ${
                payload.postIsLiked ? 'text-[#F91880] font-medium' : ''
              }`}
            >
              <Heart
                className={`w-[18px] h-[18px] shrink-0 ${
                  payload.postIsLiked ? 'fill-[#F91880] text-[#F91880]' : ''
                }`}
                strokeWidth={1.85}
              />
              {payload.postLikes && <span>{payload.postLikes}</span>}
            </div>
            {isThreads ? (
              <IgSendPlaneSvg className="w-[18px] h-[18px] shrink-0" />
            ) : (
              <Bookmark
                className={`w-[18px] h-[18px] shrink-0 ${
                  payload.postIsBookmarked ? 'fill-[#1D9BF0] text-[#1D9BF0]' : ''
                }`}
                strokeWidth={1.85}
              />
            )}
            <Share className="w-[18px] h-[18px] shrink-0" strokeWidth={1.85} />
          </div>
        </div>

        {/* Threaded Replies */}
        {payload.postReplies.length > 0 && (
          <div className={`border-t ${isDark ? 'border-zinc-800/80' : 'border-slate-100'}`}>
            {payload.postReplies.map((reply, rIdx) => {
              const replyAuthor =
                characters.find((c) => c.id === reply.authorId) || author;
              const hasMore = rIdx < payload.postReplies.length - 1;
              return (
                <div
                  key={reply.id}
                  className={`px-4 py-3 flex items-stretch gap-2.5 border-b last:border-b-0 ${
                    isDark ? 'border-zinc-800/70' : 'border-slate-100'
                  }`}
                >
                  <div className="flex flex-col items-center shrink-0">
                    <AvatarCircle character={replyAuthor} size={36} />
                    {(isThreads || hasMore) && (
                      <div
                        className={`w-[2px] flex-1 mt-1.5 rounded-full ${
                          isDark ? 'bg-zinc-800' : 'bg-slate-200'
                        }`}
                      />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1 text-[14px] leading-tight">
                      <span className="font-bold truncate">
                        {replyAuthor?.displayName || replyAuthor?.name}
                      </span>
                      <VerifiedOrPrivateBadge character={replyAuthor} isDark={isDark} />
                      <span
                        className={`truncate ${
                          isDark ? 'text-[#71767B]' : 'text-[#536471]'
                        }`}
                      >
                        @{getCharacterHandle(replyAuthor, skin)}
                      </span>
                      <span className={isDark ? 'text-[#71767B]' : 'text-[#536471]'}>
                        · {reply.timestamp}
                      </span>
                    </div>
                    {!isThreads && (
                      <div
                        className={`text-[13px] mt-0.5 ${
                          isDark ? 'text-[#71767B]' : 'text-[#536471]'
                        }`}
                      >
                        Replying to{' '}
                        <span className={isBluesky ? 'text-[#0085FF]' : 'text-[#1D9BF0]'}>
                          @{getCharacterHandle(author, skin)}
                        </span>
                      </div>
                    )}
                    <p className="text-[14.5px] mt-1 leading-snug whitespace-pre-wrap break-words">
                      {reply.text}
                    </p>
                    {reply.mediaUrl && (
                      <img
                        src={reply.mediaUrl}
                        alt="Reply media"
                        referrerPolicy="no-referrer"
                        className="mt-2 rounded-xl w-full max-h-52 object-cover border border-current/10"
                      />
                    )}
                    <div
                      className={`mt-2.5 flex items-center justify-between pr-6 ${
                        isDark ? 'text-[#71767B]' : 'text-[#536471]'
                      }`}
                    >
                      <MessageCircle className="w-4 h-4 shrink-0" strokeWidth={1.85} />
                      <Repeat2
                        className={`w-4 h-4 shrink-0 ${
                          isPrivatePost ? 'opacity-30' : ''
                        }`}
                        strokeWidth={1.85}
                      />
                      <Heart className="w-4 h-4 shrink-0" strokeWidth={1.85} />
                      <BarChart2 className="w-4 h-4 shrink-0" strokeWidth={1.85} />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
        {!hasWallpaper && style.showBottomPanel && <SafeAreaHomeBar isDark={isDark} />}
      </div>
    </SocialWallpaperFrame>
  );
}
