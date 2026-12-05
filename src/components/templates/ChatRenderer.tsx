import React from 'react';
import {
  Camera,
  Check,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  Hash,
  Heart,
  Image as ImageIcon,
  Mic,
  Phone,
  PhoneMissed,
  PhoneOff,
  Play,
  Plus,
  Send,
  Smile,
  ThumbsUp,
  Video,
  VideoOff,
} from 'lucide-react';
import { Character, ChatMessage, Panel } from '../../types/studio';
import {
  AvatarCircle,
  DiscordGamepadSvg,
  getCharacterHandle,
  getContrastText,
  getTextSizeClass,
  IosStatusBar,
} from './sharedPrimitives';
import { EditableImage, LiveText, LiveUiLabel, useLiveEdit } from './LiveEditContext';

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

const BASE_WAVEFORM_HEIGHTS = [
  4, 8, 12, 6, 10, 14, 9, 5, 11, 7, 13, 6, 9, 14, 8, 5, 12, 10, 6, 13, 8, 5, 11, 7, 13, 9, 6, 10,
];

function parseVoiceDurationSeconds(duration?: string): number {
  if (!duration) return 12;
  const match = duration.trim().match(/^(\d{1,2}):(\d{1,2})$/);
  if (!match) return 12;
  const mins = parseInt(match[1], 10);
  const secs = parseInt(match[2], 10);
  const total = mins * 60 + secs;
  if (!Number.isFinite(total)) return 12;
  return Math.max(1, Math.min(600, total));
}

function formatVoiceSeconds(totalSeconds: number): string {
  const clamped = Math.max(1, Math.min(600, Math.round(totalSeconds)));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function VoiceMessageContent({
  msgId,
  duration,
  isLightText,
  onCommitDuration,
}: {
  msgId: string;
  duration?: string;
  isLightText: boolean;
  onCommitDuration?: (val: string) => void;
}) {
  const totalSeconds = parseVoiceDurationSeconds(duration);
  const formatted = formatVoiceSeconds(totalSeconds);
  const progress = Math.log10(totalSeconds) / Math.log10(600);
  const barCount = Math.max(7, Math.min(28, Math.round(7 + progress * 21)));
  const seedOffset = msgId.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);

  return (
    <div className="flex items-center gap-2 max-w-full overflow-hidden">
      <div
        className="w-6 h-6 rounded-full shrink-0 flex items-center justify-center"
        style={{
          backgroundColor: isLightText ? 'rgba(255,255,255,0.22)' : 'rgba(15,23,42,0.1)',
        }}
      >
        <Play className="w-3 h-3 fill-current translate-x-[0.5px]" strokeWidth={1.85} />
      </div>
      <div className="flex items-center gap-[2px] h-4 min-w-0 overflow-hidden">
        {Array.from({ length: barCount }, (_, i) => {
          const h = BASE_WAVEFORM_HEIGHTS[(i + seedOffset) % BASE_WAVEFORM_HEIGHTS.length];
          return (
            <span
              key={i}
              style={{ height: `${h}px` }}
              className="w-[2px] shrink-0 rounded-full bg-current opacity-80"
            />
          );
        })}
      </div>
      <span className="text-[11px] opacity-85 tabular-nums shrink-0 pl-0.5">
        {onCommitDuration ? (
          <LiveText value={duration || formatted} onCommit={onCommitDuration} />
        ) : (
          formatted
        )}
      </span>
    </div>
  );
}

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

function getCallIcon(
  kind: 'audio-call' | 'video-call',
  status: NonNullable<ChatMessage['callStatus']> = 'ended',
  className = 'w-4 h-4'
) {
  if (kind === 'video-call') {
    if (status === 'missed' || status === 'declined') {
      return <VideoOff className={className} strokeWidth={1.85} />;
    }
    return <Video className={className} strokeWidth={1.85} />;
  }
  if (status === 'missed') {
    return <PhoneMissed className={className} strokeWidth={1.85} />;
  }
  if (status === 'declined') {
    return <PhoneOff className={className} strokeWidth={1.85} />;
  }
  return <Phone className={className} strokeWidth={1.85} />;
}

