import React from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookOpen,
  Clock,
  Download,
  EyeOff,
  FileText,
  Globe,
  History,
  Lock,
  Mic,
  MoreVertical,
  Pause,
  Plus,
  RotateCw,
  Search,
  Share,
  ShieldCheck,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { Panel } from '../../types/studio';
import { AndroidStatusBar, IosStatusBar, SafeAreaHomeBar } from './sharedPrimitives';
import { EditableComponent, EditableImage, LiveText, LiveUiLabel, useLiveEdit } from './LiveEditContext';

export function BrowserTemplatesRenderer({ panel }: { panel: Panel }) {
  const { payload, style, skin } = panel;
  const isDark = panel.appearance === 'dark';
  const { onUpdatePayload, onUpdateStyle, editable } = useLiveEdit();

  const tabs = payload.browserTabs || [
    { id: 'tb1', title: 'Midnight Express — News', url: 'auverse.news/midnight', active: true },
    { id: 'tb2', title: 'Campus Forum Thread', url: 'forum.uni.edu/t/408' },
    { id: 'tb3', title: 'Tracklist Archive', url: 'music.au/setlist' },
    { id: 'tb4', title: 'Train Timetable', url: 'rail.city/line-4' },
  ];

  const bookmarks = payload.browserBookmarks || [
    { id: 'bm1', label: 'Mail', url: 'mail.au', color: '#EA4335' },
    { id: 'bm2', label: 'Campus', url: 'uni.edu', color: '#2563EB' },
    { id: 'bm3', label: 'Music', url: 'sound.au', color: '#10B981' },
    { id: 'bm4', label: 'Maps', url: 'maps.au', color: '#F59E0B' },
  ];

  // 1. iOS BROWSER STYLE (Bottom floating Safari pill, AA reader icon, Share & Tabs)
  if (skin === 'browser-ios') {
    return (
      <div className={`w-full min-h-[540px] flex flex-col justify-between select-none ${isDark ? 'bg-[#121214] text-white' : 'bg-[#F9FAFB] text-slate-900'}`}>
        <div>
          {style.showStatusBar && <IosStatusBar time={style.statusBarTime} isDark={isDark} style={style} />}
          {/* Page Viewport */}
          <div className="p-4 space-y-3">
            <div className="text-[11px] font-bold uppercase tracking-wider text-sky-500">
              <LiveText value={payload.browserUrl || 'auverse.news/article'} onCommit={(val) => onUpdatePayload({ browserUrl: val })} />
            </div>
            <h2 className="text-[20px] font-extrabold leading-tight">
              <LiveText componentId="ios-b-title" value={payload.browserTitle || 'Late Train Arrivals Delayed Across Downtown Line'} onCommit={(val) => onUpdatePayload({ browserTitle: val })} />
            </h2>
            {(payload.postMediaUrl || editable) && (
              <EditableImage
                componentId="ios-b-hero"
                src={payload.postMediaUrl}
                alt="Article"
                onChangeUrl={(url) => onUpdatePayload({ postMediaUrl: url })}
                className="w-full h-36 rounded-2xl overflow-hidden bg-current/[0.06]"
                imgClassName="w-full h-36 object-cover"
                placeholder="Add article photo"
              />
            )}
            <p className="text-[13.5px] leading-relaxed opacity-85">
              <LiveText
                componentId="ios-b-body"
                value={payload.browserPageBody || 'Commuters heading past North Station reported clear skies and nearly empty platforms after 11:30 PM as maintenance crews finished signal checks.'}
                onCommit={(val) => onUpdatePayload({ browserPageBody: val })}
                multiline
              />
            </p>
          </div>
        </div>

        {/* Safari Bottom Floating Pill + Nav Toolbar */}
        <EditableComponent componentId="ios-b-bar" label="Bottom Address Pill" className={`px-3.5 pt-2 pb-2 border-t ${isDark ? 'bg-zinc-900/95 border-white/10' : 'bg-white/95 border-slate-200'}`}>
          <div className={`rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-2 shadow-sm mb-2.5 ${isDark ? 'bg-zinc-800' : 'bg-slate-100'}`}>
            <LiveUiLabel labelKey="browser-ios-aa" fallback="AA" className="text-[12px] font-serif font-bold opacity-75" />
            <div className="flex items-center gap-1.5 min-w-0">
              <Lock className="w-3 h-3 opacity-60 shrink-0" />
              <LiveText
                value={payload.browserUrl || 'auverse.news'}
                onCommit={(val) => onUpdatePayload({ browserUrl: val })}
                className="text-[13px] font-medium truncate"
              />
            </div>
            <RotateCw className="w-3.5 h-3.5 opacity-70 shrink-0" />
          </div>
          <div className="flex items-center justify-around text-[#007AFF] pb-1">
            <ArrowLeft className="w-5 h-5" />
            <ArrowRight className="w-5 h-5 opacity-40" />
            <Share className="w-5 h-5" />
            <BookOpen className="w-5 h-5" />
            <div className="w-5 h-5 rounded border-[1.75px] border-current text-[10px] font-bold flex items-center justify-center">
              <LiveUiLabel labelKey="browser-tab-badge" fallback={String(tabs.length)} />
            </div>
          </div>
          {style.showBottomPanel && <SafeAreaHomeBar isDark={isDark} />}
        </EditableComponent>
      </div>
    );
  }

  // 2. ANDROID BROWSER STYLE (Top Material pill omnibox, HTTPS shield, square tab count, 3-dot menu)
  if (skin === 'browser-android') {
    return (
      <div className={`w-full min-h-[540px] flex flex-col justify-between select-none ${isDark ? 'bg-[#1A1C1E] text-[#E2E2E6]' : 'bg-white text-slate-900'}`}>
        <div>
          {style.showStatusBar && <AndroidStatusBar time={style.statusBarTime} isDark={isDark} style={style} />}
          {/* Top Material Omnibox */}
          <EditableComponent componentId="and-b-bar" label="Material Omnibox" className={`px-3 py-2 flex items-center gap-2 border-b ${isDark ? 'border-white/10' : 'border-slate-200'}`}>
            <div className={`flex-1 rounded-full px-3 py-2 flex items-center gap-2 ${isDark ? 'bg-[#2B2F36]' : 'bg-[#EEF2F7]'}`}>
              <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
              <LiveText
                value={payload.browserUrl || 'https://m.auverse.org/search'}
                onCommit={(val) => onUpdatePayload({ browserUrl: val })}
                className="text-[12.5px] truncate flex-1"
              />
              <Star className="w-3.5 h-3.5 opacity-60 shrink-0" />
            </div>
            <div className="w-6 h-6 rounded-md border-2 border-current text-[11px] font-extrabold flex items-center justify-center shrink-0">
              <LiveUiLabel labelKey="browser-tab-badge" fallback={String(tabs.length)} />
            </div>
            <MoreVertical className="w-4 h-4 opacity-75 shrink-0" />
          </EditableComponent>

          <div className="p-4 space-y-3">
            <div className="flex items-center gap-2 text-[11.5px] opacity-65">
              <Globe className="w-3.5 h-3.5" />
              <LiveUiLabel labelKey="browser-reader-mode" fallback="Mobile Reader Mode" />
            </div>
            <h2 className="text-[19px] font-bold leading-snug">
              <LiveText value={payload.browserTitle || 'City Night Bus Routes Extended for Weekend'} onCommit={(val) => onUpdatePayload({ browserTitle: val })} />
            </h2>
            <p className="text-[13.5px] leading-relaxed opacity-85">
              <LiveText
                value={payload.browserPageBody || 'All express lines connecting campus and riverfront terminals will run every 15 minutes through Sunday morning.'}
                onCommit={(val) => onUpdatePayload({ browserPageBody: val })}
                multiline
              />
            </p>
          </div>
        </div>
        <div className="py-2 flex justify-center">
          <div className="w-24 h-1 rounded-full bg-current opacity-30" />
        </div>
      </div>
    );
  }

  // 3. DESKTOP BROWSER (Window chrome, traffic lights, multi-tab strip, nav arrows, bookmark bar)
  if (skin === 'browser-desktop') {
    return (
      <div className={`w-full select-none ${isDark ? 'bg-[#1E1F22] text-slate-100' : 'bg-white text-slate-900'}`}>
        {/* Window Tab Strip */}
        <div className={`px-3 pt-2.5 flex items-center gap-2 ${isDark ? 'bg-[#111215]' : 'bg-slate-200/80'}`}>
          <div className="flex items-center gap-1.5 mr-2 shrink-0 pb-2">
            <span className="w-2.5 h-2.5 rounded-full bg-[#FF5F56]" />
            <span className="w-2.5 h-2.5 rounded-full bg-[#FFBD2E]" />
            <span className="w-2.5 h-2.5 rounded-full bg-[#27C93F]" />
          </div>
          <div className="flex items-end gap-1 overflow-x-auto flex-1">
            {tabs.slice(0, 3).map((tb, idx) => (
              <div
                key={tb.id}
                className={`px-3 py-1.5 rounded-t-xl text-[11.5px] font-medium flex items-center gap-2 max-w-[155px] ${
                  idx === 0
                    ? isDark
                      ? 'bg-[#1E1F22] text-white'
                      : 'bg-white text-slate-900 shadow-sm'
                    : 'opacity-65'
                }`}
              >
                <Globe className="w-3 h-3 shrink-0 text-sky-400" />
                <LiveText
                  value={tb.title}
                  onCommit={(val) =>
                    onUpdatePayload({
                      browserTabs: tabs.map((t) => (t.id === tb.id ? { ...t, title: val } : t)),
                    })
                  }
                  className="truncate"
                />
                <X className="w-3 h-3 opacity-60 shrink-0" />
              </div>
            ))}
            <Plus className="w-3.5 h-3.5 mb-2 ml-1 opacity-70 shrink-0" />
          </div>
        </div>

        {/* Nav Arrows + Omnibox */}
        <div className={`px-3 py-2 flex items-center gap-2 border-b ${isDark ? 'border-white/10' : 'border-slate-200'}`}>
          <div className="flex items-center gap-1.5 opacity-75">
            <ArrowLeft className="w-4 h-4" />
            <ArrowRight className="w-4 h-4 opacity-50" />
            <RotateCw className="w-3.5 h-3.5" />
          </div>
          <div className={`flex-1 rounded-full px-3 py-1 flex items-center gap-2 text-[12px] ${isDark ? 'bg-[#111215]' : 'bg-slate-100'}`}>
            <Lock className="w-3 h-3 text-emerald-500 shrink-0" />
            <LiveText value={payload.browserUrl || 'https://auverse.studio/archive'} onCommit={(val) => onUpdatePayload({ browserUrl: val })} className="truncate flex-1" />
            <Star className="w-3.5 h-3.5 opacity-55" />
          </div>
        </div>

        {/* Bookmark Strip */}
        <div className={`px-3 py-1.5 flex items-center gap-3 text-[11px] border-b ${isDark ? 'border-white/10 text-slate-300' : 'border-slate-200 text-slate-600'}`}>
          {bookmarks.map((bm) => (
            <span key={bm.id} className="inline-flex items-center gap-1 shrink-0">
              <Bookmark className="w-3 h-3" style={{ color: bm.color || '#38BDF8' }} />
              <LiveText
                value={bm.label}
                onCommit={(val) =>
                  onUpdatePayload({
                    browserBookmarks: bookmarks.map((b) => (b.id === bm.id ? { ...b, label: val } : b)),
                  })
                }
              />
            </span>
          ))}
        </div>

        {/* Desktop Page Canvas */}
        <div className="p-5 space-y-3">
          <h2 className="text-[20px] font-bold">
            <LiveText value={payload.browserTitle || 'AUVERSE Community Archive'} onCommit={(val) => onUpdatePayload({ browserTitle: val })} />
          </h2>
          <p className="text-[13.5px] leading-relaxed opacity-85">
            <LiveText value={payload.browserPageBody || 'Browse curated chapters, character dossiers, and verified timeline records from the AU.'} onCommit={(val) => onUpdatePayload({ browserPageBody: val })} multiline />
          </p>
        </div>
      </div>
    );
  }

  // 4. TABS PAGE (2-column open tab cards + New Tab)
  if (skin === 'browser-tabs') {
    return (
      <div className={`w-full min-h-[540px] flex flex-col justify-between select-none ${isDark ? 'bg-[#0F1117] text-white' : 'bg-slate-100 text-slate-900'}`}>
        <div>
          {style.showStatusBar && <IosStatusBar time={style.statusBarTime} isDark={isDark} style={style} />}
          <div className="px-4 py-3 flex items-center justify-between">
            <LiveUiLabel labelKey="browser-tabs-header" fallback={`${tabs.length} Tabs`} className="text-[16px] font-bold" />
            <LiveUiLabel labelKey="browser-close-all" fallback="Close All" className="text-[12px] font-semibold text-sky-400" />
          </div>
          <div className="px-3.5 grid grid-cols-2 gap-3 pb-4">
            {tabs.map((tb, idx) => (
              <div
                key={tb.id}
                className={`rounded-2xl overflow-hidden border ${
                  idx === 0 ? 'ring-2 ring-sky-400 border-sky-400/50' : 'border-current/15'
                } ${isDark ? 'bg-[#1A1D26]' : 'bg-white'}`}
              >
                <div className="px-2.5 py-2 flex items-center justify-between border-b border-current/10 text-[11px] font-semibold">
                  <LiveText
                    value={tb.title}
                    onCommit={(val) =>
                      onUpdatePayload({
                        browserTabs: tabs.map((t) => (t.id === tb.id ? { ...t, title: val } : t)),
                      })
                    }
                    className="truncate"
                  />
                  <X className="w-3.5 h-3.5 opacity-60 shrink-0" />
                </div>
                <div className="p-2.5 h-24 flex flex-col justify-between">
                  <div className="text-[10px] opacity-60 truncate">
                    <LiveText
                      value={tb.url}
                      onCommit={(val) =>
                        onUpdatePayload({
                          browserTabs: tabs.map((t) => (t.id === tb.id ? { ...t, url: val } : t)),
                        })
                      }
                    />
                  </div>
                  <div className="space-y-1.5 opacity-25">
                    <div className="h-2 rounded bg-current w-4/5" />
                    <div className="h-2 rounded bg-current w-2/3" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className={`px-5 py-3 flex items-center justify-between border-t border-current/10 ${isDark ? 'bg-[#141720]' : 'bg-white'}`}>
          <LiveUiLabel labelKey="browser-private-btn" fallback="Private" className="text-[13px] font-semibold opacity-75" />
          <div className="w-9 h-9 rounded-full bg-sky-500 text-white flex items-center justify-center shadow-lg">
            <Plus className="w-5 h-5" />
          </div>
          <LiveUiLabel labelKey="browser-done-btn" fallback="Done" className="text-[13px] font-bold text-sky-400" />
        </div>
        {style.showBottomPanel && <SafeAreaHomeBar isDark={isDark} />}
      </div>
    );
  }

  // 5. PRIVATE BROWSING (Stealth dark purple-slate incognito view)
  if (skin === 'browser-private') {
    return (
      <div className="w-full min-h-[540px] bg-[#14111D] text-slate-100 flex flex-col justify-between select-none">
        <div>
          {style.showStatusBar && <IosStatusBar time={style.statusBarTime} isDark style={style} />}
          <div className="px-4 py-2.5 flex items-center justify-between border-b border-purple-400/15">
            <span className="px-2.5 py-1 rounded-full bg-purple-500/20 text-purple-300 text-[11px] font-bold flex items-center gap-1.5">
              <EyeOff className="w-3.5 h-3.5" />
              <LiveUiLabel labelKey="browser-private-pill" fallback="Private Mode" />
            </span>
            <MoreVertical className="w-4 h-4 opacity-70" />
          </div>

          <div className="p-5 flex flex-col items-center text-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-purple-500/15 border border-purple-400/30 flex items-center justify-center">
              <EyeOff className="w-8 h-8 text-purple-300" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-[18px] font-extrabold">
                <LiveText value={payload.browserTitle || 'You are browsing privately'} onCommit={(val) => onUpdatePayload({ browserTitle: val })} />
              </h3>
              <p className="text-[12.5px] text-slate-300 leading-relaxed max-w-[290px]">
                <LiveText
                  value={payload.browserPageBody || 'Pages you view in Private tabs will not appear in your browser history or cookie store.'}
                  onCommit={(val) => onUpdatePayload({ browserPageBody: val })}
                  multiline
                />
              </p>
            </div>

            <div className="w-full rounded-full bg-white/10 border border-purple-400/25 px-4 py-2.5 flex items-center gap-2 text-[13px]">
              <Search className="w-4 h-4 text-purple-300 shrink-0" />
              <LiveText
                value={payload.searchQuery || 'Search privately or enter URL...'}
                onCommit={(val) => onUpdatePayload({ searchQuery: val })}
                className="flex-1 text-left"
              />
            </div>

            <div className="w-full rounded-2xl bg-purple-950/40 border border-purple-400/20 p-3 text-left flex items-center justify-between text-[12px]">
              <span className="flex items-center gap-2 text-purple-200 font-semibold">
                <ShieldCheck className="w-4 h-4 text-purple-300" />
                <LiveUiLabel labelKey="browser-trackers-label" fallback="Trackers blocked" />
              </span>
              <LiveUiLabel labelKey="browser-trackers-count" fallback="24 blocked" className="font-mono-nums font-bold text-purple-300" />
            </div>
          </div>
        </div>
        {style.showBottomPanel && <SafeAreaHomeBar isDark />}
      </div>
    );
  }

  // 6. DOWNLOAD MANAGER
  if (skin === 'browser-downloads') {
    const downloads = payload.browserDownloads || [
      { id: 'd1', filename: 'episode_04_final_cut.mp4', size: '148 MB', progress: 74, status: 'Downloading · 12s left' },
      { id: 'd2', filename: 'campus_map_night.pdf', size: '4.2 MB', progress: 100, status: 'Completed' },
      { id: 'd3', filename: 'voice_memo_backup.zip', size: '38.6 MB', progress: 42, status: 'Paused' },
    ];
    return (
      <div className={`w-full select-none ${isDark ? 'bg-[#0F172A] text-white' : 'bg-white text-slate-900'}`}>
        {style.showStatusBar && <IosStatusBar time={style.statusBarTime} isDark={isDark} style={style} />}
        <div className="px-4 py-3 flex items-center justify-between border-b border-current/10">
          <div className="flex items-center gap-2 font-bold text-[16px]">
            <Download className="w-5 h-5 text-emerald-500" />
            <LiveUiLabel labelKey="browser-downloads-title" fallback="Downloads" />
          </div>
          <LiveUiLabel labelKey="browser-clear-completed" fallback="Clear Completed" className="text-[12px] font-semibold text-sky-400" />
        </div>

        <div className="p-4 space-y-3">
          {downloads.map((dl) => (
            <div key={dl.id} className={`rounded-2xl p-3 border space-y-2 ${isDark ? 'bg-white/[0.04] border-white/10' : 'bg-slate-50 border-slate-200'}`}>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center shrink-0">
                    <FileText className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[13px] font-bold truncate">
                      <LiveText
                        value={dl.filename}
                        onCommit={(val) =>
                          onUpdatePayload({
                            browserDownloads: downloads.map((d) => (d.id === dl.id ? { ...d, filename: val } : d)),
                          })
                        }
                      />
                    </div>
                    <div className="text-[11px] opacity-65 flex items-center gap-1.5">
                      <LiveText
                        value={dl.size}
                        onCommit={(val) =>
                          onUpdatePayload({
                            browserDownloads: downloads.map((d) => (d.id === dl.id ? { ...d, size: val } : d)),
                          })
                        }
                      />
                      <span>·</span>
                      <LiveText
                        value={dl.status}
                        onCommit={(val) =>
                          onUpdatePayload({
                            browserDownloads: downloads.map((d) => (d.id === dl.id ? { ...d, status: val } : d)),
                          })
                        }
                      />
                    </div>
                  </div>
                </div>
                <Pause className="w-4 h-4 opacity-60 shrink-0" />
              </div>
              <div className="h-1.5 rounded-full bg-current/15 overflow-hidden">
                <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${dl.progress}%` }} />
              </div>
            </div>
          ))}
        </div>
        {style.showBottomPanel && <SafeAreaHomeBar isDark={isDark} />}
      </div>
    );
  }

  // 7. BROWSER HISTORY
  if (skin === 'browser-history') {
    const history = payload.browserHistory || [
      { id: 'h1', title: 'Midnight Express — Live Updates', url: 'auverse.news/live', time: '1:48 AM' },
      { id: 'h2', title: 'How to fix a broken Polaroid shutter', url: 'camera.guide/polaroid', time: '1:15 AM' },
      { id: 'h3', title: 'Last Train Timetable · Platform 3', url: 'rail.city/schedules', time: '11:52 PM' },
      { id: 'h4', title: 'The 1975 — About You Lyrics', url: 'lyrics.au/about-you', time: '11:20 PM' },
    ];
    return (
      <div className={`w-full select-none ${isDark ? 'bg-[#121316] text-white' : 'bg-white text-slate-900'}`}>
        {style.showStatusBar && <IosStatusBar time={style.statusBarTime} isDark={isDark} style={style} />}
        <div className="px-4 py-3 flex items-center justify-between border-b border-current/10">
          <div className="flex items-center gap-2 font-bold text-[16px]">
            <History className="w-5 h-5 text-sky-500" />
            <LiveUiLabel labelKey="browser-history-title" fallback="History" />
          </div>
          <LiveUiLabel labelKey="browser-clear-history" fallback="Clear browsing data" className="text-[12px] text-rose-400 font-semibold" />
        </div>

        <div className="px-4 py-2.5">
          <div className={`rounded-xl px-3 py-2 flex items-center gap-2 text-[12.5px] opacity-75 ${isDark ? 'bg-zinc-900' : 'bg-slate-100'}`}>
            <Search className="w-4 h-4 shrink-0" />
            <LiveText
              value={style.unsentDraft || 'Search history'}
              onCommit={(val) => onUpdateStyle({ unsentDraft: val })}
              className="flex-1"
            />
          </div>
        </div>

        <div className="px-4 pb-4 space-y-1">
          <LiveUiLabel labelKey="browser-history-day" fallback="Today" as="div" className="text-[11px] font-bold uppercase tracking-wider opacity-55 pb-1" />
          {history.map((item) => (
            <div key={item.id} className="py-2.5 flex items-center justify-between gap-2 border-b border-current/[0.06]">
              <div className="flex items-center gap-2.5 min-w-0">
                <Clock className="w-4 h-4 opacity-45 shrink-0" />
                <div className="min-w-0">
                  <div className="text-[13px] font-semibold truncate">
                    <LiveText
                      value={item.title}
                      onCommit={(val) =>
                        onUpdatePayload({
                          browserHistory: history.map((h) => (h.id === item.id ? { ...h, title: val } : h)),
                        })
                      }
                    />
                  </div>
                  <div className="text-[11px] opacity-60 truncate">
                    <LiveText
                      value={item.url}
                      onCommit={(val) =>
                        onUpdatePayload({
                          browserHistory: history.map((h) => (h.id === item.id ? { ...h, url: val } : h)),
                        })
                      }
                    />
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <LiveText
                  value={item.time}
                  onCommit={(val) =>
                    onUpdatePayload({
                      browserHistory: history.map((h) => (h.id === item.id ? { ...h, time: val } : h)),
                    })
                  }
                  className="text-[10.5px] opacity-55 font-mono-nums"
                />
                <Trash2 className="w-3.5 h-3.5 opacity-40" />
              </div>
            </div>
          ))}
        </div>
        {style.showBottomPanel && <SafeAreaHomeBar isDark={isDark} />}
      </div>
    );
  }

  // 8. NEW TAB PAGE
  if (skin === 'browser-newtab') {
    return (
      <div
        className="w-full min-h-[540px] text-white flex flex-col justify-between select-none"
        style={{
          background: style.wallpaperUrl
            ? `url(${style.wallpaperUrl}) center/cover`
            : 'linear-gradient(155deg, #0F172A 0%, #1E293B 50%, #0C4A6E 100%)',
        }}
      >
        {style.showStatusBar && <IosStatusBar time={style.statusBarTime} isDark style={style} />}
        <div className="p-5 space-y-6 my-auto">
          <div className="text-center space-y-1">
            <div className="text-[36px] font-bold tracking-tight tabular-nums">
              <LiveText value={payload.lockTime || '2:14'} onCommit={(val) => onUpdatePayload({ lockTime: val })} />
            </div>
            <div className="text-[12px] text-sky-200/80">
              <LiveText value={payload.browserTitle || 'AUVERSE Start Page'} onCommit={(val) => onUpdatePayload({ browserTitle: val })} />
            </div>
          </div>

          <div className="rounded-full bg-white/15 backdrop-blur-xl border border-white/25 px-4 py-3 flex items-center gap-2.5 shadow-xl">
            <Search className="w-4 h-4 text-sky-300 shrink-0" />
            <LiveText
              value={payload.searchQuery || 'Search the web or type a URL'}
              onCommit={(val) => onUpdatePayload({ searchQuery: val })}
              className="flex-1 text-[13.5px]"
            />
            <Mic className="w-4 h-4 text-white/75 shrink-0" />
          </div>

          <div>
            <LiveUiLabel labelKey="browser-favorites" fallback="Favorites" as="div" className="text-[11px] font-bold uppercase tracking-wider text-white/65 mb-3" />
            <div className="grid grid-cols-4 gap-3 text-center">
              {bookmarks.map((bm) => (
                <div key={bm.id} className="flex flex-col items-center gap-1.5">
                  <div
                    className="w-12 h-12 rounded-2xl flex items-center justify-center font-extrabold text-white shadow-lg border border-white/15"
                    style={{ backgroundColor: bm.color || '#38BDF8' }}
                  >
                    {bm.label.slice(0, 1).toUpperCase()}
                  </div>
                  <LiveText
                    value={bm.label}
                    onCommit={(val) =>
                      onUpdatePayload({
                        browserBookmarks: bookmarks.map((b) => (b.id === bm.id ? { ...b, label: val } : b)),
                      })
                    }
                    className="text-[11px] font-medium truncate max-w-full"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
        {style.showBottomPanel && <SafeAreaHomeBar isDark />}
      </div>
    );
  }

  // 9. SEARCH RESULTS (google-search)
  const suggestions = payload.browserSuggestions || [
    'last train platform 4 schedule',
    'midnight diner near north campus',
  ];
  const engineName = payload.uiLabels?.['browser-search-engine'] ?? 'Search';
  return (
    <div className={`w-full select-none ${isDark ? 'bg-[#171717] text-white' : 'bg-white text-slate-900'}`}>
      {style.showStatusBar && <IosStatusBar time={style.statusBarTime} isDark={isDark} style={style} />}
      <div className="p-4 space-y-3.5">
        <div className="text-center text-[22px] font-bold tracking-tight">
          <LiveUiLabel
            labelKey="browser-search-engine"
            fallback={engineName}
            className="bg-gradient-to-r from-[#4285F4] via-[#EA4335] to-[#34A853] bg-clip-text text-transparent font-extrabold"
          />
        </div>

        <div className={`rounded-full px-4 py-2.5 flex items-center gap-2.5 border ${isDark ? 'bg-[#262626] border-white/10' : 'bg-slate-50 border-slate-200 shadow-sm'}`}>
          <Search className="w-4 h-4 opacity-60 shrink-0" />
          <LiveText
            componentId="gs-query"
            value={payload.searchQuery}
            onCommit={(val) => onUpdatePayload({ searchQuery: val })}
            className="text-[14px] flex-1 truncate"
          />
          <Mic className="w-4 h-4 text-[#4285F4] shrink-0" />
        </div>

        <div className="flex items-center gap-4 text-[12px] font-semibold border-b border-current/10 pb-2">
          <LiveUiLabel labelKey="browser-tab-all" fallback="All" className="text-[#4285F4] border-b-2 border-[#4285F4] pb-1" />
          <LiveUiLabel labelKey="browser-tab-images" fallback="Images" className="opacity-60" />
          <LiveUiLabel labelKey="browser-tab-news" fallback="News" className="opacity-60" />
          <LiveUiLabel labelKey="browser-tab-videos" fallback="Videos" className="opacity-60" />
        </div>

        {/* Editable Search Suggestions */}
        <div className="flex flex-wrap gap-1.5">
          {suggestions.map((sg, idx) => (
            <span
              key={idx}
              className={`px-2.5 py-1 rounded-full text-[11px] flex items-center gap-1 ${
                isDark ? 'bg-white/10 text-slate-200' : 'bg-slate-100 text-slate-700'
              }`}
            >
              <Search className="w-3 h-3 opacity-60" />
              <LiveText
                value={sg}
                onCommit={(val) =>
                  onUpdatePayload({
                    browserSuggestions: suggestions.map((s, i) => (i === idx ? val : s)),
                  })
                }
              />
            </span>
          ))}
        </div>

        <div className="space-y-3.5 pt-1">
          {payload.searchResults.map((res) => (
            <div key={res.id} className="space-y-0.5">
              <div className="text-[11px] opacity-60 truncate">
                <LiveText
                  value={res.url}
                  onCommit={(val) =>
                    onUpdatePayload({
                      searchResults: payload.searchResults.map((r) => (r.id === res.id ? { ...r, url: val } : r)),
                    })
                  }
                />
              </div>
              <div className="text-[15.5px] font-medium text-[#1A0DAB] dark:text-[#8AB4F8] leading-snug">
                <LiveText
                  value={res.title}
                  onCommit={(val) =>
                    onUpdatePayload({
                      searchResults: payload.searchResults.map((r) => (r.id === res.id ? { ...r, title: val } : r)),
                    })
                  }
                />
              </div>
              <p className="text-[12.5px] opacity-75 leading-snug">
                <LiveText
                  value={res.snippet}
                  onCommit={(val) =>
                    onUpdatePayload({
                      searchResults: payload.searchResults.map((r) => (r.id === res.id ? { ...r, snippet: val } : r)),
                    })
                  }
                  multiline
                />
              </p>
            </div>
          ))}
        </div>
      </div>
      {style.showBottomPanel && <SafeAreaHomeBar isDark={isDark} />}
    </div>
  );
}
