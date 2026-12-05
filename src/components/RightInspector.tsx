import React, { useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  BellPlus,
  Clock,
  Copy,
  Eye,
  EyeOff,
  Group,
  Image as ImageIcon,
  Layers,
  Lock,
  Mic,
  Paintbrush,
  Phone,
  Plus,
  RotateCw,
  Send,
  Sparkles,
  Trash2,
  Ungroup,
  Unlock,
  Upload,
  Video,
  X,
} from 'lucide-react';
import { useStudioStore } from '../store/useStudioStore';
import {
  ChatDesignVariant,
  ChatMessage,
  ColorOverrideOption,
  ComponentTransformStyle,
  MediaAsset,
  NoteEntry,
  NotificationItem,
  OverlayElement,
  OverlayElementType,
  Panel,
  PanelStyleSettings,
  PostPrivacyAudience,
  Project,
  StatusBarBatteryStyle,
  StatusBarConnection,
  StatusBarNetworkLabel,
  StatusBarPhoneTop,
  StatusBarSimMode,
  StoryHeaderAlign,
  StoryNotesVersion,
  TextSizeOption,
  XPostType,
} from '../types/studio';
import { resolveStatusBarSettings, TEMPLATE_CATALOG } from '../data/templateCatalog';
import { readAndCompressImage } from '../lib/imageUtils';
import { resolveNoteEntries } from './templates/NotesTemplatesRenderer';

const TAPBACK_OPTIONS = ['', '👍', '❤️', '😂', '😮', '😢', '‼️', '❓'];

function clampVoiceSeconds(totalSeconds: number): number {
  if (!Number.isFinite(totalSeconds)) return 12;
  return Math.max(1, Math.min(600, Math.round(totalSeconds)));
}

function parseVoiceDurationToParts(duration?: string): { minutes: number; seconds: number } {
  if (!duration) return { minutes: 0, seconds: 12 };
  const match = duration.trim().match(/^(\d{1,2}):(\d{1,2})$/);
  if (!match) return { minutes: 0, seconds: 12 };
  const rawMins = parseInt(match[1], 10);
  const rawSecs = parseInt(match[2], 10);
  const total = clampVoiceSeconds(rawMins * 60 + rawSecs);
  return {
    minutes: Math.floor(total / 60),
    seconds: total % 60,
  };
}

