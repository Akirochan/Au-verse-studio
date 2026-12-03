import React from 'react';
import { Bell, Lock, MessageCircle, Wifi } from 'lucide-react';
import { Character, PanelStyleSettings, PlatformHandleKey } from '../../types/studio';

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
    skin === 'story-views-ig'
  ) {
    return 'instagram';
  }
  if (
    skin === 'tiktok-post' ||
    skin === 'tiktok-profile' ||
    skin === 'tiktok-story' ||
    skin === 'tiktok-live' ||
    skin === 'tiktok-dm' ||
    skin === 'tiktok-inbox'
  ) {
    return 'tiktok';
  }
  if (skin === 'discord' || skin === 'discord-call') return 'discord';
  if (skin === 'threads-post' || skin === 'threads-profile') return 'threads';
  if (skin === 'reddit-post') return 'reddit';
  if (skin === 'telegram' || skin === 'telegram-call') return 'telegram';
  if (skin === 'facebook-post' || skin === 'fb-profile' || skin === 'fb-story') {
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
  if (size === 'small') return 'text-[13px] leading-[1.32]';
  if (size === 'large') return 'text-[16px] leading-[1.38]';
  return 'text-[14.5px] leading-[1.35]';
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
}: {
  character?: Character;
  src?: string;
  name?: string;
  size?: number;
  className?: string;
}) {
  const url = src || character?.avatarUrl || '';
  const display = name || character?.displayName || character?.name || 'NC';
  const initials = display
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('') || 'NC';

  const bg = character?.colorTheme || '#64748B';

  return (
    <div
      style={{ width: size, height: size, backgroundColor: url ? undefined : bg }}
      className={`rounded-full overflow-hidden shrink-0 flex items-center justify-center font-semibold text-white select-none ${className}`}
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
    </div>
  );
}

export function VerifiedOrPrivateBadge({
  character,
  isDark = false,
}: {
  character?: Character;
  isDark?: boolean;
}) {
  if (!character) return null;
  return (
    <>
      {character.verified && (
        <svg
          viewBox="0 0 24 24"
          className="w-4 h-4 text-[#1D9BF0] shrink-0 inline-block"
          fill="currentColor"
          aria-label="Verified"
        >
          <path d="M22.25 12c0-1.43-.88-2.67-2.19-3.34.46-1.39.2-2.9-.81-3.91s-2.52-1.27-3.91-.81c-.66-1.31-1.91-2.19-3.34-2.19s-2.67.88-3.33 2.19c-1.4-.46-2.91-.2-3.92.81s-1.26 2.52-.8 3.91c-1.31.67-2.2 1.91-2.2 3.34s.89 2.67 2.2 3.34c-.46 1.39-.21 2.9.8 3.91s2.52 1.26 3.91.81c.67 1.31 1.91 2.19 3.34 2.19s2.68-.88 3.34-2.19c1.39.45 2.9.2 3.91-.81s1.27-2.52.81-3.91c1.31-.67 2.19-1.91 2.19-3.34zm-11.71 4.2L6.8 12.46l1.41-1.42 2.26 2.26 4.8-5.23 1.47 1.36-6.2 6.77z" />
        </svg>
      )}
      {character.isPrivate && (
        <Lock
          className={`w-3.5 h-3.5 shrink-0 inline-block ${
            isDark ? 'text-slate-200' : 'text-slate-900'
          }`}
          strokeWidth={2.5}
          aria-label="Protected account"
        />
      )}
    </>
  );
}

export function IosStatusBar({
  time = '12:22',
  isDark = false,
}: {
  time?: string;
  isDark?: boolean;
}) {
  const fg = isDark ? 'text-white' : 'text-slate-950';
  return (
    <div className={`px-5 pt-2.5 pb-1 flex items-center justify-between ${fg} select-none`}>
      <span className="text-[13px] font-semibold tracking-tight tabular-nums w-12">
        {time || '12:22'}
      </span>
      <div className="w-20 h-[22px] rounded-full bg-black" />
      <div className="flex items-center gap-1.5 w-14 justify-end">
        <div className="flex items-end gap-[1.5px] h-2.5">
          <span className={`w-[2.5px] h-1 rounded-[0.5px] ${isDark ? 'bg-white' : 'bg-slate-950'}`} />
          <span className={`w-[2.5px] h-1.5 rounded-[0.5px] ${isDark ? 'bg-white' : 'bg-slate-950'}`} />
          <span className={`w-[2.5px] h-2 rounded-[0.5px] ${isDark ? 'bg-white' : 'bg-slate-950'}`} />
          <span className={`w-[2.5px] h-2.5 rounded-[0.5px] ${isDark ? 'bg-white' : 'bg-slate-950'}`} />
        </div>
        <Wifi className="w-3.5 h-3.5" strokeWidth={2.3} />
        <div
          className={`w-5 h-2.5 rounded-[3px] border ${
            isDark ? 'border-white/70' : 'border-slate-900/70'
          } p-[1.5px] flex items-center`}
        >
          <div className={`w-3.5 h-full rounded-[1.5px] ${isDark ? 'bg-white' : 'bg-slate-950'}`} />
        </div>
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
  const char = characters.find((c) => c.id === banner.characterId);
  const title = banner.mode === 'message' && char ? char.nickname || char.name : banner.title;

  return (
    <div className="absolute top-3 left-3 right-3 z-30 rounded-[20px] bg-slate-900/85 backdrop-blur-xl border border-white/15 px-3.5 py-2.5 shadow-2xl text-white flex items-center gap-3">
      {banner.mode === 'message' && char ? (
        <AvatarCircle character={char} size={34} />
      ) : (
        <div className="w-8 h-8 rounded-xl bg-sky-500/90 flex items-center justify-center shrink-0">
          {banner.mode === 'message' ? (
            <MessageCircle className="w-4 h-4 text-white" />
          ) : (
            <Bell className="w-4 h-4 text-white" />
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
