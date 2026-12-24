import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, MessageCircle } from 'lucide-react';
import { POPULAR_INTERESTS } from '../data/seedData';
import type { BrowseSubTab, Gender, UserProfile } from '../types';
import { COUNTRY_OPTIONS, getCountryMeta } from '../utils/leaderboards';
import { isUserVisiblyOnline } from '../utils/storage';
import { Avatar } from './Avatar';
import { CashDisplay } from './CashDisplay';
import { TierBadge } from './TierBadge';

interface BrowsePageProps {
  activeSubTab: BrowseSubTab;
  users: UserProfile[];
  activeUser: UserProfile;
  wishListIds: string[];
  selectedInterest: string | null;
  onClearInterest: () => void;
  onSelectInterest: (tag: string) => void;
  onViewProfile: (userId: string) => void;
  onOpenChat: (userId: string) => void;
  onBuyPet: (userId: string) => void;
  onBuyAgainPet: (userId: string) => void;
  onToggleWishList: (userId: string) => void;
  getUserLuvCount: (userId: string) => number;
  onOpenSendLuv: (userId: string) => void;
}

type PriceRangeKey = 'all' | 'affordable' | '0-10000' | '10000-1000000' | '1000000-50000000' | '50000000+';
type BrowseSortKey = 'active' | 'price_asc' | 'price_desc' | 'newest';

const PER_PAGE = 20;