function formatVoiceDuration(minutes: number, seconds: number): string {
  const total = clampVoiceSeconds(minutes * 60 + seconds);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

const CALL_DURATION_PRESETS = ['0:35', '4:12', '18:30', '1:05:00'];
const TIME_SEPARATOR_PRESETS = ['Today 9:41 PM', 'Yesterday', '2 hours later'];

function getDefaultCallLabel(
  kind: 'audio-call' | 'video-call',
  status: NonNullable<ChatMessage['callStatus']> = 'ended'
): string {
  const isVideo = kind === 'video-call';
  switch (status) {
    case 'missed':
      return isVideo ? 'Missed Video Call' : 'Missed Audio Call';
    case 'declined':
      return isVideo ? 'Declined Video Call' : 'Declined Audio Call';
    case 'calling':
      return isVideo ? 'Video Calling...' : 'Calling...';
    case 'ended':
    default:
      return isVideo ? 'Video Call' : 'Audio Call';
  }
}

function MediaPhotoPicker({
  label,
  value,
  onChange,
  assets,
  onOpenCanva,
}: {
  label: string;
  value: string;
  onChange: (url: string) => void;
  assets: MediaAsset[];
  onOpenCanva: () => void;
}) {
  const [showAssets, setShowAssets] = useState(false);

  return (
    <div className="p-2.5 rounded-2xl bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 space-y-2">
      <div className="flex items-center justify-between">
        <span className="font-semibold text-slate-500 dark:text-slate-400">{label}</span>
        {value && (
          <button
            onClick={() => onChange('')}
            className="text-[11px] text-rose-400 hover:underline flex items-center gap-0.5"
          >
            <X className="w-3 h-3" /> Remove
          </button>
        )}
      </div>

      {value && (
        <div className="relative rounded-xl overflow-hidden border border-slate-200 dark:border-white/10 bg-slate-900">
          <img
            src={value}
            alt={label}
            referrerPolicy="no-referrer"
            className="w-full max-h-36 object-cover"
          />
        </div>
      )}

      <div className="grid grid-cols-3 gap-1.5">
        <label className="py-1.5 rounded-lg bg-sky-500/15 text-sky-500 dark:text-sky-300 font-semibold flex items-center justify-center gap-1 cursor-pointer hover:bg-sky-500/25">
          <Upload className="w-3 h-3" /> Upload
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              const url = await readAndCompressImage(f, { maxDimension: 1080, quality: 0.86 });
              onChange(url);
              e.target.value = '';
            }}
          />
        </label>
        <button
          onClick={() => setShowAssets((v) => !v)}
          className="py-1.5 rounded-lg bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 font-medium hover:border-sky-400"
        >
          Assets ({assets.length})
        </button>
        <button
          onClick={onOpenCanva}
          className="py-1.5 rounded-lg bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 font-medium flex items-center justify-center gap-1 hover:border-sky-400 text-sky-400"
        >
          <Sparkles className="w-3 h-3" /> Canva
        </button>
      </div>

      {showAssets && (
        <div className="grid grid-cols-4 gap-1.5 max-h-28 overflow-y-auto pt-1">
          {assets.length === 0 ? (
            <span className="col-span-full text-[11px] text-slate-400 text-center py-2">
              Upload images in the Assets tab first.
            </span>
          ) : (
            assets.map((a) => (
              <button
                key={a.id}
                onClick={() => {
                  onChange(a.url);
                  setShowAssets(false);
                }}
                className="aspect-square rounded-lg overflow-hidden border border-white/10 hover:border-sky-400"
                title={a.name}
              >
                <img
                  src={a.url}
                  alt={a.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </button>
            ))
          )}
        </div>
      )}

      <input
        value={value.startsWith('data:') ? '' : value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Or paste photo URL..."
        className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 outline-none text-[11px]"
      />
    </div>
  );
}

const DARK_PURPLE_CARD_CLASS =
  'p-3.5 rounded-2xl bg-slate-50/90 dark:bg-[#17112e]/90 border border-slate-200 dark:border-purple-400/20 space-y-3.5';
const SECTION_TITLE_CLASS =
  'text-[10.5px] font-bold uppercase tracking-[0.09em] text-slate-600 dark:text-purple-200';
const FIELD_LABEL_CLASS =
  'block text-[10.5px] font-bold uppercase tracking-wider text-slate-500 dark:text-purple-200/80 mb-1.5';
const HELPER_TEXT_CLASS =
  'mt-1 text-[11px] leading-snug text-slate-500 dark:text-purple-200/55';
const PURPLE_INPUT_CLASS =
  'w-full min-h-[38px] px-2.5 py-2 rounded-xl bg-white dark:bg-[#0e0a1d] border border-slate-200 dark:border-purple-400/20 text-slate-900 dark:text-purple-50 text-xs outline-none focus:border-violet-400';

function PurpleSegmentedControl<T extends string | number | boolean>({
  value,
  options,
  onChange,
  gridClass = 'grid-cols-2',
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (val: T) => void;
  gridClass?: string;
}) {
  return (
    <div
      className={`grid ${gridClass} gap-1 p-1 rounded-xl bg-slate-200/75 dark:bg-[#0e0a1d] border border-slate-200/80 dark:border-purple-400/15`}
    >
      {options.map((opt) => {
        const active = value === opt.value;
        return (
          <button
            key={String(opt.value)}
            type="button"
            onClick={() => onChange(opt.value)}
            className={`min-h-[38px] rounded-lg px-2 py-1.5 text-[11.5px] font-semibold leading-tight transition-all flex items-center justify-center text-center ${
              active
                ? 'bg-violet-600 text-white shadow-sm dark:bg-violet-500/35 dark:text-purple-50 dark:ring-1 dark:ring-violet-400/70'
                : 'text-slate-600 dark:text-purple-200/65 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

const NETWORK_OPTIONS: StatusBarNetworkLabel[] = ['5G', '4.5G', '4G', 'LTE', '3G'];

function PhoneStatusBarSection({
  panelId,
  style,
  onUpdateStyle,
}: {
  panelId: string;
  style: PanelStyleSettings;
  onUpdateStyle: (panelId: string, patch: Partial<PanelStyleSettings>, pushHistory?: boolean) => void;
}) {
  const cfg = resolveStatusBarSettings(style);
  const showWifi = cfg.connection === 'wifi' || cfg.connection === 'both';
  const showMobile = cfg.connection === 'mobile' || cfg.connection === 'both';
  const isLowBattery = cfg.batteryPercent <= 20;

  return (
    <div className={DARK_PURPLE_CARD_CLASS}>
      <div className={SECTION_TITLE_CLASS}>PHONE STATUS BAR</div>

      <div>
        <span className={FIELD_LABEL_CLASS}>Show status bar</span>
        <PurpleSegmentedControl
          value={style.showStatusBar}
          options={[
            { value: false, label: 'Off' },
            { value: true, label: 'On' },
          ]}
          onChange={(val) => onUpdateStyle(panelId, { showStatusBar: val })}
        />
        <p className={HELPER_TEXT_CLASS}>
          Display a phone status bar at the top of this panel.
        </p>
      </div>

      {style.showStatusBar && (
        <>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <span className={FIELD_LABEL_CLASS}>Time</span>
              <input
                value={style.statusBarTime ?? cfg.time}
                onChange={(e) =>
                  onUpdateStyle(panelId, { statusBarTime: e.target.value }, false)
                }
                placeholder="8:46"
                className={`${PURPLE_INPUT_CLASS} tabular-nums`}
              />
            </div>
            <div>
              <span className={FIELD_LABEL_CLASS}>Carrier</span>
              <input
                value={style.statusBarCarrier ?? cfg.carrier}
                onChange={(e) =>
                  onUpdateStyle(panelId, { statusBarCarrier: e.target.value }, false)
                }
                placeholder="AUVERSE"
                className={PURPLE_INPUT_CLASS}
              />
            </div>
          </div>
          <div>
            <span className={FIELD_LABEL_CLASS}>Device Name</span>
            <input
              value={style.statusBarDeviceName ?? cfg.deviceName}
              onChange={(e) =>
                onUpdateStyle(panelId, { statusBarDeviceName: e.target.value }, false)
              }
              placeholder="AUVERSE Phone"
              className={PURPLE_INPUT_CLASS}
            />
          </div>

          <div>
            <span className={FIELD_LABEL_CLASS}>Phone top</span>
            <PurpleSegmentedControl<StatusBarPhoneTop>
              value={cfg.phoneTop}
              gridClass="grid-cols-2"
              options={[
                { value: 'none', label: 'None' },
                { value: 'notch', label: 'Notch' },
                { value: 'punch-hole', label: 'Punch hole' },
                { value: 'pill', label: 'Pill' },
              ]}
              onChange={(val) => onUpdateStyle(panelId, { statusBarPhoneTop: val })}
            />
            <p className={HELPER_TEXT_CLASS}>
              Choose the top bezel or camera cutout style.
            </p>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500 dark:text-purple-200/80">
                Battery percentage
              </span>
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] font-bold tabular-nums ${
                  isLowBattery
                    ? 'bg-rose-500/20 text-rose-500 dark:text-rose-300 ring-1 ring-rose-500/40'
                    : 'bg-violet-500/15 text-violet-700 dark:text-purple-200'
                }`}
              >
                {cfg.batteryPercent}%
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              <input
                type="range"
                min={0}
                max={100}
                value={cfg.batteryPercent}
                onChange={(e) =>
                  onUpdateStyle(
                    panelId,
                    { statusBarBatteryPercent: Number(e.target.value) },
                    false
                  )
                }
                className={`flex-1 ${isLowBattery ? 'accent-rose-500' : 'accent-violet-500'}`}
              />
              <input
                type="number"
                min={0}
                max={100}
                value={cfg.batteryPercent}
                onChange={(e) => {
                  const n = Math.min(100, Math.max(0, Number(e.target.value) || 0));
                  onUpdateStyle(panelId, { statusBarBatteryPercent: n });
                }}
                className="w-16 min-h-[38px] px-2 py-1.5 rounded-xl bg-white dark:bg-[#0e0a1d] border border-slate-200 dark:border-purple-400/20 text-center text-xs font-semibold tabular-nums outline-none focus:border-violet-400"
              />
            </div>
            <p className={HELPER_TEXT_CLASS}>
              Fill level matches percentage and turns red at 20% or below.
            </p>
          </div>

          <div>
            <span className={FIELD_LABEL_CLASS}>Battery style</span>
            <PurpleSegmentedControl<StatusBarBatteryStyle>
              value={cfg.batteryStyle}
              gridClass="grid-cols-3"
              options={[
                { value: 'inside', label: 'Number inside box' },
                { value: 'beside', label: 'Number beside icon' },
                { value: 'icon', label: 'Icon only' },
              ]}
              onChange={(val) => onUpdateStyle(panelId, { statusBarBatteryStyle: val })}
            />
            <p className={HELPER_TEXT_CLASS}>
              Pick how the battery percentage appears in the bar.
            </p>
          </div>

          <div>
            <span className={FIELD_LABEL_CLASS}>Charging</span>
            <PurpleSegmentedControl
              value={cfg.charging}
              options={[
                { value: false, label: 'No' },
                { value: true, label: 'Yes' },
              ]}
              onChange={(val) => onUpdateStyle(panelId, { statusBarCharging: val })}
            />
            <p className={HELPER_TEXT_CLASS}>
              Shows a lightning bolt icon beside the battery.
            </p>
          </div>

          <div>
            <span className={FIELD_LABEL_CLASS}>Connection</span>
            <PurpleSegmentedControl<StatusBarConnection>
              value={cfg.connection}
              gridClass="grid-cols-2"
              options={[
                { value: 'wifi', label: 'Wi-Fi' },
                { value: 'mobile', label: 'Mobile data' },
                { value: 'both', label: 'Both' },
                { value: 'airplane', label: 'Airplane mode' },
              ]}
              onChange={(val) => onUpdateStyle(panelId, { statusBarConnection: val })}
            />
            <p className={HELPER_TEXT_CLASS}>
              Choose active network icons or switch to airplane mode.
            </p>
          </div>

          {showWifi && (
            <div>
              <span className={FIELD_LABEL_CLASS}>Wi-Fi strength</span>
              <PurpleSegmentedControl<1 | 2 | 3>
                value={cfg.wifiStrength}
                gridClass="grid-cols-3"
                options={[
                  { value: 1, label: '1 bar' },
                  { value: 2, label: '2 bars' },
                  { value: 3, label: '3 bars' },
                ]}
                onChange={(val) => onUpdateStyle(panelId, { statusBarWifiStrength: val })}
              />
              <p className={HELPER_TEXT_CLASS}>
                Number of active Wi-Fi signal bars (1–3).
              </p>
            </div>
          )}

          {showMobile && (
            <>
              <div>
                <span className={FIELD_LABEL_CLASS}>SIM</span>
                <PurpleSegmentedControl<StatusBarSimMode>
                  value={cfg.simMode}
                  options={[
                    { value: 'single', label: 'Single' },
                    { value: 'dual', label: 'Dual' },
                  ]}
                  onChange={(val) => onUpdateStyle(panelId, { statusBarSimMode: val })}
                />
                <p className={HELPER_TEXT_CLASS}>
                  Display one SIM line or dual stacked cellular bars.
                </p>
              </div>

              <div>
                <span className={FIELD_LABEL_CLASS}>
                  {cfg.simMode === 'dual' ? 'SIM 1 Network' : 'Network label'}
                </span>
                <select
                  value={cfg.sim1Network}
                  onChange={(e) =>
                    onUpdateStyle(panelId, {
                      statusBarSim1Network: e.target.value as StatusBarNetworkLabel,
                    })
                  }
                  className={PURPLE_INPUT_CLASS}
                >
                  {NETWORK_OPTIONS.map((net) => (
                    <option key={net} value={net}>
                      {net}
                    </option>
                  ))}
                </select>
                <p className={HELPER_TEXT_CLASS}>
                  Carrier speed badge shown beside the signal bars.
                </p>
              </div>

              <div>
                <span className={FIELD_LABEL_CLASS}>
                  {cfg.simMode === 'dual' ? 'SIM 1 Signal strength' : 'Signal strength'}
                </span>
                <PurpleSegmentedControl<0 | 1 | 2 | 3 | 4>
                  value={cfg.sim1Signal}
                  gridClass="grid-cols-5"
                  options={[
                    { value: 0, label: '0' },
                    { value: 1, label: '1' },
                    { value: 2, label: '2' },
                    { value: 3, label: '3' },
                    { value: 4, label: '4' },
                  ]}
                  onChange={(val) => onUpdateStyle(panelId, { statusBarSim1Signal: val })}
                />
                <p className={HELPER_TEXT_CLASS}>
                  Active cellular signal bars (0–4).
                </p>
              </div>

              {cfg.simMode === 'dual' && (
                <>
                  <div>
                    <span className={FIELD_LABEL_CLASS}>SIM 2 Network</span>
                    <select
                      value={cfg.sim2Network}
                      onChange={(e) =>
                        onUpdateStyle(panelId, {
                          statusBarSim2Network: e.target.value as StatusBarNetworkLabel,
                        })
                      }
                      className={PURPLE_INPUT_CLASS}
                    >
                      {NETWORK_OPTIONS.map((net) => (
                        <option key={net} value={net}>
                          {net}
                        </option>
                      ))}
                    </select>
                    <p className={HELPER_TEXT_CLASS}>
                      Network label for your second SIM slot.
                    </p>
                  </div>

                  <div>
                    <span className={FIELD_LABEL_CLASS}>SIM 2 Signal strength</span>
                    <PurpleSegmentedControl<0 | 1 | 2 | 3 | 4>
                      value={cfg.sim2Signal}
                      gridClass="grid-cols-5"
                      options={[
                        { value: 0, label: '0' },
                        { value: 1, label: '1' },
                        { value: 2, label: '2' },
                        { value: 3, label: '3' },
                        { value: 4, label: '4' },
                      ]}
                      onChange={(val) => onUpdateStyle(panelId, { statusBarSim2Signal: val })}
                    />
                    <p className={HELPER_TEXT_CLASS}>
                      Active signal bars for SIM 2 (0–4).
                    </p>
                  </div>
                </>
              )}

              <div>
                <span className={FIELD_LABEL_CLASS}>VoLTE badge</span>
                <PurpleSegmentedControl
                  value={cfg.volte}
                  options={[
                    { value: false, label: 'Off' },
                    { value: true, label: 'On' },
                  ]}
                  onChange={(val) => onUpdateStyle(panelId, { statusBarVolte: val })}
                />
                <p className={HELPER_TEXT_CLASS}>
                  Show the compact VoLTE badge beside cellular signal.
                </p>
              </div>
            </>
          )}

          <div>
            <span className={FIELD_LABEL_CLASS}>Do Not Disturb moon</span>
            <PurpleSegmentedControl
              value={cfg.dnd}
              options={[
                { value: false, label: 'Off' },
                { value: true, label: 'On' },
              ]}
              onChange={(val) => onUpdateStyle(panelId, { statusBarDnd: val })}
            />
            <p className={HELPER_TEXT_CLASS}>
              Display a crescent moon icon beside the clock.
            </p>
          </div>
        </>
      )}

      {/* Change wallpaper -> directly opens device photo gallery */}
      <div className="pt-2 border-t border-slate-200 dark:border-purple-400/15">
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500 dark:text-purple-200/80">
            Wallpaper
          </span>
          {style.wallpaperUrl && (
            <button
              type="button"
              onClick={() => onUpdateStyle(panelId, { wallpaperUrl: '' })}
              className="text-[11px] font-semibold text-rose-400 hover:underline flex items-center gap-0.5"
            >
              <X className="w-3 h-3" /> Remove
            </button>
          )}
        </div>

        {style.wallpaperUrl && (
          <div className="mb-2 rounded-xl overflow-hidden border border-slate-200 dark:border-purple-400/20 bg-slate-900">
            <img
              src={style.wallpaperUrl}
              alt="Wallpaper preview"
              referrerPolicy="no-referrer"
              className="w-full h-24 object-cover"
            />
          </div>
        )}

        <label className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-violet-600/15 hover:bg-violet-600/25 dark:bg-violet-500/20 dark:hover:bg-violet-500/30 border border-violet-500/35 text-violet-700 dark:text-purple-100 font-semibold text-xs flex items-center justify-center gap-2 cursor-pointer transition-colors">
          <ImageIcon className="w-4 h-4 shrink-0" />
          <span>{style.wallpaperUrl ? 'Change wallpaper' : 'Choose wallpaper from gallery'}</span>
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              const url = await readAndCompressImage(f, { maxDimension: 1200, quality: 0.86 });
              onUpdateStyle(panelId, { wallpaperUrl: url });
              e.target.value = '';
            }}
          />
        </label>
        <p className={HELPER_TEXT_CLASS}>
          Opens your device photo gallery to set a background wallpaper.
        </p>
      </div>
    </div>
  );
}

export function RightInspector({ project }: { project: Project }) {
  const {
    rightTab,
    setRightTab,
    selectedPanelIds,
    selectedComponentId,
    setSelectedComponentId,
    updatePanel,
    updatePanelPayload,
    updatePanelStyle,
    updateComponentStyle,
    addOverlayElement,
    updateOverlayElement,
    duplicateOverlayElement,
    deleteOverlayElement,
    bringPanelForward,
    sendPanelBackward,
    groupSelectedPanels,
    ungroupPanel,
    setStyleModalOpen,
    setCanvaModalOpen,
    isRightInspectorOpen,
    setRightInspectorOpen,
    assets,
  } = useStudioStore();

  const panel: Panel | undefined = project.panels.find(
    (p) => p.id === selectedPanelIds[0]
  );

  const [draftMsgText, setDraftMsgText] = useState('');
  const [draftMsgPhoto, setDraftMsgPhoto] = useState('');
  const [showComposerAssets, setShowComposerAssets] = useState(false);
  const [draftSenderId, setDraftSenderId] = useState('');
  const [draftVoiceMinutes, setDraftVoiceMinutes] = useState(0);
  const [draftVoiceSeconds, setDraftVoiceSeconds] = useState(12);
  const [composerActionPanel, setComposerActionPanel] = useState<'none' | 'event' | 'time'>('none');
  const [draftEventChoice, setDraftEventChoice] = useState<'audio-call' | 'video-call' | 'voice'>(
    'audio-call'
  );
  const [draftCallStatus, setDraftCallStatus] =
    useState<NonNullable<ChatMessage['callStatus']>>('ended');
  const [draftCallDuration, setDraftCallDuration] = useState('4:12');
  const [draftCallLabel, setDraftCallLabel] = useState('');
  const [draftTimeSeparatorText, setDraftTimeSeparatorText] = useState('Today 9:41 PM');

  if (!isRightInspectorOpen) return null;

  if (!panel) {
    return (
      <aside className="fixed inset-x-0 bottom-[calc(6rem+env(safe-area-inset-bottom))] h-[38dvh] max-h-[calc(100dvh-10rem-env(safe-area-inset-bottom))] z-40 rounded-t-3xl border-t lg:static lg:inset-auto lg:h-auto lg:max-h-none lg:w-80 xl:w-88 lg:rounded-none lg:border-t-0 lg:border-l lg:z-auto lg:shadow-none border-slate-200/80 dark:border-white/12 au-glass-surface au-sheet-up lg:animate-none p-6 pt-3 lg:pt-6 flex flex-col shrink-0">
        <div className="lg:hidden w-10 h-1 rounded-full bg-slate-300/80 dark:bg-white/20 mx-auto mb-2 shrink-0" />
        <div className="flex justify-end">
          <button
            onClick={() => setRightInspectorOpen(false)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10"
            title="Close edit panel"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="flex-1 flex items-center justify-center text-center text-xs text-slate-400">
          Select a panel on the canvas to edit its content, platform skin, and visual style.
        </div>
      </aside>
    );
  }

  const { payload, style } = panel;
  const activeSenderId =
    draftSenderId || payload.povCharacterId || project.characters[0]?.id || '';

  const sameCategorySkins = TEMPLATE_CATALOG.filter(
    (t) => t.category === panel.category
  );

  const appendMessage = (type: ChatMessage['type'] = 'text', mediaUrl = '') => {
    const text = draftMsgText.trim();
    const attachedPhoto = mediaUrl || draftMsgPhoto;
    const effectiveType: ChatMessage['type'] =
      attachedPhoto && type === 'text' ? 'image' : type;
    if (!text && !attachedPhoto && effectiveType === 'text') return;
    const voiceDuration =
      effectiveType === 'voice'
        ? formatVoiceDuration(draftVoiceMinutes, draftVoiceSeconds)
        : undefined;
    const msg: ChatMessage = {
      id: `m_${Date.now().toString(36)}`,
      senderId: activeSenderId,
      text:
        effectiveType === 'voice'
          ? 'Voice Message'
          : effectiveType === 'image'
            ? text
            : text || '4:21 PM',
      type: effectiveType,
      ...(effectiveType === 'event' ? { eventKind: 'time' as const } : {}),
      ...(attachedPhoto ? { mediaUrl: attachedPhoto } : {}),
      ...(voiceDuration ? { voiceDuration } : {}),
    };
    const shouldSyncHeader =
      payload.threadType === 'direct' &&
      activeSenderId &&
      activeSenderId !== payload.povCharacterId &&
      (!payload.headerCharacterId ||
        payload.headerCharacterId === payload.povCharacterId ||
        !payload.messages.some((m) => m.senderId === payload.headerCharacterId));
    updatePanelPayload(panel.id, {
      messages: [...payload.messages, msg],
      ...(shouldSyncHeader ? { headerCharacterId: activeSenderId } : {}),
    });
    setDraftMsgText('');
    setDraftMsgPhoto('');
    setShowComposerAssets(false);
    if (effectiveType === 'voice') {
      setComposerActionPanel('none');
    }
  };

  const appendCallEvent = () => {
    if (draftEventChoice === 'voice') {
      appendMessage('voice');
      return;
    }
    const cleanDuration = draftCallDuration.trim();
    const msg: ChatMessage = {
      id: `m_${Date.now().toString(36)}`,
      senderId: activeSenderId,
      type: 'event',
      eventKind: draftEventChoice,
      callStatus: draftCallStatus,
      text: draftCallLabel.trim(),
      ...(cleanDuration ? { callDuration: cleanDuration } : {}),
    };
    const shouldSyncHeader =
      payload.threadType === 'direct' &&
      activeSenderId &&
      activeSenderId !== payload.povCharacterId &&
      (!payload.headerCharacterId ||
        payload.headerCharacterId === payload.povCharacterId ||
        !payload.messages.some((m) => m.senderId === payload.headerCharacterId));
    updatePanelPayload(panel.id, {
      messages: [...payload.messages, msg],
      ...(shouldSyncHeader ? { headerCharacterId: activeSenderId } : {}),
    });
    setDraftCallLabel('');
    setComposerActionPanel('none');
  };

  const appendTimeSeparator = () => {
    const cleanTime = draftTimeSeparatorText.trim() || 'Today 9:41 PM';
    const msg: ChatMessage = {
      id: `m_${Date.now().toString(36)}`,
      senderId: activeSenderId,
      type: 'event',
      eventKind: 'time',
      text: cleanTime,
    };
    updatePanelPayload(panel.id, { messages: [...payload.messages, msg] });
    setComposerActionPanel('none');
  };

  const moveMessage = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= payload.messages.length) return;
    const copy = [...payload.messages];
    const [item] = copy.splice(idx, 1);
    copy.splice(target, 0, item);
    updatePanelPayload(panel.id, { messages: copy });
  };

  return (
    <aside className="fixed inset-x-0 bottom-[calc(6rem+env(safe-area-inset-bottom))] h-[50dvh] max-h-[calc(100dvh-10rem-env(safe-area-inset-bottom))] z-40 rounded-t-3xl border-t lg:static lg:inset-auto lg:h-auto lg:max-h-none lg:w-80 xl:w-88 lg:rounded-none lg:border-t-0 lg:border-l lg:z-auto lg:shadow-none border-slate-200/80 dark:border-white/12 au-glass-surface au-sheet-up lg:animate-none flex flex-col shrink-0 min-h-0">
      <div className="lg:hidden w-10 h-1 rounded-full bg-slate-300/80 dark:bg-white/20 mx-auto mt-2.5 shrink-0" />
      {/* Inspector Header & Tabs */}
      <div className="p-3 border-b border-slate-200 dark:border-white/10 space-y-2.5">
        <div className="flex items-center gap-1.5">
          <input
            value={panel.title}
            onChange={(e) => updatePanel(panel.id, { title: e.target.value }, false)}
            className="flex-1 min-w-0 px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-white/5 border border-transparent focus:border-sky-500 text-sm font-semibold outline-none"
          />
          <button
            onClick={() => setRightInspectorOpen(false)}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 shrink-0"
            title="Close edit panel"
            aria-label="Close edit panel"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-white/5">
          {(
            [
              ['content', 'Content'],
              ['style', 'Style & Skin'],
              ['layout', 'Layout & FX'],
            ] as [typeof rightTab, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              onClick={() => setRightTab(id)}
              className={`py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                rightTab === id
                  ? 'bg-white dark:bg-sky-500 text-slate-900 dark:text-slate-950 shadow-sm'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-3.5 space-y-4 text-xs">
        {/* SELECTED LAYER / COMPONENT TRANSFORM & FX */}
        {selectedComponentId && (() => {
          const isOverlay = selectedComponentId.startsWith('ov:');
          const overlayId = isOverlay ? selectedComponentId.slice(3) : null;
          const overlayEl = overlayId
            ? (payload.overlayElements || []).find((o) => o.id === overlayId)
            : undefined;
          const compStyle: ComponentTransformStyle = !isOverlay
            ? style.componentStyles?.[selectedComponentId] || {}
            : {};

          if (isOverlay && !overlayEl) return null;

          const patchSelected = (patch: Partial<ComponentTransformStyle> & Partial<OverlayElement>, rec = true) => {
            if (isOverlay && overlayEl) {
              updateOverlayElement(panel.id, overlayEl.id, patch, rec);
            } else {
              updateComponentStyle(panel.id, selectedComponentId, patch, rec);
            }
          };

          const curX = isOverlay ? overlayEl!.x : compStyle.x || 0;
          const curY = isOverlay ? overlayEl!.y : compStyle.y || 0;
          const curRot = isOverlay ? overlayEl!.rotation || 0 : compStyle.rotation || 0;
          const curOp = isOverlay ? overlayEl!.opacity ?? 100 : compStyle.opacity ?? 100;
          const curBlur = isOverlay ? overlayEl!.blur || 0 : compStyle.blur || 0;
          const curZ = isOverlay ? overlayEl!.zIndex ?? 25 : compStyle.zIndex ?? 1;
          const curFont = isOverlay ? overlayEl!.fontFamily : compStyle.fontFamily;
          const curFontSize = isOverlay ? overlayEl!.fontSize : compStyle.fontSize;
          const curTextColor = isOverlay ? overlayEl!.textColor : compStyle.textColor;
          const curBg = isOverlay ? overlayEl!.bgColor : compStyle.backgroundColor;
          const curGrad = isOverlay ? overlayEl!.gradient : compStyle.gradient;
          const curShadow = isOverlay ? overlayEl!.shadow || 'none' : compStyle.shadow || 'none';
          const curAnim = isOverlay ? overlayEl!.animation || 'none' : compStyle.animation || 'none';
          const curLocked = isOverlay ? Boolean(overlayEl!.locked) : Boolean(compStyle.locked);
          const curHidden = isOverlay ? Boolean(overlayEl!.hidden) : Boolean(compStyle.hidden);

          return (
            <div className="p-3 rounded-2xl bg-sky-500/10 border border-sky-400/35 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-sky-400 truncate">
                  {isOverlay ? `Overlay: ${overlayEl!.type}` : `Element: ${selectedComponentId}`}
                </span>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => patchSelected({ locked: !curLocked })}
                    className="p-1 rounded hover:bg-white/10"
                    title={curLocked ? 'Unlock' : 'Lock'}
                  >
                    {curLocked ? <Lock className="w-3.5 h-3.5 text-amber-400" /> : <Unlock className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => patchSelected({ hidden: !curHidden })}
                    className="p-1 rounded hover:bg-white/10"
                    title={curHidden ? 'Show' : 'Hide'}
                  >
                    {curHidden ? <EyeOff className="w-3.5 h-3.5 text-amber-400" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                  {isOverlay && overlayEl && (
                    <>
                      <button
                        type="button"
                        onClick={() => duplicateOverlayElement(panel.id, overlayEl.id)}
                        className="p-1 rounded hover:bg-white/10"
                        title="Duplicate layer"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteOverlayElement(panel.id, overlayEl.id)}
                        className="p-1 rounded hover:bg-rose-500/20 text-rose-400"
                        title="Delete layer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => setSelectedComponentId(null)}
                    className="p-1 rounded hover:bg-white/10 text-slate-400"
                    title="Deselect element"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {isOverlay && overlayEl && (
                <div className="space-y-2">
                  {(overlayEl.type === 'text' || overlayEl.type === 'sticker' || overlayEl.type === 'location' || overlayEl.type === 'mention' || overlayEl.type === 'hashtag' || overlayEl.type === 'audio' || overlayEl.type === 'question') && (
                    <input
                      value={overlayEl.text || ''}
                      onChange={(e) => updateOverlayElement(panel.id, overlayEl.id, { text: e.target.value }, false)}
                      placeholder="Text / handle / location..."
                      className="w-full px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-[11px]"
                    />
                  )}
                  {(overlayEl.type === 'emoji' || overlayEl.type === 'sticker') && (
                    <input
                      value={overlayEl.emoji || ''}
                      onChange={(e) => updateOverlayElement(panel.id, overlayEl.id, { emoji: e.target.value }, false)}
                      placeholder="Emoji (e.g. ✨)"
                      className="w-full px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-[11px]"
                    />
                  )}
                  {(overlayEl.type === 'poll' || overlayEl.type === 'slider' || overlayEl.type === 'question' || overlayEl.type === 'countdown') && (
                    <input
                      value={overlayEl.prompt || ''}
                      onChange={(e) => updateOverlayElement(panel.id, overlayEl.id, { prompt: e.target.value }, false)}
                      placeholder="Prompt..."
                      className="w-full px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-[11px]"
                    />
                  )}
                  {overlayEl.type === 'poll' && (
                    <div className="grid grid-cols-2 gap-1.5">
                      <input
                        value={overlayEl.optionA || ''}
                        onChange={(e) => updateOverlayElement(panel.id, overlayEl.id, { optionA: e.target.value }, false)}
                        placeholder="Option A"
                        className="px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-[11px]"
                      />
                      <input
                        value={overlayEl.optionB || ''}
                        onChange={(e) => updateOverlayElement(panel.id, overlayEl.id, { optionB: e.target.value }, false)}
                        placeholder="Option B"
                        className="px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-[11px]"
                      />
                    </div>
                  )}
                  {overlayEl.type === 'slider' && (
                    <div className="grid grid-cols-3 gap-1.5 items-center">
                      <input
                        value={overlayEl.sliderEmoji || '🔥'}
                        onChange={(e) => updateOverlayElement(panel.id, overlayEl.id, { sliderEmoji: e.target.value }, false)}
                        className="px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-center text-[11px]"
                      />
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={overlayEl.sliderValue ?? 75}
                        onChange={(e) => updateOverlayElement(panel.id, overlayEl.id, { sliderValue: Number(e.target.value) }, false)}
                        className="col-span-2 accent-sky-500"
                      />
                    </div>
                  )}
                  {overlayEl.type === 'countdown' && (
                    <input
                      value={overlayEl.targetTime || ''}
                      onChange={(e) => updateOverlayElement(panel.id, overlayEl.id, { targetTime: e.target.value }, false)}
                      placeholder="04h : 12m"
                      className="w-full px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-[11px]"
                    />
                  )}
                  {(overlayEl.type === 'link' || overlayEl.type === 'button' || overlayEl.type === 'badge' || overlayEl.type === 'gif' || overlayEl.type === 'image' || overlayEl.type === 'video') && (
                    <input
                      value={overlayEl.label || ''}
                      onChange={(e) => updateOverlayElement(panel.id, overlayEl.id, { label: e.target.value }, false)}
                      placeholder="Label..."
                      className="w-full px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-[11px]"
                    />
                  )}
                  {(overlayEl.type === 'gif' || overlayEl.type === 'image' || overlayEl.type === 'video') && (
                    <MediaPhotoPicker
                      label="Layer Image / Media"
                      value={overlayEl.mediaUrl || ''}
                      onChange={(url) => updateOverlayElement(panel.id, overlayEl.id, { mediaUrl: url })}
                      assets={assets}
                      onOpenCanva={() => setCanvaModalOpen(true)}
                    />
                  )}
                  {(overlayEl.type === 'music-sticker' || overlayEl.type === 'music-card' || overlayEl.type === 'lyrics') && (
                    <div className="space-y-1.5">
                      {overlayEl.type !== 'lyrics' && (
                        <div className="grid grid-cols-2 gap-1.5">
                          <input
                            value={overlayEl.musicTitle || ''}
                            onChange={(e) => updateOverlayElement(panel.id, overlayEl.id, { musicTitle: e.target.value }, false)}
                            placeholder="Song title"
                            className="px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-[11px]"
                          />
                          <input
                            value={overlayEl.musicArtist || ''}
                            onChange={(e) => updateOverlayElement(panel.id, overlayEl.id, { musicArtist: e.target.value }, false)}
                            placeholder="Artist"
                            className="px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-[11px]"
                          />
                        </div>
                      )}
                      {overlayEl.type === 'lyrics' && (
                        <textarea
                          value={overlayEl.musicLyrics || ''}
                          onChange={(e) => updateOverlayElement(panel.id, overlayEl.id, { musicLyrics: e.target.value }, false)}
                          rows={2}
                          placeholder="Lyrics..."
                          className="w-full px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-[11px]"
                        />
                      )}
                    </div>
                  )}
                  {overlayEl.type === 'volume' && (
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={overlayEl.volumeLevel ?? 76}
                      onChange={(e) => updateOverlayElement(panel.id, overlayEl.id, { volumeLevel: Number(e.target.value) }, false)}
                      className="w-full accent-sky-500"
                    />
                  )}
                </div>
              )}

              <div className="grid grid-cols-4 gap-1.5">
                <label className="space-y-0.5">
                  <span className="text-[9.5px] text-slate-400">X</span>
                  <input
                    type="number"
                    value={curX}
                    onChange={(e) => patchSelected({ x: Number(e.target.value) || 0 }, false)}
                    className="w-full px-1.5 py-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-[11px] tabular-nums"
                  />
                </label>
                <label className="space-y-0.5">
                  <span className="text-[9.5px] text-slate-400">Y</span>
                  <input
                    type="number"
                    value={curY}
                    onChange={(e) => patchSelected({ y: Number(e.target.value) || 0 }, false)}
                    className="w-full px-1.5 py-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-[11px] tabular-nums"
                  />
                </label>
                <label className="space-y-0.5">
                  <span className="text-[9.5px] text-slate-400">Rot°</span>
                  <input
                    type="number"
                    min={-180}
                    max={180}
                    value={curRot}
                    onChange={(e) => patchSelected({ rotation: Number(e.target.value) || 0 }, false)}
                    className="w-full px-1.5 py-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-[11px] tabular-nums"
                  />
                </label>
                <label className="space-y-0.5">
                  <span className="text-[9.5px] text-slate-400">Z</span>
                  <input
                    type="number"
                    value={curZ}
                    onChange={(e) => patchSelected({ zIndex: Number(e.target.value) || 0 })}
                    className="w-full px-1.5 py-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-[11px] tabular-nums"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <label className="space-y-0.5">
                  <span className="text-[9.5px] text-slate-400">Opacity ({curOp}%)</span>
                  <input
                    type="range"
                    min={10}
                    max={100}
                    value={curOp}
                    onChange={(e) => patchSelected({ opacity: Number(e.target.value) }, false)}
                    className="w-full accent-sky-500"
                  />
                </label>
                <label className="space-y-0.5">
                  <span className="text-[9.5px] text-slate-400">Blur ({curBlur}px)</span>
                  <input
                    type="range"
                    min={0}
                    max={20}
                    value={curBlur}
                    onChange={(e) => patchSelected({ blur: Number(e.target.value) }, false)}
                    className="w-full accent-sky-500"
                  />
                </label>
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                <select
                  value={curFont || ''}
                  onChange={(e) =>
                    patchSelected({ fontFamily: (e.target.value || undefined) as any })
                  }
                  className="px-1.5 py-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-[10.5px]"
                >
                  <option value="">Font: Auto</option>
                  <option value="system">System</option>
                  <option value="jakarta">Jakarta</option>
                  <option value="serif">Serif</option>
                  <option value="mono">Mono</option>
                </select>
                <input
                  type="number"
                  min={8}
                  max={72}
                  value={curFontSize || ''}
                  placeholder="Size"
                  onChange={(e) =>
                    patchSelected({ fontSize: e.target.value ? Number(e.target.value) : undefined }, false)
                  }
                  className="px-1.5 py-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-[10.5px] tabular-nums"
                />
                <select
                  value={curShadow}
                  onChange={(e) => patchSelected({ shadow: e.target.value as any })}
                  className="px-1.5 py-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-[10.5px]"
                >
                  <option value="none">Shadow: Off</option>
                  <option value="soft">Soft</option>
                  <option value="elevated">Elevated</option>
                  <option value="glow">Glow</option>
                </select>
              </div>

              <div className="grid grid-cols-3 gap-1.5 items-center">
                <label className="flex items-center gap-1 text-[10.5px]">
                  <span>Text</span>
                  <input
                    type="color"
                    value={curTextColor || '#ffffff'}
                    onChange={(e) => patchSelected({ textColor: e.target.value }, false)}
                    className="w-6 h-5 rounded cursor-pointer bg-transparent"
                  />
                </label>
                <label className="flex items-center gap-1 text-[10.5px]">
                  <span>Bg</span>
                  <input
                    type="color"
                    value={curBg || '#0f172a'}
                    onChange={(e) =>
                      patchSelected(
                        isOverlay ? { bgColor: e.target.value, gradient: '' } : { backgroundColor: e.target.value, gradient: '' },
                        false
                      )
                    }
                    className="w-6 h-5 rounded cursor-pointer bg-transparent"
                  />
                </label>
                <select
                  value={curAnim}
                  onChange={(e) => patchSelected({ animation: e.target.value as any })}
                  className="px-1.5 py-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-[10.5px]"
                >
                  <option value="none">Anim: None</option>
                  <option value="float">Float</option>
                  <option value="pulse">Pulse</option>
                  <option value="fade-in">Fade In</option>
                  <option value="slide-up">Slide Up</option>
                  <option value="glow">Glow</option>
                </select>
              </div>

              <div className="flex items-center gap-1.5">
                {[
                  ['None', ''],
                  ['Sunset', 'linear-gradient(135deg,#f43f5e,#f59e0b)'],
                  ['Ocean', 'linear-gradient(135deg,#0ea5e9,#6366f1)'],
                  ['Aurora', 'linear-gradient(135deg,#10b981,#06b6d4)'],
                ].map(([label, grad]) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => patchSelected({ gradient: grad })}
                    className={`flex-1 py-1 rounded text-[10px] font-semibold border ${
                      (curGrad || '') === grad
                        ? 'border-sky-400 text-sky-300 bg-sky-500/15'
                        : 'border-white/10 bg-white/5 text-slate-300'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          );
        })()}

        {/* CONTENT TAB */}
        {rightTab === 'content' && (
          <>
            {(panel.category === 'chat' ||
              panel.category === 'live' ||
              (panel.category === 'corpo' && panel.skin === 'teams')) && (
              <div className="space-y-3">
                {/* Quick Composer */}
                <div className="p-3 rounded-2xl bg-slate-100 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-500 dark:text-slate-400">
                      Send as
                    </span>
                    <select
                      value={activeSenderId}
                      onChange={(e) => setDraftSenderId(e.target.value)}
                      className="flex-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 outline-none"
                    >
                      {project.characters.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex items-stretch gap-1.5">
                    <label
                      className="px-2.5 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 hover:border-sky-400 flex flex-col items-center justify-center gap-0.5 cursor-pointer shrink-0 text-slate-700 dark:text-slate-200"
                      title="Attach photo from gallery"
                    >
                      <ImageIcon className="w-4 h-4 text-sky-500" />
                      <span className="text-[10px] font-semibold leading-none">Photo</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          if (!f) return;
                          const url = await readAndCompressImage(f, { maxDimension: 960, quality: 0.85 });
                          setDraftMsgPhoto(url);
                          e.target.value = '';
                        }}
                      />
                    </label>
                    <textarea
                      value={draftMsgText}
                      onChange={(e) => setDraftMsgText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          appendMessage('text');
                        }
                      }}
                      placeholder={
                        draftMsgPhoto
                          ? 'Optional caption (or send photo)...'
                          : 'Write a message or chat event...'
                      }
                      rows={2}
                      className="flex-1 min-w-0 px-2.5 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 outline-none resize-none"
                    />
                    <button
                      type="button"
                      disabled={!draftMsgText.trim() && !draftMsgPhoto}
                      onClick={() => appendMessage('text')}
                      className="px-3 rounded-xl bg-sky-500 text-slate-950 font-semibold hover:bg-sky-400 disabled:opacity-40 disabled:pointer-events-none flex items-center justify-center shrink-0"
                      title={draftMsgPhoto && !draftMsgText.trim() ? 'Send photo' : 'Add message'}
                    >
                      <Send className="w-4 h-4" />
                    </button>
                  </div>

                  {draftMsgPhoto && (
                    <div className="flex items-center justify-between gap-2.5 p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <img
                          src={draftMsgPhoto}
                          alt="Draft attachment"
                          referrerPolicy="no-referrer"
                          className="h-12 w-auto max-w-[72px] rounded-lg object-contain shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-[11px] font-semibold text-slate-700 dark:text-slate-200 truncate">
                            Photo attached
                          </p>
                          <p className="text-[10px] text-slate-400 truncate">
                            Ready to send (text optional)
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setDraftMsgPhoto('')}
                        className="px-2 py-1 rounded-lg bg-rose-500/10 text-rose-500 hover:bg-rose-500/20 text-[11px] font-semibold flex items-center gap-1 shrink-0"
                        title="Remove attached photo"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>Remove</span>
                      </button>
                    </div>
                  )}

                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setComposerActionPanel((prev) => (prev === 'event' ? 'none' : 'event'))
                      }
                      aria-expanded={composerActionPanel === 'event'}
                      className={`py-1.5 px-2 rounded-lg border font-medium flex items-center justify-center gap-1 transition-colors ${
                        composerActionPanel === 'event'
                          ? 'bg-sky-500/15 border-sky-500 text-sky-600 dark:text-sky-300'
                          : 'bg-white dark:bg-white/5 border-slate-200 dark:border-white/10 hover:border-sky-400'
                      }`}
                      title="Add Audio Call, Video Call, or Voice Message"
                    >
                      <Plus className="w-3.5 h-3.5 shrink-0" strokeWidth={1.85} />
                      <span>Event</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setComposerActionPanel((prev) => (prev === 'time' ? 'none' : 'time'))
                      }
                      aria-expanded={composerActionPanel === 'time'}
                      className={`py-1.5 px-2 rounded-lg border font-medium flex items-center justify-center gap-1 transition-colors ${
                        composerActionPanel === 'time'
                          ? 'bg-sky-500/15 border-sky-500 text-sky-600 dark:text-sky-300'
                          : 'bg-white dark:bg-white/5 border-slate-200 dark:border-white/10 hover:border-sky-400'
                      }`}
                      title="Add editable time separator"
                    >
                      <Clock className="w-3.5 h-3.5 shrink-0" strokeWidth={1.85} />
                      <span>Time Sep.</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowComposerAssets((v) => !v)}
                      className={`py-1.5 px-2 rounded-lg border font-medium transition-colors ${
                        showComposerAssets
                          ? 'bg-sky-500/15 border-sky-500 text-sky-600 dark:text-sky-300'
                          : 'bg-white dark:bg-white/5 border-slate-200 dark:border-white/10 hover:border-sky-400'
                      }`}
                      title="Pick photo from Assets"
                    >
                      Assets ({assets.length})
                    </button>
                  </div>

                  {/* Add Event Chooser: Audio Call, Video Call, Voice Message */}
                  {composerActionPanel === 'event' && (
                    <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-white/10 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                          Choose Event Type
                        </span>
                        <button
                          type="button"
                          onClick={() => setComposerActionPanel('none')}
                          className="p-0.5 rounded text-slate-400 hover:text-slate-700 dark:hover:text-white"
                          aria-label="Close event chooser"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-white/5">
                        <button
                          type="button"
                          onClick={() => setDraftEventChoice('audio-call')}
                          className={`py-1.5 px-1.5 rounded-md text-[11px] font-semibold flex items-center justify-center gap-1 transition-colors ${
                            draftEventChoice === 'audio-call'
                              ? 'bg-white dark:bg-sky-500 text-slate-900 dark:text-slate-950 shadow-sm'
                              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                          }`}
                        >
                          <Phone className="w-3 h-3 shrink-0" strokeWidth={1.85} />
                          <span>Audio Call</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDraftEventChoice('video-call')}
                          className={`py-1.5 px-1.5 rounded-md text-[11px] font-semibold flex items-center justify-center gap-1 transition-colors ${
                            draftEventChoice === 'video-call'
                              ? 'bg-white dark:bg-sky-500 text-slate-900 dark:text-slate-950 shadow-sm'
                              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                          }`}
                        >
                          <Video className="w-3 h-3 shrink-0" strokeWidth={1.85} />
                          <span>Video Call</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDraftEventChoice('voice')}
                          className={`py-1.5 px-1.5 rounded-md text-[11px] font-semibold flex items-center justify-center gap-1 transition-colors ${
                            draftEventChoice === 'voice'
                              ? 'bg-white dark:bg-sky-500 text-slate-900 dark:text-slate-950 shadow-sm'
                              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                          }`}
                        >
                          <Mic className="w-3 h-3 shrink-0" strokeWidth={1.85} />
                          <span>Voice</span>
                        </button>
                      </div>

                      {draftEventChoice === 'voice' ? (
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                              <Mic className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                              Voice Length
                            </span>
                            <div className="flex items-center gap-1">
                              <select
                                aria-label="Voice minutes"
                                value={draftVoiceMinutes}
                                onChange={(e) => {
                                  const nextMins = Number(e.target.value);
                                  setDraftVoiceMinutes(nextMins);
                                  if (nextMins === 10) {
                                    setDraftVoiceSeconds(0);
                                  } else if (nextMins === 0 && draftVoiceSeconds === 0) {
                                    setDraftVoiceSeconds(1);
                                  }
                                }}
                                className="px-1.5 py-1 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-white/10 text-[11px] font-medium tabular-nums outline-none"
                              >
                                {Array.from({ length: 11 }, (_, m) => (
                                  <option key={m} value={m}>
                                    {m}m
                                  </option>
                                ))}
                              </select>
                              <span className="text-slate-400 font-semibold">:</span>
                              <select
                                aria-label="Voice seconds"
                                value={draftVoiceMinutes === 10 ? 0 : draftVoiceSeconds}
                                disabled={draftVoiceMinutes === 10}
                                onChange={(e) => {
                                  const nextSecs = Number(e.target.value);
                                  if (draftVoiceMinutes === 0 && nextSecs === 0) {
                                    setDraftVoiceSeconds(1);
                                  } else {
                                    setDraftVoiceSeconds(nextSecs);
                                  }
                                }}
                                className="px-1.5 py-1 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-white/10 text-[11px] font-medium tabular-nums outline-none disabled:opacity-50"
                              >
                                {Array.from({ length: 60 }, (_, s) => {
                                  if (draftVoiceMinutes === 0 && s === 0) return null;
                                  if (draftVoiceMinutes === 10 && s > 0) return null;
                                  return (
                                    <option key={s} value={s}>
                                      {String(s).padStart(2, '0')}s
                                    </option>
                                  );
                                })}
                              </select>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={appendCallEvent}
                            className="w-full py-1.5 rounded-lg bg-sky-500 text-slate-950 font-semibold hover:bg-sky-400 flex items-center justify-center gap-1.5 tabular-nums"
                          >
                            <Mic className="w-3.5 h-3.5 shrink-0" strokeWidth={1.85} />
                            <span>
                              Add Voice Message ({formatVoiceDuration(draftVoiceMinutes, draftVoiceSeconds)})
                            </span>
                          </button>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <div className="grid grid-cols-4 gap-1">
                            {(
                              [
                                ['ended', 'Ended'],
                                ['missed', 'Missed'],
                                ['declined', 'Declined'],
                                ['calling', 'Calling'],
                              ] as [NonNullable<ChatMessage['callStatus']>, string][]
                            ).map(([statusKey, statusLabel]) => (
                              <button
                                key={statusKey}
                                type="button"
                                onClick={() => {
                                  setDraftCallStatus(statusKey);
                                  if (statusKey === 'ended' && !draftCallDuration.trim()) {
                                    setDraftCallDuration('4:12');
                                  } else if (statusKey !== 'ended' && draftCallDuration === '4:12') {
                                    setDraftCallDuration('');
                                  }
                                }}
                                className={`py-1 rounded-lg border text-[11px] font-medium transition-colors ${
                                  draftCallStatus === statusKey
                                    ? 'bg-sky-500/15 border-sky-500 text-sky-600 dark:text-sky-300'
                                    : 'bg-slate-50 dark:bg-white/[0.04] border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300'
                                }`}
                              >
                                {statusLabel}
                              </button>
                            ))}
                          </div>

                          <div className="space-y-1.5">
                            <div className="flex items-center gap-1.5">
                              <span className="flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-slate-400 shrink-0">
                                <Clock className="w-3 h-3 text-sky-500" />
                                Length
                              </span>
                              <input
                                value={draftCallDuration}
                                onChange={(e) => setDraftCallDuration(e.target.value)}
                                placeholder={
                                  draftCallStatus === 'ended'
                                    ? 'e.g. 4:12 or 1h 20m'
                                    : 'Optional (e.g. 0:25)'
                                }
                                aria-label="Call length"
                                className="flex-1 min-w-0 px-2 py-1 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-white/10 text-[11px] tabular-nums outline-none focus:border-sky-500"
                              />
                            </div>
                            <div className="flex flex-wrap gap-1">
                              {CALL_DURATION_PRESETS.map((preset) => (
                                <button
                                  key={preset}
                                  type="button"
                                  onClick={() => setDraftCallDuration(preset)}
                                  className={`px-2 py-0.5 rounded-md text-[10px] font-medium tabular-nums border transition-colors ${
                                    draftCallDuration === preset
                                      ? 'bg-sky-500/15 border-sky-500 text-sky-600 dark:text-sky-300'
                                      : 'bg-slate-50 dark:bg-white/[0.04] border-slate-200 dark:border-white/10 text-slate-500 dark:text-slate-400 hover:border-sky-400'
                                  }`}
                                >
                                  {preset}
                                </button>
                              ))}
                            </div>
                          </div>

                          <input
                            value={draftCallLabel}
                            onChange={(e) => setDraftCallLabel(e.target.value)}
                            placeholder={`Custom label (auto: ${getDefaultCallLabel(
                              draftEventChoice,
                              draftCallStatus
                            )})`}
                            aria-label="Custom call label"
                            className="w-full px-2 py-1 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-white/10 text-[11px] outline-none focus:border-sky-500"
                          />

                          <button
                            type="button"
                            onClick={appendCallEvent}
                            className="w-full py-1.5 rounded-lg bg-sky-500 text-slate-950 font-semibold hover:bg-sky-400 flex items-center justify-center gap-1.5"
                          >
                            {draftEventChoice === 'video-call' ? (
                              <Video className="w-3.5 h-3.5 shrink-0" strokeWidth={1.85} />
                            ) : (
                              <Phone className="w-3.5 h-3.5 shrink-0" strokeWidth={1.85} />
                            )}
                            <span>
                              Add {draftEventChoice === 'video-call' ? 'Video Call' : 'Audio Call'}
                            </span>
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Add Editable Time Separator */}
                  {composerActionPanel === 'time' && (
                    <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-white/10 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                          Time Separator
                        </span>
                        <button
                          type="button"
                          onClick={() => setComposerActionPanel('none')}
                          className="p-0.5 rounded text-slate-400 hover:text-slate-700 dark:hover:text-white"
                          aria-label="Close time separator editor"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <input
                        value={draftTimeSeparatorText}
                        onChange={(e) => setDraftTimeSeparatorText(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            appendTimeSeparator();
                          }
                        }}
                        placeholder="e.g., Today 9:41 PM, Yesterday, 2 hours later..."
                        aria-label="Time separator text"
                        className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-white/10 text-xs outline-none focus:border-sky-500"
                      />
                      <div className="flex flex-wrap gap-1">
                        {TIME_SEPARATOR_PRESETS.map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => setDraftTimeSeparatorText(preset)}
                            className={`px-2 py-0.5 rounded-md text-[10px] font-medium border transition-colors ${
                              draftTimeSeparatorText === preset
                                ? 'bg-sky-500/15 border-sky-500 text-sky-600 dark:text-sky-300'
                                : 'bg-slate-50 dark:bg-white/[0.04] border-slate-200 dark:border-white/10 text-slate-500 dark:text-slate-400 hover:border-sky-400'
                            }`}
                          >
                            {preset}
                          </button>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={appendTimeSeparator}
                        className="w-full py-1.5 rounded-lg bg-sky-500 text-slate-950 font-semibold hover:bg-sky-400 flex items-center justify-center gap-1.5"
                      >
                        <Clock className="w-3.5 h-3.5 shrink-0" strokeWidth={1.85} />
                        <span>Add Time Separator</span>
                      </button>
                    </div>
                  )}

                  {showComposerAssets && assets.length > 0 && (
                    <div className="grid grid-cols-4 gap-1.5 max-h-24 overflow-y-auto pt-1">
                      {assets.map((a) => (
                        <button
                          key={a.id}
                          onClick={() => {
                            setDraftMsgPhoto(a.url);
                            setShowComposerAssets(false);
                          }}
                          className="aspect-square rounded-lg overflow-hidden border border-white/10 hover:border-sky-400"
                        >
                          <img
                            src={a.url}
                            alt={a.name}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Message List */}
                <div className="space-y-2">
                  <span className="font-semibold text-slate-500 dark:text-slate-400">
                    Messages ({payload.messages.length})
                  </span>
                  {payload.messages.map((msg, idx) => {
                    const isEvent = msg.type === 'event';
                    const isCallEvent =
                      isEvent &&
                      (msg.eventKind === 'audio-call' || msg.eventKind === 'video-call');
                    const isTimeEvent = isEvent && !isCallEvent;

                    return (
                      <div
                        key={msg.id}
                        className="p-2.5 rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          {isTimeEvent ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-500 dark:text-sky-400">
                              <Clock className="w-3 h-3 shrink-0" />
                              Time Separator
                            </span>
                          ) : (
                            <div className="flex items-center gap-1.5 min-w-0 flex-1">
                              <select
                                value={msg.senderId}
                                onChange={(e) => {
                                  const next = payload.messages.map((m) =>
                                    m.id === msg.id ? { ...m, senderId: e.target.value } : m
                                  );
                                  updatePanelPayload(panel.id, { messages: next });
                                }}
                                className="min-w-0 max-w-[140px] px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-[11px] font-medium truncate"
                              >
                                {project.characters.map((c) => (
                                  <option key={c.id} value={c.id}>
                                    {c.name}
                                  </option>
                                ))}
                              </select>
                              {isCallEvent && (
                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-sky-500/10 text-sky-600 dark:text-sky-300 text-[10px] font-semibold shrink-0">
                                  {msg.eventKind === 'video-call' ? (
                                    <Video className="w-3 h-3" />
                                  ) : (
                                    <Phone className="w-3 h-3" />
                                  )}
                                  {msg.eventKind === 'video-call' ? 'Video' : 'Audio'}
                                </span>
                              )}
                            </div>
                          )}

                          <div className="flex items-center gap-0.5 shrink-0">
                            <button
                              onClick={() => moveMessage(idx, -1)}
                              className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white"
                            >
                              <ArrowUp className="w-3 h-3" />
                            </button>
                            <button
                              onClick={() => moveMessage(idx, 1)}
                              className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white"
                            >
                              <ArrowDown className="w-3 h-3" />
                            </button>
                            <button
                              onClick={() =>
                                updatePanelPayload(panel.id, {
                                  messages: payload.messages.filter((m) => m.id !== msg.id),
                                })
                              }
                              className="p-1 text-slate-400 hover:text-rose-400"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>

                        {isTimeEvent ? (
                          <input
                            value={msg.text}
                            onChange={(e) => {
                              const next = payload.messages.map((m) =>
                                m.id === msg.id ? { ...m, text: e.target.value } : m
                              );
                              updatePanelPayload(panel.id, { messages: next }, false);
                            }}
                            placeholder="Time separator (e.g., Today 9:41 PM)"
                            aria-label="Edit time separator"
                            className="w-full px-2 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-[12px] outline-none focus:border-sky-500"
                          />
                        ) : isCallEvent ? (
                          <div className="space-y-2">
                            <div className="grid grid-cols-2 gap-1.5">
                              <select
                                aria-label="Call type"
                                value={msg.eventKind}
                                onChange={(e) => {
                                  const nextKind = e.target.value as 'audio-call' | 'video-call';
                                  const next = payload.messages.map((m) =>
                                    m.id === msg.id ? { ...m, eventKind: nextKind } : m
                                  );
                                  updatePanelPayload(panel.id, { messages: next });
                                }}
                                className="px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-[11px] font-medium"
                              >
                                <option value="audio-call">Audio Call</option>
                                <option value="video-call">Video Call</option>
                              </select>
                              <select
                                aria-label="Call status"
                                value={msg.callStatus || 'ended'}
                                onChange={(e) => {
                                  const nextStatus = e.target.value as NonNullable<
                                    ChatMessage['callStatus']
                                  >;
                                  const next = payload.messages.map((m) =>
                                    m.id === msg.id
                                      ? {
                                          ...m,
                                          callStatus: nextStatus,
                                          ...(nextStatus === 'ended' && !m.callDuration
                                            ? { callDuration: '4:12' }
                                            : {}),
                                        }
                                      : m
                                  );
                                  updatePanelPayload(panel.id, { messages: next });
                                }}
                                className="px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-[11px] font-medium"
                              >
                                <option value="ended">Ended (Answered)</option>
                                <option value="missed">Missed</option>
                                <option value="declined">Declined</option>
                                <option value="calling">Calling</option>
                              </select>
                            </div>

                            <div className="grid grid-cols-2 gap-1.5">
                              <div className="flex items-center gap-1 px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 focus-within:border-sky-500">
                                <Clock className="w-3 h-3 text-sky-500 shrink-0" />
                                <input
                                  value={msg.callDuration || ''}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    const next = payload.messages.map((m) => {
                                      if (m.id !== msg.id) return m;
                                      const copy = { ...m };
                                      if (val) copy.callDuration = val;
                                      else delete copy.callDuration;
                                      return copy;
                                    });
                                    updatePanelPayload(panel.id, { messages: next }, false);
                                  }}
                                  placeholder="Length (e.g. 4:12)"
                                  aria-label="Edit call length"
                                  className="w-full min-w-0 bg-transparent text-[11px] tabular-nums outline-none"
                                />
                              </div>
                              <input
                                value={msg.timestamp || ''}
                                onChange={(e) => {
                                  const next = payload.messages.map((m) =>
                                    m.id === msg.id ? { ...m, timestamp: e.target.value } : m
                                  );
                                  updatePanelPayload(panel.id, { messages: next }, false);
                                }}
                                placeholder="Time (e.g., 12:22)"
                                aria-label="Call timestamp"
                                className="px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-[11px] tabular-nums outline-none"
                              />
                            </div>

                            <div className="flex flex-wrap gap-1">
                              {CALL_DURATION_PRESETS.map((preset) => (
                                <button
                                  key={preset}
                                  type="button"
                                  onClick={() => {
                                    const next = payload.messages.map((m) =>
                                      m.id === msg.id ? { ...m, callDuration: preset } : m
                                    );
                                    updatePanelPayload(panel.id, { messages: next });
                                  }}
                                  className={`px-1.5 py-0.5 rounded text-[10px] font-medium tabular-nums border ${
                                    msg.callDuration === preset
                                      ? 'bg-sky-500/15 border-sky-500 text-sky-600 dark:text-sky-300'
                                      : 'bg-white dark:bg-white/[0.04] border-slate-200 dark:border-white/10 text-slate-500 dark:text-slate-400 hover:border-sky-400'
                                  }`}
                                >
                                  {preset}
                                </button>
                              ))}
                              {msg.callDuration && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const next = payload.messages.map((m) => {
                                      if (m.id !== msg.id) return m;
                                      const copy = { ...m };
                                      delete copy.callDuration;
                                      return copy;
                                    });
                                    updatePanelPayload(panel.id, { messages: next });
                                  }}
                                  className="px-1.5 py-0.5 rounded text-[10px] text-rose-400 hover:underline"
                                >
                                  Clear
                                </button>
                              )}
                            </div>

                            <input
                              value={msg.text}
                              onChange={(e) => {
                                const next = payload.messages.map((m) =>
                                  m.id === msg.id ? { ...m, text: e.target.value } : m
                                );
                                updatePanelPayload(panel.id, { messages: next }, false);
                              }}
                              placeholder={`Label (auto: ${getDefaultCallLabel(
                                msg.eventKind === 'video-call' ? 'video-call' : 'audio-call',
                                msg.callStatus || 'ended'
                              )})`}
                              aria-label="Call event label"
                              className="w-full px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-[11px] outline-none focus:border-sky-500"
                            />
                          </div>
                        ) : (
                          <>
                            <textarea
                              value={msg.text}
                              onChange={(e) => {
                                const next = payload.messages.map((m) =>
                                  m.id === msg.id ? { ...m, text: e.target.value } : m
                                );
                                updatePanelPayload(panel.id, { messages: next }, false);
                              }}
                              placeholder={
                                msg.mediaUrl
                                  ? 'Optional photo caption...'
                                  : msg.type === 'voice'
                                    ? 'Optional voice note label...'
                                    : 'Message text...'
                              }
                              rows={2}
                              className="w-full px-2 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 outline-none resize-none"
                            />

                            <div className="grid grid-cols-2 gap-1.5">
                              <input
                                value={msg.timestamp || ''}
                                onChange={(e) => {
                                  const next = payload.messages.map((m) =>
                                    m.id === msg.id ? { ...m, timestamp: e.target.value } : m
                                  );
                                  updatePanelPayload(panel.id, { messages: next }, false);
                                }}
                                placeholder="Time (e.g., 12:22)"
                                aria-label="Message timestamp"
                                className="px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-[11px] tabular-nums outline-none"
                              />
                              <input
                                value={msg.replyPreviewText || ''}
                                onChange={(e) => {
                                  const next = payload.messages.map((m) =>
                                    m.id === msg.id ? { ...m, replyPreviewText: e.target.value } : m
                                  );
                                  updatePanelPayload(panel.id, { messages: next }, false);
                                }}
                                placeholder="Reply quote (optional)"
                                aria-label="Reply quote preview"
                                className="px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-[11px] outline-none"
                              />
                            </div>

                            {msg.type === 'voice' && (() => {
                              const { minutes, seconds } = parseVoiceDurationToParts(msg.voiceDuration);
                              const updateDuration = (nextM: number, nextS: number) => {
                                const formatted = formatVoiceDuration(nextM, nextS);
                                const next = payload.messages.map((m) =>
                                  m.id === msg.id ? { ...m, voiceDuration: formatted } : m
                                );
                                updatePanelPayload(panel.id, { messages: next });
                              };
                              return (
                                <div className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10">
                                  <span className="flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                                    <Mic className="w-3 h-3 text-sky-500" />
                                    Voice length
                                  </span>
                                  <div className="flex items-center gap-1">
                                    <select
                                      aria-label="Message voice minutes"
                                      value={minutes}
                                      onChange={(e) => {
                                        const m = Number(e.target.value);
                                        const s = m === 10 ? 0 : m === 0 && seconds === 0 ? 1 : seconds;
                                        updateDuration(m, s);
                                      }}
                                      className="px-1.5 py-0.5 rounded bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-[11px] font-medium tabular-nums outline-none"
                                    >
                                      {Array.from({ length: 11 }, (_, m) => (
                                        <option key={m} value={m}>
                                          {m}m
                                        </option>
                                      ))}
                                    </select>
                                    <span className="text-slate-400 font-semibold">:</span>
                                    <select
                                      aria-label="Message voice seconds"
                                      value={minutes === 10 ? 0 : seconds}
                                      disabled={minutes === 10}
                                      onChange={(e) => {
                                        const s = Number(e.target.value);
                                        updateDuration(minutes, minutes === 0 && s === 0 ? 1 : s);
                                      }}
                                      className="px-1.5 py-0.5 rounded bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-[11px] font-medium tabular-nums outline-none disabled:opacity-50"
                                    >
                                      {Array.from({ length: 60 }, (_, s) => {
                                        if (minutes === 0 && s === 0) return null;
                                        if (minutes === 10 && s > 0) return null;
                                        return (
                                          <option key={s} value={s}>
                                            {String(s).padStart(2, '0')}s
                                          </option>
                                        );
                                      })}
                                    </select>
                                  </div>
                                </div>
                              );
                            })()}

                            {msg.mediaUrl && (
                              <div className="flex items-center justify-between gap-2 p-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10">
                                <img
                                  src={msg.mediaUrl}
                                  alt="Message attachment"
                                  referrerPolicy="no-referrer"
                                  className="h-14 w-auto max-w-[96px] rounded-md object-contain shrink-0"
                                />
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <label className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-[11px] font-medium flex items-center gap-1 cursor-pointer hover:border-sky-400">
                                    <ImageIcon className="w-3 h-3 text-sky-500" />
                                    <span>Replace</span>
                                    <input
                                      type="file"
                                      accept="image/*"
                                      className="hidden"
                                      onChange={async (e) => {
                                        const f = e.target.files?.[0];
                                        if (!f) return;
                                        const url = await readAndCompressImage(f, {
                                          maxDimension: 960,
                                          quality: 0.85,
                                        });
                                        const next = payload.messages.map((m) =>
                                          m.id === msg.id
                                            ? { ...m, mediaUrl: url, type: 'image' as const }
                                            : m
                                        );
                                        updatePanelPayload(panel.id, { messages: next });
                                        e.target.value = '';
                                      }}
                                    />
                                  </label>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const next = payload.messages.map((m) =>
                                        m.id === msg.id
                                          ? { ...m, mediaUrl: '', type: 'text' as const }
                                          : m
                                      );
                                      updatePanelPayload(panel.id, { messages: next });
                                    }}
                                    className="px-2 py-1 rounded-lg bg-rose-500/10 text-rose-500 hover:bg-rose-500/20 text-[11px] font-medium flex items-center gap-1"
                                    title="Remove photo"
                                  >
                                    <X className="w-3 h-3" />
                                    <span>Remove</span>
                                  </button>
                                </div>
                              </div>
                            )}

                            <div className="flex flex-wrap items-center justify-between gap-1.5">
                              <label className="px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-[11px] flex items-center gap-1 cursor-pointer hover:border-sky-400">
                                <ImageIcon className="w-3 h-3 shrink-0" strokeWidth={1.85} />
                                <span>{msg.mediaUrl ? 'Replace Photo' : 'Add Photo'}</span>
                                <input
                                  type="file"
                                  accept="image/*"
                                  className="hidden"
                                  onChange={async (e) => {
                                    const f = e.target.files?.[0];
                                    if (!f) return;
                                    const url = await readAndCompressImage(f, {
                                      maxDimension: 960,
                                      quality: 0.85,
                                    });
                                    const next = payload.messages.map((m) =>
                                      m.id === msg.id
                                        ? { ...m, mediaUrl: url, type: 'image' as const }
                                        : m
                                    );
                                    updatePanelPayload(panel.id, { messages: next });
                                    e.target.value = '';
                                  }}
                                />
                              </label>

                              <select
                                value={msg.reaction || ''}
                                onChange={(e) => {
                                  const next = payload.messages.map((m) =>
                                    m.id === msg.id ? { ...m, reaction: e.target.value } : m
                                  );
                                  updatePanelPayload(panel.id, { messages: next });
                                }}
                                className="px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-[11px]"
                              >
                                {TAPBACK_OPTIONS.map((rx) => (
                                  <option key={rx || 'none'} value={rx}>
                                    {rx ? `Tapback ${rx}` : 'No reaction'}
                                  </option>
                                ))}
                              </select>

                              <select
                                value={msg.status || ''}
                                onChange={(e) => {
                                  const next = payload.messages.map((m) =>
                                    m.id === msg.id
                                      ? {
                                          ...m,
                                          status: (e.target.value || undefined) as ChatMessage['status'],
                                        }
                                      : m
                                  );
                                  updatePanelPayload(panel.id, { messages: next });
                                }}
                                className="px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-[11px]"
                              >
                                <option value="">No receipt</option>
                                <option value="delivered">Delivered</option>
                                <option value="read">Read</option>
                                <option value="seen">Seen</option>
                              </select>
                            </div>
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* POST EDITOR */}
            {panel.category === 'post' && (
              <div className="space-y-3">
                <div>
                  <label className="block font-semibold text-slate-500 mb-1">Post Author</label>
                  <select
                    value={payload.postAuthorId}
                    onChange={(e) =>
                      updatePanelPayload(panel.id, { postAuthorId: e.target.value })
                    }
                    className="w-full px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                  >
                    {project.characters.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} (@{c.username})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-500 mb-1">Post Body</label>
                  <textarea
                    value={payload.postText}
                    onChange={(e) =>
                      updatePanelPayload(panel.id, { postText: e.target.value }, false)
                    }
                    rows={4}
                    className="w-full px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 outline-none resize-none"
                  />
                </div>

                <MediaPhotoPicker
                  label="Post Photo / Graphic"
                  value={payload.postMediaUrl}
                  onChange={(url) => updatePanelPayload(panel.id, { postMediaUrl: url })}
                  assets={assets}
                  onOpenCanva={() => setCanvaModalOpen(true)}
                />

                <input
                  value={payload.postLocation}
                  onChange={(e) =>
                    updatePanelPayload(panel.id, { postLocation: e.target.value }, false)
                  }
                  placeholder="Location tag (optional, e.g., Seoul, Korea)"
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                />

                <div className="grid grid-cols-3 gap-2">
                  <input
                    value={payload.postTimestamp}
                    onChange={(e) =>
                      updatePanelPayload(panel.id, { postTimestamp: e.target.value }, false)
                    }
                    placeholder="Time"
                    className="px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                  />
                  <input
                    value={payload.postDate}
                    onChange={(e) =>
                      updatePanelPayload(panel.id, { postDate: e.target.value }, false)
                    }
                    placeholder="Date"
                    className="px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                  />
                  <input
                    value={payload.postViews}
                    onChange={(e) =>
                      updatePanelPayload(panel.id, { postViews: e.target.value }, false)
                    }
                    placeholder="Views"
                    className="px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                  />
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <input
                    value={payload.postRepliesCount}
                    onChange={(e) =>
                      updatePanelPayload(panel.id, { postRepliesCount: e.target.value }, false)
                    }
                    placeholder="Replies"
                    className="px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                  />
                  <input
                    value={payload.postReposts}
                    onChange={(e) =>
                      updatePanelPayload(panel.id, { postReposts: e.target.value }, false)
                    }
                    placeholder="Reposts"
                    className="px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                  />
                  <input
                    value={payload.postLikes}
                    onChange={(e) =>
                      updatePanelPayload(panel.id, { postLikes: e.target.value }, false)
                    }
                    placeholder="Likes"
                    className="px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                  />
                </div>

                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={payload.postIsLiked}
                      onChange={(e) =>
                        updatePanelPayload(panel.id, { postIsLiked: e.target.checked })
                      }
                    />
                    <span>Liked state</span>
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={payload.postIsBookmarked}
                      onChange={(e) =>
                        updatePanelPayload(panel.id, { postIsBookmarked: e.target.checked })
                      }
                    />
                    <span>Bookmarked</span>
                  </label>
                </div>

                {/* POST PRIVACY */}
                <div className={DARK_PURPLE_CARD_CLASS}>
                  <div className={SECTION_TITLE_CLASS}>POST PRIVACY</div>
                  <div>
                    <span className={FIELD_LABEL_CLASS}>Audience</span>
                    <PurpleSegmentedControl<PostPrivacyAudience>
                      value={payload.postPrivacy === 'private' ? 'private' : 'public'}
                      options={[
                        { value: 'public', label: 'Public' },
                        { value: 'private', label: 'Private' },
                      ]}
                      onChange={(val) =>
                        updatePanelPayload(panel.id, { postPrivacy: val })
                      }
                    />
                    <p className={HELPER_TEXT_CLASS}>
                      {payload.postPrivacy === 'private'
                        ? "Shows a lock beside the author's name and disables the repost button."
                        : 'Post is public and can be reposted normally.'}
                    </p>
                  </div>
                </div>

                {/* REPOST TEMPLATE (X only) */}
                {panel.skin === 'x-post' && (
                  <div className={DARK_PURPLE_CARD_CLASS}>
                    <div className={SECTION_TITLE_CLASS}>REPOST TEMPLATE</div>

                    <div>
                      <span className={FIELD_LABEL_CLASS}>Type</span>
                      <PurpleSegmentedControl<XPostType>
                        value={payload.xPostType || 'normal'}
                        gridClass="grid-cols-3"
                        options={[
                          { value: 'normal', label: 'Normal' },
                          { value: 'repost', label: 'Repost' },
                          { value: 'quote', label: 'Quote post' },
                        ]}
                        onChange={(val) =>
                          updatePanelPayload(panel.id, { xPostType: val })
                        }
                      />
                      <p className={HELPER_TEXT_CLASS}>
                        Switch between a regular post, a repost banner, or a quote card.
                      </p>
                    </div>

                    {payload.xPostType === 'repost' && (
                      <div>
                        <span className={FIELD_LABEL_CLASS}>Reposted by</span>
                        <select
                          value={
                            payload.xRepostedByCharacterId ||
                            project.characters.find((c) => c.id !== payload.postAuthorId)?.id ||
                            project.characters[0]?.id ||
                            ''
                          }
                          onChange={(e) =>
                            updatePanelPayload(panel.id, {
                              xRepostedByCharacterId: e.target.value,
                            })
                          }
                          className={PURPLE_INPUT_CLASS}
                        >
                          {project.characters.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.displayName || c.name} (@{c.username})
                            </option>
                          ))}
                        </select>
                        <p className={HELPER_TEXT_CLASS}>
                          Shows "[Character] reposted" with a repost icon above the post.
                        </p>
                      </div>
                    )}

                    {payload.xPostType === 'quote' && (
                      <>
                        <div>
                          <span className={FIELD_LABEL_CLASS}>Post availability</span>
                          <PurpleSegmentedControl
                            value={Boolean(payload.xQuoteUnavailable)}
                            options={[
                              { value: false, label: 'Available' },
                              { value: true, label: 'This post is unavailable' },
                            ]}
                            onChange={(val) =>
                              updatePanelPayload(panel.id, { xQuoteUnavailable: val })
                            }
                          />
                          <p className={HELPER_TEXT_CLASS}>
                            {payload.xQuoteUnavailable
                              ? 'Displays a muted card saying "This post is unavailable."'
                              : 'Edit the quoted original post details below.'}
                          </p>
                        </div>

                        {!payload.xQuoteUnavailable && (
                          <>
                            <div>
                              <span className={FIELD_LABEL_CLASS}>Original post character</span>
                              <select
                                value={
                                  payload.xQuoteOriginalCharacterId ||
                                  project.characters.find((c) => c.id !== payload.postAuthorId)?.id ||
                                  project.characters[0]?.id ||
                                  ''
                                }
                                onChange={(e) => {
                                  const nextChar = project.characters.find(
                                    (c) => c.id === e.target.value
                                  );
                                  updatePanelPayload(panel.id, {
                                    xQuoteOriginalCharacterId: e.target.value,
                                    ...(nextChar
                                      ? {
                                          xQuoteOriginalVerified: nextChar.verified,
                                          xQuoteOriginalPrivate: nextChar.isPrivate,
                                        }
                                      : {}),
                                  });
                                }}
                                className={PURPLE_INPUT_CLASS}
                              >
                                {project.characters.map((c) => (
                                  <option key={c.id} value={c.id}>
                                    {c.displayName || c.name} (@{c.username})
                                  </option>
                                ))}
                              </select>
                              <p className={HELPER_TEXT_CLASS}>
                                Author displayed inside the quoted post card.
                              </p>
                            </div>

                            <div>
                              <span className={FIELD_LABEL_CLASS}>Original post text</span>
                              <textarea
                                value={payload.xQuoteOriginalText ?? ''}
                                onChange={(e) =>
                                  updatePanelPayload(
                                    panel.id,
                                    { xQuoteOriginalText: e.target.value },
                                    false
                                  )
                                }
                                rows={3}
                                placeholder="Write the quoted post text..."
                                className={`${PURPLE_INPUT_CLASS} resize-none`}
                              />
                              <p className={HELPER_TEXT_CLASS}>
                                Text shown inside the bordered card below your comment.
                              </p>
                            </div>

                            <div>
                              <MediaPhotoPicker
                                label="Original post image"
                                value={payload.xQuoteOriginalImageUrl || ''}
                                onChange={(url) =>
                                  updatePanelPayload(panel.id, {
                                    xQuoteOriginalImageUrl: url,
                                  })
                                }
                                assets={assets}
                                onOpenCanva={() => setCanvaModalOpen(true)}
                              />
                              <p className={HELPER_TEXT_CLASS}>
                                Optional photo attached inside the quoted post.
                              </p>
                            </div>

                            <div>
                              <span className={FIELD_LABEL_CLASS}>Original post time</span>
                              <input
                                value={payload.xQuoteOriginalTime ?? ''}
                                onChange={(e) =>
                                  updatePanelPayload(
                                    panel.id,
                                    { xQuoteOriginalTime: e.target.value },
                                    false
                                  )
                                }
                                placeholder="2h"
                                className={PURPLE_INPUT_CLASS}
                              />
                              <p className={HELPER_TEXT_CLASS}>
                                Timestamp shown next to the quoted author's handle.
                              </p>
                            </div>

                            <div className="grid grid-cols-2 gap-2.5">
                              <div>
                                <span className={FIELD_LABEL_CLASS}>Verified</span>
                                <PurpleSegmentedControl
                                  value={Boolean(payload.xQuoteOriginalVerified)}
                                  options={[
                                    { value: false, label: 'No' },
                                    { value: true, label: 'Yes' },
                                  ]}
                                  onChange={(val) =>
                                    updatePanelPayload(panel.id, {
                                      xQuoteOriginalVerified: val,
                                    })
                                  }
                                />
                                <p className={HELPER_TEXT_CLASS}>
                                  Blue checkmark on quoted author.
                                </p>
                              </div>
                              <div>
                                <span className={FIELD_LABEL_CLASS}>Private</span>
                                <PurpleSegmentedControl
                                  value={Boolean(payload.xQuoteOriginalPrivate)}
                                  options={[
                                    { value: false, label: 'No' },
                                    { value: true, label: 'Yes' },
                                  ]}
                                  onChange={(val) =>
                                    updatePanelPayload(panel.id, {
                                      xQuoteOriginalPrivate: val,
                                    })
                                  }
                                />
                                <p className={HELPER_TEXT_CLASS}>
                                  Lock icon on quoted author.
                                </p>
                              </div>
                            </div>
                          </>
                        )}
                      </>
                    )}

                    {payload.postPrivacy !== 'private' && (
                      <div>
                        <span className={FIELD_LABEL_CLASS}>Reposted by me</span>
                        <PurpleSegmentedControl
                          value={Boolean(payload.postIsReposted)}
                          options={[
                            { value: false, label: 'No' },
                            { value: true, label: 'Yes' },
                          ]}
                          onChange={(val) =>
                            updatePanelPayload(panel.id, { postIsReposted: val })
                          }
                        />
                        <p className={HELPER_TEXT_CLASS}>
                          Highlights the repost icon and count in green.
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {/* PHONE STATUS BAR */}
                <PhoneStatusBarSection
                  panelId={panel.id}
                  style={style}
                  onUpdateStyle={updatePanelStyle}
                />

                {/* Thread Replies */}
                <div className="pt-2 border-t border-slate-200 dark:border-white/10 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-500">
                      Replies ({payload.postReplies.length})
                    </span>
                    <button
                      onClick={() =>
                        updatePanelPayload(panel.id, {
                          postReplies: [
                            ...payload.postReplies,
                            {
                              id: `rep_${Date.now().toString(36)}`,
                              authorId: payload.postAuthorId,
                              text: 'new reply...',
                              timestamp: 'now',
                              likes: '',
                              reposts: '',
                              replies: '',
                            },
                          ],
                        })
                      }
                      className="text-sky-400 font-semibold flex items-center gap-0.5"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Reply
                    </button>
                  </div>
                  {payload.postReplies.map((rep) => (
                    <div
                      key={rep.id}
                      className="p-2.5 rounded-xl bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 space-y-1.5"
                    >
                      <div className="flex items-center justify-between">
                        <select
                          value={rep.authorId}
                          onChange={(e) => {
                            const next = payload.postReplies.map((r) =>
                              r.id === rep.id ? { ...r, authorId: e.target.value } : r
                            );
                            updatePanelPayload(panel.id, { postReplies: next });
                          }}
                          className="px-2 py-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-[11px]"
                        >
                          {project.characters.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name}
                            </option>
                          ))}
                        </select>
                        <button
                          onClick={() =>
                            updatePanelPayload(panel.id, {
                              postReplies: payload.postReplies.filter((r) => r.id !== rep.id),
                            })
                          }
                          className="text-slate-400 hover:text-rose-400"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <textarea
                        value={rep.text}
                        onChange={(e) => {
                          const next = payload.postReplies.map((r) =>
                            r.id === rep.id ? { ...r, text: e.target.value } : r
                          );
                          updatePanelPayload(panel.id, { postReplies: next }, false);
                        }}
                        rows={2}
                        className="w-full px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 outline-none resize-none"
                      />
                      <div className="flex items-center justify-between gap-2">
                        <label className="text-[11px] text-sky-400 hover:underline flex items-center gap-1 cursor-pointer">
                          <ImageIcon className="w-3 h-3 shrink-0" strokeWidth={1.85} />
                          <span>{rep.mediaUrl ? 'Change Reply Photo' : 'Add Reply Photo'}</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={async (e) => {
                              const f = e.target.files?.[0];
                              if (!f) return;
                              const url = await readAndCompressImage(f, {
                                maxDimension: 960,
                                quality: 0.85,
                              });
                              const next = payload.postReplies.map((r) =>
                                r.id === rep.id ? { ...r, mediaUrl: url } : r
                              );
                              updatePanelPayload(panel.id, { postReplies: next });
                              e.target.value = '';
                            }}
                          />
                        </label>
                        {rep.mediaUrl && (
                          <button
                            onClick={() => {
                              const next = payload.postReplies.map((r) =>
                                r.id === rep.id ? { ...r, mediaUrl: '' } : r
                              );
                              updatePanelPayload(panel.id, { postReplies: next });
                            }}
                            className="text-[11px] text-rose-400 hover:underline"
                          >
                            Remove Photo
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* PROFILES EDITOR */}
            {panel.category === 'profiles' && (
              <div className="space-y-3">
                <label className="block font-semibold text-slate-500">Profile Character</label>
                <select
                  value={payload.profileCharacterId}
                  onChange={(e) =>
                    updatePanelPayload(panel.id, { profileCharacterId: e.target.value })
                  }
                  className="w-full px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                >
                  {project.characters.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} (@{c.username})
                    </option>
                  ))}
                </select>
                <div className="grid grid-cols-3 gap-2">
                  <input
                    value={payload.postsCount}
                    onChange={(e) =>
                      updatePanelPayload(panel.id, { postsCount: e.target.value }, false)
                    }
                    placeholder="Posts"
                    className="px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                  />
                  <input
                    value={payload.followersCount}
                    onChange={(e) =>
                      updatePanelPayload(panel.id, { followersCount: e.target.value }, false)
                    }
                    placeholder="Followers"
                    className="px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                  />
                  <input
                    value={payload.followingCount}
                    onChange={(e) =>
                      updatePanelPayload(panel.id, { followingCount: e.target.value }, false)
                    }
                    placeholder="Following"
                    className="px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                  />
                </div>
                <input
                  value={payload.profileLink}
                  onChange={(e) =>
                    updatePanelPayload(panel.id, { profileLink: e.target.value }, false)
                  }
                  placeholder="Profile website link"
                  className="w-full px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                />
              </div>
            )}

            {/* IG INSTANT 2-VERSION SETUP */}
            {panel.category === 'story' && panel.skin === 'ig-instant' && (
              <div className="space-y-3">
                {/* Version Switcher */}
                <div className="p-2.5 rounded-2xl bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 space-y-2">
                  <span className="block font-semibold text-slate-500 uppercase tracking-wide text-[10.5px]">
                    IG Instant Version
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        ['capture', 'New Instant'],
                        ['reactions', 'Reactions (Who Liked)'],
                      ] as const
                    ).map(([ver, label]) => {
                      const active = (payload.igInstantVersion || 'reactions') === ver;
                      return (
                        <button
                          key={ver}
                          onClick={() =>
                            updatePanelPayload(panel.id, { igInstantVersion: ver })
                          }
                          className={`py-2 px-2 rounded-xl border text-[11px] font-semibold transition-colors ${
                            active
                              ? 'border-sky-400 bg-sky-500/15 text-sky-500 dark:text-sky-300'
                              : 'border-slate-200 dark:border-white/10 hover:border-white/25'
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Main Squircle Photo */}
                <MediaPhotoPicker
                  label="Instant Photo"
                  value={payload.storyMediaUrl}
                  onChange={(url) => updatePanelPayload(panel.id, { storyMediaUrl: url })}
                  assets={assets}
                  onOpenCanva={() => setCanvaModalOpen(true)}
                />

                {/* Capture Version Controls */}
                {(payload.igInstantVersion || 'reactions') === 'capture' && (
                  <div className="p-2.5 rounded-2xl bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 space-y-2">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                        Header Title
                      </label>
                      <input
                        value={payload.igInstantTitle ?? 'New instant'}
                        onChange={(e) =>
                          updatePanelPayload(
                            panel.id,
                            { igInstantTitle: e.target.value },
                            false
                          )
                        }
                        placeholder="New instant"
                        className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                      />
                    </div>
                    <label className="flex items-center justify-between cursor-pointer pt-1">
                      <span className="font-medium">Camera Flash On</span>
                      <input
                        type="checkbox"
                        checked={Boolean(payload.igInstantFlashOn)}
                        onChange={(e) =>
                          updatePanelPayload(panel.id, {
                            igInstantFlashOn: e.target.checked,
                          })
                        }
                      />
                    </label>
                    <label className="flex items-center justify-between cursor-pointer">
                      <span className="font-medium">Close Friends Green Ring</span>
                      <input
                        type="checkbox"
                        checked={Boolean(payload.storyCloseFriends)}
                        onChange={(e) =>
                          updatePanelPayload(panel.id, {
                            storyCloseFriends: e.target.checked,
                          })
                        }
                      />
                    </label>
                  </div>
                )}

                {/* Reactions (Who Liked) Version Controls */}
                {(payload.igInstantVersion || 'reactions') === 'reactions' && (
                  <>
                    <div className="p-2.5 rounded-2xl bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-slate-500 uppercase tracking-wide text-[10.5px]">
                          Reactions / Who Liked ({(payload.igInstantReactions || []).length})
                        </span>
                        <button
                          onClick={() => {
                            const current = payload.igInstantReactions || [];
                            const nextChar =
                              project.characters[current.length % Math.max(1, project.characters.length)]
                                ?.id || project.characters[0]?.id || '';
                            updatePanelPayload(panel.id, {
                              igInstantReactions: [
                                ...current,
                                {
                                  id: `igr_${Date.now().toString(36)}`,
                                  characterId: nextChar,
                                  emoji: '❤️',
                                  subtitle: '',
                                },
                              ],
                            });
                          }}
                          className="text-sky-400 font-semibold flex items-center gap-0.5"
                        >
                          <Plus className="w-3.5 h-3.5" /> Add Reactor
                        </button>
                      </div>

                      {(payload.igInstantReactions || []).map((rx) => (
                        <div
                          key={rx.id}
                          className="p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 space-y-1.5"
                        >
                          <div className="flex items-center gap-1.5">
                            <select
                              value={rx.characterId}
                              onChange={(e) => {
                                const next = (payload.igInstantReactions || []).map((item) =>
                                  item.id === rx.id
                                    ? { ...item, characterId: e.target.value }
                                    : item
                                );
                                updatePanelPayload(panel.id, { igInstantReactions: next });
                              }}
                              className="flex-1 px-2 py-1 rounded-lg bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-[11px]"
                            >
                              {project.characters.map((c) => (
                                <option key={c.id} value={c.id}>
                                  {c.name} (@{c.platformUsernames?.instagram || c.username})
                                </option>
                              ))}
                            </select>
                            <input
                              value={rx.emoji}
                              onChange={(e) => {
                                const next = (payload.igInstantReactions || []).map((item) =>
                                  item.id === rx.id ? { ...item, emoji: e.target.value } : item
                                );
                                updatePanelPayload(panel.id, { igInstantReactions: next }, false);
                              }}
                              className="w-11 px-1.5 py-1 rounded-lg bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-center text-sm"
                              title="Reaction emoji"
                            />
                            <button
                              onClick={() =>
                                updatePanelPayload(panel.id, {
                                  igInstantReactions: (payload.igInstantReactions || []).filter(
                                    (item) => item.id !== rx.id
                                  ),
                                })
                              }
                              className="p-1 text-slate-400 hover:text-rose-400"
                              title="Remove reactor"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <div className="flex items-center gap-1 flex-wrap">
                            {['❤️', '😍', '🔥', '😂', '😮', '🥹', '👏'].map((em) => (
                              <button
                                key={em}
                                onClick={() => {
                                  const next = (payload.igInstantReactions || []).map((item) =>
                                    item.id === rx.id ? { ...item, emoji: em } : item
                                  );
                                  updatePanelPayload(panel.id, { igInstantReactions: next });
                                }}
                                className={`px-1.5 py-0.5 rounded text-xs ${
                                  rx.emoji === em
                                    ? 'bg-sky-500/20 ring-1 ring-sky-400'
                                    : 'hover:bg-white/10'
                                }`}
                              >
                                {em}
                              </button>
                            ))}
                          </div>

                          <input
                            value={rx.subtitle || ''}
                            onChange={(e) => {
                              const next = (payload.igInstantReactions || []).map((item) =>
                                item.id === rx.id
                                  ? { ...item, subtitle: e.target.value }
                                  : item
                              );
                              updatePanelPayload(panel.id, { igInstantReactions: next }, false);
                            }}
                            placeholder="Optional subtext (e.g., Liked 2m ago)"
                            className="w-full px-2 py-1 rounded-lg bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-[11px]"
                          />
                        </div>
                      ))}
                    </div>

                    {/* Bottom Strip Thumbnails */}
                    <div className="p-2.5 rounded-2xl bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-slate-500 uppercase tracking-wide text-[10.5px]">
                          Bottom Strip Thumbnails
                        </span>
                        <label className="text-[11px] text-sky-400 font-semibold cursor-pointer hover:underline flex items-center gap-1">
                          <Plus className="w-3 h-3" /> Upload Thumb
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={async (e) => {
                              const f = e.target.files?.[0];
                              if (!f) return;
                              const url = await readAndCompressImage(f, {
                                maxDimension: 480,
                                quality: 0.8,
                              });
                              updatePanelPayload(panel.id, {
                                igInstantStripUrls: [...(payload.igInstantStripUrls || []), url].slice(0, 4),
                              });
                              e.target.value = '';
                            }}
                          />
                        </label>
                      </div>

                      <div className="flex items-center gap-1.5 flex-wrap">
                        {[payload.storyMediaUrl || '', ...(payload.igInstantStripUrls || [])]
                          .slice(0, 5)
                          .map((url, idx) => (
                            <div key={`thumb_ctrl_${idx}`} className="relative">
                              <button
                                onClick={() =>
                                  updatePanelPayload(panel.id, {
                                    igInstantActiveThumbIndex: idx,
                                  })
                                }
                                className={`w-10 h-10 rounded-lg overflow-hidden border bg-slate-900 ${
                                  (payload.igInstantActiveThumbIndex ?? 0) === idx
                                    ? 'border-sky-400 ring-1 ring-sky-400'
                                    : 'border-white/15 opacity-70'
                                }`}
                                title={`Highlight thumbnail #${idx + 1}`}
                              >
                                {url ? (
                                  <img
                                    src={url}
                                    alt={`Thumb ${idx + 1}`}
                                    referrerPolicy="no-referrer"
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <span className="text-[9px] text-slate-400">#{idx + 1}</span>
                                )}
                              </button>
                              {idx > 0 && (
                                <button
                                  onClick={() => {
                                    const copy = [...(payload.igInstantStripUrls || [])];
                                    copy.splice(idx - 1, 1);
                                    updatePanelPayload(panel.id, {
                                      igInstantStripUrls: copy,
                                      igInstantActiveThumbIndex: 0,
                                    });
                                  }}
                                  className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-black text-white flex items-center justify-center"
                                  title="Remove thumbnail"
                                >
                                  <X className="w-2.5 h-2.5 shrink-0" strokeWidth={1.85} />
                                </button>
                              )}
                            </div>
                          ))}
                      </div>

                      <label className="flex items-center justify-between cursor-pointer pt-1">
                        <span className="font-medium">Close Friends Green Ring</span>
                        <input
                          type="checkbox"
                          checked={Boolean(payload.storyCloseFriends)}
                          onChange={(e) =>
                            updatePanelPayload(panel.id, {
                              storyCloseFriends: e.target.checked,
                            })
                          }
                        />
                      </label>
                    </div>
                  </>
                )}
              </div>
            )}

            {/* STORY & LIVE EDITOR */}
            {(panel.category === 'story' || panel.category === 'live') &&
              panel.skin !== 'ig-instant' && (() => {
                const isSpecialStory =
                  panel.skin === 'story-views-ig' ||
                  panel.skin === 'story-views-msg' ||
                  panel.skin === 'bereal';
                const storyVersion: StoryNotesVersion = payload.storyVersion || 'classic';
                const headerAlign: StoryHeaderAlign = payload.storyHeaderAlign || 'left';
                const mediaMode =
                  payload.storyMediaType ||
                  (payload.storyVideoUrl ? 'video' : payload.storyMediaUrl ? 'image' : 'color');

                return (
                  <div className="space-y-3">
                    <div>
                      <span className="block font-semibold text-[10.5px] uppercase tracking-wider text-slate-500 mb-1">
                        Character
                      </span>
                      <select
                        value={payload.storyCharacterId}
                        onChange={(e) =>
                          updatePanelPayload(panel.id, { storyCharacterId: e.target.value })
                        }
                        className="w-full px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                      >
                        {project.characters.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    {panel.category === 'story' && !isSpecialStory && (
                      <>
                        {/* Version Switcher: Classic | Minimal | POV */}
                        <div>
                          <span className="block font-semibold text-[10.5px] uppercase tracking-wider text-slate-500 mb-1.5">
                            Story Mode
                          </span>
                          <div className="grid grid-cols-3 gap-1.5">
                            {(
                              [
                                ['classic', 'Classic'],
                                ['minimal', 'Minimal'],
                                ['pov', 'POV'],
                              ] as [StoryNotesVersion, string][]
                            ).map(([ver, label]) => (
                              <button
                                key={ver}
                                type="button"
                                onClick={() => updatePanelPayload(panel.id, { storyVersion: ver })}
                                className={`py-1.5 rounded-xl border text-[11.5px] font-semibold transition-colors ${
                                  storyVersion === ver
                                    ? 'border-sky-400 bg-sky-500/15 text-sky-500 dark:text-sky-300'
                                    : 'border-slate-200 dark:border-white/10 hover:border-sky-400/50'
                                }`}
                              >
                                {label}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Header Alignment */}
                        <div>
                          <span className="block font-semibold text-[10.5px] uppercase tracking-wider text-slate-500 mb-1.5">
                            Header Alignment
                          </span>
                          <div className="grid grid-cols-3 gap-1.5">
                            {(
                              [
                                ['left', 'Left', <AlignLeft key="l" className="w-3.5 h-3.5" />],
                                ['center', 'Center', <AlignCenter key="c" className="w-3.5 h-3.5" />],
                                ['right', 'Right', <AlignRight key="r" className="w-3.5 h-3.5" />],
                              ] as [StoryHeaderAlign, string, React.ReactNode][]
                            ).map(([al, label, icon]) => (
                              <button
                                key={al}
                                type="button"
                                onClick={() => updatePanelPayload(panel.id, { storyHeaderAlign: al })}
                                className={`py-1.5 rounded-xl border text-[11px] font-semibold flex items-center justify-center gap-1 transition-colors ${
                                  headerAlign === al
                                    ? 'border-sky-400 bg-sky-500/15 text-sky-500 dark:text-sky-300'
                                    : 'border-slate-200 dark:border-white/10 hover:border-sky-400/50'
                                }`}
                              >
                                {icon}
                                {label}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Component Show / Hide Toggles */}
                        <div className="p-2.5 rounded-2xl bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 space-y-2">
                          <span className="block font-semibold text-[10.5px] uppercase tracking-wider text-slate-500">
                            Show / Hide Components
                          </span>
                          <div className="grid grid-cols-2 gap-1.5">
                            {(
                              [
                                ['storyShowAvatar', 'Profile Picture', payload.storyShowAvatar !== false],
                                ['storyShowUsername', 'Username', payload.storyShowUsername !== false],
                                ['storyShowTimestamp', 'Timestamp', payload.storyShowTimestamp !== false],
                                ['storyShowMedia', 'Background', payload.storyShowMedia !== false],
                                ['storyShowText', 'Story Text', payload.storyShowText !== false],
                                ['storyShowStickers', 'Stickers', payload.storyShowStickers !== false],
                                ['storyShowMusicSticker', 'Music Sticker', payload.storyShowMusicSticker !== false],
                                ['storyShowProgressBar', 'Progress Bars', payload.storyShowProgressBar !== false],
                                ['storyShowChrome', 'Reply Box', payload.storyShowChrome !== false],
                              ] as [keyof Panel['payload'], string, boolean][]
                            ).map(([field, label, active]) => (
                              <button
                                key={String(field)}
                                type="button"
                                onClick={() =>
                                  updatePanelPayload(panel.id, {
                                    [field]: !active,
                                  })
                                }
                                className={`px-2 py-1.5 rounded-lg border text-[10.5px] font-semibold flex items-center justify-between gap-1 transition-colors ${
                                  active
                                    ? 'border-sky-400/50 bg-sky-500/10 text-sky-600 dark:text-sky-300'
                                    : 'border-slate-200 dark:border-white/10 text-slate-400 opacity-75'
                                }`}
                              >
                                <span className="truncate">{label}</span>
                                {active ? (
                                  <Eye className="w-3 h-3 shrink-0" />
                                ) : (
                                  <EyeOff className="w-3 h-3 shrink-0" />
                                )}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Story Background Type: Color / Image / Video */}
                        <div className="p-2.5 rounded-2xl bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 space-y-2">
                          <span className="block font-semibold text-[10.5px] uppercase tracking-wider text-slate-500">
                            Story Background
                          </span>
                          <div className="grid grid-cols-3 gap-1.5">
                            {(
                              [
                                ['color', 'Color'],
                                ['image', 'Image'],
                                ['video', 'Video'],
                              ] as const
                            ).map(([mode, label]) => (
                              <button
                                key={mode}
                                type="button"
                                onClick={() => updatePanelPayload(panel.id, { storyMediaType: mode })}
                                className={`py-1.5 rounded-xl border text-[11px] font-semibold ${
                                  mediaMode === mode
                                    ? 'border-sky-400 bg-sky-500/15 text-sky-500 dark:text-sky-300'
                                    : 'border-slate-200 dark:border-white/10'
                                }`}
                              >
                                {label}
                              </button>
                            ))}
                          </div>

                          {mediaMode === 'color' && (
                            <div className="space-y-2 pt-1">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[11px] text-slate-400">Custom Color</span>
                                <div className="flex items-center gap-1.5">
                                  {payload.storyBgColor && (
                                    <button
                                      type="button"
                                      onClick={() => updatePanelPayload(panel.id, { storyBgColor: '' })}
                                      className="text-[10.5px] text-sky-400 hover:underline"
                                    >
                                      Reset
                                    </button>
                                  )}
                                  <input
                                    type="color"
                                    value={
                                      payload.storyBgColor?.startsWith('#')
                                        ? payload.storyBgColor
                                        : '#0f172a'
                                    }
                                    onChange={(e) =>
                                      updatePanelPayload(panel.id, { storyBgColor: e.target.value }, false)
                                    }
                                    className="w-8 h-6 rounded cursor-pointer bg-transparent"
                                  />
                                </div>
                              </div>
                              <div className="grid grid-cols-4 gap-1.5">
                                {[
                                  ['Default', ''],
                                  ['Midnight', 'linear-gradient(160deg, #090D16 0%, #1E293B 100%)'],
                                  ['Dusk', 'linear-gradient(160deg, #312E81 0%, #9D174D 100%)'],
                                  ['Forest', 'linear-gradient(160deg, #064E3B 0%, #0F172A 100%)'],
                                ].map(([lbl, bg]) => (
                                  <button
                                    key={lbl}
                                    type="button"
                                    onClick={() => updatePanelPayload(panel.id, { storyBgColor: bg })}
                                    className={`py-1 rounded-lg border text-[10px] font-medium ${
                                      (payload.storyBgColor || '') === bg
                                        ? 'border-sky-400 bg-sky-500/15 text-sky-300'
                                        : 'border-slate-200 dark:border-white/10'
                                    }`}
                                  >
                                    {lbl}
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}

                          {mediaMode === 'image' && (
                            <MediaPhotoPicker
                              label="Story Photo"
                              value={payload.storyMediaUrl}
                              onChange={(url) =>
                                updatePanelPayload(panel.id, {
                                  storyMediaUrl: url,
                                  storyMediaType: url ? 'image' : 'color',
                                })
                              }
                              assets={assets}
                              onOpenCanva={() => setCanvaModalOpen(true)}
                            />
                          )}

                          {mediaMode === 'video' && (
                            <div className="space-y-2 pt-1">
                              <div className="flex items-center gap-1.5">
                                <label className="flex-1 py-1.5 rounded-lg bg-sky-500/15 text-sky-500 dark:text-sky-300 font-semibold flex items-center justify-center gap-1 cursor-pointer hover:bg-sky-500/25">
                                  <Video className="w-3.5 h-3.5" /> Upload Video
                                  <input
                                    type="file"
                                    accept="video/*"
                                    className="hidden"
                                    onChange={(e) => {
                                      const f = e.target.files?.[0];
                                      if (!f) return;
                                      const url = URL.createObjectURL(f);
                                      updatePanelPayload(panel.id, {
                                        storyVideoUrl: url,
                                        storyMediaType: 'video',
                                      });
                                      e.target.value = '';
                                    }}
                                  />
                                </label>
                                {payload.storyVideoUrl && (
                                  <button
                                    type="button"
                                    onClick={() => updatePanelPayload(panel.id, { storyVideoUrl: '' })}
                                    className="px-2.5 py-1.5 rounded-lg bg-rose-500/15 text-rose-400 text-[11px] font-semibold"
                                  >
                                    Remove
                                  </button>
                                )}
                              </div>
                              <input
                                value={
                                  payload.storyVideoUrl?.startsWith('blob:')
                                    ? ''
                                    : payload.storyVideoUrl || ''
                                }
                                onChange={(e) =>
                                  updatePanelPayload(panel.id, {
                                    storyVideoUrl: e.target.value,
                                    storyMediaType: 'video',
                                  })
                                }
                                placeholder="Or paste .mp4 / .webm video URL..."
                                className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-[11px]"
                              />
                            </div>
                          )}
                        </div>
                      </>
                    )}

                    {(isSpecialStory || panel.category === 'live') && (
                      <MediaPhotoPicker
                        label="Story Photo / Background"
                        value={payload.storyMediaUrl}
                        onChange={(url) => updatePanelPayload(panel.id, { storyMediaUrl: url })}
                        assets={assets}
                        onOpenCanva={() => setCanvaModalOpen(true)}
                      />
                    )}

                    {/* Story Text (Multiline auto-wrapping & auto-expanding for POV) */}
                    <div>
                      <span className="block font-semibold text-[10.5px] uppercase tracking-wider text-slate-500 mb-1">
                        Story Text
                      </span>
                      <textarea
                        value={payload.storyCaption}
                        onChange={(e) =>
                          updatePanelPayload(panel.id, { storyCaption: e.target.value }, false)
                        }
                        rows={storyVersion === 'pov' ? 6 : 3}
                        placeholder="Write story text or POV narration (supports paragraphs & line breaks)..."
                        className="w-full px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 resize-y"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <input
                        value={payload.storyTimestamp || ''}
                        onChange={(e) =>
                          updatePanelPayload(panel.id, { storyTimestamp: e.target.value }, false)
                        }
                        placeholder="Timestamp (2h)"
                        className="px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                      />
                      <input
                        value={payload.storyPrivacyLabel || ''}
                        onChange={(e) =>
                          updatePanelPayload(panel.id, { storyPrivacyLabel: e.target.value }, false)
                        }
                        placeholder="Audience label (optional)"
                        className="px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                      />
                    </div>

                    {panel.category === 'story' && !isSpecialStory && (
                      <>
                        {panel.skin === 'ig-story' && (
                          <label className="flex items-center justify-between cursor-pointer px-1">
                            <span className="font-medium text-slate-700 dark:text-slate-300">Close Friends Green Ring</span>
                            <input
                              type="checkbox"
                              checked={Boolean(payload.storyCloseFriends)}
                              onChange={(e) =>
                                updatePanelPayload(panel.id, { storyCloseFriends: e.target.checked })
                              }
                            />
                          </label>
                        )}

                        {payload.storyShowProgressBar && (
                          <div className="grid grid-cols-2 gap-2">
                            <input
                              type="number"
                              min={1}
                              max={8}
                              value={payload.storyProgressSegments ?? 3}
                              onChange={(e) =>
                                updatePanelPayload(panel.id, {
                                  storyProgressSegments: Math.max(1, Math.min(8, Number(e.target.value) || 1)),
                                })
                              }
                              placeholder="Bars"
                              className="px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 tabular-nums"
                            />
                            <input
                              type="number"
                              min={0}
                              max={7}
                              value={payload.storyActiveSegment ?? 0}
                              onChange={(e) =>
                                updatePanelPayload(panel.id, {
                                  storyActiveSegment: Math.max(0, Number(e.target.value) || 0),
                                })
                              }
                              placeholder="Active bar"
                              className="px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 tabular-nums"
                            />
                          </div>
                        )}

                        {/* Optional Stickers (Location, Mentions, Hashtags, Link) */}
                        <div className="p-2.5 rounded-2xl bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 space-y-2">
                          <span className="block font-semibold text-[10.5px] uppercase tracking-wider text-slate-500">
                            Optional Stickers & Tags
                          </span>
                          <div className="grid grid-cols-2 gap-1.5">
                            <input
                              value={payload.storyLocation || ''}
                              onChange={(e) =>
                                updatePanelPayload(panel.id, { storyLocation: e.target.value }, false)
                              }
                              placeholder="Location..."
                              className="px-2 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                            />
                            <input
                              value={payload.storyLinkLabel || ''}
                              onChange={(e) =>
                                updatePanelPayload(panel.id, { storyLinkLabel: e.target.value }, false)
                              }
                              placeholder="Link sticker..."
                              className="px-2 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                            />
                            <input
                              value={payload.storyMentions || ''}
                              onChange={(e) =>
                                updatePanelPayload(panel.id, { storyMentions: e.target.value }, false)
                              }
                              placeholder="@mentions..."
                              className="px-2 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                            />
                            <input
                              value={payload.storyHashtags || ''}
                              onChange={(e) =>
                                updatePanelPayload(panel.id, { storyHashtags: e.target.value }, false)
                              }
                              placeholder="#hashtags..."
                              className="px-2 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                            />
                          </div>

                          <select
                            value={payload.storyStickerType}
                            onChange={(e) =>
                              updatePanelPayload(panel.id, {
                                storyStickerType: e.target.value as any,
                              })
                            }
                            className="w-full px-2.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                          >
                            <option value="none">No Interactive Sticker</option>
                            <option value="poll">Poll Sticker</option>
                            <option value="question">Question Sticker</option>
                            <option value="countdown">Countdown Sticker</option>
                            <option value="slider">Emoji Slider Sticker</option>
                          </select>

                          {payload.storyStickerType !== 'none' && (
                            <div className="space-y-2">
                              {payload.storyStickerType === 'countdown' ? (
                                <div className="grid grid-cols-2 gap-2">
                                  <input
                                    value={payload.storyCountdownTitle || ''}
                                    onChange={(e) =>
                                      updatePanelPayload(panel.id, { storyCountdownTitle: e.target.value }, false)
                                    }
                                    placeholder="Countdown title"
                                    className="px-2 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                                  />
                                  <input
                                    value={payload.storyCountdownTime || ''}
                                    onChange={(e) =>
                                      updatePanelPayload(panel.id, { storyCountdownTime: e.target.value }, false)
                                    }
                                    placeholder="04h : 12m"
                                    className="px-2 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                                  />
                                </div>
                              ) : payload.storyStickerType === 'slider' ? (
                                <div className="space-y-1.5">
                                  <input
                                    value={payload.storyEmojiSliderPrompt || ''}
                                    onChange={(e) =>
                                      updatePanelPayload(panel.id, { storyEmojiSliderPrompt: e.target.value }, false)
                                    }
                                    placeholder="Slider prompt"
                                    className="w-full px-2 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                                  />
                                  <div className="flex items-center gap-2">
                                    <input
                                      value={payload.storyEmojiSliderEmoji || '🔥'}
                                      onChange={(e) =>
                                        updatePanelPayload(panel.id, { storyEmojiSliderEmoji: e.target.value }, false)
                                      }
                                      className="w-12 px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-center"
                                    />
                                    <input
                                      type="range"
                                      min={0}
                                      max={100}
                                      value={payload.storyEmojiSliderValue ?? 75}
                                      onChange={(e) =>
                                        updatePanelPayload(panel.id, { storyEmojiSliderValue: Number(e.target.value) }, false)
                                      }
                                      className="flex-1 accent-sky-500"
                                    />
                                  </div>
                                </div>
                              ) : (
                                <>
                                  <input
                                    value={payload.storyStickerPrompt}
                                    onChange={(e) =>
                                      updatePanelPayload(panel.id, { storyStickerPrompt: e.target.value }, false)
                                    }
                                    placeholder="Sticker prompt"
                                    className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                                  />
                                  {payload.storyStickerType === 'poll' && (
                                    <div className="grid grid-cols-2 gap-2">
                                      <input
                                        value={payload.storyStickerOptionA}
                                        onChange={(e) =>
                                          updatePanelPayload(
                                            panel.id,
                                            { storyStickerOptionA: e.target.value },
                                            false
                                          )
                                        }
                                        placeholder="Option A"
                                        className="px-2 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                                      />
                                      <input
                                        value={payload.storyStickerOptionB}
                                        onChange={(e) =>
                                          updatePanelPayload(
                                            panel.id,
                                            { storyStickerOptionB: e.target.value },
                                            false
                                          )
                                        }
                                        placeholder="Option B"
                                        className="px-2 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                                      />
                                    </div>
                                  )}
                                </>
                              )}
                            </div>
                          )}
                        </div>

                        {/* Optional Music Sticker */}
                        {(payload.storyShowMusicSticker || payload.storyMusicTrack || payload.storyLyrics) && (
                          <div className="p-2.5 rounded-2xl bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="font-semibold text-[10.5px] uppercase tracking-wider text-slate-500">
                                Music Sticker
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  updatePanelPayload(panel.id, {
                                    storyShowMusicSticker: false,
                                    storyMusicTrack: '',
                                    storyMusicArtist: '',
                                    storyLyrics: '',
                                    storyMusicAlbumArt: '',
                                  })
                                }
                                className="text-[10.5px] text-rose-400 hover:underline"
                              >
                                Remove
                              </button>
                            </div>
                            <div className="grid grid-cols-2 gap-1.5">
                              <input
                                value={payload.storyMusicTrack}
                                onChange={(e) =>
                                  updatePanelPayload(panel.id, { storyMusicTrack: e.target.value }, false)
                                }
                                placeholder="Song title..."
                                className="px-2 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                              />
                              <input
                                value={payload.storyMusicArtist || ''}
                                onChange={(e) =>
                                  updatePanelPayload(panel.id, { storyMusicArtist: e.target.value }, false)
                                }
                                placeholder="Artist..."
                                className="px-2 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                              />
                            </div>
                            <textarea
                              value={payload.storyLyrics || ''}
                              onChange={(e) =>
                                updatePanelPayload(panel.id, { storyLyrics: e.target.value }, false)
                              }
                              rows={2}
                              placeholder="Optional lyrics..."
                              className="w-full px-2 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 resize-none"
                            />
                          </div>
                        )}

                        {(payload.storyCaption ||
                          payload.storyMusicTrack ||
                          payload.storyLyrics ||
                          payload.storyLocation ||
                          payload.storyMentions ||
                          payload.storyHashtags ||
                          payload.storyLinkLabel ||
                          payload.storyPrivacyLabel ||
                          payload.storyStickerType !== 'none') && (
                          <button
                            type="button"
                            onClick={() =>
                              updatePanelPayload(panel.id, {
                                storyCaption: '',
                                storyMusicTrack: '',
                                storyMusicArtist: '',
                                storyMusicAlbumArt: '',
                                storyLyrics: '',
                                storyShowMusicSticker: false,
                                storyLocation: '',
                                storyMentions: '',
                                storyHashtags: '',
                                storyLinkLabel: '',
                                storyLinkUrl: '',
                                storyCountdownTitle: '',
                                storyCountdownTime: '',
                                storyEmojiSliderPrompt: '',
                                storyStickerType: 'none',
                                storyStickerPrompt: '',
                                storyStickerOptionA: '',
                                storyStickerOptionB: '',
                                storyPrivacyLabel: '',
                              })
                            }
                            className="w-full py-1.5 px-2.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-400/30 text-rose-400 text-[11px] font-semibold flex items-center justify-center gap-1.5"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Clear Story Content
                          </button>
                        )}
                      </>
                    )}

                    {panel.category === 'live' && (
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          value={payload.liveViewerCount}
                          onChange={(e) =>
                            updatePanelPayload(panel.id, { liveViewerCount: e.target.value }, false)
                          }
                          placeholder="Viewers (1.4K)"
                          className="px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                        />
                        <input
                          value={payload.livePinnedComment}
                          onChange={(e) =>
                            updatePanelPayload(panel.id, { livePinnedComment: e.target.value }, false)
                          }
                          placeholder="Pinned comment..."
                          className="px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                        />
                      </div>
                    )}

                    {(panel.skin === 'story-views-ig' || panel.skin === 'story-views-msg') && (
                      <div className="p-2.5 rounded-2xl bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-[10.5px] uppercase tracking-wider text-slate-500">
                            Viewers ({(payload.storyViewers || []).length})
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updatePanelPayload(panel.id, {
                                storyViewers: [
                                  ...(payload.storyViewers || []),
                                  {
                                    id: `sv_${Date.now().toString(36)}`,
                                    name: project.characters[0]?.name || 'Viewer',
                                    username: project.characters[0]?.username || 'viewer',
                                    reaction: '❤️',
                                    time: 'now',
                                  },
                                ],
                              })
                            }
                            className="text-sky-400 font-semibold flex items-center gap-0.5"
                          >
                            <Plus className="w-3.5 h-3.5" /> Add
                          </button>
                        </div>
                        {(payload.storyViewers || []).map((vw) => (
                          <div key={vw.id} className="grid grid-cols-12 gap-1 items-center">
                            <input
                              value={vw.name}
                              onChange={(e) =>
                                updatePanelPayload(
                                  panel.id,
                                  {
                                    storyViewers: (payload.storyViewers || []).map((x) =>
                                      x.id === vw.id ? { ...x, name: e.target.value } : x
                                    ),
                                  },
                                  false
                                )
                              }
                              placeholder="Name"
                              className="col-span-5 px-2 py-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-[11px]"
                            />
                            <input
                              value={vw.reaction || ''}
                              onChange={(e) =>
                                updatePanelPayload(
                                  panel.id,
                                  {
                                    storyViewers: (payload.storyViewers || []).map((x) =>
                                      x.id === vw.id ? { ...x, reaction: e.target.value } : x
                                    ),
                                  },
                                  false
                                )
                              }
                              placeholder="❤️"
                              className="col-span-2 px-1 py-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-center text-[11px]"
                            />
                            <input
                              value={vw.time}
                              onChange={(e) =>
                                updatePanelPayload(
                                  panel.id,
                                  {
                                    storyViewers: (payload.storyViewers || []).map((x) =>
                                      x.id === vw.id ? { ...x, time: e.target.value } : x
                                    ),
                                  },
                                  false
                                )
                              }
                              placeholder="2m"
                              className="col-span-3 px-1.5 py-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-[11px]"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                updatePanelPayload(panel.id, {
                                  storyViewers: (payload.storyViewers || []).filter((x) => x.id !== vw.id),
                                })
                              }
                              className="col-span-2 flex justify-center text-rose-400"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })()}

            {/* NOTES CATEGORY EDITOR */}
            {panel.category === 'story-notes' && (() => {
              const noteVersion: StoryNotesVersion = payload.noteVersion || payload.storyVersion || 'classic';
              const noteAlign: StoryHeaderAlign = payload.noteHeaderAlign || payload.storyHeaderAlign || 'left';
              const notesList = resolveNoteEntries(payload);
              const usingEntries = Array.isArray(payload.noteEntries) && payload.noteEntries.length > 0;

              const updateEntryAt = (idx: number, patch: Partial<NoteEntry>, record = true) => {
                if (usingEntries) {
                  updatePanelPayload(
                    panel.id,
                    {
                      noteEntries: notesList.map((n, i) => (i === idx ? { ...n, ...patch } : n)),
                    },
                    record
                  );
                  return;
                }
                const nextEntry = { ...notesList[0], ...patch };
                updatePanelPayload(
                  panel.id,
                  {
                    storyCharacterId: nextEntry.characterId ?? payload.storyCharacterId,
                    storyCaption: nextEntry.content,
                    noteTimestamp: nextEntry.timestamp,
                    noteVisibility: nextEntry.audienceLabel,
                    noteMusicTitle: nextEntry.musicTitle,
                    noteMusicArtist: nextEntry.musicArtist,
                    noteMood: nextEntry.mood,
                    noteEmoji: nextEntry.emoji,
                    noteEntries: [nextEntry],
                  },
                  record
                );
              };

              return (
                <div className="space-y-3">
                  {/* Notes Version Switcher: Classic | Minimal | POV */}
                  <div>
                    <span className="block font-semibold text-[10.5px] uppercase tracking-wider text-slate-500 mb-1.5">
                      Notes Mode
                    </span>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(
                        [
                          ['classic', 'Classic'],
                          ['minimal', 'Minimal'],
                          ['pov', 'POV'],
                        ] as [StoryNotesVersion, string][]
                      ).map(([ver, label]) => (
                        <button
                          key={ver}
                          type="button"
                          onClick={() => updatePanelPayload(panel.id, { noteVersion: ver })}
                          className={`py-1.5 rounded-xl border text-[11.5px] font-semibold transition-colors ${
                            noteVersion === ver
                              ? 'border-sky-400 bg-sky-500/15 text-sky-500 dark:text-sky-300'
                              : 'border-slate-200 dark:border-white/10 hover:border-sky-400/50'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Header Alignment */}
                  <div>
                    <span className="block font-semibold text-[10.5px] uppercase tracking-wider text-slate-500 mb-1.5">
                      Header Alignment
                    </span>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(
                        [
                          ['left', 'Left', <AlignLeft key="l" className="w-3.5 h-3.5" />],
                          ['center', 'Center', <AlignCenter key="c" className="w-3.5 h-3.5" />],
                          ['right', 'Right', <AlignRight key="r" className="w-3.5 h-3.5" />],
                        ] as [StoryHeaderAlign, string, React.ReactNode][]
                      ).map(([al, label, icon]) => (
                        <button
                          key={al}
                          type="button"
                          onClick={() => updatePanelPayload(panel.id, { noteHeaderAlign: al })}
                          className={`py-1.5 rounded-xl border text-[11px] font-semibold flex items-center justify-center gap-1 transition-colors ${
                            noteAlign === al
                              ? 'border-sky-400 bg-sky-500/15 text-sky-500 dark:text-sky-300'
                              : 'border-slate-200 dark:border-white/10 hover:border-sky-400/50'
                          }`}
                        >
                          {icon}
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Global Component Visibility Toggles */}
                  <div className="p-2.5 rounded-2xl bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 space-y-2">
                    <span className="block font-semibold text-[10.5px] uppercase tracking-wider text-slate-500">
                      Show / Hide Components
                    </span>
                    <div className="grid grid-cols-2 gap-1.5">
                      {(
                        [
                          ['noteShowAvatar', 'Profile Picture', payload.noteShowAvatar !== false],
                          ['noteShowUsername', 'Username', payload.noteShowUsername !== false],
                          ['noteShowTimestamp', 'Timestamp', payload.noteShowTimestamp !== false],
                          ['noteShowText', 'Note Text', payload.noteShowText !== false],
                          ['noteShowMusicBadge', 'Music Badge', payload.noteShowMusicBadge !== false],
                          ['noteShowAudience', 'Audience Label', payload.noteShowAudience !== false],
                          ['noteShowMood', 'Mood / Emoji', Boolean(payload.noteShowMood || payload.noteShowEmoji)],
                        ] as [keyof Panel['payload'], string, boolean][]
                      ).map(([field, label, active]) => (
                        <button
                          key={String(field)}
                          type="button"
                          onClick={() =>
                            updatePanelPayload(panel.id, {
                              [field]: !active,
                              ...(field === 'noteShowMood' ? { noteShowEmoji: !active } : {}),
                            })
                          }
                          className={`px-2 py-1.5 rounded-lg border text-[10.5px] font-semibold flex items-center justify-between gap-1 transition-colors ${
                            active
                              ? 'border-sky-400/50 bg-sky-500/10 text-sky-600 dark:text-sky-300'
                              : 'border-slate-200 dark:border-white/10 text-slate-400 opacity-75'
                          }`}
                        >
                          <span className="truncate">{label}</span>
                          {active ? <Eye className="w-3 h-3 shrink-0" /> : <EyeOff className="w-3 h-3 shrink-0" />}
                        </button>
                      ))}
                    </div>
                  </div>

                  {panel.skin === 'discord-status' && (
                    <select
                      value={payload.noteDiscordStatus || 'online'}
                      onChange={(e) =>
                        updatePanelPayload(panel.id, { noteDiscordStatus: e.target.value as any })
                      }
                      className="w-full px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                    >
                      <option value="online">Online</option>
                      <option value="idle">Idle</option>
                      <option value="dnd">Do Not Disturb</option>
                      <option value="invisible">Invisible / Offline</option>
                    </select>
                  )}

                  {panel.skin === 'tiktok-notes' && (
                    <MediaPhotoPicker
                      label="Optional Note Photo"
                      value={payload.noteMediaUrl || ''}
                      onChange={(url) => updatePanelPayload(panel.id, { noteMediaUrl: url })}
                      assets={assets}
                      onOpenCanva={() => setCanvaModalOpen(true)}
                    />
                  )}

                  {/* Unlimited Rearrangeable Notes Manager */}
                  <div className="p-2.5 rounded-2xl bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[10.5px] uppercase tracking-wider text-slate-500">
                        Notes ({notesList.length})
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          const nextNote: NoteEntry = {
                            id: `note_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
                            characterId: payload.storyCharacterId || project.characters[0]?.id,
                            timestamp: 'just now',
                            content: '',
                            audienceLabel: payload.noteVisibility || '',
                            musicTitle: '',
                            musicArtist: '',
                            showAvatar: true,
                            showUsername: true,
                            showTimestamp: true,
                            showMusicBadge: Boolean(payload.noteShowMusicBadge),
                            showAudience: Boolean(payload.noteShowAudience),
                          };
                          updatePanelPayload(panel.id, {
                            noteEntries: [...notesList, nextNote],
                          });
                        }}
                        className="px-2 py-1 rounded-lg bg-sky-500/15 text-sky-500 dark:text-sky-300 font-semibold flex items-center gap-1 text-[11px]"
                      >
                        <Plus className="w-3.5 h-3.5" /> Add Note
                      </button>
                    </div>

                    {notesList.map((entry, idx) => (
                      <div
                        key={entry.id}
                        className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[10.5px] font-bold text-slate-400">
                            Note #{idx + 1}
                          </span>
                          <div className="flex items-center gap-1">
                            {idx > 0 && (
                              <button
                                type="button"
                                onClick={() => {
                                  const next = [...notesList];
                                  const [m] = next.splice(idx, 1);
                                  next.splice(idx - 1, 0, m);
                                  updatePanelPayload(panel.id, { noteEntries: next });
                                }}
                                className="p-1 text-slate-400 hover:text-sky-400"
                                title="Move up"
                              >
                                <ArrowUp className="w-3.5 h-3.5" />
                              </button>
                            )}
                            {idx < notesList.length - 1 && (
                              <button
                                type="button"
                                onClick={() => {
                                  const next = [...notesList];
                                  const [m] = next.splice(idx, 1);
                                  next.splice(idx + 1, 0, m);
                                  updatePanelPayload(panel.id, { noteEntries: next });
                                }}
                                className="p-1 text-slate-400 hover:text-sky-400"
                                title="Move down"
                              >
                                <ArrowDown className="w-3.5 h-3.5" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                const copy: NoteEntry = {
                                  ...entry,
                                  id: `note_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
                                };
                                const next = [...notesList];
                                next.splice(idx + 1, 0, copy);
                                updatePanelPayload(panel.id, { noteEntries: next });
                              }}
                              className="p-1 text-slate-400 hover:text-sky-400"
                              title="Duplicate note"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (notesList.length <= 1) {
                                  updatePanelPayload(panel.id, {
                                    noteEntries: [],
                                    storyCaption: '',
                                    noteMusicTitle: '',
                                    noteMusicArtist: '',
                                    noteVisibility: '',
                                  });
                                } else {
                                  updatePanelPayload(panel.id, {
                                    noteEntries: notesList.filter((_, i) => i !== idx),
                                  });
                                }
                              }}
                              className="p-1 text-rose-400 hover:text-rose-300"
                              title={notesList.length > 1 ? 'Delete note' : 'Clear note'}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-1.5">
                          <select
                            value={entry.characterId || payload.storyCharacterId}
                            onChange={(e) => updateEntryAt(idx, { characterId: e.target.value })}
                            className="px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-[11px]"
                          >
                            {project.characters.map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.name}
                              </option>
                            ))}
                          </select>
                          <input
                            value={entry.username || ''}
                            onChange={(e) => updateEntryAt(idx, { username: e.target.value }, false)}
                            placeholder="Custom username..."
                            className="px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-[11px]"
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-1.5">
                          <input
                            value={entry.timestamp || ''}
                            onChange={(e) => updateEntryAt(idx, { timestamp: e.target.value }, false)}
                            placeholder="Timestamp (2m)"
                            className="px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-[11px]"
                          />
                          <input
                            value={entry.audienceLabel || ''}
                            onChange={(e) => updateEntryAt(idx, { audienceLabel: e.target.value }, false)}
                            placeholder="Audience (Close Friends)"
                            className="px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-[11px]"
                          />
                        </div>

                        <textarea
                          value={entry.content}
                          onChange={(e) => updateEntryAt(idx, { content: e.target.value }, false)}
                          rows={noteVersion === 'pov' ? 4 : 2}
                          placeholder="Write note content (auto-wraps & expands)..."
                          className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 resize-y text-[11.5px]"
                        />

                        {(payload.noteShowMusicBadge || entry.musicTitle || entry.musicArtist) && (
                          <div className="grid grid-cols-2 gap-1.5">
                            <input
                              value={entry.musicTitle || ''}
                              onChange={(e) => updateEntryAt(idx, { musicTitle: e.target.value }, false)}
                              placeholder="Song title"
                              className="px-2 py-1 rounded-lg bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-[11px]"
                            />
                            <input
                              value={entry.musicArtist || ''}
                              onChange={(e) => updateEntryAt(idx, { musicArtist: e.target.value }, false)}
                              placeholder="Artist"
                              className="px-2 py-1 rounded-lg bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-[11px]"
                            />
                          </div>
                        )}

                        {(payload.noteShowMood || payload.noteShowEmoji || entry.mood || entry.emoji) && (
                          <div className="grid grid-cols-3 gap-1.5">
                            <input
                              value={entry.emoji || ''}
                              onChange={(e) => updateEntryAt(idx, { emoji: e.target.value }, false)}
                              placeholder="💭"
                              className="px-2 py-1 rounded-lg bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-center text-[11px]"
                            />
                            <input
                              value={entry.mood || ''}
                              onChange={(e) => updateEntryAt(idx, { mood: e.target.value }, false)}
                              placeholder="Mood..."
                              className="col-span-2 px-2 py-1 rounded-lg bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-[11px]"
                            />
                          </div>
                        )}

                        <div className="flex items-center justify-between gap-2 pt-0.5 text-[10.5px] text-slate-400">
                          <div className="flex flex-wrap gap-1">
                            {(
                              [
                                ['showAvatar', 'Avatar', entry.showAvatar !== false],
                                ['showUsername', 'User', entry.showUsername !== false],
                                ['showTimestamp', 'Time', entry.showTimestamp !== false],
                                ['showAudience', 'Audience', entry.showAudience !== false && payload.noteShowAudience !== false],
                                ['showMusicBadge', 'Music', entry.showMusicBadge !== false && payload.noteShowMusicBadge !== false],
                              ] as [keyof NoteEntry, string, boolean][]
                            ).map(([k, lbl, isOn]) => (
                              <button
                                key={String(k)}
                                type="button"
                                onClick={() => updateEntryAt(idx, { [k]: !isOn })}
                                className={`px-1.5 py-0.5 rounded border text-[10px] ${
                                  isOn
                                    ? 'border-sky-400/50 bg-sky-500/10 text-sky-400'
                                    : 'border-slate-200 dark:border-white/10 opacity-60'
                                }`}
                              >
                                {lbl}
                              </button>
                            ))}
                          </div>
                          <input
                            type="color"
                            value={entry.bgColor || '#1e293b'}
                            onChange={(e) => updateEntryAt(idx, { bgColor: e.target.value }, false)}
                            title="Card tint"
                            className="w-6 h-5 rounded cursor-pointer bg-transparent shrink-0"
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-400">Canvas Backdrop Color</span>
                    <div className="flex items-center gap-1.5">
                      {payload.noteBgColor && (
                        <button
                          type="button"
                          onClick={() => updatePanelPayload(panel.id, { noteBgColor: '', noteGradient: '' })}
                          className="text-[10.5px] text-sky-400 hover:underline"
                        >
                          Reset
                        </button>
                      )}
                      <input
                        type="color"
                        value={payload.noteBgColor || '#1e1b4b'}
                        onChange={(e) =>
                          updatePanelPayload(panel.id, { noteBgColor: e.target.value }, false)
                        }
                        className="w-8 h-6 rounded cursor-pointer bg-transparent"
                      />
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* CALLS EDITOR */}
            {panel.category === 'calls' && (
              <div className="space-y-3">
                <select
                  value={payload.callCharacterId}
                  onChange={(e) =>
                    updatePanelPayload(panel.id, { callCharacterId: e.target.value })
                  }
                  className="w-full px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                >
                  {project.characters.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={payload.callState}
                    onChange={(e) =>
                      updatePanelPayload(panel.id, { callState: e.target.value as any })
                    }
                    className="px-2 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                  >
                    <option value="connected">Connected</option>
                    <option value="incoming">Incoming</option>
                    <option value="outgoing">Outgoing</option>
                    <option value="group">Group Call</option>
                    <option value="missed">Missed</option>
                  </select>
                  <select
                    value={payload.callType}
                    onChange={(e) =>
                      updatePanelPayload(panel.id, { callType: e.target.value as 'audio' | 'video' })
                    }
                    className="px-2 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                  >
                    <option value="audio">Audio</option>
                    <option value="video">Video</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    value={payload.callDuration}
                    onChange={(e) =>
                      updatePanelPayload(panel.id, { callDuration: e.target.value }, false)
                    }
                    placeholder="04:19"
                    className="px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                  />
                  {payload.callState === 'group' && (
                    <input
                      value={payload.groupName}
                      onChange={(e) =>
                        updatePanelPayload(panel.id, { groupName: e.target.value }, false)
                      }
                      placeholder="Group call name"
                      className="px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                    />
                  )}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      updatePanelPayload(panel.id, { callMuted: !payload.callMuted })
                    }
                    className={`px-2.5 py-1.5 rounded-xl border text-[11.5px] font-medium ${
                      payload.callMuted
                        ? 'bg-rose-500/15 border-rose-500/40 text-rose-400'
                        : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {payload.callMuted ? 'Mic Muted' : 'Mic Active'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updatePanelPayload(panel.id, { callSpeaker: !payload.callSpeaker })
                    }
                    className={`px-2.5 py-1.5 rounded-xl border text-[11.5px] font-medium ${
                      payload.callSpeaker
                        ? 'bg-sky-500/15 border-sky-500/40 text-sky-400'
                        : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {payload.callSpeaker ? 'Speaker On' : 'Speaker Off'}
                  </button>
                </div>
              </div>
            )}

            {/* LOCKSCREEN & NOTIFICATIONS EDITOR */}
            {(panel.category === 'lockscreen' || panel.category === 'notifications') && (
              <div className="space-y-3">
                {panel.category === 'lockscreen' && (
                  <>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        value={payload.lockTime}
                        onChange={(e) =>
                          updatePanelPayload(panel.id, { lockTime: e.target.value }, false)
                        }
                        placeholder="Clock (2:14)"
                        className="px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                      />
                      <input
                        value={payload.lockDate}
                        onChange={(e) =>
                          updatePanelPayload(panel.id, { lockDate: e.target.value }, false)
                        }
                        placeholder="Date"
                        className="px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        value={payload.carrierName}
                        onChange={(e) =>
                          updatePanelPayload(panel.id, { carrierName: e.target.value }, false)
                        }
                        placeholder="Carrier"
                        className="px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                      />
                      <input
                        value={payload.deviceName || ''}
                        onChange={(e) =>
                          updatePanelPayload(panel.id, { deviceName: e.target.value }, false)
                        }
                        placeholder="Device Name"
                        className="px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        value={payload.alarmLabel || ''}
                        onChange={(e) =>
                          updatePanelPayload(panel.id, { alarmLabel: e.target.value }, false)
                        }
                        placeholder="Alarm label"
                        className="px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                      />
                      <input
                        value={payload.timerRemaining || ''}
                        onChange={(e) =>
                          updatePanelPayload(panel.id, { timerRemaining: e.target.value }, false)
                        }
                        placeholder="Timer (14:28)"
                        className="px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        value={payload.timerLabel || ''}
                        onChange={(e) =>
                          updatePanelPayload(panel.id, { timerLabel: e.target.value }, false)
                        }
                        placeholder="Timer label"
                        className="px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                      />
                      <input
                        value={payload.chargingEta || ''}
                        onChange={(e) =>
                          updatePanelPayload(panel.id, { chargingEta: e.target.value }, false)
                        }
                        placeholder="Charging ETA"
                        className="px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                      />
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <input
                        value={payload.focusName || ''}
                        onChange={(e) =>
                          updatePanelPayload(panel.id, { focusName: e.target.value }, false)
                        }
                        placeholder="Focus mode"
                        className="col-span-2 px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                      />
                      <input
                        type="color"
                        value={payload.focusColor || '#6366f1'}
                        onChange={(e) =>
                          updatePanelPayload(panel.id, { focusColor: e.target.value }, false)
                        }
                        title="Focus accent color"
                        className="w-full h-8 rounded-lg cursor-pointer bg-transparent border border-slate-200 dark:border-white/10"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        value={payload.chargingWattage || ''}
                        onChange={(e) =>
                          updatePanelPayload(panel.id, { chargingWattage: e.target.value }, false)
                        }
                        placeholder="Charging (45W)"
                        className="px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                      />
                      <input
                        value={payload.pinDigits || ''}
                        maxLength={6}
                        onChange={(e) =>
                          updatePanelPayload(panel.id, { pinDigits: e.target.value }, false)
                        }
                        placeholder="PIN digits (1234)"
                        className="px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 tabular-nums"
                      />
                    </div>

                    {panel.skin === 'android-pattern' && (
                      <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-semibold text-slate-500">
                            Pattern Nodes ({(payload.patternSequence || []).join(' → ') || 'None'})
                          </span>
                          <button
                            type="button"
                            onClick={() => updatePanelPayload(panel.id, { patternSequence: [] })}
                            className="text-[11px] text-rose-400 hover:underline"
                          >
                            Clear
                          </button>
                        </div>
                        <div className="grid grid-cols-3 gap-1.5 max-w-[132px] mx-auto">
                          {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((node) => {
                            const seq = payload.patternSequence || [];
                            const active = seq.includes(node);
                            return (
                              <button
                                key={node}
                                type="button"
                                onClick={() =>
                                  updatePanelPayload(panel.id, {
                                    patternSequence: active
                                      ? seq.filter((n) => n !== node)
                                      : [...seq, node],
                                  })
                                }
                                className={`h-8 rounded-lg border text-[11px] font-bold tabular-nums ${
                                  active
                                    ? 'bg-sky-500/20 border-sky-400 text-sky-400'
                                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-white/10'
                                }`}
                              >
                                {node + 1}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Lock Widgets */}
                    <div className="p-2.5 rounded-2xl bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-[10.5px] uppercase tracking-wider text-slate-500">
                          Widgets ({(payload.lockWidgets || []).length})
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updatePanelPayload(panel.id, {
                              lockWidgets: [
                                ...(payload.lockWidgets || []),
                                { id: `lw_${Date.now().toString(36)}`, label: 'Weather', value: '68°' },
                              ],
                            })
                          }
                          className="text-sky-400 font-semibold flex items-center gap-0.5"
                        >
                          <Plus className="w-3.5 h-3.5" /> Add
                        </button>
                      </div>
                      {(payload.lockWidgets || []).map((w) => (
                        <div key={w.id} className="grid grid-cols-12 gap-1 items-center">
                          <input
                            value={w.label}
                            onChange={(e) =>
                              updatePanelPayload(
                                panel.id,
                                {
                                  lockWidgets: (payload.lockWidgets || []).map((x) =>
                                    x.id === w.id ? { ...x, label: e.target.value } : x
                                  ),
                                },
                                false
                              )
                            }
                            placeholder="Label"
                            className="col-span-5 px-2 py-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-[11px]"
                          />
                          <input
                            value={w.value}
                            onChange={(e) =>
                              updatePanelPayload(
                                panel.id,
                                {
                                  lockWidgets: (payload.lockWidgets || []).map((x) =>
                                    x.id === w.id ? { ...x, value: e.target.value } : x
                                  ),
                                },
                                false
                              )
                            }
                            placeholder="Value"
                            className="col-span-5 px-2 py-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-[11px]"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              updatePanelPayload(panel.id, {
                                lockWidgets: (payload.lockWidgets || []).filter((x) => x.id !== w.id),
                              })
                            }
                            className="col-span-2 flex justify-center text-rose-400"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>

                    {/* Live Activities */}
                    <div className="p-2.5 rounded-2xl bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-[10.5px] uppercase tracking-wider text-slate-500">
                          Live Activities ({(payload.liveActivities || []).length})
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updatePanelPayload(panel.id, {
                              liveActivities: [
                                ...(payload.liveActivities || []),
                                {
                                  id: `la_${Date.now().toString(36)}`,
                                  app: 'Transit',
                                  title: 'Train arriving',
                                  subtitle: 'Platform 4',
                                  progress: 65,
                                  badge: '2 min',
                                },
                              ],
                            })
                          }
                          className="text-sky-400 font-semibold flex items-center gap-0.5"
                        >
                          <Plus className="w-3.5 h-3.5" /> Add
                        </button>
                      </div>
                      {(payload.liveActivities || []).map((la) => (
                        <div
                          key={la.id}
                          className="p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 space-y-1.5"
                        >
                          <div className="flex items-center gap-1.5">
                            <input
                              value={la.app}
                              onChange={(e) =>
                                updatePanelPayload(
                                  panel.id,
                                  {
                                    liveActivities: (payload.liveActivities || []).map((x) =>
                                      x.id === la.id ? { ...x, app: e.target.value } : x
                                    ),
                                  },
                                  false
                                )
                              }
                              placeholder="App"
                              className="w-20 px-2 py-1 rounded bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-[11px]"
                            />
                            <input
                              value={la.title}
                              onChange={(e) =>
                                updatePanelPayload(
                                  panel.id,
                                  {
                                    liveActivities: (payload.liveActivities || []).map((x) =>
                                      x.id === la.id ? { ...x, title: e.target.value } : x
                                    ),
                                  },
                                  false
                                )
                              }
                              placeholder="Title"
                              className="flex-1 px-2 py-1 rounded bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-[11px]"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                updatePanelPayload(panel.id, {
                                  liveActivities: (payload.liveActivities || []).filter(
                                    (x) => x.id !== la.id
                                  ),
                                })
                              }
                              className="text-rose-400"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <div className="grid grid-cols-3 gap-1.5">
                            <input
                              value={la.subtitle}
                              onChange={(e) =>
                                updatePanelPayload(
                                  panel.id,
                                  {
                                    liveActivities: (payload.liveActivities || []).map((x) =>
                                      x.id === la.id ? { ...x, subtitle: e.target.value } : x
                                    ),
                                  },
                                  false
                                )
                              }
                              placeholder="Subtitle"
                              className="col-span-2 px-2 py-1 rounded bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-[11px]"
                            />
                            <input
                              value={la.badge}
                              onChange={(e) =>
                                updatePanelPayload(
                                  panel.id,
                                  {
                                    liveActivities: (payload.liveActivities || []).map((x) =>
                                      x.id === la.id ? { ...x, badge: e.target.value } : x
                                    ),
                                  },
                                  false
                                )
                              }
                              placeholder="Badge"
                              className="px-2 py-1 rounded bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-[11px]"
                            />
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={100}
                            value={la.progress}
                            onChange={(e) =>
                              updatePanelPayload(
                                panel.id,
                                {
                                  liveActivities: (payload.liveActivities || []).map((x) =>
                                    x.id === la.id ? { ...x, progress: Number(e.target.value) } : x
                                  ),
                                },
                                false
                              )
                            }
                            className="w-full accent-sky-500"
                          />
                        </div>
                      ))}
                    </div>

                    {/* Quick Settings Toggles */}
                    <div className="p-2.5 rounded-2xl bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-[10.5px] uppercase tracking-wider text-slate-500">
                          Quick Toggles ({(payload.quickToggles || []).length})
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updatePanelPayload(panel.id, {
                              quickToggles: [
                                ...(payload.quickToggles || []),
                                {
                                  id: `qt_${Date.now().toString(36)}`,
                                  label: 'Wi-Fi',
                                  sub: 'Connected',
                                  active: true,
                                },
                              ],
                            })
                          }
                          className="text-sky-400 font-semibold flex items-center gap-0.5"
                        >
                          <Plus className="w-3.5 h-3.5" /> Add
                        </button>
                      </div>
                      {(payload.quickToggles || []).map((qt) => (
                        <div key={qt.id} className="grid grid-cols-12 gap-1 items-center">
                          <input
                            type="checkbox"
                            checked={qt.active}
                            onChange={(e) =>
                              updatePanelPayload(panel.id, {
                                quickToggles: (payload.quickToggles || []).map((x) =>
                                  x.id === qt.id ? { ...x, active: e.target.checked } : x
                                ),
                              })
                            }
                            className="col-span-1"
                            title="Active"
                          />
                          <input
                            value={qt.label}
                            onChange={(e) =>
                              updatePanelPayload(
                                panel.id,
                                {
                                  quickToggles: (payload.quickToggles || []).map((x) =>
                                    x.id === qt.id ? { ...x, label: e.target.value } : x
                                  ),
                                },
                                false
                              )
                            }
                            placeholder="Label"
                            className="col-span-5 px-2 py-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-[11px]"
                          />
                          <input
                            value={qt.sub || ''}
                            onChange={(e) =>
                              updatePanelPayload(
                                panel.id,
                                {
                                  quickToggles: (payload.quickToggles || []).map((x) =>
                                    x.id === qt.id ? { ...x, sub: e.target.value } : x
                                  ),
                                },
                                false
                              )
                            }
                            placeholder="Status"
                            className="col-span-4 px-2 py-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-[11px]"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              updatePanelPayload(panel.id, {
                                quickToggles: (payload.quickToggles || []).filter((x) => x.id !== qt.id),
                              })
                            }
                            className="col-span-2 flex justify-center text-rose-400"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </>
                )}

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-500">
                      Notifications ({payload.notifications.length})
                    </span>
                    <button
                      onClick={() =>
                        updatePanelPayload(panel.id, {
                          notifications: [
                            ...payload.notifications,
                            {
                              id: `notif_${Date.now().toString(36)}`,
                              app: 'Messages',
                              title: project.characters[0]?.name || 'Someone',
                              body: 'new notification...',
                              time: 'now',
                            },
                          ],
                        })
                      }
                      className="text-sky-400 font-semibold flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5 shrink-0" strokeWidth={1.85} />
                      <span>Add Alert</span>
                    </button>
                  </div>
                  {payload.notifications.map((n: NotificationItem) => (
                    <div
                      key={n.id}
                      className="p-2.5 rounded-xl bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 space-y-1.5"
                    >
                      <div className="flex gap-1.5 items-center">
                        <input
                          type="color"
                          value={n.appIconBg || '#0ea5e9'}
                          onChange={(e) => {
                            const next = payload.notifications.map((x) =>
                              x.id === n.id ? { ...x, appIconBg: e.target.value } : x
                            );
                            updatePanelPayload(panel.id, { notifications: next }, false);
                          }}
                          title="App icon color"
                          className="w-7 h-7 rounded cursor-pointer bg-transparent shrink-0"
                        />
                        <input
                          value={n.app}
                          onChange={(e) => {
                            const next = payload.notifications.map((x) =>
                              x.id === n.id ? { ...x, app: e.target.value } : x
                            );
                            updatePanelPayload(panel.id, { notifications: next }, false);
                          }}
                          placeholder="App"
                          className="w-20 px-2 py-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                        />
                        <input
                          value={n.title}
                          onChange={(e) => {
                            const next = payload.notifications.map((x) =>
                              x.id === n.id ? { ...x, title: e.target.value } : x
                            );
                            updatePanelPayload(panel.id, { notifications: next }, false);
                          }}
                          placeholder="Title"
                          className="flex-1 px-2 py-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                        />
                        <button
                          onClick={() =>
                            updatePanelPayload(panel.id, {
                              notifications: payload.notifications.filter((x) => x.id !== n.id),
                            })
                          }
                          className="text-rose-400"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <input
                        value={n.body}
                        onChange={(e) => {
                          const next = payload.notifications.map((x) =>
                            x.id === n.id ? { ...x, body: e.target.value } : x
                          );
                          updatePanelPayload(panel.id, { notifications: next }, false);
                        }}
                        placeholder="Message body"
                        className="w-full px-2 py-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                      />
                      <div className="grid grid-cols-3 gap-1.5">
                        <input
                          value={n.time}
                          onChange={(e) => {
                            const next = payload.notifications.map((x) =>
                              x.id === n.id ? { ...x, time: e.target.value } : x
                            );
                            updatePanelPayload(panel.id, { notifications: next }, false);
                          }}
                          placeholder="Time"
                          className="px-2 py-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-[11px]"
                        />
                        <input
                          value={n.senderName || ''}
                          onChange={(e) => {
                            const next = payload.notifications.map((x) =>
                              x.id === n.id ? { ...x, senderName: e.target.value } : x
                            );
                            updatePanelPayload(panel.id, { notifications: next }, false);
                          }}
                          placeholder="Sender"
                          className="px-2 py-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-[11px]"
                        />
                        <input
                          type="number"
                          min={0}
                          value={n.groupedCount ?? ''}
                          onChange={(e) => {
                            const val = e.target.value ? Number(e.target.value) : undefined;
                            const next = payload.notifications.map((x) =>
                              x.id === n.id ? { ...x, groupedCount: val } : x
                            );
                            updatePanelPayload(panel.id, { notifications: next }, false);
                          }}
                          placeholder="Group #"
                          className="px-2 py-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-[11px] tabular-nums"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        <input
                          value={(n.buttons || []).join(', ')}
                          onChange={(e) => {
                            const btns = e.target.value
                              .split(',')
                              .map((s) => s.trim())
                              .filter(Boolean);
                            const next = payload.notifications.map((x) =>
                              x.id === n.id ? { ...x, buttons: btns } : x
                            );
                            updatePanelPayload(panel.id, { notifications: next }, false);
                          }}
                          placeholder="Buttons (csv)"
                          className="px-2 py-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-[11px]"
                        />
                        <input
                          value={(n.quickReplies || []).join(', ')}
                          onChange={(e) => {
                            const qr = e.target.value
                              .split(',')
                              .map((s) => s.trim())
                              .filter(Boolean);
                            const next = payload.notifications.map((x) =>
                              x.id === n.id ? { ...x, quickReplies: qr } : x
                            );
                            updatePanelPayload(panel.id, { notifications: next }, false);
                          }}
                          placeholder="Quick replies (csv)"
                          className="px-2 py-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-[11px]"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        <input
                          value={n.replyPlaceholder || ''}
                          onChange={(e) => {
                            const next = payload.notifications.map((x) =>
                              x.id === n.id ? { ...x, replyPlaceholder: e.target.value } : x
                            );
                            updatePanelPayload(panel.id, { notifications: next }, false);
                          }}
                          placeholder="Reply placeholder..."
                          className="px-2 py-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-[11px]"
                        />
                        <div className="flex items-center gap-2 px-1">
                          <span className="text-[10px] text-slate-400">Prog</span>
                          <input
                            type="range"
                            min={0}
                            max={100}
                            value={n.progress ?? 0}
                            onChange={(e) => {
                              const next = payload.notifications.map((x) =>
                                x.id === n.id ? { ...x, progress: Number(e.target.value) } : x
                              );
                              updatePanelPayload(panel.id, { notifications: next }, false);
                            }}
                            className="flex-1 accent-sky-500"
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-3 gap-1">
                        <input
                          value={n.calendarDate || ''}
                          onChange={(e) => {
                            const next = payload.notifications.map((x) =>
                              x.id === n.id ? { ...x, calendarDate: e.target.value } : x
                            );
                            updatePanelPayload(panel.id, { notifications: next }, false);
                          }}
                          placeholder="Cal date"
                          className="px-1.5 py-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-[10.5px]"
                        />
                        <input
                          value={n.calendarTime || ''}
                          onChange={(e) => {
                            const next = payload.notifications.map((x) =>
                              x.id === n.id ? { ...x, calendarTime: e.target.value } : x
                            );
                            updatePanelPayload(panel.id, { notifications: next }, false);
                          }}
                          placeholder="Cal time"
                          className="px-1.5 py-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-[10.5px]"
                        />
                        <input
                          value={n.calendarLocation || ''}
                          onChange={(e) => {
                            const next = payload.notifications.map((x) =>
                              x.id === n.id ? { ...x, calendarLocation: e.target.value } : x
                            );
                            updatePanelPayload(panel.id, { notifications: next }, false);
                          }}
                          placeholder="Cal location"
                          className="px-1.5 py-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-[10.5px]"
                        />
                      </div>
                      <div className="flex items-center justify-between gap-2 text-[11px] pt-0.5">
                        <label className="flex items-center gap-1 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(n.silent)}
                            onChange={(e) => {
                              const next = payload.notifications.map((x) =>
                                x.id === n.id ? { ...x, silent: e.target.checked } : x
                              );
                              updatePanelPayload(panel.id, { notifications: next });
                            }}
                          />
                          <span>Silent</span>
                        </label>
                        <label className="flex items-center gap-1 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(n.priority)}
                            onChange={(e) => {
                              const next = payload.notifications.map((x) =>
                                x.id === n.id ? { ...x, priority: e.target.checked } : x
                              );
                              updatePanelPayload(panel.id, { notifications: next });
                            }}
                          />
                          <span>Priority</span>
                        </label>
                        <label className="text-sky-400 hover:underline flex items-center gap-1 cursor-pointer">
                          <ImageIcon className="w-3 h-3" />
                          <span>{n.imageUrl ? 'Change Image' : 'Add Image'}</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={async (e) => {
                              const f = e.target.files?.[0];
                              if (!f) return;
                              const url = await readAndCompressImage(f, { maxDimension: 960, quality: 0.85 });
                              const next = payload.notifications.map((x) =>
                                x.id === n.id ? { ...x, imageUrl: url } : x
                              );
                              updatePanelPayload(panel.id, { notifications: next });
                              e.target.value = '';
                            }}
                          />
                        </label>
                        {n.imageUrl && (
                          <button
                            type="button"
                            onClick={() => {
                              const next = payload.notifications.map((x) =>
                                x.id === n.id ? { ...x, imageUrl: '' } : x
                              );
                              updatePanelPayload(panel.id, { notifications: next });
                            }}
                            className="text-rose-400"
                          >
                            Clear Img
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* NARRATION / NOTES / MINI CANVA EDITOR */}
            {panel.category === 'narration' && (
              <div className="space-y-3">
                {panel.skin === 'canva-card' && (
                  <MediaPhotoPicker
                    label="Mini Canva Graphic"
                    value={payload.storyMediaUrl || payload.postMediaUrl}
                    onChange={(url) =>
                      updatePanelPayload(panel.id, { storyMediaUrl: url, postMediaUrl: url })
                    }
                    assets={assets}
                    onOpenCanva={() => setCanvaModalOpen(true)}
                  />
                )}
                <input
                  value={payload.noteTitle}
                  onChange={(e) =>
                    updatePanelPayload(panel.id, { noteTitle: e.target.value }, false)
                  }
                  placeholder="Note Title"
                  className="w-full px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 font-semibold"
                />
                <textarea
                  value={payload.noteBody}
                  onChange={(e) =>
                    updatePanelPayload(panel.id, { noteBody: e.target.value }, false)
                  }
                  rows={panel.skin === 'canva-card' ? 3 : 6}
                  placeholder={panel.skin === 'canva-card' ? 'Optional caption below graphic...' : 'Write scene narration or note...'}
                  className="w-full px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 resize-none"
                />
                {panel.skin !== 'canva-card' && (
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      value={payload.noteAuthor}
                      onChange={(e) =>
                        updatePanelPayload(panel.id, { noteAuthor: e.target.value }, false)
                      }
                      placeholder="Author"
                      className="px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                    />
                    <input
                      value={payload.noteDate}
                      onChange={(e) =>
                        updatePanelPayload(panel.id, { noteDate: e.target.value }, false)
                      }
                      placeholder="Date"
                      className="px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                    />
                  </div>
                )}
              </div>
            )}

            {/* EMAIL EDITOR */}
            {panel.category === 'corpo' && panel.skin === 'gmail' && (
              <div className="space-y-2.5">
                <input
                  value={payload.emailFrom}
                  onChange={(e) =>
                    updatePanelPayload(panel.id, { emailFrom: e.target.value }, false)
                  }
                  placeholder="From"
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                />
                <input
                  value={payload.emailTo}
                  onChange={(e) =>
                    updatePanelPayload(panel.id, { emailTo: e.target.value }, false)
                  }
                  placeholder="To"
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                />
                <input
                  value={payload.emailSubject}
                  onChange={(e) =>
                    updatePanelPayload(panel.id, { emailSubject: e.target.value }, false)
                  }
                  placeholder="Subject"
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 font-semibold"
                />
                <textarea
                  value={payload.emailBody}
                  onChange={(e) =>
                    updatePanelPayload(panel.id, { emailBody: e.target.value }, false)
                  }
                  rows={6}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 resize-none"
                />
              </div>
            )}

            {/* BROWSER EDITOR */}
            {(panel.category === 'browser' ||
              (panel.category === 'browser-media' && panel.skin === 'google-search')) && (
              <div className="space-y-2.5">
                <input
                  value={payload.browserUrl || ''}
                  onChange={(e) =>
                    updatePanelPayload(panel.id, { browserUrl: e.target.value }, false)
                  }
                  placeholder="https://auverse.studio"
                  className="w-full px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                />
                <input
                  value={payload.browserTitle || ''}
                  onChange={(e) =>
                    updatePanelPayload(panel.id, { browserTitle: e.target.value }, false)
                  }
                  placeholder="Website / Page title"
                  className="w-full px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                />
                <input
                  value={payload.searchQuery}
                  onChange={(e) =>
                    updatePanelPayload(panel.id, { searchQuery: e.target.value }, false)
                  }
                  placeholder="Search query..."
                  className="w-full px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                />
                <textarea
                  value={payload.browserPageBody || ''}
                  onChange={(e) =>
                    updatePanelPayload(panel.id, { browserPageBody: e.target.value }, false)
                  }
                  rows={3}
                  placeholder="Page article / snippet..."
                  className="w-full px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 resize-none"
                />

                {/* Search Results */}
                <div className="p-2.5 rounded-2xl bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[10.5px] uppercase tracking-wider text-slate-500">
                      Search Results ({payload.searchResults.length})
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updatePanelPayload(panel.id, {
                          searchResults: [
                            ...payload.searchResults,
                            {
                              id: `sr_${Date.now().toString(36)}`,
                              title: 'New Search Result',
                              url: 'https://auverse.studio/article',
                              snippet: 'Result summary snippet...',
                            },
                          ],
                        })
                      }
                      className="text-sky-400 font-semibold flex items-center gap-0.5"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add
                    </button>
                  </div>
                  {payload.searchResults.map((sr) => (
                    <div
                      key={sr.id}
                      className="p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 space-y-1"
                    >
                      <div className="flex items-center gap-1.5">
                        <input
                          value={sr.title}
                          onChange={(e) =>
                            updatePanelPayload(
                              panel.id,
                              {
                                searchResults: payload.searchResults.map((x) =>
                                  x.id === sr.id ? { ...x, title: e.target.value } : x
                                ),
                              },
                              false
                            )
                          }
                          placeholder="Title"
                          className="flex-1 px-2 py-1 rounded bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-[11px]"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            updatePanelPayload(panel.id, {
                              searchResults: payload.searchResults.filter((x) => x.id !== sr.id),
                            })
                          }
                          className="text-rose-400"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <input
                        value={sr.url}
                        onChange={(e) =>
                          updatePanelPayload(
                            panel.id,
                            {
                              searchResults: payload.searchResults.map((x) =>
                                x.id === sr.id ? { ...x, url: e.target.value } : x
                              ),
                            },
                            false
                          )
                        }
                        placeholder="URL"
                        className="w-full px-2 py-1 rounded bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-[11px]"
                      />
                      <input
                        value={sr.snippet}
                        onChange={(e) =>
                          updatePanelPayload(
                            panel.id,
                            {
                              searchResults: payload.searchResults.map((x) =>
                                x.id === sr.id ? { ...x, snippet: e.target.value } : x
                              ),
                            },
                            false
                          )
                        }
                        placeholder="Snippet"
                        className="w-full px-2 py-1 rounded bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-[11px]"
                      />
                    </div>
                  ))}
                </div>

                {/* Browser Tabs */}
                <div className="p-2.5 rounded-2xl bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[10.5px] uppercase tracking-wider text-slate-500">
                      Tabs ({(payload.browserTabs || []).length})
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updatePanelPayload(panel.id, {
                          browserTabs: [
                            ...(payload.browserTabs || []),
                            {
                              id: `bt_${Date.now().toString(36)}`,
                              title: 'New Tab',
                              url: 'auverse.studio',
                              active: false,
                            },
                          ],
                        })
                      }
                      className="text-sky-400 font-semibold flex items-center gap-0.5"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add
                    </button>
                  </div>
                  {(payload.browserTabs || []).map((tab) => (
                    <div key={tab.id} className="grid grid-cols-12 gap-1 items-center">
                      <input
                        type="checkbox"
                        checked={Boolean(tab.active)}
                        onChange={(e) =>
                          updatePanelPayload(panel.id, {
                            browserTabs: (payload.browserTabs || []).map((x) => ({
                              ...x,
                              active: x.id === tab.id ? e.target.checked : false,
                            })),
                          })
                        }
                        title="Active tab"
                        className="col-span-1"
                      />
                      <input
                        value={tab.title}
                        onChange={(e) =>
                          updatePanelPayload(
                            panel.id,
                            {
                              browserTabs: (payload.browserTabs || []).map((x) =>
                                x.id === tab.id ? { ...x, title: e.target.value } : x
                              ),
                            },
                            false
                          )
                        }
                        placeholder="Tab title"
                        className="col-span-5 px-2 py-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-[11px]"
                      />
                      <input
                        value={tab.url}
                        onChange={(e) =>
                          updatePanelPayload(
                            panel.id,
                            {
                              browserTabs: (payload.browserTabs || []).map((x) =>
                                x.id === tab.id ? { ...x, url: e.target.value } : x
                              ),
                            },
                            false
                          )
                        }
                        placeholder="URL"
                        className="col-span-4 px-2 py-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-[11px]"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          updatePanelPayload(panel.id, {
                            browserTabs: (payload.browserTabs || []).filter((x) => x.id !== tab.id),
                          })
                        }
                        className="col-span-2 flex justify-center text-rose-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                {/* Bookmarks & Suggestions */}
                <div className="p-2.5 rounded-2xl bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[10.5px] uppercase tracking-wider text-slate-500">
                      Bookmarks ({(payload.browserBookmarks || []).length})
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updatePanelPayload(panel.id, {
                          browserBookmarks: [
                            ...(payload.browserBookmarks || []),
                            {
                              id: `bm_${Date.now().toString(36)}`,
                              label: 'Portal',
                              url: 'https://auverse.studio',
                              color: '#38bdf8',
                            },
                          ],
                        })
                      }
                      className="text-sky-400 font-semibold flex items-center gap-0.5"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add
                    </button>
                  </div>
                  {(payload.browserBookmarks || []).map((bm) => (
                    <div key={bm.id} className="grid grid-cols-12 gap-1 items-center">
                      <input
                        type="color"
                        value={bm.color || '#38bdf8'}
                        onChange={(e) =>
                          updatePanelPayload(
                            panel.id,
                            {
                              browserBookmarks: (payload.browserBookmarks || []).map((x) =>
                                x.id === bm.id ? { ...x, color: e.target.value } : x
                              ),
                            },
                            false
                          )
                        }
                        className="col-span-2 w-full h-6 rounded cursor-pointer bg-transparent"
                      />
                      <input
                        value={bm.label}
                        onChange={(e) =>
                          updatePanelPayload(
                            panel.id,
                            {
                              browserBookmarks: (payload.browserBookmarks || []).map((x) =>
                                x.id === bm.id ? { ...x, label: e.target.value } : x
                              ),
                            },
                            false
                          )
                        }
                        placeholder="Label"
                        className="col-span-4 px-2 py-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-[11px]"
                      />
                      <input
                        value={bm.url}
                        onChange={(e) =>
                          updatePanelPayload(
                            panel.id,
                            {
                              browserBookmarks: (payload.browserBookmarks || []).map((x) =>
                                x.id === bm.id ? { ...x, url: e.target.value } : x
                              ),
                            },
                            false
                          )
                        }
                        placeholder="URL"
                        className="col-span-4 px-2 py-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-[11px]"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          updatePanelPayload(panel.id, {
                            browserBookmarks: (payload.browserBookmarks || []).filter(
                              (x) => x.id !== bm.id
                            ),
                          })
                        }
                        className="col-span-2 flex justify-center text-rose-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                  <input
                    value={(payload.browserSuggestions || []).join(', ')}
                    onChange={(e) =>
                      updatePanelPayload(
                        panel.id,
                        {
                          browserSuggestions: e.target.value
                            .split(',')
                            .map((s) => s.trim())
                            .filter(Boolean),
                        },
                        false
                      )
                    }
                    placeholder="Search suggestions (comma-separated)"
                    className="w-full px-2 py-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-[11px]"
                  />
                </div>

                {/* Downloads */}
                <div className="p-2.5 rounded-2xl bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[10.5px] uppercase tracking-wider text-slate-500">
                      Downloads ({(payload.browserDownloads || []).length})
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updatePanelPayload(panel.id, {
                          browserDownloads: [
                            ...(payload.browserDownloads || []),
                            {
                              id: `bd_${Date.now().toString(36)}`,
                              filename: 'archive_export.zip',
                              size: '14.2 MB',
                              progress: 72,
                              status: 'Downloading...',
                            },
                          ],
                        })
                      }
                      className="text-sky-400 font-semibold flex items-center gap-0.5"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add
                    </button>
                  </div>
                  {(payload.browserDownloads || []).map((dl) => (
                    <div
                      key={dl.id}
                      className="p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 space-y-1"
                    >
                      <div className="flex items-center gap-1.5">
                        <input
                          value={dl.filename}
                          onChange={(e) =>
                            updatePanelPayload(
                              panel.id,
                              {
                                browserDownloads: (payload.browserDownloads || []).map((x) =>
                                  x.id === dl.id ? { ...x, filename: e.target.value } : x
                                ),
                              },
                              false
                            )
                          }
                          placeholder="Filename"
                          className="flex-1 px-2 py-1 rounded bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-[11px]"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            updatePanelPayload(panel.id, {
                              browserDownloads: (payload.browserDownloads || []).filter(
                                (x) => x.id !== dl.id
                              ),
                            })
                          }
                          className="text-rose-400"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        <input
                          value={dl.size}
                          onChange={(e) =>
                            updatePanelPayload(
                              panel.id,
                              {
                                browserDownloads: (payload.browserDownloads || []).map((x) =>
                                  x.id === dl.id ? { ...x, size: e.target.value } : x
                                ),
                              },
                              false
                            )
                          }
                          placeholder="Size"
                          className="px-2 py-1 rounded bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-[11px]"
                        />
                        <input
                          value={dl.status}
                          onChange={(e) =>
                            updatePanelPayload(
                              panel.id,
                              {
                                browserDownloads: (payload.browserDownloads || []).map((x) =>
                                  x.id === dl.id ? { ...x, status: e.target.value } : x
                                ),
                              },
                              false
                            )
                          }
                          placeholder="Status"
                          className="px-2 py-1 rounded bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-[11px]"
                        />
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={dl.progress}
                        onChange={(e) =>
                          updatePanelPayload(
                            panel.id,
                            {
                              browserDownloads: (payload.browserDownloads || []).map((x) =>
                                x.id === dl.id ? { ...x, progress: Number(e.target.value) } : x
                              ),
                            },
                            false
                          )
                        }
                        className="w-full accent-sky-500"
                      />
                    </div>
                  ))}
                </div>

                {/* History */}
                <div className="p-2.5 rounded-2xl bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[10.5px] uppercase tracking-wider text-slate-500">
                      History ({(payload.browserHistory || []).length})
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updatePanelPayload(panel.id, {
                          browserHistory: [
                            ...(payload.browserHistory || []),
                            {
                              id: `bh_${Date.now().toString(36)}`,
                              title: 'Visited Page',
                              url: 'auverse.studio',
                              time: '2:10 PM',
                            },
                          ],
                        })
                      }
                      className="text-sky-400 font-semibold flex items-center gap-0.5"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add
                    </button>
                  </div>
                  {(payload.browserHistory || []).map((h) => (
                    <div key={h.id} className="grid grid-cols-12 gap-1 items-center">
                      <input
                        value={h.title}
                        onChange={(e) =>
                          updatePanelPayload(
                            panel.id,
                            {
                              browserHistory: (payload.browserHistory || []).map((x) =>
                                x.id === h.id ? { ...x, title: e.target.value } : x
                              ),
                            },
                            false
                          )
                        }
                        placeholder="Title"
                        className="col-span-5 px-2 py-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-[11px]"
                      />
                      <input
                        value={h.url}
                        onChange={(e) =>
                          updatePanelPayload(
                            panel.id,
                            {
                              browserHistory: (payload.browserHistory || []).map((x) =>
                                x.id === h.id ? { ...x, url: e.target.value } : x
                              ),
                            },
                            false
                          )
                        }
                        placeholder="URL"
                        className="col-span-3 px-2 py-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-[11px]"
                      />
                      <input
                        value={h.time}
                        onChange={(e) =>
                          updatePanelPayload(
                            panel.id,
                            {
                              browserHistory: (payload.browserHistory || []).map((x) =>
                                x.id === h.id ? { ...x, time: e.target.value } : x
                              ),
                            },
                            false
                          )
                        }
                        placeholder="Time"
                        className="col-span-2 px-1.5 py-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-[11px]"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          updatePanelPayload(panel.id, {
                            browserHistory: (payload.browserHistory || []).filter(
                              (x) => x.id !== h.id
                            ),
                          })
                        }
                        className="col-span-2 flex justify-center text-rose-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* MEDIA EDITOR */}
            {(panel.category === 'media' ||
              (panel.category === 'browser-media' && panel.skin !== 'google-search')) && (
              <div className="space-y-2.5">
                <MediaPhotoPicker
                  label="Artwork / Video Frame / Photo"
                  value={payload.mediaAlbumArt}
                  onChange={(url) => updatePanelPayload(panel.id, { mediaAlbumArt: url })}
                  assets={assets}
                  onOpenCanva={() => setCanvaModalOpen(true)}
                />
                <input
                  value={payload.mediaTrackTitle}
                  onChange={(e) =>
                    updatePanelPayload(panel.id, { mediaTrackTitle: e.target.value }, false)
                  }
                  placeholder="Track / Episode / Video title"
                  className="w-full px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    value={payload.mediaArtist}
                    onChange={(e) =>
                      updatePanelPayload(panel.id, { mediaArtist: e.target.value }, false)
                    }
                    placeholder="Artist / Channel"
                    className="px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                  />
                  <input
                    value={payload.mediaHost || ''}
                    onChange={(e) =>
                      updatePanelPayload(panel.id, { mediaHost: e.target.value }, false)
                    }
                    placeholder="Host / Album"
                    className="px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    value={payload.mediaSubtitle || ''}
                    onChange={(e) =>
                      updatePanelPayload(panel.id, { mediaSubtitle: e.target.value }, false)
                    }
                    placeholder="Subtitle / Audio tag"
                    className="px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                  />
                  <input
                    value={payload.mediaDeviceOutput || ''}
                    onChange={(e) =>
                      updatePanelPayload(panel.id, { mediaDeviceOutput: e.target.value }, false)
                    }
                    placeholder="Output device (AirPods)"
                    className="px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    value={payload.mediaViews || ''}
                    onChange={(e) =>
                      updatePanelPayload(panel.id, { mediaViews: e.target.value }, false)
                    }
                    placeholder="Views (128K)"
                    className="px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                  />
                  <input
                    value={payload.mediaLikes || ''}
                    onChange={(e) =>
                      updatePanelPayload(panel.id, { mediaLikes: e.target.value }, false)
                    }
                    placeholder="Likes (14.2K)"
                    className="px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                  />
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <input
                    value={payload.mediaElapsed || ''}
                    onChange={(e) =>
                      updatePanelPayload(panel.id, { mediaElapsed: e.target.value }, false)
                    }
                    placeholder="1:48"
                    className="px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                  />
                  <input
                    value={payload.mediaDuration}
                    onChange={(e) =>
                      updatePanelPayload(panel.id, { mediaDuration: e.target.value }, false)
                    }
                    placeholder="3:42"
                    className="px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                  />
                  <input
                    value={payload.mediaSpeed || ''}
                    onChange={(e) =>
                      updatePanelPayload(panel.id, { mediaSpeed: e.target.value }, false)
                    }
                    placeholder="1.0x"
                    className="px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <div className="flex justify-between mb-1">
                      <span>Progress</span>
                      <span className="font-mono-nums">{payload.mediaProgress}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={payload.mediaProgress}
                      onChange={(e) =>
                        updatePanelPayload(
                          panel.id,
                          { mediaProgress: Number(e.target.value) },
                          false
                        )
                      }
                      className="w-full accent-sky-500"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between mb-1">
                      <span>Volume</span>
                      <span className="font-mono-nums">{payload.mediaVolume ?? 72}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={payload.mediaVolume ?? 72}
                      onChange={(e) =>
                        updatePanelPayload(
                          panel.id,
                          { mediaVolume: Number(e.target.value) },
                          false
                        )
                      }
                      className="w-full accent-sky-500"
                    />
                  </div>
                </div>
                {panel.skin === 'media-camera' && (
                  <div className="space-y-2">
                    <div className="grid grid-cols-2 gap-2">
                      <select
                        value={payload.mediaCameraMode || 'PHOTO'}
                        onChange={(e) =>
                          updatePanelPayload(panel.id, { mediaCameraMode: e.target.value as any })
                        }
                        className="px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                      >
                        <option value="PHOTO">PHOTO</option>
                        <option value="VIDEO">VIDEO</option>
                        <option value="PORTRAIT">PORTRAIT</option>
                        <option value="CINEMATIC">CINEMATIC</option>
                        <option value="PANO">PANO</option>
                      </select>
                      <input
                        value={payload.mediaCameraZoom || '1.0x'}
                        onChange={(e) =>
                          updatePanelPayload(panel.id, { mediaCameraZoom: e.target.value }, false)
                        }
                        placeholder="1.0x"
                        className="px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                      />
                    </div>
                    <label className="flex items-center justify-between cursor-pointer text-[11.5px]">
                      <span>Camera Flash On</span>
                      <input
                        type="checkbox"
                        checked={Boolean(payload.mediaCameraFlash)}
                        onChange={(e) =>
                          updatePanelPayload(panel.id, { mediaCameraFlash: e.target.checked })
                        }
                      />
                    </label>
                  </div>
                )}

                {panel.skin === 'media-reel' && (
                  <div className="grid grid-cols-3 gap-1.5">
                    <input
                      value={payload.mediaReelLikes || ''}
                      onChange={(e) =>
                        updatePanelPayload(panel.id, { mediaReelLikes: e.target.value }, false)
                      }
                      placeholder="Reel likes"
                      className="px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-[11px]"
                    />
                    <input
                      value={payload.mediaReelComments || ''}
                      onChange={(e) =>
                        updatePanelPayload(panel.id, { mediaReelComments: e.target.value }, false)
                      }
                      placeholder="Comments"
                      className="px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-[11px]"
                    />
                    <input
                      value={payload.mediaReelShares || ''}
                      onChange={(e) =>
                        updatePanelPayload(panel.id, { mediaReelShares: e.target.value }, false)
                      }
                      placeholder="Shares"
                      className="px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-[11px]"
                    />
                  </div>
                )}

                {/* Podcast Chapters */}
                <div className="p-2.5 rounded-2xl bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[10.5px] uppercase tracking-wider text-slate-500">
                      Chapters ({(payload.mediaChapters || []).length})
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updatePanelPayload(panel.id, {
                          mediaChapters: [
                            ...(payload.mediaChapters || []),
                            { id: `mc_${Date.now().toString(36)}`, title: 'New Chapter', time: '04:00' },
                          ],
                        })
                      }
                      className="text-sky-400 font-semibold flex items-center gap-0.5"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add
                    </button>
                  </div>
                  {(payload.mediaChapters || []).map((ch) => (
                    <div key={ch.id} className="grid grid-cols-12 gap-1 items-center">
                      <input
                        value={ch.time}
                        onChange={(e) =>
                          updatePanelPayload(
                            panel.id,
                            {
                              mediaChapters: (payload.mediaChapters || []).map((x) =>
                                x.id === ch.id ? { ...x, time: e.target.value } : x
                              ),
                            },
                            false
                          )
                        }
                        placeholder="04:00"
                        className="col-span-3 px-2 py-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-[11px] tabular-nums"
                      />
                      <input
                        value={ch.title}
                        onChange={(e) =>
                          updatePanelPayload(
                            panel.id,
                            {
                              mediaChapters: (payload.mediaChapters || []).map((x) =>
                                x.id === ch.id ? { ...x, title: e.target.value } : x
                              ),
                            },
                            false
                          )
                        }
                        placeholder="Chapter title"
                        className="col-span-7 px-2 py-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-[11px]"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          updatePanelPayload(panel.id, {
                            mediaChapters: (payload.mediaChapters || []).filter((x) => x.id !== ch.id),
                          })
                        }
                        className="col-span-2 flex justify-center text-rose-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                {/* Gallery Photos */}
                <div className="p-2.5 rounded-2xl bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[10.5px] uppercase tracking-wider text-slate-500">
                      Gallery Items ({(payload.mediaGalleryImages || []).length})
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updatePanelPayload(panel.id, {
                          mediaGalleryImages: [
                            ...(payload.mediaGalleryImages || []),
                            {
                              id: `mg_${Date.now().toString(36)}`,
                              url: '',
                              caption: 'Snapshot',
                              date: 'Today',
                            },
                          ],
                        })
                      }
                      className="text-sky-400 font-semibold flex items-center gap-0.5"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add
                    </button>
                  </div>
                  {(payload.mediaGalleryImages || []).map((gi) => (
                    <div
                      key={gi.id}
                      className="p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 space-y-1.5"
                    >
                      <div className="grid grid-cols-12 gap-1 items-center">
                        <input
                          value={gi.caption}
                          onChange={(e) =>
                            updatePanelPayload(
                              panel.id,
                              {
                                mediaGalleryImages: (payload.mediaGalleryImages || []).map((x) =>
                                  x.id === gi.id ? { ...x, caption: e.target.value } : x
                                ),
                              },
                              false
                            )
                          }
                          placeholder="Caption"
                          className="col-span-6 px-2 py-1 rounded bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-[11px]"
                        />
                        <input
                          value={gi.date}
                          onChange={(e) =>
                            updatePanelPayload(
                              panel.id,
                              {
                                mediaGalleryImages: (payload.mediaGalleryImages || []).map((x) =>
                                  x.id === gi.id ? { ...x, date: e.target.value } : x
                                ),
                              },
                              false
                            )
                          }
                          placeholder="Date"
                          className="col-span-4 px-2 py-1 rounded bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-[11px]"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            updatePanelPayload(panel.id, {
                              mediaGalleryImages: (payload.mediaGalleryImages || []).filter(
                                (x) => x.id !== gi.id
                              ),
                            })
                          }
                          className="col-span-2 flex justify-center text-rose-400"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <MediaPhotoPicker
                        label="Photo"
                        value={gi.url}
                        onChange={(url) =>
                          updatePanelPayload(panel.id, {
                            mediaGalleryImages: (payload.mediaGalleryImages || []).map((x) =>
                              x.id === gi.id ? { ...x, url } : x
                            ),
                          })
                        }
                        assets={assets}
                        onOpenCanva={() => setCanvaModalOpen(true)}
                      />
                    </div>
                  ))}
                </div>

                {/* Live Chat & Album Tracks */}
                <div className="p-2.5 rounded-2xl bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[10.5px] uppercase tracking-wider text-slate-500">
                      Live Chat ({(payload.mediaLiveChat || []).length})
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updatePanelPayload(panel.id, {
                          mediaLiveChat: [
                            ...(payload.mediaLiveChat || []),
                            { id: `mlc_${Date.now().toString(36)}`, user: 'viewer', text: 'omg!!' },
                          ],
                        })
                      }
                      className="text-sky-400 font-semibold flex items-center gap-0.5"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add
                    </button>
                  </div>
                  {(payload.mediaLiveChat || []).map((lc) => (
                    <div key={lc.id} className="grid grid-cols-12 gap-1 items-center">
                      <input
                        value={lc.user}
                        onChange={(e) =>
                          updatePanelPayload(
                            panel.id,
                            {
                              mediaLiveChat: (payload.mediaLiveChat || []).map((x) =>
                                x.id === lc.id ? { ...x, user: e.target.value } : x
                              ),
                            },
                            false
                          )
                        }
                        placeholder="User"
                        className="col-span-4 px-2 py-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-[11px]"
                      />
                      <input
                        value={lc.text}
                        onChange={(e) =>
                          updatePanelPayload(
                            panel.id,
                            {
                              mediaLiveChat: (payload.mediaLiveChat || []).map((x) =>
                                x.id === lc.id ? { ...x, text: e.target.value } : x
                              ),
                            },
                            false
                          )
                        }
                        placeholder="Comment"
                        className="col-span-6 px-2 py-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-[11px]"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          updatePanelPayload(panel.id, {
                            mediaLiveChat: (payload.mediaLiveChat || []).filter((x) => x.id !== lc.id),
                          })
                        }
                        className="col-span-2 flex justify-center text-rose-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="p-2.5 rounded-2xl bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[10.5px] uppercase tracking-wider text-slate-500">
                      Album Tracks ({(payload.mediaTracks || []).length})
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updatePanelPayload(panel.id, {
                          mediaTracks: [
                            ...(payload.mediaTracks || []),
                            {
                              id: `mt_${Date.now().toString(36)}`,
                              num: String((payload.mediaTracks || []).length + 1),
                              title: 'New Track',
                              duration: '3:28',
                              plays: '1.2M',
                            },
                          ],
                        })
                      }
                      className="text-sky-400 font-semibold flex items-center gap-0.5"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add
                    </button>
                  </div>
                  {(payload.mediaTracks || []).map((tr) => (
                    <div key={tr.id} className="grid grid-cols-12 gap-1 items-center">
                      <input
                        value={tr.num}
                        onChange={(e) =>
                          updatePanelPayload(
                            panel.id,
                            {
                              mediaTracks: (payload.mediaTracks || []).map((x) =>
                                x.id === tr.id ? { ...x, num: e.target.value } : x
                              ),
                            },
                            false
                          )
                        }
                        placeholder="#"
                        className="col-span-2 px-1.5 py-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-[11px] text-center"
                      />
                      <input
                        value={tr.title}
                        onChange={(e) =>
                          updatePanelPayload(
                            panel.id,
                            {
                              mediaTracks: (payload.mediaTracks || []).map((x) =>
                                x.id === tr.id ? { ...x, title: e.target.value } : x
                              ),
                            },
                            false
                          )
                        }
                        placeholder="Track title"
                        className="col-span-5 px-2 py-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-[11px]"
                      />
                      <input
                        value={tr.duration}
                        onChange={(e) =>
                          updatePanelPayload(
                            panel.id,
                            {
                              mediaTracks: (payload.mediaTracks || []).map((x) =>
                                x.id === tr.id ? { ...x, duration: e.target.value } : x
                              ),
                            },
                            false
                          )
                        }
                        placeholder="3:28"
                        className="col-span-3 px-1.5 py-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-[11px] tabular-nums"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          updatePanelPayload(panel.id, {
                            mediaTracks: (payload.mediaTracks || []).filter((x) => x.id !== tr.id),
                          })
                        }
                        className="col-span-2 flex justify-center text-rose-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        {/* STYLE & SKIN TAB */}
        {rightTab === 'style' && (
          <div className="space-y-4">
            {/* Notification Banner */}
            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 space-y-2">
              <button
                onClick={() =>
                  updatePanelStyle(panel.id, {
                    notificationBanner: {
                      ...style.notificationBanner,
                      enabled: !style.notificationBanner.enabled,
                    },
                  })
                }
                className="w-full py-1.5 rounded-xl border border-slate-200 dark:border-white/15 font-semibold flex items-center justify-center gap-1.5 hover:border-sky-400"
              >
                <BellPlus className="w-3.5 h-3.5 text-sky-400 shrink-0" strokeWidth={1.85} />
                {style.notificationBanner.enabled
                  ? 'Remove Notification Banner'
                  : 'Add Notification Banner'}
              </button>
              {style.notificationBanner.enabled && (
                <div className="space-y-2 pt-1">
                  <input
                    value={style.notificationBanner.title}
                    onChange={(e) =>
                      updatePanelStyle(
                        panel.id,
                        {
                          notificationBanner: {
                            ...style.notificationBanner,
                            title: e.target.value,
                          },
                        },
                        false
                      )
                    }
                    placeholder="Banner sender / title"
                    className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                  />
                  <input
                    value={style.notificationBanner.body}
                    onChange={(e) =>
                      updatePanelStyle(
                        panel.id,
                        {
                          notificationBanner: {
                            ...style.notificationBanner,
                            body: e.target.value,
                          },
                        },
                        false
                      )
                    }
                    placeholder="Notification text..."
                    className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                  />
                </div>
              )}
            </div>

            {/* Skin Switcher */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="font-semibold text-slate-500 uppercase tracking-wide text-[10.5px]">
                  Skin
                </span>
                <button
                  onClick={() => setStyleModalOpen(true)}
                  className="text-sky-400 font-semibold flex items-center gap-1 hover:underline"
                >
                  <Paintbrush className="w-3 h-3" /> Browse All
                </button>
              </div>
              <select
                value={panel.skin}
                onChange={(e) => updatePanel(panel.id, { skin: e.target.value })}
                className="w-full px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10"
              >
                {sameCategorySkins.map((t) => (
                  <option key={t.skin} value={t.skin}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>

            {panel.skin === 'ig-instant' && (
              <div>
                <span className="block font-semibold text-slate-500 uppercase tracking-wide text-[10.5px] mb-1.5">
                  IG Instant Version
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  {(
                    [
                      ['capture', 'New Instant'],
                      ['reactions', 'Reactions'],
                    ] as const
                  ).map(([ver, label]) => (
                    <button
                      key={ver}
                      onClick={() =>
                        updatePanelPayload(panel.id, { igInstantVersion: ver })
                      }
                      className={`py-2 rounded-xl border text-xs font-semibold transition-colors ${
                        (payload.igInstantVersion || 'reactions') === ver
                          ? 'border-sky-400 bg-sky-500/15 text-sky-400'
                          : 'border-slate-200 dark:border-white/10'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Panel Appearance */}
            <div>
              <span className="block font-semibold text-slate-500 uppercase tracking-wide text-[10.5px] mb-1.5">
                Panel Appearance
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                {(['light', 'dark'] as const).map((mode) => (
                  <button
                    key={mode}
                    onClick={() => updatePanel(panel.id, { appearance: mode })}
                    className={`py-2 rounded-xl border font-semibold capitalize transition-colors ${
                      panel.appearance === mode
                        ? 'border-sky-400 bg-sky-500/15 text-sky-400'
                        : 'border-slate-200 dark:border-white/10'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>

            {/* Message Text Size */}
            <div>
              <span className="block font-semibold text-slate-500 uppercase tracking-wide text-[10.5px] mb-1.5">
                Message Text Size
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                {(['small', 'standard', 'large'] as TextSizeOption[]).map((sz) => (
                  <button
                    key={sz}
                    onClick={() => updatePanelStyle(panel.id, { textSize: sz })}
                    className={`py-1.5 rounded-xl border font-medium capitalize ${
                      style.textSize === sz
                        ? 'border-sky-400 bg-sky-500/15 text-sky-400'
                        : 'border-slate-200 dark:border-white/10'
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>
            </div>

            {panel.category === 'chat' && (
              <>
                {/* Design Variant */}
                <div>
                  <span className="block font-semibold text-slate-500 uppercase tracking-wide text-[10.5px] mb-1.5">
                    Design
                  </span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        ['classic', 'Classic'],
                        ['discontinued', 'Discontinued'],
                        ['ios-glass', 'iOS Glass'],
                      ] as [ChatDesignVariant, string][]
                    ).map(([v, label]) => (
                      <button
                        key={v}
                        onClick={() => updatePanelStyle(panel.id, { designVariant: v })}
                        className={`py-1.5 px-1 rounded-xl border text-[11px] font-medium ${
                          style.designVariant === v
                            ? 'border-sky-400 bg-sky-500/15 text-sky-400'
                            : 'border-slate-200 dark:border-white/10'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Bubble Colors */}
                <div className="space-y-2">
                  <span className="block font-semibold text-slate-500 uppercase tracking-wide text-[10.5px]">
                    Bubble Colors
                  </span>
                  <div className="flex items-center justify-between">
                    <span>Sent</span>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={style.sentBubbleColor || '#007AFF'}
                        onChange={(e) =>
                          updatePanelStyle(
                            panel.id,
                            { sentBubbleColor: e.target.value },
                            false
                          )
                        }
                        className="w-8 h-6 rounded cursor-pointer bg-transparent"
                      />
                      <button
                        onClick={() => updatePanelStyle(panel.id, { sentBubbleColor: '' })}
                        className="text-slate-400 hover:text-white"
                      >
                        Default
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Received</span>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={style.receivedBubbleColor || '#E9E9EB'}
                        onChange={(e) =>
                          updatePanelStyle(
                            panel.id,
                            { receivedBubbleColor: e.target.value },
                            false
                          )
                        }
                        className="w-8 h-6 rounded cursor-pointer bg-transparent"
                      />
                      <button
                        onClick={() =>
                          updatePanelStyle(panel.id, { receivedBubbleColor: '' })
                        }
                        className="text-slate-400 hover:text-white"
                      >
                        Default
                      </button>
                    </div>
                  </div>
                </div>

                {/* Sender & Receiver Text Color */}
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <span className="block text-[10.5px] font-semibold text-slate-500 mb-1">
                      Sender Text
                    </span>
                    <select
                      value={style.senderTextColor}
                      onChange={(e) =>
                        updatePanelStyle(panel.id, {
                          senderTextColor: e.target.value as ColorOverrideOption,
                        })
                      }
                      className="w-full px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                    >
                      <option value="auto">Automatic</option>
                      <option value="white">White</option>
                      <option value="black">Black</option>
                    </select>
                  </div>
                  <div>
                    <span className="block text-[10.5px] font-semibold text-slate-500 mb-1">
                      Receiver Text
                    </span>
                    <select
                      value={style.receiverTextColor}
                      onChange={(e) =>
                        updatePanelStyle(panel.id, {
                          receiverTextColor: e.target.value as ColorOverrideOption,
                        })
                      }
                      className="w-full px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                    >
                      <option value="auto">Automatic</option>
                      <option value="white">White</option>
                      <option value="black">Black</option>
                    </select>
                  </div>
                </div>

                {/* Conversation Frame */}
                <div>
                  <span className="block font-semibold text-slate-500 uppercase tracking-wide text-[10.5px] mb-1.5">
                    Conversation Frame
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(['full', 'scrollable'] as const).map((fr) => (
                      <button
                        key={fr}
                        onClick={() =>
                          updatePanelStyle(panel.id, { conversationFrame: fr })
                        }
                        className={`py-1.5 rounded-xl border capitalize font-medium ${
                          style.conversationFrame === fr
                            ? 'border-sky-400 bg-sky-500/15 text-sky-400'
                            : 'border-slate-200 dark:border-white/10'
                        }`}
                      >
                        {fr === 'full' ? 'Full conversation' : 'Scrollable'}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Typing & Unsent Draft */}
                <div>
                  <span className="block font-semibold text-slate-500 uppercase tracking-wide text-[10.5px] mb-1">
                    Character Typing
                  </span>
                  <select
                    value={style.typingCharacterId}
                    onChange={(e) =>
                      updatePanelStyle(panel.id, { typingCharacterId: e.target.value })
                    }
                    className="w-full px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                  >
                    <option value="">Hidden</option>
                    {project.characters.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} is typing...
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <span className="block font-semibold text-slate-500 uppercase tracking-wide text-[10.5px] mb-1">
                    Unsent Text in Bottom Box
                  </span>
                  <input
                    value={style.unsentDraft}
                    onChange={(e) =>
                      updatePanelStyle(panel.id, { unsentDraft: e.target.value }, false)
                    }
                    placeholder="I wanted to tell you..."
                    className="w-full px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                  />
                </div>

                {/* POV & Thread Controls */}
                <div className="space-y-2.5 pt-2 border-t border-slate-200 dark:border-white/10">
                  <div>
                    <span className="block font-semibold text-slate-500 uppercase tracking-wide text-[10.5px] mb-1">
                      You Are (The Sent Side)
                    </span>
                    <select
                      value={payload.povCharacterId}
                      onChange={(e) => {
                        const nextPov = e.target.value;
                        const swapHeader =
                          payload.threadType === 'direct' && payload.headerCharacterId === nextPov;
                        const fallbackHeader =
                          (payload.povCharacterId && payload.povCharacterId !== nextPov
                            ? payload.povCharacterId
                            : project.characters.find((c) => c.id !== nextPov)?.id) ||
                          payload.headerCharacterId;
                        updatePanelPayload(panel.id, {
                          povCharacterId: nextPov,
                          ...(swapHeader ? { headerCharacterId: fallbackHeader } : {}),
                        });
                      }}
                      className="w-full px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                    >
                      {project.characters.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5">
                    {(['direct', 'group'] as const).map((tt) => (
                      <button
                        key={tt}
                        onClick={() => updatePanelPayload(panel.id, { threadType: tt })}
                        className={`py-1.5 rounded-xl border capitalize font-medium ${
                          payload.threadType === tt
                            ? 'border-sky-400 bg-sky-500/15 text-sky-400'
                            : 'border-slate-200 dark:border-white/10'
                        }`}
                      >
                        {tt}
                      </button>
                    ))}
                  </div>

                  {payload.threadType === 'group' ? (
                    <div className="space-y-2">
                      <input
                        value={payload.groupName}
                        onChange={(e) =>
                          updatePanelPayload(panel.id, { groupName: e.target.value }, false)
                        }
                        placeholder="Group chat name"
                        className="w-full px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                      />
                      <MediaPhotoPicker
                        label="Group Chat Photo"
                        value={payload.groupAvatarUrl}
                        onChange={(url) => updatePanelPayload(panel.id, { groupAvatarUrl: url })}
                        assets={assets}
                        onOpenCanva={() => setCanvaModalOpen(true)}
                      />
                    </div>
                  ) : (
                    <>
                      <div>
                        <span className="block font-semibold text-slate-500 uppercase tracking-wide text-[10.5px] mb-1">
                          Header Cast
                        </span>
                        <select
                          value={payload.headerCharacterId}
                          onChange={(e) =>
                            updatePanelPayload(panel.id, {
                              headerCharacterId: e.target.value,
                            })
                          }
                          className="w-full px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                        >
                          {project.characters.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <span className="block font-semibold text-slate-500 uppercase tracking-wide text-[10.5px] mb-1">
                          Contact Name Override
                        </span>
                        <input
                          value={payload.contactNameOverride}
                          onChange={(e) =>
                            updatePanelPayload(
                              panel.id,
                              { contactNameOverride: e.target.value },
                              false
                            )
                          }
                          placeholder="e.g., my hubby (keeps Cast linked)"
                          className="w-full px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                        />
                      </div>
                    </>
                  )}
                </div>

                <MediaPhotoPicker
                  label="Chat Wallpaper Photo"
                  value={style.wallpaperUrl}
                  onChange={(url) => updatePanelStyle(panel.id, { wallpaperUrl: url })}
                  assets={assets}
                  onOpenCanva={() => setCanvaModalOpen(true)}
                />
              </>
            )}

            <PhoneStatusBarSection
              panelId={panel.id}
              style={style}
              onUpdateStyle={updatePanelStyle}
            />

            {/* Bottom Bar / Blocked & Unread Badge */}
            <div className="grid grid-cols-2 gap-1.5 pt-1">
              <button
                onClick={() =>
                  updatePanelStyle(panel.id, { showBottomPanel: !style.showBottomPanel })
                }
                className={`min-h-[38px] py-1.5 rounded-xl border text-[11px] font-semibold ${
                  style.showBottomPanel
                    ? 'border-violet-400 bg-violet-500/20 text-violet-700 dark:text-purple-100'
                    : 'border-slate-200 dark:border-purple-400/20 text-slate-600 dark:text-purple-200/70'
                }`}
              >
                Bottom Bar
              </button>
              <button
                onClick={() =>
                  updatePanelStyle(panel.id, { userBlocked: !style.userBlocked })
                }
                className={`min-h-[38px] py-1.5 rounded-xl border text-[11px] font-semibold ${
                  style.userBlocked
                    ? 'border-rose-400 bg-rose-500/15 text-rose-400'
                    : 'border-slate-200 dark:border-purple-400/20 text-slate-600 dark:text-purple-200/70'
                }`}
              >
                Blocked
              </button>
            </div>

            <div>
              <span className={FIELD_LABEL_CLASS}>Unread Count Badge</span>
              <input
                value={style.backBadge}
                onChange={(e) =>
                  updatePanelStyle(panel.id, { backBadge: e.target.value }, false)
                }
                placeholder="e.g., 3"
                className={`${PURPLE_INPUT_CLASS} tabular-nums`}
              />
              <p className={HELPER_TEXT_CLASS}>
                Optional unread counter badge shown in chat headers.
              </p>
            </div>
          </div>
        )}

        {/* LAYOUT & FX TAB */}
        {rightTab === 'layout' && (
          <div className="space-y-4">
            {/* Overlays & Interactive Elements Insertion */}
            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-500 uppercase tracking-wide text-[10.5px] flex items-center gap-1">
                  <Layers className="w-3.5 h-3.5 text-sky-400" />
                  Add Interactive Layer
                </span>
                <span className="text-[10px] font-mono-nums text-slate-400">
                  {(payload.overlayElements || []).length} active
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    ['text', 'Text Box'],
                    ['sticker', 'Sticker'],
                    ['emoji', 'Emoji'],
                    ['gif', 'GIF'],
                    ['image', 'Image'],
                    ['video', 'Video'],
                    ['audio', 'Audio'],
                    ['poll', 'Poll'],
                    ['slider', 'Slider'],
                    ['question', 'Question'],
                    ['mention', '@Mention'],
                    ['hashtag', '#Hashtag'],
                    ['link', 'Link'],
                    ['countdown', 'Countdown'],
                    ['location', 'Location'],
                    ['music-sticker', 'Music Tag'],
                    ['music-card', 'Music Card'],
                    ['lyrics', 'Lyrics'],
                    ['volume', 'Volume'],
                    ['button', 'Button'],
                    ['badge', 'Badge'],
                  ] as [OverlayElementType, string][]
                ).map(([type, label]) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => addOverlayElement(panel.id, type)}
                    className="py-1.5 px-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 hover:border-sky-400 text-[10.5px] font-medium truncate"
                  >
                    + {label}
                  </button>
                ))}
              </div>

              {(payload.overlayElements || []).length > 0 && (
                <div className="space-y-1.5 pt-1 border-t border-slate-200 dark:border-white/10">
                  {(payload.overlayElements || []).map((ov) => (
                    <div
                      key={ov.id}
                      onClick={() => setSelectedComponentId(`ov:${ov.id}`)}
                      className={`px-2 py-1.5 rounded-lg border flex items-center justify-between gap-1.5 cursor-pointer ${
                        selectedComponentId === `ov:${ov.id}`
                          ? 'bg-sky-500/15 border-sky-400 text-sky-300'
                          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-white/10'
                      }`}
                    >
                      <span className="truncate text-[11px] font-medium">
                        {ov.type}: {ov.text || ov.prompt || ov.label || ov.musicTitle || ov.emoji || ov.id}
                      </span>
                      <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={() => updateOverlayElement(panel.id, ov.id, { hidden: !ov.hidden })}
                          className="p-0.5 text-slate-400 hover:text-white"
                          title={ov.hidden ? 'Show' : 'Hide'}
                        >
                          {ov.hidden ? <EyeOff className="w-3 h-3 text-amber-400" /> : <Eye className="w-3 h-3" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => updateOverlayElement(panel.id, ov.id, { locked: !ov.locked })}
                          className="p-0.5 text-slate-400 hover:text-white"
                          title={ov.locked ? 'Unlock' : 'Lock'}
                        >
                          {ov.locked ? <Lock className="w-3 h-3 text-amber-400" /> : <Unlock className="w-3 h-3" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => duplicateOverlayElement(panel.id, ov.id)}
                          className="p-0.5 text-slate-400 hover:text-sky-400"
                          title="Duplicate"
                        >
                          <Copy className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteOverlayElement(panel.id, ov.id)}
                          className="p-0.5 text-slate-400 hover:text-rose-400"
                          title="Delete"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Z-Order & Grouping */}
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => bringPanelForward(panel.id)}
                className="py-1.5 rounded-xl border border-slate-200 dark:border-white/15 font-medium flex items-center justify-center gap-1 hover:border-sky-400"
              >
                <ArrowUp className="w-3.5 h-3.5" /> Bring Forward
              </button>
              <button
                type="button"
                onClick={() => sendPanelBackward(panel.id)}
                className="py-1.5 rounded-xl border border-slate-200 dark:border-white/15 font-medium flex items-center justify-center gap-1 hover:border-sky-400"
              >
                <ArrowDown className="w-3.5 h-3.5" /> Send Backward
              </button>
              {selectedPanelIds.length > 1 && (
                <button
                  type="button"
                  onClick={() => groupSelectedPanels()}
                  className="col-span-2 py-1.5 rounded-xl bg-sky-500/15 border border-sky-400/40 text-sky-300 font-semibold flex items-center justify-center gap-1"
                >
                  <Group className="w-3.5 h-3.5" /> Group {selectedPanelIds.length} Selected Panels
                </button>
              )}
              {style.groupId && (
                <button
                  type="button"
                  onClick={() => ungroupPanel(panel.id)}
                  className="col-span-2 py-1.5 rounded-xl bg-amber-500/15 border border-amber-400/40 text-amber-300 font-semibold flex items-center justify-center gap-1"
                >
                  <Ungroup className="w-3.5 h-3.5" /> Ungroup Panel
                </button>
              )}
            </div>

            <div>
              <div className="flex justify-between mb-1">
                <span className="font-semibold text-slate-500">Panel Width</span>
                <span className="font-mono-nums">{panel.width}px</span>
              </div>
              <input
                type="range"
                min={220}
                max={900}
                value={panel.width}
                onChange={(e) =>
                  updatePanel(panel.id, { width: Number(e.target.value) }, false)
                }
                className="w-full accent-sky-500"
              />
            </div>

            <div>
              <div className="flex justify-between mb-1">
                <span className="font-semibold text-slate-500">Min Height</span>
                <span className="font-mono-nums">{style.height ? `${style.height}px` : 'Auto'}</span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="range"
                  min={220}
                  max={1200}
                  value={style.height || 520}
                  onChange={(e) =>
                    updatePanelStyle(panel.id, { height: Number(e.target.value) }, false)
                  }
                  className="flex-1 accent-sky-500"
                />
                {style.height && (
                  <button
                    type="button"
                    onClick={() => updatePanelStyle(panel.id, { height: undefined })}
                    className="text-[11px] text-sky-400 hover:underline"
                  >
                    Auto
                  </button>
                )}
              </div>
            </div>

            <div>
              <div className="flex justify-between mb-1">
                <span className="font-semibold text-slate-500 flex items-center gap-1">
                  <RotateCw className="w-3 h-3" /> Rotation
                </span>
                <span className="font-mono-nums">{style.rotation || 0}°</span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="range"
                  min={-180}
                  max={180}
                  value={style.rotation || 0}
                  onChange={(e) =>
                    updatePanelStyle(panel.id, { rotation: Number(e.target.value) }, false)
                  }
                  className="flex-1 accent-sky-500"
                />
                {(style.rotation || 0) !== 0 && (
                  <button
                    type="button"
                    onClick={() => updatePanelStyle(panel.id, { rotation: 0 })}
                    className="text-[11px] text-sky-400 hover:underline"
                  >
                    Reset
                  </button>
                )}
              </div>
            </div>

            <div>
              <div className="flex justify-between mb-1">
                <span className="font-semibold text-slate-500">Corner Radius</span>
                <span className="font-mono-nums">{style.cornerRadius}px</span>
              </div>
              <input
                type="range"
                min={0}
                max={48}
                value={style.cornerRadius}
                onChange={(e) =>
                  updatePanelStyle(
                    panel.id,
                    { cornerRadius: Number(e.target.value) },
                    false
                  )
                }
                className="w-full accent-sky-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <div className="flex justify-between mb-1">
                  <span className="font-semibold text-slate-500">Opacity</span>
                  <span className="font-mono-nums">{style.opacity}%</span>
                </div>
                <input
                  type="range"
                  min={15}
                  max={100}
                  value={style.opacity}
                  onChange={(e) =>
                    updatePanelStyle(panel.id, { opacity: Number(e.target.value) }, false)
                  }
                  className="w-full accent-sky-500"
                />
              </div>
              <div>
                <div className="flex justify-between mb-1">
                  <span className="font-semibold text-slate-500">Blur</span>
                  <span className="font-mono-nums">{style.panelBlur || 0}px</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={20}
                  value={style.panelBlur || 0}
                  onChange={(e) =>
                    updatePanelStyle(panel.id, { panelBlur: Number(e.target.value) }, false)
                  }
                  className="w-full accent-sky-500"
                />
              </div>
            </div>

            <div>
              <span className="block font-semibold text-slate-500 mb-1.5">Font Family</span>
              <select
                value={style.fontFamily}
                onChange={(e) =>
                  updatePanelStyle(panel.id, { fontFamily: e.target.value as any })
                }
                className="w-full px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10"
              >
                <option value="system">Native Platform (SF / System)</option>
                <option value="jakarta">Plus Jakarta Sans</option>
                <option value="serif">Editorial Serif</option>
                <option value="mono">Monospace</option>
              </select>
            </div>

            <div>
              <span className="block font-semibold text-slate-500 mb-1.5">Animation</span>
              <select
                value={style.animation || 'none'}
                onChange={(e) =>
                  updatePanelStyle(panel.id, { animation: e.target.value as any })
                }
                className="w-full px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10"
              >
                <option value="none">None</option>
                <option value="float">Float</option>
                <option value="pulse">Pulse</option>
                <option value="fade-in">Fade In</option>
                <option value="slide-up">Slide Up</option>
                <option value="glow">Glow</option>
              </select>
            </div>

            <div>
              <span className="block font-semibold text-slate-500 mb-1.5">Background Gradient</span>
              <div className="grid grid-cols-4 gap-1.5">
                {[
                  ['None', ''],
                  ['Dusk', 'linear-gradient(135deg,#312e81,#be185d)'],
                  ['Ocean', 'linear-gradient(135deg,#0f172a,#0284c7)'],
                  ['Mint', 'linear-gradient(135deg,#064e3b,#0ea5e9)'],
                ].map(([label, grad]) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => updatePanelStyle(panel.id, { backgroundGradient: grad })}
                    className={`py-1.5 rounded-xl border text-[11px] font-medium ${
                      (style.backgroundGradient || '') === grad
                        ? 'border-sky-400 bg-sky-500/15 text-sky-400'
                        : 'border-slate-200 dark:border-white/10'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="font-semibold text-slate-500">Shadow Depth & Tint</span>
                <input
                  type="color"
                  value={style.shadowColor || '#000000'}
                  onChange={(e) =>
                    updatePanelStyle(panel.id, { shadowColor: e.target.value }, false)
                  }
                  className="w-6 h-5 rounded cursor-pointer bg-transparent"
                  title="Custom shadow tint"
                />
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {(['none', 'soft', 'elevated'] as const).map((sh) => (
                  <button
                    key={sh}
                    onClick={() => updatePanelStyle(panel.id, { shadowLevel: sh })}
                    className={`py-1.5 rounded-xl border capitalize font-medium ${
                      style.shadowLevel === sh
                        ? 'border-sky-400 bg-sky-500/15 text-sky-400'
                        : 'border-slate-200 dark:border-white/10'
                    }`}
                  >
                    {sh}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
