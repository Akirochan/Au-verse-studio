import React from 'react';
import {
  Bell,
  CheckSquare,
  Globe,
  Headphones,
  Mic,
  MicOff,
  MoreHorizontal,
  Paperclip,
  Pause,
  PhoneOff,
  Play,
  Search,
  SkipBack,
  SkipForward,
  Square,
  Sun,
  Video,
  Volume2,
  Wifi,
} from 'lucide-react';
import { Character, Panel } from '../../types/studio';
import { AvatarCircle, IosStatusBar } from './sharedPrimitives';

export function UtilityTemplatesRenderer({
  panel,
  characters,
}: {
  panel: Panel;
  characters: Character[];
}) {
  const { payload, style, category, skin } = panel;
  const isDark = panel.appearance === 'dark';

  // CALLS
  if (category === 'calls') {
    const caller = characters.find((c) => c.id === payload.callCharacterId) || characters[0];
    if (skin === 'discord-call') {
      return (
        <div className="w-full bg-[#1E1F22] text-white p-4">
          <div className="flex items-center justify-between mb-3 text-[13px] text-slate-300">
            <span className="font-semibold flex items-center gap-1.5">
              <Volume2 className="w-4 h-4 text-emerald-400" /> Voice Lounge
            </span>
            <span className="font-mono-nums text-[12px]">{payload.callDuration}</span>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            {characters.slice(0, 4).map((c, idx) => (
              <div
                key={c.id}
                className={`rounded-xl bg-[#2B2D31] p-4 flex flex-col items-center gap-2 border ${
                  idx === 0 ? 'border-emerald-500' : 'border-transparent'
                }`}
              >
                <AvatarCircle character={c} size={48} />
                <span className="text-[12.5px] font-medium truncate max-w-full">
                  {c.name}
                </span>
              </div>
            ))}
          </div>
          <div className="mt-4 flex items-center justify-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#313338] flex items-center justify-center">
              {payload.callMuted ? <MicOff className="w-4 h-4 text-rose-400" /> : <Mic className="w-4 h-4" />}
            </div>
            <div className="w-10 h-10 rounded-full bg-[#313338] flex items-center justify-center">
              <Video className="w-4 h-4" />
            </div>
            <div className="w-10 h-10 rounded-full bg-rose-600 flex items-center justify-center">
              <PhoneOff className="w-4 h-4" />
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="w-full h-[500px] bg-gradient-to-b from-slate-800 via-slate-900 to-black text-white flex flex-col justify-between p-6">
        {style.showStatusBar && <IosStatusBar time={style.statusBarTime} isDark />}
        <div className="flex flex-col items-center text-center mt-6">
          <AvatarCircle character={caller} size={92} className="ring-4 ring-white/15" />
          <h3 className="text-[24px] font-semibold mt-4">{caller?.name || 'Caller'}</h3>
          <p className="text-[14px] text-slate-300 mt-1 tabular-nums">
            {payload.callState === 'connected'
              ? payload.callDuration || '04:19'
              : payload.callState === 'incoming'
                ? `Incoming ${payload.callType} call...`
                : payload.callState === 'missed'
                  ? 'Missed Call'
                  : 'Calling...'}
          </p>
        </div>

        <div className="grid grid-cols-3 gap-4 max-w-[260px] mx-auto mb-4">
          <div className="flex flex-col items-center gap-1.5">
            <div className="w-14 h-14 rounded-full bg-white/15 flex items-center justify-center">
              {payload.callMuted ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
            </div>
            <span className="text-[11px] text-slate-300">mute</span>
          </div>
          <div className="flex flex-col items-center gap-1.5">
            <div className="w-14 h-14 rounded-full bg-white/15 flex items-center justify-center">
              <Volume2 className="w-6 h-6" />
            </div>
            <span className="text-[11px] text-slate-300">speaker</span>
          </div>
          <div className="flex flex-col items-center gap-1.5">
            <div className="w-14 h-14 rounded-full bg-rose-600 flex items-center justify-center">
              <PhoneOff className="w-6 h-6" />
            </div>
            <span className="text-[11px] text-slate-300">end</span>
          </div>
        </div>
      </div>
    );
  }

  // INBOX
  if (category === 'inbox') {
    return (
      <div className={`w-full ${isDark ? 'bg-black text-white' : 'bg-white text-slate-900'}`}>
        {style.showStatusBar && <IosStatusBar time={style.statusBarTime} isDark={isDark} />}
        <div className="px-4 py-3 border-b border-current/10 flex items-center justify-between">
          <span className="text-[20px] font-bold">Messages</span>
          <MoreHorizontal className="w-5 h-5 opacity-60" />
        </div>
        <div className="divide-y divide-current/10">
          {payload.inboxItems.map((item) => {
            const c = characters.find((ch) => ch.id === item.characterId) || characters[0];
            return (
              <div key={item.id} className="px-4 py-3 flex items-center gap-3">
                {item.unread && <span className="w-2.5 h-2.5 rounded-full bg-[#007AFF] shrink-0" />}
                <AvatarCircle character={c} size={46} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[14.5px] truncate">{c?.name}</span>
                    <span className="text-[12px] opacity-55">{item.time}</span>
                  </div>
                  <p className="text-[13px] opacity-70 truncate">{item.preview}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // STORY NOTES
  if (category === 'story-notes') {
    return (
      <div className={`w-full p-4 ${isDark ? 'bg-black text-white' : 'bg-white text-slate-900'}`}>
        <div className="text-[14px] font-bold mb-4">Notes</div>
        <div className="flex items-start gap-4 overflow-x-auto pb-3">
          {characters.slice(0, 4).map((c, idx) => (
            <div key={c.id} className="flex flex-col items-center shrink-0 w-20">
              <div
                className={`px-2.5 py-1.5 rounded-2xl text-[11.5px] text-center mb-1.5 shadow-md leading-tight ${
                  isDark ? 'bg-zinc-800 text-white' : 'bg-slate-100 text-slate-900'
                }`}
              >
                {idx === 0 ? payload.storyCaption || c.status || 'tired' : c.status || '...'}
              </div>
              <AvatarCircle character={c} size={54} />
              <span className="text-[11.5px] mt-1 opacity-80 truncate max-w-full">{c.name}</span>
            </div>
          ))}
        </div>
        <div className={`mt-2 pt-3 border-t border-current/10 flex items-center gap-2`}>
          <div
            className={`flex-1 rounded-full px-3.5 py-2 text-[13px] opacity-65 ${
              isDark ? 'bg-zinc-900' : 'bg-slate-100'
            }`}
          >
            Reply to {characters[0]?.name}'s note...
          </div>
        </div>
      </div>
    );
  }

  // LOCKSCREEN / DEVICE
  if (category === 'lockscreen') {
    if (skin === 'control-center') {
      return (
        <div className="w-full bg-slate-950/95 text-white p-5 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-white/10 p-3.5 grid grid-cols-2 gap-2.5">
              <div className="w-10 h-10 rounded-full bg-sky-500 flex items-center justify-center">
                <Wifi className="w-5 h-5" />
              </div>
              <div className="w-10 h-10 rounded-full bg-emerald-500 flex items-center justify-center">
                <Globe className="w-5 h-5" />
              </div>
              <div className="w-10 h-10 rounded-full bg-indigo-500 flex items-center justify-center">
                <Headphones className="w-5 h-5" />
              </div>
              <div className="w-10 h-10 rounded-full bg-white/15 flex items-center justify-center text-[11px] font-bold">
                DND
              </div>
            </div>
            <div className="rounded-2xl bg-white/10 p-3.5 flex flex-col justify-between">
              <div className="text-[12px] font-semibold truncate">{payload.mediaTrackTitle}</div>
              <div className="text-[11px] text-slate-300 truncate">{payload.mediaArtist}</div>
              <div className="flex items-center justify-around pt-1">
                <SkipBack className="w-4 h-4" />
                <Play className="w-5 h-5 fill-white" />
                <SkipForward className="w-4 h-4" />
              </div>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-white/10 p-3 flex items-center gap-2">
              <Sun className="w-5 h-5 text-amber-300" />
              <div className="h-2 flex-1 rounded-full bg-white/20 overflow-hidden">
                <div className="h-full w-3/4 bg-white" />
              </div>
            </div>
            <div className="rounded-2xl bg-white/10 p-3 flex items-center gap-2">
              <Volume2 className="w-5 h-5 text-sky-300" />
              <div className="h-2 flex-1 rounded-full bg-white/20 overflow-hidden">
                <div className="h-full w-1/2 bg-white" />
              </div>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div
        className="w-full min-h-[520px] relative text-white flex flex-col justify-between p-5"
        style={{
          background: style.wallpaperUrl
            ? `url(${style.wallpaperUrl}) center/cover`
            : 'linear-gradient(160deg, #0B132B 0%, #1C2541 55%, #0F172A 100%)',
        }}
      >
        <div className="flex items-center justify-between text-[12px] opacity-90">
          <span>{payload.carrierName || '5G'}</span>
          <div className="w-20 h-5 rounded-full bg-black" />
          <span className="tabular-nums">{payload.batteryPercent}%</span>
        </div>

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
                  <Bell className="w-3 h-3 text-sky-400" /> {n.app}
                </span>
                <span>{n.time}</span>
              </div>
              <div className="text-[13.5px] font-semibold">{n.title}</div>
              <div className="text-[13px] text-slate-200">{n.body}</div>
            </div>
          ))}
        </div>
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

    const surfaceClass =
      skin === 'sticky'
        ? 'bg-[#FEF08A] text-slate-900'
        : skin === 'kraft-paper'
          ? 'bg-[#D6B88D] text-stone-900'
          : skin === 'ruled-paper'
            ? 'bg-[#FFFDF7] text-slate-900'
            : skin === 'crumpled-paper'
              ? 'bg-[#F8FAFC] text-slate-900'
              : skin === 'narration-card' || skin === 'notion-page' || skin === 'google-keep'
                ? isDark
                  ? 'bg-[#0F172A] text-slate-100'
                  : 'bg-white text-slate-900'
                : isDark
                  ? 'bg-[#1C1C1E] text-white'
                  : 'bg-[#FFFDF9] text-slate-900';

    return (
      <div
        className={`w-full p-5 ${surfaceClass}`}
        style={
          skin === 'ruled-paper'
            ? {
                backgroundImage:
                  'repeating-linear-gradient(transparent, transparent 27px, rgba(59,130,246,0.22) 28px)',
              }
            : undefined
        }
      >
        <div className="flex items-center justify-between text-[12px] opacity-60 mb-2">
          <span>{payload.noteDate}</span>
          <span>{payload.noteAuthor}</span>
        </div>
        <h3 className="text-[19px] font-bold tracking-tight mb-2.5">{payload.noteTitle}</h3>
        <p className="text-[14.5px] leading-[1.65] whitespace-pre-wrap">{payload.noteBody}</p>
        {payload.noteChecklist.length > 0 && (skin === 'notepad' || skin === 'google-keep') && (
          <div className="mt-4 space-y-2 border-t border-current/10 pt-3">
            {payload.noteChecklist.map((item) => (
              <div key={item.id} className="flex items-center gap-2 text-[13.5px]">
                {item.checked ? (
                  <CheckSquare className="w-4 h-4 text-amber-500 shrink-0" />
                ) : (
                  <Square className="w-4 h-4 opacity-50 shrink-0" />
                )}
                <span className={item.checked ? 'line-through opacity-55' : ''}>{item.text}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  // CORPO & EMAIL
  if (category === 'corpo') {
    if (skin === 'teams') {
      return (
        <div className={`w-full p-4 ${isDark ? 'bg-[#1F1F23] text-white' : 'bg-white text-slate-900'}`}>
          <div className="flex items-center justify-between pb-2.5 border-b border-current/10 mb-3">
            <span className="font-bold text-[14.5px]"># {payload.groupName || 'project-sync'}</span>
            <span className="text-[11.5px] opacity-60">Work Chat</span>
          </div>
          <div className="space-y-3">
            {payload.messages.slice(0, 4).map((m) => {
              const s = characters.find((c) => c.id === m.senderId);
              return (
                <div key={m.id} className="flex items-start gap-2.5">
                  <AvatarCircle character={s} size={32} />
                  <div>
                    <div className="text-[12.5px] font-semibold">
                      {s?.name} <span className="opacity-50 font-normal ml-1">{m.timestamp || '10:15 AM'}</span>
                    </div>
                    <p className="text-[13.5px] mt-0.5">{m.text}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    return (
      <div className={`w-full p-5 ${isDark ? 'bg-[#18181B] text-slate-100' : 'bg-white text-slate-900'}`}>
        <div className="flex items-center justify-between gap-2 mb-3">
          <h3 className="text-[17px] font-bold leading-snug">{payload.emailSubject}</h3>
          {payload.emailLabel && (
            <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-sky-500/15 text-sky-400 shrink-0">
              {payload.emailLabel}
            </span>
          )}
        </div>
        <div className="flex items-center justify-between text-[12.5px] pb-3 border-b border-current/10 mb-3">
          <div>
            <div className="font-semibold">{payload.emailFrom}</div>
            <div className="opacity-60">to {payload.emailTo}</div>
          </div>
          <span className="opacity-60">{payload.emailTimestamp}</span>
        </div>
        <p className="text-[14px] leading-relaxed whitespace-pre-wrap">{payload.emailBody}</p>
        <div className="mt-4 pt-3 border-t border-current/10 flex items-center gap-2 text-[12px] opacity-70">
          <Paperclip className="w-3.5 h-3.5" />
          <span>Schedule_2026.pdf</span>
        </div>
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
          <Search className="w-4 h-4 opacity-60" />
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
            <Play className="w-5 h-5 fill-white ml-0.5" />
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
          <Headphones className="w-16 h-16 text-sky-400/70" />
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
        <SkipBack className="w-6 h-6" />
        <div className="w-12 h-12 rounded-full bg-white text-slate-950 flex items-center justify-center">
          <Pause className="w-5 h-5 fill-slate-950" />
        </div>
        <SkipForward className="w-6 h-6" />
      </div>
    </div>
  );
}
