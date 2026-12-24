import { useMemo, useState } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Info } from 'lucide-react';
import type { FriendRequest, UserProfile } from '../types';
import { formatShortCash, getBuyAgainCost } from '../utils/currency';
import {
  computeRankedPlayers,
  getAvailableCountryOptions,
  getCountryMeta,
  RANKINGS_PER_PAGE,
  TOP_RANK_LIMIT,
  type RankedPlayerRecord,
} from '../utils/leaderboards';
import { getFriendshipStatus, isUserVisiblyOnline } from '../utils/storage';
import { Avatar } from './Avatar';
import { CashDisplay } from './CashDisplay';
import { TierBadge } from './TierBadge';

interface TopRankingsWidgetProps {
  allUsers: UserProfile[];
  usersById: Record<string, UserProfile>;
  activeUser: UserProfile;
  friendRequests: FriendRequest[];
  onViewProfile: (userId: string) => void;
  onBuyPet: (userId: string) => void;
  onBuyAgainPet: (userId: string) => void;
}

type RankMetric = 'value' | 'assets';
type RankScope = 'global' | 'country' | 'friends';

export function TopRankingsWidget({
  allUsers,
  usersById,
  activeUser,
  friendRequests,
  onViewProfile,
  onBuyPet,
  onBuyAgainPet,
}: TopRankingsWidgetProps) {
  const [metric, setMetric] = useState<RankMetric>('value');
  const [scope, setScope] = useState<RankScope>('global');
  const [selectedCountry, setSelectedCountry] = useState<string>(
    (activeUser.countryCode || 'GB').toUpperCase()
  );
  const [page, setPage] = useState(1);
  const [showIneligible, setShowIneligible] = useState(false);

  const countryOptions = useMemo(() => getAvailableCountryOptions(allUsers), [allUsers]);
  const allRanked = useMemo(() => computeRankedPlayers(allUsers), [allUsers]);

  const friendIds = useMemo(() => {
    const ids = new Set<string>([activeUser.id]);
    for (const user of allUsers) {
      if (user.id === activeUser.id) continue;
      if (getFriendshipStatus(friendRequests, activeUser.id, user.id) === 'friends') {
        ids.add(user.id);
      }
    }
    return ids;
  }, [allUsers, friendRequests, activeUser.id]);

  const { eligibleRows, ineligibleRows } = useMemo(() => {
    const scopeFiltered =
      scope === 'country'
        ? allRanked.filter((r) => r.countryCode === selectedCountry)
        : scope === 'friends'
        ? allRanked.filter((r) => friendIds.has(r.userId))
        : allRanked;

    const isEligible = (r: RankedPlayerRecord): boolean => {
      if (metric === 'assets') {
        return r.isAssetsEligible && (r.countryAssetsRank ?? 0) <= TOP_RANK_LIMIT;
      }
      if (scope === 'global') {
        return (
          r.isValueEligible &&
          r.globalValueRank !== null &&
          r.globalValueRank <= TOP_RANK_LIMIT
        );
      }
      if (scope === 'country') {
        return (
          r.isValueEligible &&
          r.countryValueRank !== null &&
          r.countryValueRank <= TOP_RANK_LIMIT
        );
      }
      return r.isValueEligible;
    };

    const getSortValue = (r: RankedPlayerRecord): number =>
      metric === 'assets' ? r.assetsValue : r.playerValue;

    const eligible = scopeFiltered
      .filter(isEligible)
      .sort((a, b) => {
        const diff = getSortValue(b) - getSortValue(a);
        if (diff !== 0) return diff;
        return b.cash - a.cash;
      });

    const ineligible = scopeFiltered
      .filter((r) => !isEligible(r))
      .sort((a, b) => getSortValue(b) - getSortValue(a));

    return { eligibleRows: eligible, ineligibleRows: ineligible };
  }, [allRanked, scope, metric, selectedCountry, friendIds]);

  const totalPages = Math.max(
    1,
    Math.min(200, Math.ceil(eligibleRows.length / RANKINGS_PER_PAGE))
  );
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * RANKINGS_PER_PAGE;
  const pageRows = eligibleRows.slice(startIdx, startIdx + RANKINGS_PER_PAGE);
  const showingFrom = eligibleRows.length === 0 ? 0 : startIdx + 1;
  const showingTo = Math.min(startIdx + pageRows.length, eligibleRows.length);
  const selectedCountryMeta = getCountryMeta(selectedCountry);

  return (
    <div className="overflow-hidden rounded-[3px] border border-[#d4d4d4] bg-white text-[12px] text-[#333333]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#d4d4d4] bg-gradient-to-b from-[#f9f9f9] to-[#ececec] px-2.5 py-1.5">
        <span className="text-[12px] font-bold text-[#222222]">
          Top 10,000 Leaderboards
        </span>
        <span className="text-[11px] font-normal text-[#777777]">
          Liquidity-verified · Updates live
        </span>
      </div>

      {/* Tagged Filter Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#dcdcdc] bg-[#f7f7f7] px-2.5 py-2">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => {
              setMetric('value');
              setPage(1);
            }}
            className={`rounded-[2px] border px-2.5 py-1 text-[11px] font-bold cursor-pointer ${
              metric === 'value'
                ? 'border-[#d62d66] bg-[#ff4d88] text-white'
                : 'border-[#c4c4c4] bg-white text-[#444444] hover:bg-slate-50'
            }`}
          >
            By Value
          </button>
          <button
            type="button"
            onClick={() => {
              setMetric('assets');
              setPage(1);
            }}
            className={`rounded-[2px] border px-2.5 py-1 text-[11px] font-bold cursor-pointer ${
              metric === 'assets'
                ? 'border-[#d62d66] bg-[#ff4d88] text-white'
                : 'border-[#c4c4c4] bg-white text-[#444444] hover:bg-slate-50'
            }`}
          >
            By Assets
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            onClick={() => {
              setScope('global');
              setPage(1);
            }}
            className={`rounded-[2px] border px-2.5 py-1 text-[11px] font-bold cursor-pointer ${
              scope === 'global'
                ? 'border-[#d62d66] bg-[#ff4d88] text-white'
                : 'border-[#c4c4c4] bg-white text-[#444444] hover:bg-slate-50'
            }`}
          >
            Global
          </button>
          <button
            type="button"
            onClick={() => {
              setScope('country');
              setPage(1);
            }}
            className={`rounded-[2px] border px-2.5 py-1 text-[11px] font-bold cursor-pointer ${
              scope === 'country'
                ? 'border-[#d62d66] bg-[#ff4d88] text-white'
                : 'border-[#c4c4c4] bg-white text-[#444444] hover:bg-slate-50'
            }`}
          >
            Country
          </button>
          <button
            type="button"
            onClick={() => {
              setScope('friends');
              setPage(1);
            }}
            className={`rounded-[2px] border px-2.5 py-1 text-[11px] font-bold cursor-pointer ${
              scope === 'friends'
                ? 'border-[#d62d66] bg-[#ff4d88] text-white'
                : 'border-[#c4c4c4] bg-white text-[#444444] hover:bg-slate-50'
            }`}
          >
            Friends
          </button>

          {scope === 'country' && (
            <select
              aria-label="Select country leaderboard"
              value={selectedCountry}
              onChange={(e) => {
                setSelectedCountry(e.target.value);
                setPage(1);
              }}
              className="ml-1 rounded-[2px] border border-[#bbbbbb] bg-white px-1.5 py-1 text-[11px] text-[#333333] focus:border-[#ff4d88] focus:outline-none"
            >
              {countryOptions.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.flag} {c.name}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Compact Tagged Data Table */}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-[12px]">
          <thead>
            <tr className="border-b border-[#cccccc] bg-[#f0f0f0] text-[11px] font-bold text-[#555555]">
              <th className="w-[52px] px-2.5 py-1.5">Rank</th>
              <th className="px-2.5 py-1.5">Member</th>
              <th className="px-2.5 py-1.5 text-right">
                {metric === 'assets' ? 'Assets / Value' : 'Value / Assets'}
              </th>
              <th className="w-[88px] px-2.5 py-1.5 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#eeeeee]">
            {pageRows.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-[11px] text-[#666666]">
                  {scope === 'country'
                    ? `No liquidity-eligible players ranked in ${selectedCountryMeta.flag} ${selectedCountryMeta.name} yet.`
                    : scope === 'friends'
                    ? 'None of your accepted friends currently qualify for this board.'
                    : 'No players currently meet the liquidity threshold for this board.'}
                </td>
              </tr>
            ) : (
              pageRows.map((rec, idx) => {
                const displayRank = startIdx + idx + 1;
                const country = getCountryMeta(rec.countryCode);
                const owner = rec.user.ownerId ? usersById[rec.user.ownerId] : null;
                const isSelf = rec.userId === activeUser.id;
                const isMine = rec.user.ownerId === activeUser.id;
                const buyCost = isMine
                  ? getBuyAgainCost(rec.playerValue)
                  : rec.playerValue;

                return (
                  <tr
                    key={rec.userId}
                    className={`transition-colors hover:bg-[#fff8fb] ${
                      isSelf ? 'bg-[#fff5f9]' : ''
                    }`}
                  >
                    <td className="px-2.5 py-2 align-middle font-bold text-[#111111] tabular-nums whitespace-nowrap">
                      #{displayRank.toLocaleString()}
                    </td>
                    <td className="px-2.5 py-2 align-middle">
                      <div className="flex items-center gap-2 min-w-[140px]">
                        <button
                          type="button"
                          onClick={() => onViewProfile(rec.userId)}
                          className="shrink-0 cursor-pointer"
                        >
                          <Avatar
                            src={rec.user.avatar}
                            name={rec.username}
                            className="h-9 w-9 rounded-none border border-[#cccccc]"
                            online={isUserVisiblyOnline(rec.user)}
                            showGifBadge
                          />
                        </button>
                        <div className="min-w-0 leading-tight">
                          <div className="flex flex-wrap items-center gap-1">
                            <span
                              aria-hidden="true"
                              title={country.name}
                              className="text-[12px] leading-none"
                            >
                              {country.flag}
                            </span>
                            <button
                              type="button"
                              onClick={() => onViewProfile(rec.userId)}
                              className="truncate font-bold text-[#0066cc] hover:underline cursor-pointer"
                            >
                              {rec.username}
                              {isSelf ? ' (You)' : ''}
                            </button>
                            <TierBadge value={rec.playerValue} compact />
                          </div>
                          <p className="mt-0.5 text-[11px] text-[#777777]">
                            Owner:{' '}
                            {isMine ? (
                              <span className="font-semibold text-[#2a8a00]">You</span>
                            ) : owner ? (
                              <button
                                type="button"
                                onClick={() => onViewProfile(owner.id)}
                                className="text-[#0066cc] hover:underline cursor-pointer"
                              >
                                {owner.name}
                              </button>
                            ) : (
                              <span className="text-[#2a8a00]">Free Agent</span>
                            )}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-2.5 py-2 align-middle text-right whitespace-nowrap">
                      {metric === 'assets' ? (
                        <>
                          <p className="font-bold text-[#111111]">
                            <CashDisplay value={rec.assetsValue} />
                          </p>
                          <p className="text-[11px] text-[#666666]">
                            Value: <CashDisplay value={rec.playerValue} />
                          </p>
                        </>
                      ) : (
                        <>
                          <p className="font-bold text-[#111111]">
                            <CashDisplay value={rec.playerValue} />
                          </p>
                          <p className="text-[11px] text-[#666666]">
                            Assets: <CashDisplay value={rec.assetsValue} />
                          </p>
                        </>
                      )}
                    </td>
                    <td className="px-2.5 py-2 align-middle text-right whitespace-nowrap">
                      {isSelf ? (
                        <span className="text-[11px] text-[#999999]">You</span>
                      ) : isMine ? (
                        <button
                          type="button"
                          onClick={() => onBuyAgainPet(rec.userId)}
                          title={`Buy Again (+10%): ${formatShortCash(buyCost)}`}
                          className="rounded-[2px] border border-[#d9a300] bg-gradient-to-b from-[#ffda44] to-[#f2b705] px-2 py-1 text-[11px] font-bold text-[#222222] hover:from-[#f2b705] hover:to-[#e0a800] cursor-pointer"
                        >
                          Buy Again
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onBuyPet(rec.userId)}
                          title={`Buy ${rec.username} for ${formatShortCash(buyCost)}`}
                          className="rounded-[2px] border border-[#cc6600] bg-gradient-to-b from-[#ff9900] to-[#e67300] px-2.5 py-1 text-[11px] font-bold text-white hover:from-[#e67300] hover:to-[#cc6600] cursor-pointer"
                        >
                          Buy
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#dddddd] bg-[#f9f9f9] px-2.5 py-2">
        <button
          type="button"
          onClick={() => setPage((p) => Math.max(1, p - 1))}
          disabled={safePage <= 1}
          className={`inline-flex items-center gap-0.5 rounded-[2px] border px-2 py-1 text-[11px] font-bold ${
            safePage <= 1
              ? 'border-[#dcdcdc] bg-[#f2f2f2] text-[#aaaaaa] cursor-not-allowed'
              : 'border-[#c4c4c4] bg-white text-[#444444] hover:bg-slate-50 cursor-pointer'
          }`}
        >
          <ChevronLeft className="h-3 w-3" />
          Prev 50
        </button>

        <span className="text-[11px] text-[#555555] tabular-nums">
          Showing <strong>{showingFrom.toLocaleString()} - {showingTo.toLocaleString()}</strong>{' '}
          of <strong>{eligibleRows.length.toLocaleString()}</strong>
        </span>

        <button
          type="button"
          onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          disabled={safePage >= totalPages}
          className={`inline-flex items-center gap-0.5 rounded-[2px] border px-2 py-1 text-[11px] font-bold ${
            safePage >= totalPages
              ? 'border-[#dcdcdc] bg-[#f2f2f2] text-[#aaaaaa] cursor-not-allowed'
              : 'border-[#c4c4c4] bg-white text-[#444444] hover:bg-slate-50 cursor-pointer'
          }`}
        >
          Next 50
          <ChevronRight className="h-3 w-3" />
        </button>
      </div>

      {/* Expandable Unranked (Low Liquidity) Drawer */}
      {ineligibleRows.length > 0 && (
        <div className="border-t border-[#dddddd] bg-white">
          <button
            type="button"
            onClick={() => setShowIneligible((prev) => !prev)}
            className="flex w-full items-center justify-between px-2.5 py-2 text-left text-[11px] font-bold text-[#666666] hover:bg-[#fafafa] cursor-pointer"
          >
            <span className="inline-flex items-center gap-1.5">
              <Info className="h-3.5 w-3.5 text-[#999999]" />
              🏳️ Unranked / Low Liquidity ({ineligibleRows.length})
            </span>
            {showIneligible ? (
              <ChevronUp className="h-3.5 w-3.5 text-[#888888]" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5 text-[#888888]" />
            )}
          </button>

          {showIneligible && (
            <div className="divide-y divide-[#eeeeee] border-t border-[#eeeeee] px-2.5">
              {ineligibleRows.map((rec) => {
                const country = getCountryMeta(rec.countryCode);
                const reasons =
                  metric === 'assets'
                    ? rec.assetsIneligibleReasons
                    : rec.valueIneligibleReasons;

                return (
                  <div
                    key={rec.userId}
                    className="flex flex-col gap-1 py-2 text-[11px] sm:flex-row sm:items-center sm:justify-between"
                  >
                    <button
                      type="button"
                      onClick={() => onViewProfile(rec.userId)}
                      className="flex items-center gap-1.5 text-left cursor-pointer"
                    >
                      <span aria-hidden="true">{country.flag}</span>
                      <span className="font-bold text-[#0066cc] hover:underline">
                        {rec.username}
                      </span>
                      <span className="text-[#888888]">
                        (<CashDisplay value={rec.playerValue} /> /{' '}
                        <CashDisplay value={rec.assetsValue} />)
                      </span>
                    </button>
                    <span className="text-[#777777]">{reasons.join(' · ')}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
