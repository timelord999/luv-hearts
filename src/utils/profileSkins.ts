import type { CSSProperties } from 'react';
import type { ProfileBackgroundPattern, ProfileSkinConfig, ProfileSkinId } from '../types';

export interface ProfileSkinPreset {
  id: ProfileSkinId;
  name: string;
  tagline: string;
  isDark: boolean;
  bgBase: string;
  bgSecondary: string;
  cardBgRgb: string;
  borderColor: string;
  textPrimary: string;
  textMuted: string;
  defaultAccent: string;
  defaultPattern: ProfileBackgroundPattern;
  previewSwatches: [string, string, string];
}

export const PROFILE_SKIN_PRESETS: ProfileSkinPreset[] = [
  {
    id: 'classic-rose',
    name: 'Classic Luv-Hearts Rose',
    tagline: 'Crisp white & vibrant rose pink',
    isDark: false,
    bgBase: '#fff1f2',
    bgSecondary: '#ffe4e6',
    cardBgRgb: '255, 255, 255',
    borderColor: '#fecdd3',
    textPrimary: '#0f172a',
    textMuted: '#475569',
    defaultAccent: '#e11d48',
    defaultPattern: 'gradient',
    previewSwatches: ['#ffffff', '#e11d48', '#ffe4e6'],
  },
  {
    id: 'tagged-retro',
    name: 'Tagged Classic Orange & Blue',
    tagline: 'Retro 2010s Tagged portal colors',
    isDark: false,
    bgBase: '#eff6ff',
    bgSecondary: '#ffedd5',
    cardBgRgb: '255, 255, 255',
    borderColor: '#bfdbfe',
    textPrimary: '#0f172a',
    textMuted: '#334155',
    defaultAccent: '#f97316',
    defaultPattern: 'grid',
    previewSwatches: ['#1d4ed8', '#f97316', '#ffffff'],
  },
  {
    id: 'midnight-vip',
    name: 'Midnight VIP Dark',
    tagline: 'Sleek dark mode with gold accents',
    isDark: true,
    bgBase: '#0b0f19',
    bgSecondary: '#1c1917',
    cardBgRgb: '17, 24, 39',
    borderColor: '#3f3f46',
    textPrimary: '#f8fafc',
    textMuted: '#cbd5e1',
    defaultAccent: '#eab308',
    defaultPattern: 'gradient',
    previewSwatches: ['#0b0f19', '#eab308', '#1f2937'],
  },
  {
    id: 'royal-diamond',
    name: 'Royal Diamond',
    tagline: 'Deep navy & icy cyan glow',
    isDark: true,
    bgBase: '#081b33',
    bgSecondary: '#0c4a6e',
    cardBgRgb: '15, 23, 42',
    borderColor: '#38bdf8',
    textPrimary: '#f0f9ff',
    textMuted: '#bae6fd',
    defaultAccent: '#22d3ee',
    defaultPattern: 'dots',
    previewSwatches: ['#081b33', '#22d3ee', '#0c4a6e'],
  },
  {
    id: 'neon-cyber',
    name: 'Neon Cyber',
    tagline: 'Charcoal & electric magenta/purple',
    isDark: true,
    bgBase: '#120a1f',
    bgSecondary: '#2e1065',
    cardBgRgb: '24, 16, 38',
    borderColor: '#a855f7',
    textPrimary: '#faf5ff',
    textMuted: '#e9d5ff',
    defaultAccent: '#ec4899',
    defaultPattern: 'diagonal',
    previewSwatches: ['#120a1f', '#ec4899', '#9333ea'],
  },
  {
    id: 'emerald-tycoon',
    name: 'Emerald Tycoon',
    tagline: 'Forest green & cash gold',
    isDark: true,
    bgBase: '#06261d',
    bgSecondary: '#065f46',
    cardBgRgb: '6, 44, 34',
    borderColor: '#34d399',
    textPrimary: '#ecfdf5',
    textMuted: '#a7f3d0',
    defaultAccent: '#fbbf24',
    defaultPattern: 'gradient',
    previewSwatches: ['#06261d', '#fbbf24', '#10b981'],
  },
  {
    id: 'sunset-peach',
    name: 'Sunset Peach',
    tagline: 'Warm coral & creamy sunlit tones',
    isDark: false,
    bgBase: '#fff7ed',
    bgSecondary: '#ffe4e6',
    cardBgRgb: '255, 255, 255',
    borderColor: '#fed7aa',
    textPrimary: '#431407',
    textMuted: '#7c2d12',
    defaultAccent: '#fb7185',
    defaultPattern: 'dots',
    previewSwatches: ['#fff7ed', '#fb7185', '#fdba74'],
  },
  {
    id: 'minimal-slate',
    name: 'Minimalist Slate',
    tagline: 'Clean monochrome gray aesthetic',
    isDark: false,
    bgBase: '#f1f5f9',
    bgSecondary: '#e2e8f0',
    cardBgRgb: '255, 255, 255',
    borderColor: '#cbd5e1',
    textPrimary: '#0f172a',
    textMuted: '#475569',
    defaultAccent: '#334155',
    defaultPattern: 'solid',
    previewSwatches: ['#f1f5f9', '#334155', '#cbd5e1'],
  },
];

