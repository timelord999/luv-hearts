import { getPetTierMeta } from '../utils/currency';

interface TierBadgeProps {
  value: number;
  compact?: boolean;
  className?: string;
}

export function TierBadge({ value, compact = false, className = '' }: TierBadgeProps) {
  const tier = getPetTierMeta(value);

  return (
    <span
      title={`${tier.label} (${tier.rangeLabel})`}
      className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md font-bold ${
        compact ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-0.5 text-[11px]'
      } ${tier.badgeClasses} ${className}`}
    >
      <span aria-hidden="true" className="leading-none">
        {tier.emoji}
      </span>
      <span>{tier.shortLabel}</span>
    </span>
  );
}
