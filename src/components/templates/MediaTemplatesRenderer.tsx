import React from 'react';
import {
  ArrowLeft,
  Camera,
  Check,
  Eye,
  Film,
  Forward,
  Heart,
  Image as ImageIcon,
  ListMusic,
  MessageCircle,
  Mic,
  MoreHorizontal,
  Music2,
  Pause,
  Play,
  Podcast,
  Radio,
  RefreshCw,
  Repeat,
  RotateCcw,
  RotateCw,
  Send,
  Share2,
  Shuffle,
  SkipBack,
  SkipForward,
  Speaker,
  ThumbsUp,
  Volume2,
  Zap,
} from 'lucide-react';
import { Character, Panel } from '../../types/studio';
import { AvatarCircle, IosStatusBar, SafeAreaHomeBar, TikTokNoteSvg } from './sharedPrimitives';
import { EditableComponent, EditableImage, LiveText, LiveUiLabel, useLiveEdit } from './LiveEditContext';

export function MediaTemplatesRenderer({
  panel,
  characters,
}: {
  panel: Panel;
  characters: Character[];
}) {
  const { payload, style, skin } = panel;
  const isDark = panel.appearance === 'dark';
  const { onUpdatePayload, onUpdateStyle } = useLiveEdit();
  const normalizedSkin = skin === 'spotify' ? 'media-music' : skin === 'youtube' ? 'media-video' : skin;
  const creator = characters[0];

  // 1. MUSIC PLAYER (media-music / legacy spotify)
  if (normalizedSkin === 'media-music') {
    return (
      <div className="w-full bg-gradient-to-b from-[#1F2937] via-[#121212] to-black text-white select-none">
        {style.showStatusBar && <IosStatusBar time={style.statusBarTime} isDark style={style} />}
        <div className="p-4.5 space-y-4">
          <div className="flex items-center justify-between text-[11px] uppercase tracking-widest text-white/70">
            <ArrowLeft className="w-4 h-4 -rotate-90" />
            <LiveText
              value={payload.mediaSubtitle || 'Playing from Album'}
              onCommit={(val) => onUpdatePayload({ mediaSubtitle: val })}
              className="font-semibold"
            />
            <MoreHorizontal className="w-4 h-4" />
          </div>

          <EditableComponent componentId="media-art" label="Album Cover" className="aspect-square rounded-2xl overflow-hidden bg-slate-800 shadow-2xl border border-white/10">
            <EditableImage
              componentId="mm-art-img"
              src={payload.mediaAlbumArt}
              alt={payload.mediaTrackTitle}
              onChangeUrl={(url) => onUpdatePayload({ mediaAlbumArt: url })}
              className="w-full h-full"
              placeholder={
                <div className="w-full h-full bg-gradient-to-br from-emerald-500/35 via-sky-500/25 to-indigo-600/35 flex items-center justify-center">
                  <Music2 className="w-16 h-16 text-white/75" />
                </div>
              }
            />
          </EditableComponent>

          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="text-[18px] font-bold truncate">
                <LiveText componentId="mm-title" value={payload.mediaTrackTitle || 'About You'} onCommit={(val) => onUpdatePayload({ mediaTrackTitle: val })} />
              </div>
              <div className="text-[13.5px] text-slate-300 truncate">
                <LiveText componentId="mm-artist" value={payload.mediaArtist || 'The 1975'} onCommit={(val) => onUpdatePayload({ mediaArtist: val })} />
              </div>
            </div>
            <Heart className="w-5 h-5 fill-[#1DB954] text-[#1DB954] shrink-0" />
          </div>

          <div className="space-y-1.5">
            <div className="h-1.5 rounded-full bg-white/20 overflow-hidden">
              <div className="h-full bg-white rounded-full" style={{ width: `${payload.mediaProgress ?? 46}%` }} />
            </div>
            <div className="flex justify-between text-[11px] text-slate-400 font-mono-nums">
              <LiveText value={payload.mediaElapsed || '1:28'} onCommit={(val) => onUpdatePayload({ mediaElapsed: val })} />
              <LiveText value={payload.mediaDuration || '3:14'} onCommit={(val) => onUpdatePayload({ mediaDuration: val })} />
            </div>
          </div>

          <div className="flex items-center justify-between px-2">
            <Shuffle className="w-4 h-4 text-[#1DB954]" />
            <SkipBack className="w-6 h-6 fill-white" />
            <div className="w-14 h-14 rounded-full bg-white text-black flex items-center justify-center shadow-lg">
              <Pause className="w-6 h-6 fill-black" />
            </div>
            <SkipForward className="w-6 h-6 fill-white" />
            <Repeat className="w-4 h-4 text-white/70" />
          </div>

          {payload.noteMusicLyrics && (
            <EditableComponent componentId="mm-lyrics" label="Lyrics Card" className="rounded-2xl bg-white/10 p-3 text-[12.5px] italic text-white/95 leading-snug">
              <LiveText value={payload.noteMusicLyrics} onCommit={(val) => onUpdatePayload({ noteMusicLyrics: val })} multiline />
            </EditableComponent>
          )}

          <div className="flex items-center justify-between text-[11px] text-emerald-400 pt-1">
            <span className="flex items-center gap-1.5">
              <Speaker className="w-3.5 h-3.5" />
              <LiveText value={payload.mediaDeviceOutput || 'AirPods Pro'} onCommit={(val) => onUpdatePayload({ mediaDeviceOutput: val })} />
            </span>
            <ListMusic className="w-4 h-4 text-white/75" />
          </div>
        </div>
        {style.showBottomPanel && <SafeAreaHomeBar isDark />}
      </div>
    );
  }

  // 2. PODCAST PLAYER
  if (normalizedSkin === 'media-podcast') {
    const chapters = payload.mediaChapters || [
      { id: 'c1', title: 'Intro & Late Night Letters', time: '00:00' },
      { id: 'c2', title: 'What Happened After Midnight', time: '12:40' },
      { id: 'c3', title: 'Listener Questions', time: '28:15' },
    ];
    return (
      <div className={`w-full select-none ${isDark ? 'bg-[#120F1D] text-white' : 'bg-[#F8F7FC] text-slate-900'}`}>
        {style.showStatusBar && <IosStatusBar time={style.statusBarTime} isDark={isDark} style={style} />}
        <div className="p-4 space-y-4">
          <div className="flex items-center justify-between text-[12px]">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-violet-500/20 text-violet-400 font-bold">
              <Podcast className="w-3.5 h-3.5" />
              <LiveUiLabel labelKey="podcast_badge" fallback="PODCAST" />
            </span>
            <span className="px-2.5 py-1 rounded-full bg-current/10 font-mono-nums font-bold">
              <LiveText value={payload.mediaSpeed || '1.25x'} onCommit={(val) => onUpdatePayload({ mediaSpeed: val })} />
            </span>
          </div>

          <div className="flex items-center gap-3.5">
            <EditableImage
              componentId="mp-art-img"
              src={payload.mediaAlbumArt}
              alt="Show"
              onChangeUrl={(url) => onUpdatePayload({ mediaAlbumArt: url })}
              className="w-24 h-24 rounded-2xl overflow-hidden bg-gradient-to-br from-violet-600 to-indigo-800 flex items-center justify-center shrink-0 shadow-lg"
              placeholder={<Podcast className="w-10 h-10 text-white" />}
            />
            <div className="min-w-0 flex-1 space-y-1">
              <div className="text-[11px] font-bold uppercase tracking-wider text-violet-400 truncate">
                <LiveText value={payload.mediaHost || 'The Midnight Archive'} onCommit={(val) => onUpdatePayload({ mediaHost: val })} />
              </div>
              <div className="text-[16px] font-extrabold leading-snug">
                <LiveText value={payload.mediaTrackTitle || 'Ep. 14 · Unsent Messages'} onCommit={(val) => onUpdatePayload({ mediaTrackTitle: val })} />
              </div>
              <div className="text-[12px] opacity-65 truncate">
                <LiveText value={payload.mediaArtist || 'Hosted by Hana & Kai'} onCommit={(val) => onUpdatePayload({ mediaArtist: val })} />
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="h-2 rounded-full bg-current/15 overflow-hidden">
              <div className="h-full bg-violet-500 rounded-full" style={{ width: `${payload.mediaProgress ?? 38}%` }} />
            </div>
            <div className="flex justify-between text-[11px] font-mono-nums opacity-65">
              <LiveText value={payload.mediaElapsed || '18:22'} onCommit={(val) => onUpdatePayload({ mediaElapsed: val })} />
              <LiveText value={payload.mediaDuration || '46:10'} onCommit={(val) => onUpdatePayload({ mediaDuration: val })} />
            </div>
          </div>

          <div className="flex items-center justify-center gap-7 py-1">
            <div className="flex flex-col items-center text-[10px] font-bold opacity-80">
              <RotateCcw className="w-6 h-6" />
              <LiveUiLabel labelKey="pod_back" fallback="15s" />
            </div>
            <div className="w-14 h-14 rounded-full bg-violet-600 text-white flex items-center justify-center shadow-lg">
              <Pause className="w-6 h-6 fill-white" />
            </div>
            <div className="flex flex-col items-center text-[10px] font-bold opacity-80">
              <RotateCw className="w-6 h-6" />
              <LiveUiLabel labelKey="pod_fwd" fallback="30s" />
            </div>
          </div>

          <div className="space-y-1.5 pt-2 border-t border-current/10">
            <div className="text-[11px] font-bold uppercase tracking-wider opacity-60">
              <LiveUiLabel labelKey="pod_chapters" fallback="Chapters" />
            </div>
            {chapters.map((ch) => (
              <div key={ch.id} className="flex items-center justify-between text-[12.5px] py-1">
                <LiveText
                  value={ch.title}
                  onCommit={(val) =>
                    onUpdatePayload({
                      mediaChapters: chapters.map((c) => (c.id === ch.id ? { ...c, title: val } : c)),
                    })
                  }
                  className="font-medium truncate"
                />
                <LiveText
                  value={ch.time}
                  onCommit={(val) =>
                    onUpdatePayload({
                      mediaChapters: chapters.map((c) => (c.id === ch.id ? { ...c, time: val } : c)),
                    })
                  }
                  className="text-[11px] font-mono-nums opacity-60 shrink-0"
                />
              </div>
            ))}
          </div>
        </div>
        {style.showBottomPanel && <SafeAreaHomeBar isDark={isDark} />}
      </div>
    );
  }

  // 3. VOICE MESSAGE / VOICE MEMO
  if (normalizedSkin === 'media-voice') {
    const bars = [14, 24, 18, 32, 22, 36, 16, 28, 38, 20, 14, 30, 26, 18, 34, 22, 16, 28, 12, 24, 30, 18, 14, 20];
    return (
      <div className={`w-full select-none ${isDark ? 'bg-[#18181B] text-white' : 'bg-[#FFFBF7] text-slate-900'}`}>
        {style.showStatusBar && <IosStatusBar time={style.statusBarTime} isDark={isDark} style={style} />}
        <div className="p-4 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full bg-rose-500/15 text-rose-500 flex items-center justify-center">
                <Mic className="w-4 h-4" />
              </div>
              <div>
                <div className="text-[14px] font-bold">
                  <LiveText value={payload.mediaTrackTitle || 'Voice Memo #12'} onCommit={(val) => onUpdatePayload({ mediaTrackTitle: val })} />
                </div>
                <div className="text-[11px] opacity-60">
                  <LiveText value={payload.mediaSubtitle || 'Today at 1:42 AM'} onCommit={(val) => onUpdatePayload({ mediaSubtitle: val })} />
                </div>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-rose-500 text-white text-[11px] font-bold">
              <LiveText value={payload.mediaSpeed || '1.5x'} onCommit={(val) => onUpdatePayload({ mediaSpeed: val })} />
            </span>
          </div>

          <EditableComponent componentId="voice-wave" label="Waveform Box" className={`rounded-2xl p-4 border space-y-3 ${isDark ? 'bg-zinc-900 border-white/10' : 'bg-white border-slate-200'}`}>
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-full bg-rose-500 text-white flex items-center justify-center shrink-0 shadow-md">
                <Play className="w-5 h-5 fill-white ml-0.5" />
              </div>
              <div className="flex-1 flex items-center justify-between gap-[3px] h-10">
                {bars.map((h, i) => (
                  <span
                    key={i}
                    style={{ height: `${h}px` }}
                    className={`w-[3px] rounded-full ${
                      i / bars.length < (payload.mediaProgress ?? 46) / 100 ? 'bg-rose-500' : 'bg-current opacity-25'
                    }`}
                  />
                ))}
              </div>
            </div>
            <div className="flex justify-between text-[11px] font-mono-nums opacity-65">
              <LiveText value={payload.mediaElapsed || '0:19'} onCommit={(val) => onUpdatePayload({ mediaElapsed: val })} />
              <LiveText value={payload.mediaDuration || '0:42'} onCommit={(val) => onUpdatePayload({ mediaDuration: val })} />
            </div>
          </EditableComponent>

          <div className={`rounded-2xl p-3.5 border space-y-1.5 ${isDark ? 'bg-white/[0.03] border-white/10' : 'bg-slate-50 border-slate-200'}`}>
            <div className="text-[10.5px] font-bold uppercase tracking-wider opacity-55">
              <LiveUiLabel labelKey="voice_transcript_lbl" fallback="Transcript" />
            </div>
            <p className="text-[13.5px] leading-relaxed">
              <LiveText
                componentId="voice-transcript"
                value={payload.noteBody || '"hey, don\'t hang up yet. i just needed to hear your voice before i went to sleep."'}
                onCommit={(val) => onUpdatePayload({ noteBody: val })}
                multiline
              />
            </p>
          </div>
        </div>
        {style.showBottomPanel && <SafeAreaHomeBar isDark={isDark} />}
      </div>
    );
  }

  // 4. GALLERY
  if (normalizedSkin === 'media-gallery') {
    const photos = payload.mediaGalleryImages || [
      { id: 'g1', url: payload.storyMediaUrl || payload.mediaAlbumArt || '', caption: 'Rooftop dusk', date: 'Aug 21' },
      { id: 'g2', url: payload.postMediaUrl || '', caption: 'Train home', date: 'Aug 21' },
      { id: 'g3', url: creator?.coverUrl || '', caption: 'Polaroid scan', date: 'Aug 20' },
      { id: 'g4', url: '', caption: '2 AM diner', date: 'Aug 19' },
      { id: 'g5', url: '', caption: 'Rainy window', date: 'Aug 18' },
      { id: 'g6', url: '', caption: 'Ticket stub', date: 'Aug 17' },
    ];
    return (
      <div className={`w-full select-none ${isDark ? 'bg-black text-white' : 'bg-white text-slate-900'}`}>
        {style.showStatusBar && <IosStatusBar time={style.statusBarTime} isDark={isDark} style={style} />}
        <div className="px-4 py-3 flex items-center justify-between border-b border-current/10">
          <div>
            <h3 className="text-[17px] font-extrabold">
              <LiveText value={payload.mediaTrackTitle || 'August Memories'} onCommit={(val) => onUpdatePayload({ mediaTrackTitle: val })} />
            </h3>
            <div className="text-[11px] opacity-60">
              <LiveText value={payload.mediaSubtitle || '6 Photos · Favorites'} onCommit={(val) => onUpdatePayload({ mediaSubtitle: val })} />
            </div>
          </div>
          <span className="px-3 py-1 rounded-full bg-sky-500 text-white text-[11.5px] font-bold">
            <LiveUiLabel labelKey="gallery_select" fallback="Select" />
          </span>
        </div>

        <div className="p-2 grid grid-cols-3 gap-1.5">
          {photos.map((ph, idx) => (
            <div key={ph.id} className="aspect-square rounded-xl overflow-hidden relative bg-slate-800/70 border border-white/10">
              <EditableImage
                componentId={`mg-img-${ph.id}`}
                src={ph.url}
                alt={ph.caption}
                onChangeUrl={(url) =>
                  onUpdatePayload({
                    mediaGalleryImages: photos.map((p) => (p.id === ph.id ? { ...p, url } : p)),
                  })
                }
                className="w-full h-full flex items-center justify-center"
                placeholder={
                  <div className="w-full h-full flex flex-col items-center justify-center text-white/45 text-[10px]">
                    <ImageIcon className="w-5 h-5 mb-1" />
                    <span>0{idx + 1}</span>
                  </div>
                }
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent px-1.5 py-1 text-white text-[9.5px] font-medium truncate">
                <LiveText
                  value={ph.caption}
                  onCommit={(val) =>
                    onUpdatePayload({
                      mediaGalleryImages: photos.map((p) => (p.id === ph.id ? { ...p, caption: val } : p)),
                    })
                  }
                />
              </div>
              {idx === 0 && (
                <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-sky-500 text-white flex items-center justify-center pointer-events-none">
                  <Check className="w-2.5 h-2.5" />
                </span>
              )}
            </div>
          ))}
        </div>
        {style.showBottomPanel && <SafeAreaHomeBar isDark={isDark} />}
      </div>
    );
  }

  // 5. CAMERA VIEWFINDER
  if (normalizedSkin === 'media-camera') {
    const mode = payload.mediaCameraMode || 'PHOTO';
    const zoom = payload.mediaCameraZoom || '1x';
    return (
      <div className="w-full h-[575px] bg-black text-white flex flex-col justify-between select-none">
        {style.showStatusBar && <IosStatusBar time={style.statusBarTime} isDark style={style} />}
        <div className="px-5 py-2 flex items-center justify-between text-xs">
          <button
            type="button"
            data-stop-canvas-drag="true"
            onClick={() => onUpdatePayload({ mediaCameraFlash: !payload.mediaCameraFlash })}
            className="cursor-pointer"
          >
            <Zap className={`w-4 h-4 ${payload.mediaCameraFlash ? 'text-amber-400' : 'text-white/75'}`} />
          </button>
          <span className="px-2 py-0.5 rounded bg-white/10 text-[10px] font-bold tracking-wider">
            <LiveUiLabel labelKey="cam_quality" fallback="RAW · 4K" />
          </span>
          <MoreHorizontal className="w-4 h-4 text-white/80" />
        </div>

        {/* Viewfinder */}
        <div className="relative flex-1 mx-2 rounded-2xl overflow-hidden bg-zinc-900">
          <EditableImage
            componentId="cam-viewfinder"
            src={payload.storyMediaUrl || payload.mediaAlbumArt}
            alt="Viewfinder"
            onChangeUrl={(url) => onUpdatePayload({ storyMediaUrl: url })}
            className="w-full h-full"
          />
          {/* Rule of thirds grid */}
          <div className="absolute inset-0 pointer-events-none grid grid-cols-3 grid-rows-3">
            {Array.from({ length: 9 }).map((_, idx) => (
              <div key={idx} className="border border-white/10" />
            ))}
          </div>
          {/* Yellow Focus Reticle */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-16 h-16 border border-amber-400/90 pointer-events-none" />
          {/* Zoom selector */}
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/55 backdrop-blur-md text-[10.5px] font-bold">
            {['0.5', '1x', '2x', '3x'].map((z) => (
              <span
                key={z}
                data-stop-canvas-drag="true"
                onClick={() => onUpdatePayload({ mediaCameraZoom: z })}
                className={`px-1.5 py-0.5 rounded-full cursor-pointer ${
                  zoom === z ? 'bg-amber-400 text-black' : 'text-white/80'
                }`}
              >
                {z}
              </span>
            ))}
          </div>
        </div>

        {/* Mode Dial & Shutter */}
        <div className="py-3 space-y-3 px-5">
          <div className="flex items-center justify-center gap-4 text-[10.5px] font-extrabold tracking-widest">
            {(['CINEMATIC', 'VIDEO', 'PHOTO', 'PORTRAIT', 'PANO'] as const).map((m) => (
              <span
                key={m}
                data-stop-canvas-drag="true"
                onClick={() => onUpdatePayload({ mediaCameraMode: m })}
                className={`cursor-pointer ${mode === m ? 'text-amber-400' : 'text-white/55'}`}
              >
                {m}
              </span>
            ))}
          </div>
          <div className="flex items-center justify-between">
            <EditableImage
              componentId="cam-thumb"
              src={payload.mediaAlbumArt}
              alt="Last"
              onChangeUrl={(url) => onUpdatePayload({ mediaAlbumArt: url })}
              className="w-11 h-11 rounded-xl overflow-hidden bg-zinc-800 border border-white/20"
            />
            <div className="w-[68px] h-[68px] rounded-full border-4 border-white p-1 flex items-center justify-center">
              <div className={`w-full h-full rounded-full ${mode === 'VIDEO' ? 'bg-rose-500' : 'bg-white'}`} />
            </div>
            <div className="w-11 h-11 rounded-full bg-zinc-900 flex items-center justify-center">
              <RefreshCw className="w-5 h-5" />
            </div>
          </div>
        </div>
        {style.showBottomPanel && <SafeAreaHomeBar isDark />}
      </div>
    );
  }

  // 6. VIDEO PLAYER (media-video / legacy youtube)
  if (normalizedSkin === 'media-video') {
    return (
      <div className={`w-full select-none ${isDark ? 'bg-[#0F0F0F] text-white' : 'bg-white text-slate-900'}`}>
        {style.showStatusBar && <IosStatusBar time={style.statusBarTime} isDark={isDark} style={style} />}
        <div className="relative h-56 bg-black flex items-center justify-center">
          <EditableImage
            componentId="mv-video-thumb"
            src={payload.mediaAlbumArt}
            alt="Video"
            onChangeUrl={(url) => onUpdatePayload({ mediaAlbumArt: url })}
            className="w-full h-full flex items-center justify-center"
            imgClassName="w-full h-full object-cover opacity-85"
            placeholder={<Film className="w-12 h-12 text-white/35" />}
          />
          <div className="w-12 h-12 rounded-full bg-black/65 text-white flex items-center justify-center absolute pointer-events-none">
            <Play className="w-5 h-5 fill-white ml-0.5" />
          </div>
          <div className="absolute bottom-2 inset-x-3 space-y-1">
            <div className="h-1 rounded-full bg-white/30 overflow-hidden">
              <div className="h-full bg-[#FF0000]" style={{ width: `${payload.mediaProgress ?? 46}%` }} />
            </div>
            <div className="flex justify-between text-[10px] font-mono-nums text-white/90">
              <LiveText value={payload.mediaElapsed || '2:14'} onCommit={(val) => onUpdatePayload({ mediaElapsed: val })} />
              <LiveText value={payload.mediaDuration || '8:45'} onCommit={(val) => onUpdatePayload({ mediaDuration: val })} />
            </div>
          </div>
        </div>

        <div className="p-4 space-y-3">
          <div>
            <h3 className="text-[15.5px] font-bold leading-snug">
              <LiveText componentId="vid-title" value={payload.mediaTrackTitle || 'Late Night Drive (Official Video)'} onCommit={(val) => onUpdatePayload({ mediaTrackTitle: val })} />
            </h3>
            <div className="text-[12px] opacity-65 mt-1 flex items-center gap-1.5">
              <LiveText value={payload.mediaViews || '128K views'} onCommit={(val) => onUpdatePayload({ mediaViews: val })} />
              <span>·</span>
              <LiveText value={payload.mediaSubtitle || '2 days ago'} onCommit={(val) => onUpdatePayload({ mediaSubtitle: val })} />
            </div>
          </div>

          <div className="flex items-center justify-between pt-1">
            <div className="flex items-center gap-2.5">
              <AvatarCircle character={creator} size={34} />
              <div>
                <div className="text-[13px] font-bold">
                  <LiveText value={payload.mediaArtist || creator?.name || 'Channel'} onCommit={(val) => onUpdatePayload({ mediaArtist: val })} />
                </div>
                <div className="text-[11px] opacity-60">
                  <LiveText value={payload.followersCount || '84.2K'} onCommit={(val) => onUpdatePayload({ followersCount: val })} />{' '}
                  <LiveUiLabel labelKey="yt_subscribers" fallback="subscribers" />
                </div>
              </div>
            </div>
            <span className={`px-3.5 py-1.5 rounded-full text-[12px] font-bold ${isDark ? 'bg-white text-black' : 'bg-black text-white'}`}>
              <LiveUiLabel labelKey="yt_subscribe" fallback="Subscribe" />
            </span>
          </div>

          <div className="flex items-center gap-2 text-[12px]">
            <span className={`px-3 py-1.5 rounded-full flex items-center gap-1.5 font-semibold ${isDark ? 'bg-white/10' : 'bg-slate-100'}`}>
              <ThumbsUp className="w-3.5 h-3.5" />
              <LiveText value={payload.mediaLikes || '14K'} onCommit={(val) => onUpdatePayload({ mediaLikes: val })} />
            </span>
            <span className={`px-3 py-1.5 rounded-full flex items-center gap-1.5 font-semibold ${isDark ? 'bg-white/10' : 'bg-slate-100'}`}>
              <Forward className="w-3.5 h-3.5" /> <LiveUiLabel labelKey="yt_share" fallback="Share" />
            </span>
          </div>
        </div>
        {style.showBottomPanel && <SafeAreaHomeBar isDark={isDark} />}
      </div>
    );
  }

  // 7. REEL VIEWER
  if (normalizedSkin === 'media-reel') {
    return (
      <div className="w-full h-[585px] relative bg-black text-white flex flex-col justify-between overflow-hidden select-none">
        <EditableImage
          componentId="mr-bg"
          src={payload.mediaAlbumArt || payload.storyMediaUrl}
          alt="Reel"
          onChangeUrl={(url) => onUpdatePayload({ mediaAlbumArt: url })}
          className="absolute inset-0 w-full h-full"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-black/45 pointer-events-none" />

        <div className="relative z-10 px-4 pt-2.5 flex items-center justify-between">
          <div className="flex items-center gap-2 font-extrabold text-[17px]">
            <ArrowLeft className="w-5 h-5" />
            <LiveUiLabel labelKey="reels_title" fallback="Reels" />
          </div>
          <Camera className="w-5 h-5" />
        </div>

        <div className="relative z-10 px-4 pb-3 flex items-end justify-between gap-3 mt-auto">
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex items-center gap-2">
              <AvatarCircle character={creator} size={32} />
              <span className="font-bold text-[13.5px] truncate">
                <LiveText value={payload.mediaArtist || creator?.username || 'creator'} onCommit={(val) => onUpdatePayload({ mediaArtist: val })} />
              </span>
              <span className="px-2.5 py-0.5 rounded-lg border border-white/60 text-[11px] font-semibold">
                <LiveUiLabel labelKey="reel_follow" fallback="Follow" />
              </span>
            </div>
            <p className="text-[13px] leading-snug">
              <LiveText value={payload.storyCaption || payload.mediaTrackTitle || 'midnight reel clip'} onCommit={(val) => onUpdatePayload({ storyCaption: val })} multiline />
            </p>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/50 backdrop-blur-md text-[11px] font-medium">
              <Music2 className="w-3 h-3" />
              <LiveText value={payload.mediaTrackTitle || 'Original Audio'} onCommit={(val) => onUpdatePayload({ mediaTrackTitle: val })} />
            </div>
          </div>

          <div className="flex flex-col items-center gap-4 shrink-0 text-[11px] font-semibold">
            <div className="flex flex-col items-center">
              <Heart className="w-6 h-6" />
              <LiveText value={payload.mediaReelLikes || '42.1K'} onCommit={(val) => onUpdatePayload({ mediaReelLikes: val })} />
            </div>
            <div className="flex flex-col items-center">
              <MessageCircle className="w-6 h-6" />
              <LiveText value={payload.mediaReelComments || '318'} onCommit={(val) => onUpdatePayload({ mediaReelComments: val })} />
            </div>
            <div className="flex flex-col items-center">
              <Send className="w-6 h-6" />
              <LiveText value={payload.mediaReelShares || '1.2K'} onCommit={(val) => onUpdatePayload({ mediaReelShares: val })} />
            </div>
            <MoreHorizontal className="w-5 h-5" />
          </div>
        </div>
        {style.showBottomPanel && <SafeAreaHomeBar isDark />}
      </div>
    );
  }

  // 8. LIVE STREAM
  if (normalizedSkin === 'media-live') {
    const liveChat = payload.mediaLiveChat || [
      { id: 'lc1', user: characters[1]?.name || 'mina', text: 'AUDIO SOUNDS SO CLEAN TONIGHT' },
      { id: 'lc2', user: characters[2]?.name || 'kai', text: 'wait play that demo again!!' },
      { id: 'lc3', user: characters[0]?.name || 'hana', text: 'welcome everyone tuning in <3' },
    ];
    return (
      <div className="w-full bg-[#0E0E10] text-white select-none overflow-hidden">
        {style.showStatusBar && <IosStatusBar time={style.statusBarTime} isDark style={style} />}
        <div className="relative h-56 bg-gradient-to-br from-purple-900/50 via-slate-900 to-black flex flex-col justify-between p-3">
          <EditableImage
            componentId="ml-bg"
            src={payload.mediaAlbumArt}
            alt="Stream"
            onChangeUrl={(url) => onUpdatePayload({ mediaAlbumArt: url })}
            className="absolute inset-0 w-full h-full"
            imgClassName="w-full h-full object-cover opacity-80"
          />
          <div className="relative z-10 flex items-center justify-between">
            <span className="px-2 py-0.5 rounded bg-[#EB0400] text-[10.5px] font-extrabold uppercase flex items-center gap-1">
              <Radio className="w-3 h-3" /> <LiveUiLabel labelKey="live_badge" fallback="LIVE" />
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-black/60 text-[11px] font-bold flex items-center gap-1 tabular-nums">
              <Eye className="w-3.5 h-3.5 text-rose-400" />
              <LiveText value={payload.liveViewerCount || '3.4K'} onCommit={(val) => onUpdatePayload({ liveViewerCount: val })} />
            </span>
          </div>
          <div className="relative z-10 flex items-center gap-2 bg-black/60 backdrop-blur-md rounded-xl p-2">
            <AvatarCircle character={creator} size={30} />
            <div className="min-w-0 flex-1">
              <div className="text-[12.5px] font-bold truncate">
                <LiveText value={payload.mediaTrackTitle || 'Late Night Studio Session'} onCommit={(val) => onUpdatePayload({ mediaTrackTitle: val })} />
              </div>
              <div className="text-[10.5px] text-purple-300 truncate">
                <LiveText value={payload.mediaArtist || creator?.name || 'Streamer'} onCommit={(val) => onUpdatePayload({ mediaArtist: val })} />
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-lg bg-[#9146FF] text-[11px] font-bold">
              <LiveUiLabel labelKey="live_sub" fallback="Subscribe" />
            </span>
          </div>
        </div>

        <div className="p-3 space-y-2.5">
          <div className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
            <LiveUiLabel labelKey="stream_chat_hdr" fallback="Stream Chat" />
          </div>
          <div className="space-y-1.5">
            {liveChat.map((chat) => (
              <div key={chat.id} className="text-[12.5px] leading-snug">
                <span className="font-bold text-purple-300 mr-1.5">
                  <LiveText
                    value={chat.user}
                    onCommit={(val) =>
                      onUpdatePayload({
                        mediaLiveChat: liveChat.map((c) => (c.id === chat.id ? { ...c, user: val } : c)),
                      })
                    }
                  />:
                </span>
                <LiveText
                  value={chat.text}
                  onCommit={(val) =>
                    onUpdatePayload({
                      mediaLiveChat: liveChat.map((c) => (c.id === chat.id ? { ...c, text: val } : c)),
                    })
                  }
                />
              </div>
            ))}
          </div>
          <div className="pt-1 flex items-center gap-2">
            <div className="flex-1 rounded-lg bg-white/10 px-3 py-2 text-[12px] text-white/60">
              <LiveText
                value={style.unsentDraft || 'Send a message'}
                onCommit={(val) => onUpdateStyle({ unsentDraft: val })}
              />
            </div>
            <div className="px-3 py-2 rounded-lg bg-[#9146FF] text-[12px] font-bold">
              <LiveUiLabel labelKey="live_chat_btn" fallback="Chat" />
            </div>
          </div>
        </div>
        {style.showBottomPanel && <SafeAreaHomeBar isDark />}
      </div>
    );
  }

  // 9. ALBUM VIEWER
  const tracks = payload.mediaTracks || [
    { id: 't1', num: '1', title: 'About You', duration: '3:14', plays: '142M' },
    { id: 't2', num: '2', title: 'City Rain Interlude', duration: '2:08', plays: '48M' },
    { id: 't3', num: '3', title: 'Paper Plane', duration: '3:51', plays: '89M' },
    { id: 't4', num: '4', title: 'Last Train Home', duration: '4:12', plays: '64M' },
  ];
  return (
    <div className={`w-full select-none ${isDark ? 'bg-gradient-to-b from-[#3A1B32] via-[#141417] to-black text-white' : 'bg-white text-slate-900'}`}>
      {style.showStatusBar && <IosStatusBar time={style.statusBarTime} isDark={isDark} style={style} />}
      <div className="p-4 space-y-4">
        <div className="flex items-center gap-3.5">
          <EditableImage
            componentId="ma-art"
            src={payload.mediaAlbumArt}
            alt="Album"
            onChangeUrl={(url) => onUpdatePayload({ mediaAlbumArt: url })}
            className="w-24 h-24 rounded-2xl overflow-hidden bg-gradient-to-br from-pink-500 to-indigo-700 shrink-0 shadow-xl flex items-center justify-center"
            placeholder={<TikTokNoteSvg className="w-10 h-10 text-white" />}
          />
          <div className="min-w-0 flex-1 space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-widest opacity-65">
              <LiveUiLabel labelKey="album_tag" fallback="Album" />
            </span>
            <h3 className="text-[18px] font-extrabold leading-tight truncate">
              <LiveText value={payload.mediaTrackTitle || 'Being Funny in a Foreign Language'} onCommit={(val) => onUpdatePayload({ mediaTrackTitle: val })} />
            </h3>
            <div className="text-[12.5px] font-semibold opacity-80 truncate">
              <LiveText value={payload.mediaArtist || 'The 1975'} onCommit={(val) => onUpdatePayload({ mediaArtist: val })} />
            </div>
            <div className="text-[11px] opacity-60">
              <LiveText value={payload.mediaSubtitle || '2026 · 11 tracks · 42m'} onCommit={(val) => onUpdatePayload({ mediaSubtitle: val })} />
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="flex-1 py-2 rounded-full bg-pink-500 text-white font-bold text-[13px] flex items-center justify-center gap-1.5">
            <Play className="w-4 h-4 fill-white" /> <LiveUiLabel labelKey="album_play" fallback="Play" />
          </div>
          <div className="flex-1 py-2 rounded-full bg-current/10 font-bold text-[13px] flex items-center justify-center gap-1.5">
            <Shuffle className="w-4 h-4" /> <LiveUiLabel labelKey="album_shuffle" fallback="Shuffle" />
          </div>
        </div>

        <div className="divide-y divide-current/10">
          {tracks.map((tr) => (
            <div key={tr.id} className="py-2.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-3 min-w-0">
                <LiveText
                  value={tr.num}
                  onCommit={(val) =>
                    onUpdatePayload({
                      mediaTracks: tracks.map((t) => (t.id === tr.id ? { ...t, num: val } : t)),
                    })
                  }
                  className="text-[12px] font-mono-nums opacity-55 w-4 text-center"
                />
                <div className="min-w-0">
                  <div className="text-[13.5px] font-semibold truncate">
                    <LiveText
                      value={tr.title}
                      onCommit={(val) =>
                        onUpdatePayload({
                          mediaTracks: tracks.map((t) => (t.id === tr.id ? { ...t, title: val } : t)),
                        })
                      }
                    />
                  </div>
                  {tr.plays && (
                    <div className="text-[10.5px] opacity-55">
                      <LiveText
                        value={tr.plays}
                        onCommit={(val) =>
                          onUpdatePayload({
                            mediaTracks: tracks.map((t) => (t.id === tr.id ? { ...t, plays: val } : t)),
                          })
                        }
                      />
                    </div>
                  )}
                </div>
              </div>
              <LiveText
                value={tr.duration}
                onCommit={(val) =>
                  onUpdatePayload({
                    mediaTracks: tracks.map((t) => (t.id === tr.id ? { ...t, duration: val } : t)),
                  })
                }
                className="text-[11.5px] font-mono-nums opacity-65 shrink-0"
              />
            </div>
          ))}
        </div>
      </div>
      {style.showBottomPanel && <SafeAreaHomeBar isDark={isDark} />}
    </div>
  );
}
