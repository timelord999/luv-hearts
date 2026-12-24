import type { AppState, LeaderboardCategory, UserProfile } from '../types';

export interface CountryOption {
  code: string;
  name: string;
  flag: string;
}

export const COUNTRY_OPTIONS: CountryOption[] = [
  { code: 'GB', name: 'United Kingdom', flag: '🇬🇧' },
  { code: 'US', name: 'United States', flag: '🇺🇸' },
  { code: 'CA', name: 'Canada', flag: '🇨🇦' },
  { code: 'AU', name: 'Australia', flag: '🇦🇺' },
  { code: 'BR', name: 'Brazil', flag: '🇧🇷' },
  { code: 'IN', name: 'India', flag: '🇮🇳' },
  { code: 'DE', name: 'Germany', flag: '🇩🇪' },
  { code: 'FR', name: 'France', flag: '🇫🇷' },
  { code: 'ES', name: 'Spain', flag: '🇪🇸' },
  { code: 'IT', name: 'Italy', flag: '🇮🇹' },
  { code: 'JP', name: 'Japan', flag: '🇯🇵' },
  { code: 'MX', name: 'Mexico', flag: '🇲🇽' },
];

export function getCountryMeta(code?: string): CountryOption {
  const normalized = (code || 'GB').toUpperCase();
  const match = COUNTRY_OPTIONS.find((c) => c.code === normalized);
  if (match) return match;
  return {
    code: normalized,
    name: normalized,
    flag: codeToFlagEmoji(normalized),
  };
}

export function codeToFlagEmoji(code: string): string {
  const upper = code.trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(upper)) return '🌍';
  const offset = 127397;
  return String.fromCodePoint(upper.charCodeAt(0) + offset, upper.charCodeAt(1) + offset);
}

export interface LeaderboardEntry {
  rank: number;
  user: UserProfile;
  score: number;
  ownedPetsCount: number;
  ownedPetsValue: number;
  viewsCount: number;
  matchesCount: number;
  winksFlirtsCount: number;
}

export function computeLeaderboards(
  state: AppState,
  category: LeaderboardCategory,
  usersSubset?: UserProfile[]
): LeaderboardEntry[] {
  const users = usersSubset ?? state.users;

  const entries: LeaderboardEntry[] = users.map((user) => {
    const ownedPets = state.users.filter((u) => u.ownerId === user.id);
    const ownedPetsValue = ownedPets.reduce((sum, pet) => sum + pet.petValue, 0);
    const netWorth = user.petCash + ownedPetsValue;

    const viewsCount = state.visits.filter(
      (v) => v.targetId === user.id && v.visitorId !== user.id
    ).length;

    const matchesCount = state.matches.filter(
      (m) => m.userIds[0] === user.id || m.userIds[1] === user.id
    ).length;

    const winksFlirtsCount = state.messages.filter(
      (m) =>
        m.receiverId === user.id && (m.kind === 'wink' || m.kind === 'flirt')
    ).length;

    const popularityScore = viewsCount + matchesCount + winksFlirtsCount;

    const score =
      category === 'richest'
        ? netWorth
        : category === 'expensive'
        ? user.petValue
        : popularityScore;

    return {
      rank: 0,
      user,
      score,
      ownedPetsCount: ownedPets.length,
      ownedPetsValue,
      viewsCount,
      matchesCount,
      winksFlirtsCount,
    };
  });

  entries.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return b.user.petValue - a.user.petValue;
  });

  return entries.map((entry, idx) => ({ ...entry, rank: idx + 1 }));
}

export const TOP_RANK_LIMIT = 10000;
export const RANKINGS_PER_PAGE = 50;

export interface RankedPlayerRecord {
  userId: string;
  user: UserProfile;
  username: string;
  countryCode: string;
  cash: number;
  assetsValue: number;
  playerValue: number;
  ownedPetsCount: number;
  ownedPetsCash: number;
  cashToAssetsRatio: number; // 0..1+
  ownedCashToAssetsRatio: number; // 0..1+
  assetsToValueRatio: number; // 0..1+
  isAssetsEligible: boolean;
  isValueEligible: boolean;
  globalValueRank: number | null;
  countryValueRank: number | null;
  countryAssetsRank: number | null;
  valueIneligibleReasons: string[];
  assetsIneligibleReasons: string[];
}

/**
 * Mirrors the exact SQL `leaderboard_cache` eligibility & window-rank rules:
 * - Assets Eligibility:
 *     assets_value > 0 AND ((cash / assets_value) > 0.10 OR (owned_pets_cash / assets_value) > 0.15)
 * - Value Eligibility:
 *     player_value > 0 AND assets_value > 0
 *     AND (assets_value / player_value) >= 0.45
 *     AND (cash / assets_value) >= 0.10
 * - Rankings (capped at Top 10,000 when queried):
 *     global_value_rank   = ROW_NUMBER() OVER (PARTITION BY is_value_eligible ORDER BY player_value DESC)
 *     country_value_rank  = ROW_NUMBER() OVER (PARTITION BY country_code, is_value_eligible ORDER BY player_value DESC)
 *     country_assets_rank = ROW_NUMBER() OVER (PARTITION BY country_code, is_assets_eligible ORDER BY assets_value DESC)
 */
