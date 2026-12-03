import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BellPlus,
  Image as ImageIcon,
  Mic,
  Paintbrush,
  Plus,
  Send,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useStudioStore } from '../store/useStudioStore';
import {
  ChatDesignVariant,
  ChatMessage,
  ColorOverrideOption,
  MediaAsset,
  Panel,
  Project,
  TextSizeOption,
} from '../types/studio';
import { TEMPLATE_CATALOG } from '../data/templateCatalog';
import { readAndCompressImage } from '../lib/imageUtils';

const TAPBACK_OPTIONS = ['', '👍', '❤️', '😂', '😮', '😢', '‼️', '❓'];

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

  if (!isRightInspectorOpen) return null;

  if (!panel) {
    return (
      <aside className="fixed inset-x-0 bottom-10 h-[44vh] z-40 rounded-t-3xl border-t shadow-2xl lg:static lg:inset-auto lg:h-auto lg:w-80 xl:w-88 lg:rounded-none lg:border-t-0 lg:border-l lg:z-auto lg:shadow-none border-slate-200 dark:border-white/10 bg-white/95 dark:bg-[#0A101F]/95 lg:bg-white/85 lg:dark:bg-[#0A101F]/90 backdrop-blur-xl p-6 flex flex-col shrink-0">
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
      ...(attachedPhoto ? { mediaUrl: attachedPhoto } : {}),
      ...(effectiveType === 'voice' ? { voiceDuration: '0:12' } : {}),
    };
    updatePanelPayload(panel.id, { messages: [...payload.messages, msg] });
    setDraftMsgText('');
    setDraftMsgPhoto('');
    setShowComposerAssets(false);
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
    <aside className="fixed inset-x-0 bottom-10 h-[54vh] z-40 rounded-t-3xl border-t shadow-2xl lg:static lg:inset-auto lg:h-auto lg:w-80 xl:w-88 lg:rounded-none lg:border-t-0 lg:border-l lg:z-auto lg:shadow-none border-slate-200 dark:border-white/10 bg-white/95 dark:bg-[#0A101F]/95 lg:bg-white/85 lg:dark:bg-[#0A101F]/90 backdrop-blur-xl flex flex-col shrink-0 min-h-0">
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

                  <div className="flex gap-1.5">
                    <textarea
                      value={draftMsgText}
                      onChange={(e) => setDraftMsgText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          appendMessage('text');
                        }
                      }}
                      placeholder="Write a message or chat event..."
                      rows={2}
                      className="flex-1 px-2.5 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 outline-none resize-none"
                    />
                    <button
                      onClick={() => appendMessage('text')}
                      className="px-3 rounded-xl bg-sky-500 text-slate-950 font-semibold hover:bg-sky-400 flex items-center justify-center"
                      title="Add message"
                    >
                      <Send className="w-4 h-4" />
                    </button>
                  </div>

                  {draftMsgPhoto && (
                    <div className="relative rounded-xl overflow-hidden border border-slate-200 dark:border-white/10 bg-slate-900">
                      <img
                        src={draftMsgPhoto}
                        alt="Draft attachment"
                        referrerPolicy="no-referrer"
                        className="w-full max-h-28 object-cover"
                      />
                      <button
                        onClick={() => setDraftMsgPhoto('')}
                        className="absolute top-1.5 right-1.5 p-1 rounded-lg bg-black/70 text-white"
                        title="Remove attached photo"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  )}

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => appendMessage('event')}
                      className="flex-1 py-1.5 rounded-lg bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 font-medium hover:border-sky-400"
                    >
                      + Event
                    </button>
                    <button
                      onClick={() => appendMessage('voice')}
                      className="px-2 py-1.5 rounded-lg bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 flex items-center gap-1 hover:border-sky-400"
                      title="Add voice note"
                    >
                      <Mic className="w-3.5 h-3.5" /> Voice
                    </button>
                    <label className="px-2 py-1.5 rounded-lg bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 flex items-center gap-1 cursor-pointer hover:border-sky-400">
                      <ImageIcon className="w-3.5 h-3.5" /> Photo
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
                    <button
                      onClick={() => setShowComposerAssets((v) => !v)}
                      className="px-2 py-1.5 rounded-lg bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 hover:border-sky-400"
                      title="Pick photo from Assets"
                    >
                      Assets
                    </button>
                  </div>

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
                  {payload.messages.map((msg, idx) => (
                    <div
                      key={msg.id}
                      className="p-2.5 rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        {msg.type === 'event' ? (
                          <span className="text-[11px] font-semibold text-sky-400">
                            Chat Event / Timestamp
                          </span>
                        ) : (
                          <select
                            value={msg.senderId}
                            onChange={(e) => {
                              const next = payload.messages.map((m) =>
                                m.id === msg.id ? { ...m, senderId: e.target.value } : m
                              );
                              updatePanelPayload(panel.id, { messages: next });
                            }}
                            className="px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-[11px] font-medium"
                          >
                            {project.characters.map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.name}
                              </option>
                            ))}
                          </select>
                        )}

                        <div className="flex items-center gap-0.5">
                          <button
                            onClick={() => moveMessage(idx, -1)}
                            className="p-1 text-slate-400 hover:text-white"
                          >
                            <ArrowUp className="w-3 h-3" />
                          </button>
                          <button
                            onClick={() => moveMessage(idx, 1)}
                            className="p-1 text-slate-400 hover:text-white"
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

                      <textarea
                        value={msg.text}
                        onChange={(e) => {
                          const next = payload.messages.map((m) =>
                            m.id === msg.id ? { ...m, text: e.target.value } : m
                          );
                          updatePanelPayload(panel.id, { messages: next }, false);
                        }}
                        rows={2}
                        className="w-full px-2 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 outline-none resize-none"
                      />

                      {msg.mediaUrl && (
                        <div className="relative rounded-lg overflow-hidden border border-slate-200 dark:border-white/10">
                          <img
                            src={msg.mediaUrl}
                            alt="Message attachment"
                            referrerPolicy="no-referrer"
                            className="w-full max-h-24 object-cover"
                          />
                          <button
                            onClick={() => {
                              const next = payload.messages.map((m) =>
                                m.id === msg.id
                                  ? { ...m, mediaUrl: '', type: 'text' as const }
                                  : m
                              );
                              updatePanelPayload(panel.id, { messages: next });
                            }}
                            className="absolute top-1 right-1 p-1 rounded bg-black/70 text-white"
                            title="Remove photo"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      )}

                      {msg.type !== 'event' && (
                        <div className="flex items-center justify-between gap-1.5">
                          <label className="px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-[11px] flex items-center gap-1 cursor-pointer hover:border-sky-400">
                            <ImageIcon className="w-3 h-3" />
                            <span>{msg.mediaUrl ? 'Replace Photo' : '+ Photo'}</span>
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
                      )}
                    </div>
                  ))}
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
                          <ImageIcon className="w-3 h-3" />
                          <span>{rep.mediaUrl ? 'Change Reply Photo' : '+ Add Reply Photo'}</span>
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
                                  className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-black text-white flex items-center justify-center text-[10px]"
                                  title="Remove thumbnail"
                                >
                                  ×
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
                    <option value="missed">Missed</option>
                  </select>
                  <input
                    value={payload.callDuration}
                    onChange={(e) =>
                      updatePanelPayload(panel.id, { callDuration: e.target.value }, false)
                    }
                    placeholder="04:19"
                    className="px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10"
                  />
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
                      className="text-sky-400 font-semibold"
                    >
                      + Add Alert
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
                <BellPlus className="w-3.5 h-3.5 text-sky-400" />
                {style.notificationBanner.enabled
                  ? 'Remove Notification Banner'
                  : '+ Add Notification Banner'}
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
                      onChange={(e) =>
                        updatePanelPayload(panel.id, { povCharacterId: e.target.value })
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

            {/* Status Bar / Bottom Bar / Blocked */}
            <div className="grid grid-cols-3 gap-1.5 pt-2 border-t border-slate-200 dark:border-white/10">
              <button
                onClick={() =>
                  updatePanelStyle(panel.id, { showStatusBar: !style.showStatusBar })
                }
                className={`py-1.5 rounded-xl border text-[11px] font-medium ${
                  style.showStatusBar
                    ? 'border-sky-400 bg-sky-500/15 text-sky-400'
                    : 'border-slate-200 dark:border-white/10'
                }`}
              >
                Status Bar
              </button>
              <button
                onClick={() =>
                  updatePanelStyle(panel.id, { showBottomPanel: !style.showBottomPanel })
                }
                className={`py-1.5 rounded-xl border text-[11px] font-medium ${
                  style.showBottomPanel
                    ? 'border-sky-400 bg-sky-500/15 text-sky-400'
                    : 'border-slate-200 dark:border-white/10'
                }`}
              >
                Bottom Bar
              </button>
              <button
                onClick={() =>
                  updatePanelStyle(panel.id, { userBlocked: !style.userBlocked })
                }
                className={`py-1.5 rounded-xl border text-[11px] font-medium ${
                  style.userBlocked
                    ? 'border-rose-400 bg-rose-500/15 text-rose-400'
                    : 'border-slate-200 dark:border-white/10'
                }`}
              >
                Blocked
              </button>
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
