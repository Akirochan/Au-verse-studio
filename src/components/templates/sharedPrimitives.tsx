import React, { useRef } from 'react';
import { BadgeCheck, Bell, Camera, Lock, MessageCircle } from 'lucide-react';
import { Character, PanelStyleSettings, PlatformHandleKey } from '../../types/studio';
import { resolveStatusBarSettings } from '../../data/templateCatalog';
import { LiveText, useLiveEdit } from './LiveEditContext';
import { readAndCompressImage } from '../../lib/imageUtils';

export function getPlatformKeyForSkin(skin: string): PlatformHandleKey | null {
  if (skin === 'x-post' || skin === 'x-profile') return 'x';
  if (
    skin === 'instagram-post' ||
    skin === 'instagram-dm' ||
    skin === 'ig-profile' ||
    skin === 'ig-story' ||
    skin === 'ig-instant' ||
    skin === 'ig-live' ||
    skin === 'ig-inbox' ||
    skin === 'ig-notes' ||
    skin === 'ig-note-reply' ||
    skin === 'ig-note-menu' ||
    skin === 'story-views-ig' ||
    skin === 'media-reel'
  ) {
    return 'instagram';
  }
  if (
    skin === 'tiktok-post' ||
    skin === 'tiktok-profile' ||
    skin === 'tiktok-story' ||
    skin === 'tiktok-notes' ||
    skin === 'tiktok-live' ||
    skin === 'tiktok-dm' ||
    skin === 'tiktok-inbox'
  ) {
    return 'tiktok';
  }
  if (
    skin === 'discord' ||
    skin === 'discord-call' ||
    skin === 'discord-status' ||
    skin === 'discord-story'
  ) {
    return 'discord';
  }
  if (skin === 'threads-post' || skin === 'threads-profile') return 'threads';
  if (skin === 'reddit-post') return 'reddit';
  if (skin === 'telegram' || skin === 'telegram-call') return 'telegram';
  if (
    skin === 'facebook-post' ||
    skin === 'fb-profile' ||
    skin === 'fb-story' ||
    skin === 'messenger-story' ||
    skin === 'messenger-notes'
  ) {
    return 'facebook';
  }
  return null;
}

export function getCharacterHandle(character: Character | undefined, skin: string): string {
  if (!character) return 'user';
  const platformKey = getPlatformKeyForSkin(skin);
  const specific = platformKey ? character.platformUsernames?.[platformKey]?.trim() : '';
  const raw = specific || character.username || character.name || 'user';
  return raw.replace(/^@+/, '');
}

export function getContrastText(hex: string, override: 'auto' | 'white' | 'black'): string {
  if (override === 'white') return '#FFFFFF';
  if (override === 'black') return '#0F172A';
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return '#FFFFFF';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.62 ? '#0F172A' : '#FFFFFF';
}

export function getTextSizeClass(size: PanelStyleSettings['textSize']): string {
  if (size === 'small') return 'text-[13px] leading-[1.38]';
  if (size === 'large') return 'text-[16px] leading-[1.45]';
  return 'text-[14.5px] leading-[1.42]';
}

