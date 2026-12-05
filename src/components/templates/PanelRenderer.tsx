import React from 'react';
import { Character, Panel } from '../../types/studio';
import { useStudioStore } from '../../store/useStudioStore';
import { ChatRenderer } from './ChatRenderer';
import { SocialPostRenderer } from './SocialPostRenderer';
import { ProfileRenderer, StoryAndLiveRenderer } from './ProfileAndStoryRenderer';
import { UtilityTemplatesRenderer } from './UtilityTemplatesRenderer';
import { StoryTemplatesRenderer } from './StoryTemplatesRenderer';
import { NotesTemplatesRenderer } from './NotesTemplatesRenderer';
import { MediaTemplatesRenderer } from './MediaTemplatesRenderer';
import { BrowserTemplatesRenderer } from './BrowserTemplatesRenderer';
import { LockscreenTemplatesRenderer } from './LockscreenTemplatesRenderer';
import { NotificationsTemplatesRenderer } from './NotificationsTemplatesRenderer';
import {
  getAnimationClass,
  LiveEditProvider,
  OverlayElementsLayer,
} from './LiveEditContext';
import { getFontFamilyStyle, NotificationBannerOverlay } from './sharedPrimitives';

export function PanelRenderer({
  panel,
  characters,
  idAttr,
  editable = false,
}: {
  panel: Panel;
  characters: Character[];
  idAttr?: string;
  editable?: boolean;
}) {
  const { category, style, skin } = panel;
  const selectedComponentId = useStudioStore((s) => s.selectedComponentId);
  const setSelectedComponentId = useStudioStore((s) => s.setSelectedComponentId);
  const updatePanelPayload = useStudioStore((s) => s.updatePanelPayload);
  const updatePanelStyle = useStudioStore((s) => s.updatePanelStyle);
  const updateComponentStyle = useStudioStore((s) => s.updateComponentStyle);
  const updateCharacter = useStudioStore((s) => s.updateCharacter);
  const updateOverlayElement = useStudioStore((s) => s.updateOverlayElement);
  const duplicateOverlayElement = useStudioStore((s) => s.duplicateOverlayElement);
  const deleteOverlayElement = useStudioStore((s) => s.deleteOverlayElement);

  const shadowClass =
    style.shadowLevel === 'none'
      ? ''
      : style.shadowLevel === 'soft'
        ? 'shadow-lg shadow-black/15'
        : 'shadow-[0_24px_60px_-15px_rgba(0,0,0,0.42)]';

  const customShadow =
    style.shadowColor && style.shadowLevel !== 'none'
      ? `0 20px 46px -12px ${style.shadowColor}`
      : undefined;

  const animClass = getAnimationClass(style.animation);

  return (
    <LiveEditProvider
      value={{
        editable,
        panel,
        selectedComponentId: editable ? selectedComponentId : null,
        onSelectComponent: (id) => editable && setSelectedComponentId(id),
        onUpdatePayload: (patch, rec = true) =>
          editable && updatePanelPayload(panel.id, patch, rec),
        onUpdateStyle: (patch, rec = true) =>
          editable && updatePanelStyle(panel.id, patch, rec),
        onUpdateComponentStyle: (compId, patch, rec = true) =>
          editable && updateComponentStyle(panel.id, compId, patch, rec),
        onUpdateCharacter: (charId, patch) =>
          editable && updateCharacter(charId, patch),
        onUpdateOverlayElement: (elId, patch, rec = true) =>
          editable && updateOverlayElement(panel.id, elId, patch, rec),
        onDuplicateOverlayElement: (elId) =>
          editable && duplicateOverlayElement(panel.id, elId),
        onDeleteOverlayElement: (elId) =>
          editable && deleteOverlayElement(panel.id, elId),
      }}
    >
      <div
        id={idAttr}
        style={{
          width: panel.width,
          ...(style.height ? { minHeight: style.height } : {}),
          borderRadius: style.cornerRadius,
          opacity: style.opacity / 100,
          ...(style.rotation ? { transform: `rotate(${style.rotation}deg)` } : {}),
          ...(style.panelBlur ? { filter: `blur(${style.panelBlur}px)` } : {}),
          ...(style.backgroundGradient ? { backgroundImage: style.backgroundGradient } : {}),
          ...(customShadow ? { boxShadow: customShadow } : {}),
          ...getFontFamilyStyle(style.fontFamily),
        }}
        className={`relative overflow-hidden border ${
          panel.appearance === 'dark' ? 'border-white/10' : 'border-slate-200/90'
        } ${shadowClass} ${animClass} select-none`}
      >
        <NotificationBannerOverlay style={style} characters={characters} />

        {category === 'chat' && <ChatRenderer panel={panel} characters={characters} />}
        {category === 'post' && <SocialPostRenderer panel={panel} characters={characters} />}
        {category === 'profiles' && <ProfileRenderer panel={panel} characters={characters} />}
        {category === 'story' && <StoryTemplatesRenderer panel={panel} characters={characters} />}
        {category === 'live' && <StoryAndLiveRenderer panel={panel} characters={characters} />}
        {category === 'story-notes' && <NotesTemplatesRenderer panel={panel} characters={characters} />}
        {category === 'media' && <MediaTemplatesRenderer panel={panel} characters={characters} />}
        {category === 'browser' && <BrowserTemplatesRenderer panel={panel} />}
        {category === 'lockscreen' && <LockscreenTemplatesRenderer panel={panel} characters={characters} />}
        {category === 'notifications' && (
          <NotificationsTemplatesRenderer panel={panel} characters={characters} />
        )}
        {category === 'browser-media' &&
          (skin === 'google-search' ? (
            <BrowserTemplatesRenderer panel={panel} />
          ) : (
            <MediaTemplatesRenderer panel={panel} characters={characters} />
          ))}
        {(category === 'calls' ||
          category === 'inbox' ||
          category === 'narration' ||
          category === 'corpo') && (
          <UtilityTemplatesRenderer panel={panel} characters={characters} />
        )}

        <OverlayElementsLayer panel={panel} />
      </div>
    </LiveEditProvider>
  );
}
