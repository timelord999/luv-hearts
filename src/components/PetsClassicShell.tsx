import { useMemo, useState, type FormEvent, type ReactNode } from 'react';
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
        .slice(0, 7),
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
    <div className="grid grid-cols-1 gap-3 lg:grid-cols-[215px_minmax(0,1fr)_220px] items-start text-[12px] text-[#333333]">
      {/* PERSISTENT LEFT SIDEBAR */}
      <aside className="space-y-3">
        {/* My Heart Summary */}
        <div className="overflow-hidden rounded-[3px] border border-[#d4d4d4] bg-white">
          <div className="border-b border-[#d4d4d4] bg-gradient-to-b from-[#f9f9f9] to-[#ececec] px-2.5 py-1.5 text-[12px] font-bold text-[#222222]">
            My Heart Summary
          </div>
          <div className="p-2.5">
            <div className="mb-2.5 flex gap-2.5">
              <button
                type="button"
                onClick={() => onViewProfile(activeUser.id)}
                className="shrink-0 cursor-pointer"
              >
                <Avatar
                  src={activeUser.avatar}
                  name={activeUser.name}
                  className="h-16 w-16 rounded-none border border-[#bbbbbb] bg-[#dddddd]"
                  online={isUserVisiblyOnline(activeUser)}
                  showGifBadge
                />
              </button>
              <div className="min-w-0 leading-snug">
                <button
                  type="button"
                  onClick={() => onViewProfile(activeUser.id)}
                  className="block max-w-full truncate text-left font-bold text-[#0066cc] hover:underline cursor-pointer"
                >
                  {activeUser.name}
                </button>
                {activeRanking?.isValueEligible ? (
                  <>
                    <p className="mt-0.5 text-[11px] text-[#666666] tabular-nums">
                      <span aria-hidden="true">{activeCountry.flag}</span> Country Rank:{' '}
                      <strong className="text-[#111111]">
                        #{activeRanking.countryValueRank?.toLocaleString()}
                      </strong>
                    </p>
                    <p className="text-[11px] text-[#666666] tabular-nums">
                      🌍 Global Rank:{' '}
                      <strong className="text-[#111111]">
                        {activeRanking.globalValueRank !== null &&
                        activeRanking.globalValueRank <= TOP_RANK_LIMIT
                          ? `#${activeRanking.globalValueRank.toLocaleString()}`
                          : '10,000+'}
                      </strong>
                    </p>
                  </>
                ) : activeRanking?.isAssetsEligible ? (
                  <>
                    <p className="mt-0.5 text-[11px] text-[#666666] tabular-nums">
                      <span aria-hidden="true">{activeCountry.flag}</span> Assets Rank:{' '}
                      <strong className="text-[#111111]">
                        #{activeRanking.countryAssetsRank?.toLocaleString()}
                      </strong>
                    </p>
                    <p
                      title={activeRanking.valueIneligibleReasons.join(' · ')}
                      className="text-[10px] font-semibold text-[#888888]"
                    >
                      Value: Unranked
                    </p>
                  </>
                ) : (
                  <p
                    title={activeRanking?.valueIneligibleReasons.join(' · ')}
                    className="mt-1 text-[11px] font-semibold text-[#888888]"
                  >
                    🏳️ Unranked
                  </p>
                )}
              </div>
            </div>

            <div className="divide-y divide-dotted divide-[#e0e0e0]">
              <div className="flex items-center justify-between py-1.5">
                <span className="text-[#555555]">Cash:</span>
                <span id="my-cash-display" className="font-bold text-[#2a8a00]">
                  <CashDisplay value={activeUser.petCash} />
                </span>
              </div>
              <div className="flex items-center justify-between py-1.5">
                <span className="text-[#555555]">My Value:</span>
                <strong className="text-[#111111]">
                  <CashDisplay value={activeUser.petValue} />
                </strong>
              </div>
              <div className="flex items-center justify-between py-1.5">
                <span className="text-[#555555]">Assets:</span>
                <strong className="text-[#111111]">
                  <CashDisplay value={activeStats.totalAssets} />
                </strong>
              </div>
              <div className="flex items-center justify-between py-1.5">
                <span className="text-[#555555]">Liquidity Ratio:</span>
                <span
                  title={
                    activeRanking?.isValueEligible
                      ? 'Meets ranking liquidity rules'
                      : activeRanking?.valueIneligibleReasons.join(' · ')
                  }
                  className={`font-bold tabular-nums ${
                    activeRanking?.isValueEligible ? 'text-[#2a8a00]' : 'text-[#cc6600]'
                  }`}
                >
                  {activeStats.cashToAssetRatio}%{' '}
                  {activeRanking?.isValueEligible ? '(OK)' : '(Low)'}
                </span>
              </div>
              <div className="flex items-center justify-between py-1.5">
                <span className="text-[#555555]">Owner:</span>
                {owner ? (
                  <button
                    type="button"
                    onClick={() => onViewProfile(owner.id)}
                    className="font-bold text-[#0066cc] hover:underline cursor-pointer"
                  >
                    {owner.name.split(' ')[0]}
                  </button>
                ) : (
                  <span className="font-bold text-[#2a8a00]">Free Agent</span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Quick Search Player */}
        <div className="overflow-hidden rounded-[3px] border border-[#d4d4d4] bg-white">
          <div className="border-b border-[#d4d4d4] bg-gradient-to-b from-[#f9f9f9] to-[#ececec] px-2.5 py-1.5 text-[12px] font-bold text-[#222222]">
            Quick Search Player
          </div>
          <div className="p-2.5">
            <form onSubmit={handleSearchSubmit} className="space-y-1.5">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Username or city..."
                className="w-full rounded-[2px] border border-[#cccccc] bg-white px-2 py-1 text-[12px] text-[#333333] focus:border-[#ff4d88] focus:outline-none"
              />
              <button
                type="submit"
                className="w-full rounded-[2px] border border-[#bbbbbb] bg-gradient-to-b from-white to-[#e6e6e6] py-1 text-[11px] font-bold text-[#333333] hover:bg-[#e0e0e0] cursor-pointer"
              >
                Find Heart
              </button>
            </form>

            {quickMatches.length > 0 && (
              <div className="mt-2 divide-y divide-[#eeeeee] border-t border-[#eeeeee] pt-1">
                {quickMatches.map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => {
                      onViewProfile(u.id);
                      setSearchQuery('');
                    }}
                    className="flex w-full items-center gap-2 py-1.5 text-left text-[11px] hover:bg-[#fff8fb] cursor-pointer"
                  >
                    <Avatar
                      src={u.avatar}
                      name={u.name}
                      className="h-6 w-6 shrink-0 rounded-none border border-[#cccccc]"
                    />
                    <span className="truncate font-bold text-[#0066cc]">{u.name}</span>
                    <span className="ml-auto shrink-0 font-semibold text-[#2a8a00]">
                      <CashDisplay value={u.petValue} />
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* CENTER DYNAMIC VIEWPORT */}
      <main className="min-w-0 space-y-3">{children}</main>

      {/* PERSISTENT RIGHT SIDEBAR */}
      <aside className="space-y-3">
        {/* Live Sales Ticker */}
        <div className="overflow-hidden rounded-[3px] border border-[#d4d4d4] bg-white">
          <div className="border-b border-[#d4d4d4] bg-gradient-to-b from-[#f9f9f9] to-[#ececec] px-2.5 py-1.5 text-[12px] font-bold text-[#222222]">
            Live Sales Ticker
          </div>
          <div className="p-2.5">
            {recentSales.length === 0 ? (
              <p className="py-3 text-center text-[11px] text-[#777777]">
                No recent sales yet.
              </p>
            ) : (
              <div className="divide-y divide-[#eeeeee]">
                {recentSales.map((entry) => {
                  const actor = usersById[entry.actorId];
                  const target = usersById[entry.targetId];
                  if (!actor || !target) return null;

                  return (
                    <div
                      key={entry.id}
                      className="flex gap-2 py-2 first:pt-0 last:pb-0 text-[11px]"
                    >
                      <button
                        type="button"
                        onClick={() => onViewProfile(target.id)}
                        className="shrink-0 cursor-pointer"
                      >
                        <Avatar
                          src={target.avatar}
                          name={target.name}
                          className="h-9 w-9 rounded-none border border-[#cccccc]"
                        />
                      </button>
                      <div className="min-w-0 leading-snug">
                        <p className="text-[#333333]">
                          <button
                            type="button"
                            onClick={() => onViewProfile(actor.id)}
                            className="font-bold text-[#0066cc] hover:underline cursor-pointer"
                          >
                            {actor.name}
                          </button>{' '}
                          {entry.type === 'buy_again' ? 're-bought' : 'bought'}{' '}
                          <button
                            type="button"
                            onClick={() => onViewProfile(target.id)}
                            className="font-bold text-[#0066cc] hover:underline cursor-pointer"
                          >
                            {target.name}
                          </button>{' '}
                          for{' '}
                          <strong className="text-[#111111]">
                            <CashDisplay value={entry.amount} />
                          </strong>
                        </p>
                        <p className="mt-0.5 text-[10px] text-[#888888]">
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

        {/* Daily Cash Bonus */}
        <div className="overflow-hidden rounded-[3px] border border-[#d4d4d4] bg-white">
          <div className="border-b border-[#d4d4d4] bg-gradient-to-b from-[#f9f9f9] to-[#ececec] px-2.5 py-1.5 text-[12px] font-bold text-[#222222]">
            Daily Cash Bonus
          </div>
          <div className="p-2.5 text-center space-y-2">
            <p className="text-[11px] leading-snug text-[#555555]">
              Claim your daily login bonus to keep your Cash/Asset ratio above 10%!
            </p>
            <button
              type="button"
              onClick={onClaimDailyBonus}
              disabled={!dailyBonusAvailable}
              className={`w-full rounded-[2px] border py-1.5 text-[11px] font-bold ${
                dailyBonusAvailable
                  ? 'border-[#cc6600] bg-gradient-to-b from-[#ff9900] to-[#e67300] text-white hover:from-[#e67300] hover:to-[#cc6600] cursor-pointer'
                  : 'border-[#cccccc] bg-[#f2f2f2] text-[#888888] cursor-not-allowed'
              }`}
            >
              {dailyBonusAvailable ? 'Claim +$2,500 & +250 Gold' : 'Claimed Today ✓'}
            </button>
            <button
              type="button"
              onClick={onOpenCoinStore}
              className="w-full rounded-[2px] border border-[#bbbbbb] bg-gradient-to-b from-white to-[#e6e6e6] py-1 text-[11px] font-bold text-[#333333] hover:bg-[#e0e0e0] cursor-pointer"
            >
              🪙 Gold Store ({activeUser.coins.toLocaleString()})
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
}