export function getFontFamilyStyle(font: PanelStyleSettings['fontFamily']): React.CSSProperties {
  if (font === 'jakarta') return { fontFamily: "'Plus Jakarta Sans', sans-serif" };
  if (font === 'serif') return { fontFamily: "Georgia, 'Times New Roman', serif" };
  if (font === 'mono') return { fontFamily: "'JetBrains Mono', monospace" };
  return { fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'DM Sans', sans-serif" };
}

export function AvatarCircle({
  character,
  src,
  name,
  size = 36,
  className = '',
  onChangeUrl,
}: {
  character?: Character;
  src?: string;
  name?: string;
  size?: number;
  className?: string;
  onChangeUrl?: (url: string) => void;
}) {
  const { editable, onUpdateCharacter } = useLiveEdit();
  const fileRef = useRef<HTMLInputElement>(null);
  const url = src || character?.avatarUrl || '';
  const display = name || character?.displayName || character?.name || 'NC';
  const initials = display
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('') || 'NC';

  const bg = character?.colorTheme || '#64748B';
  const canEdit = Boolean(editable && (onChangeUrl || character));

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const dataUrl = await readAndCompressImage(f, { maxDimension: 512, quality: 0.86 });
    if (onChangeUrl) {
      onChangeUrl(dataUrl);
    } else if (character) {
      onUpdateCharacter(character.id, { avatarUrl: dataUrl });
    }
    e.target.value = '';
  };

  return (
    <div
      style={{ width: size, height: size, backgroundColor: url ? undefined : bg }}
      onClick={
        canEdit
          ? (e) => {
              e.stopPropagation();
              fileRef.current?.click();
            }
          : undefined
      }
      data-stop-canvas-drag={canEdit ? 'true' : undefined}
      className={`relative group/av rounded-full overflow-hidden shrink-0 flex items-center justify-center font-semibold text-white select-none ${
        canEdit ? 'cursor-pointer hover:ring-2 hover:ring-sky-400' : ''
      } ${className}`}
      title={canEdit ? 'Click to upload profile picture' : undefined}
    >
      {url ? (
        <img
          src={url}
          alt={display}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
      ) : (
        <span style={{ fontSize: Math.max(10, Math.round(size * 0.36)) }}>{initials}</span>
      )}
      {canEdit && (
        <>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleFile}
          />
          <span className="opacity-0 group-hover/av:opacity-100 transition-opacity absolute inset-0 bg-black/45 flex items-center justify-center text-white pointer-events-none">
            <Camera className="w-3.5 h-3.5" />
          </span>
        </>
      )}
    </div>
  );
}

export function VerifiedOrPrivateBadge({
  character,
  isDark = false,
  forcePrivate = false,
  forceVerified = false,
}: {
  character?: Character;
  isDark?: boolean;
  forcePrivate?: boolean;
  forceVerified?: boolean;
}) {
  const { editable, onUpdateCharacter } = useLiveEdit();
  const showVerified = Boolean(forceVerified || character?.verified);
  const showPrivate = Boolean(forcePrivate || character?.isPrivate);

  if (!showVerified && !showPrivate) {
    if (!editable || !character) return null;
    return (
      <button
        type="button"
        data-stop-canvas-drag="true"
        onClick={(e) => {
          e.stopPropagation();
          onUpdateCharacter(character.id, { verified: true });
        }}
        className="opacity-0 group-hover:opacity-50 hover:!opacity-100 inline-flex items-center justify-center w-4 h-4 rounded-full border border-dashed border-current/40 text-[9px] shrink-0"
        title="Click to add verification badge"
      >
        ✓
      </button>
    );
  }

  const handleToggle = (e: React.MouseEvent) => {
    if (!editable || !character) return;
    e.stopPropagation();
    if (character.verified && !character.isPrivate) {
      onUpdateCharacter(character.id, { verified: false, isPrivate: true });
    } else if (character.isPrivate) {
      onUpdateCharacter(character.id, { verified: false, isPrivate: false });
    } else {
      onUpdateCharacter(character.id, { verified: true });
    }
  };

  return (
    <span
      onClick={editable && character ? handleToggle : undefined}
      data-stop-canvas-drag={editable && character ? 'true' : undefined}
      className={`inline-flex items-center gap-0.5 shrink-0 ${
        editable && character ? 'cursor-pointer hover:scale-110 transition-transform' : ''
      }`}
      title={editable && character ? 'Click to toggle Verified / Private / None' : undefined}
    >
      {showVerified && (
        <BadgeCheck
          className="w-4 h-4 text-[#1D9BF0] shrink-0 inline-block align-middle"
          strokeWidth={1.85}
          aria-label="Verified"
        />
      )}
      {showPrivate && (
        <Lock
          className={`w-3.5 h-3.5 shrink-0 inline-block align-middle ${
            isDark ? 'text-slate-200' : 'text-slate-900'
          }`}
          strokeWidth={1.85}
          aria-label="Protected account"
        />
      )}
    </span>
  );
}

function StatusWifiIcon({ strength }: { strength: 1 | 2 | 3 }) {
  return (
    <svg viewBox="0 0 16 12" className="w-[14px] h-[11px] shrink-0" aria-hidden="true">
      <path
        d="M1.2 4.2C4.9 0.9 11.1 0.9 14.8 4.2"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        opacity={strength >= 3 ? 1 : 0.25}
      />
      <path
        d="M3.7 6.8C6.1 4.6 9.9 4.6 12.3 6.8"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        opacity={strength >= 2 ? 1 : 0.25}
      />
      <circle cx="8" cy="10" r="1.45" fill="currentColor" opacity={strength >= 1 ? 1 : 0.25} />
    </svg>
  );
}

