import { useMemo, useState } from 'react';
import {
  Award,
  Crown,
  Gift,
  Heart,
  History,
  MessageCircle,
  PawPrint,
  RotateCcw,
  Search,
  Star,
  Trash2,
  TrendingUp,
  X,
} from 'lucide-react';
import { PET_TREAT_OPTIONS } from '../data/seedData';
import type {
  AchievementProgress,
  AppState,
  Gender,
  PetActivityEntry,
  PetsSubTab,
  PetTreatOption,
  PetValueTierId,
  TopTabId,
  UserProfile,
} from '../types';
import {
  formatShortCash,
  getBuyAgainCost,
  getUserAssetStats,
  PET_VALUE_TIERS,
} from '../utils/currency';
import { COUNTRY_OPTIONS, getCountryMeta } from '../utils/leaderboards';
import {
  formatCash,
  formatRelativeTime,
  isUserVisiblyOnline,
} from '../utils/storage';
import { Avatar } from './Avatar';
import { BadgeStrip } from './BadgeStrip';
import { CashDisplay } from './CashDisplay';
import { InterestTags } from './InterestTags';
import { LeaderboardsPanel } from './LeaderboardsPanel';
import { PetActionButtons } from './PetActionButtons';
import { PetsClassicShell } from './PetsClassicShell';
import { PetsStatsPanel } from './PetsStatsPanel';
import { TierBadge } from './TierBadge';

interface PetsGamePageProps {
  appState: AppState;
  activeSubTab: PetsSubTab;
  onChangeSubTab: (subTab: PetsSubTab) => void;
  users: UserProfile[];
  usersById: Record<string, UserProfile>;
  activeUser: UserProfile;
  wishListIds: string[];
  petActivity: PetActivityEntry[];
  getUserAchievements: (userId: string) => AchievementProgress[];
  onBuyPet: (userId: string) => void;
  onBuyAgainPet: (userId: string) => void;
  onSellPet: (userId: string) => void;
  onBuyTreat: (userId: string, treat: PetTreatOption) => void;
  onToggleWishList: (userId: string) => void;
  onViewProfile: (userId: string) => void;
  onOpenSendLuv: (userId: string) => void;
  onOpenChat: (userId: string) => void;
  onOpenCoinStore: () => void;
  dailyBonusAvailable: boolean;
  onClaimDailyBonus: () => void;
  onSelectInterest: (tag: string) => void;
  onGoToTab: (tab: TopTabId, subTab?: string) => void;
}

type TierKey = 'all' | PetValueTierId;
type OwnershipFilter = 'all' | 'unowned' | 'owned';
type SortKey = 'lowest' | 'highest' | 'active';

const VALUE_TIERS: { id: TierKey; label: string; min?: number; max?: number }[] = [
  { id: 'all', label: 'All Values' },
  ...PET_VALUE_TIERS.map((t) => ({
    id: t.id,
    label: `${t.emoji} ${t.shortLabel} (${t.rangeLabel})`,
    min: t.min,
    max: t.max,
  })),
];

