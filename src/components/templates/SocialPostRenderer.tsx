import React from 'react';
import {
  ArrowLeft,
  ArrowUp,
  ArrowDown,
  Bookmark,
  Heart,
  MessageCircle,
  MoreHorizontal,
  Repeat2,
  Send,
  Share,
  BarChart2,
  ThumbsUp,
} from 'lucide-react';
import { Character, Panel } from '../../types/studio';
import {
  AvatarCircle,
  getCharacterHandle,
  getTextSizeClass,
  IosStatusBar,
  VerifiedOrPrivateBadge,
} from './sharedPrimitives';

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

  if (skin === 'instagram-post') {
    return (
      <div
        className={`w-full ${
          isDark ? 'bg-black text-white' : 'bg-white text-slate-900'
        }`}
      >
        {style.showStatusBar && <IosStatusBar time={style.statusBarTime} isDark={isDark} />}
        <div className="px-3.5 py-2.5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <AvatarCircle character={author} size={32} />
            <div>
              <div className="flex items-center gap-1 text-[13.5px] font-semibold leading-tight">
                <span>{getCharacterHandle(author, skin)}</span>
                <VerifiedOrPrivateBadge character={author} isDark={isDark} />
              </div>
              {payload.postLocation && (
                <div className="text-[11px] opacity-65">{payload.postLocation}</div>
              )}
            </div>
          </div>
          <MoreHorizontal className="w-5 h-5 opacity-70" />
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
                className={`w-6 h-6 ${
                  payload.postIsLiked ? 'fill-rose-500 text-rose-500' : ''
                }`}
              />
              <MessageCircle className="w-6 h-6" />
              <Send className="w-6 h-6" />
            </div>
            <Bookmark
              className={`w-6 h-6 ${payload.postIsBookmarked ? 'fill-current' : ''}`}
            />
          </div>
          <div className="text-[13px] font-semibold">
            {payload.postLikes || '1,240'} likes
          </div>
          <p className="text-[13.5px] leading-snug">
            <span className="font-semibold mr-1.5">{getCharacterHandle(author, skin)}</span>
            {payload.postText}
          </p>
          {payload.postReplies.map((r) => {
            const ra = characters.find((c) => c.id === r.authorId) || author;
            return (
              <p key={r.id} className="text-[13px] opacity-90">
                <span className="font-semibold mr-1.5">{getCharacterHandle(ra, skin)}</span>
                {r.text}
              </p>
            );
          })}
          <div className="text-[11px] uppercase opacity-50 pt-0.5">
            {payload.postDate || 'August 21'}
          </div>
        </div>
      </div>
    );
  }

  if (skin === 'facebook-post') {
    return (
      <div
        className={`w-full p-4 ${
          isDark ? 'bg-[#242526] text-[#E4E6EB]' : 'bg-white text-[#050505]'
        }`}
      >
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2.5">
            <AvatarCircle character={author} size={40} />
            <div>
              <div className="font-semibold text-[15px] flex items-center gap-1">
                <span>{author?.name || 'User'}</span>
                <VerifiedOrPrivateBadge character={author} isDark={isDark} />
              </div>
              <div className="text-[12px] opacity-60">
                {payload.postTimestamp} · {payload.postLocation || 'Public'}
              </div>
            </div>
          </div>
          <MoreHorizontal className="w-5 h-5 opacity-60" />
        </div>
        <p className={`${textClass} whitespace-pre-wrap mb-3`}>{payload.postText}</p>
        {payload.postMediaUrl && (
          <img
            src={payload.postMediaUrl}
            alt="Facebook post"
            referrerPolicy="no-referrer"
            className="w-full rounded-xl mb-3 max-h-64 object-cover"
          />
        )}
        <div className="flex items-center justify-between text-[13px] opacity-70 pb-2 border-b border-current/10">
          <span>👍❤️ {payload.postLikes || '142'}</span>
          <span>
            {payload.postRepliesCount || '18'} comments · {payload.postReposts || '4'} shares
          </span>
        </div>
        <div className="grid grid-cols-3 pt-2 text-[13px] font-medium opacity-75 text-center">
          <div className="flex items-center justify-center gap-1.5 py-1">
            <ThumbsUp className="w-4 h-4" /> Like
          </div>
          <div className="flex items-center justify-center gap-1.5 py-1">
            <MessageCircle className="w-4 h-4" /> Comment
          </div>
          <div className="flex items-center justify-center gap-1.5 py-1">
            <Share className="w-4 h-4" /> Share
          </div>
        </div>
      </div>
    );
  }

  if (skin === 'reddit-post') {
    return (
      <div
        className={`w-full p-4 ${
          isDark ? 'bg-[#0B1416] text-slate-100' : 'bg-white text-slate-900'
        }`}
      >
        <div className="flex items-center gap-2 text-[12px] opacity-75 mb-2">
          <AvatarCircle character={author} size={22} />
          <span className="font-semibold">r/offmychest</span>
          <span>·</span>
          <span>u/{getCharacterHandle(author, skin)}</span>
          <span>·</span>
          <span>{payload.postTimestamp}</span>
        </div>
        <p className="text-[16px] font-bold leading-snug mb-2">{payload.postText}</p>
        {payload.postMediaUrl && (
          <img
            src={payload.postMediaUrl}
            alt="Reddit post media"
            referrerPolicy="no-referrer"
            className="w-full rounded-xl mb-3 max-h-64 object-cover border border-current/10"
          />
        )}
        <div className="flex items-center gap-4 text-[12.5px] opacity-75 pb-3 border-b border-current/10">
          <span className="inline-flex items-center gap-1 bg-current/10 px-2.5 py-1 rounded-full">
            <ArrowUp className="w-3.5 h-3.5 text-orange-500" />
            {payload.postLikes || '2.4k'}
            <ArrowDown className="w-3.5 h-3.5" />
          </span>
          <span className="inline-flex items-center gap-1">
            <MessageCircle className="w-3.5 h-3.5" /> {payload.postRepliesCount || '84'}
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
    );
  }

  // Default: X / Threads / Bluesky / Tumblr / TikTok-Post
  const isThreads = skin === 'threads-post';
  return (
    <div
      className={`w-full ${
        isDark ? 'bg-black text-white' : 'bg-white text-[#0F1419]'
      }`}
    >
      {style.showStatusBar && <IosStatusBar time={style.statusBarTime} isDark={isDark} />}

      {/* Header */}
      <div
        className={`px-4 py-3 flex items-center gap-5 border-b ${
          isDark ? 'border-zinc-800' : 'border-slate-100'
        }`}
      >
        <ArrowLeft className="w-5 h-5" strokeWidth={2.2} />
        <span className="text-[17px] font-bold tracking-tight">
          {isThreads ? 'Thread' : skin === 'bluesky-post' ? 'Post · Bluesky' : 'Post'}
        </span>
      </div>

      {/* Main Post */}
      <div className="px-4 pt-3.5 pb-2.5">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2.5">
            <AvatarCircle character={author} size={42} />
            <div>
              <div className="flex items-center gap-1 font-bold text-[15px] leading-tight">
                <span>{author?.displayName || author?.name || 'Author'}</span>
                <VerifiedOrPrivateBadge character={author} isDark={isDark} />
              </div>
              <div
                className={`text-[14px] leading-tight mt-0.5 ${
                  isDark ? 'text-zinc-400' : 'text-[#536471]'
                }`}
              >
                @{getCharacterHandle(author, skin)}
              </div>
            </div>
          </div>
          <MoreHorizontal
            className={`w-5 h-5 ${isDark ? 'text-zinc-500' : 'text-[#536471]'}`}
          />
        </div>

        <p className={`mt-3 text-[16px] leading-[1.42] whitespace-pre-wrap break-words`}>
          {payload.postText}
        </p>

        {payload.postMediaUrl && (
          <img
            src={payload.postMediaUrl}
            alt="Attached post media"
            referrerPolicy="no-referrer"
            className="mt-3 rounded-2xl w-full max-h-64 object-cover border border-current/10"
          />
        )}

        <div
          className={`mt-3 text-[13.5px] ${
            isDark ? 'text-zinc-400' : 'text-[#536471]'
          }`}
        >
          <span>{payload.postTimestamp || '12:39 PM'}</span>
          <span className="mx-1.5">·</span>
          <span>{payload.postDate || '8/21/26'}</span>
          {payload.postViews && (
            <>
              <span className="mx-1.5">·</span>
              <span className={isDark ? 'text-zinc-300' : 'text-[#0F1419] font-medium'}>
                {payload.postViews}
              </span>
            </>
          )}
        </div>

        {/* Action Bar */}
        <div
          className={`mt-3 pt-2.5 pb-1 border-t flex items-center justify-between px-2 text-[13px] ${
            isDark
              ? 'border-zinc-800 text-zinc-400'
              : 'border-slate-100 text-[#536471]'
          }`}
        >
          <div className="flex items-center gap-1.5">
            <MessageCircle className="w-[18px] h-[18px]" />
            {payload.postRepliesCount && <span>{payload.postRepliesCount}</span>}
          </div>
          <div className="flex items-center gap-1.5">
            <Repeat2 className="w-[19px] h-[19px]" />
            {payload.postReposts && <span>{payload.postReposts}</span>}
          </div>
          <div
            className={`flex items-center gap-1.5 ${
              payload.postIsLiked ? 'text-[#F91880] font-medium' : ''
            }`}
          >
            <Heart
              className={`w-[18px] h-[18px] ${
                payload.postIsLiked ? 'fill-[#F91880] text-[#F91880]' : ''
              }`}
            />
            {payload.postLikes && <span>{payload.postLikes}</span>}
          </div>
          <Bookmark
            className={`w-[18px] h-[18px] ${
              payload.postIsBookmarked ? 'fill-[#1D9BF0] text-[#1D9BF0]' : ''
            }`}
          />
          <Share className="w-[17px] h-[17px]" />
        </div>
      </div>

      {/* Threaded Replies */}
      {payload.postReplies.length > 0 && (
        <div className={`border-t ${isDark ? 'border-zinc-800' : 'border-slate-100'}`}>
          {payload.postReplies.map((reply) => {
            const replyAuthor =
              characters.find((c) => c.id === reply.authorId) || author;
            return (
              <div
                key={reply.id}
                className={`px-4 py-3 flex items-start gap-2.5 border-b last:border-b-0 ${
                  isDark ? 'border-zinc-800/80' : 'border-slate-100'
                }`}
              >
                <div className="flex flex-col items-center">
                  <AvatarCircle character={replyAuthor} size={36} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1 text-[14px] leading-tight">
                    <span className="font-bold truncate">
                      {replyAuthor?.displayName || replyAuthor?.name}
                    </span>
                    <VerifiedOrPrivateBadge character={replyAuthor} isDark={isDark} />
                    <span
                      className={`truncate ${
                        isDark ? 'text-zinc-400' : 'text-[#536471]'
                      }`}
                    >
                      @{getCharacterHandle(replyAuthor, skin)}
                    </span>
                  </div>
                  <div
                    className={`text-[13px] mt-0.5 ${
                      isDark ? 'text-zinc-400' : 'text-[#536471]'
                    }`}
                  >
                    Replying to{' '}
                    <span className="text-[#1D9BF0]">@{getCharacterHandle(author, skin)}</span>
                  </div>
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
                      isDark ? 'text-zinc-500' : 'text-[#536471]'
                    }`}
                  >
                    <MessageCircle className="w-4 h-4" />
                    <Repeat2 className="w-4 h-4" />
                    <Heart className="w-4 h-4" />
                    <BarChart2 className="w-4 h-4" />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
