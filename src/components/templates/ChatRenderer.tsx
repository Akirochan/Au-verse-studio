import React from 'react';
import {
  Camera,
  Check,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  Mic,
  Phone,
  Plus,
  Send,
  Smile,
  Video,
} from 'lucide-react';
import { Character, ChatMessage, Panel } from '../../types/studio';
import {
  AvatarCircle,
  getCharacterHandle,
  getContrastText,
  getTextSizeClass,
  IosStatusBar,
} from './sharedPrimitives';

const CHAT_SKIN_THEMES: Record<
  string,
  {
    sentBg: string;
    recvBgLight: string;
    recvBgDark: string;
    accent: string;
    appLabel: string;
  }
> = {
  imessage: { sentBg: '#007AFF', recvBgLight: '#E9E9EB', recvBgDark: '#262629', accent: '#007AFF', appLabel: 'Text Message' },
  'imessage-glass': { sentBg: '#0EA5E9', recvBgLight: 'rgba(255,255,255,0.68)', recvBgDark: 'rgba(255,255,255,0.14)', accent: '#38BDF8', appLabel: 'iMessage' },
  messenger: { sentBg: '#0084FF', recvBgLight: '#F0F0F0', recvBgDark: '#303030', accent: '#0084FF', appLabel: 'Aa' },
  'instagram-dm': { sentBg: '#7C3AED', recvBgLight: '#EFEFEF', recvBgDark: '#262626', accent: '#E1306C', appLabel: 'Message...' },
  'tiktok-dm': { sentBg: '#0095F6', recvBgLight: '#F1F1F2', recvBgDark: '#252525', accent: '#FE2C55', appLabel: 'Send a message...' },
  whatsapp: { sentBg: '#D9FDD3', recvBgLight: '#FFFFFF', recvBgDark: '#202C33', accent: '#25D366', appLabel: 'Message' },
  viber: { sentBg: '#7360F2', recvBgLight: '#F1F0F6', recvBgDark: '#2A2738', accent: '#7360F2', appLabel: 'Type a message...' },
  telegram: { sentBg: '#EEFFDE', recvBgLight: '#FFFFFF', recvBgDark: '#212D3B', accent: '#2AABEE', appLabel: 'Message' },
  line: { sentBg: '#8CE67E', recvBgLight: '#FFFFFF', recvBgDark: '#2B303A', accent: '#06C755', appLabel: 'Aa' },
  kakaotalk: { sentBg: '#FEE500', recvBgLight: '#FFFFFF', recvBgDark: '#2A2A2E', accent: '#FEE500', appLabel: 'Message' },
  signal: { sentBg: '#3A76F0', recvBgLight: '#E9E9EB', recvBgDark: '#27272A', accent: '#3A76F0', appLabel: 'Signal message' },
  wechat: { sentBg: '#95EC69', recvBgLight: '#FFFFFF', recvBgDark: '#2C2C2E', accent: '#07C160', appLabel: 'Message' },
  discord: { sentBg: '#5865F2', recvBgLight: '#F2F3F5', recvBgDark: '#313338', accent: '#5865F2', appLabel: 'Message @chat' },
  'creative-collage': { sentBg: '#2563EB', recvBgLight: '#F1F5F9', recvBgDark: '#1E293B', accent: '#38BDF8', appLabel: 'Story Reply' },
};

