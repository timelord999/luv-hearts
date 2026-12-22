import type { AchievementProgress } from '../types';

interface BadgeStripProps {
  achievements: AchievementProgress[];
  compact?: boolean;
  label?: string;
}

export function BadgeStrip({ achievements, compact = false, label }: BadgeStripProps) {
  const unlockedCount = achievements.filter((a) => a.unlocked).length;

  return (
    <div className="space-y-1.5">
      {label && (
        <div className="flex items-center justify-between text-[11px]">
          <span className="font-bold text-slate-600">{label}</span>
          <span className="text-slate-400 tabular-nums">
            {unlockedCount}/{achievements.length} unlocked
          </span>
        </div>
      )}
      <div className={`flex flex-wrap items-center ${compact ? 'gap-1' : 'gap-2'}`}>
        {achievements.map((badge) => (
          <div key={badge.id} className="group/badge relative">
            <span
              tabIndex={0}
              aria-label={`${badge.name}: ${
                badge.unlocked ? 'Unlocked' : `Locked — ${badge.howToUnlock}`
              }`}
              title={`${badge.name} — ${
                badge.unlocked ? `Unlocked! ${badge.description}` : badge.howToUnlock
              }`}
              className={`inline-flex items-center justify-center rounded-lg border transition-transform hover:scale-105 cursor-default select-none ${
                compact
                  ? 'h-6 w-6 text-xs'
                  : 'gap-1.5 px-2.5 py-1.5 text-xs font-semibold'
              } ${
                badge.unlocked
                  ? 'border-amber-200 bg-gradient-to-br from-amber-50 to-rose-50 text-slate-900 shadow-2xs'
                  : 'border-slate-200 bg-slate-100 text-slate-400 opacity-45 grayscale'
              }`}
            >
              <span aria-hidden="true">{badge.emoji}</span>
              {!compact && <span>{badge.name}</span>}
            </span>

            {/* Styled hover tooltip */}
            <div
              role="tooltip"
              className="pointer-events-none invisible absolute bottom-full left-1/2 z-30 mb-1.5 w-48 -translate-x-1/2 rounded-lg bg-slate-900 px-2.5 py-2 text-[11px] leading-snug text-white opacity-0 shadow-lg transition-opacity group-hover/badge:visible group-hover/badge:opacity-100 group-focus-within/badge:visible group-focus-within/badge:opacity-100"
            >
              <p className="font-bold">
                {badge.emoji} {badge.name}
              </p>
              <p className="mt-0.5 text-slate-300">
                {badge.unlocked
                  ? `Unlocked · ${badge.description}`
                  : badge.howToUnlock}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
