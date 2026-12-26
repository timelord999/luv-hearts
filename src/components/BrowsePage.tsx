import { useMemo, useState } from 'react';
import {
  Gift,
  MapPin,
  MessageCircle,
  PawPrint,
  RotateCcw,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { POPULAR_INTERESTS } from '../data/seedData';
import type {
  BrowseSubTab,
  FriendRequest,
  Gender,
  UserProfile,
} from '../types';
import {
  getFriendshipStatus,
  getMemberDistanceKm,
  isUserVisiblyOnline,
} from '../utils/storage';
import { Avatar } from './Avatar';
import { CashDisplay } from './CashDisplay';

interface BrowsePageProps {
  activeSubTab: BrowseSubTab;
  users: UserProfile[];
  activeUser: UserProfile;
  wishListIds: string[];
  friendRequests: FriendRequest[];
  selectedInterest: string | null;
  onClearInterest: () => void;
  onSelectInterest: (tag: string) => void;
  onViewProfile: (userId: string) => void;
  onOpenChat: (userId: string) => void;
  onSendFriendRequest: (userId: string) => void;
  onBuyPet: (userId: string) => void;
  onBuyAgainPet: (userId: string) => void;
  onToggleWishList: (userId: string) => void;
  getUserLuvCount: (userId: string) => number;
  onOpenSendLuv: (userId: string) => void;
}

type DistanceFilter = 'any' | '10' | '25' | '50' | '100';

export function BrowsePage({
  activeSubTab,
  users,
  activeUser,
  wishListIds,
  friendRequests,
  selectedInterest,
  onClearInterest,
  onSelectInterest,
  onViewProfile,
  onOpenChat,
  onSendFriendRequest,
  onBuyPet,
  onBuyAgainPet,
  onToggleWishList,
  getUserLuvCount,
  onOpenSendLuv,
}: BrowsePageProps) {
  const [minAge, setMinAge] = useState(18);
  const [maxAge, setMaxAge] = useState(65);
  const [onlineOnly, setOnlineOnly] = useState(activeSubTab === 'online');
  const [distanceMax, setDistanceMax] = useState<DistanceFilter>('any');
  const [genderFilter, setGenderFilter] = useState<'all' | Gender>('all');
  const [quickViewUserId, setQuickViewUserId] = useState<string | null>(null);

  const filteredUsers = useMemo(() => {
    const interestLower = selectedInterest?.toLowerCase();
    return users
      .filter((u) => {
        if (u.id === activeUser.id) return false;
        if (u.age < minAge || u.age > maxAge) return false;
        if (onlineOnly && !isUserVisiblyOnline(u)) return false;
        if (genderFilter !== 'all' && u.gender !== genderFilter) return false;
        if (distanceMax !== 'any') {
          const d = getMemberDistanceKm(u, activeUser);
          if (d > Number(distanceMax)) return false;
        }
        if (
          interestLower &&
          !u.interests.some((tag) => tag.toLowerCase() === interestLower)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => b.lastActiveAt - a.lastActiveAt);
  }, [
    users,
    activeUser,
    minAge,
    maxAge,
    onlineOnly,
    genderFilter,
    distanceMax,
    selectedInterest,
  ]);

  const quickViewUser = quickViewUserId
    ? users.find((u) => u.id === quickViewUserId) ?? null
    : null;

  function resetFilters() {
    setMinAge(18);
    setMaxAge(65);
    setOnlineOnly(false);
    setDistanceMax('any');
    setGenderFilter('all');
    onClearInterest();
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            Browse
          </h1>
          <p className="text-sm text-slate-500">
            Click any profile card to quick-view their bio, interests, and connect.
          </p>
        </div>
        <span className="text-xs font-medium text-slate-500 tabular-nums">
          {filteredUsers.length} {filteredUsers.length === 1 ? 'member' : 'members'}
        </span>
      </div>

      {/* Top Filter Bar */}
      <div className="rounded-xl border border-slate-200 bg-white p-3.5">
        <div className="flex flex-wrap items-end gap-3">
          {/* Age Range */}
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Age range
            </label>
            <div className="flex items-center gap-1.5">
              <input
                type="number"
                min={18}
                max={maxAge}
                value={minAge}
                onChange={(e) =>
                  setMinAge(Math.max(18, parseInt(e.target.value, 10) || 18))
                }
                aria-label="Minimum age"
                className="h-9 w-16 rounded-lg border border-slate-200 bg-slate-50 px-2 text-sm tabular-nums focus:border-[#e11d48] focus:bg-white focus:outline-none"
              />
              <span className="text-xs text-slate-400">–</span>
              <input
                type="number"
                min={minAge}
                max={99}
                value={maxAge}
                onChange={(e) =>
                  setMaxAge(Math.min(99, parseInt(e.target.value, 10) || 65))
                }
                aria-label="Maximum age"
                className="h-9 w-16 rounded-lg border border-slate-200 bg-slate-50 px-2 text-sm tabular-nums focus:border-[#e11d48] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          {/* Distance */}
          <div>
            <label
              htmlFor="browse-distance"
              className="mb-1 block text-xs font-semibold text-slate-600"
            >
              Distance
            </label>
            <select
              id="browse-distance"
              value={distanceMax}
              onChange={(e) => setDistanceMax(e.target.value as DistanceFilter)}
              className="h-9 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-sm text-slate-800 focus:border-[#e11d48] focus:bg-white focus:outline-none"
            >
              <option value="any">Any distance</option>
              <option value="10">Within 10 km</option>
              <option value="25">Within 25 km</option>
              <option value="50">Within 50 km</option>
              <option value="100">Within 100 km</option>
            </select>
          </div>

          {/* Gender */}
          <div>
            <label
              htmlFor="browse-gender"
              className="mb-1 block text-xs font-semibold text-slate-600"
            >
              Gender
            </label>
            <select
              id="browse-gender"
              value={genderFilter}
              onChange={(e) => setGenderFilter(e.target.value as 'all' | Gender)}
              className="h-9 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-sm text-slate-800 focus:border-[#e11d48] focus:bg-white focus:outline-none"
            >
              <option value="all">Everyone</option>
              <option value="Woman">Women</option>
              <option value="Man">Men</option>
              <option value="Non-binary">Non-binary</option>
            </select>
          </div>

          {/* Interest */}
          <div>
            <label
              htmlFor="browse-interest"
              className="mb-1 block text-xs font-semibold text-slate-600"
            >
              Interest
            </label>
            <select
              id="browse-interest"
              value={selectedInterest ?? ''}
              onChange={(e) =>
                e.target.value
                  ? onSelectInterest(e.target.value)
                  : onClearInterest()
              }
              className="h-9 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-sm text-slate-800 focus:border-[#e11d48] focus:bg-white focus:outline-none"
            >
              <option value="">All interests</option>
              {POPULAR_INTERESTS.map((tag) => (
                <option key={tag} value={tag}>
                  {tag}
                </option>
              ))}
            </select>
          </div>

          {/* Online Now Toggle */}
          <button
            type="button"
            onClick={() => setOnlineOnly((prev) => !prev)}
            role="switch"
            aria-checked={onlineOnly}
            className={`inline-flex h-9 items-center gap-2 rounded-lg border px-3 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              onlineOnly
                ? 'border-[#e11d48] bg-[#fff1f2] text-[#e11d48]'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-[#fff1f2]'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                onlineOnly ? 'bg-emerald-500' : 'bg-slate-300'
              }`}
            />
            Online now
          </button>

          <button
            type="button"
            onClick={resetFilters}
            className="ml-auto inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600 hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>
      </div>

      {/* Multi-Column Photo Grid */}
      {filteredUsers.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white px-6 py-16 text-center">
          <p className="font-display text-lg font-bold text-slate-900">
            No matching profiles
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Try widening your age range, distance, or turning off the online filter.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-4 rounded-xl bg-[#e11d48] px-4 py-2 text-sm font-semibold text-white hover:bg-[#be123c] cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
          {filteredUsers.map((user) => {
            const online = isUserVisiblyOnline(user);
            const distance = getMemberDistanceKm(user, activeUser);
            return (
              <button
                key={user.id}
                type="button"
                onClick={() => setQuickViewUserId(user.id)}
                className="group overflow-hidden rounded-xl border border-slate-200 bg-white text-left transition-colors hover:border-rose-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e11d48] cursor-pointer"
              >
                <div className="relative aspect-square w-full overflow-hidden bg-slate-100">
                  <Avatar
                    src={user.avatar}
                    name={user.name}
                    className="h-full w-full rounded-none"
                    imgClassName="object-cover object-top transition-transform duration-200 group-hover:scale-[1.03]"
                    showGifBadge
                    gifBadgeClassName="top-2 right-2"
                  />
                  {online && (
                    <span
                      aria-label="Online now"
                      className="absolute bottom-2.5 right-2.5 h-3 w-3 rounded-full bg-emerald-500 ring-2 ring-white"
                    />
                  )}
                </div>

                <div className="space-y-1 p-3">
                  <div className="flex items-baseline justify-between gap-2">
                    <h2 className="truncate font-display text-sm font-bold text-slate-900 group-hover:text-[#e11d48]">
                      {user.name}, {user.age}
                    </h2>
                  </div>
                  <p className="truncate text-xs text-slate-500">
                    {user.city} · <span className="tabular-nums">{distance} km</span>
                  </p>
                  <div className="flex items-center justify-between pt-1 text-xs text-slate-500 tabular-nums">
                    <span className="truncate">{user.interests[0] ?? 'Member'}</span>
                    <CashDisplay
                      value={user.petValue}
                      className="shrink-0 font-semibold text-emerald-700"
                    />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Quick-View Profile Modal */}
      {quickViewUser && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="quick-view-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-xs"
          onClick={() => setQuickViewUserId(null)}
        >
          <div
            className="animate-card-in w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-100">
              <Avatar
                src={quickViewUser.avatar}
                name={quickViewUser.name}
                className="h-full w-full rounded-none"
                imgClassName="object-cover object-top"
                showGifBadge
                gifBadgeClassName="bottom-3 left-3"
              />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/75 to-transparent" />
              <button
                type="button"
                onClick={() => setQuickViewUserId(null)}
                aria-label="Close profile preview"
                className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-slate-700 hover:bg-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>

              <div className="absolute inset-x-4 bottom-3 text-white">
                <h2
                  id="quick-view-title"
                  className="font-display text-2xl font-bold leading-tight"
                >
                  {quickViewUser.name}, {quickViewUser.age}
                </h2>
                <p className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-white/90">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" />
                    {quickViewUser.city}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    {getMemberDistanceKm(quickViewUser, activeUser)} km away
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {isUserVisiblyOnline(quickViewUser) ? 'Online now' : 'Offline'}
                  </span>
                </p>
              </div>
            </div>

            <div className="space-y-4 p-5">
              <p className="text-sm leading-relaxed text-slate-700">
                {quickViewUser.bio}
              </p>

              <div className="flex flex-wrap items-center justify-between gap-2 border-y border-slate-100 py-2.5 text-xs text-slate-600">
                <span>
                  <strong className="text-slate-900">Interests:</strong>{' '}
                  {quickViewUser.interests.join(' · ')}
                </span>
                <span className="tabular-nums">
                  {getUserLuvCount(quickViewUser.id)} hearts
                </span>
              </div>

              {(() => {
                const status = getFriendshipStatus(
                  friendRequests,
                  activeUser.id,
                  quickViewUser.id
                );
                const isMyPet = quickViewUser.ownerId === activeUser.id;
                const isWished = wishListIds.includes(quickViewUser.id);
                return (
                  <div className="space-y-2">
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const id = quickViewUser.id;
                          setQuickViewUserId(null);
                          onOpenChat(id);
                        }}
                        className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-[#e11d48] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#be123c] cursor-pointer"
                      >
                        <MessageCircle className="h-4 w-4" />
                        Send Message
                      </button>

                      {status === 'friends' ? (
                        <button
                          type="button"
                          disabled
                          className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-700"
                        >
                          <UserCheck className="h-4 w-4" />
                          Friends
                        </button>
                      ) : status === 'pending_outgoing' ? (
                        <button
                          type="button"
                          disabled
                          className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-semibold text-slate-500"
                        >
                          Request Sent
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onSendFriendRequest(quickViewUser.id)}
                          className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-800 transition-colors hover:bg-[#fff1f2] hover:border-rose-200 hover:text-[#e11d48] cursor-pointer"
                        >
                          <UserPlus className="h-4 w-4" />
                          Add Friend
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          isMyPet
                            ? onBuyAgainPet(quickViewUser.id)
                            : onBuyPet(quickViewUser.id)
                        }
                        className="inline-flex min-h-[38px] items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 hover:bg-[#fff1f2] hover:text-[#e11d48] cursor-pointer"
                      >
                        <PawPrint className="h-3.5 w-3.5" />
                        {isMyPet ? 'Buy Again' : 'Buy Pet'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleWishList(quickViewUser.id)}
                        className={`inline-flex min-h-[38px] items-center justify-center rounded-lg border px-2.5 text-xs font-semibold cursor-pointer ${
                          isWished
                            ? 'border-rose-200 bg-[#fff1f2] text-[#e11d48]'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-[#fff1f2]'
                        }`}
                      >
                        {isWished ? 'Wishlisted' : 'Wish List'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const id = quickViewUser.id;
                          setQuickViewUserId(null);
                          onOpenSendLuv(id);
                        }}
                        className="inline-flex min-h-[38px] items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 hover:bg-[#fff1f2] hover:text-[#e11d48] cursor-pointer"
                      >
                        <Gift className="h-3.5 w-3.5" />
                        Send Gift
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        const id = quickViewUser.id;
                        setQuickViewUserId(null);
                        onViewProfile(id);
                      }}
                      className="w-full pt-1 text-center text-xs font-semibold text-[#e11d48] hover:underline cursor-pointer"
                    >
                      Open Full Profile &amp; Wall
                    </button>
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