export function ChatRenderer({
  panel,
  characters,
}: {
  panel: Panel;
  characters: Character[];
}) {
  const { payload, style, skin } = panel;
  const isDark = panel.appearance === 'dark';
  const theme = CHAT_SKIN_THEMES[skin] || CHAT_SKIN_THEMES.imessage;
  const isGlass = style.designVariant === 'ios-glass' || skin === 'imessage-glass';
  const isDiscontinued = style.designVariant === 'discontinued';
  const textSizeClass = getTextSizeClass(style.textSize);

  const povId = payload.povCharacterId || characters[0]?.id;
  const headerChar =
    characters.find((c) => c.id === payload.headerCharacterId) ||
    characters.find((c) => c.id !== povId) ||
    characters[0];

  const headerTitle =
    payload.threadType === 'group'
      ? payload.groupName || 'Group Chat'
      : payload.contactNameOverride?.trim() || headerChar?.name || 'New character';

  const sentBg = style.sentBubbleColor || theme.sentBg;
  const recvBg =
    style.receivedBubbleColor || (isDark ? theme.recvBgDark : theme.recvBgLight);

  const sentTextColor = getContrastText(
    sentBg.startsWith('#') ? sentBg : '#007AFF',
    style.senderTextColor
  );
  const recvTextColor =
    style.receiverTextColor === 'white'
      ? '#FFFFFF'
      : style.receiverTextColor === 'black'
        ? '#0F172A'
        : isDark
          ? '#F8FAFC'
          : '#0F172A';

  // Discord renders flat left-aligned rows instead of left/right bubbles
  if (skin === 'discord') {
    const bgClass = isDark ? 'bg-[#313338] text-[#DBDEE1]' : 'bg-white text-slate-900';
    return (
      <div className={`w-full ${bgClass} flex flex-col`}>
        {style.showStatusBar && <IosStatusBar time={style.statusBarTime} isDark={isDark} />}
        <div
          className={`px-4 py-3 border-b flex items-center justify-between ${
            isDark ? 'border-white/10 bg-[#2B2D31]' : 'border-slate-200 bg-slate-50'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-slate-400 font-bold text-lg">#</span>
            <span className="font-semibold text-[15px] truncate">{headerTitle}</span>
          </div>
          <div className="flex items-center gap-3 text-slate-400">
            <Phone className="w-4 h-4" />
            <Video className="w-4 h-4" />
          </div>
        </div>
        <div
          className={`px-4 py-3 space-y-3 ${
            style.conversationFrame === 'scrollable' ? 'max-h-[420px] overflow-y-auto' : ''
          }`}
        >
          {payload.messages.map((msg, idx) => {
            if (msg.type === 'event') {
              return (
                <div key={msg.id} className="flex items-center gap-2 my-2">
                  <div className="h-px flex-1 bg-white/10" />
                  <span className="text-[11px] font-medium text-slate-400">{msg.text}</span>
                  <div className="h-px flex-1 bg-white/10" />
                </div>
              );
            }
            const sender = characters.find((c) => c.id === msg.senderId);
            const prevSame = idx > 0 && payload.messages[idx - 1].senderId === msg.senderId && payload.messages[idx - 1].type !== 'event';
            const customBg = style.sentBubbleColor && msg.senderId === povId ? style.sentBubbleColor : undefined;

            return (
              <div
                key={msg.id}
                className={`flex items-start gap-3 ${prevSame ? '-mt-2' : ''} ${
                  customBg ? 'px-2.5 py-1.5 rounded-lg' : ''
                }`}
                style={customBg ? { backgroundColor: `${customBg}33` } : undefined}
              >
                {!prevSame ? (
                  <AvatarCircle character={sender} size={36} className="mt-0.5" />
                ) : (
                  <div className="w-9 shrink-0" />
                )}
                <div className="min-w-0 flex-1">
                  {!prevSame && (
                    <div className="flex items-baseline gap-2">
                      <span
                        className="text-[14px] font-semibold"
                        style={{ color: sender?.colorTheme || (isDark ? '#F8FAFC' : '#0F172A') }}
                      >
                        {sender?.platformUsernames?.discord?.trim() || sender?.name || 'User'}
                      </span>
                      <span className="text-[11px] text-slate-400">
                        {msg.timestamp || 'Today at 12:22 PM'}
                      </span>
                    </div>
                  )}
                  <p className={`${textSizeClass} whitespace-pre-wrap break-words`}>{msg.text}</p>
                  {msg.mediaUrl && (
                    <img
                      src={msg.mediaUrl}
                      alt="attachment"
                      referrerPolicy="no-referrer"
                      className="mt-1.5 rounded-lg max-h-52 object-cover"
                    />
                  )}
                  {msg.reaction && (
                    <span className="inline-flex items-center gap-1 mt-1 px-1.5 py-0.5 rounded bg-[#2B2D31] border border-[#5865F2]/50 text-[12px]">
                      {msg.reaction} <span className="text-[11px] text-slate-300">1</span>
                    </span>
                  )}
                </div>
              </div>
            );
          })}
          {style.typingCharacterId && (
            <p className="text-[12px] text-slate-400 pl-12">
              <span className="font-semibold">
                {characters.find((c) => c.id === style.typingCharacterId)?.name || 'Someone'}
              </span>{' '}
              is typing...
            </p>
          )}
        </div>
        {style.showBottomPanel && (
          <div className="px-3 pb-3 pt-1">
            <div
              className={`rounded-lg px-3 py-2 text-[13.5px] flex items-center justify-between ${
                isDark ? 'bg-[#383A40] text-slate-300' : 'bg-slate-100 text-slate-500'
              }`}
            >
              <span className="truncate">{style.unsentDraft || `Message #${headerTitle}`}</span>
              <Smile className="w-4 h-4 shrink-0 opacity-70" />
            </div>
          </div>
        )}
      </div>
    );
  }

  // Standard mobile chat skins (iMessage, Messenger, IG DM, WhatsApp, Kakao, LINE, Telegram, etc.)
  const surfaceBg =
    skin === 'whatsapp'
      ? isDark
        ? 'bg-[#0B141A]'
        : 'bg-[#EFEAE2]'
      : skin === 'telegram'
        ? isDark
          ? 'bg-[#0E1621]'
          : 'bg-[#DCE8F2]'
        : skin === 'line' || skin === 'kakaotalk'
          ? isDark
            ? 'bg-[#1B222C]'
            : 'bg-[#BACEE0]'
          : isDark
            ? 'bg-[#000000]'
            : 'bg-white';

  const headerBg =
    skin === 'whatsapp'
      ? isDark
        ? 'bg-[#202C33] border-white/10'
        : 'bg-[#F6F6F6] border-slate-200'
      : isDark
        ? 'bg-[#121214]/90 border-white/10'
        : 'bg-[#F8F8FA]/95 border-slate-200/80';

  const typingChar = style.typingCharacterId
    ? characters.find((c) => c.id === style.typingCharacterId)
    : null;

  const wallpaperStyle: React.CSSProperties = style.wallpaperUrl
    ? {
        backgroundImage: `url(${style.wallpaperUrl})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }
    : style.wallpaperColor
      ? { backgroundColor: style.wallpaperColor }
      : {};

  // Find last sent message index for Read receipt
  let lastSentIdx = -1;
  payload.messages.forEach((m, i) => {
    if (m.senderId === povId && m.type !== 'event') lastSentIdx = i;
  });

  return (
    <div
      className={`w-full flex flex-col relative ${surfaceBg} ${
        isDark ? 'text-white' : 'text-slate-900'
      }`}
      style={wallpaperStyle}
    >
      {/* Top Status + Header */}
      <div className={`border-b backdrop-blur-md ${headerBg}`}>
        {style.showStatusBar && <IosStatusBar time={style.statusBarTime} isDark={isDark} />}

        {skin === 'imessage' || skin === 'imessage-glass' ? (
          <div className="px-3.5 py-2.5 flex items-center justify-between">
            <div className="flex items-center gap-0.5 text-[#007AFF] min-w-[52px]">
              <ChevronLeft className="w-6 h-6 -ml-1" strokeWidth={2.2} />
              {style.backBadge && (
                <span className="text-[12px] font-medium bg-[#007AFF] text-white px-1.5 py-0.2 rounded-full">
                  {style.backBadge}
                </span>
              )}
            </div>
            <div className="flex flex-col items-center justify-center min-w-0">
              {payload.threadType === 'group' && payload.groupAvatarUrl ? (
                <AvatarCircle src={payload.groupAvatarUrl} name={headerTitle} size={38} />
              ) : (
                <AvatarCircle character={headerChar} size={38} />
              )}
              <div className="flex items-center gap-0.5 mt-0.5">
                <span className="text-[12.5px] font-semibold tracking-tight truncate max-w-[180px]">
                  {headerTitle}
                </span>
                <ChevronRight className="w-3 h-3 opacity-45" />
              </div>
            </div>
            <div className="min-w-[52px] flex justify-end">
              <Video className="w-[22px] h-[22px] text-[#007AFF]" strokeWidth={1.7} />
            </div>
          </div>
        ) : (
          <div className="px-3.5 py-2.5 flex items-center justify-between">
            <div className="flex items-center gap-2.5 min-w-0">
              <ChevronLeft className="w-5 h-5 opacity-80 shrink-0" />
              <AvatarCircle character={headerChar} size={34} />
              <div className="min-w-0">
                <div className="text-[14px] font-semibold leading-tight truncate">
                  {headerTitle}
                </div>
                <div className="text-[11px] opacity-60 leading-tight truncate">
                  {payload.threadType === 'direct' &&
                  (skin === 'instagram-dm' || skin === 'tiktok-dm' || skin === 'telegram')
                    ? `@${getCharacterHandle(headerChar, skin)}${headerChar?.status ? ` · ${headerChar.status}` : ''}`
                    : headerChar?.status || 'Active now'}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-3 opacity-85" style={{ color: theme.accent }}>
              <Phone className="w-[18px] h-[18px]" />
              <Video className="w-[20px] h-[20px]" />
            </div>
          </div>
        )}
      </div>

      {/* Messages Thread */}
      <div
        className={`px-3.5 py-3.5 space-y-1.5 ${
          style.conversationFrame === 'scrollable' ? 'max-h-[430px] overflow-y-auto' : ''
        }`}
      >
        {payload.messages.map((msg: ChatMessage, idx: number) => {
          if (msg.type === 'event') {
            return (
              <div key={msg.id} className="py-2 text-center">
                <span
                  className={`text-[11.5px] font-medium ${
                    isDark ? 'text-slate-400' : 'text-slate-500'
                  }`}
                >
                  {msg.text}
                </span>
              </div>
            );
          }

          const isSent = msg.senderId === povId;
          const sender = characters.find((c) => c.id === msg.senderId);
          const prevMsg = idx > 0 ? payload.messages[idx - 1] : null;
          const nextMsg = idx < payload.messages.length - 1 ? payload.messages[idx + 1] : null;
          const isFirstOfGroup =
            !prevMsg || prevMsg.type === 'event' || prevMsg.senderId !== msg.senderId;
          const isLastOfGroup =
            !nextMsg || nextMsg.type === 'event' || nextMsg.senderId !== msg.senderId;

          const showGroupHeader = payload.threadType === 'group' && !isSent && isFirstOfGroup;
          const showGroupAvatar = payload.threadType === 'group' && !isSent && isLastOfGroup;

          const bubbleBg = isSent ? sentBg : recvBg;
          const bubbleFg = isSent ? sentTextColor : recvTextColor;

          const glassStyle: React.CSSProperties = isGlass
            ? {
                backgroundColor: isSent
                  ? 'rgba(14, 165, 233, 0.78)'
                  : isDark
                    ? 'rgba(255,255,255,0.16)'
                    : 'rgba(255,255,255,0.72)',
                backdropFilter: 'blur(14px)',
                boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.35), 0 4px 12px rgba(0,0,0,0.08)',
              }
            : { backgroundColor: bubbleBg };

          const radiusClass = isDiscontinued
            ? 'rounded-[14px]'
            : isSent
              ? `rounded-[18px] ${isLastOfGroup ? 'rounded-br-[4px]' : ''}`
              : `rounded-[18px] ${isLastOfGroup ? 'rounded-bl-[4px]' : ''}`;

          return (
            <div key={msg.id} className={`${isFirstOfGroup && idx > 0 ? 'mt-2.5' : ''}`}>
              {showGroupHeader && (
                <div className="text-[11px] font-medium opacity-60 ml-9 mb-0.5">
                  {sender?.name || 'Member'}
                </div>
              )}

              <div
                className={`flex items-end gap-2 ${isSent ? 'justify-end' : 'justify-start'}`}
              >
                {payload.threadType === 'group' && !isSent && (
                  <div className="w-7 shrink-0">
                    {showGroupAvatar && <AvatarCircle character={sender} size={26} />}
                  </div>
                )}

                <div
                  className={`relative max-w-[76%] px-3.5 py-2 ${radiusClass} ${textSizeClass}`}
                  style={{ ...glassStyle, color: bubbleFg }}
                >
                  {msg.replyPreviewText && (
                    <div className="mb-1 px-2 py-1 rounded bg-black/10 text-[11.5px] opacity-85 border-l-2 border-white/60">
                      {msg.replyPreviewText}
                    </div>
                  )}

                  {msg.type === 'voice' ? (
                    <div className="flex items-center gap-2 min-w-[140px]">
                      <div className="w-6 h-6 rounded-full bg-white/25 flex items-center justify-center text-[10px]">
                        ▶
                      </div>
                      <div className="flex-1 flex items-center gap-0.5 h-4">
                        {[3, 6, 9, 5, 8, 11, 7, 4, 9, 6, 4].map((h, i) => (
                          <span
                            key={i}
                            style={{ height: h * 1.4 }}
                            className="w-[2.5px] rounded-full bg-current opacity-80"
                          />
                        ))}
                      </div>
                      <span className="text-[11px] opacity-80 tabular-nums">
                        {msg.voiceDuration || '0:14'}
                      </span>
                    </div>
                  ) : msg.type === 'image' && msg.mediaUrl ? (
                    <div className="-mx-1.5 -my-0.5">
                      <img
                        src={msg.mediaUrl}
                        alt="Media"
                        referrerPolicy="no-referrer"
                        className="rounded-xl max-h-56 w-full object-cover"
                      />
                      {msg.text && <p className="mt-1.5 px-1">{msg.text}</p>}
                    </div>
                  ) : (
                    <p className="whitespace-pre-wrap break-words">{msg.text}</p>
                  )}

                  {/* Read status ticks for WhatsApp/Telegram */}
                  {(skin === 'whatsapp' || skin === 'telegram') && isSent && (
                    <span className="inline-flex items-center gap-0.5 ml-2 text-[10px] opacity-70 align-bottom">
                      <span>{msg.timestamp || '12:22'}</span>
                      {msg.status === 'read' || msg.status === 'seen' ? (
                        <CheckCheck className="w-3 h-3 text-sky-500" />
                      ) : (
                        <Check className="w-3 h-3" />
                      )}
                    </span>
                  )}

                  {/* Tapback Reaction */}
                  {msg.reaction && (
                    <div
                      className={`absolute -top-2.5 ${
                        isSent ? '-left-2.5' : '-right-2.5'
                      } w-7 h-7 rounded-full bg-[#007AFF] text-white flex items-center justify-center text-[13px] shadow-md ring-2 ${
                        isDark ? 'ring-black' : 'ring-white'
                      }`}
                    >
                      {msg.reaction}
                    </div>
                  )}
                </div>
              </div>

              {/* Read / Delivered receipt under last sent bubble */}
              {isSent && idx === lastSentIdx && msg.status && skin !== 'whatsapp' && skin !== 'telegram' && (
                <div
                  className={`text-right text-[11px] font-medium mt-1 pr-1 ${
                    isDark ? 'text-slate-400' : 'text-slate-500'
                  }`}
                >
                  {msg.status === 'read' ? 'Read' : msg.status === 'seen' ? 'Seen' : 'Delivered'}
                </div>
              )}
            </div>
          );
        })}

        {/* Typing indicator */}
        {typingChar && !style.userBlocked && (
          <div className="flex items-end gap-2 pt-1.5">
            {payload.threadType === 'group' && (
              <AvatarCircle character={typingChar} size={26} />
            )}
            <div
              className="px-3.5 py-2.5 rounded-[18px] rounded-bl-[4px] flex items-center gap-1"
              style={{ backgroundColor: recvBg }}
            >
              <span className="w-2 h-2 rounded-full bg-slate-400/80" />
              <span className="w-2 h-2 rounded-full bg-slate-400/60" />
              <span className="w-2 h-2 rounded-full bg-slate-400/40" />
            </div>
          </div>
        )}
      </div>

      {/* Bottom Panel */}
      {style.showBottomPanel && (
        <div
          className={`px-3.5 pt-2 pb-3 ${
            isDark ? 'bg-black/40' : 'bg-white/90'
          }`}
        >
          {style.userBlocked ? (
            <div className="text-center py-2 text-[12px] text-rose-500 font-medium">
              You blocked this contact. Unblock to send a message.
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                  isDark ? 'bg-zinc-800 text-zinc-300' : 'bg-slate-200/80 text-slate-600'
                }`}
              >
                {skin === 'instagram-dm' ? (
                  <Camera className="w-4 h-4" />
                ) : (
                  <Plus className="w-4 h-4" />
                )}
              </div>
              <div
                className={`flex-1 rounded-full border px-3.5 py-1.5 flex items-center justify-between text-[14px] ${
                  isDark
                    ? 'border-zinc-700 bg-zinc-900 text-zinc-200'
                    : 'border-slate-300 bg-white text-slate-800'
                }`}
              >
                <span className={style.unsentDraft ? '' : 'opacity-45'}>
                  {style.unsentDraft || theme.appLabel}
                </span>
                {style.unsentDraft ? (
                  <span className="w-6 h-6 rounded-full bg-[#007AFF] text-white flex items-center justify-center">
                    <Send className="w-3 h-3" />
                  </span>
                ) : (
                  <Mic className="w-4 h-4 opacity-50" />
                )}
              </div>
            </div>
          )}
          <div className="mt-2.5 flex justify-center">
            <div
              className={`w-28 h-1 rounded-full ${
                isDark ? 'bg-white/80' : 'bg-slate-900'
              }`}
            />
          </div>
        </div>
      )}
    </div>
  );
}