export function BrowsePage({
  activeSubTab,
  users,
  activeUser,
  wishListIds,
  selectedInterest,
  onClearInterest,
  onSelectInterest,
  onViewProfile,
  onOpenChat,
  onBuyPet,
  onBuyAgainPet,
  onToggleWishList,
  getUserLuvCount,
  onOpenSendLuv,
}: BrowsePageProps) {
  const [genderFilter, setGenderFilter] = useState<'all' | Gender>('all');
  const [minAge, setMinAge] = useState(18);
  const [maxAge, setMaxAge] = useState(65);
  const [countryFilter, setCountryFilter] = useState<string>('ALL');
  const [cityFilter, setCityFilter] = useState('');
  const [priceRange, setPriceRange] = useState<PriceRangeKey>('all');
  const [onlineOnly, setOnlineOnly] = useState(false);
  const [hasPhotoOnly, setHasPhotoOnly] = useState(false);
  const [unownedOnly, setUnownedOnly] = useState(false);
  const [sortBy, setSortBy] = useState<BrowseSortKey>(
    activeSubTab === 'new' ? 'newest' : 'active'
  );
  const [page, setPage] = useState(1);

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
      if (genderFilter !== 'all' && u.gender !== genderFilter) return false;
      if (u.age < minAge || u.age > maxAge) return false;
      if (countryFilter !== 'ALL' && (u.countryCode || 'GB').toUpperCase() !== countryFilter) {
        return false;
      }
      if (qCity && u.city.toLowerCase() !== qCity && !u.city.toLowerCase().includes(qCity)) {
        return false;
      }
      if (priceRange === 'affordable' && u.petValue > activeUser.petCash) return false;
      if (priceRange === '0-10000' && u.petValue > 10_000) return false;
      if (priceRange === '10000-1000000' && (u.petValue < 10_000 || u.petValue > 1_000_000)) {
        return false;
      }
      if (
        priceRange === '1000000-50000000' &&
        (u.petValue < 1_000_000 || u.petValue > 50_000_000)
      ) {
        return false;
      }
      if (priceRange === '50000000+' && u.petValue < 50_000_000) return false;
      if (onlineOnly && !isUserVisiblyOnline(u)) return false;
      if (hasPhotoOnly && !u.avatar) return false;
      if (unownedOnly && u.ownerId !== null) return false;
      if (
        interestLower &&
        !u.interests.some((tag) => tag.toLowerCase() === interestLower)
      ) {
        return false;
      }
      return true;
    });

    const sorted = [...list];
    if (activeSubTab === 'shared') {
      sorted.sort((a, b) => {
        const aShared = a.interests.filter((t) => activeInterestSet.has(t.toLowerCase())).length;
        const bShared = b.interests.filter((t) => activeInterestSet.has(t.toLowerCase())).length;
        return bShared - aShared;
      });
    } else if (sortBy === 'price_asc') {
      sorted.sort((a, b) => a.petValue - b.petValue);
    } else if (sortBy === 'price_desc') {
      sorted.sort((a, b) => b.petValue - a.petValue);
    } else if (sortBy === 'newest' || activeSubTab === 'new') {
      sorted.sort((a, b) => b.joinedAt - a.joinedAt);
    } else {
      sorted.sort((a, b) => b.lastActiveAt - a.lastActiveAt);
    }
    return sorted;
  }, [
    users,
    activeUser.id,
    activeUser.petCash,
    activeSubTab,
    activeInterestSet,
    genderFilter,
    minAge,
    maxAge,
    countryFilter,
    cityFilter,
    priceRange,
    onlineOnly,
    hasPhotoOnly,
    unownedOnly,
    selectedInterest,
    sortBy,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const pageUsers = filteredUsers.slice((safePage - 1) * PER_PAGE, safePage * PER_PAGE);

  function resetBrowseFilters() {
    setGenderFilter('all');
    setMinAge(18);
    setMaxAge(65);
    setCountryFilter('ALL');
    setCityFilter('');
    setPriceRange('all');
    setOnlineOnly(false);
    setHasPhotoOnly(false);
    setUnownedOnly(false);
    setSortBy('active');
    setPage(1);
    onClearInterest();
  }

  return (
    <section className="grid grid-cols-1 gap-3 md:grid-cols-[220px_minmax(0,1fr)] items-start text-[12px] text-[#333333]">
      {/* LEFT FILTER SIDEBAR (Classic Tagged Style) */}
      <aside className="overflow-hidden rounded-[3px] border border-[#d4d4d4] bg-white">
        <div className="flex items-center justify-between border-b border-[#d4d4d4] bg-gradient-to-b from-[#f9f9f9] to-[#ececec] px-2.5 py-1.5 font-bold text-[#222222]">
          <span>Filter Hearts</span>
          <button
            type="button"
            onClick={resetBrowseFilters}
            className="text-[11px] font-normal text-[#0066cc] hover:underline cursor-pointer"
          >
            Reset
          </button>
        </div>

        <div className="space-y-2.5 p-2.5">
          <div>
            <label htmlFor="browse-gender" className="mb-1 block text-[11px] font-bold text-[#444444]">
              Show Me:
            </label>
            <select
              id="browse-gender"
              value={genderFilter}
              onChange={(e) => {
                setGenderFilter(e.target.value as 'all' | Gender);
                setPage(1);
              }}
              className="w-full rounded-[2px] border border-[#bbbbbb] bg-white px-1.5 py-1 text-[11px] text-[#333333] focus:border-[#ff4d88] focus:outline-none"
            >
              <option value="all">Everyone</option>
              <option value="Woman">Women</option>
              <option value="Man">Men</option>
              <option value="Non-binary">Non-binary</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-bold text-[#444444]">
              Age Range:
            </label>
            <div className="flex items-center gap-1.5">
              <input
                type="number"
                min={18}
                max={maxAge}
                value={minAge}
                onChange={(e) => {
                  setMinAge(Math.max(18, parseInt(e.target.value, 10) || 18));
                  setPage(1);
                }}
                aria-label="Minimum age"
                className="w-14 rounded-[2px] border border-[#bbbbbb] bg-white px-1.5 py-1 text-[11px] tabular-nums"
              />
              <span className="text-[11px] text-[#666666]">to</span>
              <input
                type="number"
                min={minAge}
                max={99}
                value={maxAge}
                onChange={(e) => {
                  setMaxAge(Math.min(99, parseInt(e.target.value, 10) || 65));
                  setPage(1);
                }}
                aria-label="Maximum age"
                className="w-14 rounded-[2px] border border-[#bbbbbb] bg-white px-1.5 py-1 text-[11px] tabular-nums"
              />
            </div>
          </div>

          <div>
            <label htmlFor="browse-country" className="mb-1 block text-[11px] font-bold text-[#444444]">
              Country:
            </label>
            <select
              id="browse-country"
              value={countryFilter}
              onChange={(e) => {
                setCountryFilter(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-[2px] border border-[#bbbbbb] bg-white px-1.5 py-1 text-[11px] text-[#333333] focus:border-[#ff4d88] focus:outline-none"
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
            <label htmlFor="browse-city" className="mb-1 block text-[11px] font-bold text-[#444444]">
              City:
            </label>
            <select
              id="browse-city"
              value={cityFilter}
              onChange={(e) => {
                setCityFilter(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-[2px] border border-[#bbbbbb] bg-white px-1.5 py-1 text-[11px] text-[#333333] focus:border-[#ff4d88] focus:outline-none"
            >
              <option value="">All Cities</option>
              {availableCities.map((city) => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="browse-price" className="mb-1 block text-[11px] font-bold text-[#444444]">
              Price Range ($):
            </label>
            <select
              id="browse-price"
              value={priceRange}
              onChange={(e) => {
                setPriceRange(e.target.value as PriceRangeKey);
                setPage(1);
              }}
              className="w-full rounded-[2px] border border-[#bbbbbb] bg-white px-1.5 py-1 text-[11px] text-[#333333] focus:border-[#ff4d88] focus:outline-none"
            >
              <option value="all">All Prices</option>
              <option value="affordable">Within My Budget</option>
              <option value="0-10000">Under $10K</option>
              <option value="10000-1000000">$10K – $1M</option>
              <option value="1000000-50000000">$1M – $50M</option>
              <option value="50000000+">$50M+</option>
            </select>
          </div>

          <div>
            <label htmlFor="browse-interest" className="mb-1 block text-[11px] font-bold text-[#444444]">
              Interest Tag:
            </label>
            <select
              id="browse-interest"
              value={selectedInterest ?? ''}
              onChange={(e) => {
                if (e.target.value) {
                  onSelectInterest(e.target.value);
                } else {
                  onClearInterest();
                }
                setPage(1);
              }}
              className="w-full rounded-[2px] border border-[#bbbbbb] bg-white px-1.5 py-1 text-[11px] text-[#333333] focus:border-[#ff4d88] focus:outline-none"
            >
              <option value="">Any Tag</option>
              {POPULAR_INTERESTS.map((tag) => (
                <option key={tag} value={tag}>
                  #{tag}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1 border-t border-[#eeeeee] pt-2 text-[11px]">
            <label className="flex cursor-pointer items-center gap-1.5">
              <input
                type="checkbox"
                checked={onlineOnly}
                onChange={(e) => {
                  setOnlineOnly(e.target.checked);
                  setPage(1);
                }}
              />
              <span>Online Now Only</span>
            </label>
            <label className="flex cursor-pointer items-center gap-1.5">
              <input
                type="checkbox"
                checked={hasPhotoOnly}
                onChange={(e) => {
                  setHasPhotoOnly(e.target.checked);
                  setPage(1);
                }}
              />
              <span>Has Profile Photo</span>
            </label>
            <label className="flex cursor-pointer items-center gap-1.5">
              <input
                type="checkbox"
                checked={unownedOnly}
                onChange={(e) => {
                  setUnownedOnly(e.target.checked);
                  setPage(1);
                }}
              />
              <span>Unowned Hearts Only</span>
            </label>
          </div>

          <button
            type="button"
            onClick={() => setPage(1)}
            className="w-full rounded-[2px] border border-[#cc6600] bg-gradient-to-b from-[#ff9900] to-[#e67300] py-1.5 text-[11px] font-bold text-white hover:from-[#e67300] hover:to-[#cc6600] cursor-pointer"
          >
            Search Hearts
          </button>
        </div>
      </aside>

      {/* MAIN BROWSE RESULTS COLUMN */}
      <main className="overflow-hidden rounded-[3px] border border-[#d4d4d4] bg-white">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#d4d4d4] bg-gradient-to-b from-[#f9f9f9] to-[#ececec] px-2.5 py-1.5">
          <span className="font-bold text-[#222222] tabular-nums">
            Browse Hearts ({filteredUsers.length.toLocaleString()}{' '}
            {filteredUsers.length === 1 ? 'match' : 'matches'})
          </span>
          <label className="flex items-center gap-1.5 text-[11px] font-normal text-[#555555]">
            <span>Sort:</span>
            <select
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value as BrowseSortKey);
                setPage(1);
              }}
              className="rounded-[2px] border border-[#bbbbbb] bg-white px-1.5 py-0.5 text-[11px] text-[#333333]"
            >
              <option value="active">Recently Active</option>
              <option value="price_asc">Lowest Price</option>
              <option value="price_desc">Highest Value</option>
              <option value="newest">Newest Members</option>
            </select>
          </label>
        </div>

        <div className="p-2.5">
          {pageUsers.length === 0 ? (
            <div className="py-14 text-center">
              <p className="text-sm font-bold text-[#222222]">No Hearts match those filters</p>
              <p className="mt-1 text-[11px] text-[#777777]">
                Try widening your age range, price range, or resetting the filters on the left.
              </p>
              <button
                type="button"
                onClick={resetBrowseFilters}
                className="mt-3 rounded-[2px] border border-[#bbbbbb] bg-gradient-to-b from-white to-[#e6e6e6] px-3 py-1 text-[11px] font-bold text-[#333333] hover:bg-[#e0e0e0] cursor-pointer"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
              {pageUsers.map((user) => {
                const luvCount = getUserLuvCount(user.id);
                const isMyPet = user.ownerId === activeUser.id;
                const isWished = wishListIds.includes(user.id);
                const online = isUserVisiblyOnline(user);
                const country = getCountryMeta(user.countryCode);

                return (
                  <article
                    key={user.id}
                    className="group rounded-[2px] border border-[#dcdcdc] bg-[#fafafa] p-1.5 text-center transition-colors hover:border-[#ff4d88] hover:bg-white"
                  >
                    {/* Square Photo + Online Dot */}
                    <div className="relative mb-1.5 aspect-square w-full overflow-hidden border border-[#cccccc] bg-[#eeeeee]">
                      <button
                        type="button"
                        onClick={() => onViewProfile(user.id)}
                        className="block h-full w-full cursor-pointer"
                      >
                        <Avatar
                          src={user.avatar}
                          name={user.name}
                          className="h-full w-full"
                          imgClassName="object-cover object-top"
                          showGifBadge
                          gifBadgeClassName="bottom-1 left-1"
                        />
                      </button>

                      {online && (
                        <span
                          title="Online Now"
                          className="absolute bottom-1.5 right-1.5 h-2.5 w-2.5 rounded-full border-[1.5px] border-white bg-[#2ecc71]"
                        />
                      )}

                      <span
                        title={`${luvCount} Luvs received`}
                        className="pointer-events-none absolute right-1 top-1 rounded bg-rose-600/90 px-1 py-0.5 text-[9px] font-bold text-white tabular-nums"
                      >
                        💖 {luvCount}
                      </span>
                    </div>

                    {/* Flag + Name */}
                    <div className="mb-0.5 flex items-center justify-center gap-1 min-w-0">
                      <span aria-hidden="true" title={country.name} className="text-[11px] leading-none shrink-0">
                        {country.flag}
                      </span>
                      <button
                        type="button"
                        onClick={() => onViewProfile(user.id)}
                        className="truncate text-[12px] font-bold text-[#0066cc] hover:underline cursor-pointer"
                      >
                        {user.name}
                      </button>
                    </div>

                    <p className="mb-0.5 truncate text-[11px] text-[#777777]">
                      {user.age} • {user.city}, {country.code}
                    </p>

                    <div className="mb-1.5 flex items-center justify-center gap-1">
                      <CashDisplay
                        value={user.petValue}
                        className="text-[12px] font-bold text-[#2a8a00]"
                      />
                      <TierBadge value={user.petValue} compact />
                    </div>

                    {/* Primary Tagged Buy + Wish List Row */}
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => (isMyPet ? onBuyAgainPet(user.id) : onBuyPet(user.id))}
                        className={`flex-1 rounded-[2px] border py-1 text-[11px] font-bold cursor-pointer ${
                          isMyPet
                            ? 'border-[#d9a300] bg-gradient-to-b from-[#ffda44] to-[#f2b705] text-[#222222] hover:from-[#f2b705] hover:to-[#e0a800]'
                            : 'border-[#cc6600] bg-gradient-to-b from-[#ff9900] to-[#e67300] text-white hover:from-[#e67300] hover:to-[#cc6600]'
                        }`}
                      >
                        {isMyPet ? 'Buy Again' : 'Buy'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleWishList(user.id)}
                        title={isWished ? 'Remove from Wish List' : 'Add to Wish List'}
                        className={`rounded-[2px] border px-2 py-1 text-[11px] font-bold cursor-pointer ${
                          isWished
                            ? 'border-amber-300 bg-amber-50 text-amber-700'
                            : 'border-[#bbbbbb] bg-gradient-to-b from-white to-[#e6e6e6] text-[#333333] hover:bg-[#e0e0e0]'
                        }`}
                      >
                        {isWished ? '★' : '+⭐'}
                      </button>
                    </div>

                    {/* Secondary Quick Social Row */}
                    <div className="mt-1 grid grid-cols-2 gap-1">
                      <button
                        type="button"
                        onClick={() => onOpenChat(user.id)}
                        className="inline-flex items-center justify-center gap-0.5 rounded-[2px] border border-[#d4d4d4] bg-white py-0.5 text-[10px] font-semibold text-[#0066cc] hover:bg-blue-50 cursor-pointer"
                      >
                        <MessageCircle className="h-2.5 w-2.5" />
                        Msg
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenSendLuv(user.id)}
                        className="inline-flex items-center justify-center gap-0.5 rounded-[2px] border border-[#f5c6df] bg-[#fdf2f8] py-0.5 text-[10px] font-semibold text-[#d62d66] hover:bg-rose-100 cursor-pointer"
                      >
                        💖 Luv
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* Pagination Bar */}
          <div className="mt-3 flex items-center justify-between border-t border-[#eeeeee] pt-2.5">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={safePage <= 1}
              className={`inline-flex items-center gap-0.5 rounded-[2px] border px-2.5 py-1 text-[11px] font-bold ${
                safePage <= 1
                  ? 'border-[#dcdcdc] bg-[#f2f2f2] text-[#aaaaaa] cursor-not-allowed'
                  : 'border-[#bbbbbb] bg-gradient-to-b from-white to-[#e6e6e6] text-[#333333] hover:bg-[#e0e0e0] cursor-pointer'
              }`}
            >
              <ChevronLeft className="h-3 w-3" />
              Previous
            </button>
            <span className="text-[11px] text-[#555555] tabular-nums">
              Page <strong>{safePage}</strong> of <strong>{totalPages}</strong>
            </span>
            <button
              type="button"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={safePage >= totalPages}
              className={`inline-flex items-center gap-0.5 rounded-[2px] border px-2.5 py-1 text-[11px] font-bold ${
                safePage >= totalPages
                  ? 'border-[#dcdcdc] bg-[#f2f2f2] text-[#aaaaaa] cursor-not-allowed'
                  : 'border-[#bbbbbb] bg-gradient-to-b from-white to-[#e6e6e6] text-[#333333] hover:bg-[#e0e0e0] cursor-pointer'
              }`}
            >
              Next
              <ChevronRight className="h-3 w-3" />
            </button>
          </div>
        </div>
      </main>
    </section>
  );
}
