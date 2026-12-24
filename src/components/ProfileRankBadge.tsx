import type { RankedPlayerRecord } from '../utils/leaderboards';
import { getCountryMeta, TOP_RANK_LIMIT } from '../utils/leaderboards';

interface ProfileRankBadgeProps {
  ranking: RankedPlayerRecord | null;
  compact?: boolean;
  isDarkSkin?: boolean;
}

/**
 * Renders the Tagged-style country flag + rank badge for user profiles and Pets Stats headers:
 * - Eligible for Value rank: 🇬🇧 #1 in GB (Global: #1)
 * - Eligible for Assets rank only: 🇬🇧 Assets #2 in GB (Value Unranked)
 * - Ineligible for both: 🏳️ Unranked (Low Liquidity)
 */
export function ProfileRankBadge({
  ranking,
  compact = false,
  isDarkSkin = false,
}: ProfileRankBadgeProps) {
  if (!ranking) return null;

  const country = getCountryMeta(ranking.countryCode);

  if (!ranking.isValueEligible && !ranking.isAssetsEligible) {
    const tooltip = [
      'Unranked (Low Liquidity).',
      ...ranking.valueIneligibleReasons.map((r) => `• Value: ${r}`),
      ...ranking.assetsIneligibleReasons.map((r) => `• Assets: ${r}`),
    ].join('\n');

    return (
      <span
        title={tooltip}
        className={`inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-0.5 font-semibold ${
          compact ? 'text-[10px]' : 'text-[11px]'
        } ${
          isDarkSkin
            ? 'bg-white/10 text-slate-300'
            : 'border border-slate-200 bg-slate-100 text-slate-500'
        }`}
      >
        <span aria-hidden="true">🏳️</span>
        <span>Unranked (Low Liquidity)</span>
      </span>
    );
  }

  if (!ranking.isValueEligible && ranking.isAssetsEligible && ranking.countryAssetsRank !== null) {
    const tooltip = [
      `Assets Rank: #${ranking.countryAssetsRank.toLocaleString()} in ${country.name}`,
      'Value Rank: Unranked (Low Liquidity)',
      ...ranking.valueIneligibleReasons.map((r) => `• ${r}`),
    ].join('\n');

    return (
      <span
        title={tooltip}
        className={`inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-0.5 font-bold ${
          compact ? 'text-[10px]' : 'text-[11px]'
        } ${
          isDarkSkin
            ? 'bg-sky-500/20 text-sky-200'
            : 'border border-blue-200 bg-blue-50 text-[#2563eb]'
        }`}
      >
        <span aria-hidden="true">{country.flag}</span>
        <span className="tabular-nums">
          Assets #{ranking.countryAssetsRank.toLocaleString()} in {country.code}
        </span>
      </span>
    );
  }

  const globalLabel =
    ranking.globalValueRank !== null && ranking.globalValueRank <= TOP_RANK_LIMIT
      ? `#${ranking.globalValueRank.toLocaleString()}`
      : '10,000+';
  const countryRankLabel =
    ranking.countryValueRank !== null ? `#${ranking.countryValueRank.toLocaleString()}` : '—';

  const tooltip = [
    `${country.flag} ${country.name}`,
    `Value Rank: ${countryRankLabel} in ${country.code} (Global: ${globalLabel})`,
    ranking.countryAssetsRank !== null
      ? `Assets Rank: #${ranking.countryAssetsRank.toLocaleString()} in ${country.code}`
      : `Assets Rank: Unranked`,
    `Assets/Value: ${(ranking.assetsToValueRatio * 100).toFixed(1)}% · Cash/Assets: ${(ranking.cashToAssetsRatio * 100).toFixed(1)}%`,
  ].join('\n');

  return (
    <span
      title={tooltip}
      className={`inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-0.5 font-bold ${
        compact ? 'text-[10px]' : 'text-[11px]'
      } ${
        isDarkSkin
          ? 'bg-rose-500/25 text-rose-100 ring-1 ring-rose-300/30'
          : 'border border-rose-200 bg-rose-50 text-[#9d174d]'
      }`}
    >
      <span aria-hidden="true">{country.flag}</span>
      <span className="tabular-nums">
        <strong>{countryRankLabel}</strong> in {country.code}
      </span>
      <span className={isDarkSkin ? 'text-rose-200/80 tabular-nums' : 'text-rose-700/80 tabular-nums'}>
        (Global: {globalLabel})
      </span>
    </span>
  );
}
