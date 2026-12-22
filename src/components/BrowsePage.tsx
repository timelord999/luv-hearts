import { useMemo, useState } from 'react';
import { MessageCircle, PawPrint, Search, X } from 'lucide-react';
import { POPULAR_INTERESTS } from '../data/seedData';
import type { BrowseSubTab, Gender, UserProfile } from '../types';
import { isUserVisiblyOnline } from '../utils/storage';
import { Avatar } from './Avatar';
import { CashDisplay } from './CashDisplay';
import { TierBadge } from './TierBadge';

interface BrowsePageProps {
  activeSubTab: BrowseSubTab;
  users: UserProfile[];
  activeUser: UserProfile;
  selectedInterest: string | null;
  onClearInterest: () => void;
  onSelectInterest: (tag: string) => void;
  onViewProfile: (userId: string) => void;
  onOpenChat: (userId: string) => void;
  onBuyPet: (userId: string) => void;
  onBuyAgainPet: (userId: string) => void;
  getUserLuvCount: (userId: string) => number;
  onOpenSendLuv: (userId: string) => void;
}

export function BrowsePage({
  activeSubTab,
  users,
  activeUser,
  selectedInterest,
  onClearInterest,
  onSelectInterest,
  onViewProfile,
  onOpenChat,
  onBuyPet,
  onBuyAgainPet,
  getUserLuvCount,
  onOpenSendLuv,
}: BrowsePageProps) {
  const [genderFilter, setGenderFilter] = useState<'All' | Gender>('All');
  const [minAge, setMinAge] = useState(18);
  const [maxAge, setMaxAge] = useState(65);
  const [cityFilter, setCityFilter] = useState('');
  const [onlineOnly, setOnlineOnly] = useState(false);

  const availableCities = useMemo(() => {
    const set = new Set<string>();
    users.forEach((u) => set.add(u.city));
    return Array.from(set).sort();
  }, [users]);

  const activeInterestSet = useMemo(
    () => new Set(activeUser.interests.map((t) => t.toLowerCase())),
    [activeUser.interests]
  );

  const filteredUsers = useMemo(() => {
    const qCity = cityFilter.trim().toLowerCase();
    const interestLower = selectedInterest?.toLowerCase();

    const list = users.filter((u) => {
      if (u.id === activeUser.id) return false;
      if (activeSubTab === 'online' && !isUserVisiblyOnline(u)) return false;
      if (
        activeSubTab === 'shared' &&
        !u.interests.some((tag) => activeInterestSet.has(tag.toLowerCase()))
      ) {
        return false;
      }
      if (genderFilter !== 'All' && u.gender !== genderFilter) return false;
      if (u.age < minAge || u.age > maxAge) return false;
      if (onlineOnly && !isUserVisiblyOnline(u)) return false;
      if (
        interestLower &&
        !u.interests.some((tag) => tag.toLowerCase() === interestLower)
      ) {
        return false;
      }
      if (qCity && u.city.toLowerCase() !== qCity && !u.city.toLowerCase().includes(qCity)) {
        return false;
      }
      return true;
    });

    if (activeSubTab === 'new') {
      return [...list].sort((a, b) => b.joinedAt - a.joinedAt);
    }
    if (activeSubTab === 'shared') {
      return [...list].sort((a, b) => {
        const aShared = a.interests.filter((t) => activeInterestSet.has(t.toLowerCase())).length;
        const bShared = b.interests.filter((t) => activeInterestSet.has(t.toLowerCase())).length;
        return bShared - aShared;
      });
    }
    return list;
  }, [
    users,
    activeUser.id,
    activeSubTab,
    activeInterestSet,
    genderFilter,
    minAge,
    maxAge,
    cityFilter,
    onlineOnly,
    selectedInterest,
  ]);

  const hasFilters =
    genderFilter !== 'All' ||
    minAge !== 18 ||
    maxAge !== 65 ||
    cityFilter !== '' ||
    onlineOnly ||
    Boolean(selectedInterest);

  return (
    <section className="space-y-4">
      {/* Top Horizontal Filter Bar */}
      <div className="rounded-lg border border-slate-200 bg-white p-3 shadow-2xs">
        <div className="flex flex-wrap items-center gap-2">
          {/* Gender */}
          <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-600">
            <span>Gender:</span>
            <select
              value={genderFilter}
              onChange={(e) => setGenderFilter(e.target.value as 'All' | Gender)}
              className="rounded border border-slate-300 bg-slate-50 px-2 py-1 text-xs font-semibold text-slate-900 focus:border-[#2563eb] focus:outline-none"
            >
              <option value="All">All</option>
              <option value="Woman">Women</option>
              <option value="Man">Men</option>
              <option value="Non-binary">Non-binary</option>
            </select>
          </label>

          {/* Age Range */}
          <div className="flex items-center gap-1 text-xs font-semibold text-slate-600">
            <span>Age:</span>
            <input
              type="number"
              min={18}
              max={maxAge}
              value={minAge}
              onChange={(e) => setMinAge(Math.max(18, parseInt(e.target.value, 10) || 18))}
              aria-label="Minimum age"
              className="w-12 rounded border border-slate-300 bg-slate-50 px-1.5 py-1 text-center text-xs tabular-nums text-slate-900"
            />
            <span>–</span>
            <input
              type="number"
              min={minAge}
              max={99}
              value={maxAge}
              onChange={(e) => setMaxAge(Math.min(99, parseInt(e.target.value, 10) || 65))}
              aria-label="Maximum age"
              className="w-12 rounded border border-slate-300 bg-slate-50 px-1.5 py-1 text-center text-xs tabular-nums text-slate-900"
            />
          </div>

          {/* City */}
          <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-600">
            <Search className="h-3.5 w-3.5 text-slate-400" />
            <select
              value={cityFilter}
              onChange={(e) => setCityFilter(e.target.value)}
              aria-label="Filter by city"
              className="rounded border border-slate-300 bg-slate-50 px-2 py-1 text-xs font-semibold text-slate-900 focus:border-[#2563eb] focus:outline-none"
            >
              <option value="">All Cities</option>
              {availableCities.map((city) => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
            </select>
          </label>

          {/* Interest Tag */}
          <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-600">
            <span>Interest:</span>
            <select
              value={selectedInterest ?? ''}
              onChange={(e) =>
                e.target.value ? onSelectInterest(e.target.value) : onClearInterest()
              }
              aria-label="Filter by interest tag"
              className="rounded border border-slate-300 bg-slate-50 px-2 py-1 text-xs font-semibold text-slate-900 focus:border-[#2563eb] focus:outline-none"
            >
              <option value="">Any Tag</option>
              {POPULAR_INTERESTS.map((tag) => (
                <option key={tag} value={tag}>
                  #{tag}
                </option>
              ))}
            </select>
          </label>

          {/* Online Only Toggle */}
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100">
            <input
              type="checkbox"
              checked={onlineOnly}
              onChange={(e) => setOnlineOnly(e.target.checked)}
              className="accent-emerald-600"
            />
            <span>Online Only</span>
          </label>

          <span className="ml-auto text-[11px] font-medium text-slate-500 tabular-nums">
            {filteredUsers.length} {filteredUsers.length === 1 ? 'person' : 'people'}
          </span>

          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setGenderFilter('All');
                setMinAge(18);
                setMaxAge(65);
                setCityFilter('');
                setOnlineOnly(false);
                onClearInterest();
              }}
              className="inline-flex items-center gap-0.5 text-xs font-bold text-[#e11d48] hover:underline cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
              Reset
            </button>
          )}
        </div>
      </div>

      {/* 4-Column Dense Square Photo Grid */}
      {filteredUsers.length === 0 ? (
        <div className="rounded-lg border border-slate-200 bg-white px-6 py-14 text-center">
          <p className="font-display text-lg font-bold text-slate-900">
            No people match those filters
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Try widening your age range, changing city, or clearing the interest tag.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {filteredUsers.map((user) => {
            const luvCount = getUserLuvCount(user.id);
            const isMyPet = user.ownerId === activeUser.id;
            const online = isUserVisiblyOnline(user);

            return (
              <article
                key={user.id}
                className="group overflow-hidden rounded-lg border border-slate-200 bg-white shadow-2xs transition-shadow hover:shadow-md"
              >
                {/* Square Photo */}
                <div className="relative aspect-square w-full overflow-hidden bg-slate-100">
                  <button
                    type="button"
                    onClick={() => onViewProfile(user.id)}
                    className="block h-full w-full cursor-pointer"
                  >
                    <Avatar
                      src={user.avatar}
                      name={user.name}
                      className="h-full w-full"
                      imgClassName="object-cover object-top transition-transform duration-300 group-hover:scale-[1.04]"
                      showGifBadge
                      gifBadgeClassName="bottom-1.5 left-1.5 sm:transition-opacity sm:group-hover:opacity-0"
                    />
                  </button>

                  {online && (
                    <span className="pointer-events-none absolute left-2 top-2 inline-flex items-center gap-1 rounded bg-white/95 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 shadow-2xs">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                      Online
                    </span>
                  )}

                  <span
                    title={`${luvCount} Luvs received`}
                    className="pointer-events-none absolute right-2 top-2 rounded bg-rose-600/90 px-1.5 py-0.5 text-[10px] font-bold text-white tabular-nums"
                  >
                    💖 {luvCount}
                  </span>

                  {/* Hover Quick Overlay Bar */}
                  <div className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-1.5 bg-gradient-to-t from-black/80 via-black/45 to-transparent p-2 opacity-95 sm:opacity-0 sm:transition-opacity sm:group-hover:opacity-100">
                    <button
                      type="button"
                      onClick={() => onOpenChat(user.id)}
                      title={`Message ${user.name}`}
                      className="flex h-7 w-7 items-center justify-center rounded bg-[#2563eb] text-white shadow-sm hover:bg-blue-700 cursor-pointer"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenSendLuv(user.id)}
                      title={`Send Luv to ${user.name}`}
                      className="flex h-7 w-7 items-center justify-center rounded bg-[#e11d48] text-xs text-white shadow-sm hover:bg-rose-700 cursor-pointer"
                    >
                      💖
                    </button>
                    <button
                      type="button"
                      onClick={() => (isMyPet ? onBuyAgainPet(user.id) : onBuyPet(user.id))}
                      title={isMyPet ? `Buy Again (${user.name})` : `Buy ${user.name} as a Pet`}
                      className={`flex h-7 w-7 items-center justify-center rounded shadow-sm cursor-pointer ${
                        isMyPet
                          ? 'bg-amber-400 text-slate-950 hover:bg-amber-500'
                          : 'bg-emerald-600 text-white hover:bg-emerald-700'
                      }`}
                    >
                      <PawPrint className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Compact Card Info + Always-Visible Action Strip */}
                <div className="p-2.5 space-y-1.5">
                  <div className="flex items-baseline justify-between gap-1">
                    <button
                      type="button"
                      onClick={() => onViewProfile(user.id)}
                      className="truncate text-xs font-extrabold text-[#2563eb] hover:underline cursor-pointer"
                    >
                      {user.name}, {user.age}
                    </button>
                    <TierBadge value={user.petValue} compact />
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span className="truncate">{user.city}</span>
                    <CashDisplay value={user.petValue} className="font-bold text-emerald-700 shrink-0" />
                  </div>

                  <div className="grid grid-cols-3 gap-1 border-t border-slate-100 pt-1.5">
                    <button
                      type="button"
                      onClick={() => onOpenChat(user.id)}
                      className="inline-flex items-center justify-center gap-0.5 rounded bg-blue-50 py-1 text-[10px] font-bold text-[#2563eb] hover:bg-blue-100 cursor-pointer"
                    >
                      <MessageCircle className="h-3 w-3" />
                      Msg
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenSendLuv(user.id)}
                      className="inline-flex items-center justify-center gap-0.5 rounded bg-rose-50 py-1 text-[10px] font-bold text-[#e11d48] hover:bg-rose-100 cursor-pointer"
                    >
                      💖 Luv
                    </button>
                    <button
                      type="button"
                      onClick={() => (isMyPet ? onBuyAgainPet(user.id) : onBuyPet(user.id))}
                      className={`inline-flex items-center justify-center gap-0.5 rounded py-1 text-[10px] font-bold cursor-pointer ${
                        isMyPet
                          ? 'bg-amber-100 text-amber-900 hover:bg-amber-200'
                          : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                      }`}
                    >
                      {isMyPet ? 'Boost' : 'Buy'}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
