import { Check } from 'lucide-react';
import { ANIMATED_AVATAR_PRESETS, type AnimatedAvatarPreset } from '../utils/animatedPresets';

interface AnimatedGifPickerProps {
  selectedSrc?: string;
  onSelect: (preset: AnimatedAvatarPreset) => void;
  compact?: boolean;
}

export function AnimatedGifPicker({
  selectedSrc,
  onSelect,
  compact = false,
}: AnimatedGifPickerProps) {
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] font-bold text-slate-800">
          🎞️ Quick Animated GIF Avatars
        </p>
        <span className="text-[10px] font-medium text-slate-500">
          One click · Smooth looping
        </span>
      </div>

      <div className={`grid gap-2 ${compact ? 'grid-cols-3 sm:grid-cols-6' : 'grid-cols-3'}`}>
        {ANIMATED_AVATAR_PRESETS.map((preset) => {
          const isSelected = selectedSrc === preset.src;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => onSelect(preset)}
              title={`${preset.label} — ${preset.subtitle}`}
              className={`group relative flex flex-col items-center overflow-hidden rounded-lg border bg-white p-1 text-center transition-all cursor-pointer ${
                isSelected
                  ? 'border-[#e11d48] ring-2 ring-rose-100'
                  : 'border-slate-200 hover:border-rose-300 hover:shadow-xs'
              }`}
            >
              <div className="relative aspect-square w-full overflow-hidden rounded-md bg-slate-100">
                <img
                  src={preset.src}
                  alt={preset.label}
                  className="h-full w-full object-cover"
                />
                <span className="pointer-events-none absolute bottom-1 left-1 rounded bg-slate-950/75 px-1 py-0.5 text-[8px] font-extrabold leading-none tracking-wider text-white">
                  GIF
                </span>
                {isSelected && (
                  <span className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#e11d48] text-white shadow-xs">
                    <Check className="h-2.5 w-2.5" />
                  </span>
                )}
              </div>
              <span className="mt-1 w-full truncate text-[9px] font-bold text-slate-700 group-hover:text-[#e11d48]">
                {preset.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
