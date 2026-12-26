import { useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { Coins, Search } from 'lucide-react';
import type { PetActivityEntry, UserProfile } from '../types';
import { getUserAssetStats } from '../utils/currency';
import {
  computeRankedPlayers,
  getCountryMeta,
  TOP_RANK_LIMIT,
} from '../utils/leaderboards';
import { formatRelativeTime, isUserVisiblyOnline } from '../utils/storage';
import { Avatar } from './Avatar';
import { CashDisplay } from './CashDisplay';

interface PetsClassicShellProps {
  activeUser: UserProfile;
  allUsers: UserProfile[];
  usersById: Record<string, UserProfile>;
  petActivity: PetActivityEntry[];
  dailyBonusAvailable: boolean;
  onClaimDailyBonus: () => void;
  onOpenCoinStore: () => void;
  onViewProfile: (userId: string) => void;
  onQuickSearchToBuy: (query: string) => void;
  children: ReactNode;
}

export function PetsClassicShell({
  activeUser,
  allUsers,
  usersById,
  petActivity,
  dailyBonusAvailable,
  onClaimDailyBonus,
  onOpenCoinStore,
  onViewProfile,
  onQuickSearchToBuy,
  children,
}: PetsClassicShellProps) {
  const [searchQuery, setSearchQuery] = useState('');

  const activeStats = useMemo(
    () => getUserAssetStats(activeUser, allUsers),
    [activeUser, allUsers]
  );
  const activeRanking = useMemo(
    () => computeRankedPlayers(allUsers).find((r) => r.userId === activeUser.id) ?? null,
    [allUsers, activeUser.id]
  );
  const activeCountry = getCountryMeta(activeUser.countryCode);
  const owner = activeUser.ownerId ? usersById[activeUser.ownerId] : null;

  const recentSales = useMemo(
    () =>
      [...petActivity]
        .filter((e) => e.type === 'buy' || e.type === 'buy_again')
        .sort((a, b) => b.createdAt - a.createdAt)
        .slice(0, 6),
    [petActivity]
  );

  const quickMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return allUsers
      .filter(
        (u) =>
          u.name.toLowerCase().includes(q) ||
          u.city.toLowerCase().includes(q)
      )
      .slice(0, 5);
  }, [allUsers, searchQuery]);

  function handleSearchSubmit(e: FormEvent) {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    if (quickMatches.length === 1) {
      onViewProfile(quickMatches[0].id);
      setSearchQuery('');
      return;
    }
    onQuickSearchToBuy(q);
  }

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-[240px_minmax(0,1fr)_240px] items-start">
      {/* Left Sidebar: My Pet Summary & Search */}
      <aside className="space-y-4">
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="border-b border-slate-100 px-4 py-3">
            <h2 className="font-display text-sm font-bold text-slate-900">
              My Pet Summary
            </h2>
          </div>
          <div className="p-4 space-y-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => onViewProfile(activeUser.id)}
                className="shrink-0 cursor-pointer"
              >
                <Avatar
                  src={activeUser.avatar}
                  name={activeUser.name}
                  className="h-14 w-14 rounded-xl border border-slate-200"
                  online={isUserVisiblyOnline(activeUser)}
                  showGifBadge
                />
              </button>
              <div className="min-w-0 leading-snug">
                <button
                  type="button"
                  onClick={() => onViewProfile(activeUser.id)}
                  className="block max-w-full truncate text-left font-display text-sm font-bold text-slate-900 hover:text-[#e11d48] cursor-pointer"
                >
                  {activeUser.name}
                </button>
                <p className="text-xs text-slate-500 tabular-nums">
                  {activeRanking?.isValueEligible ? (
                    <>
                      {activeCountry.flag} #{activeRanking.countryValueRank?.toLocaleString()} ·{' '}
                      {activeRanking.globalValueRank !== null &&
                      activeRanking.globalValueRank <= TOP_RANK_LIMIT
                        ? `Global #${activeRanking.globalValueRank.toLocaleString()}`
                        : 'Global 10,000+'}
                    </>
                  ) : activeRanking?.isAssetsEligible ? (
                    <>
                      {activeCountry.flag} Assets #{activeRanking.countryAssetsRank?.toLocaleString()}
                    </>
                  ) : (
                    'Unranked (low liquidity)'
                  )}
                </p>
              </div>
            </div>

            <div className="divide-y divide-slate-100 text-xs">
              <div className="flex items-center justify-between py-2">
                <span className="text-slate-500">Cash</span>
                <span id="my-cash-display" className="font-bold text-emerald-700 tabular-nums">
                  <CashDisplay value={activeUser.petCash} />
                </span>
              </div>
              <div className="flex items-center justify-between py-2">
                <span className="text-slate-500">My Value</span>
                <strong className="text-slate-900 tabular-nums">
                  <CashDisplay value={activeUser.petValue} />
                </strong>
              </div>
              <div className="flex items-center justify-between py-2">
                <span className="text-slate-500">Assets</span>
                <strong className="text-slate-900 tabular-nums">
                  <CashDisplay value={activeStats.totalAssets} />
                </strong>
              </div>
              <div className="flex items-center justify-between py-2">
                <span className="text-slate-500">Liquidity</span>
                <span
                  className={`font-semibold tabular-nums ${
                    activeRanking?.isValueEligible ? 'text-emerald-700' : 'text-amber-700'
                  }`}
                >
                  {activeStats.cashToAssetRatio}%{' '}
                  {activeRanking?.isValueEligible ? 'OK' : 'Low'}
                </span>
              </div>
              <div className="flex items-center justify-between py-2">
                <span className="text-slate-500">Owner</span>
                {owner ? (
                  <button
                    type="button"
                    onClick={() => onViewProfile(owner.id)}
                    className="font-semibold text-[#e11d48] hover:underline cursor-pointer"
                  >
                    {owner.name.split(' ')[0]}
                  </button>
                ) : (
                  <span className="font-semibold text-emerald-700">Free Agent</span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Quick Search Player */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="border-b border-slate-100 px-4 py-3">
            <h2 className="font-display text-sm font-bold text-slate-900">
              Find a Player
            </h2>
          </div>
          <div className="p-3.5">
            <form onSubmit={handleSearchSubmit} className="space-y-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Name or city..."
                  className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-2.5 text-xs text-slate-900 focus:border-[#e11d48] focus:bg-white focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="w-full rounded-lg bg-[#e11d48] py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#be123c] cursor-pointer"
              >
                Search Pets
              </button>
            </form>

            {quickMatches.length > 0 && (
              <div className="mt-2.5 divide-y divide-slate-100 border-t border-slate-100 pt-1">
                {quickMatches.map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => {
                      onViewProfile(u.id);
                      setSearchQuery('');
                    }}
                    className="flex w-full items-center gap-2 py-2 text-left text-xs hover:bg-[#fff1f2] rounded-lg px-1 cursor-pointer"
                  >
                    <Avatar
                      src={u.avatar}
                      name={u.name}
                      className="h-7 w-7 shrink-0 rounded-full"
                    />
                    <span className="truncate font-semibold text-slate-900">{u.name}</span>
                    <CashDisplay
                      value={u.petValue}
                      className="ml-auto shrink-0 font-semibold text-emerald-700"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* Main Dynamic Pets Content */}
      <main className="min-w-0 space-y-4">{children}</main>

      {/* Right Sidebar: Daily Bonus & Recent Trades */}
      <aside className="space-y-4">
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="border-b border-slate-100 px-4 py-3">
            <h2 className="font-display text-sm font-bold text-slate-900">
              Daily Cash Bonus
            </h2>
          </div>
          <div className="space-y-2.5 p-4 text-center">
            <p className="text-xs leading-relaxed text-slate-600">
              Claim your daily bonus to keep your cash-to-asset ratio above 10%.
            </p>
            <button
              type="button"
              onClick={onClaimDailyBonus}
              disabled={!dailyBonusAvailable}
              className={`min-h-[38px] w-full rounded-xl px-3 py-2 text-xs font-semibold transition-colors ${
                dailyBonusAvailable
                  ? 'bg-[#e11d48] text-white hover:bg-[#be123c] cursor-pointer'
                  : 'border border-slate-200 bg-slate-50 text-slate-400 cursor-not-allowed'
              }`}
            >
              {dailyBonusAvailable ? 'Claim +$2,500 & +250 Coins' : 'Claimed Today'}
            </button>
            <button
              type="button"
              onClick={onOpenCoinStore}
              className="inline-flex min-h-[36px] w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-[#fff1f2] hover:text-[#e11d48] cursor-pointer"
            >
              <Coins className="h-3.5 w-3.5 text-amber-500" />
              Coins ({activeUser.coins.toLocaleString()})
            </button>
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="border-b border-slate-100 px-4 py-3">
            <h2 className="font-display text-sm font-bold text-slate-900">
              Recent Sales
            </h2>
          </div>
          <div className="p-3.5">
            {recentSales.length === 0 ? (
              <p className="py-4 text-center text-xs text-slate-500">
                No recent sales yet.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {recentSales.map((entry) => {
                  const actor = usersById[entry.actorId];
                  const target = usersById[entry.targetId];
                  if (!actor || !target) return null;
                  return (
                    <div key={entry.id} className="flex gap-2.5 py-2.5 first:pt-0 last:pb-0 text-xs">
                      <button
                        type="button"
                        onClick={() => onViewProfile(target.id)}
                        className="shrink-0 cursor-pointer"
                      >
                        <Avatar
                          src={target.avatar}
                          name={target.name}
                          className="h-9 w-9 rounded-full"
                        />
                      </button>
                      <div className="min-w-0 leading-snug">
                        <p className="text-slate-700">
                          <button
                            type="button"
                            onClick={() => onViewProfile(actor.id)}
                            className="font-semibold text-slate-900 hover:text-[#e11d48] cursor-pointer"
                          >
                            {actor.name.split(' ')[0]}
                          </button>{' '}
                          {entry.type === 'buy_again' ? 're-bought' : 'bought'}{' '}
                          <button
                            type="button"
                            onClick={() => onViewProfile(target.id)}
                            className="font-semibold text-slate-900 hover:text-[#e11d48] cursor-pointer"
                          >
                            {target.name.split(' ')[0]}
                          </button>{' '}
                          for{' '}
                          <CashDisplay
                            value={entry.amount}
                            className="font-semibold text-emerald-700"
                          />
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-400">
                          {formatRelativeTime(entry.createdAt)}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </aside>
    </div>
  );
}
