import { Check, Palette, RotateCcw } from 'lucide-react';
import type { ProfileBackgroundPattern, ProfileSkinConfig, UserProfile } from '../types';
import { formatFullCash, formatShortCash } from '../utils/currency';
import {
  ACCENT_SWATCHES,
  buildSkinStyles,
  getSkinPreset,
  getUserSkinConfig,
  PATTERN_OPTIONS,
  PROFILE_SKIN_PRESETS,
} from '../utils/profileSkins';
import { Avatar } from './Avatar';
import { TierBadge } from './TierBadge';

interface ProfileSkinDesignerProps {
  activeUser: UserProfile;
  onUpdateSkin: (nextSkin: ProfileSkinConfig) => void;
  onNotify: (text: string, tone?: 'success' | 'info' | 'warning') => void;
}

export function ProfileSkinDesigner({
  activeUser,
  onUpdateSkin,
  onNotify,
}: ProfileSkinDesignerProps) {
  const currentConfig = getUserSkinConfig(activeUser.profileSkin);
  const { preset, wrapperStyle, cardStyle, accentBgStyle, accentTextStyle, accentBorderStyle } =
    buildSkinStyles(currentConfig);

  function selectPreset(presetId: ProfileSkinConfig['presetId']) {
    const nextPreset = getSkinPreset(presetId);
    onUpdateSkin({
      presetId: nextPreset.id,
      pattern: nextPreset.defaultPattern,
      cardOpacity: currentConfig.cardOpacity,
      accentColor: nextPreset.defaultAccent,
    });
    onNotify(`Applied "${nextPreset.name}" profile skin!`, 'success');
  }

  function updateField(patch: Partial<ProfileSkinConfig>) {
    onUpdateSkin({
      ...currentConfig,
      ...patch,
    });
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="inline-flex items-center gap-2 font-display text-xl font-bold text-slate-900">
            <Palette className="h-5 w-5 text-[#e11d48]" />
            <span>🎨 Customize Profile Skin</span>
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Design how your profile looks to you and every visitor — classic Tagged style!
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            const p = getSkinPreset(currentConfig.presetId);
            onUpdateSkin({
              presetId: p.id,
              pattern: p.defaultPattern,
              cardOpacity: 94,
              accentColor: p.defaultAccent,
            });
            onNotify(`Reset "${p.name}" to default colors and opacity.`, 'info');
          }}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset Preset
        </button>
      </div>

      {/* Live Profile Skin Preview */}
      <div
        style={wrapperStyle}
        className="overflow-hidden rounded-2xl border border-slate-200/80 p-5 shadow-inner transition-all duration-300"
      >
        <div className="mb-2 flex items-center justify-between text-[11px] font-bold">
          <span
            className={`rounded-md px-2 py-0.5 ${
              preset.isDark ? 'bg-white/15 text-white' : 'bg-black/10 text-slate-900'
            }`}
          >
            Live Visitor Preview · {preset.name}
          </span>
          <span
            style={accentBgStyle}
            className="rounded-md px-2 py-0.5 text-[10px] font-bold shadow-2xs"
          >
            Opacity {currentConfig.cardOpacity}%
          </span>
        </div>

        <div
          style={{ ...cardStyle, ...accentBorderStyle }}
          className="rounded-xl border-2 p-4 shadow-md transition-all duration-200"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <Avatar
              src={activeUser.avatar}
              name={activeUser.name}
              className="h-18 w-18 shrink-0 rounded-xl ring-2 ring-white/80 shadow-sm"
              online={activeUser.online}
            />
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h3
                  style={accentTextStyle}
                  className="font-display text-xl font-extrabold leading-tight"
                >
                  {activeUser.name}, {activeUser.age}
                </h3>
                <TierBadge value={activeUser.petValue} compact />
              </div>
              <p
                style={{ color: preset.textMuted }}
                className="text-xs line-clamp-2 leading-relaxed"
              >
                {activeUser.city} · Pet Value:{' '}
                <strong title={formatFullCash(activeUser.petValue)}>
                  {formatShortCash(activeUser.petValue)}
                </strong>{' '}
                — {activeUser.bio}
              </p>
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {activeUser.interests.slice(0, 3).map((tag) => (
                  <span
                    key={tag}
                    style={{
                      backgroundColor: `${currentConfig.accentColor}22`,
                      color: preset.isDark ? '#ffffff' : preset.textPrimary,
                      borderColor: `${currentConfig.accentColor}66`,
                    }}
                    className="rounded-md border px-2 py-0.5 text-[10px] font-bold"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 8 Preset Profile Skins */}
      <div className="space-y-2.5">
        <p className="text-xs font-bold text-slate-800">
          Choose a Preset Skin (8 Themes)
        </p>
        <div className="grid gap-2.5 sm:grid-cols-2">
          {PROFILE_SKIN_PRESETS.map((item) => {
            const selected = item.id === currentConfig.presetId;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => selectPreset(item.id)}
                className={`flex items-center justify-between gap-3 rounded-xl border p-3 text-left transition-all cursor-pointer ${
                  selected
                    ? 'border-[#e11d48] bg-rose-50/40 ring-2 ring-rose-200'
                    : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex shrink-0 -space-x-1.5">
                    {item.previewSwatches.map((hex, i) => (
                      <span
                        key={`${item.id}-sw-${i}`}
                        style={{ backgroundColor: hex }}
                        className="h-6 w-6 rounded-full border border-black/15 shadow-2xs"
                      />
                    ))}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-slate-900">
                      {item.name}
                    </p>
                    <p className="truncate text-[10px] text-slate-500">
                      {item.tagline}
                    </p>
                  </div>
                </div>
                {selected && (
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#e11d48] text-white">
                    <Check className="h-3 w-3" />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Custom Background Pattern, Card Opacity & Accent Controls */}
      <div className="grid gap-5 border-t border-slate-100 pt-5 md:grid-cols-2">
        <div className="space-y-2.5">
          <p className="text-xs font-bold text-slate-800">
            Background Pattern / Gradient
          </p>
          <div className="flex flex-wrap gap-1.5">
            {PATTERN_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => updateField({ pattern: opt.id as ProfileBackgroundPattern })}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  currentConfig.pattern === opt.id
                    ? 'bg-slate-900 text-white'
                    : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="pt-3 space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="skin-opacity-slider" className="font-bold text-slate-800">
                Card Opacity
              </label>
              <span className="font-bold text-slate-600 tabular-nums">
                {currentConfig.cardOpacity}%
              </span>
            </div>
            <input
              id="skin-opacity-slider"
              type="range"
              min={65}
              max={100}
              step={1}
              value={currentConfig.cardOpacity}
              onChange={(e) => updateField({ cardOpacity: Number(e.target.value) })}
              className="w-full accent-[#e11d48] cursor-pointer"
            />
          </div>
        </div>

        <div className="space-y-2.5">
          <p className="text-xs font-bold text-slate-800">Accent Color</p>
          <div className="flex flex-wrap items-center gap-2">
            {ACCENT_SWATCHES.map((hex) => {
              const active = currentConfig.accentColor.toLowerCase() === hex.toLowerCase();
              return (
                <button
                  key={hex}
                  type="button"
                  onClick={() => updateField({ accentColor: hex })}
                  aria-label={`Select accent color ${hex}`}
                  style={{ backgroundColor: hex }}
                  className={`h-7 w-7 rounded-full border-2 transition-transform hover:scale-110 cursor-pointer ${
                    active ? 'border-slate-900 ring-2 ring-slate-300 scale-110' : 'border-white shadow-sm'
                  }`}
                />
              );
            })}

            <label
              title="Pick any custom accent color"
              className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
            >
              <input
                type="color"
                value={currentConfig.accentColor}
                onChange={(e) => updateField({ accentColor: e.target.value })}
                className="h-4 w-4 cursor-pointer rounded border-0 bg-transparent p-0"
              />
              <span>Custom</span>
            </label>
          </div>
        </div>
      </div>
    </div>
  );
}
