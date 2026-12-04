import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BellPlus,
  Clock,
  Image as ImageIcon,
  Mic,
  Paintbrush,
  Phone,
  Plus,
  Send,
  Sparkles,
  Trash2,
  Upload,
  Video,
  X,
} from 'lucide-react';
import { useStudioStore } from '../store/useStudioStore';
import {
  ChatDesignVariant,
  ChatMessage,
  ColorOverrideOption,
  MediaAsset,
  Panel,
  PanelStyleSettings,
  PostPrivacyAudience,
  Project,
  StatusBarBatteryStyle,
  StatusBarConnection,
  StatusBarNetworkLabel,
  StatusBarPhoneTop,
  StatusBarSimMode,
  TextSizeOption,
  XPostType,
} from '../types/studio';
import { resolveStatusBarSettings, TEMPLATE_CATALOG } from '../data/templateCatalog';
import { readAndCompressImage } from '../lib/imageUtils';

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
            <p className={HELPER_TEXT_CLASS}>
              Clock time shown on the top-left of the screen.
            </p>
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
    updatePanel,
    updatePanelPayload,
    updatePanelStyle,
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
              panel.skin !== 'ig-instant' && (
              <div className="space-y-3">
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

                <MediaPhotoPicker
                  label="Story Photo / Background"
                  value={payload.storyMediaUrl}
                  onChange={(url) => updatePanelPayload(panel.id, { storyMediaUrl: url })}
                  assets={assets}
                  onOpenCanva={() => setCanvaModalOpen(true)}
                />

                <div className="grid grid-cols-2 gap-2">
                  <input
                    value={payload.storyCaption}
                    onChange={(e) =>
                      updatePanelPayload(panel.id, { storyCaption: e.target.value }, false)
                    }
                    placeholder="Story caption..."
                    className="px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                  />
                  <input
                    value={payload.storyTimestamp || ''}
                    onChange={(e) =>
                      updatePanelPayload(panel.id, { storyTimestamp: e.target.value }, false)
                    }
                    placeholder="Time (2h)"
                    className="px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                  />
                </div>
                <input
                  value={payload.storyMusicTrack}
                  onChange={(e) =>
                    updatePanelPayload(panel.id, { storyMusicTrack: e.target.value }, false)
                  }
                  placeholder="Music track..."
                  className="w-full px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                />
                <select
                  value={payload.storyStickerType}
                  onChange={(e) =>
                    updatePanelPayload(panel.id, {
                      storyStickerType: e.target.value as any,
                    })
                  }
                  className="w-full px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                >
                  <option value="none">No Sticker</option>
                  <option value="poll">Poll Sticker</option>
                  <option value="question">Question Sticker</option>
                </select>
                {payload.storyStickerType !== 'none' && (
                  <div className="space-y-2">
                    <input
                      value={payload.storyStickerPrompt}
                      onChange={(e) =>
                        updatePanelPayload(panel.id, { storyStickerPrompt: e.target.value }, false)
                      }
                      placeholder="Sticker prompt"
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10"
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
                          className="px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10"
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
                          className="px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                        />
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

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

            {/* LOCKSCREEN EDITOR */}
            {panel.category === 'lockscreen' && (
              <div className="space-y-3">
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
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-500">Notifications</span>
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
                  {payload.notifications.map((n) => (
                    <div
                      key={n.id}
                      className="p-2.5 rounded-xl bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 space-y-1.5"
                    >
                      <div className="flex gap-1.5">
                        <input
                          value={n.app}
                          onChange={(e) => {
                            const next = payload.notifications.map((x) =>
                              x.id === n.id ? { ...x, app: e.target.value } : x
                            );
                            updatePanelPayload(panel.id, { notifications: next }, false);
                          }}
                          placeholder="App"
                          className="w-24 px-2 py-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10"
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

            {/* MEDIA & BROWSER EDITOR */}
            {panel.category === 'browser-media' && (
              <div className="space-y-2.5">
                {panel.skin === 'google-search' ? (
                  <input
                    value={payload.searchQuery}
                    onChange={(e) =>
                      updatePanelPayload(panel.id, { searchQuery: e.target.value }, false)
                    }
                    placeholder="Search query..."
                    className="w-full px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                  />
                ) : (
                  <>
                    <input
                      value={payload.mediaTrackTitle}
                      onChange={(e) =>
                        updatePanelPayload(panel.id, { mediaTrackTitle: e.target.value }, false)
                      }
                      placeholder="Track / Video title"
                      className="w-full px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                    />
                    <input
                      value={payload.mediaArtist}
                      onChange={(e) =>
                        updatePanelPayload(panel.id, { mediaArtist: e.target.value }, false)
                      }
                      placeholder="Artist / Channel"
                      className="w-full px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                    />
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
                  </>
                )}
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
            <div>
              <div className="flex justify-between mb-1">
                <span className="font-semibold text-slate-500">Panel Width</span>
                <span className="font-mono-nums">{panel.width}px</span>
              </div>
              <input
                type="range"
                min={280}
                max={640}
                value={panel.width}
                onChange={(e) =>
                  updatePanel(panel.id, { width: Number(e.target.value) }, false)
                }
                className="w-full accent-sky-500"
              />
            </div>

            <div>
              <div className="flex justify-between mb-1">
                <span className="font-semibold text-slate-500">Corner Radius</span>
                <span className="font-mono-nums">{style.cornerRadius}px</span>
              </div>
              <input
                type="range"
                min={0}
                max={36}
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

            <div>
              <div className="flex justify-between mb-1">
                <span className="font-semibold text-slate-500">Opacity</span>
                <span className="font-mono-nums">{style.opacity}%</span>
              </div>
              <input
                type="range"
                min={30}
                max={100}
                value={style.opacity}
                onChange={(e) =>
                  updatePanelStyle(panel.id, { opacity: Number(e.target.value) }, false)
                }
                className="w-full accent-sky-500"
              />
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
              <span className="block font-semibold text-slate-500 mb-1.5">Shadow Depth</span>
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