export const ACCENT_SWATCHES: string[] = [
  '#e11d48',
  '#f97316',
  '#eab308',
  '#10b981',
  '#22d3ee',
  '#2563eb',
  '#9333ea',
  '#ec4899',
  '#334155',
];

export const PATTERN_OPTIONS: { id: ProfileBackgroundPattern; label: string }[] = [
  { id: 'solid', label: 'Solid' },
  { id: 'gradient', label: 'Gradient' },
  { id: 'dots', label: 'Polka Dots' },
  { id: 'grid', label: 'Retro Grid' },
  { id: 'diagonal', label: 'Stripes' },
];

export function getSkinPreset(id?: ProfileSkinId): ProfileSkinPreset {
  return PROFILE_SKIN_PRESETS.find((p) => p.id === id) ?? PROFILE_SKIN_PRESETS[0];
}

export function getUserSkinConfig(skin?: ProfileSkinConfig): ProfileSkinConfig {
  const preset = getSkinPreset(skin?.presetId);
  return {
    presetId: preset.id,
    pattern: skin?.pattern ?? preset.defaultPattern,
    cardOpacity:
      typeof skin?.cardOpacity === 'number'
        ? Math.min(100, Math.max(65, skin.cardOpacity))
        : 94,
    accentColor: skin?.accentColor || preset.defaultAccent,
  };
}

export function buildSkinStyles(rawSkin?: ProfileSkinConfig): {
  preset: ProfileSkinPreset;
  config: ProfileSkinConfig;
  wrapperStyle: CSSProperties;
  cardStyle: CSSProperties;
  accentBgStyle: CSSProperties;
  accentTextStyle: CSSProperties;
  accentBorderStyle: CSSProperties;
} {
  const config = getUserSkinConfig(rawSkin);
  const preset = getSkinPreset(config.presetId);
  const dotColor = preset.isDark ? 'rgba(255,255,255,0.09)' : 'rgba(15,23,42,0.08)';
  const stripeColor = preset.isDark ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.05)';

  let backgroundImage = 'none';
  let backgroundSize: string | undefined;

  if (config.pattern === 'gradient') {
    backgroundImage = `linear-gradient(135deg, ${preset.bgBase} 0%, ${preset.bgSecondary} 55%, ${config.accentColor}26 100%)`;
  } else if (config.pattern === 'dots') {
    backgroundImage = `radial-gradient(${dotColor} 1.5px, transparent 1.5px), linear-gradient(145deg, ${preset.bgBase}, ${preset.bgSecondary})`;
    backgroundSize = '18px 18px, 100% 100%';
  } else if (config.pattern === 'grid') {
    backgroundImage = `linear-gradient(${dotColor} 1px, transparent 1px), linear-gradient(90deg, ${dotColor} 1px, transparent 1px), linear-gradient(145deg, ${preset.bgBase}, ${preset.bgSecondary})`;
    backgroundSize = '24px 24px, 24px 24px, 100% 100%';
  } else if (config.pattern === 'diagonal') {
    backgroundImage = `repeating-linear-gradient(135deg, ${stripeColor} 0px, ${stripeColor} 10px, transparent 10px, transparent 22px), linear-gradient(135deg, ${preset.bgBase}, ${preset.bgSecondary})`;
  }

  const alpha = config.cardOpacity / 100;

  return {
    preset,
    config,
    wrapperStyle: {
      backgroundColor: preset.bgBase,
      backgroundImage,
      backgroundSize,
      color: preset.textPrimary,
    },
    cardStyle: {
      backgroundColor: `rgba(${preset.cardBgRgb}, ${alpha})`,
      borderColor: preset.borderColor,
      color: preset.textPrimary,
      backdropFilter: alpha < 0.98 ? 'blur(10px)' : undefined,
    },
    accentBgStyle: {
      backgroundColor: config.accentColor,
      color: '#ffffff',
    },
    accentTextStyle: {
      color: config.accentColor,
    },
    accentBorderStyle: {
      borderColor: config.accentColor,
    },
  };
}
