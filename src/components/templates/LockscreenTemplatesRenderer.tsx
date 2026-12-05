import React from 'react';
import {
  AlarmClock,
  BatteryCharging,
  Bell,
  Bluetooth,
  Camera,
  Check,
  Delete,
  Flashlight,
  Globe,
  Headphones,
  Lock,
  MessageSquare,
  Moon,
  Pause,
  Phone,
  PhoneOff,
  Play,
  SkipBack,
  SkipForward,
  Speaker,
  Sun,
  Timer,
  Volume2,
  Wifi,
  X,
} from 'lucide-react';
import { Character, Panel } from '../../types/studio';
import { AndroidStatusBar, AvatarCircle, IosStatusBar, SafeAreaHomeBar } from './sharedPrimitives';
import { EditableComponent, EditableImage, LiveText, LiveUiLabel, useLiveEdit } from './LiveEditContext';

export function LockscreenTemplatesRenderer({
  panel,
  characters,
}: {
  panel: Panel;
  characters: Character[];
}) {
  const { payload, style, skin } = panel;
  const { onUpdatePayload, onUpdateStyle, onUpdateCharacter, editable } = useLiveEdit();
  const caller = characters.find((c) => c.id === payload.callCharacterId) || characters[0];
  const battery = style.statusBarBatteryPercent ?? payload.batteryPercent ?? 86;

  const wallpaperBg = style.wallpaperUrl
    ? `url(${style.wallpaperUrl}) center/cover`
    : skin.startsWith('android-')
      ? 'linear-gradient(160deg, #111927 0%, #1B2838 55%, #0B111C 100%)'
      : 'linear-gradient(160deg, #0B132B 0%, #1C2541 55%, #0F172A 100%)';

  const commitNotif = (id: string, patch: Partial<(typeof payload.notifications)[number]>) => {
    onUpdatePayload({
      notifications: payload.notifications.map((it) => (it.id === id ? { ...it, ...patch } : it)),
    });
  };

  // ==================== iOS LOCKSCREEN SUITE ====================

  if (skin === 'control-center') {
    return (
      <div className="w-full bg-slate-950/95 text-white p-5 space-y-3 select-none">
        {style.showStatusBar && (
          <div className="-mx-5 -mt-5">
            <IosStatusBar time={style.statusBarTime} isDark style={style} />
          </div>
        )}
        <div className="grid grid-cols-2 gap-3">
          <EditableComponent componentId="cc-conn" label="Connectivity Tile" className="rounded-2xl bg-white/10 p-3.5 grid grid-cols-2 gap-2.5">
            <div className="w-10 h-10 rounded-full bg-sky-500 flex items-center justify-center"><Wifi className="w-5 h-5" /></div>
            <div className="w-10 h-10 rounded-full bg-emerald-500 flex items-center justify-center"><Globe className="w-5 h-5" /></div>
            <div className="w-10 h-10 rounded-full bg-indigo-500 flex items-center justify-center"><Bluetooth className="w-5 h-5" /></div>
            <div className="w-10 h-10 rounded-full bg-white/15 flex items-center justify-center text-[11px] font-bold">
              <LiveText value={payload.focusName || 'DND'} onCommit={(val) => onUpdatePayload({ focusName: val })} />
            </div>
          </EditableComponent>
          <EditableComponent componentId="cc-media" label="Media Tile" className="rounded-2xl bg-white/10 p-3.5 flex flex-col justify-between">
            <LiveText value={payload.mediaTrackTitle || 'About You'} onCommit={(val) => onUpdatePayload({ mediaTrackTitle: val })} className="text-[12px] font-semibold truncate" />
            <LiveText value={payload.mediaArtist || 'The 1975'} onCommit={(val) => onUpdatePayload({ mediaArtist: val })} className="text-[11px] text-slate-300 truncate" />
            <div className="flex items-center justify-around pt-1">
              <SkipBack className="w-4 h-4" />
              <Play className="w-5 h-5 fill-white" />
              <SkipForward className="w-4 h-4" />
            </div>
          </EditableComponent>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-white/10 p-3 flex items-center gap-2">
            <Sun className="w-5 h-5 text-amber-300 shrink-0" />
            <div className="h-2 flex-1 rounded-full bg-white/20 overflow-hidden"><div className="h-full w-3/4 bg-white" /></div>
          </div>
          <div className="rounded-2xl bg-white/10 p-3 flex items-center gap-2">
            <Volume2 className="w-5 h-5 text-sky-300 shrink-0" />
            <div className="h-2 flex-1 rounded-full bg-white/20 overflow-hidden"><div className="h-full w-1/2 bg-white" /></div>
          </div>
        </div>
        {style.showBottomPanel && <SafeAreaHomeBar isDark />}
      </div>
    );
  }

  if (skin === 'ios-notifications') {
    return (
      <div className="w-full min-h-[560px] text-white flex flex-col justify-between p-4 select-none" style={{ background: wallpaperBg }}>
        <div>
          {style.showStatusBar && <div className="-mx-4 -mt-4"><IosStatusBar time={style.statusBarTime} isDark style={style} /></div>}
          <div className="flex items-center justify-between pt-3 pb-4">
            <div>
              <div className="text-[12px] opacity-80"><LiveText value={payload.lockDate || 'Friday, August 21'} onCommit={(val) => onUpdatePayload({ lockDate: val })} /></div>
              <div className="text-[28px] font-bold leading-none tabular-nums"><LiveText value={payload.lockTime || '2:14'} onCommit={(val) => onUpdatePayload({ lockTime: val })} /></div>
            </div>
            <span className="px-3 py-1 rounded-full bg-white/15 backdrop-blur-md text-[11px] font-semibold flex items-center gap-1">
              <X className="w-3 h-3" />
              <LiveUiLabel labelKey="ls-clear" fallback="Clear" />
            </span>
          </div>

          <div className="text-[14px] font-bold mb-2.5 flex items-center justify-between">
            <LiveUiLabel labelKey="ls-nc-title" fallback="Notification Center" />
            <LiveUiLabel labelKey="ls-nc-count" fallback={`${payload.notifications.length} alerts`} className="text-[11px] opacity-70" />
          </div>

          <div className="space-y-2.5">
            {payload.notifications.map((n) => (
              <div key={n.id} className="rounded-[20px] bg-slate-900/65 backdrop-blur-xl border border-white/15 px-3.5 py-3 shadow-lg">
                <div className="flex items-center justify-between text-[11px] text-slate-300 mb-0.5">
                  <span className="font-semibold flex items-center gap-1.5">
                    <Bell className="w-3 h-3 text-sky-400" />
                    <LiveText value={n.app} onCommit={(val) => commitNotif(n.id, { app: val })} />
                  </span>
                  <LiveText value={n.time} onCommit={(val) => commitNotif(n.id, { time: val })} />
                </div>
                <div className="text-[13.5px] font-semibold">
                  <LiveText value={n.title} onCommit={(val) => commitNotif(n.id, { title: val })} />
                </div>
                <div className="text-[12.5px] text-slate-200">
                  <LiveText value={n.body} onCommit={(val) => commitNotif(n.id, { body: val })} />
                </div>
              </div>
            ))}
          </div>
        </div>
        {style.showBottomPanel && <SafeAreaHomeBar isDark />}
      </div>
    );
  }

  if (skin === 'ios-media') {
    return (
      <div className="w-full min-h-[560px] text-white flex flex-col justify-between p-5 select-none" style={{ background: wallpaperBg }}>
        <div>
          {style.showStatusBar && <div className="-mx-5 -mt-5"><IosStatusBar time={style.statusBarTime} isDark style={style} /></div>}
          <div className="text-center mt-2">
            <div className="text-[13px] opacity-80"><LiveText value={payload.lockDate || 'Friday, August 21'} onCommit={(val) => onUpdatePayload({ lockDate: val })} /></div>
            <div className="text-[48px] font-bold leading-none tabular-nums mt-0.5"><LiveText value={payload.lockTime || '2:14'} onCommit={(val) => onUpdatePayload({ lockTime: val })} /></div>
          </div>

          <EditableComponent componentId="ios-ls-album" label="Expanded Cover" className="my-5 aspect-square w-[78%] mx-auto rounded-2xl overflow-hidden shadow-2xl border border-white/15 bg-slate-900">
            <EditableImage
              componentId="ios-ls-album-img"
              src={payload.mediaAlbumArt}
              alt="Cover"
              onChangeUrl={(url) => onUpdatePayload({ mediaAlbumArt: url })}
              className="w-full h-full bg-gradient-to-br from-rose-500/40 to-indigo-700/60"
              imgClassName="w-full h-full object-cover"
              placeholder="Upload cover art"
            />
          </EditableComponent>
        </div>

        <div className="rounded-[24px] bg-black/45 backdrop-blur-xl border border-white/15 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="min-w-0">
              <div className="text-[15px] font-bold truncate"><LiveText value={payload.mediaTrackTitle || 'About You'} onCommit={(val) => onUpdatePayload({ mediaTrackTitle: val })} /></div>
              <div className="text-[12.5px] text-white/70 truncate"><LiveText value={payload.mediaArtist || 'The 1975'} onCommit={(val) => onUpdatePayload({ mediaArtist: val })} /></div>
            </div>
            <span className="px-2 py-1 rounded-full bg-white/15 text-[10px] font-bold">
              <LiveText value={payload.mediaDeviceOutput || 'AirPods'} onCommit={(val) => onUpdatePayload({ mediaDeviceOutput: val })} />
            </span>
          </div>
          <div className="space-y-1">
            <div className="h-1.5 rounded-full bg-white/25 overflow-hidden"><div className="h-full bg-white rounded-full" style={{ width: `${payload.mediaProgress ?? 50}%` }} /></div>
            <div className="flex justify-between text-[10px] font-mono-nums text-white/65">
              <LiveText value={payload.mediaElapsed || '1:28'} onCommit={(val) => onUpdatePayload({ mediaElapsed: val })} />
              <LiveText value={payload.mediaDuration || '3:14'} onCommit={(val) => onUpdatePayload({ mediaDuration: val })} />
            </div>
          </div>
          <div className="flex items-center justify-around pt-1">
            <SkipBack className="w-5 h-5 fill-white" />
            <Pause className="w-7 h-7 fill-white" />
            <SkipForward className="w-5 h-5 fill-white" />
          </div>
        </div>
        {style.showBottomPanel && <SafeAreaHomeBar isDark />}
      </div>
    );
  }

  if (skin === 'ios-live-activities') {
    const activities = payload.liveActivities || [
      { id: 'la1', app: 'Transit', title: 'Midnight Express · Platform 3', subtitle: 'Arriving in 4 min', progress: 72, badge: 'ON TIME' },
      { id: 'la2', app: 'Timer', title: 'Rooftop Meet', subtitle: '14:20 remaining', progress: 45, badge: 'ACTIVE' },
    ];
    return (
      <div className="w-full min-h-[560px] text-white flex flex-col justify-between p-4 select-none" style={{ background: wallpaperBg }}>
        <div>
          {style.showStatusBar && <div className="-mx-4 -mt-4"><IosStatusBar time={style.statusBarTime} isDark style={style} /></div>}
          {/* Expanded Dynamic Island */}
          <div className="mx-auto mt-1 w-[86%] rounded-[24px] bg-black border border-white/15 px-3.5 py-2 flex items-center justify-between shadow-2xl">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
              <LiveUiLabel labelKey="ls-live-act" fallback="Live Activity" className="text-[11.5px] font-bold" />
            </div>
            <LiveUiLabel labelKey="ls-live-active" fallback="Active" className="text-[11px] font-mono-nums text-emerald-300" />
          </div>

          <div className="text-center mt-4 mb-5">
            <div className="text-[13px] opacity-80"><LiveText value={payload.lockDate || 'Friday, August 21'} onCommit={(val) => onUpdatePayload({ lockDate: val })} /></div>
            <div className="text-[56px] font-bold leading-none tabular-nums"><LiveText value={payload.lockTime || '2:14'} onCommit={(val) => onUpdatePayload({ lockTime: val })} /></div>
          </div>

          <div className="space-y-3">
            {activities.map((act) => (
              <div key={act.id} className="rounded-[24px] bg-black/75 backdrop-blur-xl border border-white/15 p-3.5 space-y-2.5 shadow-xl">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                    <LiveText value={act.app} onCommit={(val) => onUpdatePayload({ liveActivities: activities.map((a) => a.id === act.id ? { ...a, app: val } : a) })} />
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-extrabold">
                    <LiveText value={act.badge} onCommit={(val) => onUpdatePayload({ liveActivities: activities.map((a) => a.id === act.id ? { ...a, badge: val } : a) })} />
                  </span>
                </div>
                <div>
                  <div className="text-[14px] font-bold"><LiveText value={act.title} onCommit={(val) => onUpdatePayload({ liveActivities: activities.map((a) => a.id === act.id ? { ...a, title: val } : a) })} /></div>
                  <div className="text-[12px] text-white/75"><LiveText value={act.subtitle} onCommit={(val) => onUpdatePayload({ liveActivities: activities.map((a) => a.id === act.id ? { ...a, subtitle: val } : a) })} /></div>
                </div>
                <div className="h-1.5 rounded-full bg-white/15 overflow-hidden">
                  <div className="h-full bg-emerald-400 rounded-full" style={{ width: `${act.progress}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
        {style.showBottomPanel && <SafeAreaHomeBar isDark />}
      </div>
    );
  }

  if (skin === 'ios-charging') {
    const deg = Math.round((battery / 100) * 360);
    return (
      <div className="w-full min-h-[560px] bg-black text-white flex flex-col justify-between p-5 select-none">
        {style.showStatusBar && <div className="-mx-5 -mt-5"><IosStatusBar time={style.statusBarTime} isDark style={style} /></div>}
        <div className="text-center pt-4">
          <div className="text-[14px] text-white/65"><LiveText value={payload.lockDate || 'Friday, August 21'} onCommit={(val) => onUpdatePayload({ lockDate: val })} /></div>
          <div className="text-[54px] font-bold leading-none tabular-nums mt-1"><LiveText value={payload.lockTime || '2:14'} onCommit={(val) => onUpdatePayload({ lockTime: val })} /></div>
        </div>

        <div className="my-auto flex flex-col items-center">
          <div
            className="w-44 h-44 rounded-full p-2.5 flex items-center justify-center shadow-[0_0_45px_rgba(52,199,89,0.28)]"
            style={{ background: `conic-gradient(#34C759 ${deg}deg, rgba(255,255,255,0.12) ${deg}deg)` }}
          >
            <div className="w-full h-full rounded-full bg-black flex flex-col items-center justify-center">
              <BatteryCharging className="w-7 h-7 text-[#34C759] mb-1" />
              <div className="text-[32px] font-extrabold tabular-nums">
                <LiveText
                  value={`${battery}%`}
                  onCommit={(val) => {
                    const num = parseInt(val.replace(/[^\d]/g, ''), 10);
                    if (Number.isFinite(num)) onUpdateStyle({ statusBarBatteryPercent: Math.min(100, Math.max(0, num)) });
                  }}
                />
              </div>
              <span className="text-[11px] text-[#34C759] font-semibold">
                <LiveText value={payload.chargingWattage || 'MagSafe · 15W'} onCommit={(val) => onUpdatePayload({ chargingWattage: val })} />
              </span>
            </div>
          </div>
          <div className="mt-4 text-[12px] text-white/70">
            <LiveText value={payload.chargingEta || 'Charged to 100% by 3:05 AM'} onCommit={(val) => onUpdatePayload({ chargingEta: val })} />
          </div>
        </div>
        {style.showBottomPanel && <SafeAreaHomeBar isDark />}
      </div>
    );
  }

  if (skin === 'ios-incoming-call') {
    return (
      <div className="w-full min-h-[560px] text-white flex flex-col justify-between p-6 relative overflow-hidden select-none" style={{ background: 'linear-gradient(160deg, #1E293B 0%, #0F172A 60%, #020617 100%)' }}>
        {(caller?.coverUrl || editable) && (
          <div className="absolute inset-0">
            <EditableImage
              componentId="ios-call-poster"
              src={caller?.coverUrl}
              alt="Poster"
              onChangeUrl={(url) => caller && onUpdateCharacter(caller.id, { coverUrl: url })}
              className="w-full h-full"
              imgClassName="w-full h-full object-cover opacity-35 blur-md"
              placeholder=""
            />
          </div>
        )}
        <div className="relative z-10 text-center mt-4 space-y-2">
          <div className="text-[12.5px] text-white/70">
            <LiveText value={payload.carrierName || 'iPhone · mobile'} onCommit={(val) => onUpdatePayload({ carrierName: val })} />
          </div>
          <h2 className="text-[30px] font-bold tracking-tight">
            <LiveText
              value={caller?.displayName || caller?.name || 'Caller'}
              onCommit={(val) => caller && onUpdateCharacter(caller.id, { displayName: val })}
            />
          </h2>
          <div className="flex justify-center pt-3">
            <AvatarCircle character={caller} size={96} className="ring-4 ring-white/20" />
          </div>
        </div>

        <div className="relative z-10 space-y-6 pb-2">
          <div className="flex items-center justify-around text-[11px] text-white/80">
            <div className="flex flex-col items-center gap-1"><AlarmClock className="w-5 h-5" /><LiveUiLabel labelKey="call-remind" fallback="Remind Me" /></div>
            <div className="flex flex-col items-center gap-1"><MessageSquare className="w-5 h-5" /><LiveUiLabel labelKey="call-message" fallback="Message" /></div>
          </div>
          <div className="flex items-center justify-around">
            <div className="flex flex-col items-center gap-1.5">
              <div className="w-16 h-16 rounded-full bg-[#FF3B30] flex items-center justify-center shadow-lg"><PhoneOff className="w-6 h-6" /></div>
              <LiveUiLabel labelKey="call-decline" fallback="Decline" className="text-[12px]" />
            </div>
            <div className="flex flex-col items-center gap-1.5">
              <div className="w-16 h-16 rounded-full bg-[#30D158] flex items-center justify-center shadow-lg"><Phone className="w-6 h-6" /></div>
              <LiveUiLabel labelKey="call-accept" fallback="Accept" className="text-[12px]" />
            </div>
          </div>
          {style.showBottomPanel && <SafeAreaHomeBar isDark />}
        </div>
      </div>
    );
  }

  if (skin === 'ios-alarm') {
    return (
      <div className="w-full min-h-[560px] bg-black text-white flex flex-col justify-between p-6 select-none">
        {style.showStatusBar && <div className="-mx-6 -mt-6"><IosStatusBar time={style.statusBarTime} isDark style={style} /></div>}
        <div className="text-center mt-8 space-y-2">
          <div className="flex items-center justify-center gap-1.5 text-[14px] text-[#FF9F0A] font-semibold">
            <AlarmClock className="w-4 h-4" />
            <LiveUiLabel labelKey="ls-alarm-head" fallback="Alarm" />
          </div>
          <div className="text-[64px] font-bold leading-none tabular-nums">
            <LiveText value={payload.lockTime || '6:30'} onCommit={(val) => onUpdatePayload({ lockTime: val })} />
          </div>
          <div className="text-[18px] text-white/85 font-medium">
            <LiveText value={payload.alarmLabel || 'Morning Lecture'} onCommit={(val) => onUpdatePayload({ alarmLabel: val })} />
          </div>
        </div>
        <div className="space-y-4 pb-4">
          <div className="w-full py-4 rounded-full bg-[#FF9F0A] text-black text-center font-bold text-[17px] shadow-xl">
            <LiveUiLabel labelKey="ls-alarm-snooze" fallback="Snooze" />
          </div>
          <div className="w-44 mx-auto py-3 rounded-full bg-zinc-800 text-white/90 text-center font-semibold text-[15px]">
            <LiveUiLabel labelKey="ls-alarm-stop" fallback="Stop" />
          </div>
          {style.showBottomPanel && <SafeAreaHomeBar isDark />}
        </div>
      </div>
    );
  }

  if (skin === 'ios-timer') {
    return (
      <div className="w-full min-h-[560px] bg-black text-white flex flex-col justify-between p-6 select-none">
        {style.showStatusBar && <div className="-mx-6 -mt-6"><IosStatusBar time={style.statusBarTime} isDark style={style} /></div>}
        <div className="text-center text-[13px] font-semibold text-white/70 pt-2">
          <LiveText value={payload.timerLabel || 'Timer'} onCommit={(val) => onUpdatePayload({ timerLabel: val })} />
        </div>
        <div className="my-auto flex flex-col items-center">
          <div
            className="w-56 h-56 rounded-full p-2 flex items-center justify-center"
            style={{ background: 'conic-gradient(#FF9F0A 240deg, #27272A 240deg)' }}
          >
            <div className="w-full h-full rounded-full bg-black flex flex-col items-center justify-center">
              <div className="text-[44px] font-light tabular-nums tracking-tight">
                <LiveText value={payload.timerRemaining || '14:32'} onCommit={(val) => onUpdatePayload({ timerRemaining: val })} />
              </div>
              <div className="flex items-center gap-1 text-[12px] text-white/55 mt-1">
                <Timer className="w-3.5 h-3.5" />
                <LiveUiLabel labelKey="ls-timer-eta" fallback="2:29 AM" />
              </div>
            </div>
          </div>
        </div>
        <div className="flex items-center justify-between px-4 pb-4">
          <div className="w-16 h-16 rounded-full bg-zinc-800 text-white/80 flex items-center justify-center text-[13px] font-semibold">
            <LiveUiLabel labelKey="ls-timer-cancel" fallback="Cancel" />
          </div>
          <div className="w-16 h-16 rounded-full bg-[#FF9F0A]/25 text-[#FF9F0A] flex items-center justify-center text-[13px] font-semibold">
            <LiveUiLabel labelKey="ls-timer-pause" fallback="Pause" />
          </div>
        </div>
        {style.showBottomPanel && <SafeAreaHomeBar isDark />}
      </div>
    );
  }

  if (skin === 'ios-focus') {
    return (
      <div
        className="w-full min-h-[560px] text-white flex flex-col justify-between p-5 select-none"
        style={{ background: `linear-gradient(160deg, ${payload.focusColor || '#312E81'} 0%, #0F172A 65%, #020617 100%)` }}
      >
        {style.showStatusBar && <div className="-mx-5 -mt-5"><IosStatusBar time={style.statusBarTime} isDark style={style} /></div>}
        <div className="text-center mt-4 space-y-1">
          <div className="text-[13px] text-indigo-200/85"><LiveText value={payload.lockDate || 'Friday, August 21'} onCommit={(val) => onUpdatePayload({ lockDate: val })} /></div>
          <div className="text-[64px] font-bold leading-none tabular-nums text-indigo-100"><LiveText value={payload.lockTime || '2:14'} onCommit={(val) => onUpdatePayload({ lockTime: val })} /></div>
        </div>

        <div className="my-auto text-center space-y-3">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-[13px] font-semibold">
            <Moon className="w-4 h-4 text-indigo-300" />
            <LiveText value={payload.focusName || 'Sleep Focus'} onCommit={(val) => onUpdatePayload({ focusName: val })} />
          </div>
          <p className="text-[12px] text-indigo-200/70">
            <LiveUiLabel labelKey="ls-focus-sub" fallback="Notifications silenced while Focus is on" />
          </p>
        </div>

        <div className="flex items-center justify-between px-4 pb-2">
          <div className="w-11 h-11 rounded-full bg-white/10 flex items-center justify-center"><Flashlight className="w-5 h-5" /></div>
          <div className="px-3 py-1 rounded-full bg-white/10 text-[11px] font-semibold flex items-center gap-1.5">
            <Moon className="w-3.5 h-3.5 text-indigo-300" />
            <LiveText value={payload.focusName || 'Sleep'} onCommit={(val) => onUpdatePayload({ focusName: val })} />
          </div>
          <div className="w-11 h-11 rounded-full bg-white/10 flex items-center justify-center"><Camera className="w-5 h-5" /></div>
        </div>
        {style.showBottomPanel && <SafeAreaHomeBar isDark />}
      </div>
    );
  }

  // ==================== ANDROID LOCKSCREEN SUITE ====================

  if (skin === 'android-lockscreen') {
    const [hh, mm] = (payload.lockTime || '02:14').split(':');
    return (
      <div className="w-full min-h-[560px] text-white flex flex-col justify-between p-5 select-none" style={{ background: wallpaperBg }}>
        {style.showStatusBar && <div className="-mx-5 -mt-5"><AndroidStatusBar time={style.statusBarTime} isDark style={style} /></div>}

        <div className="mt-4 space-y-2">
          <div className="text-[13px] font-medium text-[#D3E3FD]">
            <LiveText value={payload.lockDate || 'Fri, Aug 21 · 18°C Clear'} onCommit={(val) => onUpdatePayload({ lockDate: val })} />
          </div>
          <div className="text-[70px] font-extrabold leading-[0.88] tracking-tight text-[#A8C7FA] tabular-nums">
            <div>
              <LiveText
                value={hh || '02'}
                onCommit={(val) => onUpdatePayload({ lockTime: `${val.trim() || '02'}:${mm || '14'}` })}
              />
            </div>
            <div>
              <LiveText
                value={mm || '14'}
                onCommit={(val) => onUpdatePayload({ lockTime: `${hh || '02'}:${val.trim() || '14'}` })}
              />
            </div>
          </div>
        </div>

        <div className="space-y-2 my-4">
          {payload.notifications.slice(0, 2).map((n) => (
            <div key={n.id} className="rounded-3xl bg-[#1F242D]/90 border border-white/10 px-4 py-3 flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-[#A8C7FA] text-[#041E49] flex items-center justify-center shrink-0">
                <Bell className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-[12.5px] font-bold truncate"><LiveText value={n.title} onCommit={(val) => commitNotif(n.id, { title: val })} /></div>
                <div className="text-[11.5px] text-slate-300 truncate"><LiveText value={n.body} onCommit={(val) => commitNotif(n.id, { body: val })} /></div>
              </div>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between pt-2">
          <div className="w-10 h-10 rounded-full bg-black/45 flex items-center justify-center"><Flashlight className="w-4 h-4" /></div>
          <div className="w-12 h-12 rounded-full border-2 border-[#A8C7FA]/80 flex items-center justify-center text-[10px] font-bold text-[#A8C7FA]">
            <LiveUiLabel labelKey="android-fp" fallback="FP" />
          </div>
          <div className="w-10 h-10 rounded-full bg-black/45 flex items-center justify-center"><Camera className="w-4 h-4" /></div>
        </div>
      </div>
    );
  }

  if (skin === 'android-notifications') {
    const toggles = payload.quickToggles || [
      { id: 'qt1', label: 'Wi-Fi', active: true },
      { id: 'qt2', label: '5G', active: true },
      { id: 'qt3', label: 'Bluetooth', active: false },
      { id: 'qt4', label: 'DND', active: false },
    ];
    return (
      <div className="w-full min-h-[560px] bg-[#121417] text-[#E3E3E3] flex flex-col justify-between p-4 select-none">
        <div>
          {style.showStatusBar && <div className="-mx-4 -mt-4"><AndroidStatusBar time={style.statusBarTime} isDark style={style} /></div>}
          <div className="grid grid-cols-2 gap-2 my-3">
            {toggles.slice(0, 4).map((tg) => (
              <div
                key={tg.id}
                onClick={() =>
                  editable &&
                  onUpdatePayload({
                    quickToggles: toggles.map((t) => (t.id === tg.id ? { ...t, active: !t.active } : t)),
                  })
                }
                className={`rounded-full px-3.5 py-2.5 flex items-center gap-2 text-[12px] font-semibold cursor-pointer transition-colors ${tg.active ? 'bg-[#A8C7FA] text-[#041E49]' : 'bg-[#282A2E] text-slate-200'}`}
              >
                <Wifi className="w-3.5 h-3.5 shrink-0" />
                <LiveText value={tg.label} onCommit={(val) => onUpdatePayload({ quickToggles: toggles.map((t) => t.id === tg.id ? { ...t, label: val } : t) })} />
              </div>
            ))}
          </div>

          <div className="space-y-2.5 mt-3">
            {payload.notifications.map((n) => (
              <div key={n.id} className="rounded-[24px] bg-[#1E2025] p-3.5 space-y-1">
                <div className="flex items-center justify-between text-[11px] text-[#A8C7FA] font-semibold">
                  <LiveText value={n.app} onCommit={(val) => commitNotif(n.id, { app: val })} />
                  <LiveText value={n.time} onCommit={(val) => commitNotif(n.id, { time: val })} className="text-slate-400" />
                </div>
                <div className="text-[13.5px] font-bold"><LiveText value={n.title} onCommit={(val) => commitNotif(n.id, { title: val })} /></div>
                <div className="text-[12.5px] text-slate-300"><LiveText value={n.body} onCommit={(val) => commitNotif(n.id, { body: val })} /></div>
              </div>
            ))}
          </div>
        </div>
        <div className="flex items-center justify-between pt-3 text-[12px] font-semibold text-[#A8C7FA]">
          <LiveUiLabel labelKey="android-notif-history" fallback="History" />
          <LiveUiLabel labelKey="android-notif-clear" fallback="Clear all" />
        </div>
      </div>
    );
  }

  if (skin === 'android-quick-settings') {
    const toggles = payload.quickToggles || [
      { id: 'qt1', label: 'Internet', sub: '5G · Connected', active: true },
      { id: 'qt2', label: 'Bluetooth', sub: 'Buds Pro', active: true },
      { id: 'qt3', label: 'Flashlight', sub: 'Off', active: false },
      { id: 'qt4', label: 'Do Not Disturb', sub: 'Off', active: false },
      { id: 'qt5', label: 'Dark Theme', sub: 'On', active: true },
      { id: 'qt6', label: 'Battery Saver', sub: 'Off', active: false },
    ];
    return (
      <div className="w-full min-h-[560px] bg-[#0F1114] text-white flex flex-col justify-between p-4 select-none">
        <div>
          {style.showStatusBar && <div className="-mx-4 -mt-4"><AndroidStatusBar time={style.statusBarTime} isDark style={style} /></div>}
          <div className="my-3 h-10 rounded-full bg-[#24272D] p-1 flex items-center">
            <div className="h-full w-3/4 rounded-full bg-[#A8C7FA] flex items-center pl-3">
              <Sun className="w-4 h-4 text-[#041E49]" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 mt-3">
            {toggles.map((tg) => (
              <div
                key={tg.id}
                onClick={() => onUpdatePayload({ quickToggles: toggles.map((t) => t.id === tg.id ? { ...t, active: !t.active } : t) })}
                className={`rounded-[24px] p-3.5 cursor-pointer transition-colors ${tg.active ? 'bg-[#A8C7FA] text-[#041E49]' : 'bg-[#22252A] text-white'}`}
              >
                <div className="text-[13px] font-bold truncate"><LiveText value={tg.label} onCommit={(val) => onUpdatePayload({ quickToggles: toggles.map((t) => t.id === tg.id ? { ...t, label: val } : t) })} /></div>
                <div className="text-[11px] opacity-75 truncate"><LiveText value={tg.sub || (tg.active ? 'On' : 'Off')} onCommit={(val) => onUpdatePayload({ quickToggles: toggles.map((t) => t.id === tg.id ? { ...t, sub: val } : t) })} /></div>
              </div>
            ))}
          </div>
        </div>
        <div className="pt-4 flex items-center justify-between text-[11.5px] text-slate-400">
          <LiveText value={payload.deviceName || style.statusBarDeviceName || 'Pixel Studio'} onCommit={(val) => onUpdatePayload({ deviceName: val })} />
          <LiveText value={payload.carrierName || '5G'} onCommit={(val) => onUpdatePayload({ carrierName: val })} />
        </div>
      </div>
    );
  }

  if (skin === 'android-media') {
    return (
      <div className="w-full bg-[#121417] text-white p-4 space-y-4 select-none">
        {style.showStatusBar && <div className="-mx-4 -mt-4"><AndroidStatusBar time={style.statusBarTime} isDark style={style} /></div>}
        <div className="rounded-[28px] bg-gradient-to-br from-[#2B2342] via-[#1E222E] to-[#17191E] p-4 border border-white/10 space-y-4 shadow-2xl">
          <div className="flex items-center justify-between">
            <span className="px-2.5 py-1 rounded-full bg-white/15 text-[10.5px] font-bold flex items-center gap-1.5">
              <Speaker className="w-3 h-3 text-[#D0BCFF]" />
              <LiveText value={payload.mediaDeviceOutput || 'Phone Speaker'} onCommit={(val) => onUpdatePayload({ mediaDeviceOutput: val })} />
            </span>
            <LiveUiLabel labelKey="android-media-app" fallback="Music" className="text-[11px] text-[#D0BCFF] font-semibold" />
          </div>

          <div className="flex items-center gap-3">
            <div className="w-14 h-14 rounded-2xl overflow-hidden bg-slate-800 shrink-0">
              <EditableImage
                componentId="and-ls-art"
                src={payload.mediaAlbumArt}
                alt="Art"
                onChangeUrl={(url) => onUpdatePayload({ mediaAlbumArt: url })}
                className="w-14 h-14"
                imgClassName="w-14 h-14 object-cover"
                placeholder=""
              />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[15px] font-bold truncate"><LiveText value={payload.mediaTrackTitle || 'About You'} onCommit={(val) => onUpdatePayload({ mediaTrackTitle: val })} /></div>
              <div className="text-[12.5px] text-slate-300 truncate"><LiveText value={payload.mediaArtist || 'The 1975'} onCommit={(val) => onUpdatePayload({ mediaArtist: val })} /></div>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-[#D0BCFF] text-[#21005D] flex items-center justify-center shrink-0">
              <Pause className="w-5 h-5 fill-current" />
            </div>
          </div>

          {/* Android Material Squiggly Waveform Progress */}
          <div className="flex items-center gap-2">
            <SkipBack className="w-4 h-4 shrink-0" />
            <svg viewBox="0 0 200 14" className="flex-1 h-3.5 text-[#D0BCFF]">
              <path
                d="M0 7 Q 10 1, 20 7 T 40 7 T 60 7 T 80 7 T 100 7 T 120 7"
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <line x1="120" y1="7" x2="200" y2="7" stroke="rgba(255,255,255,0.25)" strokeWidth="3" strokeLinecap="round" />
            </svg>
            <SkipForward className="w-4 h-4 shrink-0" />
          </div>
        </div>
      </div>
    );
  }

  if (skin === 'android-incoming-call') {
    return (
      <div className="w-full min-h-[560px] bg-gradient-to-b from-[#132A24] via-[#101418] to-[#0B0D10] text-white flex flex-col justify-between p-6 select-none">
        {style.showStatusBar && <div className="-mx-6 -mt-6"><AndroidStatusBar time={style.statusBarTime} isDark style={style} /></div>}
        <div className="text-center mt-6 space-y-3">
          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#6DD58C]/15 text-[#6DD58C] text-[11px] font-bold">
            <LiveUiLabel labelKey="and-call-banner" fallback="Incoming Call ·" />
            <LiveText value={payload.carrierName || '5G'} onCommit={(val) => onUpdatePayload({ carrierName: val })} />
          </span>
          <div className="flex justify-center py-4">
            <div className="p-4 rounded-full bg-[#6DD58C]/10 border border-[#6DD58C]/30">
              <AvatarCircle character={caller} size={96} />
            </div>
          </div>
          <h2 className="text-[28px] font-bold">
            <LiveText
              value={caller?.displayName || caller?.name || 'Caller'}
              onCommit={(val) => caller && onUpdateCharacter(caller.id, { displayName: val })}
            />
          </h2>
        </div>

        <div className="space-y-4 pb-3">
          <div className="mx-auto w-fit px-4 py-1.5 rounded-full bg-white/10 text-[12px] font-medium">
            <LiveUiLabel labelKey="and-call-reply" fallback="Reply with message" />
          </div>
          <div className="flex items-center justify-around">
            <div className="px-6 py-3.5 rounded-full bg-[#B3261E] text-white font-bold text-[13px] flex items-center gap-2">
              <PhoneOff className="w-4 h-4" />
              <LiveUiLabel labelKey="and-call-decline" fallback="Decline" />
            </div>
            <div className="px-6 py-3.5 rounded-full bg-[#6DD58C] text-[#072711] font-bold text-[13px] flex items-center gap-2">
              <Phone className="w-4 h-4" />
              <LiveUiLabel labelKey="and-call-answer" fallback="Answer" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (skin === 'android-alarm') {
    return (
      <div className="w-full min-h-[560px] bg-[#1F1A24] text-[#E6E1E5] flex flex-col justify-between p-6 select-none">
        {style.showStatusBar && <div className="-mx-6 -mt-6"><AndroidStatusBar time={style.statusBarTime} isDark style={style} /></div>}
        <div className="text-center mt-10 space-y-2">
          <AlarmClock className="w-8 h-8 text-[#F2B8B5] mx-auto" />
          <div className="text-[64px] font-bold tabular-nums leading-none text-[#F2B8B5]">
            <LiveText value={payload.lockTime || '06:30'} onCommit={(val) => onUpdatePayload({ lockTime: val })} />
          </div>
          <div className="text-[17px] font-medium">
            <LiveText value={payload.alarmLabel || 'Morning Train'} onCommit={(val) => onUpdatePayload({ alarmLabel: val })} />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 pb-4">
          <div className="py-4 rounded-full bg-[#362F3D] text-center font-bold text-[14px]">
            <LiveUiLabel labelKey="and-alarm-snooze" fallback="Snooze 10m" />
          </div>
          <div className="py-4 rounded-full bg-[#F2B8B5] text-[#601410] text-center font-bold text-[14px]">
            <LiveUiLabel labelKey="and-alarm-dismiss" fallback="Dismiss" />
          </div>
        </div>
      </div>
    );
  }

  if (skin === 'android-charging') {
    return (
      <div className="w-full min-h-[560px] bg-[#0B0F0D] text-white flex flex-col justify-between p-6 select-none">
        {style.showStatusBar && <div className="-mx-6 -mt-6"><AndroidStatusBar time={style.statusBarTime} isDark style={style} /></div>}
        <div className="my-auto flex flex-col items-center text-center space-y-4">
          <div className="w-48 h-48 rounded-full border-4 border-[#6DD58C] bg-[#6DD58C]/10 flex flex-col items-center justify-center shadow-[0_0_50px_rgba(109,213,140,0.25)]">
            <BatteryCharging className="w-8 h-8 text-[#6DD58C] mb-1" />
            <div className="text-[36px] font-extrabold tabular-nums">
              <LiveText
                value={`${battery}%`}
                onCommit={(val) => {
                  const num = parseInt(val.replace(/[^\d]/g, ''), 10);
                  if (Number.isFinite(num)) onUpdateStyle({ statusBarBatteryPercent: Math.min(100, Math.max(0, num)) });
                }}
              />
            </div>
            <div className="text-[11px] font-bold text-[#6DD58C]">
              <LiveText value={payload.chargingWattage || 'FAST CHARGING · 65W'} onCommit={(val) => onUpdatePayload({ chargingWattage: val })} />
            </div>
          </div>
          <div className="text-[13px] text-slate-300">
            <LiveText value={payload.chargingEta || 'Full in 18 minutes'} onCommit={(val) => onUpdatePayload({ chargingEta: val })} />
          </div>
        </div>
        <div className="text-center text-[12px] text-slate-400">
          <LiveText value={payload.lockTime || '02:14'} onCommit={(val) => onUpdatePayload({ lockTime: val })} />
        </div>
      </div>
    );
  }

  if (skin === 'android-pin') {
    const digits = payload.pinDigits || '••••';
    return (
      <div className="w-full min-h-[560px] bg-[#14171D] text-white flex flex-col justify-between p-5 select-none">
        {style.showStatusBar && <div className="-mx-5 -mt-5"><AndroidStatusBar time={style.statusBarTime} isDark style={style} /></div>}
        <div className="text-center mt-4 space-y-3">
          <Lock className="w-5 h-5 text-[#A8C7FA] mx-auto" />
          <div className="text-[15px] font-semibold">
            <LiveUiLabel labelKey="and-pin-title" fallback="Enter PIN" />
          </div>
          <div className="flex justify-center gap-3 py-1">
            {Array.from({ length: Math.max(4, digits.length) }).map((_, i) => (
              <span key={i} className={`w-3 h-3 rounded-full ${i < digits.length ? 'bg-[#A8C7FA]' : 'border border-white/40'}`} />
            ))}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 max-w-[250px] mx-auto w-full my-4">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => editable && digits.length < 8 && onUpdatePayload({ pinDigits: `${digits}${n}` })}
              className="w-16 h-16 rounded-full bg-[#242933] hover:bg-[#2F3542] flex items-center justify-center text-[22px] font-semibold transition-colors"
            >
              {n}
            </button>
          ))}
          <button
            type="button"
            onClick={() => editable && digits.length > 0 && onUpdatePayload({ pinDigits: digits.slice(0, -1) })}
            className="w-16 h-16 rounded-full bg-[#1C2028] hover:bg-[#252A34] flex items-center justify-center transition-colors"
            title="Backspace"
          >
            <Delete className="w-5 h-5 opacity-75" />
          </button>
          <button
            type="button"
            onClick={() => editable && digits.length < 8 && onUpdatePayload({ pinDigits: `${digits}0` })}
            className="w-16 h-16 rounded-full bg-[#242933] hover:bg-[#2F3542] flex items-center justify-center text-[22px] font-semibold transition-colors"
          >
            0
          </button>
          <button
            type="button"
            onClick={() => editable && onUpdatePayload({ pinDigits: '' })}
            className="w-16 h-16 rounded-full bg-[#A8C7FA] text-[#041E49] flex items-center justify-center"
            title="Reset PIN dots"
          >
            <Check className="w-6 h-6" />
          </button>
        </div>
        <div className="text-center pb-1">
          <span className="px-4 py-1.5 rounded-full bg-white/10 text-[11.5px] font-semibold inline-block">
            <LiveUiLabel labelKey="and-pin-emergency" fallback="Emergency" />
          </span>
        </div>
      </div>
    );
  }

  if (skin === 'android-pattern') {
    const seq = payload.patternSequence && payload.patternSequence.length >= 2 ? payload.patternSequence : [0, 1, 4, 7, 8];
    const coords = (idx: number) => ({
      x: 40 + (idx % 3) * 70,
      y: 40 + Math.floor(idx / 3) * 70,
    });
    const pathD = seq
      .map((node, i) => {
        const pt = coords(node);
        return `${i === 0 ? 'M' : 'L'} ${pt.x} ${pt.y}`;
      })
      .join(' ');

    const togglePatternNode = (idx: number) => {
      if (!editable) return;
      const next = seq.includes(idx)
        ? seq.length > 2
          ? seq.filter((n) => n !== idx)
          : seq
        : [...seq, idx];
      onUpdatePayload({ patternSequence: next });
    };

    return (
      <div className="w-full min-h-[560px] bg-[#13161C] text-white flex flex-col justify-between p-5 select-none">
        {style.showStatusBar && <div className="-mx-5 -mt-5"><AndroidStatusBar time={style.statusBarTime} isDark style={style} /></div>}
        <div className="text-center mt-4 space-y-1.5">
          <Lock className="w-5 h-5 text-[#A8C7FA] mx-auto" />
          <div className="text-[15px] font-semibold">
            <LiveUiLabel labelKey="and-pattern-title" fallback="Draw unlock pattern" />
          </div>
        </div>

        <div className="my-auto flex justify-center">
          <svg viewBox="0 0 220 220" className="w-56 h-56">
            <path d={pathD} fill="none" stroke="#A8C7FA" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" opacity="0.85" />
            {Array.from({ length: 9 }).map((_, idx) => {
              const pt = coords(idx);
              const active = seq.includes(idx);
              return (
                <g
                  key={idx}
                  onClick={() => togglePatternNode(idx)}
                  className={editable ? 'cursor-pointer' : undefined}
                >
                  <circle cx={pt.x} cy={pt.y} r="22" fill="transparent" />
                  {active && <circle cx={pt.x} cy={pt.y} r="14" fill="rgba(168,199,250,0.22)" />}
                  <circle cx={pt.x} cy={pt.y} r={active ? 6.5 : 5} fill={active ? '#A8C7FA' : 'rgba(255,255,255,0.45)'} />
                </g>
              );
            })}
          </svg>
        </div>

        <div className="text-center pb-2">
          <span className="px-4 py-1.5 rounded-full bg-white/10 text-[11.5px] font-semibold inline-block">
            <LiveUiLabel labelKey="and-pattern-emergency" fallback="Emergency call" />
          </span>
        </div>
      </div>
    );
  }

  // DEFAULT: iOS LOCK SCREEN (ios-lockscreen)
  const widgets = payload.lockWidgets || [
    { id: 'lw1', label: 'Weather', value: '18°' },
    { id: 'lw2', label: 'Calendar', value: '2:30 PM' },
    { id: 'lw3', label: 'Battery', value: `${battery}%` },
  ];
  return (
    <div className="w-full min-h-[560px] relative text-white flex flex-col justify-between p-5 select-none" style={{ background: wallpaperBg }}>
      {style.showStatusBar ? (
        <div className="-mx-5 -mt-5"><IosStatusBar time={style.statusBarTime} isDark style={style} /></div>
      ) : (
        <div className="flex items-center justify-between text-[12px] opacity-90">
          <LiveText value={payload.carrierName || '5G'} onCommit={(val) => onUpdatePayload({ carrierName: val })} />
          <div className="w-20 h-5 rounded-full bg-black" />
          <LiveText
            value={`${battery}%`}
            onCommit={(val) => {
              const num = parseInt(val.replace(/[^\d]/g, ''), 10);
              if (Number.isFinite(num)) onUpdateStyle({ statusBarBatteryPercent: Math.min(100, Math.max(0, num)) });
            }}
            className="tabular-nums"
          />
        </div>
      )}

      <div className="text-center mt-3 space-y-2">
        <div className="text-[14px] font-medium text-sky-100/90">
          <LiveText componentId="ios-ls-date" value={payload.lockDate || 'Friday, August 21'} onCommit={(val) => onUpdatePayload({ lockDate: val })} />
        </div>
        <div className="text-[64px] font-bold leading-none tracking-tight tabular-nums">
          <LiveText componentId="ios-ls-time" value={payload.lockTime || '2:14'} onCommit={(val) => onUpdatePayload({ lockTime: val })} />
        </div>

        {/* Lock Widgets Row */}
        <div className="flex items-center justify-center gap-2 pt-1 flex-wrap">
          {widgets.map((w) => (
            <div key={w.id} className="px-2.5 py-1 rounded-2xl bg-black/35 backdrop-blur-md border border-white/15 text-[11px] flex items-center gap-1">
              <span className="opacity-70 flex items-center">
                <LiveText
                  value={w.label}
                  onCommit={(val) =>
                    onUpdatePayload({
                      lockWidgets: widgets.map((item) => (item.id === w.id ? { ...item, label: val } : item)),
                    })
                  }
                />
                :
              </span>
              <LiveText
                value={w.value}
                onCommit={(val) =>
                  onUpdatePayload({
                    lockWidgets: widgets.map((item) => (item.id === w.id ? { ...item, value: val } : item)),
                  })
                }
                className="font-bold"
              />
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-2.5 my-4">
        {payload.notifications.map((n) => (
          <div key={n.id} className="rounded-[20px] bg-slate-900/65 backdrop-blur-xl border border-white/15 px-3.5 py-3 shadow-lg">
            <div className="flex items-center justify-between text-[11.5px] text-slate-300 mb-0.5">
              <span className="font-semibold flex items-center gap-1.5">
                <Bell className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                <LiveText value={n.app} onCommit={(val) => commitNotif(n.id, { app: val })} />
              </span>
              <LiveText value={n.time} onCommit={(val) => commitNotif(n.id, { time: val })} />
            </div>
            <div className="text-[13.5px] font-semibold">
              <LiveText value={n.title} onCommit={(val) => commitNotif(n.id, { title: val })} />
            </div>
            <div className="text-[13px] text-slate-200">
              <LiveText value={n.body} onCommit={(val) => commitNotif(n.id, { body: val })} />
            </div>
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between px-3">
        <div className="w-10 h-10 rounded-full bg-black/45 backdrop-blur-md flex items-center justify-center"><Flashlight className="w-4 h-4" /></div>
        <div className="w-10 h-10 rounded-full bg-black/45 backdrop-blur-md flex items-center justify-center"><Camera className="w-4 h-4" /></div>
      </div>
      {style.showBottomPanel && <SafeAreaHomeBar isDark />}
    </div>
  );
}