function StatusSignalBars({ strength }: { strength: 0 | 1 | 2 | 3 | 4 }) {
  const heights = [3.5, 5.5, 7.5, 9.5];
  return (
    <span className="inline-flex items-end gap-[1.5px] h-[10px] shrink-0" aria-hidden="true">
      {heights.map((h, idx) => (
        <span
          key={idx}
          style={{ height: `${h}px` }}
          className={`w-[2.2px] rounded-[0.6px] bg-current ${
            strength >= idx + 1 ? 'opacity-100' : 'opacity-25'
          }`}
        />
      ))}
    </span>
  );
}

function StatusDualSignalBars({
  sim1,
  sim2,
}: {
  sim1: 0 | 1 | 2 | 3 | 4;
  sim2: 0 | 1 | 2 | 3 | 4;
}) {
  return (
    <span className="inline-flex flex-col justify-center gap-[2px] h-[11px] shrink-0" aria-hidden="true">
      <span className="inline-flex items-end gap-[1.3px] h-[5px]">
        {[2.2, 3.1, 4, 5].map((h, idx) => (
          <span
            key={idx}
            style={{ height: `${h}px` }}
            className={`w-[2px] rounded-[0.5px] bg-current ${
              sim1 >= idx + 1 ? 'opacity-100' : 'opacity-25'
            }`}
          />
        ))}
      </span>
      <span className="inline-flex items-center gap-[1.3px] h-[3px]">
        {[0, 1, 2, 3].map((idx) => (
          <span
            key={idx}
            className={`w-[2px] h-[2.5px] rounded-[0.5px] bg-current ${
              sim2 >= idx + 1 ? 'opacity-100' : 'opacity-25'
            }`}
          />
        ))}
      </span>
    </span>
  );
}

function StatusBoltSvg({ className = 'w-2.5 h-2.5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 12 16" className={className} fill="currentColor" aria-hidden="true">
      <path d="M7.1 0.5L1.2 8.7H5.5L4.7 15.5L10.8 7.1H6.4L7.1 0.5Z" />
    </svg>
  );
}

function StatusMoonSvg({ className = 'w-3 h-3' }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={className} fill="currentColor" aria-hidden="true">
      <path d="M13.6 10.7A6.1 6.1 0 0 1 5.3 2.4a.5.5 0 0 0-.65-.63A6.5 6.5 0 1 0 14.23 11.35a.5.5 0 0 0-.63-.65Z" />
    </svg>
  );
}

function StatusAirplaneSvg({ className = 'w-3.5 h-3.5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z" />
    </svg>
  );
}

