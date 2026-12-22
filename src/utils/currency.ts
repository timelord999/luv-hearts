import type { PetValueTierId, UserProfile } from '../types';

/**
 * Tagged Shorthand v2.0 Notation:
 * K (Thousand - 1e3)
 * M (Million - 1e6)
 * B (Billion - 1e9)
 * T (Trillion - 1e12)
 * Q (Quadrillion - 1e15 / 1e18)
 * S (Sextillion - 1e21)
 * N (Nonillion - 1e30)
 * U (Undecillion - 1e36)
 */
const SHORTHAND_SCALES: { threshold: number; divisor: number; suffix: string }[] = [
  { threshold: 1e36, divisor: 1e36, suffix: 'U' },
  { threshold: 1e30, divisor: 1e30, suffix: 'N' },
  { threshold: 1e21, divisor: 1e21, suffix: 'S' },
  { threshold: 1e15, divisor: 1e15, suffix: 'Q' },
  { threshold: 1e12, divisor: 1e12, suffix: 'T' },
  { threshold: 1e9, divisor: 1e9, suffix: 'B' },
  { threshold: 1e6, divisor: 1e6, suffix: 'M' },
  { threshold: 1e3, divisor: 1e3, suffix: 'K' },
];

export function formatShortNumber(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  const abs = Math.abs(safe);
  const sign = safe < 0 ? '-' : '';

  if (abs < 1000) {
    return `${sign}${Math.round(abs).toLocaleString('en-US')}`;
  }

  for (const scale of SHORTHAND_SCALES) {
    if (abs >= scale.threshold) {
      const scaled = abs / scale.divisor;
      let formatted: string;
      if (scaled >= 100) {
        formatted = scaled.toFixed(0);
      } else if (scaled >= 10) {
        formatted = scaled.toFixed(1).replace(/\.0$/, '');
      } else {
        formatted = scaled.toFixed(2).replace(/\.?0+$/, '');
      }
      return `${sign}${formatted}${scale.suffix}`;
    }
  }

  return `${sign}${Math.round(abs).toLocaleString('en-US')}`;
}

export function formatShortCash(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  if (safe < 0) return `-$${formatShortNumber(Math.abs(safe))}`;
  return `$${formatShortNumber(safe)}`;
}

export function formatFullCash(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  if (safe < 0) {
    return `-$${Math.round(Math.abs(safe)).toLocaleString('en-US')}`;
  }
  return `$${Math.round(safe).toLocaleString('en-US')}`;
}

export interface PetTierMeta {
  id: PetValueTierId;
  label: string;
  shortLabel: string;
  rangeLabel: string;
  emoji: string;
  min: number;
  max?: number;
  badgeClasses: string;
}

export const PET_VALUE_TIERS: PetTierMeta[] = [
  {
    id: 'starter',
    label: 'Starter / Free Agents',
    shortLabel: 'Starter',
    rangeLabel: '$500 – $10K',
    emoji: '🌱',
    min: 500,
    max: 10_000,
    badgeClasses: 'bg-slate-100 text-slate-700 ring-1 ring-slate-300/70',
  },
  {
    id: 'bronze',
    label: 'Bronze Tier',
    shortLabel: 'Bronze',
    rangeLabel: '$10K – $1M',
    emoji: '🥉',
    min: 10_000,
    max: 1_000_000,
    badgeClasses: 'bg-amber-100/90 text-amber-900 ring-1 ring-amber-400/50',
  },
  {
    id: 'silver',
    label: 'Silver Tier',
    shortLabel: 'Silver',
    rangeLabel: '$1M – $1B',
    emoji: '🥈',
    min: 1_000_000,
    max: 1_000_000_000,
    badgeClasses: 'bg-slate-200/90 text-slate-800 ring-1 ring-slate-400/60',
  },
  {
    id: 'gold',
    label: 'Gold Tier',
    shortLabel: 'Gold',
    rangeLabel: '$1B – $1T',
    emoji: '🥇',
    min: 1_000_000_000,
    max: 1_000_000_000_000,
    badgeClasses: 'bg-yellow-100 text-yellow-900 ring-1 ring-yellow-500/60',
  },
  {
    id: 'diamond',
    label: 'Diamond Tier',
    shortLabel: 'Diamond',
    rangeLabel: '$1T – $1Q',
    emoji: '💎',
    min: 1_000_000_000_000,
    max: 1_000_000_000_000_000,
    badgeClasses: 'bg-cyan-100 text-cyan-900 ring-1 ring-cyan-400/60',
  },
  {
    id: 'master',
    label: 'Master / VIP Tier',
    shortLabel: 'Master',
    rangeLabel: '$1Q+',
    emoji: '👑',
    min: 1_000_000_000_000_000,
    badgeClasses: 'bg-purple-950 text-amber-300 ring-1 ring-amber-400/60',
  },
];

export function getPetTierMeta(value: number): PetTierMeta {
  if (value >= 1e15) return PET_VALUE_TIERS[5];
  if (value >= 1e12) return PET_VALUE_TIERS[4];
  if (value >= 1e9) return PET_VALUE_TIERS[3];
  if (value >= 1e6) return PET_VALUE_TIERS[2];
  if (value >= 1e4) return PET_VALUE_TIERS[1];
  return PET_VALUE_TIERS[0];
}

export function getBuyAgainCost(petValue: number): number {
  return Math.max(1, Math.round(petValue * 0.1));
}

export function getUserAssetStats(user: UserProfile, allUsers: UserProfile[]) {
  const ownedPets = allUsers.filter((u) => u.ownerId === user.id);
  const ownedPurchaseTotal = ownedPets.reduce(
    (sum, pet) => sum + (pet.lastPurchasePrice ?? Math.round(pet.petValue / 1.1)),
    0
  );
  const ownedMarketValue = ownedPets.reduce((sum, pet) => sum + pet.petValue, 0);
  const totalAssets = user.petCash + ownedPurchaseTotal;
  const cashToAssetRatio =
    totalAssets > 0 ? Math.min(100, Math.round((user.petCash / totalAssets) * 100)) : 100;

  return {
    ownedPetsCount: ownedPets.length,
    ownedPurchaseTotal,
    ownedMarketValue,
    totalAssets,
    cashToAssetRatio,
  };
}