function CallEventBubble({
  msg,
  isLightText,
  onCommitTitle,
  onCommitSubtitle,
}: {
  msg: ChatMessage;
  isLightText: boolean;
  onCommitTitle?: (val: string) => void;
  onCommitSubtitle?: (val: string) => void;
}) {
  const kind: 'audio-call' | 'video-call' =
    msg.eventKind === 'video-call' ? 'video-call' : 'audio-call';
  const status: NonNullable<ChatMessage['callStatus']> = msg.callStatus || 'ended';
  const isNegative = status === 'missed' || status === 'declined';
  const title = msg.text.trim() || getDefaultCallLabel(kind, status);
  const durationText = msg.callDuration?.trim();
  const subtitle = durationText
    ? durationText
    : status === 'missed'
      ? 'No answer'
      : status === 'declined'
        ? 'Declined'
        : status === 'calling'
          ? 'Ringing...'
          : '';

  const iconBgClass = isLightText
    ? isNegative
      ? 'bg-rose-500/30 text-white'
      : 'bg-white/20 text-white'
    : isNegative
      ? 'bg-rose-500/15 text-rose-500'
      : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400';

  return (
    <div className="flex items-center gap-2.5 min-w-[144px]">
      <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${iconBgClass}`}>
        {getCallIcon(kind, status, 'w-4 h-4 shrink-0')}
      </div>
      <div className="min-w-0 flex-1">
        <div className="font-semibold text-[13.5px] leading-tight truncate">
          {onCommitTitle ? <LiveText value={title} onCommit={onCommitTitle} /> : title}
        </div>
        {subtitle && (
          <div className="text-[11.5px] opacity-80 leading-tight mt-0.5 tabular-nums truncate">
            {onCommitSubtitle ? <LiveText value={subtitle} onCommit={onCommitSubtitle} /> : subtitle}
          </div>
        )}
      </div>
    </div>
  );
}

export function ChatRenderer({
  panel,
  characters,
}: {
  panel: Panel;
  characters: Character[];
}) {
  const { payload, style, skin } = panel;
  const { onUpdatePayload, onUpdateStyle, onUpdateCharacter } = useLiveEdit();
  const isDark = panel.appearance === 'dark';
  const theme = CHAT_SKIN_THEMES[skin] || CHAT_SKIN_THEMES.imessage;
  const isGlass = style.designVariant === 'ios-glass' || skin === 'imessage-glass';
  const isDiscontinued = style.designVariant === 'discontinued';
  const textSizeClass = getTextSizeClass(style.textSize);

  const commitMsg = (msgId: string, patch: Partial<ChatMessage>) => {
    onUpdatePayload({
      messages: payload.messages.map((m) => (m.id === msgId ? { ...m, ...patch } : m)),
    });
  };

  const povId = payload.povCharacterId || characters[0]?.id;
  const explicitHeader = characters.find((c) => c.id === payload.headerCharacterId);
  const convoOtherChar = payload.messages
    .map((m) => characters.find((c) => c.id === m.senderId))
    .find((c): c is Character => Boolean(c && c.id !== povId));
  const hasExplicitHeaderInMessages = Boolean(
    explicitHeader && payload.messages.some((m) => m.senderId === explicitHeader.id)
  );
  const headerChar =
    explicitHeader &&
    explicitHeader.id !== povId &&
    (payload.threadType === 'group' || !convoOtherChar || hasExplicitHeaderInMessages)
      ? explicitHeader
      : convoOtherChar ||
        (explicitHeader && explicitHeader.id !== povId ? explicitHeader : undefined) ||
        characters.find((c) => c.id !== povId) ||
        characters[0];

  const showDirectDmAvatars =
    skin === 'messenger' ||
    skin === 'instagram-dm' ||
    skin === 'tiktok-dm' ||
    skin === 'viber' ||
    skin === 'line' ||
    skin === 'kakaotalk' ||
    skin === 'wechat' ||
    skin === 'creative-collage';
  const isWeChat = skin === 'wechat';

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
        {style.showStatusBar && <IosStatusBar time={style.statusBarTime} isDark={isDark} style={style} />}
        <div
          className={`px-4 py-3 border-b flex items-center justify-between gap-3 ${
            isDark ? 'border-white/[0.08] bg-[#2B2D31]' : 'border-slate-200/80 bg-slate-50/90'
          }`}
        >
          <div className="flex items-center gap-1.5 min-w-0">
            <Hash
              className={`w-4 h-4 shrink-0 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}
              strokeWidth={1.85}
            />
            <LiveText
              componentId="chat-discord-title"
              value={headerTitle}
              onCommit={(val) =>
                payload.threadType === 'group'
                  ? onUpdatePayload({ groupName: val })
                  : onUpdatePayload({ contactNameOverride: val })
              }
              className="font-semibold text-[15px] leading-tight truncate"
            />
            {style.backBadge && (
              <LiveText
                value={style.backBadge}
                onCommit={(val) => onUpdateStyle({ backBadge: val })}
                className="ml-1 px-1.5 py-[1px] rounded-full bg-[#5865F2] text-white text-[10.5px] font-semibold tabular-nums shrink-0"
              />
            )}
          </div>
          <div
            className={`flex items-center gap-3 shrink-0 ${
              isDark ? 'text-slate-300' : 'text-slate-600'
            }`}
          >
            <Phone className="w-4 h-4 shrink-0" strokeWidth={1.85} />
            <Video className="w-4 h-4 shrink-0" strokeWidth={1.85} />
          </div>
        </div>
        <div
          className={`px-4 py-3.5 space-y-3 ${
            style.conversationFrame === 'scrollable' ? 'max-h-[420px] overflow-y-auto' : ''
          }`}
        >
          {payload.messages.map((msg, idx) => {
            if (msg.type === 'event') {
              if (msg.eventKind === 'audio-call' || msg.eventKind === 'video-call') {
                const caller = characters.find((c) => c.id === msg.senderId);
                const status = msg.callStatus || 'ended';
                const isNegative = status === 'missed' || status === 'declined';
                const label = msg.text.trim() || getDefaultCallLabel(msg.eventKind, status);
                const duration = msg.callDuration?.trim();
                return (
                  <div
                    key={msg.id}
                    className={`flex items-center gap-2.5 px-2.5 py-2 rounded-xl border ${
                      isDark
                        ? 'bg-[#2B2D31]/80 border-white/[0.06]'
                        : 'bg-slate-100/90 border-slate-200/80'
                    }`}
                  >
                    <div
                      className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
                        isNegative
                          ? 'bg-rose-500/15 text-rose-400'
                          : 'bg-emerald-500/15 text-emerald-500'
                      }`}
                    >
                      {getCallIcon(msg.eventKind, status, 'w-3.5 h-3.5 shrink-0')}
                    </div>
                    <div className="min-w-0 flex-1 text-[13px] leading-snug">
                      <span className="font-semibold">
                        <LiveText
                          value={caller?.platformUsernames?.discord?.trim() || caller?.name || 'User'}
                          onCommit={(val) => caller && onUpdateCharacter(caller.id, { name: val })}
                        />
                      </span>{' '}
                      <span className={isDark ? 'text-slate-300' : 'text-slate-600'}>
                        —{' '}
                        <LiveText value={label} onCommit={(val) => commitMsg(msg.id, { text: val })} />
                        {duration ? (
                          <>
                            {' ('}
                            <LiveText
                              value={duration}
                              onCommit={(val) => commitMsg(msg.id, { callDuration: val })}
                            />
                            {')'}
                          </>
                        ) : null}
                      </span>
                      {msg.timestamp && (
                        <LiveText
                          value={msg.timestamp}
                          onCommit={(val) => commitMsg(msg.id, { timestamp: val })}
                          className={`ml-2 text-[11px] tabular-nums ${
                            isDark ? 'text-slate-400' : 'text-slate-500'
                          }`}
                        />
                      )}
                    </div>
                  </div>
                );
              }
              return (
                <div key={msg.id} className="flex items-center gap-2.5 my-2">
                  <div
                    className={`h-px flex-1 ${isDark ? 'bg-white/[0.08]' : 'bg-slate-200/90'}`}
                  />
                  <LiveText
                    value={msg.text}
                    onCommit={(val) => commitMsg(msg.id, { text: val })}
                    className={`text-[11.5px] font-medium tabular-nums ${
                      isDark ? 'text-slate-400' : 'text-slate-500'
                    }`}
                  />
                  <div
                    className={`h-px flex-1 ${isDark ? 'bg-white/[0.08]' : 'bg-slate-200/90'}`}
                  />
                </div>
              );
            }
            const sender = characters.find((c) => c.id === msg.senderId);
            const prevSame =
              idx > 0 &&
              payload.messages[idx - 1].senderId === msg.senderId &&
              payload.messages[idx - 1].type !== 'event';
            const customBg =
              style.sentBubbleColor && msg.senderId === povId ? style.sentBubbleColor : undefined;
            const isPhotoMessage = Boolean(msg.mediaUrl && msg.type !== 'voice');
            const captionText = msg.text.trim();

            return (
              <div
                key={msg.id}
                className={`flex items-start gap-3 ${prevSame ? '-mt-1.5' : ''} ${
                  customBg && !isPhotoMessage ? 'px-2.5 py-1.5 rounded-lg' : ''
                }`}
                style={
                  customBg && !isPhotoMessage ? { backgroundColor: `${customBg}2E` } : undefined
                }
              >
                {!prevSame ? (
                  <AvatarCircle character={sender} size={36} className="mt-0.5" />
                ) : (
                  <div className="w-9 shrink-0" />
                )}
                <div className="min-w-0 flex-1 flex flex-col items-start">
                  {!prevSame && (
                    <div className="flex items-baseline gap-2 mb-0.5 flex-wrap">
                      <span
                        className="text-[14.5px] font-semibold leading-tight"
                        style={{
                          color: sender?.colorTheme || (isDark ? '#F8FAFC' : '#0F172A'),
                        }}
                      >
                        <LiveText
                          value={sender?.platformUsernames?.discord?.trim() || sender?.name || 'User'}
                          onCommit={(val) => sender && onUpdateCharacter(sender.id, { name: val })}
                        />
                      </span>
                      <LiveText
                        value={msg.timestamp || 'Today at 12:22 PM'}
                        onCommit={(val) => commitMsg(msg.id, { timestamp: val })}
                        className={`text-[11px] tabular-nums ${
                          isDark ? 'text-slate-400' : 'text-slate-500'
                        }`}
                      />
                    </div>
                  )}
                  {msg.replyPreviewText && (
                    <div
                      className={`mt-0.5 mb-1 px-2.5 py-1 rounded-lg text-[12px] leading-snug max-w-full border ${
                        isDark
                          ? 'bg-white/[0.05] border-white/[0.08] text-slate-300'
                          : 'bg-slate-100 border-slate-200/80 text-slate-600'
                      }`}
                    >
                      <LiveText
                        value={msg.replyPreviewText}
                        onCommit={(val) => commitMsg(msg.id, { replyPreviewText: val })}
                      />
                    </div>
                  )}
                  {isPhotoMessage ? (
                    <>
                      <EditableImage
                        src={msg.mediaUrl}
                        alt="attachment"
                        onChangeUrl={(url) => commitMsg(msg.id, { mediaUrl: url })}
                        className="mt-1 max-w-[240px] rounded-2xl overflow-hidden"
                        imgClassName="block max-w-[240px] w-auto h-auto max-h-72 rounded-2xl"
                      />
                      {captionText && (
                        <p
                          className={`mt-1.5 ${textSizeClass} whitespace-pre-wrap break-words ${
                            customBg ? 'px-2.5 py-1.5 rounded-lg inline-block' : ''
                          }`}
                          style={customBg ? { backgroundColor: `${customBg}2E` } : undefined}
                        >
                          <LiveText
                            value={msg.text}
                            onCommit={(val) => commitMsg(msg.id, { text: val })}
                            multiline
                          />
                        </p>
                      )}
                    </>
                  ) : msg.type === 'voice' ? (
                    <div
                      className={`mt-1 max-w-full px-3 py-2 rounded-xl border ${
                        isDark
                          ? 'bg-[#2B2D31] border-white/[0.08] text-[#DBDEE1]'
                          : 'bg-slate-100 border-slate-200/80 text-slate-900'
                      }`}
                    >
                      <VoiceMessageContent
                        msgId={msg.id}
                        duration={msg.voiceDuration}
                        isLightText={isDark}
                        onCommitDuration={(val) => commitMsg(msg.id, { voiceDuration: val })}
                      />
                    </div>
                  ) : (
                    <p className={`${textSizeClass} whitespace-pre-wrap break-words max-w-full`}>
                      <LiveText
                        componentId={`msg-${msg.id}`}
                        value={msg.text}
                        onCommit={(val) => commitMsg(msg.id, { text: val })}
                        multiline
                      />
                    </p>
                  )}
                  {msg.reaction && (
                    <span
                      className={`inline-flex items-center gap-1 mt-1.5 px-2 py-0.5 rounded-md border text-[12px] tabular-nums ${
                        isDark
                          ? 'bg-[#2B2D31] border-white/15 text-slate-100'
                          : 'bg-slate-100 border-slate-200/90 text-slate-800'
                      }`}
                    >
                      <span>{msg.reaction}</span>
                      <span
                        className={`text-[11px] font-medium ${
                          isDark ? 'text-slate-300' : 'text-slate-500'
                        }`}
                      >
                        1
                      </span>
                    </span>
                  )}
                </div>
              </div>
            );
          })}
          {style.typingCharacterId && (
            <p className={`text-[12px] pl-12 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              <span className="font-semibold">
                {(() => {
                  const tc = characters.find((c) => c.id === style.typingCharacterId);
                  return (
                    <LiveText
                      value={tc?.name || 'Someone'}
                      onCommit={(val) => tc && onUpdateCharacter(tc.id, { name: val })}
                    />
                  );
                })()}
              </span>{' '}
              <LiveUiLabel labelKey="chatTyping" fallback="is typing..." />
            </p>
          )}
        </div>
        {style.showBottomPanel && (
          <div
            className={`px-3.5 py-3 border-t ${
              isDark ? 'border-white/[0.08] bg-[#2B2D31]' : 'border-slate-200/80 bg-slate-50/80'
            }`}
          >
            <div className="flex items-center gap-2">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                  isDark ? 'bg-[#383A40] text-slate-300' : 'bg-slate-200/80 text-slate-600'
                }`}
              >
                <Plus className="w-4 h-4 shrink-0" strokeWidth={1.85} />
              </div>
              <div
                className={`flex-1 min-w-0 rounded-full px-3.5 py-2 text-[13.5px] flex items-center justify-between gap-2 border ${
                  isDark
                    ? 'bg-[#383A40] border-white/[0.06] text-slate-200'
                    : 'bg-white border-slate-200/90 text-slate-700'
                }`}
              >
                <span className={`truncate min-w-0 ${style.unsentDraft ? '' : 'opacity-60'}`}>
                  <LiveText
                    componentId="chat-discord-draft"
                    value={style.unsentDraft || `Message #${headerTitle}`}
                    onCommit={(val) => onUpdateStyle({ unsentDraft: val })}
                  />
                </span>
                <div className={`flex items-center gap-2 shrink-0 ${isDark ? 'text-slate-300' : 'text-slate-500'}`}>
                  <DiscordGamepadSvg className="w-4 h-4 shrink-0 opacity-75" />
                  <Smile className="w-4 h-4 shrink-0" strokeWidth={1.85} />
                </div>
              </div>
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
          : skin === 'wechat'
            ? isDark
              ? 'bg-[#111111]'
              : 'bg-[#EDEDED]'
            : isDark
              ? 'bg-[#000000]'
              : 'bg-white';

  const headerBg =
    skin === 'whatsapp'
      ? isDark
        ? 'bg-[#1F2C34] border-white/[0.08]'
        : 'bg-[#F7F7F7] border-slate-200/80'
      : skin === 'wechat'
        ? isDark
          ? 'bg-[#181818] border-white/[0.08]'
          : 'bg-[#EDEDED] border-slate-300/60'
        : isDark
          ? 'bg-[#121214]/95 border-white/[0.08]'
          : 'bg-[#FAFAFB]/95 border-slate-200/75';

  const typingChar = style.typingCharacterId
    ? characters.find((c) => c.id === style.typingCharacterId)
    : null;

  const whatsappDoodleSvg = isDark
    ? "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='96' height='96' viewBox='0 0 96 96'%3E%3Cg fill='none' stroke='%23ffffff' stroke-opacity='0.055' stroke-width='1.4' stroke-linecap='round'%3E%3Ccircle cx='20' cy='22' r='6'/%3E%3Cpath d='M58 18l8-4v10l-8-4z'/%3E%3Cpath d='M16 66c4-6 12-6 16 0'/%3E%3Crect x='58' y='56' width='14' height='10' rx='3'/%3E%3Cpath d='M78 24l4 8m-6-2l8-4'/%3E%3Cpath d='M36 42l4-4 4 4-4 4z'/%3E%3C/g%3E%3C/svg%3E\")"
    : "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='96' height='96' viewBox='0 0 96 96'%3E%3Cg fill='none' stroke='%2364748b' stroke-opacity='0.09' stroke-width='1.4' stroke-linecap='round'%3E%3Ccircle cx='20' cy='22' r='6'/%3E%3Cpath d='M58 18l8-4v10l-8-4z'/%3E%3Cpath d='M16 66c4-6 12-6 16 0'/%3E%3Crect x='58' y='56' width='14' height='10' rx='3'/%3E%3Cpath d='M78 24l4 8m-6-2l8-4'/%3E%3Cpath d='M36 42l4-4 4 4-4 4z'/%3E%3C/g%3E%3C/svg%3E\")";

  const wallpaperStyle: React.CSSProperties = style.wallpaperUrl
    ? {
        backgroundImage: `url(${style.wallpaperUrl})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }
    : style.wallpaperColor
      ? { backgroundColor: style.wallpaperColor }
      : skin === 'whatsapp'
        ? { backgroundImage: whatsappDoodleSvg, backgroundRepeat: 'repeat' }
        : isGlass
          ? {
              backgroundImage: isDark
                ? 'radial-gradient(circle at 20% 20%, rgba(56,189,248,0.18), transparent 55%), radial-gradient(circle at 80% 80%, rgba(99,102,241,0.18), transparent 55%)'
                : 'radial-gradient(circle at 20% 20%, rgba(56,189,248,0.14), transparent 55%), radial-gradient(circle at 80% 80%, rgba(167,139,250,0.14), transparent 55%)',
            }
          : skin === 'creative-collage'
            ? {
                backgroundImage: isDark
                  ? 'linear-gradient(155deg, #090D16 0%, #111827 55%, #1E1B4B 100%)'
                  : 'linear-gradient(155deg, #F8FAFC 0%, #EFF6FF 55%, #F5F3FF 100%)',
              }
            : {};

  // Find last sent message index for Read receipt
  let lastSentIdx = -1;
  payload.messages.forEach((m, i) => {
    if (m.senderId === povId && m.type !== 'event') lastSentIdx = i;
  });

  const headerIconColor =
    skin === 'kakaotalk' && !isDark
      ? '#3B2E00'
      : skin === 'whatsapp' && !isDark
        ? '#075E54'
        : skin === 'wechat'
          ? isDark
            ? '#E2E8F0'
            : '#1E293B'
          : theme.accent;

  return (
    <div
      className={`w-full flex flex-col relative ${surfaceBg} ${
        isDark ? 'text-white' : 'text-slate-900'
      }`}
      style={wallpaperStyle}
    >
      {/* Top Status + Header */}
      <div className={`border-b backdrop-blur-md ${headerBg}`}>
        {style.showStatusBar && <IosStatusBar time={style.statusBarTime} isDark={isDark} style={style} />}

        {skin === 'imessage' || skin === 'imessage-glass' ? (
          <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1 text-[#007AFF] flex-1 min-w-0">
              <ChevronLeft className="w-5 h-5 -ml-1 shrink-0" strokeWidth={1.85} />
              {style.backBadge && (
                <LiveText
                  value={style.backBadge}
                  onCommit={(val) => onUpdateStyle({ backBadge: val })}
                  className="text-[11px] font-semibold bg-[#007AFF] text-white px-1.5 py-[1px] min-w-[18px] text-center rounded-full leading-tight tabular-nums shrink-0"
                />
              )}
            </div>
            <div className="flex flex-col items-center justify-center min-w-0 max-w-[60%]">
              {payload.threadType === 'group' && payload.groupAvatarUrl ? (
                <AvatarCircle src={payload.groupAvatarUrl} name={headerTitle} size={36} />
              ) : (
                <AvatarCircle character={headerChar} size={36} />
              )}
              <div className="flex items-center gap-0.5 mt-1 max-w-full">
                <LiveText
                  componentId="chat-im-title"
                  value={headerTitle}
                  onCommit={(val) =>
                    payload.threadType === 'group'
                      ? onUpdatePayload({ groupName: val })
                      : onUpdatePayload({ contactNameOverride: val })
                  }
                  className="text-[13px] font-semibold tracking-tight leading-tight truncate"
                />
                <ChevronRight
                  className={`w-3.5 h-3.5 shrink-0 ${isDark ? 'text-white/55' : 'text-slate-500'}`}
                  strokeWidth={1.85}
                />
              </div>
            </div>
            <div className="flex-1 flex justify-end shrink-0">
              <Video className="w-5 h-5 text-[#007AFF] shrink-0" strokeWidth={1.85} />
            </div>
          </div>
        ) : (
          <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <div className="flex items-center gap-0.5 shrink-0">
                <ChevronLeft
                  className={`w-5 h-5 -ml-1 shrink-0 ${
                    isDark ? 'text-slate-200' : 'text-slate-700'
                  }`}
                  strokeWidth={1.85}
                />
                {style.backBadge && (
                  <LiveText
                    value={style.backBadge}
                    onCommit={(val) => onUpdateStyle({ backBadge: val })}
                    className={`text-[10.5px] font-semibold px-1.5 py-[1px] rounded-full tabular-nums ${
                      isDark ? 'bg-white/15 text-white' : 'bg-slate-200 text-slate-800'
                    }`}
                  />
                )}
              </div>
              {payload.threadType === 'group' && payload.groupAvatarUrl ? (
                <AvatarCircle src={payload.groupAvatarUrl} name={headerTitle} size={34} />
              ) : (
                <AvatarCircle character={headerChar} size={34} />
              )}
              <div className="min-w-0 flex-1">
                <div className="text-[14.5px] font-semibold leading-snug truncate">
                  <LiveText
                    componentId="chat-header-title"
                    value={headerTitle}
                    onCommit={(val) =>
                      payload.threadType === 'group'
                        ? onUpdatePayload({ groupName: val })
                        : onUpdatePayload({ contactNameOverride: val })
                    }
                  />
                </div>
                <div
                  className={`text-[11.5px] leading-tight truncate ${
                    isDark ? 'text-slate-300/80' : 'text-slate-600'
                  }`}
                >
                  {payload.threadType === 'direct' &&
                  (skin === 'instagram-dm' || skin === 'tiktok-dm' || skin === 'telegram') ? (
                    <>
                      @
                      <LiveText
                        value={getCharacterHandle(headerChar, skin)}
                        onCommit={(val) =>
                          headerChar && onUpdateCharacter(headerChar.id, { username: val })
                        }
                      />
                      {headerChar?.status ? (
                        <>
                          {' · '}
                          <LiveText
                            value={headerChar.status}
                            onCommit={(val) =>
                              headerChar && onUpdateCharacter(headerChar.id, { status: val })
                            }
                          />
                        </>
                      ) : null}
                    </>
                  ) : (
                    <LiveText
                      value={headerChar?.status || 'Active now'}
                      onCommit={(val) =>
                        headerChar && onUpdateCharacter(headerChar.id, { status: val })
                      }
                    />
                  )}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-3 shrink-0" style={{ color: headerIconColor }}>
              <Phone className="w-[18px] h-[18px] shrink-0" strokeWidth={1.85} />
              <Video className="w-[18px] h-[18px] shrink-0" strokeWidth={1.85} />
            </div>
          </div>
        )}
      </div>

      {/* Messages Thread */}
      <div
        className={`px-3.5 py-4 space-y-1.5 ${
          style.conversationFrame === 'scrollable' ? 'max-h-[430px] overflow-y-auto' : ''
        }`}
      >
        {payload.messages.map((msg: ChatMessage, idx: number) => {
          const isCallEvent =
            msg.type === 'event' &&
            (msg.eventKind === 'audio-call' || msg.eventKind === 'video-call');
          if (msg.type === 'event' && !isCallEvent) {
            const isPillSkin =
              skin === 'whatsapp' ||
              skin === 'telegram' ||
              skin === 'line' ||
              skin === 'kakaotalk' ||
              isGlass;
            return (
              <div key={msg.id} className="py-2 text-center">
                <span
                  className={
                    isPillSkin
                      ? `inline-block px-3 py-1 rounded-full text-[11px] font-medium tabular-nums ${
                          skin === 'line' || skin === 'kakaotalk'
                            ? isDark
                              ? 'bg-white/10 text-slate-200'
                              : 'bg-black/15 text-white'
                            : isDark
                              ? 'bg-white/10 text-slate-200'
                              : 'bg-white/80 text-slate-600 shadow-xs'
                        }`
                      : `text-[11.5px] font-medium tabular-nums ${
                          isDark ? 'text-slate-300/75' : 'text-slate-500'
                        }`
                  }
                >
                  <LiveText
                    value={msg.text}
                    onCommit={(val) => commitMsg(msg.id, { text: val })}
                  />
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
          const showReceiverAvatarSlot =
            !isSent && (payload.threadType === 'group' || showDirectDmAvatars);
          const showReceiverAvatar =
            showReceiverAvatarSlot && (isWeChat ? isFirstOfGroup : isLastOfGroup);
          const showSentAvatar = isSent && isWeChat && isFirstOfGroup;

          const bubbleBg = isSent ? sentBg : recvBg;
          const bubbleFg = isSent ? sentTextColor : recvTextColor;

          const useIgGradient =
            skin === 'instagram-dm' &&
            isSent &&
            (!style.sentBubbleColor || style.sentBubbleColor === '#007AFF');

          const glassStyle: React.CSSProperties = isGlass
            ? {
                backgroundImage: isSent
                  ? 'linear-gradient(155deg, rgba(56,189,248,0.88), rgba(14,165,233,0.72))'
                  : isDark
                    ? 'linear-gradient(155deg, rgba(255,255,255,0.2), rgba(255,255,255,0.1))'
                    : 'linear-gradient(155deg, rgba(255,255,255,0.86), rgba(241,245,249,0.72))',
                backdropFilter: 'blur(16px)',
                boxShadow:
                  'inset 0 1px 0 rgba(255,255,255,0.42), inset 0 -1px 0 rgba(255,255,255,0.12)',
              }
            : useIgGradient
              ? {
                  backgroundImage: 'linear-gradient(135deg, #7C3AED 0%, #C026D3 55%, #E1306C 100%)',
                }
              : { backgroundColor: bubbleBg };

          const radiusClass = isDiscontinued
            ? 'rounded-[14px]'
            : isSent
              ? `rounded-[18px] ${isLastOfGroup ? 'rounded-br-[5px]' : ''}`
              : `rounded-[18px] ${isLastOfGroup ? 'rounded-bl-[5px]' : ''}`;

          const showSideTimestamp =
            (skin === 'line' || skin === 'kakaotalk') && Boolean(msg.timestamp?.trim());

          const tapbackClass =
            skin === 'imessage' || skin === 'imessage-glass'
              ? `bg-[#007AFF] text-white ${isDark ? 'border-black' : 'border-white'}`
              : isDark
                ? 'bg-zinc-800 text-white border-white/15'
                : 'bg-white text-slate-900 border-slate-200';

          return (
            <div key={msg.id} className={`${isFirstOfGroup && idx > 0 ? 'mt-3' : ''}`}>
              {showGroupHeader && (
                <div
                  className={`text-[11.5px] font-medium ml-9 mb-1 ${
                    isDark ? 'text-slate-300/80' : 'text-slate-600'
                  }`}
                >
                  <LiveText
                    value={sender?.name || 'Member'}
                    onCommit={(val) => sender && onUpdateCharacter(sender.id, { name: val })}
                  />
                </div>
              )}

              <div
                className={`flex ${isWeChat ? 'items-start' : 'items-end'} gap-1.5 ${
                  isSent ? 'justify-end' : 'justify-start'
                }`}
              >
                {showReceiverAvatarSlot && (
                  <div className="w-7 shrink-0">
                    {showReceiverAvatar && <AvatarCircle character={sender} size={26} />}
                  </div>
                )}

                {isSent && showSideTimestamp && (
                  <LiveText
                    value={msg.timestamp || ''}
                    onCommit={(val) => commitMsg(msg.id, { timestamp: val })}
                    className={`text-[10px] tabular-nums shrink-0 pb-0.5 ${
                      isDark ? 'text-slate-400' : 'text-slate-600'
                    }`}
                  />
                )}

                {(() => {
                  const isPhotoMessage = Boolean(msg.mediaUrl && msg.type !== 'voice');
                  const captionText = msg.text.trim();

                  if (isPhotoMessage) {
                    return (
                      <div
                        className={`relative max-w-[78%] flex flex-col ${
                          isSent ? 'items-end' : 'items-start'
                        }`}
                      >
                        {msg.replyPreviewText && (
                          <div
                            className={`mb-1 px-2.5 py-1 rounded-xl text-[12px] leading-snug max-w-full ${
                              isDark
                                ? 'bg-white/12 text-slate-200'
                                : 'bg-slate-200/80 text-slate-700'
                            }`}
                          >
                            <LiveText
                              value={msg.replyPreviewText}
                              onCommit={(val) => commitMsg(msg.id, { replyPreviewText: val })}
                            />
                          </div>
                        )}

                        <div
                          className={`relative inline-block max-w-full ${
                            msg.reaction ? 'mt-2' : ''
                          }`}
                        >
                          <EditableImage
                            src={msg.mediaUrl}
                            alt="Media"
                            onChangeUrl={(url) => commitMsg(msg.id, { mediaUrl: url })}
                            className="rounded-[16px] overflow-hidden max-w-full"
                            imgClassName="block max-w-full w-auto h-auto max-h-72 rounded-[16px]"
                          />
                          {msg.reaction && (
                            <div
                              className={`absolute -top-2.5 ${
                                isSent ? '-left-2' : '-right-2'
                              } min-w-[24px] h-6 px-1.5 rounded-full border flex items-center justify-center text-[12px] shadow-sm ${tapbackClass}`}
                            >
                              {msg.reaction}
                            </div>
                          )}
                        </div>

                        {captionText ? (
                          <div
                            className={`relative mt-1 max-w-full px-3.5 py-2 ${radiusClass} ${textSizeClass}`}
                            style={{ ...glassStyle, color: bubbleFg }}
                          >
                            <p className="whitespace-pre-wrap break-words">
                              <LiveText
                                componentId={`msg-${msg.id}`}
                                value={msg.text}
                                onCommit={(val) => commitMsg(msg.id, { text: val })}
                                multiline
                              />
                            </p>
                            {(skin === 'whatsapp' || skin === 'telegram') && isSent && (
                              <span className="inline-flex items-center gap-0.5 ml-2 text-[10.5px] opacity-75 align-bottom tabular-nums">
                                <LiveText
                                  value={msg.timestamp || '12:22'}
                                  onCommit={(val) => commitMsg(msg.id, { timestamp: val })}
                                />
                                {msg.status === 'read' || msg.status === 'seen' ? (
                                  <CheckCheck className="w-3.5 h-3.5 text-sky-500 shrink-0" strokeWidth={1.85} />
                                ) : (
                                  <Check className="w-3.5 h-3.5 shrink-0" strokeWidth={1.85} />
                                )}
                              </span>
                            )}
                          </div>
                        ) : (
                          (skin === 'whatsapp' || skin === 'telegram') &&
                          isSent && (
                            <span
                              className={`mt-1 inline-flex items-center gap-0.5 text-[10.5px] tabular-nums ${
                                isDark ? 'text-slate-300' : 'text-slate-600'
                              }`}
                            >
                              <LiveText
                                value={msg.timestamp || '12:22'}
                                onCommit={(val) => commitMsg(msg.id, { timestamp: val })}
                              />
                              {msg.status === 'read' || msg.status === 'seen' ? (
                                <CheckCheck className="w-3.5 h-3.5 text-sky-500 shrink-0" strokeWidth={1.85} />
                              ) : (
                                <Check className="w-3.5 h-3.5 shrink-0" strokeWidth={1.85} />
                              )}
                            </span>
                          )
                        )}
                      </div>
                    );
                  }

                  return (
                    <div
                      className={`relative max-w-[78%] px-3.5 py-2 ${radiusClass} ${textSizeClass} ${
                        msg.reaction ? 'mt-1.5' : ''
                      }`}
                      style={{ ...glassStyle, color: bubbleFg }}
                    >
                      {msg.replyPreviewText && (
                        <div
                          className={`mb-1.5 px-2.5 py-1 rounded-lg text-[12px] leading-snug ${
                            bubbleFg === '#FFFFFF'
                              ? 'bg-black/15 text-white/90'
                              : 'bg-slate-900/[0.06] text-slate-700'
                          }`}
                        >
                          <LiveText
                            value={msg.replyPreviewText}
                            onCommit={(val) => commitMsg(msg.id, { replyPreviewText: val })}
                          />
                        </div>
                      )}

                      {isCallEvent ? (
                        <CallEventBubble
                          msg={msg}
                          isLightText={bubbleFg === '#FFFFFF'}
                          onCommitTitle={(val) => commitMsg(msg.id, { text: val })}
                          onCommitSubtitle={(val) => commitMsg(msg.id, { callDuration: val })}
                        />
                      ) : msg.type === 'voice' ? (
                        <VoiceMessageContent
                          msgId={msg.id}
                          duration={msg.voiceDuration}
                          isLightText={bubbleFg === '#FFFFFF'}
                          onCommitDuration={(val) => commitMsg(msg.id, { voiceDuration: val })}
                        />
                      ) : (
                        <p className="whitespace-pre-wrap break-words">
                          <LiveText
                            componentId={`msg-${msg.id}`}
                            value={msg.text}
                            onCommit={(val) => commitMsg(msg.id, { text: val })}
                            multiline
                          />
                        </p>
                      )}

                      {/* Read status ticks for WhatsApp/Telegram */}
                      {(skin === 'whatsapp' || skin === 'telegram') && isSent && (
                        <span
                          className={`tabular-nums ${
                            msg.type === 'voice' || isCallEvent
                              ? 'flex justify-end items-center gap-0.5 mt-1 text-[10.5px] opacity-75'
                              : 'inline-flex items-center gap-0.5 ml-2 text-[10.5px] opacity-75 align-bottom'
                          }`}
                        >
                          <LiveText
                            value={msg.timestamp || '12:22'}
                            onCommit={(val) => commitMsg(msg.id, { timestamp: val })}
                          />
                          {msg.status === 'read' || msg.status === 'seen' ? (
                            <CheckCheck className="w-3.5 h-3.5 text-sky-500 shrink-0" strokeWidth={1.85} />
                          ) : (
                            <Check className="w-3.5 h-3.5 shrink-0" strokeWidth={1.85} />
                          )}
                        </span>
                      )}

                      {/* Tapback Reaction */}
                      {msg.reaction && (
                        <div
                          className={`absolute -top-2.5 ${
                            isSent ? '-left-2' : '-right-2'
                          } min-w-[24px] h-6 px-1.5 rounded-full border flex items-center justify-center text-[12px] shadow-sm ${tapbackClass}`}
                        >
                          {msg.reaction}
                        </div>
                      )}
                    </div>
                  );
                })()}

                {!isSent && showSideTimestamp && (
                  <LiveText
                    value={msg.timestamp || ''}
                    onCommit={(val) => commitMsg(msg.id, { timestamp: val })}
                    className={`text-[10px] tabular-nums shrink-0 pb-0.5 ${
                      isDark ? 'text-slate-400' : 'text-slate-600'
                    }`}
                  />
                )}

                {isSent && isWeChat && (
                  <div className="w-7 shrink-0">
                    {showSentAvatar && <AvatarCircle character={sender} size={26} />}
                  </div>
                )}
              </div>

              {/* Read / Delivered receipt under last sent bubble */}
              {isSent &&
                idx === lastSentIdx &&
                msg.status &&
                skin !== 'whatsapp' &&
                skin !== 'telegram' && (
                  skin === 'messenger' && msg.status === 'seen' && headerChar ? (
                    <div className="flex justify-end mt-1 pr-0.5">
                      <AvatarCircle character={headerChar} size={14} />
                    </div>
                  ) : (
                    <div
                      className={`text-right text-[11px] font-medium mt-1 pr-1 ${
                        isDark ? 'text-slate-400' : 'text-slate-500'
                      }`}
                    >
                      <LiveUiLabel
                        labelKey={`chatReceipt_${msg.status}`}
                        fallback={
                          msg.status === 'read'
                            ? 'Read'
                            : msg.status === 'seen'
                              ? 'Seen'
                              : 'Delivered'
                        }
                      />
                    </div>
                  )
                )}
            </div>
          );
        })}

        {/* Typing indicator */}
        {typingChar && !style.userBlocked && (
          <div className="flex items-end gap-2 pt-2">
            {(payload.threadType === 'group' || showDirectDmAvatars) && (
              <AvatarCircle character={typingChar} size={26} />
            )}
            <div
              className="px-3.5 py-2.5 rounded-[18px] rounded-bl-[5px] flex items-center gap-1.5"
              style={{ backgroundColor: recvBg }}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-slate-400/85" />
              <span className="w-1.5 h-1.5 rounded-full bg-slate-400/60" />
              <span className="w-1.5 h-1.5 rounded-full bg-slate-400/40" />
            </div>
          </div>
        )}
      </div>

      {/* Bottom Panel */}
      {style.showBottomPanel && (
        <div
          className={`px-3.5 pt-2.5 pb-3 border-t backdrop-blur-md ${
            isDark
              ? 'border-white/[0.08] bg-[#121214]/95'
              : 'border-slate-200/75 bg-white/95'
          }`}
        >
          {style.userBlocked ? (
            <div className="text-center py-2 text-[12.5px] text-rose-500 font-medium">
              <LiveUiLabel
                labelKey="chatBlockedBanner"
                fallback="You blocked this contact. Unblock to send a message."
              />
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                  skin === 'instagram-dm'
                    ? 'bg-[#3797F0] text-white'
                    : skin === 'whatsapp'
                      ? 'bg-transparent text-slate-500 dark:text-slate-300'
                      : isDark
                        ? 'bg-zinc-800 text-zinc-200'
                        : 'bg-slate-100 text-slate-700'
                }`}
              >
                {skin === 'instagram-dm' ? (
                  <Camera className="w-4 h-4 shrink-0" strokeWidth={1.85} />
                ) : (
                  <Plus className="w-4 h-4 shrink-0" strokeWidth={1.85} />
                )}
              </div>
              <div
                className={`flex-1 min-w-0 rounded-full border px-3.5 py-1.5 flex items-center justify-between gap-2 text-[14px] ${
                  isDark
                    ? 'border-white/12 bg-zinc-900 text-zinc-100'
                    : 'border-slate-200/90 bg-white text-slate-800'
                }`}
              >
                <span className={`truncate min-w-0 ${style.unsentDraft ? '' : 'opacity-50'}`}>
                  <LiveText
                    componentId="chat-draft"
                    value={style.unsentDraft || theme.appLabel}
                    onCommit={(val) => onUpdateStyle({ unsentDraft: val })}
                  />
                </span>
                {style.unsentDraft ? (
                  <span
                    className="w-6 h-6 rounded-full text-white flex items-center justify-center shrink-0"
                    style={{ backgroundColor: theme.accent }}
                  >
                    <Send className="w-3.5 h-3.5 shrink-0" strokeWidth={1.85} />
                  </span>
                ) : skin === 'instagram-dm' ? (
                  <div className={`flex items-center gap-2 shrink-0 ${isDark ? 'text-zinc-300' : 'text-slate-600'}`}>
                    <Mic className="w-4 h-4 shrink-0" strokeWidth={1.85} />
                    <ImageIcon className="w-4 h-4 shrink-0" strokeWidth={1.85} />
                    <Heart className="w-4 h-4 shrink-0" strokeWidth={1.85} />
                  </div>
                ) : skin === 'messenger' ? (
                  <div className="flex items-center gap-2 shrink-0">
                    <Smile className={`w-4 h-4 shrink-0 ${isDark ? 'text-zinc-400' : 'text-slate-500'}`} strokeWidth={1.85} />
                    <ThumbsUp className="w-4 h-4 text-[#0084FF] shrink-0 fill-current" strokeWidth={1.85} />
                  </div>
                ) : (
                  <Mic
                    className={`w-4 h-4 shrink-0 ${isDark ? 'text-zinc-400' : 'text-slate-500'}`}
                    strokeWidth={1.85}
                  />
                )}
              </div>
            </div>
          )}
          <div className="mt-2.5 flex justify-center">
            <div
              className={`w-28 h-1 rounded-full ${
                isDark ? 'bg-white/60' : 'bg-slate-900/65'
              }`}
            />
          </div>
        </div>
      )}
    </div>
  );
}