export function computeRankedPlayers(allUsers: UserProfile[]): RankedPlayerRecord[] {
  const base: RankedPlayerRecord[] = allUsers.map((user) => {
    const ownedPets = allUsers.filter((p) => p.ownerId === user.id);
    const ownedPetsPurchaseValue = ownedPets.reduce(
      (sum, pet) => sum + (pet.lastPurchasePrice ?? Math.round(pet.petValue / 1.1)),
      0
    );
    const ownedPetsCash = ownedPets.reduce((sum, pet) => sum + pet.petCash, 0);
    const cash = user.petCash;
    const assetsValue = cash + ownedPetsPurchaseValue;
    const playerValue = user.petValue;
    const countryCode = (user.countryCode || 'GB').toUpperCase();

    const cashToAssetsRatio = assetsValue > 0 ? cash / assetsValue : 0;
    const ownedCashToAssetsRatio = assetsValue > 0 ? ownedPetsCash / assetsValue : 0;
    const assetsToValueRatio = playerValue > 0 ? assetsValue / playerValue : 0;

    const isAssetsEligible =
      assetsValue > 0 && (cashToAssetsRatio > 0.1 || ownedCashToAssetsRatio > 0.15);

    const isValueEligible =
      playerValue > 0 &&
      assetsValue > 0 &&
      assetsToValueRatio >= 0.45 &&
      cashToAssetsRatio >= 0.1;

    const valueIneligibleReasons: string[] = [];
    if (playerValue <= 0) valueIneligibleReasons.push('Value must be above $0');
    if (assetsValue <= 0) valueIneligibleReasons.push('Assets must be above $0');
    if (playerValue > 0 && assetsToValueRatio < 0.45) {
      valueIneligibleReasons.push(
        `Assets are ${(assetsToValueRatio * 100).toFixed(1)}% of Value (need ≥ 45%)`
      );
    }
    if (assetsValue > 0 && cashToAssetsRatio < 0.1) {
      valueIneligibleReasons.push(
        `Cash is ${(cashToAssetsRatio * 100).toFixed(1)}% of Assets (need ≥ 10%)`
      );
    }

    const assetsIneligibleReasons: string[] = [];
    if (assetsValue <= 0) {
      assetsIneligibleReasons.push('Assets must be above $0');
    } else if (cashToAssetsRatio <= 0.1 && ownedCashToAssetsRatio <= 0.15) {
      assetsIneligibleReasons.push(
        `Need Cash > 10% of Assets (now ${(cashToAssetsRatio * 100).toFixed(1)}%) or Owned Pets Cash > 15% (now ${(ownedCashToAssetsRatio * 100).toFixed(1)}%)`
      );
    }

    return {
      userId: user.id,
      user,
      username: user.name,
      countryCode,
      cash,
      assetsValue,
      playerValue,
      ownedPetsCount: ownedPets.length,
      ownedPetsCash,
      cashToAssetsRatio,
      ownedCashToAssetsRatio,
      assetsToValueRatio,
      isAssetsEligible,
      isValueEligible,
      globalValueRank: null,
      countryValueRank: null,
      countryAssetsRank: null,
      valueIneligibleReasons,
      assetsIneligibleReasons,
    };
  });

  // Global Value Rank (only value-eligible users, ORDER BY player_value DESC)
  const globalValueEligible = base
    .filter((r) => r.isValueEligible)
    .sort((a, b) => {
      if (b.playerValue !== a.playerValue) return b.playerValue - a.playerValue;
      return b.assetsValue - a.assetsValue;
    });
  globalValueEligible.forEach((rec, idx) => {
    rec.globalValueRank = idx + 1;
  });

  // Country Value Rank (partitioned by country_code)
  const byCountryValue = new Map<string, RankedPlayerRecord[]>();
  for (const rec of globalValueEligible) {
    const arr = byCountryValue.get(rec.countryCode) ?? [];
    arr.push(rec);
    byCountryValue.set(rec.countryCode, arr);
  }
  byCountryValue.forEach((list) => {
    list.forEach((rec, idx) => {
      rec.countryValueRank = idx + 1;
    });
  });

  // Country Assets Rank (only assets-eligible users, partitioned by country_code)
  const byCountryAssets = new Map<string, RankedPlayerRecord[]>();
  const assetsEligible = base
    .filter((r) => r.isAssetsEligible)
    .sort((a, b) => {
      if (b.assetsValue !== a.assetsValue) return b.assetsValue - a.assetsValue;
      return b.cash - a.cash;
    });
  for (const rec of assetsEligible) {
    const arr = byCountryAssets.get(rec.countryCode) ?? [];
    arr.push(rec);
    byCountryAssets.set(rec.countryCode, arr);
  }
  byCountryAssets.forEach((list) => {
    list.forEach((rec, idx) => {
      rec.countryAssetsRank = idx + 1;
    });
  });

  return base;
}

export function getPlayerRanking(
  userId: string,
  allUsers: UserProfile[]
): RankedPlayerRecord | null {
  const ranked = computeRankedPlayers(allUsers);
  return ranked.find((r) => r.userId === userId) ?? null;
}

export function getAvailableCountryOptions(allUsers: UserProfile[]): CountryOption[] {
  const seen = new Set<string>(COUNTRY_OPTIONS.map((c) => c.code));
  const extra: CountryOption[] = [];
  for (const user of allUsers) {
    const code = (user.countryCode || 'GB').toUpperCase();
    if (!seen.has(code)) {
      seen.add(code);
      extra.push(getCountryMeta(code));
    }
  }
  return [...COUNTRY_OPTIONS, ...extra];
}
