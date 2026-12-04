import React from 'react';
import { BadgeCheck, Bell, Lock, MessageCircle, Wifi } from 'lucide-react';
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
        <BadgeCheck
          className="w-4 h-4 text-[#1D9BF0] shrink-0 inline-block align-middle"
          strokeWidth={1.85}
          aria-label="Verified"
        />
      )}
      {character.isPrivate && (
        <Lock
          className={`w-3.5 h-3.5 shrink-0 inline-block align-middle ${
            isDark ? 'text-slate-200' : 'text-slate-900'
          }`}
          strokeWidth={1.85}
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
    <div className={`px-5 pt-2.5 pb-1.5 flex items-center justify-between gap-2 ${fg} select-none`}>
      <span className="text-[13px] font-semibold tracking-tight tabular-nums flex-1 min-w-0 truncate">
        {time || '12:22'}
      </span>
      <div className="w-[76px] h-[20px] rounded-full bg-black shrink-0" />
      <div className="flex items-center gap-1.5 flex-1 justify-end shrink-0">
        <div className="flex items-end gap-[1.5px] h-2.5">
          <span className={`w-[2.5px] h-1 rounded-[0.5px] ${isDark ? 'bg-white' : 'bg-slate-950'}`} />
          <span className={`w-[2.5px] h-1.5 rounded-[0.5px] ${isDark ? 'bg-white' : 'bg-slate-950'}`} />
          <span className={`w-[2.5px] h-2 rounded-[0.5px] ${isDark ? 'bg-white' : 'bg-slate-950'}`} />
          <span className={`w-[2.5px] h-2.5 rounded-[0.5px] ${isDark ? 'bg-white' : 'bg-slate-950'}`} />
        </div>
        <Wifi className="w-3.5 h-3.5 shrink-0" strokeWidth={1.85} />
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

