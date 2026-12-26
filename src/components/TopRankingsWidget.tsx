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
  dark?: boolean;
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
  dark = false,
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

  const activeFilterBtn = dark
    ? 'border-[#22c55e] bg-[#22c55e] text-[#052e16]'
    : 'border-[#e11d48] bg-[#e11d48] text-white';
  const inactiveFilterBtn = dark
    ? 'border-[#2a2d34] bg-[#121316] text-[#94a3b8] hover:bg-[#25282e] hover:text-[#f1f5f9]'
    : 'border-slate-200 bg-white text-slate-700 hover:bg-[#fff1f2] hover:text-[#be123c]';

  return (
    <div
      className={`overflow-hidden rounded-lg border text-xs ${
        dark
          ? 'border-[#2a2d34] bg-[#1c1e22] text-[#f1f5f9]'
          : 'border-[#e2e8f0] bg-white text-[#0f172a] shadow-2xs rounded-xl'
      }`}
    >
      <div
        className={`flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3 ${
          dark
            ? 'border-[#2a2d34] bg-[#1c1e22]'
            : 'border-[#e2e8f0] bg-white'
        }`}
      >
        <span
          className={`font-display text-sm font-bold ${
            dark ? 'text-[#f1f5f9]' : 'text-[#0f172a]'
          }`}
        >
          Top 10,000 Leaderboards
        </span>
        <span
          className={`text-[11px] font-medium ${
            dark ? 'text-[#94a3b8]' : 'text-slate-500'
          }`}
        >
          Liquidity-verified · Updates live
        </span>
      </div>

      {/* Filter Controls */}
      <div
        className={`flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2.5 ${
          dark
            ? 'border-[#2a2d34] bg-[#17191d]'
            : 'border-[#e2e8f0] bg-[#f8fafc]'
        }`}
      >
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setMetric('value');
              setPage(1);
            }}
            className={`rounded-md border px-3 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer ${
              metric === 'value' ? activeFilterBtn : inactiveFilterBtn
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
            className={`rounded-md border px-3 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer ${
              metric === 'assets' ? activeFilterBtn : inactiveFilterBtn
            }`}
          >
            By Assets
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setScope('global');
              setPage(1);
            }}
            className={`rounded-md border px-3 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer ${
              scope === 'global' ? activeFilterBtn : inactiveFilterBtn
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
            className={`rounded-md border px-3 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer ${
              scope === 'country' ? activeFilterBtn : inactiveFilterBtn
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
            className={`rounded-md border px-3 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer ${
              scope === 'friends' ? activeFilterBtn : inactiveFilterBtn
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
              className={`ml-1 rounded-md border px-2 py-1.5 text-[11px] font-medium focus:outline-none ${
                dark
                  ? 'border-[#2a2d34] bg-[#121316] text-[#f1f5f9] focus:border-[#22c55e]'
                  : 'border-slate-200 bg-white text-slate-800 focus:border-[#e11d48]'
              }`}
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

      {/* Data Table */}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr
              className={`border-b text-[11px] font-semibold ${
                dark
                  ? 'border-[#2a2d34] bg-[#17191d] text-[#94a3b8]'
                  : 'border-slate-200 bg-slate-50 text-slate-500'
              }`}
            >
              <th className="w-[60px] px-4 py-2">Rank</th>
              <th className="px-4 py-2">Member</th>
              <th className="px-4 py-2 text-right">
                {metric === 'assets' ? 'Assets / Value' : 'Value / Assets'}
              </th>
              <th className="w-[104px] px-4 py-2 text-right">Action</th>
            </tr>
          </thead>
          <tbody className={dark ? 'divide-y divide-[#2a2d34]' : 'divide-y divide-slate-100'}>
            {pageRows.length === 0 ? (
              <tr>
                <td
                  colSpan={4}
                  className={`px-4 py-10 text-center text-xs ${
                    dark ? 'text-[#94a3b8]' : 'text-slate-500'
                  }`}
                >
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
                    className={`transition-colors ${
                      dark
                        ? isSelf
                          ? 'bg-[#25282e]'
                          : 'hover:bg-[#25282e]/70'
                        : isSelf
                        ? 'bg-[#fff1f2]'
                        : 'hover:bg-[#fff1f2]/60'
                    }`}
                  >
                    <td
                      className={`px-4 py-2.5 align-middle font-bold tabular-nums whitespace-nowrap ${
                        dark ? 'text-[#fbbf24]' : 'text-[#d97706]'
                      }`}
                    >
                      #{displayRank.toLocaleString()}
                    </td>
                    <td className="px-4 py-2.5 align-middle">
                      <div className="flex items-center gap-2.5 min-w-[150px]">
                        <button
                          type="button"
                          onClick={() => onViewProfile(rec.userId)}
                          className="shrink-0 cursor-pointer"
                        >
                          <Avatar
                            src={rec.user.avatar}
                            name={rec.username}
                            className={`h-9 w-9 rounded-md border ${
                              dark ? 'border-[#2a2d34]' : 'border-slate-200'
                            }`}
                            online={isUserVisiblyOnline(rec.user)}
                            showGifBadge
                          />
                        </button>
                        <div className="min-w-0 leading-tight">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              aria-hidden="true"
                              title={country.name}
                              className="text-xs leading-none"
                            >
                              {country.flag}
                            </span>
                            <button
                              type="button"
                              onClick={() => onViewProfile(rec.userId)}
                              className={`truncate font-semibold cursor-pointer ${
                                dark
                                  ? 'text-[#60a5fa] hover:underline'
                                  : 'text-slate-900 hover:text-[#e11d48]'
                              }`}
                            >
                              {rec.username}
                              {isSelf ? ' (You)' : ''}
                            </button>
                            <TierBadge value={rec.playerValue} compact />
                          </div>
                          <p
                            className={`mt-0.5 text-[11px] ${
                              dark ? 'text-[#94a3b8]' : 'text-slate-500'
                            }`}
                          >
                            Owner:{' '}
                            {isMine ? (
                              <span className={dark ? 'font-semibold text-[#22c55e]' : 'font-semibold text-emerald-700'}>
                                You
                              </span>
                            ) : owner ? (
                              <button
                                type="button"
                                onClick={() => onViewProfile(owner.id)}
                                className={`font-medium hover:underline cursor-pointer ${
                                  dark ? 'text-[#60a5fa]' : 'text-slate-700 hover:text-[#e11d48]'
                                }`}
                              >
                                {owner.name}
                              </button>
                            ) : (
                              <span className={dark ? 'font-medium text-[#22c55e]' : 'font-medium text-emerald-700'}>
                                Free Agent
                              </span>
                            )}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-2.5 align-middle text-right whitespace-nowrap">
                      {metric === 'assets' ? (
                        <>
                          <p
                            className={`font-bold tabular-nums ${
                              dark ? 'text-[#fbbf24]' : 'text-[#d97706]'
                            }`}
                          >
                            <CashDisplay value={rec.assetsValue} />
                          </p>
                          <p
                            className={`text-[11px] tabular-nums ${
                              dark ? 'text-[#94a3b8]' : 'text-slate-500'
                            }`}
                          >
                            Value: <CashDisplay value={rec.playerValue} />
                          </p>
                        </>
                      ) : (
                        <>
                          <p
                            className={`font-bold tabular-nums ${
                              dark ? 'text-[#fbbf24]' : 'text-[#d97706]'
                            }`}
                          >
                            <CashDisplay value={rec.playerValue} />
                          </p>
                          <p
                            className={`text-[11px] tabular-nums ${
                              dark ? 'text-[#94a3b8]' : 'text-slate-500'
                            }`}
                          >
                            Assets: <CashDisplay value={rec.assetsValue} />
                          </p>
                        </>
                      )}
                    </td>
                    <td className="px-4 py-2.5 align-middle text-right whitespace-nowrap">
                      {isSelf ? (
                        <span className={`text-[11px] font-medium ${dark ? 'text-[#94a3b8]' : 'text-slate-400'}`}>
                          You
                        </span>
                      ) : isMine ? (
                        <button
                          type="button"
                          onClick={() => onBuyAgainPet(rec.userId)}
                          title={`Buy Again (+10%): ${formatShortCash(buyCost)}`}
                          className={`rounded-md px-2.5 py-1.5 text-[11px] font-bold cursor-pointer ${
                            dark
                              ? 'bg-[#3b82f6] text-white hover:bg-[#2563eb]'
                              : 'border border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100'
                          }`}
                        >
                          Buy Again
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onBuyPet(rec.userId)}
                          title={`Buy ${rec.username} for ${formatShortCash(buyCost)}`}
                          className={`rounded-md px-3 py-1.5 text-[11px] font-bold text-white cursor-pointer ${
                            dark
                              ? 'bg-[#22c55e] hover:bg-[#16a34a]'
                              : 'bg-[#e11d48] hover:bg-[#be123c]'
                          }`}
                        >
                          Buy Now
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
      <div
        className={`flex flex-wrap items-center justify-between gap-2 border-t px-4 py-2.5 ${
          dark
            ? 'border-[#2a2d34] bg-[#17191d]'
            : 'border-slate-200 bg-slate-50/70'
        }`}
      >
        <button
          type="button"
          onClick={() => setPage((p) => Math.max(1, p - 1))}
          disabled={safePage <= 1}
          className={`inline-flex items-center gap-0.5 rounded-md border px-2.5 py-1.5 text-[11px] font-semibold ${
            safePage <= 1
              ? dark
                ? 'border-[#2a2d34] bg-[#121316] text-[#475569] cursor-not-allowed'
                : 'border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed'
              : dark
              ? 'border-[#2a2d34] bg-[#1c1e22] text-[#f1f5f9] hover:bg-[#25282e] cursor-pointer'
              : 'border-slate-200 bg-white text-slate-700 hover:bg-[#fff1f2] hover:text-[#be123c] cursor-pointer'
          }`}
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          Prev 50
        </button>

        <span className={`text-[11px] tabular-nums ${dark ? 'text-[#94a3b8]' : 'text-slate-600'}`}>
          Showing <strong className={dark ? 'text-[#f1f5f9]' : ''}>{showingFrom.toLocaleString()} - {showingTo.toLocaleString()}</strong>{' '}
          of <strong className={dark ? 'text-[#f1f5f9]' : ''}>{eligibleRows.length.toLocaleString()}</strong>
        </span>

        <button
          type="button"
          onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          disabled={safePage >= totalPages}
          className={`inline-flex items-center gap-0.5 rounded-md border px-2.5 py-1.5 text-[11px] font-semibold ${
            safePage >= totalPages
              ? dark
                ? 'border-[#2a2d34] bg-[#121316] text-[#475569] cursor-not-allowed'
                : 'border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed'
              : dark
              ? 'border-[#2a2d34] bg-[#1c1e22] text-[#f1f5f9] hover:bg-[#25282e] cursor-pointer'
              : 'border-slate-200 bg-white text-slate-700 hover:bg-[#fff1f2] hover:text-[#be123c] cursor-pointer'
          }`}
        >
          Next 50
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Expandable Unranked (Low Liquidity) Drawer */}
      {ineligibleRows.length > 0 && (
        <div className={`border-t ${dark ? 'border-[#2a2d34] bg-[#1c1e22]' : 'border-slate-200 bg-white'}`}>
          <button
            type="button"
            onClick={() => setShowIneligible((prev) => !prev)}
            className={`flex w-full items-center justify-between px-4 py-2.5 text-left text-[11px] font-semibold cursor-pointer ${
              dark
                ? 'text-[#94a3b8] hover:bg-[#25282e]'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <span className="inline-flex items-center gap-1.5">
              <Info className={`h-3.5 w-3.5 ${dark ? 'text-[#94a3b8]' : 'text-slate-400'}`} />
              Unranked / Low Liquidity ({ineligibleRows.length})
            </span>
            {showIneligible ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
          </button>

          {showIneligible && (
            <div className={`divide-y border-t px-4 ${dark ? 'divide-[#2a2d34] border-[#2a2d34]' : 'divide-slate-100 border-slate-100'}`}>
              {ineligibleRows.map((rec) => {
                const country = getCountryMeta(rec.countryCode);
                const reasons =
                  metric === 'assets'
                    ? rec.assetsIneligibleReasons
                    : rec.valueIneligibleReasons;

                return (
                  <div
                    key={rec.userId}
                    className="flex flex-col gap-1 py-2.5 text-[11px] sm:flex-row sm:items-center sm:justify-between"
                  >
                    <button
                      type="button"
                      onClick={() => onViewProfile(rec.userId)}
                      className="flex items-center gap-1.5 text-left cursor-pointer"
                    >
                      <span aria-hidden="true">{country.flag}</span>
                      <span className={`font-semibold hover:underline ${dark ? 'text-[#60a5fa]' : 'text-slate-800 hover:text-[#e11d48]'}`}>
                        {rec.username}
                      </span>
                      <span className={`tabular-nums ${dark ? 'text-[#94a3b8]' : 'text-slate-500'}`}>
                        (<CashDisplay value={rec.playerValue} /> /{' '}
                        <CashDisplay value={rec.assetsValue} />)
                      </span>
                    </button>
                    <span className={dark ? 'text-[#94a3b8]' : 'text-slate-500'}>
                      {reasons.join(' · ')}
                    </span>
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
