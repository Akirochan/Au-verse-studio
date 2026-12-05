import React from 'react';
import {
  AlertTriangle,
  Bell,
  BellOff,
  Calendar,
  ChevronDown,
  MapPin,
  MessageSquare,
  Music2,
  Pause,
  Send,
  SkipBack,
  SkipForward,
} from 'lucide-react';
import { Character, NotificationItem, Panel } from '../../types/studio';
import { AvatarCircle, IosStatusBar, SafeAreaHomeBar } from './sharedPrimitives';
import { EditableComponent, EditableImage, LiveText, LiveUiLabel, useLiveEdit } from './LiveEditContext';

export function NotificationsTemplatesRenderer({
  panel,
  characters,
}: {
  panel: Panel;
  characters: Character[];
}) {
  const { payload, style, skin } = panel;
  const isDark = panel.appearance === 'dark';
  const { onUpdatePayload, editable } = useLiveEdit();

  const items: NotificationItem[] =
    payload.notifications && payload.notifications.length > 0
      ? payload.notifications
      : [
          {
            id: 'n1',
            app: 'Messages',
            title: characters[1]?.name || 'Kai',
            body: 'Check outside the lobby when you get a sec.',
            time: 'now',
            appIconBg: '#34C759',
            buttons: ['Reply', 'Mark as Read'],
            replyPlaceholder: 'Reply...',
            quickReplies: ['On my way', 'Give me 2 min'],
            groupedCount: 3,
            progress: 65,
            calendarDate: 'Friday, Aug 21',
            calendarTime: '2:30 PM – 3:15 PM',
            calendarLocation: 'North Hall · Room 204',
          },
        ];

  const updateItem = (id: string, patch: Partial<NotificationItem>) => {
    onUpdatePayload({
      notifications: items.map((it) => (it.id === id ? { ...it, ...patch } : it)),
    });
  };

  const primary = items[0];

  // 1. STACKED NOTIFICATIONS (Layered 3D depth card stack)
  if (skin === 'notif-stacked') {
    return (
      <div className={`w-full p-4 space-y-3 select-none ${isDark ? 'bg-[#090D16] text-white' : 'bg-slate-100 text-slate-900'}`}>
        {style.showStatusBar && <div className="-mx-4 -mt-4"><IosStatusBar time={style.statusBarTime} isDark={isDark} style={style} /></div>}
        <div className="flex items-center justify-between text-[12px] font-bold opacity-75">
          <LiveUiLabel labelKey="notif-stacked-title" fallback="Stacked Alerts" />
          <LiveUiLabel labelKey="notif-stacked-count" fallback={`${items.length} notifications`} />
        </div>

        <div className="relative pb-4">
          <div className={`mx-4 h-6 rounded-b-[20px] border opacity-45 ${isDark ? 'bg-slate-800 border-white/10' : 'bg-white border-slate-200'}`} />
          <div className={`mx-2 -mt-4 h-6 rounded-b-[20px] border opacity-75 ${isDark ? 'bg-slate-800 border-white/15' : 'bg-white border-slate-200'}`} />
          <EditableComponent
            componentId="notif-stack-top"
            label="Top Notification Card"
            className={`-mt-4 rounded-[22px] p-4 border shadow-2xl space-y-1.5 ${
              isDark ? 'bg-slate-900 border-white/15' : 'bg-white border-slate-200'
            }`}
          >
            <div className="flex items-center justify-between text-[11.5px]">
              <div className="flex items-center gap-2 font-bold">
                <span className="w-6 h-6 rounded-lg flex items-center justify-center text-white text-[10px]" style={{ backgroundColor: primary.appIconBg || '#0EA5E9' }}>
                  <Bell className="w-3.5 h-3.5" />
                </span>
                <LiveText value={primary.app} onCommit={(val) => updateItem(primary.id, { app: val })} />
              </div>
              <LiveText value={primary.time} onCommit={(val) => updateItem(primary.id, { time: val })} className="opacity-60" />
            </div>
            <div className="text-[14.5px] font-bold">
              <LiveText value={primary.title} onCommit={(val) => updateItem(primary.id, { title: val })} />
            </div>
            <p className="text-[13px] opacity-85 leading-snug">
              <LiveText value={primary.body} onCommit={(val) => updateItem(primary.id, { body: val })} multiline />
            </p>
          </EditableComponent>
        </div>
        {style.showBottomPanel && <SafeAreaHomeBar isDark={isDark} />}
      </div>
    );
  }

  // 2. EXPANDABLE NOTIFICATION (Hero image + action buttons)
  if (skin === 'notif-expandable') {
    const heroImg = primary.imageUrl || payload.postMediaUrl || payload.storyMediaUrl;
    const btns = primary.buttons || ['Open', 'Dismiss'];
    return (
      <div className={`w-full p-4 space-y-3 select-none ${isDark ? 'bg-[#0B0F17] text-white' : 'bg-slate-100 text-slate-900'}`}>
        {style.showStatusBar && <div className="-mx-4 -mt-4"><IosStatusBar time={style.statusBarTime} isDark={isDark} style={style} /></div>}
        <EditableComponent
          componentId="notif-expand-card"
          label="Expandable Notification"
          className={`rounded-[24px] overflow-hidden border shadow-xl ${isDark ? 'bg-slate-900 border-white/15' : 'bg-white border-slate-200'}`}
        >
          <div className="p-3.5 space-y-2">
            <div className="flex items-center justify-between text-[11.5px]">
              <div className="flex items-center gap-2 font-bold">
                <span className="w-6 h-6 rounded-lg flex items-center justify-center text-white" style={{ backgroundColor: primary.appIconBg || '#6366F1' }}>
                  <Bell className="w-3.5 h-3.5" />
                </span>
                <LiveText value={primary.app} onCommit={(val) => updateItem(primary.id, { app: val })} />
              </div>
              <div className="flex items-center gap-1.5 opacity-60">
                <LiveText value={primary.time} onCommit={(val) => updateItem(primary.id, { time: val })} />
                <ChevronDown className="w-3.5 h-3.5 rotate-180" />
              </div>
            </div>
            <div className="text-[14.5px] font-bold">
              <LiveText value={primary.title} onCommit={(val) => updateItem(primary.id, { title: val })} />
            </div>
            <p className="text-[13px] opacity-85 leading-snug">
              <LiveText value={primary.body} onCommit={(val) => updateItem(primary.id, { body: val })} multiline />
            </p>
          </div>
          {(heroImg || editable) && (
            <EditableImage
              componentId="notif-expand-img"
              src={heroImg}
              alt="Attachment"
              onChangeUrl={(url) => updateItem(primary.id, { imageUrl: url })}
              className="w-full h-36 bg-current/[0.06]"
              imgClassName="w-full h-36 object-cover"
              placeholder="Add attachment photo"
            />
          )}
          <div className="grid grid-cols-2 divide-x divide-current/10 border-t border-current/10 text-[12.5px] font-bold text-indigo-400">
            {btns.slice(0, 2).map((b, idx) => (
              <div key={idx} className="py-2.5 text-center">
                <LiveText
                  value={b}
                  onCommit={(val) =>
                    updateItem(primary.id, { buttons: btns.map((it, i) => (i === idx ? val : it)) })
                  }
                />
              </div>
            ))}
          </div>
        </EditableComponent>
        {style.showBottomPanel && <SafeAreaHomeBar isDark={isDark} />}
      </div>
    );
  }

  // 3. GROUPED NOTIFICATIONS
  if (skin === 'notif-grouped') {
    return (
      <div className={`w-full p-4 space-y-2.5 select-none ${isDark ? 'bg-[#0B0D12] text-white' : 'bg-slate-100 text-slate-900'}`}>
        {style.showStatusBar && <div className="-mx-4 -mt-4"><IosStatusBar time={style.statusBarTime} isDark={isDark} style={style} /></div>}
        <div className={`rounded-[24px] p-3.5 border space-y-2.5 ${isDark ? 'bg-slate-900/95 border-white/15' : 'bg-white border-slate-200 shadow-lg'}`}>
          <div className="flex items-center justify-between text-[11.5px]">
            <div className="flex items-center gap-2 font-bold">
              <span className="w-6 h-6 rounded-lg flex items-center justify-center text-white" style={{ backgroundColor: primary.appIconBg || '#EC4899' }}>
                <Bell className="w-3.5 h-3.5" />
              </span>
              <LiveText value={primary.app} onCommit={(val) => updateItem(primary.id, { app: val })} />
            </div>
            <span className="px-2 py-0.5 rounded-full bg-current/10 text-[10.5px] font-bold flex items-center gap-1">
              <LiveText
                value={String(primary.groupedCount ?? items.length)}
                onCommit={(val) => {
                  const num = parseInt(val.replace(/[^\d]/g, ''), 10);
                  if (Number.isFinite(num)) updateItem(primary.id, { groupedCount: num });
                }}
              />
              <LiveUiLabel labelKey="notif-grouped-suffix" fallback="updates" />
            </span>
          </div>

          <div className="divide-y divide-current/10">
            {items.map((n) => (
              <div key={n.id} className="py-2 flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[13px] font-bold">
                    <LiveText value={n.title} onCommit={(val) => updateItem(n.id, { title: val })} />
                  </div>
                  <div className="text-[12px] opacity-80">
                    <LiveText value={n.body} onCommit={(val) => updateItem(n.id, { body: val })} />
                  </div>
                </div>
                <LiveText value={n.time} onCommit={(val) => updateItem(n.id, { time: val })} className="text-[10.5px] opacity-55 shrink-0" />
              </div>
            ))}
          </div>
        </div>
        {style.showBottomPanel && <SafeAreaHomeBar isDark={isDark} />}
      </div>
    );
  }

  // 4. SILENT NOTIFICATIONS
  if (skin === 'notif-silent') {
    return (
      <div className={`w-full p-4 space-y-3 select-none ${isDark ? 'bg-[#0E1116] text-slate-200' : 'bg-slate-100 text-slate-800'}`}>
        {style.showStatusBar && <div className="-mx-4 -mt-4"><IosStatusBar time={style.statusBarTime} isDark={isDark} style={style} /></div>}
        <div className="flex items-center justify-between text-[11.5px] opacity-65 px-1">
          <span className="flex items-center gap-1.5 font-semibold">
            <BellOff className="w-3.5 h-3.5" />
            <LiveUiLabel labelKey="notif-silent-title" fallback="Silent Notifications" />
          </span>
          <LiveUiLabel labelKey="notif-silent-sub" fallback="Delivered quietly" />
        </div>
        <div className="space-y-2">
          {items.map((n) => (
            <div key={n.id} className={`rounded-2xl px-3.5 py-2.5 border opacity-85 ${isDark ? 'bg-white/[0.04] border-white/10' : 'bg-white/80 border-slate-200'}`}>
              <div className="flex items-center justify-between text-[11px] opacity-65">
                <span className="font-semibold"><LiveText value={n.app} onCommit={(val) => updateItem(n.id, { app: val })} /></span>
                <span><LiveText value={n.time} onCommit={(val) => updateItem(n.id, { time: val })} /></span>
              </div>
              <div className="text-[13px] font-semibold mt-0.5"><LiveText value={n.title} onCommit={(val) => updateItem(n.id, { title: val })} /></div>
              <div className="text-[12px] opacity-75"><LiveText value={n.body} onCommit={(val) => updateItem(n.id, { body: val })} /></div>
            </div>
          ))}
        </div>
        {style.showBottomPanel && <SafeAreaHomeBar isDark={isDark} />}
      </div>
    );
  }

  // 5. PRIORITY NOTIFICATIONS
  if (skin === 'notif-priority') {
    const btns = primary.buttons || ['Respond Now', 'Mute'];
    return (
      <div className={`w-full p-4 space-y-3 select-none ${isDark ? 'bg-[#0C0A10] text-white' : 'bg-rose-50 text-slate-900'}`}>
        {style.showStatusBar && <div className="-mx-4 -mt-4"><IosStatusBar time={style.statusBarTime} isDark={isDark} style={style} /></div>}
        <div className="rounded-[24px] border-2 border-rose-500/75 bg-gradient-to-br from-rose-500/20 via-rose-950/30 to-slate-900 p-4 space-y-3 shadow-[0_0_28px_rgba(244,63,94,0.25)] text-white">
          <div className="flex items-center justify-between">
            <span className="px-2.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-extrabold uppercase tracking-wider flex items-center gap-1">
              <AlertTriangle className="w-3 h-3" />
              <LiveUiLabel labelKey="notif-priority-badge" fallback="Priority" />
            </span>
            <LiveText value={primary.time} onCommit={(val) => updateItem(primary.id, { time: val })} className="text-[11px] opacity-75" />
          </div>
          <div className="flex items-center gap-3">
            <AvatarCircle character={characters[1] || characters[0]} size={42} className="ring-2 ring-rose-400" />
            <div className="min-w-0 flex-1">
              <div className="text-[12px] font-bold text-rose-300"><LiveText value={primary.app} onCommit={(val) => updateItem(primary.id, { app: val })} /></div>
              <div className="text-[15px] font-extrabold"><LiveText value={primary.title} onCommit={(val) => updateItem(primary.id, { title: val })} /></div>
            </div>
          </div>
          <p className="text-[13.5px] leading-snug">
            <LiveText value={primary.body} onCommit={(val) => updateItem(primary.id, { body: val })} multiline />
          </p>
          <div className="flex items-center gap-2 pt-1">
            {btns.slice(0, 2).map((b, idx) => (
              <span key={idx} className={`flex-1 py-2 rounded-xl text-center text-[12px] font-bold ${idx === 0 ? 'bg-rose-500 text-white' : 'bg-white/10 text-white/85'}`}>
                <LiveText value={b} onCommit={(val) => updateItem(primary.id, { buttons: btns.map((it, i) => (i === idx ? val : it)) })} />
              </span>
            ))}
          </div>
        </div>
        {style.showBottomPanel && <SafeAreaHomeBar isDark={isDark} />}
      </div>
    );
  }

  // 6. MEDIA NOTIFICATION
  if (skin === 'notif-media') {
    return (
      <div className={`w-full p-4 space-y-3 select-none ${isDark ? 'bg-[#090B10] text-white' : 'bg-slate-100 text-slate-900'}`}>
        {style.showStatusBar && <div className="-mx-4 -mt-4"><IosStatusBar time={style.statusBarTime} isDark={isDark} style={style} /></div>}
        <div className="rounded-[24px] bg-gradient-to-br from-emerald-950 via-slate-900 to-black text-white p-4 border border-white/15 space-y-3 shadow-xl">
          <div className="flex items-center justify-between text-[11px] text-emerald-400 font-bold">
            <span className="flex items-center gap-1.5">
              <Music2 className="w-3.5 h-3.5" />
              <LiveText value={primary.app || 'Music'} onCommit={(val) => updateItem(primary.id, { app: val })} />
            </span>
            <LiveText value={payload.mediaDeviceOutput || 'AirPods'} onCommit={(val) => onUpdatePayload({ mediaDeviceOutput: val })} />
          </div>
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl overflow-hidden bg-emerald-500/20 flex items-center justify-center shrink-0">
              <EditableImage
                componentId="notif-media-art"
                src={payload.mediaAlbumArt}
                alt="Art"
                onChangeUrl={(url) => onUpdatePayload({ mediaAlbumArt: url })}
                className="w-12 h-12"
                imgClassName="w-12 h-12 object-cover"
                placeholder=""
              />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[14.5px] font-bold truncate">
                <LiveText value={payload.mediaTrackTitle || primary.title} onCommit={(val) => onUpdatePayload({ mediaTrackTitle: val })} />
              </div>
              <div className="text-[12px] text-slate-300 truncate">
                <LiveText value={payload.mediaArtist || primary.body} onCommit={(val) => onUpdatePayload({ mediaArtist: val })} />
              </div>
            </div>
          </div>
          <div className="h-1.5 rounded-full bg-white/15 overflow-hidden">
            <div className="h-full bg-emerald-400 rounded-full" style={{ width: `${primary.progress ?? payload.mediaProgress ?? 60}%` }} />
          </div>
          <div className="flex items-center justify-around pt-1">
            <SkipBack className="w-5 h-5" />
            <Pause className="w-6 h-6 fill-white" />
            <SkipForward className="w-5 h-5" />
          </div>
        </div>
        {style.showBottomPanel && <SafeAreaHomeBar isDark={isDark} />}
      </div>
    );
  }

  // 7. CALENDAR NOTIFICATION
  if (skin === 'notif-calendar') {
    const btns = primary.buttons || ['Snooze 10m', 'Join Call'];
    return (
      <div className={`w-full p-4 space-y-3 select-none ${isDark ? 'bg-[#0F1218] text-white' : 'bg-slate-100 text-slate-900'}`}>
        {style.showStatusBar && <div className="-mx-4 -mt-4"><IosStatusBar time={style.statusBarTime} isDark={isDark} style={style} /></div>}
        <div className={`rounded-[24px] p-4 border space-y-3 shadow-lg ${isDark ? 'bg-slate-900 border-white/15' : 'bg-white border-slate-200'}`}>
          <div className="flex items-center justify-between text-[11.5px]">
            <span className="flex items-center gap-1.5 font-bold text-[#EA4335]">
              <Calendar className="w-4 h-4" />
              <LiveText value={primary.app || 'Calendar'} onCommit={(val) => updateItem(primary.id, { app: val })} />
            </span>
            <LiveText value={primary.time} onCommit={(val) => updateItem(primary.id, { time: val })} className="opacity-60" />
          </div>
          <div>
            <div className="text-[15.5px] font-extrabold">
              <LiveText value={primary.title || 'Project Debrief'} onCommit={(val) => updateItem(primary.id, { title: val })} />
            </div>
            <div className="text-[12.5px] opacity-80 mt-0.5">
              <LiveText value={primary.calendarTime || '2:30 PM – 3:15 PM'} onCommit={(val) => updateItem(primary.id, { calendarTime: val })} />
            </div>
            <div className="flex items-center gap-1 text-[12px] opacity-65 mt-1">
              <MapPin className="w-3.5 h-3.5 text-rose-400 shrink-0" />
              <LiveText value={primary.calendarLocation || 'North Hall · Room 204'} onCommit={(val) => updateItem(primary.id, { calendarLocation: val })} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2 pt-1">
            {btns.slice(0, 2).map((b, idx) => (
              <div key={idx} className={`py-2 rounded-xl text-center text-[12px] font-bold ${idx === 1 ? 'bg-[#EA4335] text-white' : 'bg-current/10'}`}>
                <LiveText value={b} onCommit={(val) => updateItem(primary.id, { buttons: btns.map((it, i) => (i === idx ? val : it)) })} />
              </div>
            ))}
          </div>
        </div>
        {style.showBottomPanel && <SafeAreaHomeBar isDark={isDark} />}
      </div>
    );
  }

  // 8. MESSAGING NOTIFICATION (Inline reply + quick pills + avatar)
  const senderChar = characters[1] || characters[0];
  const quickReplies = primary.quickReplies || ['On my way', 'Give me 2 min', 'Call me'];
  return (
    <div className={`w-full p-4 space-y-3 select-none ${isDark ? 'bg-[#0A0D14] text-white' : 'bg-slate-100 text-slate-900'}`}>
      {style.showStatusBar && <div className="-mx-4 -mt-4"><IosStatusBar time={style.statusBarTime} isDark={isDark} style={style} /></div>}
      <div className={`rounded-[24px] p-4 border space-y-3 shadow-xl ${isDark ? 'bg-slate-900 border-white/15' : 'bg-white border-slate-200'}`}>
        <div className="flex items-center justify-between text-[11.5px]">
          <span className="flex items-center gap-1.5 font-bold text-[#007AFF]">
            <MessageSquare className="w-3.5 h-3.5" />
            <LiveText value={primary.app || 'Messages'} onCommit={(val) => updateItem(primary.id, { app: val })} />
          </span>
          <LiveText value={primary.time} onCommit={(val) => updateItem(primary.id, { time: val })} className="opacity-60" />
        </div>

        <div className="flex items-start gap-3">
          <AvatarCircle character={senderChar} size={40} />
          <div className="min-w-0 flex-1">
            <div className="text-[14px] font-bold">
              <LiveText value={primary.senderName || primary.title} onCommit={(val) => updateItem(primary.id, { title: val, senderName: val })} />
            </div>
            <p className="text-[13px] opacity-90 leading-snug">
              <LiveText value={primary.body} onCommit={(val) => updateItem(primary.id, { body: val })} multiline />
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {quickReplies.map((qr, idx) => (
            <span key={idx} className="px-2.5 py-1 rounded-full bg-[#007AFF]/15 text-[#007AFF] text-[11px] font-semibold">
              <LiveText
                value={qr}
                onCommit={(val) =>
                  updateItem(primary.id, {
                    quickReplies: quickReplies.map((q, i) => (i === idx ? val : q)),
                  })
                }
              />
            </span>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <div className={`flex-1 rounded-full px-3.5 py-2 text-[12.5px] opacity-75 ${isDark ? 'bg-white/10' : 'bg-slate-100'}`}>
            <LiveText value={primary.replyPlaceholder || 'Write a reply...'} onCommit={(val) => updateItem(primary.id, { replyPlaceholder: val })} />
          </div>
          <div className="w-8 h-8 rounded-full bg-[#007AFF] text-white flex items-center justify-center shrink-0">
            <Send className="w-3.5 h-3.5" />
          </div>
        </div>
      </div>
      {style.showBottomPanel && <SafeAreaHomeBar isDark={isDark} />}
    </div>
  );
}