export function PetsGamePage({
  appState,
  activeSubTab,
  onChangeSubTab,
  users,
  usersById,
  activeUser,
  wishListIds,
  petActivity,
  getUserAchievements,
  onBuyPet,
  onBuyAgainPet,
  onSellPet,
  onBuyTreat,
  onToggleWishList,
  onViewProfile,
  onOpenSendLuv,
  onOpenChat,
  onOpenCoinStore,
  dailyBonusAvailable,
  onClaimDailyBonus,
  onSelectInterest,
  onGoToTab,
}: PetsGamePageProps) {
  const [tier, setTier] = useState<TierKey>('all');
  const [minValInput, setMinValInput] = useState('');
  const [maxValInput, setMaxValInput] = useState('');
  const [ownershipFilter, setOwnershipFilter] = useState<OwnershipFilter>('all');
  const [genderFilter, setGenderFilter] = useState<'All' | Gender>('All');
  const [countryFilter, setCountryFilter] = useState<string>('ALL');
  const [locationQuery, setLocationQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortKey>('lowest');
  const [treatTargetId, setTreatTargetId] = useState<string | null>(null);
  const [confirmReleaseId, setConfirmReleaseId] = useState<string | null>(null);

  const activeUserAchievements = useMemo(
    () => getUserAchievements(activeUser.id),
    [getUserAchievements, activeUser.id]
  );

  const unlockedTotal = activeUserAchievements.filter((a) => a.unlocked).length;
  const totalRewardsEarned = unlockedTotal * 2500;

  const myPets = useMemo(
    () => appState.users.filter((u) => u.ownerId === activeUser.id),
    [appState.users, activeUser.id]
  );

  const wishedUsers = useMemo(
    () => wishListIds.map((id) => usersById[id]).filter(Boolean),
    [wishListIds, usersById]
  );

  const wisherUsers = useMemo(
    () =>
      users
        .filter(
          (u) =>
            u.id !== activeUser.id &&
            (appState.wishLists[u.id] ?? []).includes(activeUser.id)
        )
        .sort((a, b) => b.petCash - a.petCash),
    [users, activeUser.id, appState.wishLists]
  );

  const filteredBuyPets = useMemo(() => {
    const tierDef = VALUE_TIERS.find((t) => t.id === tier);
    const customMin = minValInput.trim() === '' ? undefined : Number(minValInput);
    const customMax = maxValInput.trim() === '' ? undefined : Number(maxValInput);
    const loc = locationQuery.trim().toLowerCase();

    const list = users.filter((u) => {
      if (u.id === activeUser.id) return false;
      if (tierDef && tierDef.id !== 'all') {
        if (typeof tierDef.min === 'number' && u.petValue < tierDef.min) return false;
        if (typeof tierDef.max === 'number' && u.petValue > tierDef.max) return false;
      }
      if (typeof customMin === 'number' && !Number.isNaN(customMin) && u.petValue < customMin) {
        return false;
      }
      if (typeof customMax === 'number' && !Number.isNaN(customMax) && u.petValue > customMax) {
        return false;
      }
      if (ownershipFilter === 'unowned' && u.ownerId !== null) return false;
      if (ownershipFilter === 'owned' && u.ownerId === null) return false;
      if (genderFilter !== 'All' && u.gender !== genderFilter) return false;
      if (countryFilter !== 'ALL' && (u.countryCode || 'GB').toUpperCase() !== countryFilter) {
        return false;
      }
      if (loc && !u.city.toLowerCase().includes(loc) && !u.name.toLowerCase().includes(loc)) {
        return false;
      }
      return true;
    });

    return list.sort((a, b) => {
      if (sortBy === 'lowest') return a.petValue - b.petValue;
      if (sortBy === 'highest') return b.petValue - a.petValue;
      return b.lastActiveAt - a.lastActiveAt;
    });
  }, [
    users,
    activeUser.id,
    tier,
    minValInput,
    maxValInput,
    ownershipFilter,
    genderFilter,
    countryFilter,
    locationQuery,
    sortBy,
  ]);

  const topPets = useMemo(
    () => [...users].sort((a, b) => b.petValue - a.petValue),
    [users]
  );

  const ownedCountByOwner = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const u of users) {
      if (u.ownerId) {
        counts[u.ownerId] = (counts[u.ownerId] ?? 0) + 1;
      }
    }
    return counts;
  }, [users]);

  const sortedActivity = useMemo(
    () => [...petActivity].sort((a, b) => b.createdAt - a.createdAt),
    [petActivity]
  );

  function resetSearchFilters() {
    setTier('all');
    setMinValInput('');
    setMaxValInput('');
    setOwnershipFilter('all');
    setGenderFilter('All');
    setCountryFilter('ALL');
    setLocationQuery('');
    setSortBy('lowest');
  }

  function renderTreatPicker(member: UserProfile) {
    if (treatTargetId !== member.id) return null;
    return (
      <div className="mt-3 rounded-xl border border-blue-200 bg-blue-50/70 p-3 space-y-2">
        <div className="flex items-center justify-between">
          <p className="text-xs font-bold text-slate-900">
            Buy Gift / Treat for {member.name.split(' ')[0]}
          </p>
          <button
            type="button"
            onClick={() => setTreatTargetId(null)}
            className="text-[11px] font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
          >
            Close
          </button>
        </div>
        <div className="grid gap-1.5">
          {PET_TREAT_OPTIONS.map((treat) => (
            <button
              key={treat.id}
              type="button"
              onClick={() => {
                onBuyTreat(member.id, treat);
                setTreatTargetId(null);
              }}
              className="flex items-center justify-between gap-2 rounded-lg border border-white bg-white px-3 py-2 text-left text-xs shadow-2xs transition-colors hover:border-blue-300 hover:bg-blue-50 cursor-pointer"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-base" aria-hidden="true">
                  {treat.emoji}
                </span>
                <div className="min-w-0">
                  <p className="font-bold text-slate-900">{treat.name}</p>
                  <p className="text-[11px] text-emerald-700 font-medium">
                    +{formatCash(treat.valueBoost)} value
                  </p>
                </div>
              </div>
              <span className="shrink-0 font-bold text-slate-800 tabular-nums">
                {treat.currency === 'cash' ? formatCash(treat.cost) : `🪙 ${treat.cost}`}
              </span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <section className="space-y-3">
      <PetsClassicShell
        activeUser={activeUser}
        allUsers={appState.users}
        usersById={usersById}
        petActivity={petActivity}
        dailyBonusAvailable={dailyBonusAvailable}
        onClaimDailyBonus={onClaimDailyBonus}
        onOpenCoinStore={onOpenCoinStore}
        onViewProfile={onViewProfile}
        onQuickSearchToBuy={(q) => {
          setLocationQuery(q);
          onChangeSubTab('buy-pets');
        }}
      >
      {/* Classic Tagged Pets Financial Breakdown + Ownership Chain */}
      {activeSubTab === 'my-pets' && (
      <PetsStatsPanel
        targetUser={activeUser}
        allUsers={appState.users}
        usersById={usersById}
        activeUser={activeUser}
        wishListIds={wishListIds}
        wishLists={appState.wishLists}
        title="🐾 My Pets Financial Summary"
        showOwnedList={activeSubTab === 'my-pets'}
        onOpenWishersTab={() => onChangeSubTab('wishers')}
        onOpenSendLuv={onOpenSendLuv}
        onOpenChat={onOpenChat}
        onViewProfile={onViewProfile}
        onBuyPet={onBuyPet}
        onBuyAgainPet={onBuyAgainPet}
        onToggleWishList={onToggleWishList}
        emptyOwnedMessage={`You don't own any pets yet. Use your ${formatCash(activeUser.petCash)} Pet Cash to buy your first pet!`}
        renderEmptyOwnedAction={() => (
          <button
            type="button"
            onClick={() => onChangeSubTab('buy-pets')}
            className="rounded-lg bg-[#2563eb] px-4 py-2 text-xs font-bold text-white hover:bg-blue-700 cursor-pointer"
          >
            Search Pets to Buy
          </button>
        )}
        renderExtraPetRowActions={(pet) => {
          const sellRefund = Math.round(pet.petValue * 0.6);
          const isConfirming = confirmReleaseId === pet.id;
          return (
            <>
              <button
                type="button"
                onClick={() => {
                  setConfirmReleaseId(null);
                  setTreatTargetId((prev) => (prev === pet.id ? null : pet.id));
                }}
                title="Buy a treat to boost this pet's value"
                className="inline-flex min-h-[30px] items-center justify-center gap-1 rounded-lg bg-[#2563eb] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-blue-700 cursor-pointer"
              >
                <Gift className="h-3 w-3" />
                Treat
              </button>
              {isConfirming ? (
                <div className="inline-flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmReleaseId(null);
                      onSellPet(pet.id);
                    }}
                    title={`Confirm releasing ${pet.name} for ${formatShortCash(sellRefund)}`}
                    className="inline-flex min-h-[30px] items-center justify-center gap-1 rounded-lg bg-[#e11d48] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-rose-700 cursor-pointer"
                  >
                    Drop (+{formatShortCash(sellRefund)})
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReleaseId(null)}
                    className="inline-flex min-h-[30px] items-center justify-center rounded-lg border border-slate-300 bg-white px-2 py-1 text-[11px] font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setTreatTargetId(null);
                    setConfirmReleaseId(pet.id);
                  }}
                  title={`Release pet for 60% refund (${formatShortCash(sellRefund)})`}
                  className="inline-flex min-h-[30px] items-center justify-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-bold text-[#e11d48] hover:bg-rose-100 cursor-pointer"
                >
                  <Trash2 className="h-3 w-3" />
                  Release ({formatShortCash(sellRefund)})
                </button>
              )}
            </>
          );
        }}
        renderPetSubRow={(pet) => renderTreatPicker(pet)}
      />
      )}

      {/* 1. MY PETS SUB-TAB: Flip Profit Notes */}
      {activeSubTab === 'my-pets' && myPets.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/60 px-4 py-2.5 text-xs text-emerald-900">
          <span>
            💡 <strong>Tip:</strong> Buying a pet again boosts their value by +10% (half profit to pet, half to previous owner). Release refunds 60%.
          </span>
          <button
            type="button"
            onClick={() => onChangeSubTab('buy-pets')}
            className="font-bold text-[#2563eb] hover:underline cursor-pointer"
          >
            Buy More Pets →
          </button>
        </div>
      )}

      {/* 2. BUY PETS SUB-TAB */}
      {activeSubTab === 'buy-pets' && (
        <div className="space-y-5">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-base font-bold text-slate-900">
                Search Pets
              </h2>
              <button
                type="button"
                onClick={resetSearchFilters}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563eb] hover:underline cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Filters
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {VALUE_TIERS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTier(t.id)}
                  className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    tier === t.id
                      ? 'bg-slate-900 text-white'
                      : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                  Min Value ($)
                </label>
                <input
                  type="number"
                  min={0}
                  value={minValInput}
                  onChange={(e) => setMinValInput(e.target.value)}
                  placeholder="e.g. 500"
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 tabular-nums focus:border-[#2563eb] focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                  Max Value ($)
                </label>
                <input
                  type="number"
                  min={0}
                  value={maxValInput}
                  onChange={(e) => setMaxValInput(e.target.value)}
                  placeholder="e.g. 15000"
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 tabular-nums focus:border-[#2563eb] focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                  Ownership Status
                </label>
                <select
                  value={ownershipFilter}
                  onChange={(e) => setOwnershipFilter(e.target.value as OwnershipFilter)}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-slate-900 focus:border-[#2563eb] focus:bg-white focus:outline-none"
                >
                  <option value="all">All Pets</option>
                  <option value="unowned">Unowned / Free Agents</option>
                  <option value="owned">Owned by Someone</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                  Gender
                </label>
                <select
                  value={genderFilter}
                  onChange={(e) => setGenderFilter(e.target.value as 'All' | Gender)}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-slate-900 focus:border-[#2563eb] focus:bg-white focus:outline-none"
                >
                  <option value="All">All Genders</option>
                  <option value="Woman">Women</option>
                  <option value="Man">Men</option>
                  <option value="Non-binary">Non-binary</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                  Country
                </label>
                <select
                  value={countryFilter}
                  onChange={(e) => setCountryFilter(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-slate-900 focus:border-[#2563eb] focus:bg-white focus:outline-none"
                >
                  <option value="ALL">All Countries</option>
                  {COUNTRY_OPTIONS.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.flag} {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                  Location / Name
                </label>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={locationQuery}
                    onChange={(e) => setLocationQuery(e.target.value)}
                    placeholder="City or name..."
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-8 pr-2.5 text-xs text-slate-900 focus:border-[#2563eb] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                  Sort By
                </label>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortKey)}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-slate-900 focus:border-[#2563eb] focus:bg-white focus:outline-none"
                >
                  <option value="lowest">Lowest Price</option>
                  <option value="highest">Highest Value</option>
                  <option value="active">Recently Active</option>
                </select>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="tabular-nums">
              {filteredBuyPets.length} {filteredBuyPets.length === 1 ? 'pet' : 'pets'} matched
            </span>
            <span>+10% Pet Value · +5% Cash Bonus to Pet · +5% Profit to Owner</span>
          </div>

          {filteredBuyPets.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white px-6 py-14 text-center shadow-xs">
              <p className="font-display text-lg font-bold text-slate-900">
                No pets match those filters
              </p>
              <button
                type="button"
                onClick={resetSearchFilters}
                className="mt-4 rounded-lg bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800 cursor-pointer"
              >
                Show All Pets
              </button>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {filteredBuyPets.map((member) => {
                const isMine = member.ownerId === activeUser.id;
                const owner = member.ownerId ? usersById[member.ownerId] : null;
                const isWished = wishListIds.includes(member.id);
                const canAfford = activeUser.petCash >= member.petValue;
                const nextValue = Math.round(member.petValue * 1.1);
                const bonusToPet = Math.round(member.petValue * 0.05);
                const ownedCount = ownedCountByOwner[member.id] ?? 0;
                const memberStats = getUserAssetStats(member, appState.users);

                return (
                  <article
                    key={member.id}
                    className={`flex flex-col rounded-xl border bg-white p-4 shadow-xs transition-shadow hover:shadow-md ${
                      isMine ? 'border-emerald-300' : 'border-slate-200'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <button
                        type="button"
                        onClick={() => onViewProfile(member.id)}
                        className="shrink-0 cursor-pointer"
                      >
                        <Avatar
                          src={member.avatar}
                          name={member.name}
                          className="h-18 w-18 rounded-xl border border-slate-200"
                          online={isUserVisiblyOnline(member)}
                          showGifBadge
                        />
                      </button>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => onViewProfile(member.id)}
                            className="truncate font-display text-base font-bold text-slate-900 hover:text-[#e11d48] cursor-pointer"
                          >
                            {member.name}
                          </button>
                          <button
                            type="button"
                            onClick={() => onToggleWishList(member.id)}
                            aria-label={isWished ? 'Remove from Wish List' : 'Add to Wish List'}
                            className="shrink-0 rounded-md p-1 text-slate-400 hover:bg-amber-50 hover:text-amber-500 cursor-pointer"
                          >
                            <Star
                              className={`h-4 w-4 ${
                                isWished ? 'fill-amber-400 text-amber-500' : ''
                              }`}
                            />
                          </button>
                        </div>
                        <p className="text-xs text-slate-500">
                          {getCountryMeta(member.countryCode).flag} {member.age} · {member.city} · {member.gender}
                        </p>
                        <p className="mt-0.5 text-[11px] font-medium text-slate-600">
                          Owner:{' '}
                          {isMine ? (
                            <span className="font-bold text-emerald-700">You</span>
                          ) : owner ? (
                            <button
                              type="button"
                              onClick={() => onViewProfile(owner.id)}
                              className="font-semibold text-[#2563eb] hover:underline cursor-pointer"
                            >
                              {owner.name.split(' ')[0]}
                            </button>
                          ) : (
                            <span className="font-semibold text-emerald-700">Free Agent</span>
                          )}
                          <span className="mx-1.5 text-slate-300">·</span>
                          Owns {ownedCount}
                        </p>
                        <div className="mt-1.5">
                          <BadgeStrip achievements={getUserAchievements(member.id)} compact />
                        </div>
                      </div>
                    </div>

                    <div className="mt-2.5">
                      <InterestTags
                        interests={member.interests}
                        activeUserInterests={activeUser.interests}
                        highlightShared
                        maxVisible={3}
                        onSelectTag={onSelectInterest}
                      />
                    </div>

                    <div className="mt-3 rounded-lg bg-slate-50 p-3 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <div className="mb-1">
                            <TierBadge value={member.petValue} compact />
                          </div>
                          <p className="font-display text-xl font-extrabold text-emerald-700">
                            <CashDisplay value={member.petValue} />
                          </p>
                        </div>
                        <div className="text-right text-[11px]">
                          <p className="inline-flex items-center gap-0.5 font-semibold text-slate-700">
                            <TrendingUp className="h-3 w-3 text-emerald-600" />
                            Next: <CashDisplay value={nextValue} />
                          </p>
                          <p className="text-slate-500">
                            Pet bonus: +<CashDisplay value={Math.round((nextValue - member.petValue) * 0.5)} />
                          </p>
                        </div>
                      </div>
                      <div className="grid grid-cols-3 gap-2 border-t border-slate-200 pt-2 text-[11px]">
                        <div>
                          <p className="text-[10px] font-semibold uppercase text-slate-400">Cash</p>
                          <p className="font-bold text-emerald-700">
                            <CashDisplay value={member.petCash} />
                          </p>
                        </div>
                        <div className="text-center">
                          <p className="text-[10px] font-semibold uppercase text-slate-400">Assets</p>
                          <p className="font-bold text-[#2563eb]">
                            <CashDisplay value={memberStats.totalAssets} />
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-[10px] font-semibold uppercase text-slate-400">Ratio</p>
                          <p className="font-bold text-slate-700 tabular-nums">
                            {memberStats.cashToAssetRatio}%
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="mt-3">
                      <PetActionButtons
                        target={member}
                        activeUser={activeUser}
                        isWished={isWished}
                        onBuyPet={onBuyPet}
                        onBuyAgainPet={onBuyAgainPet}
                        onToggleWishList={onToggleWishList}
                      />
                    </div>

                    {isMine && (
                      <button
                        type="button"
                        onClick={() =>
                          setTreatTargetId((prev) => (prev === member.id ? null : member.id))
                        }
                        className="mt-2 inline-flex w-full items-center justify-center gap-1 rounded-lg border border-blue-200 bg-blue-50 py-1.5 text-xs font-bold text-[#2563eb] hover:bg-blue-100 cursor-pointer"
                      >
                        <Gift className="h-3.5 w-3.5" />
                        Give Gift / Treat
                      </button>
                    )}

                    {renderTreatPicker(member)}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 3. WISH LIST SUB-TAB (People You Want to Buy) */}
      {activeSubTab === 'wish-list' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-xs">
            <div>
              <h2 className="inline-flex items-center gap-1.5 font-display text-base font-extrabold text-slate-900">
                <Star className="h-4 w-4 fill-amber-400 text-amber-500" />
                My Wish List ({wishedUsers.length})
              </h2>
              <p className="text-xs text-slate-500">
                Players you&apos;ve saved to buy later · Compare Value, Cash &amp; Assets before poaching
              </p>
            </div>
            <button
              type="button"
              onClick={() => onChangeSubTab('wishers')}
              className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-800 hover:bg-amber-100 cursor-pointer"
            >
              View My Wishers ({wisherUsers.length}) →
            </button>
          </div>

          {wishedUsers.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white px-6 py-14 text-center shadow-xs">
              <Star className="mx-auto h-9 w-9 text-slate-300" />
              <h2 className="mt-3 font-display text-lg font-bold text-slate-900">
                Your Wish List is empty
              </h2>
              <p className="mx-auto mt-1 max-w-sm text-xs text-slate-500">
                Click &ldquo;☆ Add to Wish List&rdquo; on any profile or in Buy Pets to track pets you want to buy later.
              </p>
              <button
                type="button"
                onClick={() => onChangeSubTab('buy-pets')}
                className="mt-4 rounded-lg bg-[#2563eb] px-4 py-2 text-xs font-bold text-white hover:bg-blue-700 cursor-pointer"
              >
                Explore Buy Pets
              </button>
            </div>
          ) : (
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 bg-slate-50 text-[10px] font-bold uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-4 py-2.5">Member</th>
                      <th className="px-3 py-2.5 text-right">Value</th>
                      <th className="px-3 py-2.5 text-right">Cash</th>
                      <th className="px-3 py-2.5 text-right">Assets</th>
                      <th className="px-3 py-2.5">Owner</th>
                      <th className="px-3 py-2.5">Affordability</th>
                      <th className="px-4 py-2.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {wishedUsers.map((member) => {
                      const owner = member.ownerId ? usersById[member.ownerId] : null;
                      const isMine = member.ownerId === activeUser.id;
                      const memberStats = getUserAssetStats(member, appState.users);
                      const requiredCost = isMine
                        ? getBuyAgainCost(member.petValue)
                        : member.petValue;
                      const shortfall = Math.max(0, requiredCost - activeUser.petCash);
                      const canAfford = shortfall === 0;

                      return (
                        <tr key={member.id} className="hover:bg-slate-50/70">
                          <td className="px-4 py-3">
                            <button
                              type="button"
                              onClick={() => onViewProfile(member.id)}
                              className="group flex items-center gap-2.5 text-left cursor-pointer min-w-[160px]"
                            >
                              <Avatar
                                src={member.avatar}
                                name={member.name}
                                className="h-11 w-11 shrink-0 rounded-lg border border-slate-200"
                                online={isUserVisiblyOnline(member)}
                                showGifBadge
                              />
                              <div className="min-w-0">
                                <p className="truncate font-display text-xs font-extrabold text-slate-900 group-hover:text-[#e11d48]">
                                  {member.name}, {member.age}
                                </p>
                                <div className="mt-0.5 flex flex-wrap items-center gap-1">
                                  <span className="text-[10px] text-slate-500">{member.city}</span>
                                  <TierBadge value={member.petValue} compact />
                                </div>
                              </div>
                            </button>
                          </td>
                          <td className="px-3 py-3 text-right font-extrabold text-[#e11d48] whitespace-nowrap">
                            <CashDisplay value={member.petValue} />
                          </td>
                          <td className="px-3 py-3 text-right font-bold text-emerald-700 whitespace-nowrap">
                            <CashDisplay value={member.petCash} />
                          </td>
                          <td className="px-3 py-3 text-right font-bold text-[#2563eb] whitespace-nowrap">
                            <CashDisplay value={memberStats.totalAssets} />
                          </td>
                          <td className="px-3 py-3 whitespace-nowrap">
                            {isMine ? (
                              <span className="font-bold text-emerald-700">You</span>
                            ) : owner ? (
                              <button
                                type="button"
                                onClick={() => onViewProfile(owner.id)}
                                className="font-semibold text-[#2563eb] hover:underline cursor-pointer"
                              >
                                {owner.name.split(' ')[0]}
                              </button>
                            ) : (
                              <span className="font-semibold text-emerald-700">Free Agent</span>
                            )}
                          </td>
                          <td className="px-3 py-3 whitespace-nowrap">
                            {canAfford ? (
                              <span className="font-bold text-emerald-700">
                                ✅ You can afford!
                              </span>
                            ) : (
                              <span className="font-semibold text-slate-500">
                                Need <CashDisplay value={shortfall} className="font-bold text-slate-700" /> more
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex flex-wrap items-center justify-end gap-2">
                              <PetActionButtons
                                target={member}
                                activeUser={activeUser}
                                isWished={true}
                                onBuyPet={onBuyPet}
                                onBuyAgainPet={onBuyAgainPet}
                                onToggleWishList={onToggleWishList}
                                compact
                                hideWishList
                              />
                              <button
                                type="button"
                                onClick={() => onToggleWishList(member.id)}
                                title="Remove from Wish List"
                                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold text-slate-500 hover:bg-rose-50 hover:text-[#e11d48] cursor-pointer"
                              >
                                <X className="h-3 w-3" />
                                Remove
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 3B. WISHERS SUB-TAB (People Who Want to Buy You) */}
      {activeSubTab === 'wishers' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 shadow-xs">
            <div>
              <h2 className="inline-flex items-center gap-1.5 font-display text-base font-extrabold text-slate-900">
                <Star className="h-4 w-4 fill-amber-400 text-amber-500" />
                My Wishers ({wisherUsers.length})
              </h2>
              <p className="text-xs text-slate-600">
                Members who have <strong>you</strong> on their Wish List! Send Luv or a quick message to encourage them to buy you and boost your value.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onChangeSubTab('wish-list')}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              View My Wish List ({wishedUsers.length}) →
            </button>
          </div>

          {wisherUsers.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white px-6 py-14 text-center shadow-xs">
              <Heart className="mx-auto h-9 w-9 text-rose-200" />
              <h2 className="mt-3 font-display text-lg font-bold text-slate-900">
                No Wishers yet
              </h2>
              <p className="mx-auto mt-1 max-w-sm text-xs text-slate-500">
                Send Daily Luv, stay active in Meet Me, or update your avatar with an animated GIF to attract buyers!
              </p>
              <button
                type="button"
                onClick={() => onGoToTab('browse', 'all')}
                className="mt-4 rounded-lg bg-[#e11d48] px-4 py-2 text-xs font-bold text-white hover:bg-rose-700 cursor-pointer"
              >
                Meet Members
              </button>
            </div>
          ) : (
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 bg-slate-50 text-[10px] font-bold uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-4 py-2.5">Wisher</th>
                      <th className="px-3 py-2.5 text-right">Their Cash</th>
                      <th className="px-3 py-2.5 text-right">Their Value</th>
                      <th className="px-3 py-2.5">Current Owner</th>
                      <th className="px-4 py-2.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {wisherUsers.map((wisher) => {
                      const owner = wisher.ownerId ? usersById[wisher.ownerId] : null;
                      const isMine = wisher.ownerId === activeUser.id;
                      const canBuyMeNow = wisher.petCash >= activeUser.petValue;
                      const buyCost = isMine
                        ? getBuyAgainCost(wisher.petValue)
                        : wisher.petValue;

                      return (
                        <tr key={wisher.id} className="hover:bg-slate-50/70">
                          <td className="px-4 py-3">
                            <button
                              type="button"
                              onClick={() => onViewProfile(wisher.id)}
                              className="group flex items-center gap-2.5 text-left cursor-pointer min-w-[160px]"
                            >
                              <Avatar
                                src={wisher.avatar}
                                name={wisher.name}
                                className="h-11 w-11 shrink-0 rounded-lg border border-slate-200"
                                online={isUserVisiblyOnline(wisher)}
                                showGifBadge
                              />
                              <div className="min-w-0">
                                <p className="truncate font-display text-xs font-extrabold text-slate-900 group-hover:text-[#e11d48]">
                                  {wisher.name}, {wisher.age}
                                </p>
                                <div className="mt-0.5 flex flex-wrap items-center gap-1">
                                  <span className="text-[10px] text-slate-500">{wisher.city}</span>
                                  <TierBadge value={wisher.petValue} compact />
                                </div>
                              </div>
                            </button>
                          </td>
                          <td className="px-3 py-3 text-right whitespace-nowrap">
                            <p className="font-extrabold text-emerald-700">
                              <CashDisplay value={wisher.petCash} />
                            </p>
                            <p
                              className={`text-[10px] font-semibold ${
                                canBuyMeNow ? 'text-emerald-600' : 'text-slate-400'
                              }`}
                            >
                              {canBuyMeNow ? 'Can buy you now!' : 'Saving up'}
                            </p>
                          </td>
                          <td className="px-3 py-3 text-right font-extrabold text-[#e11d48] whitespace-nowrap">
                            <CashDisplay value={wisher.petValue} />
                          </td>
                          <td className="px-3 py-3 whitespace-nowrap">
                            {isMine ? (
                              <span className="font-bold text-emerald-700">You</span>
                            ) : owner ? (
                              <button
                                type="button"
                                onClick={() => onViewProfile(owner.id)}
                                className="font-semibold text-[#2563eb] hover:underline cursor-pointer"
                              >
                                {owner.name.split(' ')[0]}
                              </button>
                            ) : (
                              <span className="font-semibold text-emerald-700">Free Agent</span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  isMine ? onBuyAgainPet(wisher.id) : onBuyPet(wisher.id)
                                }
                                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-bold whitespace-nowrap cursor-pointer ${
                                  isMine
                                    ? 'bg-amber-400 text-slate-950 hover:bg-amber-500'
                                    : 'bg-emerald-600 text-white hover:bg-emerald-700'
                                }`}
                              >
                                <PawPrint className="h-3 w-3" />
                                {isMine
                                  ? `Buy Again (+${formatShortCash(buyCost)})`
                                  : `Buy Your Wisher (${formatShortCash(buyCost)})`}
                              </button>
                              <button
                                type="button"
                                onClick={() => onOpenSendLuv(wisher.id)}
                                className="inline-flex items-center gap-1 rounded-lg bg-[#e11d48] px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-rose-700 whitespace-nowrap cursor-pointer"
                              >
                                <Heart className="h-3 w-3" />
                                Send Luv
                              </button>
                              <button
                                type="button"
                                onClick={() => onOpenChat(wisher.id)}
                                className="inline-flex items-center gap-1 rounded-lg bg-[#2563eb] px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-blue-700 whitespace-nowrap cursor-pointer"
                              >
                                <MessageCircle className="h-3 w-3" />
                                Message
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 4. TOP PETS LEADERBOARD */}
      {activeSubTab === 'top-pets' && (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-4 py-3">
            <h2 className="inline-flex items-center gap-1.5 font-display text-base font-bold text-slate-900">
              <Crown className="h-4 w-4 text-amber-500" />
              Top Pets Leaderboard
            </h2>
            <span className="text-xs text-slate-500">Ranked by Pet Value ($)</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 text-[11px] font-bold text-slate-500 bg-slate-50/50">
                <tr>
                  <th className="px-4 py-2.5">Rank</th>
                  <th className="px-4 py-2.5">Pet</th>
                  <th className="px-4 py-2.5">Badges</th>
                  <th className="px-4 py-2.5">Current Owner</th>
                  <th className="px-4 py-2.5 text-right">Pet Value</th>
                  <th className="px-4 py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {topPets.map((member, idx) => {
                  const owner = member.ownerId ? usersById[member.ownerId] : null;
                  const isSelf = member.id === activeUser.id;
                  const isMine = member.ownerId === activeUser.id;

                  return (
                    <tr key={member.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-display font-extrabold text-slate-500 tabular-nums">
                        #{idx + 1}
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => onViewProfile(member.id)}
                          className="flex items-center gap-2.5 text-left cursor-pointer"
                        >
                          <Avatar
                            src={member.avatar}
                            name={member.name}
                            className="h-10 w-10 rounded-full"
                            online={isUserVisiblyOnline(member)}
                            showGifBadge
                          />
                          <div>
                            <p className="font-bold text-slate-900 hover:text-[#e11d48]">
                              {member.name}
                            </p>
                            <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                              <span>{member.age} · {member.city}</span>
                              <TierBadge value={member.petValue} compact />
                            </div>
                          </div>
                        </button>
                      </td>
                      <td className="px-4 py-3">
                        <BadgeStrip achievements={getUserAchievements(member.id)} compact />
                      </td>
                      <td className="px-4 py-3 text-xs">
                        {owner ? (
                          <button
                            type="button"
                            onClick={() => onViewProfile(owner.id)}
                            className="font-semibold text-[#2563eb] hover:underline cursor-pointer"
                          >
                            {owner.id === activeUser.id ? 'You' : owner.name}
                          </button>
                        ) : (
                          <span className="font-semibold text-emerald-700">Unowned</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right font-display font-extrabold text-emerald-700">
                        <CashDisplay value={member.petValue} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        {isSelf ? (
                          <span className="text-xs text-slate-400">You</span>
                        ) : (
                          <div className="inline-flex justify-end">
                            <PetActionButtons
                              target={member}
                              activeUser={activeUser}
                              isWished={wishListIds.includes(member.id)}
                              onBuyPet={onBuyPet}
                              onBuyAgainPet={onBuyAgainPet}
                              onToggleWishList={onToggleWishList}
                              compact
                              hideWishList
                            />
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 5. PET ACTIVITY LEDGER */}
      {activeSubTab === 'activity' && (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-4 py-3">
            <h2 className="inline-flex items-center gap-1.5 font-display text-base font-bold text-slate-900">
              <History className="h-4 w-4 text-[#2563eb]" />
              Pet Activity Ledger
            </h2>
            <span className="text-xs text-slate-500 tabular-nums">
              {sortedActivity.length} recorded transactions
            </span>
          </div>

          {sortedActivity.length === 0 ? (
            <p className="p-8 text-center text-sm text-slate-500">
              No pet activity yet. Buy, flip, treat, or release a pet to see ledger entries!
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {sortedActivity.map((entry) => {
                const actor = usersById[entry.actorId];
                const target = usersById[entry.targetId];
                const prevOwner = entry.previousOwnerId
                  ? usersById[entry.previousOwnerId]
                  : null;
                if (!actor || !target) return null;

                return (
                  <div
                    key={entry.id}
                    className="flex flex-col gap-2 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <Avatar src={target.avatar} name={target.name} className="h-10 w-10 rounded-lg" />
                      <div className="min-w-0">
                        <p className="text-sm text-slate-800 leading-snug">
                          {entry.type === 'buy' && (
                            <>
                              <button
                                type="button"
                                onClick={() => onViewProfile(actor.id)}
                                className="font-bold text-slate-900 hover:text-[#e11d48] cursor-pointer"
                              >
                                {actor.name}
                              </button>{' '}
                              bought{' '}
                              <button
                                type="button"
                                onClick={() => onViewProfile(target.id)}
                                className="font-bold text-[#2563eb] hover:underline cursor-pointer"
                              >
                                {target.name}
                              </button>{' '}
                              for{' '}
                              <strong className="tabular-nums">{formatCash(entry.amount)}</strong>
                              {prevOwner ? ` from ${prevOwner.name}` : ' (free agent)'}.
                            </>
                          )}
                          {entry.type === 'buy_again' && (
                            <>
                              <button
                                type="button"
                                onClick={() => onViewProfile(actor.id)}
                                className="font-bold text-slate-900 hover:text-[#e11d48] cursor-pointer"
                              >
                                {actor.name}
                              </button>{' '}
                              used <strong>Buy Again</strong> on{' '}
                              <button
                                type="button"
                                onClick={() => onViewProfile(target.id)}
                                className="font-bold text-[#2563eb] hover:underline cursor-pointer"
                              >
                                {target.name}
                              </button>{' '}
                              paying the 10% difference of{' '}
                              <strong className="text-amber-700 tabular-nums">
                                <CashDisplay value={entry.amount} />
                              </strong>
                              .
                            </>
                          )}
                          {entry.type === 'sell' && (
                            <>
                              <button
                                type="button"
                                onClick={() => onViewProfile(actor.id)}
                                className="font-bold text-slate-900 hover:text-[#e11d48] cursor-pointer"
                              >
                                {actor.name}
                              </button>{' '}
                              released{' '}
                              <button
                                type="button"
                                onClick={() => onViewProfile(target.id)}
                                className="font-bold text-[#2563eb] hover:underline cursor-pointer"
                              >
                                {target.name}
                              </button>{' '}
                              for a 60% refund of{' '}
                              <strong className="text-emerald-700 tabular-nums">
                                {formatCash(entry.amount)}
                              </strong>
                              .
                            </>
                          )}
                          {entry.type === 'treat' && (
                            <>
                              <button
                                type="button"
                                onClick={() => onViewProfile(actor.id)}
                                className="font-bold text-slate-900 hover:text-[#e11d48] cursor-pointer"
                              >
                                {actor.name}
                              </button>{' '}
                              gave {entry.treatEmoji}{' '}
                              <strong>{entry.treatName}</strong> to{' '}
                              <button
                                type="button"
                                onClick={() => onViewProfile(target.id)}
                                className="font-bold text-[#2563eb] hover:underline cursor-pointer"
                              >
                                {target.name}
                              </button>{' '}
                              (paid{' '}
                              <strong className="tabular-nums">
                                {entry.currency === 'cash'
                                  ? formatCash(entry.amount)
                                  : `🪙 ${entry.amount} Gold`}
                              </strong>
                              ).
                            </>
                          )}
                        </p>

                        <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                          New Value: <strong className="text-emerald-700">{formatCash(entry.newValue)}</strong>
                          {typeof entry.petBonus === 'number' && (
                            <> · Pet 5% Bonus: +{formatCash(entry.petBonus)}</>
                          )}
                          {typeof entry.ownerPayout === 'number' && prevOwner && (
                            <>
                              {' '}
                              · {prevOwner.name.split(' ')[0]} Payout: {formatCash(entry.ownerPayout)} (+
                              {formatCash(entry.ownerProfit ?? 0)} profit)
                            </>
                          )}
                        </p>
                      </div>
                    </div>

                    <span className="shrink-0 text-[11px] font-medium text-slate-400 tabular-nums">
                      {formatRelativeTime(entry.createdAt)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 6. ACHIEVEMENTS & BADGES SUB-TAB */}
      {activeSubTab === 'achievements' && (
        <div className="space-y-5">
          {/* Summary Banner */}
          <div className="flex flex-col gap-4 rounded-xl border border-amber-200 bg-gradient-to-r from-amber-50 via-white to-rose-50 p-5 shadow-xs sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-400 text-slate-900 shadow-xs">
                <Award className="h-6 w-6" />
              </div>
              <div>
                <h2 className="font-display text-lg font-extrabold text-slate-900">
                  Achievements &amp; Badges ({unlockedTotal} / {activeUserAchievements.length})
                </h2>
                <p className="text-xs text-slate-600">
                  Each badge you unlock automatically rewards{' '}
                  <strong className="text-emerald-700">+$2,500 Pet Cash</strong> to your wallet and displays on your profile!
                </p>
              </div>
            </div>
            <div className="text-left sm:text-right shrink-0">
              <p className="text-[11px] font-semibold text-slate-500">Bonuses Earned</p>
              <p className="font-display text-2xl font-extrabold text-emerald-700 tabular-nums">
                {formatCash(totalRewardsEarned)}
              </p>
            </div>
          </div>

          {/* Showcase Strip */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <BadgeStrip achievements={activeUserAchievements} label="Your Showcase Strip" />
          </div>

          {/* Progress Cards */}
          <div className="grid gap-4 md:grid-cols-2">
            {activeUserAchievements.map((badge) => (
              <article
                key={badge.id}
                className={`flex flex-col justify-between rounded-xl border p-5 shadow-xs transition-shadow ${
                  badge.unlocked
                    ? 'border-amber-300 bg-gradient-to-br from-amber-50/50 to-white'
                    : 'border-slate-200 bg-white'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span
                        className={`flex h-12 w-12 items-center justify-center rounded-xl text-2xl ${
                          badge.unlocked
                            ? 'bg-amber-100 shadow-2xs'
                            : 'bg-slate-100 opacity-50 grayscale'
                        }`}
                      >
                        {badge.emoji}
                      </span>
                      <div>
                        <h3 className="font-display text-lg font-bold text-slate-900">
                          {badge.name}
                        </h3>
                        <p className="text-xs text-slate-500">{badge.howToUnlock}</p>
                      </div>
                    </div>
                    <span
                      className={`shrink-0 text-xs font-bold tabular-nums ${
                        badge.unlocked ? 'text-emerald-700' : 'text-slate-500'
                      }`}
                    >
                      {badge.unlocked ? 'Unlocked ✓' : `+$${badge.rewardCash.toLocaleString()}`}
                    </span>
                  </div>

                  {/* Progress Bar */}
                  <div className="mt-4 space-y-1.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-medium text-slate-600">{badge.displayProgress}</span>
                      <span className="font-bold text-slate-900 tabular-nums">
                        {badge.percent}%
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          badge.unlocked ? 'bg-emerald-500' : 'bg-[#e11d48]'
                        }`}
                        style={{ width: `${badge.percent}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                  <span className="text-xs text-slate-500">
                    {badge.unlocked
                      ? `Reward claimed: +${formatCash(badge.rewardCash)} Pet Cash`
                      : `Reward on unlock: +${formatCash(badge.rewardCash)}`}
                  </span>
                  {!badge.unlocked && (
                    <button
                      type="button"
                      onClick={() => onGoToTab(badge.actionTab, badge.actionSubTab)}
                      className="text-xs font-bold text-[#2563eb] hover:underline cursor-pointer"
                    >
                      {badge.actionLabel} →
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        </div>
      )}
      {/* 7. COMPETITIVE LEADERBOARDS SUB-TAB */}
      {activeSubTab === 'leaderboards' && (
        <LeaderboardsPanel
          state={appState}
          visibleUsers={users}
          usersById={usersById}
          activeUser={activeUser}
          wishListIds={wishListIds}
          onViewProfile={onViewProfile}
          onBuyPet={onBuyPet}
          onBuyAgainPet={onBuyAgainPet}
          onToggleWishList={onToggleWishList}
        />
      )}
      </PetsClassicShell>
    </section>
  );
}
