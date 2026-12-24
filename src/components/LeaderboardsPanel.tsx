import { useMemo, useState } from 'react';
import { Trophy } from 'lucide-react';
import type { AppState, LeaderboardCategory, UserProfile } from '../types';
import { computeLeaderboards } from '../utils/leaderboards';
import { formatShortCash, getBuyAgainCost } from '../utils/currency';
import { isUserVisiblyOnline } from '../utils/storage';
import { Avatar } from './Avatar';
import { CashDisplay } from './CashDisplay';
import { PetActionButtons } from './PetActionButtons';
import { TierBadge } from './TierBadge';
import { TopRankingsWidget } from './TopRankingsWidget';

interface LeaderboardsPanelProps {
  state: AppState;
  visibleUsers: UserProfile[];
  usersById: Record<string, UserProfile>;
  activeUser: UserProfile;
  wishListIds: string[];
  compact?: boolean;
  onViewProfile: (userId: string) => void;
  onBuyPet: (userId: string) => void;
  onBuyAgainPet: (userId: string) => void;
  onToggleWishList: (userId: string) => void;
  onOpenFull?: () => void;
}

const CATEGORIES: { id: LeaderboardCategory; label: string; shortLabel: string }[] = [
  { id: 'richest', label: '💰 Richest Pet Owners', shortLabel: '💰 Richest' },
  { id: 'expensive', label: '🐾 Most Expensive Pets', shortLabel: '🐾 Priciest' },
  { id: 'popular', label: '🔥 Most Popular', shortLabel: '🔥 Popular' },
];

function getPodiumStyle(rank: number): {
  card: string;
  medal: string;
  badgeText: string;
} {
  if (rank === 1) {
    return {
      card: 'border-amber-300 bg-gradient-to-br from-amber-50 via-yellow-50/60 to-white',
      medal: '🥇',
      badgeText: 'text-amber-700',
    };
  }
  if (rank === 2) {
    return {
      card: 'border-slate-300 bg-gradient-to-br from-slate-100/90 via-slate-50 to-white',
      medal: '🥈',
      badgeText: 'text-slate-600',
    };
  }
  if (rank === 3) {
    return {
      card: 'border-orange-300/80 bg-gradient-to-br from-orange-50 via-amber-50/40 to-white',
      medal: '🥉',
      badgeText: 'text-orange-700',
    };
  }
  return {
    card: 'border-slate-200 bg-white',
    medal: `#${rank}`,
    badgeText: 'text-slate-500',
  };
}

