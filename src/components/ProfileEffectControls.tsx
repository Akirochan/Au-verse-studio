import React, { useEffect, useState } from 'react';
import { Accessibility, Eye, EyeOff, Maximize2, SlidersHorizontal, Sparkles } from 'lucide-react';
import {
  DEFAULT_PROFILE_EFFECT,
  PROFILE_EFFECT_OPTIONS,
  ProfileEffectIntensity,
  ProfileEffectSettings,
  ProfileEffectSize,
} from '../types/moderation';
import { useStudioStore } from '../store/useStudioStore';
import { ProfileEffectsOverlay } from './ProfileEffectsOverlay';

const SIZE_OPTIONS: { id: ProfileEffectSize; label: string }[] = [
  { id: 'small', label: 'Small' },
  { id: 'medium', label: 'Medium' },
  { id: 'large', label: 'Large' },
  { id: 'huge', label: 'Huge' },
];

export function ProfileEffectControls({
  value,
  onChange,
  accentColor,
  compactPreview = false,
}: {
  value: ProfileEffectSettings;
  onChange: (next: ProfileEffectSettings) => void;
  accentColor?: string;
  compactPreview?: boolean;
}) {
  const safeVal: ProfileEffectSettings = {
    ...DEFAULT_PROFILE_EFFECT,
    ...value,
  };

  const [burstPreviewTick, setBurstPreviewTick] = useState(0);
  const [osReducedMotion, setOsReducedMotion] = useState(false);
  const hideAllProfileEffects = useStudioStore((s) => s.hideAllProfileEffects);
  const setHideAllProfileEffects = useStudioStore((s) => s.setHideAllProfileEffects);
  const uiTheme = useStudioStore((s) => s.uiTheme);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setOsReducedMotion(mq.matches);
    const onChangeMq = (e: MediaQueryListEvent) => setOsReducedMotion(e.matches);
    mq.addEventListener?.('change', onChangeMq);
    return () => mq.removeEventListener?.('change', onChangeMq);
  }, []);

  const activeMeta = PROFILE_EFFECT_OPTIONS.find((o) => o.id === safeVal.effect);

  return (
    <div className="space-y-4 text-xs">
      {/* Master Enable Switch */}
      <div className="p-3.5 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.03] flex items-center justify-between gap-3">
        <div className="space-y-0.5 min-w-0">
          <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-sky-400 shrink-0" />
            <span>Enable Animated Profile Effects</span>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Publicly visible on your profile page. Optimized per device &amp; automatically pauses when inactive.
          </p>
        </div>
        <label className="relative inline-flex items-center cursor-pointer shrink-0">
          <input
            type="checkbox"
            checked={safeVal.enabled}
            onChange={(e) => onChange({ ...safeVal, enabled: e.target.checked })}
            className="sr-only peer"
            aria-label="Enable Animated Profile Effects"
          />
          <div className="w-10 h-5.5 bg-slate-300 dark:bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:bg-sky-500 transition-colors after:content-[''] after:absolute after:top-[3px] after:left-[3px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:after:translate-x-[18px]" />
        </label>
      </div>

      {/* Global Viewer Preference: Hide All Profile Effects */}
      <div className="p-3 rounded-2xl border border-slate-200 dark:border-white/10 bg-white/60 dark:bg-white/[0.02] flex items-center justify-between gap-3">
        <div className="space-y-0.5 min-w-0">
          <div className="font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
            <EyeOff className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span>Hide All Profile Effects (Viewer Preference)</span>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Hides all profile and site-wide particle effects on your screen while keeping your public profile settings intact.
          </p>
        </div>
        <label className="relative inline-flex items-center cursor-pointer shrink-0">
          <input
            type="checkbox"
            checked={hideAllProfileEffects}
            onChange={(e) => setHideAllProfileEffects(e.target.checked)}
            className="sr-only peer"
            aria-label="Hide all profile effects"
          />
          <div className="w-10 h-5.5 bg-slate-300 dark:bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:bg-amber-500 transition-colors after:content-[''] after:absolute after:top-[3px] after:left-[3px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:after:translate-x-[18px]" />
        </label>
      </div>

      {/* Live Preview Stage */}
      <div
        className={`relative rounded-2xl border border-slate-200 dark:border-white/15 overflow-hidden ${
          uiTheme === 'light'
            ? 'bg-gradient-to-br from-sky-50 via-white to-indigo-50 text-slate-900'
            : 'bg-gradient-to-br from-slate-900 via-[#0C1427] to-[#111D38] text-white'
        } ${compactPreview ? 'h-32' : 'h-44'}`}
      >
        <ProfileEffectsOverlay
          settings={safeVal}
          accentColor={accentColor}
          variant="scoped"
          burstTrigger={burstPreviewTick}
        />
        <div
          className={`relative z-10 h-full px-4 py-3 flex items-end justify-between gap-3 ${
            uiTheme === 'light'
              ? 'bg-gradient-to-t from-slate-900/55 via-transparent to-transparent text-white'
              : 'bg-gradient-to-t from-black/55 via-transparent to-transparent text-white'
          }`}
        >
          <div>
            <div className="text-[10px] uppercase tracking-wider text-sky-300 font-semibold flex items-center gap-1">
              <Eye className="w-3 h-3" /> Live Effect Preview ({uiTheme === 'light' ? 'Light Mode' : 'Dark Mode'})
            </div>
            <div className="text-sm font-bold font-display mt-0.5">
              {hideAllProfileEffects
                ? 'Hidden (Hide All Effects Active)'
                : safeVal.enabled
                  ? `${activeMeta?.emoji || '✨'} ${activeMeta?.label || 'Active'}`
                  : 'Profile Effects Disabled'}
            </div>
            <div className="text-[11px] text-slate-200 font-mono-nums">
              {safeVal.size.toUpperCase()} size · {safeVal.intensity.toUpperCase()} ·{' '}
              {safeVal.speed.toFixed(1)}x speed · {Math.round(safeVal.opacity * 100)}% opacity ·{' '}
              {safeVal.scope === 'site_wide' ? 'Across Website' : 'Profile Only'}
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {safeVal.confettiOnAchievement && (
              <button
                type="button"
                onClick={() => setBurstPreviewTick((t) => t + 1)}
                className="px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white font-semibold text-[11px]"
                title="Test celebratory confetti burst"
              >
                🎊 Test Burst
              </button>
            )}
            {!safeVal.enabled && (
              <button
                type="button"
                onClick={() => onChange({ ...safeVal, enabled: true })}
                className="px-3 py-1.5 rounded-xl bg-sky-500 text-slate-950 font-semibold text-[11px]"
              >
                Turn On
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 13 Available Effects Grid */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            Choose One Active Effect ({PROFILE_EFFECT_OPTIONS.length})
          </span>
          <span className="text-[10px] text-slate-400">3 depth layers · organic wind</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {PROFILE_EFFECT_OPTIONS.map((opt) => {
            const active = safeVal.effect === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() =>
                  onChange({
                    ...safeVal,
                    enabled: true,
                    effect: opt.id,
                  })
                }
                className={`p-2.5 rounded-xl border text-left flex items-start gap-2.5 transition-all ${
                  active
                    ? 'border-sky-500 bg-sky-500/12 ring-1 ring-sky-500/40'
                    : 'border-slate-200 dark:border-white/10 hover:border-sky-400/50 bg-white/60 dark:bg-white/[0.02]'
                }`}
              >
                <span className="text-lg leading-none mt-0.5 shrink-0" aria-hidden="true">
                  {opt.emoji}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="font-semibold text-slate-900 dark:text-white flex items-center justify-between gap-1">
                    <span className="truncate flex items-center gap-1.5">
                      <span>{opt.label}</span>
                      {opt.isNew && (
                        <span className="px-1.5 py-0.2 rounded bg-sky-500/20 text-sky-400 text-[9px] font-bold uppercase tracking-wider">
                          New
                        </span>
                      )}
                    </span>
                    {active && (
                      <span className="text-[10px] font-bold text-sky-500 dark:text-sky-400 shrink-0">
                        Active
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1">
                    {opt.description}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Customization Controls */}
      <div className="p-3.5 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/60 dark:bg-white/[0.02] space-y-4">
        <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
          <SlidersHorizontal className="w-3.5 h-3.5 text-sky-400" />
          Customization &amp; Scope
        </div>

        {/* Particle Size Selector (Small / Medium / Large / Huge) */}
        <div className="space-y-1.5">
          <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <Maximize2 className="w-3 h-3 text-sky-400" />
            Particle Size
          </label>
          <div className="grid grid-cols-4 gap-1.5">
            {SIZE_OPTIONS.map((sz) => (
              <button
                key={sz.id}
                type="button"
                onClick={() => onChange({ ...safeVal, size: sz.id })}
                className={`py-1.5 rounded-xl border text-[11px] font-semibold transition-colors ${
                  safeVal.size === sz.id
                    ? 'bg-sky-500 text-slate-950 border-sky-400'
                    : 'border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:border-sky-400/50'
                }`}
              >
                {sz.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block">
              Effect Intensity
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {(['low', 'medium', 'high'] as ProfileEffectIntensity[]).map((level) => (
                <button
                  key={level}
                  type="button"
                  onClick={() => onChange({ ...safeVal, intensity: level })}
                  className={`py-1.5 rounded-xl border text-[11px] font-semibold capitalize transition-colors ${
                    safeVal.intensity === level
                      ? 'bg-sky-500 text-slate-950 border-sky-400'
                      : 'border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:border-sky-400/50'
                  }`}
                >
                  {level}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block">
              Display Scope
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => onChange({ ...safeVal, scope: 'profile_only' })}
                className={`py-1.5 px-2 rounded-xl border text-[11px] font-semibold transition-colors ${
                  safeVal.scope === 'profile_only'
                    ? 'bg-sky-500 text-slate-950 border-sky-400'
                    : 'border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:border-sky-400/50'
                }`}
              >
                Profile Page Only
              </button>
              <button
                type="button"
                onClick={() => onChange({ ...safeVal, scope: 'site_wide' })}
                className={`py-1.5 px-2 rounded-xl border text-[11px] font-semibold transition-colors ${
                  safeVal.scope === 'site_wide'
                    ? 'bg-sky-500 text-slate-950 border-sky-400'
                    : 'border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:border-sky-400/50'
                }`}
              >
                Across Website
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold text-slate-500 dark:text-slate-400">
                Animation Speed
              </span>
              <span className="font-mono-nums font-semibold text-slate-900 dark:text-white">
                {safeVal.speed.toFixed(1)}x
              </span>
            </div>
            <input
              type="range"
              min={0.4}
              max={2.0}
              step={0.1}
              value={safeVal.speed}
              onChange={(e) => onChange({ ...safeVal, speed: parseFloat(e.target.value) })}
              className="w-full accent-sky-500 cursor-pointer"
            />
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold text-slate-500 dark:text-slate-400">Opacity</span>
              <span className="font-mono-nums font-semibold text-slate-900 dark:text-white">
                {Math.round(safeVal.opacity * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0.15}
              max={1.0}
              step={0.05}
              value={safeVal.opacity}
              onChange={(e) => onChange({ ...safeVal, opacity: parseFloat(e.target.value) })}
              className="w-full accent-sky-500 cursor-pointer"
            />
          </div>
        </div>

        <div className="pt-2 border-t border-slate-200 dark:border-white/10 space-y-2">
          <label className="flex items-center justify-between gap-3 cursor-pointer">
            <span className="flex items-center gap-1.5 text-slate-700 dark:text-slate-200">
              <Accessibility className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>
                Reduce animations automatically when system &ldquo;Reduced Motion&rdquo; is enabled
                {osReducedMotion ? ' (Active on this device)' : ''}
              </span>
            </span>
            <input
              type="checkbox"
              checked={safeVal.respectReducedMotion}
              onChange={(e) =>
                onChange({ ...safeVal, respectReducedMotion: e.target.checked })
              }
              className="rounded accent-sky-500"
            />
          </label>
          <label className="flex items-center justify-between gap-3 cursor-pointer">
            <span className="text-slate-700 dark:text-slate-200">
              Trigger celebratory Confetti burst for achievement milestones
            </span>
            <input
              type="checkbox"
              checked={safeVal.confettiOnAchievement}
              onChange={(e) =>
                onChange({ ...safeVal, confettiOnAchievement: e.target.checked })
              }
              className="rounded accent-sky-500"
            />
          </label>
        </div>
      </div>
    </div>
  );
}