export function IosStatusBar({
  time = '8:46',
  isDark = false,
  style,
}: {
  time?: string;
  isDark?: boolean;
  style?: Partial<PanelStyleSettings>;
}) {
  const { editable, onUpdateStyle } = useLiveEdit();
  const cfg = resolveStatusBarSettings(style);
  const displayTime = (style?.statusBarTime?.trim() ? style.statusBarTime : time) || cfg.time || '8:46';
  const fg = isDark ? 'text-white' : 'text-slate-950';
  const isLowBattery = cfg.batteryPercent <= 20;
  const batteryFillColor = isLowBattery ? '#FF3B30' : isDark ? '#FFFFFF' : '#0F172A';
  const showWifi = cfg.connection === 'wifi' || cfg.connection === 'both';
  const showMobile = cfg.connection === 'mobile' || cfg.connection === 'both';

  const cycleSignal = (e: React.MouseEvent) => {
    if (!editable) return;
    e.stopPropagation();
    const nextSig = ((cfg.sim1Signal + 1) % 5) as 0 | 1 | 2 | 3 | 4;
    onUpdateStyle({ statusBarSim1Signal: nextSig });
  };

  const cycleWifi = (e: React.MouseEvent) => {
    if (!editable) return;
    e.stopPropagation();
    const nextWifi = (cfg.wifiStrength === 3 ? 1 : cfg.wifiStrength + 1) as 1 | 2 | 3;
    onUpdateStyle({ statusBarWifiStrength: nextWifi });
  };

  const toggleCharging = (e: React.MouseEvent) => {
    if (!editable) return;
    e.stopPropagation();
    onUpdateStyle({ statusBarCharging: !cfg.charging });
  };

  return (
    <div
      className={`relative px-4 pt-2.5 pb-1.5 flex items-center justify-between gap-1.5 min-h-[34px] ${fg} select-none`}
    >
      {cfg.phoneTop === 'notch' && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-[104px] h-[19px] rounded-b-[13px] bg-black flex items-start justify-center pt-[5px]"
        >
          <span className="w-8 h-[2.5px] rounded-full bg-zinc-800/90" />
        </div>
      )}
      {cfg.phoneTop === 'punch-hole' && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-[7px] left-1/2 -translate-x-1/2 w-[13px] h-[13px] rounded-full bg-black ring-1 ring-white/15 flex items-center justify-center"
        >
          <span className="w-[4.5px] h-[4.5px] rounded-full bg-zinc-800" />
        </div>
      )}
      {cfg.phoneTop === 'pill' && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-[6px] left-1/2 -translate-x-1/2 w-[72px] h-[19px] rounded-full bg-black ring-1 ring-white/10"
        />
      )}

      {/* Left: Time + Optional Do Not Disturb moon */}
      <div className="flex items-center gap-1 min-w-0 max-w-[112px] z-10">
        <LiveText
          componentId="sb-time"
          value={displayTime}
          onCommit={(val) => onUpdateStyle({ statusBarTime: val })}
          className="text-[13px] font-semibold tracking-tight tabular-nums leading-none truncate"
        />
        {cfg.dnd && <StatusMoonSvg className="w-3 h-3 shrink-0 opacity-95" />}
      </div>

      {/* Right: Connection, SIM/VoLTE, Battery */}
      <div className="flex items-center gap-[4.5px] justify-end shrink-0 z-10">
        {cfg.connection === 'airplane' ? (
          <StatusAirplaneSvg className="w-[13.5px] h-[13.5px] shrink-0" />
        ) : (
          <>
            {showMobile && cfg.volte && (
              <span
                className={`px-[3px] py-[0.5px] rounded-[2.5px] border text-[6.5px] font-bold leading-[8px] tracking-tighter shrink-0 ${
                  isDark ? 'border-white/75 text-white' : 'border-slate-900/75 text-slate-900'
                }`}
              >
                VoLTE
              </span>
            )}
            {showMobile &&
              (cfg.simMode === 'dual' ? (
                <div className="inline-flex items-center gap-[3px] shrink-0">
                  <span onClick={cycleSignal} className={editable ? 'cursor-pointer' : ''} title={editable ? 'Click to cycle signal' : undefined}>
                    <StatusDualSignalBars sim1={cfg.sim1Signal} sim2={cfg.sim2Signal} />
                  </span>
                  <div className="flex flex-col leading-[7.5px] text-[7.2px] font-bold tracking-tight">
                    <span>{cfg.sim1Network}</span>
                    <span className="opacity-75">{cfg.sim2Network}</span>
                  </div>
                </div>
              ) : (
                <div className="inline-flex items-center gap-[3px] shrink-0">
                  <span onClick={cycleSignal} className={editable ? 'cursor-pointer' : ''} title={editable ? 'Click to cycle signal bars' : undefined}>
                    <StatusSignalBars strength={cfg.sim1Signal} />
                  </span>
                  <LiveText
                    componentId="sb-network"
                    value={cfg.sim1Network}
                    onCommit={(val) => {
                      const clean = val.trim().toUpperCase();
                      if (['5G', '4.5G', '4G', 'LTE', '3G'].includes(clean)) {
                        onUpdateStyle({ statusBarSim1Network: clean as any });
                      }
                    }}
                    className="text-[10px] font-bold leading-none tracking-tight"
                  />
                </div>
              ))}
            {showWifi && (
              <span onClick={cycleWifi} className={editable ? 'cursor-pointer' : ''} title={editable ? 'Click to cycle Wi-Fi strength' : undefined}>
                <StatusWifiIcon strength={cfg.wifiStrength} />
              </span>
            )}
          </>
        )}

        {/* Battery */}
        {cfg.batteryStyle === 'beside' && (
          <LiveText
            componentId="sb-battery"
            value={`${cfg.batteryPercent}%`}
            onCommit={(val) => {
              const num = parseInt(val.replace(/[^\d]/g, ''), 10);
              if (Number.isFinite(num)) {
                onUpdateStyle({ statusBarBatteryPercent: Math.min(100, Math.max(0, num)) });
              }
            }}
            className={`text-[10.5px] font-semibold tabular-nums leading-none ${
              isLowBattery ? 'text-[#FF3B30]' : ''
            }`}
          />
        )}

        {cfg.batteryStyle === 'inside' ? (
          <div
            onClick={toggleCharging}
            className={`inline-flex items-center gap-[2px] shrink-0 ${editable ? 'cursor-pointer' : ''}`}
            title={editable ? 'Click to toggle charging' : undefined}
          >
            <div className="inline-flex items-center shrink-0">
              <div
                className={`relative w-[25px] h-[12.5px] rounded-[3.5px] border overflow-hidden ${
                  isDark ? 'border-white/60 bg-white/20' : 'border-slate-900/55 bg-slate-900/15'
                }`}
              >
                <div
                  className={`absolute inset-0 flex items-center justify-center text-[8.5px] font-extrabold tabular-nums leading-none ${
                    isDark ? 'text-white' : 'text-slate-950'
                  }`}
                >
                  {cfg.batteryPercent}
                </div>
                <div
                  className="absolute inset-y-0 left-0 overflow-hidden"
                  style={{
                    width: `${cfg.batteryPercent}%`,
                    backgroundColor: batteryFillColor,
                  }}
                >
                  <div
                    className="w-[23px] h-full flex items-center justify-center text-[8.5px] font-extrabold tabular-nums leading-none"
                    style={{
                      color: isLowBattery ? '#FFFFFF' : isDark ? '#0F172A' : '#FFFFFF',
                    }}
                  >
                    {cfg.batteryPercent}
                  </div>
                </div>
              </div>
              <span
                className={`w-[1.5px] h-[4.5px] rounded-r-[1px] ml-[1px] ${
                  isDark ? 'bg-white/60' : 'bg-slate-900/55'
                }`}
              />
            </div>
            {cfg.charging && (
              <StatusBoltSvg className="w-[7.5px] h-[10.5px] shrink-0 text-[#34C759]" />
            )}
          </div>
        ) : (
          <div
            onClick={toggleCharging}
            className={`inline-flex items-center shrink-0 ${editable ? 'cursor-pointer' : ''}`}
            title={editable ? 'Click to toggle charging' : undefined}
          >
            <div
              className={`relative w-[21px] h-[11px] rounded-[3px] border p-[1.5px] flex items-center ${
                isDark ? 'border-white/70' : 'border-slate-900/70'
              }`}
            >
              <div
                className="h-full rounded-[1.5px] transition-[width] duration-150"
                style={{
                  width: `${cfg.batteryPercent}%`,
                  backgroundColor: batteryFillColor,
                }}
              />
            </div>
            <span
              className={`w-[1.5px] h-[4px] rounded-r-[1px] ml-[1px] ${
                isDark ? 'bg-white/65' : 'bg-slate-900/65'
              }`}
            />
            {cfg.charging && (
              <StatusBoltSvg className="w-[7.5px] h-[10.5px] ml-[2px] shrink-0 text-[#34C759]" />
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export function AndroidStatusBar({
  time = '8:46',
  isDark = true,
  style,
}: {
  time?: string;
  isDark?: boolean;
  style?: Partial<PanelStyleSettings>;
}) {
  const { editable, onUpdateStyle } = useLiveEdit();
  const cfg = resolveStatusBarSettings(style);
  const displayTime = (style?.statusBarTime?.trim() ? style.statusBarTime : time) || cfg.time || '8:46';
  const fg = isDark ? 'text-white' : 'text-slate-950';

  return (
    <div className={`relative px-4 pt-2 pb-1.5 flex items-center justify-between gap-2 min-h-[32px] ${fg} select-none`}>
      {/* Punch-hole camera */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-[8px] left-1/2 -translate-x-1/2 w-[11px] h-[11px] rounded-full bg-black ring-1 ring-white/15"
      />
      <div className="flex items-center gap-1.5 text-[12px] font-medium tabular-nums">
        <LiveText
          componentId="android-sb-time"
          value={displayTime}
          onCommit={(val) => onUpdateStyle({ statusBarTime: val })}
          className="font-semibold"
        />
        <span className="opacity-70">·</span>
        <LiveText
          componentId="android-sb-carrier"
          value={cfg.carrier}
          onCommit={(val) => onUpdateStyle({ statusBarCarrier: val })}
          className="text-[11px] opacity-80 truncate max-w-[78px]"
        />
      </div>

      <div className="flex items-center gap-2 text-[11px]">
        <span
          onClick={editable ? (e) => { e.stopPropagation(); onUpdateStyle({ statusBarWifiStrength: (cfg.wifiStrength === 3 ? 1 : cfg.wifiStrength + 1) as 1|2|3 }); } : undefined}
          className={editable ? 'cursor-pointer' : ''}
        >
          <StatusWifiIcon strength={cfg.wifiStrength} />
        </span>
        <span
          onClick={editable ? (e) => { e.stopPropagation(); onUpdateStyle({ statusBarSim1Signal: ((cfg.sim1Signal + 1) % 5) as 0|1|2|3|4 }); } : undefined}
          className={editable ? 'cursor-pointer' : ''}
        >
          <StatusSignalBars strength={cfg.sim1Signal} />
        </span>
        <span className="text-[10px] font-semibold">{cfg.sim1Network}</span>
        <span
          onClick={editable ? (e) => { e.stopPropagation(); onUpdateStyle({ statusBarCharging: !cfg.charging }); } : undefined}
          className={`inline-flex items-center gap-0.5 font-mono-nums font-semibold ${editable ? 'cursor-pointer' : ''}`}
        >
          {cfg.charging && <StatusBoltSvg className="w-2.5 h-2.5 text-emerald-400" />}
          <LiveText
            componentId="android-sb-bat"
            value={`${cfg.batteryPercent}%`}
            onCommit={(val) => {
              const num = parseInt(val.replace(/[^\d]/g, ''), 10);
              if (Number.isFinite(num)) onUpdateStyle({ statusBarBatteryPercent: Math.min(100, Math.max(0, num)) });
            }}
          />
        </span>
      </div>
    </div>
  );
}

export function NotificationBannerOverlay({
  style,
  characters,
}: {
  style: PanelStyleSettings;
  characters: Character[];
}) {
  const banner = style.notificationBanner;
  if (!banner?.enabled) return null;
  const char =
    characters.find((c) => c.id === banner.characterId) ||
    (banner.mode === 'message' ? characters[1] || characters[0] : undefined);
  const title = banner.mode === 'message' && char ? char.nickname || char.name : banner.title;

  return (
    <div className="absolute top-3 left-3 right-3 z-30 rounded-[20px] bg-slate-900/85 backdrop-blur-xl border border-white/15 px-3.5 py-2.5 shadow-2xl text-white flex items-center gap-3">
      {banner.mode === 'message' && char ? (
        <AvatarCircle character={char} size={34} />
      ) : (
        <div className="w-8 h-8 rounded-xl bg-sky-500/90 flex items-center justify-center shrink-0">
          {banner.mode === 'message' ? (
            <MessageCircle className="w-4 h-4 text-white" strokeWidth={1.85} />
          ) : (
            <Bell className="w-4 h-4 text-white" strokeWidth={1.85} />
          )}
        </div>
      )}
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[12.5px] font-semibold truncate">{title || banner.appName}</span>
          <span className="text-[11px] text-slate-300 shrink-0">{banner.time || 'now'}</span>
        </div>
        <p className="text-[12px] text-slate-200 truncate">{banner.body}</p>
      </div>
    </div>
  );
}

export function SafeAreaHomeBar({ isDark = false }: { isDark?: boolean }) {
  return (
    <div className="pt-2 pb-1.5 flex justify-center select-none">
      <div
        className={`w-28 h-1 rounded-full ${
          isDark ? 'bg-white/60' : 'bg-slate-900/65'
        }`}
      />
    </div>
  );
}

export function XLogoSvg({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="currentColor">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

export function IgSendPlaneSvg({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.85}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M22 3L9.2 14.5" />
      <path d="M22 3L15 21L10.5 13.5L3 9.5L22 3Z" />
    </svg>
  );
}

export function DiscordGamepadSvg({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="currentColor">
      <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994.021-.041.001-.09-.041-.106a13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.061 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.028zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" />
    </svg>
  );
}

export function TikTokNoteSvg({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="currentColor">
      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
    </svg>
  );
}

export function IgHeartOutlineSvg({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M16.792 3.904A4.989 4.989 0 0 1 21.5 9.122c0 3.072-2.652 4.959-5.197 7.222-2.512 2.243-3.865 3.469-4.303 3.752-.477-.309-2.143-1.823-4.303-3.752C5.141 14.072 2.5 12.167 2.5 9.122a4.989 4.989 0 0 1 4.708-5.218 4.21 4.21 0 0 1 3.675 1.941c.84 1.175.98 1.763 1.12 1.763s.278-.588 1.11-1.766a4.17 4.17 0 0 1 3.679-1.938Z" />
    </svg>
  );
}

export function IgComposeSvg({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.85}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12.202 3.203H5.25a3 3 0 0 0-3 3V18.75a3 3 0 0 0 3 3h12.547a3 3 0 0 0 3-3v-6.952" />
      <path d="M10.002 17.226H6.774v-3.228L18.607 2.165a1.417 1.417 0 0 1 2.004 0l1.224 1.225a1.417 1.417 0 0 1 0 2.004Z" />
    </svg>
  );
}

export function IgMetaAiRingSvg({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="none">
      <defs>
        <linearGradient id="igMetaAiGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#00C2FF" />
          <stop offset="52%" stopColor="#3B82F6" />
          <stop offset="100%" stopColor="#A855F7" />
        </linearGradient>
      </defs>
      <circle cx="12" cy="12" r="8.2" stroke="url(#igMetaAiGrad)" strokeWidth="2.8" />
    </svg>
  );
}

export function IgMusicBarsSvg({ className = 'w-3 h-3' }: { className?: string }) {
  return (
    <svg viewBox="0 0 14 14" aria-hidden="true" className={className} fill="currentColor">
      <rect x="1.5" y="4.5" width="2" height="5" rx="1" />
      <rect x="6" y="2" width="2" height="10" rx="1" />
      <rect x="10.5" y="5" width="2" height="4" rx="1" />
    </svg>
  );
}

export function IgLocationPinRedSvg({ className = 'w-2.5 h-2.5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className={className} fill="currentColor">
      <path d="M8 1.5A4.5 4.5 0 0 0 3.5 6c0 3.2 4.5 8.5 4.5 8.5S12.5 9.2 12.5 6A4.5 4.5 0 0 0 8 1.5Zm0 6.2a1.7 1.7 0 1 1 0-3.4 1.7 1.7 0 0 1 0 3.4Z" />
    </svg>
  );
}

export function TikTokHeartFilledSvg({ className = 'w-7 h-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="currentColor">
      <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
    </svg>
  );
}

export function TikTokCommentFilledSvg({ className = 'w-7 h-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="currentColor">
      <path d="M12 3C6.48 3 2 6.82 2 11.5c0 2.13.94 4.07 2.48 5.56L3.4 20.6a.6.6 0 0 0 .81.73l4.18-1.76A11.3 11.3 0 0 0 12 20c5.52 0 10-3.82 10-8.5S17.52 3 12 3Zm-3.5 9.6a1.1 1.1 0 1 1 0-2.2 1.1 1.1 0 0 1 0 2.2Zm3.5 0a1.1 1.1 0 1 1 0-2.2 1.1 1.1 0 0 1 0 2.2Zm3.5 0a1.1 1.1 0 1 1 0-2.2 1.1 1.1 0 0 1 0 2.2Z" />
    </svg>
  );
}

export function TikTokBookmarkFilledSvg({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="currentColor">
      <path d="M6 3.5A2.5 2.5 0 0 1 8.5 1h7A2.5 2.5 0 0 1 18 3.5v18.1a.6.6 0 0 1-.95.48L12 18.4l-5.05 3.68a.6.6 0 0 1-.95-.48V3.5Z" />
    </svg>
  );
}

export function TikTokShareFilledSvg({ className = 'w-7 h-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="currentColor">
      <path d="M14.5 5.2V2.4a.6.6 0 0 1 1.02-.43l7.2 7.1a.6.6 0 0 1 0 .86l-7.2 7.1a.6.6 0 0 1-1.02-.43v-2.88c-5.15 0-8.68 1.67-11.2 5.28-.28.4-.9.14-.82-.34C3.35 12.1 7.6 5.95 14.5 5.2Z" />
    </svg>
  );
}