export function LeaderboardsPanel({
  state,
  visibleUsers,
  usersById,
  activeUser,
  wishListIds,
  compact = false,
  onViewProfile,
  onBuyPet,
  onBuyAgainPet,
  onToggleWishList,
  onOpenFull,
}: LeaderboardsPanelProps) {
  const [category, setCategory] = useState<LeaderboardCategory>('richest');

  const entries = useMemo(
    () => computeLeaderboards(state, category, visibleUsers),
    [state, category, visibleUsers]
  );

  const top3 = entries.slice(0, 3);
  const rest = entries.slice(3);

  function renderScore(score: number) {
    if (category === 'popular') {
      return <span>{score} pts</span>;
    }
    return <CashDisplay value={score} />;
  }

  function renderSubStat(entry: (typeof entries)[number]): string {
    if (category === 'richest') {
      return `Cash ${formatShortCash(entry.user.petCash)} + ${entry.ownedPetsCount} pets (${formatShortCash(entry.ownedPetsValue)})`;
    }
    if (category === 'expensive') {
      const owner = entry.user.ownerId ? usersById[entry.user.ownerId] : null;
      return `Owner: ${owner ? owner.name : 'Unowned'}`;
    }
    return `${entry.viewsCount} views · ${entry.matchesCount} matches · ${entry.winksFlirtsCount} winks/flirts`;
  }

  if (compact) {
    return (
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/70 px-3.5 py-2.5">
          <h2 className="inline-flex items-center gap-1.5 font-display text-sm font-bold text-slate-900">
            <Trophy className="h-4 w-4 text-amber-500" />
            Top 3 Leaderboard
          </h2>
          {onOpenFull && (
            <button
              type="button"
              onClick={onOpenFull}
              className="text-[11px] font-semibold text-[#2563eb] hover:underline cursor-pointer"
            >
              See All
            </button>
          )}
        </div>

        <div className="grid grid-cols-3 gap-1 border-b border-slate-100 bg-slate-50/40 p-1.5">
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCategory(c.id)}
              className={`whitespace-nowrap rounded-md px-1.5 py-1 text-[10px] font-bold transition-colors cursor-pointer ${
                category === c.id
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-200/70'
              }`}
            >
              {c.shortLabel}
            </button>
          ))}
        </div>

        <div className="divide-y divide-slate-100">
          {top3.map((entry) => {
            const podium = getPodiumStyle(entry.rank);
            const isSelf = entry.user.id === activeUser.id;
            const isMine = entry.user.ownerId === activeUser.id;
            const affordable = activeUser.petCash >= entry.user.petValue;

            return (
              <div
                key={entry.user.id}
                className={`flex items-center justify-between gap-2 px-3 py-2.5 ${
                  entry.rank === 1 ? 'bg-amber-50/40' : ''
                }`}
              >
                <button
                  type="button"
                  onClick={() => onViewProfile(entry.user.id)}
                  className="flex items-center gap-2 min-w-0 text-left cursor-pointer"
                >
                  <span className="w-5 text-center text-sm shrink-0">{podium.medal}</span>
                  <Avatar
                    src={entry.user.avatar}
                    name={entry.user.name}
                    className="h-8 w-8 rounded-full"
                    online={isUserVisiblyOnline(entry.user)}
                  />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-slate-900 hover:text-[#e11d48]">
                      {entry.user.name.split(' ')[0]}
                    </p>
                    <p className="truncate text-[10px] font-semibold text-emerald-700 tabular-nums">
                      {renderScore(entry.score)}
                    </p>
                  </div>
                </button>
                {!isSelf && (
                  isMine ? (
                    <button
                      type="button"
                      onClick={() => onBuyAgainPet(entry.user.id)}
                      className="shrink-0 rounded-md bg-amber-400 px-2 py-1 text-[10px] font-bold text-slate-950 hover:bg-amber-500 cursor-pointer tabular-nums"
                    >
                      +{formatShortCash(getBuyAgainCost(entry.user.petValue))}
                    </button>
                  ) : affordable ? (
                    <button
                      type="button"
                      onClick={() => onBuyPet(entry.user.id)}
                      className="shrink-0 rounded-md bg-emerald-600 px-2 py-1 text-[10px] font-bold text-white hover:bg-emerald-700 cursor-pointer"
                    >
                      Buy
                    </button>
                  ) : null
                )}
              </div>
            );
          })}
        </div>
      </section>
    );
  }

  return (
    <div className="space-y-5">
      {/* Global & Country Top 10,000 Liquidity-Verified Rankings */}
      <TopRankingsWidget
        allUsers={state.users}
        usersById={usersById}
        activeUser={activeUser}
        friendRequests={state.friendRequests}
        onViewProfile={onViewProfile}
        onBuyPet={onBuyPet}
        onBuyAgainPet={onBuyAgainPet}
      />

      {/* Category Switcher */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="inline-flex items-center gap-2 font-display text-xl font-extrabold text-slate-900">
            <Trophy className="h-5 w-5 text-amber-500" />
            Luv-Hearts Leaderboards
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Live rankings updated automatically from Pet Cash, ownership, matches, views, and flirts.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCategory(c.id)}
              className={`whitespace-nowrap rounded-lg px-3 py-2 text-xs font-bold transition-colors cursor-pointer ${
                category === c.id
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>

      {/* Gold / Silver / Bronze Top 3 Podium */}
      <div className="grid gap-4 md:grid-cols-3">
        {top3.map((entry) => {
          const podium = getPodiumStyle(entry.rank);
          const owner = entry.user.ownerId ? usersById[entry.user.ownerId] : null;
          const isSelf = entry.user.id === activeUser.id;
          const isWished = wishListIds.includes(entry.user.id);

          return (
            <article
              key={entry.user.id}
              className={`flex flex-col justify-between rounded-2xl border-2 p-5 shadow-xs ${podium.card}`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className={`font-display text-sm font-extrabold ${podium.badgeText}`}>
                    {podium.medal} Rank #{entry.rank}
                  </span>
                  <span className="font-display text-xl font-extrabold text-slate-900 tabular-nums">
                    {renderScore(entry.score)}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => onViewProfile(entry.user.id)}
                  className="mt-4 flex items-center gap-3 text-left cursor-pointer"
                >
                  <Avatar
                    src={entry.user.avatar}
                    name={entry.user.name}
                    className="h-16 w-16 rounded-2xl ring-2 ring-white shadow-sm"
                    online={isUserVisiblyOnline(entry.user)}
                  />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="truncate font-display text-lg font-bold text-slate-900 hover:text-[#e11d48]">
                        {entry.user.name}
                      </p>
                      <TierBadge value={entry.user.petValue} compact />
                    </div>
                    <p className="text-xs text-slate-500">
                      {entry.user.age} · {entry.user.city}
                    </p>
                    {category === 'expensive' && (
                      <p className="mt-0.5 text-xs font-semibold text-[#2563eb]">
                        Owner: {owner ? owner.name : 'Unowned'}
                      </p>
                    )}
                  </div>
                </button>

                <p className="mt-3 text-xs text-slate-600 tabular-nums">
                  {renderSubStat(entry)}
                </p>
              </div>

              <div className="mt-4 space-y-2 border-t border-black/5 pt-3">
                {!isSelf && (
                  <PetActionButtons
                    target={entry.user}
                    activeUser={activeUser}
                    isWished={isWished}
                    onBuyPet={onBuyPet}
                    onBuyAgainPet={onBuyAgainPet}
                    onToggleWishList={onToggleWishList}
                    compact
                  />
                )}
                <button
                  type="button"
                  onClick={() => onViewProfile(entry.user.id)}
                  className="w-full rounded-lg border border-slate-200 bg-white py-1.5 text-xs font-bold text-slate-800 hover:bg-slate-50 cursor-pointer"
                >
                  View Profile
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {/* Remaining Rankings Table */}
      {rest.length > 0 && (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs divide-y divide-slate-100">
          {rest.map((entry) => {
            const isSelf = entry.user.id === activeUser.id;
            const isWished = wishListIds.includes(entry.user.id);
            const owner = entry.user.ownerId ? usersById[entry.user.ownerId] : null;

            return (
              <div
                key={entry.user.id}
                className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between hover:bg-slate-50/70"
              >
                <button
                  type="button"
                  onClick={() => onViewProfile(entry.user.id)}
                  className="flex items-center gap-3 min-w-0 text-left cursor-pointer"
                >
                  <span className="w-7 text-center font-display text-sm font-extrabold text-slate-400 tabular-nums">
                    #{entry.rank}
                  </span>
                  <Avatar
                    src={entry.user.avatar}
                    name={entry.user.name}
                    className="h-11 w-11 rounded-full"
                    online={isUserVisiblyOnline(entry.user)}
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="truncate font-display text-sm font-bold text-slate-900">
                        {entry.user.name}, {entry.user.age}
                      </p>
                      <TierBadge value={entry.user.petValue} compact />
                    </div>
                    <p className="truncate text-xs text-slate-500 tabular-nums">
                      {category === 'expensive'
                        ? `Owner: ${owner ? owner.name : 'Unowned'} · ${entry.user.city}`
                        : renderSubStat(entry)}
                    </p>
                  </div>
                </button>

                <div className="flex flex-wrap items-center gap-3 shrink-0 sm:pl-3">
                  <span className="font-display text-base font-extrabold text-emerald-700 tabular-nums">
                    {renderScore(entry.score)}
                  </span>
                  {!isSelf && (
                    <PetActionButtons
                      target={entry.user}
                      activeUser={activeUser}
                      isWished={isWished}
                      onBuyPet={onBuyPet}
                      onBuyAgainPet={onBuyAgainPet}
                      onToggleWishList={onToggleWishList}
                      compact
                    />
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
