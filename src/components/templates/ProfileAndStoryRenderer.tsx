import React from 'react';
import {
  Camera,
  Calendar,
  Eye,
  Heart,
  LayoutGrid,
  Link as LinkIcon,
  MoreHorizontal,
  Music2,
  RefreshCw,
  Send,
  Share2,
  X,
  Zap,
  ZapOff,
} from 'lucide-react';
import { Character, Panel } from '../../types/studio';
import {
  AvatarCircle,
  getCharacterHandle,
  IosStatusBar,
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

  if (skin === 'ig-profile') {
    return (
      <div
        className={`w-full ${
          isDark ? 'bg-black text-white' : 'bg-white text-slate-900'
        }`}
      >
        {style.showStatusBar && <IosStatusBar time={style.statusBarTime} isDark={isDark} />}
        <div className="px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-1.5 font-bold text-[17px]">
            <span>{getCharacterHandle(char, skin)}</span>
            <VerifiedOrPrivateBadge character={char} isDark={isDark} />
          </div>
          <MoreHorizontal className="w-5 h-5" />
        </div>
        <div className="px-4 flex items-center justify-between gap-4">
          <div className="p-0.5 rounded-full bg-gradient-to-tr from-amber-400 via-rose-500 to-purple-600">
            <div className={`p-0.5 rounded-full ${isDark ? 'bg-black' : 'bg-white'}`}>
              <AvatarCircle character={char} size={74} />
            </div>
          </div>
          <div className="flex-1 grid grid-cols-3 text-center">
            <div>
              <div className="font-bold text-[16px] tabular-nums">{payload.postsCount}</div>
              <div className="text-[12px] opacity-70">Posts</div>
            </div>
            <div>
              <div className="font-bold text-[16px] tabular-nums">{payload.followersCount}</div>
              <div className="text-[12px] opacity-70">Followers</div>
            </div>
            <div>
              <div className="font-bold text-[16px] tabular-nums">{payload.followingCount}</div>
              <div className="text-[12px] opacity-70">Following</div>
            </div>
          </div>
        </div>
        <div className="px-4 pt-2.5">
          <div className="font-semibold text-[14px]">{char?.displayName || char?.name}</div>
          {char?.pronouns && <div className="text-[12px] opacity-60">{char.pronouns}</div>}
          <p className="text-[13.5px] mt-0.5 whitespace-pre-wrap">{char?.bio}</p>
          {payload.profileLink && (
            <div className="text-[13px] text-sky-500 mt-0.5 flex items-center gap-1">
              <LinkIcon className="w-3 h-3" /> {payload.profileLink}
            </div>
          )}
        </div>
        <div className="px-4 py-3 flex items-center gap-2">
          <div className="flex-1 py-1.5 rounded-lg bg-[#0095F6] text-white text-center text-[13px] font-semibold">
            Follow
          </div>
          <div
            className={`flex-1 py-1.5 rounded-lg text-center text-[13px] font-semibold ${
              isDark ? 'bg-zinc-800' : 'bg-slate-100'
            }`}
          >
            Message
          </div>
        </div>
        {/* Story Highlights */}
        <div className="px-4 pb-3 flex items-center gap-3.5 overflow-x-auto">
          {payload.highlights.map((h) => (
            <div key={h.id} className="flex flex-col items-center gap-1 shrink-0">
              <div
                className="w-14 h-14 rounded-full border-2 border-current/20 flex items-center justify-center"
                style={{ backgroundColor: `${h.color}33` }}
              >
                <div className="w-11 h-11 rounded-full" style={{ backgroundColor: h.color }} />
              </div>
              <span className="text-[11px] opacity-80">{h.title}</span>
            </div>
          ))}
        </div>
        {/* 3-col Grid */}
        <div className="grid grid-cols-3 gap-0.5 border-t border-current/10">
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
      </div>
    );
  }

  // X / Facebook / TikTok / Threads Profile
  return (
    <div
      className={`w-full ${
        isDark ? 'bg-black text-white' : 'bg-white text-slate-900'
      }`}
    >
      {style.showStatusBar && <IosStatusBar time={style.statusBarTime} isDark={isDark} />}
      <div
        className="h-28 w-full relative"
        style={{
          background: char?.coverUrl
            ? `url(${char.coverUrl}) center/cover`
            : `linear-gradient(135deg, ${char?.colorTheme || '#0EA5E9'}, #0F172A)`,
        }}
      />
      <div className="px-4 pb-4">
        <div className="relative z-10 flex items-end justify-between -mt-10 mb-2.5">
          <div className={`p-1 rounded-full ${isDark ? 'bg-black' : 'bg-white'}`}>
            <AvatarCircle character={char} size={74} />
          </div>
          <div
            className={`px-4 py-1.5 rounded-full text-[13px] font-bold ${
              isDark ? 'bg-white text-black' : 'bg-slate-900 text-white'
            }`}
          >
            Following
          </div>
        </div>
        <div className="flex items-center gap-1.5 font-extrabold text-[19px] leading-tight">
          <span>{char?.displayName || char?.name}</span>
          <VerifiedOrPrivateBadge character={char} isDark={isDark} />
        </div>
        <div className="text-[14px] opacity-60">@{getCharacterHandle(char, skin)}</div>
        <p className="text-[14px] mt-2 leading-snug whitespace-pre-wrap">{char?.bio}</p>
        <div className="flex flex-wrap items-center gap-3 text-[12.5px] opacity-65 mt-2">
          {payload.profileLink && (
            <span className="flex items-center gap-1 text-sky-500">
              <LinkIcon className="w-3.5 h-3.5" /> {payload.profileLink}
            </span>
          )}
          <span className="flex items-center gap-1">
            <Calendar className="w-3.5 h-3.5" /> Joined August 2024
          </span>
        </div>
        <div className="flex items-center gap-4 mt-2.5 text-[13.5px]">
          <span>
            <strong className="tabular-nums">{payload.followingCount}</strong>{' '}
            <span className="opacity-60">Following</span>
          </span>
          <span>
            <strong className="tabular-nums">{payload.followersCount}</strong>{' '}
            <span className="opacity-60">Followers</span>
          </span>
        </div>
      </div>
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
  const { payload, skin } = panel;
  const isDark = panel.appearance === 'dark';
  const char =
    characters.find((c) => c.id === payload.storyCharacterId) || characters[0];

  if (skin === 'story-views-ig' || skin === 'story-views-msg') {
    return (
      <div
        className={`w-full p-4 ${
          isDark ? 'bg-zinc-950 text-white' : 'bg-white text-slate-900'
        }`}
      >
        <div className="flex items-center justify-between pb-3 border-b border-current/10">
          <div className="flex items-center gap-2 font-semibold text-[15px]">
            <Eye className="w-4 h-4" />
            <span className="tabular-nums">{payload.storyViewCount || '84'}</span>
            <span>Viewers</span>
          </div>
          <span className="text-[12px] opacity-60">
            {skin === 'story-views-ig' ? 'Instagram' : 'Messenger'}
          </span>
        </div>
        <div className="divide-y divide-current/10 mt-1">
          {characters.slice(0, 5).map((c, idx) => (
            <div key={c.id} className="py-2.5 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <AvatarCircle character={c} size={36} />
                <div>
                  <div className="text-[13.5px] font-semibold">{c.name}</div>
                  <div className="text-[11.5px] opacity-60">@{c.username}</div>
                </div>
              </div>
              {idx === 0 && <Heart className="w-4 h-4 fill-rose-500 text-rose-500" />}
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (skin === 'tiktok-live' || skin === 'ig-live') {
    return (
      <div className="w-full h-[540px] relative bg-gradient-to-b from-slate-900 via-[#0F172A] to-black text-white flex flex-col justify-between p-3.5 overflow-hidden">
        {payload.storyMediaUrl && (
          <img
            src={payload.storyMediaUrl}
            alt="Live stream"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover opacity-80"
          />
        )}
        <div className="relative z-10 flex items-center justify-between">
          <div className="flex items-center gap-2 bg-black/45 backdrop-blur-md rounded-full pl-1 pr-3 py-1">
            <AvatarCircle character={char} size={30} />
            <div>
              <div className="text-[12.5px] font-semibold leading-none">{char?.name}</div>
              <div className="text-[10.5px] text-slate-300 leading-tight">@{char?.username}</div>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="px-2 py-0.5 rounded bg-rose-600 text-[11px] font-bold uppercase tracking-wide">
              LIVE
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-black/50 text-[11.5px] flex items-center gap-1 tabular-nums">
              <Eye className="w-3 h-3" /> {payload.liveViewerCount || '1.8K'}
            </span>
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
              return (
                <div key={m.id} className="flex items-center gap-2 text-[12.5px]">
                  <AvatarCircle character={sender} size={22} />
                  <span className="font-semibold text-sky-200">{sender?.name}:</span>
                  <span className="text-white/95 truncate">{m.text}</span>
                </div>
              );
            })}
          </div>
          <div className="flex items-center gap-2 pt-1">
            <div className="flex-1 rounded-full bg-white/15 backdrop-blur-md px-3.5 py-2 text-[12.5px] text-white/75">
              Add a comment...
            </div>
            <div className="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center">
              <Share2 className="w-4 h-4" />
            </div>
            <div className="w-9 h-9 rounded-full bg-rose-500/80 flex items-center justify-center">
              <Heart className="w-4 h-4 fill-white" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (skin === 'ig-instant') {
    const version = payload.igInstantVersion || 'reactions';

    // Version 1: "New instant" Camera / Capture view
    if (version === 'capture') {
      return (
        <div className="w-full min-h-[580px] bg-black text-white flex flex-col justify-between px-4 py-4 select-none">
          {/* Top Bar */}
          <div className="flex items-center justify-between px-1">
            <X className="w-6 h-6 text-white" strokeWidth={2.2} />
            <span className="text-[15.5px] font-bold tracking-tight text-white">
              {payload.igInstantTitle || 'New instant'}
            </span>
            <LayoutGrid className="w-5 h-5 text-white" strokeWidth={2} />
          </div>

          {/* Center Squircle Viewfinder */}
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
                <div className="flex flex-col items-center justify-center text-white/35 px-4 text-center">
                  <Camera className="w-11 h-11 mb-2" />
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

          {/* Bottom Shutter Bar */}
          <div className="pb-4 pt-2 flex items-center justify-center gap-9">
            <div className="w-11 h-11 rounded-full bg-[#1C1C1E] flex items-center justify-center">
              {payload.igInstantFlashOn ? (
                <Zap className="w-5 h-5 text-amber-300" />
              ) : (
                <ZapOff className="w-5 h-5 text-white" />
              )}
            </div>
            <div className="w-[74px] h-[74px] rounded-full border-[4px] border-white/30 p-1 flex items-center justify-center">
              <div className="w-full h-full rounded-full bg-white" />
            </div>
            <div className="w-11 h-11 rounded-full bg-[#1C1C1E] flex items-center justify-center">
              <RefreshCw className="w-5 h-5 text-white" />
            </div>
          </div>
        </div>
      );
    }

    // Version 2: "Reactions" (See who liked / reacted)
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
      <div className="w-full min-h-[600px] bg-black text-white flex flex-col justify-between pt-2 pb-4 select-none">
        <div>
          {/* Subtle Top Close */}
          <div className="px-4 pb-1 flex items-center justify-between">
            <X className="w-5 h-5 text-white/85" strokeWidth={2.2} />
            {payload.storyCloseFriends && (
              <span className="px-2 py-0.5 rounded-full bg-[#22C55E]/20 text-[#4ADE80] text-[10px] font-bold">
                Close Friends
              </span>
            )}
          </div>

          {/* Squircle Instant Photo */}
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
                <div className="flex flex-col items-center justify-center text-white/35 px-4 text-center">
                  <Camera className="w-10 h-10 mb-2" />
                  <span className="text-[11px] font-medium">
                    Upload or pick a photo in Inspector
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Reactions Heading & Rows */}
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
                        <MoreHorizontal className="w-4 h-4" />
                        <Send className="w-4 h-4" />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Bottom Horizontal Thumbnail Strip */}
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
      </div>
    );
  }

  // Instagram Story / Facebook Story / TikTok Story / Snapchat / BeReal
  return (
    <div className="w-full h-[540px] relative bg-gradient-to-b from-slate-800 via-slate-900 to-slate-950 text-white flex flex-col justify-between p-3.5 overflow-hidden">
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
        <div className="flex gap-1">
          <div className="h-0.5 flex-1 rounded-full bg-white" />
          <div className="h-0.5 flex-1 rounded-full bg-white/35" />
          <div className="h-0.5 flex-1 rounded-full bg-white/35" />
        </div>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AvatarCircle character={char} size={32} />
            <div>
              <div className="text-[13px] font-semibold flex items-center gap-1">
                <span>{getCharacterHandle(char, skin)}</span>
                <span className="text-[11.5px] text-white/65 font-normal">
                  {payload.storyTimestamp || '2h'}
                </span>
              </div>
              {payload.storyMusicTrack && (
                <div className="text-[11px] text-white/85 flex items-center gap-1">
                  <Music2 className="w-3 h-3" /> {payload.storyMusicTrack}
                </div>
              )}
            </div>
          </div>
          <MoreHorizontal className="w-5 h-5" />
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
      <div className="relative z-10 flex items-center gap-2.5">
        <div className="flex-1 rounded-full border border-white/40 px-4 py-2 text-[13px] text-white/85">
          Send message...
        </div>
        <Heart className="w-6 h-6" />
        <Send className="w-6 h-6" />
      </div>
    </div>
  );
}
