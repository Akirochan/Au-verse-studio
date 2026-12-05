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
import { EditableImage, LiveText, LiveUiLabel, useLiveEdit } from './LiveEditContext';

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
  const { onUpdatePayload, onUpdateCharacter, editable } = useLiveEdit();
  const isDark = panel.appearance === 'dark';
  const author =
    characters.find((c) => c.id === payload.postAuthorId) || characters[0];
  const textClass = getTextSizeClass(style.textSize);
  const fallbackStoryLine =
    "some stories aren't meant to be finished. they're only meant to be remembered.";
  const postBody = payload.postText || fallbackStoryLine;
  const hasWallpaper = Boolean(style.wallpaperUrl);
  const isPrivatePost = payload.postPrivacy === 'private';

  const commitReply = (replyId: string, text: string) => {
    onUpdatePayload({
      postReplies: payload.postReplies.map((r) => (r.id === replyId ? { ...r, text } : r)),
    });
  };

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
                  <LiveText
                    value={getCharacterHandle(author, skin)}
                    onCommit={(val) => author && onUpdateCharacter(author.id, { username: val })}
                    className="truncate"
                  />
                  <VerifiedOrPrivateBadge
                    character={author}
                    isDark={isDark}
                    forcePrivate={isPrivatePost}
                  />
                </div>
                {payload.postLocation && (
                  <div className="text-[11px] opacity-65 truncate">
                    <LiveText value={payload.postLocation} onCommit={(val) => onUpdatePayload({ postLocation: val })} />
                  </div>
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
            <EditableImage
              componentId="ig-post-media"
              src={payload.postMediaUrl}
              alt="Post media"
              onChangeUrl={(url) => onUpdatePayload({ postMediaUrl: url })}
              className="w-full h-full"
              imgClassName="w-full h-full object-cover"
              placeholder="Upload photo or paste URL"
            />
          </div>

          <div className="px-3.5 py-2.5 space-y-1.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => editable && onUpdatePayload({ postIsLiked: !payload.postIsLiked })}
                  className={editable ? 'cursor-pointer' : undefined}
                >
                  <Heart
                    className={`w-[22px] h-[22px] shrink-0 ${
                      payload.postIsLiked ? 'fill-[#FF3040] text-[#FF3040]' : ''
                    }`}
                    strokeWidth={1.85}
                  />
                </button>
                <MessageCircle className="w-[22px] h-[22px] shrink-0" strokeWidth={1.85} />
                <IgSendPlaneSvg
                  className={`w-[21px] h-[21px] shrink-0 ${
                    isPrivatePost ? 'opacity-30' : ''
                  }`}
                />
              </div>
              <button
                type="button"
                onClick={() => editable && onUpdatePayload({ postIsBookmarked: !payload.postIsBookmarked })}
                className={editable ? 'cursor-pointer' : undefined}
              >
                <Bookmark
                  className={`w-[22px] h-[22px] shrink-0 ${payload.postIsBookmarked ? 'fill-current' : ''}`}
                  strokeWidth={1.85}
                />
              </button>
            </div>
            <div className="text-[13px] font-semibold tabular-nums flex items-center gap-1">
              <LiveText value={payload.postLikes || '1,402'} onCommit={(val) => onUpdatePayload({ postLikes: val })} />
              <LiveUiLabel labelKey="ig-likes-word" fallback="likes" />
            </div>
            <p className="text-[13.5px] leading-snug break-words">
              <span className="font-semibold mr-1.5">
                <LiveText
                  value={getCharacterHandle(author, skin)}
                  onCommit={(val) => author && onUpdateCharacter(author.id, { username: val })}
                />
              </span>
              <LiveText
                componentId="ig-post-body"
                value={postBody}
                onCommit={(val) => onUpdatePayload({ postText: val })}
                multiline
              />
            </p>
            {payload.postReplies.map((r) => {
              const ra = characters.find((c) => c.id === r.authorId) || author;
              return (
                <p key={r.id} className="text-[13px] opacity-90 break-words">
                  <span className="font-semibold mr-1.5">
                    <LiveText
                      value={getCharacterHandle(ra, skin)}
                      onCommit={(val) => ra && onUpdateCharacter(ra.id, { username: val })}
                    />
                  </span>
                  <LiveText value={r.text} onCommit={(val) => commitReply(r.id, val)} />
                </p>
              );
            })}
            <div className="text-[10.5px] uppercase opacity-50 pt-0.5">
              <LiveText value={payload.postDate || 'August 21'} onCommit={(val) => onUpdatePayload({ postDate: val })} />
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
          <div className="absolute inset-0">
            <EditableImage
              componentId="tt-post-media"
              src={payload.postMediaUrl}
              alt="TikTok video"
              onChangeUrl={(url) => onUpdatePayload({ postMediaUrl: url })}
              className="w-full h-full"
              imgClassName="w-full h-full object-cover"
            />
          </div>
        ) : style.wallpaperUrl ? (
          <img
            src={style.wallpaperUrl}
            alt="Wallpaper"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-b from-slate-900 via-[#10131C] to-black">
            {editable && (
              <EditableImage
                componentId="tt-post-media"
                src={undefined}
                alt="TikTok video"
                onChangeUrl={(url) => onUpdatePayload({ postMediaUrl: url })}
                className="w-full h-full opacity-0 hover:opacity-100 transition-opacity"
                placeholder="Upload background photo"
              />
            )}
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/40 pointer-events-none" />

        <div className="relative z-10">
          {style.showStatusBar && <IosStatusBar time={style.statusBarTime} isDark style={style} />}
          <div className="px-4 pt-2.5 flex items-center justify-between text-[14px]">
            <span className="w-6" />
            <div className="flex items-center gap-4 font-semibold">
              <LiveUiLabel labelKey="tt-tab-following" fallback="Following" className="text-white/60" />
              <span className="relative text-white pb-1">
                <LiveUiLabel labelKey="tt-tab-foryou" fallback="For You" />
                <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-7 h-[2.5px] rounded-full bg-white" />
              </span>
            </div>
            <Search className="w-5 h-5 text-white shrink-0" strokeWidth={1.85} />
          </div>
        </div>

        <div className="relative z-10 px-3.5 pb-3 flex items-end justify-between gap-3">
          <div className="min-w-0 flex-1 space-y-2 pb-1">
            <div className="flex items-center gap-1 font-semibold text-[15px]">
              <span className="truncate">
                @<LiveText value={getCharacterHandle(author, skin)} onCommit={(val) => author && onUpdateCharacter(author.id, { username: val })} />
              </span>
              <VerifiedOrPrivateBadge
                character={author}
                isDark
                forcePrivate={isPrivatePost}
              />
            </div>
            <p className="text-[13.5px] leading-snug text-white/95 whitespace-pre-wrap break-words line-clamp-4">
              <LiveText
                componentId="tt-post-body"
                value={postBody}
                onCommit={(val) => onUpdatePayload({ postText: val })}
                multiline
              />
            </p>
            <div className="flex items-center gap-1.5 text-[12px] text-white/90">
              <TikTokNoteSvg className="w-3.5 h-3.5 shrink-0" />
              <LiveText
                value={payload.storyMusicTrack || `original sound - ${author?.name || 'user'}`}
                onCommit={(val) => onUpdatePayload({ storyMusicTrack: val })}
                className="truncate"
              />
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
              <button
                type="button"
                onClick={() => editable && onUpdatePayload({ postIsLiked: !payload.postIsLiked })}
                className={editable ? 'cursor-pointer' : undefined}
              >
                <Heart
                  className={`w-7 h-7 ${
                    payload.postIsLiked ? 'fill-[#FE2C55] text-[#FE2C55]' : 'fill-white/90 text-white'
                  }`}
                  strokeWidth={1.85}
                />
              </button>
              <LiveText
                value={payload.postLikes || '1.4K'}
                onCommit={(val) => onUpdatePayload({ postLikes: val })}
                className="text-[11px] font-semibold tabular-nums"
              />
            </div>
            <div className="flex flex-col items-center gap-0.5">
              <MessageCircle className="w-7 h-7 fill-white/90 text-white" strokeWidth={1.85} />
              <LiveText
                value={payload.postRepliesCount || '58'}
                onCommit={(val) => onUpdatePayload({ postRepliesCount: val })}
                className="text-[11px] font-semibold tabular-nums"
              />
            </div>
            <div className="flex flex-col items-center gap-0.5">
              <button
                type="button"
                onClick={() => editable && onUpdatePayload({ postIsBookmarked: !payload.postIsBookmarked })}
                className={editable ? 'cursor-pointer' : undefined}
              >
                <Bookmark
                  className={`w-7 h-7 ${
                    payload.postIsBookmarked ? 'fill-[#FACE15] text-[#FACE15]' : 'fill-white/90 text-white'
                  }`}
                  strokeWidth={1.85}
                />
              </button>
              <LiveText
                value={payload.postBookmarks || '120'}
                onCommit={(val) => onUpdatePayload({ postBookmarks: val })}
                className="text-[11px] font-semibold tabular-nums"
              />
            </div>
            <div className={`flex flex-col items-center gap-0.5 ${isPrivatePost ? 'opacity-30' : ''}`}>
              <Share className="w-6 h-6 text-white" strokeWidth={1.85} />
              <LiveText
                value={payload.postReposts || '455'}
                onCommit={(val) => onUpdatePayload({ postReposts: val })}
                className="text-[11px] font-semibold tabular-nums"
              />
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
                    <LiveText
                      value={author?.displayName || author?.name || 'User'}
                      onCommit={(val) => author && onUpdateCharacter(author.id, { displayName: val })}
                      className="truncate"
                    />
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
                    <LiveText value={payload.postTimestamp || '12:39 PM'} onCommit={(val) => onUpdatePayload({ postTimestamp: val })} />
                    <span>·</span>
                    <LiveText
                      value={payload.postLocation || (isPrivatePost ? 'Only me' : 'Public')}
                      onCommit={(val) => onUpdatePayload({ postLocation: val })}
                    />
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

            <p className={`${textClass} whitespace-pre-wrap break-words mb-3`}>
              <LiveText
                componentId="fb-post-body"
                value={postBody}
                onCommit={(val) => onUpdatePayload({ postText: val })}
                multiline
              />
            </p>

            {(payload.postMediaUrl || editable) && (
              <EditableImage
                componentId="fb-post-media"
                src={payload.postMediaUrl}
                alt="Facebook post"
                onChangeUrl={(url) => onUpdatePayload({ postMediaUrl: url })}
                className="w-full rounded-xl mb-3 overflow-hidden"
                imgClassName="w-full max-h-64 object-cover"
                placeholder="Add post photo"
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
                <LiveText
                  value={payload.postLikes || '1.4K'}
                  onCommit={(val) => onUpdatePayload({ postLikes: val })}
                  className="tabular-nums"
                />
              </span>
              <span className="tabular-nums flex items-center gap-1">
                <LiveText value={payload.postRepliesCount || '58'} onCommit={(val) => onUpdatePayload({ postRepliesCount: val })} />
                <LiveUiLabel labelKey="fb-comments-word" fallback="comments" />
                <span>·</span>
                <LiveText value={payload.postReposts || '45'} onCommit={(val) => onUpdatePayload({ postReposts: val })} />
                <LiveUiLabel labelKey="fb-shares-word" fallback="shares" />
              </span>
            </div>

            <div
              className={`grid grid-cols-3 pt-1.5 text-[13px] font-semibold text-center ${
                isDark ? 'text-[#B0B3B8]' : 'text-[#65676B]'
              }`}
            >
              <div
                onClick={() => editable && onUpdatePayload({ postIsLiked: !payload.postIsLiked })}
                className={`flex items-center justify-center gap-1.5 py-1.5 ${editable ? 'cursor-pointer' : ''} ${
                  payload.postIsLiked ? 'text-[#1877F2]' : ''
                }`}
              >
                <ThumbsUp
                  className={`w-4 h-4 shrink-0 ${payload.postIsLiked ? 'fill-[#1877F2]' : ''}`}
                  strokeWidth={1.85}
                />
                <LiveUiLabel labelKey="fb-btn-like" fallback="Like" />
              </div>
              <div className="flex items-center justify-center gap-1.5 py-1.5">
                <MessageCircle className="w-4 h-4 shrink-0" strokeWidth={1.85} />
                <LiveUiLabel labelKey="fb-btn-comment" fallback="Comment" />
              </div>
              <div
                className={`flex items-center justify-center gap-1.5 py-1.5 ${
                  isPrivatePost ? 'opacity-30 cursor-not-allowed' : ''
                }`}
                aria-disabled={isPrivatePost || undefined}
              >
                <Share className="w-4 h-4 shrink-0" strokeWidth={1.85} />
                <LiveUiLabel labelKey="fb-btn-share" fallback="Share" />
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
                          <LiveText
                            value={ra?.displayName || ra?.name || 'User'}
                            onCommit={(val) => ra && onUpdateCharacter(ra.id, { displayName: val })}
                          />
                        </div>
                        <p className="leading-snug break-words">
                          <LiveText value={r.text} onCommit={(val) => commitReply(r.id, val)} multiline />
                        </p>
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
              <LiveUiLabel labelKey="reddit-sub" fallback="r/offmychest" className="font-semibold" />
              <span>·</span>
              <span>
                u/<LiveText value={getCharacterHandle(author, skin)} onCommit={(val) => author && onUpdateCharacter(author.id, { username: val })} />
              </span>
              <VerifiedOrPrivateBadge
                character={author}
                isDark={isDark}
                forcePrivate={isPrivatePost}
              />
              <span>·</span>
              <LiveText value={payload.postTimestamp || '2h'} onCommit={(val) => onUpdatePayload({ postTimestamp: val })} />
            </div>
            <p className="text-[16px] font-bold leading-snug mb-2">
              <LiveText componentId="reddit-body" value={postBody} onCommit={(val) => onUpdatePayload({ postText: val })} multiline />
            </p>
            {(payload.postMediaUrl || editable) && (
              <EditableImage
                componentId="reddit-media"
                src={payload.postMediaUrl}
                alt="Reddit post media"
                onChangeUrl={(url) => onUpdatePayload({ postMediaUrl: url })}
                className="w-full rounded-xl mb-3 overflow-hidden border border-current/10"
                imgClassName="w-full max-h-64 object-cover"
                placeholder="Add post photo"
              />
            )}
            <div className="flex items-center gap-4 text-[12.5px] opacity-80 pb-3 border-b border-current/10">
              <span className="inline-flex items-center gap-1 bg-current/10 px-2.5 py-1 rounded-full tabular-nums">
                <ArrowUp className="w-3.5 h-3.5 text-[#FF4500] shrink-0" strokeWidth={1.85} />
                <LiveText value={payload.postLikes || '2.4k'} onCommit={(val) => onUpdatePayload({ postLikes: val })} />
                <ArrowDown className="w-3.5 h-3.5 shrink-0" strokeWidth={1.85} />
              </span>
              <span className="inline-flex items-center gap-1 tabular-nums">
                <MessageCircle className="w-3.5 h-3.5 shrink-0" strokeWidth={1.85} />
                <LiveText value={payload.postRepliesCount || '84'} onCommit={(val) => onUpdatePayload({ postRepliesCount: val })} />
              </span>
            </div>
            <div className="pt-3 space-y-2.5">
              {payload.postReplies.map((r) => {
                const ra = characters.find((c) => c.id === r.authorId) || author;
                return (
                  <div key={r.id} className="pl-3 border-l-2 border-slate-600/40">
                    <div className="text-[11.5px] font-semibold opacity-75 flex items-center gap-1">
                      <span>
                        u/<LiveText value={getCharacterHandle(ra, skin)} onCommit={(val) => ra && onUpdateCharacter(ra.id, { username: val })} />
                      </span>
                      <span>·</span>
                      <LiveText
                        value={r.timestamp}
                        onCommit={(val) =>
                          onUpdatePayload({
                            postReplies: payload.postReplies.map((it) => (it.id === r.id ? { ...it, timestamp: val } : it)),
                          })
                        }
                      />
                    </div>
                    <p className="text-[13.5px] mt-0.5">
                      <LiveText value={r.text} onCommit={(val) => commitReply(r.id, val)} multiline />
                    </p>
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
                  <LiveUiLabel labelKey="pin-save" fallback="Save" />
                </span>
              </div>
            </div>
            <div className="rounded-3xl overflow-hidden bg-slate-100 dark:bg-zinc-900 mb-3">
              <EditableImage
                componentId="pin-post-media"
                src={payload.postMediaUrl}
                alt="Pinterest pin"
                onChangeUrl={(url) => onUpdatePayload({ postMediaUrl: url })}
                className="w-full"
                imgClassName="w-full max-h-80 object-cover"
                placeholder="Upload pin photo"
              />
            </div>
            <div className="flex items-center gap-2.5">
              <AvatarCircle character={author} size={34} />
              <div className="min-w-0">
                <div className="text-[13.5px] font-semibold flex items-center gap-1">
                  <LiveText
                    value={author?.name || 'User'}
                    onCommit={(val) => author && onUpdateCharacter(author.id, { name: val })}
                    className="truncate"
                  />
                  <VerifiedOrPrivateBadge
                    character={author}
                    isDark={isDark}
                    forcePrivate={isPrivatePost}
                  />
                </div>
                <div className="text-[11.5px] opacity-65 tabular-nums flex items-center gap-1">
                  <LiveText value={payload.followersCount || '1.2K'} onCommit={(val) => onUpdatePayload({ followersCount: val })} />
                  <LiveUiLabel labelKey="pin-followers" fallback="followers" />
                </div>
              </div>
            </div>
            <p className="mt-2.5 text-[14px] leading-snug">
              <LiveText componentId="pin-body" value={postBody} onCommit={(val) => onUpdatePayload({ postText: val })} multiline />
            </p>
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
                  <LiveText
                    value={getCharacterHandle(author, skin)}
                    onCommit={(val) => author && onUpdateCharacter(author.id, { username: val })}
                  />
                </span>
                <VerifiedOrPrivateBadge
                  character={author}
                  isDark={isDark}
                  forcePrivate={isPrivatePost}
                />
              </div>
              <LiveUiLabel labelKey="tumblr-follow" fallback="Follow" className="text-[12px] font-semibold text-[#00B8FF] shrink-0" />
            </div>
            {(payload.postMediaUrl || editable) && (
              <EditableImage
                componentId="tumblr-media"
                src={payload.postMediaUrl}
                alt="Tumblr"
                onChangeUrl={(url) => onUpdatePayload({ postMediaUrl: url })}
                className="w-full rounded-xl mb-3 overflow-hidden"
                imgClassName="w-full max-h-64 object-cover"
                placeholder="Add photo"
              />
            )}
            <p className="text-[15px] leading-relaxed whitespace-pre-wrap">
              <LiveText componentId="tumblr-body" value={postBody} onCommit={(val) => onUpdatePayload({ postText: val })} multiline />
            </p>
            <div className="mt-3 text-[12px] opacity-65 flex items-center gap-2 flex-wrap">
              <span>
                #<LiveText value={payload.postLocation || 'au'} onCommit={(val) => onUpdatePayload({ postLocation: val })} />
              </span>
              <LiveUiLabel labelKey="tumblr-tag2" fallback="#storytelling" />
            </div>
            <div className="mt-3 pt-2.5 border-t border-current/10 flex items-center justify-between text-[13px] opacity-80">
              <span className="font-semibold tabular-nums flex items-center gap-1">
                <LiveText value={payload.postLikes || '1,402'} onCommit={(val) => onUpdatePayload({ postLikes: val })} />
                <LiveUiLabel labelKey="tumblr-notes" fallback="notes" />
              </span>
              <div className="flex items-center gap-4">
                <MessageCircle className="w-4 h-4 shrink-0" strokeWidth={1.85} />
                <Repeat2
                  className={`w-4 h-4 shrink-0 ${
                    isPrivatePost ? 'opacity-30 cursor-not-allowed' : ''
                  }`}
                  strokeWidth={1.85}
                />
                <button
                  type="button"
                  onClick={() => editable && onUpdatePayload({ postIsLiked: !payload.postIsLiked })}
                  className={editable ? 'cursor-pointer' : undefined}
                >
                  <Heart
                    className={`w-4 h-4 shrink-0 ${
                      payload.postIsLiked ? 'fill-[#FF492F] text-[#FF492F]' : ''
                    }`}
                    strokeWidth={1.85}
                  />
                </button>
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
              <LiveUiLabel labelKey={isThreads ? 'threads-header' : 'x-header'} fallback={isThreads ? 'Thread' : 'Post'} />
            </span>
          </div>
          {isX && <XLogoSvg className="w-4 h-4 shrink-0 opacity-85" />}
          {isBluesky && <LiveUiLabel labelKey="bsky-brand" fallback="Bluesky" className="text-[12px] font-semibold text-[#0085FF]" />}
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
              <span className="truncate flex items-center gap-1">
                <LiveText
                  value={reposter?.displayName || reposter?.name || 'Someone'}
                  onCommit={(val) => reposter && onUpdateCharacter(reposter.id, { displayName: val })}
                />
                <LiveUiLabel labelKey="x-reposted-word" fallback="reposted" />
              </span>
            </div>
          )}

          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <AvatarCircle character={author} size={42} />
              <div className="min-w-0">
                <div className="flex items-center gap-1 font-bold text-[15px] leading-tight">
                  <LiveText
                    value={author?.displayName || author?.name || 'Author'}
                    onCommit={(val) => author && onUpdateCharacter(author.id, { displayName: val })}
                    className="truncate"
                  />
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
                  @<LiveText value={getCharacterHandle(author, skin)} onCommit={(val) => author && onUpdateCharacter(author.id, { username: val })} />
                </div>
              </div>
            </div>
            <MoreHorizontal
              className={`w-5 h-5 shrink-0 ${isDark ? 'text-[#71767B]' : 'text-[#536471]'}`}
              strokeWidth={1.85}
            />
          </div>

          <p className="mt-3 text-[16.5px] leading-[1.42] whitespace-pre-wrap break-words">
            <LiveText
              componentId="x-post-body"
              value={postBody}
              onCommit={(val) => onUpdatePayload({ postText: val })}
              multiline
            />
          </p>

          {(payload.postMediaUrl || editable) && (
            <EditableImage
              componentId="x-post-media"
              src={payload.postMediaUrl}
              alt="Attached post media"
              onChangeUrl={(url) => onUpdatePayload({ postMediaUrl: url })}
              className="mt-3 rounded-2xl w-full overflow-hidden border border-current/10"
              imgClassName="w-full max-h-64 object-cover"
              placeholder="Add attachment image"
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
                <LiveUiLabel labelKey="x-quote-unavail" fallback="This post is unavailable." />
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
                    <LiveText
                      value={quoteAuthor?.displayName || quoteAuthor?.name || 'Author'}
                      onCommit={(val) => quoteAuthor && onUpdateCharacter(quoteAuthor.id, { displayName: val })}
                      className="font-bold truncate"
                    />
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
                      @<LiveText value={getCharacterHandle(quoteAuthor, 'x-post')} onCommit={(val) => quoteAuthor && onUpdateCharacter(quoteAuthor.id, { username: val })} />
                    </span>
                    {payload.xQuoteOriginalTime && (
                      <span
                        className={`shrink-0 flex items-center gap-0.5 ${
                          isDark ? 'text-[#71767B]' : 'text-[#536471]'
                        }`}
                      >
                        · <LiveText value={payload.xQuoteOriginalTime} onCommit={(val) => onUpdatePayload({ xQuoteOriginalTime: val })} />
                      </span>
                    )}
                  </div>
                  {(payload.xQuoteOriginalText || editable) && (
                    <p className="mt-1.5 text-[14px] leading-[1.38] whitespace-pre-wrap break-words">
                      <LiveText
                        value={payload.xQuoteOriginalText || 'Quoted post text'}
                        onCommit={(val) => onUpdatePayload({ xQuoteOriginalText: val })}
                        multiline
                      />
                    </p>
                  )}
                </div>
                {(payload.xQuoteOriginalImageUrl || editable) && (
                  <EditableImage
                    componentId="x-quote-media"
                    src={payload.xQuoteOriginalImageUrl}
                    alt="Quoted post media"
                    onChangeUrl={(url) => onUpdatePayload({ xQuoteOriginalImageUrl: url })}
                    className={`w-full border-t ${isDark ? 'border-zinc-800' : 'border-slate-200'}`}
                    imgClassName="w-full max-h-56 object-cover"
                    placeholder="Add quote media"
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
            <LiveText value={payload.postTimestamp || '12:39 PM'} onCommit={(val) => onUpdatePayload({ postTimestamp: val })} />
            <span className="mx-1.5">·</span>
            <LiveText value={payload.postDate || '8/21/26'} onCommit={(val) => onUpdatePayload({ postDate: val })} />
            {payload.postViews && (
              <>
                <span className="mx-1.5">·</span>
                <LiveText
                  value={payload.postViews}
                  onCommit={(val) => onUpdatePayload({ postViews: val })}
                  className={isDark ? 'text-[#E7E9EA] font-semibold' : 'text-[#0F1419] font-semibold'}
                />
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
              {payload.postRepliesCount && (
                <LiveText value={payload.postRepliesCount} onCommit={(val) => onUpdatePayload({ postRepliesCount: val })} />
              )}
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
              <button
                type="button"
                onClick={() => editable && !isPrivatePost && onUpdatePayload({ postIsReposted: !payload.postIsReposted })}
                className={editable && !isPrivatePost ? 'cursor-pointer' : undefined}
              >
                <Repeat2 className="w-[18px] h-[18px] shrink-0" strokeWidth={1.85} />
              </button>
              {payload.postReposts && (
                <LiveText value={payload.postReposts} onCommit={(val) => onUpdatePayload({ postReposts: val })} />
              )}
            </div>
            <div
              className={`flex items-center gap-1.5 ${
                payload.postIsLiked ? 'text-[#F91880] font-medium' : ''
              }`}
            >
              <button
                type="button"
                onClick={() => editable && onUpdatePayload({ postIsLiked: !payload.postIsLiked })}
                className={editable ? 'cursor-pointer' : undefined}
              >
                <Heart
                  className={`w-[18px] h-[18px] shrink-0 ${
                    payload.postIsLiked ? 'fill-[#F91880] text-[#F91880]' : ''
                  }`}
                  strokeWidth={1.85}
                />
              </button>
              {payload.postLikes && (
                <LiveText value={payload.postLikes} onCommit={(val) => onUpdatePayload({ postLikes: val })} />
              )}
            </div>
            {isThreads ? (
              <IgSendPlaneSvg className="w-[18px] h-[18px] shrink-0" />
            ) : (
              <button
                type="button"
                onClick={() => editable && onUpdatePayload({ postIsBookmarked: !payload.postIsBookmarked })}
                className={editable ? 'cursor-pointer' : undefined}
              >
                <Bookmark
                  className={`w-[18px] h-[18px] shrink-0 ${
                    payload.postIsBookmarked ? 'fill-[#1D9BF0] text-[#1D9BF0]' : ''
                  }`}
                  strokeWidth={1.85}
                />
              </button>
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
                      <LiveText
                        value={replyAuthor?.displayName || replyAuthor?.name || 'Author'}
                        onCommit={(val) => replyAuthor && onUpdateCharacter(replyAuthor.id, { displayName: val })}
                        className="font-bold truncate"
                      />
                      <VerifiedOrPrivateBadge character={replyAuthor} isDark={isDark} />
                      <span
                        className={`truncate ${
                          isDark ? 'text-[#71767B]' : 'text-[#536471]'
                        }`}
                      >
                        @<LiveText value={getCharacterHandle(replyAuthor, skin)} onCommit={(val) => replyAuthor && onUpdateCharacter(replyAuthor.id, { username: val })} />
                      </span>
                      <span className={isDark ? 'text-[#71767B]' : 'text-[#536471]'}>
                        ·{' '}
                        <LiveText
                          value={reply.timestamp}
                          onCommit={(val) =>
                            onUpdatePayload({
                              postReplies: payload.postReplies.map((it) => (it.id === reply.id ? { ...it, timestamp: val } : it)),
                            })
                          }
                        />
                      </span>
                    </div>
                    {!isThreads && (
                      <div
                        className={`text-[13px] mt-0.5 ${
                          isDark ? 'text-[#71767B]' : 'text-[#536471]'
                        }`}
                      >
                        <LiveUiLabel labelKey="x-replying-to" fallback="Replying to" />{' '}
                        <span className={isBluesky ? 'text-[#0085FF]' : 'text-[#1D9BF0]'}>
                          @{getCharacterHandle(author, skin)}
                        </span>
                      </div>
                    )}
                    <p className="text-[14.5px] mt-1 leading-snug whitespace-pre-wrap break-words">
                      <LiveText value={reply.text} onCommit={(val) => commitReply(reply.id, val)} multiline />
                    </p>
                    {reply.mediaUrl && (
                      <EditableImage
                        componentId={`reply-media-${reply.id}`}
                        src={reply.mediaUrl}
                        alt="Reply media"
                        onChangeUrl={(url) =>
                          onUpdatePayload({
                            postReplies: payload.postReplies.map((it) => (it.id === reply.id ? { ...it, mediaUrl: url } : it)),
                          })
                        }
                        className="mt-2 rounded-xl w-full overflow-hidden border border-current/10"
                        imgClassName="w-full max-h-52 object-cover"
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
