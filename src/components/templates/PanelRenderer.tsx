import React from 'react';
import { Character, Panel } from '../../types/studio';
import { ChatRenderer } from './ChatRenderer';
import { SocialPostRenderer } from './SocialPostRenderer';
import { ProfileRenderer, StoryAndLiveRenderer } from './ProfileAndStoryRenderer';
import { UtilityTemplatesRenderer } from './UtilityTemplatesRenderer';
import { getFontFamilyStyle, NotificationBannerOverlay } from './sharedPrimitives';

export function PanelRenderer({
  panel,
  characters,
  idAttr,
}: {
  panel: Panel;
  characters: Character[];
  idAttr?: string;
}) {
  const { category, style } = panel;
  const shadowClass =
    style.shadowLevel === 'none'
      ? ''
      : style.shadowLevel === 'soft'
        ? 'shadow-lg shadow-black/15'
        : 'shadow-[0_24px_60px_-15px_rgba(0,0,0,0.42)]';

  return (
    <div
      id={idAttr}
      style={{
        width: panel.width,
        borderRadius: style.cornerRadius,
        opacity: style.opacity / 100,
        ...getFontFamilyStyle(style.fontFamily),
      }}
      className={`relative overflow-hidden border ${
        panel.appearance === 'dark' ? 'border-white/10' : 'border-slate-200/90'
      } ${shadowClass} select-none`}
    >
      <NotificationBannerOverlay style={style} characters={characters} />

      {category === 'chat' && <ChatRenderer panel={panel} characters={characters} />}
      {category === 'post' && <SocialPostRenderer panel={panel} characters={characters} />}
      {category === 'profiles' && <ProfileRenderer panel={panel} characters={characters} />}
      {(category === 'story' || category === 'live') && (
        <StoryAndLiveRenderer panel={panel} characters={characters} />
      )}
      {(category === 'calls' ||
        category === 'inbox' ||
        category === 'story-notes' ||
        category === 'lockscreen' ||
        category === 'narration' ||
        category === 'corpo' ||
        category === 'browser-media') && (
        <UtilityTemplatesRenderer panel={panel} characters={characters} />
      )}
    </div>
  );
}
