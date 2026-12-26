import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Award,
  ChevronLeft,
  ChevronRight,
  Coins,
  Crown,
  DollarSign,
  Filter,
  Gift,
  MessageCircle,
  PawPrint,
  RotateCcw,
  Search,
  Settings,
  Shield,
  Sparkles,
  Star,
  Trash2,
  Trophy,
  User,
  Zap,
} from 'lucide-react';
import { PET_TREAT_OPTIONS } from '../data/seedData';
import type {
  AchievementProgress,
  AppState,
  PetActivityEntry,
  PetsSubTab,
  PetTreatOption,
  TopTabId,
  UserProfile,
} from '../types';
import {
  formatShortCash,
  getBuyAgainCost,
  getUserAssetStats,
} from '../utils/currency';
import {
  computeRankedPlayers,
  getCountryMeta,
} from '../utils/leaderboards';
import {
  formatCash,
  formatRelativeTime,
  getTodayKey,
  getUserPrivacy,
  isUserVisiblyOnline,
} from '../utils/storage';
import { Avatar } from './Avatar';
import { CashDisplay } from './CashDisplay';
import { TopRankingsWidget } from './TopRankingsWidget';

export interface PetsGamePageProps {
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
  onUpdateProfile?: (updates: Partial<UserProfile>) => void;
  theme?: 'dark' | 'light';
}

type MyPetsTab = 'all' | 'value' | 'recent';
type AllPetsSort = 'value-desc' | 'value-asc' | 'price-asc' | 'active' | 'name';
type OwnershipFilter = 'all' | 'unowned' | 'owned';
type RankingPeriod = 'weekly' | 'monthly';

const ENERGY_STORAGE_KEY = 'luv_hearts_pets_energy_v1';
const MAX_ENERGY = 100;
const MY_PETS_PER_PAGE = 4;

interface PetsEnergyState {
  amount: number;
  dateKey: string;
}

function loadEnergy(): number {
  const today = getTodayKey();
  try {
    const raw = window.localStorage.getItem(ENERGY_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PetsEnergyState;
      if (parsed.dateKey === today && typeof parsed.amount === 'number') {
        return Math.max(0, Math.min(MAX_ENERGY, parsed.amount));
      }
    }
  } catch {
    // ignore storage errors
  }
  return 85;
}

function saveEnergy(amount: number) {
  try {
    const payload: PetsEnergyState = { amount, dateKey: getTodayKey() };
    window.localStorage.setItem(ENERGY_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // ignore storage errors
  }
}

function getVipTag(value: number, rank: number | null): string | null {
  if (rank !== null && rank <= 3) return `TOP ${rank}`;
  if (value >= 1e9) return 'VIP';
  if (value >= 500_000) return 'PRO';
  if (rank !== null && rank <= 10) return 'VIP';
  return null;
}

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
  onOpenChat,
  onOpenCoinStore,
  dailyBonusAvailable,
  onClaimDailyBonus,
  onGoToTab,
  onUpdateProfile,
  theme = 'dark',
}: PetsGamePageProps) {
  // Normalize legacy sub-tab ids so every deep link works seamlessly
  const normalizedTab:
    | 'home'
    | 'buy-pets'
    | 'my-pets'
    | 'wish-list'
    | 'leaderboards'
    | 'profile'
    | 'all-pets' = useMemo(() => {
    if (activeSubTab === 'wishers') return 'wish-list';
    if (activeSubTab === 'top-pets') return 'leaderboards';
    if (activeSubTab === 'achievements' || activeSubTab === 'activity') return 'home';
    return activeSubTab;
  }, [activeSubTab]);

  // Persistent Energy stat for the dark-mode Pets header
  const [energy, setEnergy] = useState<number>(() => loadEnergy());
  useEffect(() => {
    saveEnergy(energy);
  }, [energy]);

  // Header search
  const [headerSearch, setHeaderSearch] = useState('');

  // All Pets / Browse filters (draft inputs + applied state for explicit Filter button)
  const [draftQuery, setDraftQuery] = useState('');
  const [draftMinPrice, setDraftMinPrice] = useState('');
  const [draftMaxPrice, setDraftMaxPrice] = useState('');
  const [draftSort, setDraftSort] = useState<AllPetsSort>('value-desc');
  const [draftOwnership, setDraftOwnership] = useState<OwnershipFilter>('all');
  const [draftOnlineOnly, setDraftOnlineOnly] = useState(false);

  const [appliedQuery, setAppliedQuery] = useState('');
  const [appliedMinPrice, setAppliedMinPrice] = useState('');
  const [appliedMaxPrice, setAppliedMaxPrice] = useState('');
  const [appliedSort, setAppliedSort] = useState<AllPetsSort>('value-desc');
  const [appliedOwnership, setAppliedOwnership] = useState<OwnershipFilter>('all');
  const [appliedOnlineOnly, setAppliedOnlineOnly] = useState(false);

  // Dashboard interactive states
  const [rankingPeriod, setRankingPeriod] = useState<RankingPeriod>('weekly');
  const [myPetsTab, setMyPetsTab] = useState<MyPetsTab>('all');
  const [myPetsPage, setMyPetsPage] = useState(1);
  const [wishlistMode, setWishlistMode] = useState<'wished' | 'wishers'>(
    activeSubTab === 'wishers' ? 'wishers' : 'wished'
  );
  const [treatTargetId, setTreatTargetId] = useState<string | null>(null);
  const [confirmDropId, setConfirmDropId] = useState<string | null>(null);

  useEffect(() => {
    if (activeSubTab === 'wishers') setWishlistMode('wishers');
  }, [activeSubTab]);

  // Derived rankings & stats
  const rankedPlayers = useMemo(() => computeRankedPlayers(users), [users]);
  const rankByUserId = useMemo(() => {
    const map: Record<string, { rank: number | null; assets: number }> = {};
    rankedPlayers.forEach((r) => {
      map[r.userId] = { rank: r.globalValueRank, assets: r.assetsValue };
    });
    return map;
  }, [rankedPlayers]);

  const ownedCountByOwner = useMemo(() => {
    const map: Record<string, number> = {};
    for (const u of users) {
      if (u.ownerId) map[u.ownerId] = (map[u.ownerId] ?? 0) + 1;
    }
    return map;
  }, [users]);

  const activeStats = useMemo(
    () => getUserAssetStats(activeUser, users),
    [activeUser, users]
  );

  const activeRankInfo = rankByUserId[activeUser.id];
  const activeRank = activeRankInfo?.rank ?? null;
  const activeOwner = activeUser.ownerId ? usersById[activeUser.ownerId] ?? null : null;
  const activePrivacy = getUserPrivacy(activeUser);

  const myPetsRaw = useMemo(
    () => appState.users.filter((u) => u.ownerId === activeUser.id),
    [appState.users, activeUser.id]
  );

  const myPetsSorted = useMemo(() => {
    const list = [...myPetsRaw];
    if (myPetsTab === 'value') {
      list.sort((a, b) => b.petValue - a.petValue);
    } else if (myPetsTab === 'recent') {
      list.sort((a, b) => b.lastActiveAt - a.lastActiveAt);
    } else {
      list.sort((a, b) => b.petValue - a.petValue);
    }
    return list;
  }, [myPetsRaw, myPetsTab]);

  const myPetsTotalPages = Math.max(1, Math.ceil(myPetsSorted.length / MY_PETS_PER_PAGE));
  const safeMyPetsPage = Math.min(myPetsPage, myPetsTotalPages);
  const myPetsPageItems = myPetsSorted.slice(
    (safeMyPetsPage - 1) * MY_PETS_PER_PAGE,
    safeMyPetsPage * MY_PETS_PER_PAGE
  );

  const suggestedPets = useMemo(() => {
    return users
      .filter((u) => u.id !== activeUser.id && u.ownerId !== activeUser.id)
      .sort((a, b) => b.petValue - a.petValue)
      .slice(0, 4);
  }, [users, activeUser.id]);

  const petsYouShouldBuy = useMemo(() => {
    const suggestedIds = new Set(suggestedPets.map((u) => u.id));
    return users
      .filter(
        (u) =>
          u.id !== activeUser.id &&
          u.ownerId !== activeUser.id &&
          u.petValue <= Math.max(activeUser.petCash, 100_000)
      )
      .sort((a, b) => {
        const aNotSuggested = suggestedIds.has(a.id) ? 1 : 0;
        const bNotSuggested = suggestedIds.has(b.id) ? 1 : 0;
        if (aNotSuggested !== bNotSuggested) return aNotSuggested - bNotSuggested;
        return b.lastActiveAt - a.lastActiveAt;
      })
      .slice(0, 4);
  }, [users, activeUser.id, activeUser.petCash, suggestedPets]);

  const achievements = useMemo(
    () => getUserAchievements(activeUser.id),
    [getUserAchievements, activeUser.id]
  );

  const miniRankings = useMemo(() => {
    const list = [...rankedPlayers];
    if (rankingPeriod === 'weekly') {
      list.sort((a, b) => b.assetsValue - a.assetsValue);
    } else {
      list.sort((a, b) => b.playerValue - a.playerValue);
    }
    return list.slice(0, 5);
  }, [rankedPlayers, rankingPeriod]);

  const recentActivity = useMemo(
    () => [...petActivity].sort((a, b) => b.createdAt - a.createdAt).slice(0, 8),
    [petActivity]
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

  const filteredAllPets = useMemo(() => {
    const q = appliedQuery.trim().toLowerCase();
    const minP = appliedMinPrice.trim() === '' ? null : Number(appliedMinPrice);
    const maxP = appliedMaxPrice.trim() === '' ? null : Number(appliedMaxPrice);

    const list = users.filter((u) => {
      if (u.id === activeUser.id) return false;
      if (q && !u.name.toLowerCase().includes(q) && !u.city.toLowerCase().includes(q)) {
        return false;
      }
      if (minP !== null && !Number.isNaN(minP) && u.petValue < minP) return false;
      if (maxP !== null && !Number.isNaN(maxP) && u.petValue > maxP) return false;
      if (appliedOwnership === 'unowned' && u.ownerId !== null) return false;
      if (appliedOwnership === 'owned' && u.ownerId === null) return false;
      if (appliedOnlineOnly && !isUserVisiblyOnline(u)) return false;
      return true;
    });

    return list.sort((a, b) => {
      switch (appliedSort) {
        case 'value-desc':
          return b.petValue - a.petValue;
        case 'value-asc':
          return a.petValue - b.petValue;
        case 'price-asc':
          return a.petValue - b.petValue;
        case 'name':
          return a.name.localeCompare(b.name);
        case 'active':
        default:
          return b.lastActiveAt - a.lastActiveAt;
      }
    });
  }, [
    users,
    activeUser.id,
    appliedQuery,
    appliedMinPrice,
    appliedMaxPrice,
    appliedOwnership,
    appliedOnlineOnly,
    appliedSort,
  ]);

  function handleBuyWithEnergy(targetId: string) {
    onBuyPet(targetId);
    setEnergy((prev) => Math.max(5, prev - 5));
  }

  function handleBuyAgainWithEnergy(targetId: string) {
    onBuyAgainPet(targetId);
    setEnergy((prev) => Math.max(5, prev - 5));
  }

  function handleClaimBonusAndEnergy() {
    onClaimDailyBonus();
    setEnergy(MAX_ENERGY);
  }

  function handleHeaderSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    setDraftQuery(headerSearch);
    setAppliedQuery(headerSearch);
    onChangeSubTab('all-pets');
  }

  function handleApplyFilters(e: React.FormEvent) {
    e.preventDefault();
    setAppliedQuery(draftQuery);
    setAppliedMinPrice(draftMinPrice);
    setAppliedMaxPrice(draftMaxPrice);
    setAppliedSort(draftSort);
    setAppliedOwnership(draftOwnership);
    setAppliedOnlineOnly(draftOnlineOnly);
  }

  function handleResetFilters() {
    setDraftQuery('');
    setDraftMinPrice('');
    setDraftMaxPrice('');
    setDraftSort('value-desc');
    setDraftOwnership('all');
    setDraftOnlineOnly(false);
    setAppliedQuery('');
    setAppliedMinPrice('');
    setAppliedMaxPrice('');
    setAppliedSort('value-desc');
    setAppliedOwnership('all');
    setAppliedOnlineOnly(false);
    setHeaderSearch('');
  }

  const subNavTabs: { id: PetsSubTab; label: string; count?: number }[] = [
    { id: 'home', label: 'Home' },
    { id: 'buy-pets', label: 'Buy Pets' },
    { id: 'my-pets', label: 'My Pets', count: myPetsRaw.length },
    { id: 'wish-list', label: 'Wishlist', count: wishedUsers.length },
    { id: 'leaderboards', label: 'Rankings' },
    { id: 'profile', label: 'Profile' },
    { id: 'all-pets', label: 'All Pets', count: Math.max(0, users.length - 1) },
  ];

  function renderTreatPicker(pet: UserProfile) {
    if (treatTargetId !== pet.id) return null;
    return (
      <div className="mt-3 rounded-md border border-[var(--lh-border)] bg-[var(--lh-bg)] p-3 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold text-[var(--lh-text)]">
            Boost {pet.name.split(' ')[0]} with a Treat
          </span>
          <button
            type="button"
            onClick={() => setTreatTargetId(null)}
            className="text-[11px] font-semibold text-[var(--lh-muted)] hover:text-[var(--lh-text)] cursor-pointer"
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
                onBuyTreat(pet.id, treat);
                setTreatTargetId(null);
              }}
              className="flex items-center justify-between gap-2 rounded-md border border-[var(--lh-border)] bg-[var(--lh-card)] px-2.5 py-2 text-left transition-colors hover:border-[#22c55e] hover:bg-[var(--lh-hover)] cursor-pointer"
            >
              <span className="min-w-0">
                <span className="block text-xs font-semibold text-[var(--lh-text)]">
                  {treat.emoji} {treat.name}{' '}
                  <span className="text-[#22c55e]">(+{formatShortCash(treat.valueBoost)})</span>
                </span>
                <span className="block text-[10px] text-[var(--lh-muted)]">{treat.description}</span>
              </span>
              <span className="shrink-0 text-xs font-bold text-[var(--lh-gold)] tabular-nums">
                {treat.currency === 'cash' ? formatCash(treat.cost) : `${treat.cost} Gold`}
              </span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  function renderPetFeedRow(pet: UserProfile, showOwnerMini = false) {
    const owner = pet.ownerId ? usersById[pet.ownerId] ?? null : null;
    const isMine = pet.ownerId === activeUser.id;
    const isWished = wishListIds.includes(pet.id);
    const petRank = rankByUserId[pet.id]?.rank ?? null;
    const petAssets = rankByUserId[pet.id]?.assets ?? pet.petCash;
    const vipTag = getVipTag(pet.petValue, petRank);
    const country = getCountryMeta(pet.countryCode);
    const prevValue = Math.round(pet.petValue / 1.1);
    const buyAgainCost = getBuyAgainCost(pet.petValue);

    return (
      <div
        key={pet.id}
        className="flex flex-col gap-3 border-b border-[var(--lh-border)] py-3 first:pt-0 last:border-b-0 last:pb-0 sm:flex-row sm:items-start"
      >
        {/* Left Square Avatar */}
        <button
          type="button"
          onClick={() => onViewProfile(pet.id)}
          className="shrink-0 cursor-pointer self-start"
        >
          <Avatar
            src={pet.avatar}
            name={pet.name}
            className="h-[76px] w-[76px] rounded-md border border-[var(--lh-border)] bg-[var(--lh-border)]"
            online={isUserVisiblyOnline(pet)}
          />
        </button>

        {/* Middle Info & Stats */}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => onViewProfile(pet.id)}
              className="truncate text-[14px] font-bold text-[var(--lh-link)] hover:underline cursor-pointer"
            >
              {pet.name}
            </button>
            <span title={country.name} className="text-xs leading-none" aria-hidden="true">
              {country.flag}
            </span>
            {vipTag && (
              <span className="rounded bg-[var(--lh-gold)] px-1.5 py-0.5 text-[10px] font-extrabold leading-none text-[var(--lh-gold-ink)]">
                {vipTag}
              </span>
            )}
          </div>

          <div className="mt-1.5 grid max-w-[260px] grid-cols-[84px_1fr] gap-y-0.5 text-[12px] leading-snug">
            <span className="text-[var(--lh-muted)]">Price:</span>
            <span className="font-bold text-[var(--lh-gold)] tabular-nums">
              <CashDisplay value={isMine ? buyAgainCost : pet.petValue} />
            </span>

            <span className="text-[var(--lh-muted)]">Value:</span>
            <span className="font-semibold text-[var(--lh-text)] tabular-nums">
              <CashDisplay value={showOwnerMini ? pet.petValue : prevValue} />
            </span>

            {showOwnerMini && (
              <>
                <span className="text-[var(--lh-muted)]">Assets:</span>
                <span className="font-semibold text-[var(--lh-gold)] tabular-nums">
                  <CashDisplay value={petAssets} />
                </span>
                <span className="text-[var(--lh-muted)]">Pets Owned:</span>
                <span className="font-semibold text-[var(--lh-text)] tabular-nums">
                  {ownedCountByOwner[pet.id] ?? 0}
                </span>
              </>
            )}

            {!showOwnerMini && (
              <>
                <span className="text-[var(--lh-muted)]">Owned by:</span>
                <span className="truncate">
                  {owner ? (
                    <button
                      type="button"
                      onClick={() => onViewProfile(owner.id)}
                      className="font-medium text-[var(--lh-link)] hover:underline cursor-pointer"
                    >
                      @{owner.name.replace(/\s+/g, '')}
                    </button>
                  ) : (
                    <span className="font-semibold text-[#22c55e]">Free Agent</span>
                  )}
                </span>
              </>
            )}
          </div>

          {/* Actions */}
          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            {isMine ? (
              <button
                type="button"
                onClick={() => handleBuyAgainWithEnergy(pet.id)}
                className="rounded-md bg-[#3b82f6] px-3.5 py-1.5 text-[12px] font-bold text-white transition-colors hover:bg-[#2563eb] cursor-pointer"
              >
                Buy Again ({formatShortCash(buyAgainCost)})
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleBuyWithEnergy(pet.id)}
                className="rounded-md bg-[#22c55e] px-3.5 py-1.5 text-[12px] font-bold text-white transition-colors hover:bg-[#16a34a] cursor-pointer"
              >
                Buy Now
              </button>
            )}
            <button
              type="button"
              onClick={() => onToggleWishList(pet.id)}
              className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer ${
                isWished
                  ? 'border-[var(--lh-gold)]/50 bg-[var(--lh-gold)]/15 text-[var(--lh-gold)]'
                  : 'border-[var(--lh-border)] bg-[var(--lh-bg)] text-[var(--lh-muted)] hover:border-[var(--lh-gold)]/40 hover:text-[var(--lh-text)]'
              }`}
              title={isWished ? 'Remove from Wishlist' : 'Add to Wishlist'}
            >
              <Star className={`h-3.5 w-3.5 ${isWished ? 'fill-[var(--lh-gold)]' : ''}`} />
              <span>{isWished ? 'Saved' : 'Wish'}</span>
            </button>
          </div>
        </div>

        {/* Far-Right "Owned by" Mini-Profile (All Pets / Browse view) */}
        {showOwnerMini && (
          <div className="flex w-full shrink-0 items-center gap-2.5 rounded-md border border-[var(--lh-border)] bg-[var(--lh-bg)] p-2.5 sm:w-[190px]">
            {owner ? (
              <>
                <button
                  type="button"
                  onClick={() => onViewProfile(owner.id)}
                  className="shrink-0 cursor-pointer"
                >
                  <Avatar
                    src={owner.avatar}
                    name={owner.name}
                    className="h-10 w-10 rounded-md border border-[var(--lh-border)]"
                    online={isUserVisiblyOnline(owner)}
                  />
                </button>
                <div className="min-w-0 leading-tight">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-[var(--lh-muted)]">
                    Owned by
                  </p>
                  <button
                    type="button"
                    onClick={() => onViewProfile(owner.id)}
                    className="block max-w-full truncate text-[12px] font-bold text-[var(--lh-link)] hover:underline cursor-pointer"
                  >
                    {owner.name}
                  </button>
                  <p className="text-[10px] text-[var(--lh-gold)] font-semibold tabular-nums">
                    Rank #{rankByUserId[owner.id]?.rank ?? '—'}
                  </p>
                </div>
              </>
            ) : (
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-md border border-[var(--lh-border)] bg-[var(--lh-card)] text-[#22c55e]">
                  <Sparkles className="h-4 w-4" />
                </div>
                <div className="leading-tight">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-[var(--lh-muted)]">
                    Owned by
                  </p>
                  <p className="text-[12px] font-bold text-[#22c55e]">Free Agent</p>
                  <p className="text-[10px] text-[var(--lh-muted)]">Ready to buy</p>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  function renderMyPetRow(pet: UserProfile) {
    const buyAgainCost = getBuyAgainCost(pet.petValue);
    const boughtFor = pet.lastPurchasePrice ?? Math.round(pet.petValue / 1.1);
    const refund = Math.round(pet.petValue * 0.6);
    const petRank = rankByUserId[pet.id]?.rank ?? null;
    const vipTag = getVipTag(pet.petValue, petRank);
    const gain = pet.petValue - boughtFor;

    return (
      <div
        key={pet.id}
        className="border-b border-[var(--lh-border)] py-3 first:pt-0 last:border-b-0 last:pb-0"
      >
        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => onViewProfile(pet.id)}
            className="shrink-0 cursor-pointer"
          >
            <Avatar
              src={pet.avatar}
              name={pet.name}
              className="h-[72px] w-[72px] rounded-md border border-[var(--lh-border)] bg-[var(--lh-border)]"
              online={isUserVisiblyOnline(pet)}
            />
          </button>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => onViewProfile(pet.id)}
                className="truncate text-[14px] font-bold text-[var(--lh-link)] hover:underline cursor-pointer"
              >
                {pet.name}
              </button>
              {vipTag && (
                <span className="rounded bg-[var(--lh-gold)] px-1.5 py-0.5 text-[10px] font-extrabold leading-none text-[var(--lh-gold-ink)]">
                  {vipTag}
                </span>
              )}
            </div>

            <div className="mt-1 grid max-w-[260px] grid-cols-[84px_1fr] gap-y-0.5 text-[12px] leading-snug">
              <span className="text-[var(--lh-muted)]">Value:</span>
              <span className="font-bold text-[var(--lh-gold)] tabular-nums">
                <CashDisplay value={pet.petValue} />
              </span>
              <span className="text-[var(--lh-muted)]">Bought for:</span>
              <span className="font-semibold text-[var(--lh-text)] tabular-nums">
                <CashDisplay value={boughtFor} />
              </span>
              <span className="text-[var(--lh-muted)]">Gain:</span>
              <span className="font-semibold text-[#22c55e] tabular-nums">
                +{formatShortCash(Math.max(0, gain))}
              </span>
            </div>

            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleBuyAgainWithEnergy(pet.id)}
                className="rounded-md bg-[#22c55e] px-2.5 py-1.5 text-[11px] font-bold text-white transition-colors hover:bg-[#16a34a] cursor-pointer"
              >
                Buy Again ({formatShortCash(buyAgainCost)})
              </button>
              <button
                type="button"
                onClick={() => setTreatTargetId((prev) => (prev === pet.id ? null : pet.id))}
                className="inline-flex items-center gap-1 rounded-md bg-[#3b82f6] px-2.5 py-1.5 text-[11px] font-bold text-white transition-colors hover:bg-[#2563eb] cursor-pointer"
              >
                <Gift className="h-3 w-3" />
                Boost
              </button>
              <button
                type="button"
                onClick={() => onOpenChat(pet.id)}
                className="inline-flex items-center gap-1 rounded-md border border-[var(--lh-border)] bg-[var(--lh-bg)] px-2 py-1.5 text-[11px] font-semibold text-[var(--lh-text)] hover:bg-[var(--lh-hover)] cursor-pointer"
                title="Message pet"
              >
                <MessageCircle className="h-3 w-3" />
              </button>
              {confirmDropId === pet.id ? (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      onSellPet(pet.id);
                      setConfirmDropId(null);
                    }}
                    className="rounded-md bg-rose-600 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-rose-700 cursor-pointer"
                  >
                    Confirm (+{formatShortCash(refund)})
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDropId(null)}
                    className="rounded-md border border-[var(--lh-border)] bg-[var(--lh-bg)] px-2 py-1.5 text-[11px] font-semibold text-[var(--lh-muted)] hover:text-[var(--lh-text)] cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDropId(pet.id)}
                  className="inline-flex items-center gap-1 rounded-md border border-[var(--lh-border)] bg-[var(--lh-bg)] px-2 py-1.5 text-[11px] font-semibold text-[var(--lh-muted)] hover:border-rose-500/50 hover:text-rose-400 cursor-pointer"
                  title={`Drop pet for ${formatCash(refund)} (60% refund)`}
                >
                  <Trash2 className="h-3 w-3" />
                  Drop
                </button>
              )}
            </div>
          </div>
        </div>
        {renderTreatPicker(pet)}
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-112px)] bg-[var(--lh-bg)] text-[var(--lh-text)] text-[13px]">
      {/* 1. TOP NAVIGATION & HEADER */}
      <div className="border-b border-[var(--lh-border)] bg-[var(--lh-card)]">
        <div className="mx-auto flex max-w-[1160px] flex-wrap items-center justify-between gap-3 px-4 py-2.5">
          {/* Branding */}
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-md bg-[#22c55e] text-[#052e16]">
              <PawPrint className="h-4.5 w-4.5" />
            </span>
            <div className="leading-none">
              <span className="font-display text-[16px] font-extrabold text-[var(--lh-text)]">
                Pets
              </span>
              <span className="block text-[10px] font-semibold text-[var(--lh-muted)] mt-0.5">
                Luv-hearts Market
              </span>
            </div>
          </div>

          {/* Search Bar */}
          <form onSubmit={handleHeaderSearchSubmit} className="relative flex-1 min-w-[180px] max-w-sm">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--lh-muted)]" />
            <input
              type="search"
              value={headerSearch}
              onChange={(e) => setHeaderSearch(e.target.value)}
              placeholder="Search pets by name or city..."
              aria-label="Search pets"
              className="h-8 w-full rounded-md border border-[var(--lh-border)] bg-[var(--lh-bg)] pl-8 pr-3 text-[12px] text-[var(--lh-text)] placeholder:text-[#64748b] focus:border-[#22c55e] focus:outline-none"
            />
          </form>

          {/* Currency Balance Pills (Cash, Gold, Energy) */}
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold tabular-nums">
            <button
              type="button"
              onClick={onOpenCoinStore}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--lh-border)] bg-[var(--lh-bg)] px-2.5 py-1 text-[#22c55e] hover:border-[#22c55e]/60 cursor-pointer"
              title="Pet Cash Balance"
            >
              <DollarSign className="h-3.5 w-3.5" />
              <span>Cash:</span>
              <span className="text-[var(--lh-text)]">
                <CashDisplay value={activeUser.petCash} />
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenCoinStore}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--lh-border)] bg-[var(--lh-bg)] px-2.5 py-1 text-[var(--lh-gold)] hover:border-[var(--lh-gold)]/60 cursor-pointer"
              title="Gold Balance"
            >
              <Coins className="h-3.5 w-3.5" />
              <span>Gold:</span>
              <span className="text-[var(--lh-text)]">{activeUser.coins.toLocaleString()}</span>
            </button>

            <div
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--lh-border)] bg-[var(--lh-bg)] px-2.5 py-1 text-[var(--lh-link)]"
              title="Daily action energy"
            >
              <Zap className="h-3.5 w-3.5 fill-[var(--lh-link)]/30" />
              <span>Energy:</span>
              <span className="text-[var(--lh-text)]">
                {energy}/{MAX_ENERGY}
              </span>
            </div>
          </div>
        </div>

        {/* Sub-Tabs Bar */}
        <nav
          aria-label="Pets game navigation"
          className="border-t border-[var(--lh-border)] bg-[var(--lh-sub)]"
        >
          <div className="mx-auto flex max-w-[1160px] items-center justify-start sm:justify-center gap-1 overflow-x-auto no-scrollbar px-4 py-1.5">
            {subNavTabs.map((tab) => {
              const active = normalizedTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onChangeSubTab(tab.id)}
                  className={`shrink-0 whitespace-nowrap rounded-md px-3 py-1.5 text-[12px] font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'bg-[var(--lh-hover)] text-[var(--lh-text)] shadow-[inset_0_-2px_0_#22c55e]'
                      : 'text-[var(--lh-muted)] hover:bg-[var(--lh-hover)]/60 hover:text-[var(--lh-text)]'
                  }`}
                >
                  {tab.label}
                  {typeof tab.count === 'number' && (
                    <span className="ml-1 text-[10px] font-bold text-[var(--lh-gold)] tabular-nums">
                      ({tab.count})
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </nav>
      </div>

      {/* BODY CONTENT */}
      <div className="mx-auto max-w-[1160px] px-4 py-5 pb-24 lg:pb-10">
        {/* 2. MAIN DASHBOARD (TWO-COLUMN SPLIT) */}
        {normalizedTab === 'home' && (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 items-start">
            {/* LEFT COLUMN */}
            <div className="space-y-4">
              {/* Logged-in User's Pet Card */}
              <section className="rounded-lg border border-[var(--lh-border)] bg-[var(--lh-card)] p-4">
                <div className="flex flex-col gap-3.5 sm:flex-row sm:items-start">
                  <button
                    type="button"
                    onClick={() => onChangeSubTab('profile')}
                    className="shrink-0 cursor-pointer self-start"
                  >
                    <Avatar
                      src={activeUser.avatar}
                      name={activeUser.name}
                      className="h-[88px] w-[88px] rounded-md border-2 border-[var(--lh-gold)]/60 bg-[var(--lh-border)]"
                      online={isUserVisiblyOnline(activeUser)}
                    />
                  </button>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h1 className="truncate font-display text-[17px] font-extrabold text-[var(--lh-link)]">
                        {activeUser.name}
                      </h1>
                      <span className="inline-flex items-center gap-1 rounded bg-[var(--lh-gold)] px-1.5 py-0.5 text-[10px] font-extrabold text-[var(--lh-gold-ink)]">
                        <Crown className="h-3 w-3" />
                        {getVipTag(activeUser.petValue, activeRank) ?? 'VIP'}
                      </span>
                    </div>

                    <div className="mt-2 grid max-w-[280px] grid-cols-[96px_1fr] gap-y-1 text-[12px]">
                      <span className="text-[var(--lh-muted)]">Cash:</span>
                      <span className="font-bold text-[var(--lh-gold)] tabular-nums">
                        <CashDisplay value={activeUser.petCash} />
                      </span>
                      <span className="text-[var(--lh-muted)]">Value:</span>
                      <span className="font-bold text-[var(--lh-gold)] tabular-nums">
                        <CashDisplay value={activeUser.petValue} />
                      </span>
                      <span className="text-[var(--lh-muted)]">Pets Owned:</span>
                      <span className="font-bold text-[var(--lh-text)] tabular-nums">
                        {activeStats.ownedPetsCount}
                      </span>
                      <span className="text-[var(--lh-muted)]">Assets:</span>
                      <span className="font-bold text-[var(--lh-gold)] tabular-nums">
                        <CashDisplay value={activeStats.totalAssets} />
                      </span>
                      <span className="text-[var(--lh-muted)]">Rank:</span>
                      <span className="font-bold text-[var(--lh-text)] tabular-nums">
                        {activeRank ? `#${activeRank.toLocaleString()}` : 'Unranked'}
                      </span>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={onOpenCoinStore}
                        className="rounded-md bg-[#22c55e] px-3.5 py-1.5 text-[12px] font-bold text-white transition-colors hover:bg-[#16a34a] cursor-pointer"
                      >
                        Buy Cash
                      </button>
                      {dailyBonusAvailable && (
                        <button
                          type="button"
                          onClick={handleClaimBonusAndEnergy}
                          className="inline-flex items-center gap-1 rounded-md border border-[var(--lh-gold)]/50 bg-[var(--lh-gold)]/15 px-3 py-1.5 text-[12px] font-bold text-[var(--lh-gold)] hover:bg-[var(--lh-gold)]/25 cursor-pointer"
                        >
                          <Zap className="h-3.5 w-3.5" />
                          Daily Bonus
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </section>

              {/* Suggested Pets Vertical Feed */}
              <section className="rounded-lg border border-[var(--lh-border)] bg-[var(--lh-card)] p-4">
                <div className="mb-3 flex items-center justify-between border-b border-[var(--lh-border)] pb-2">
                  <h2 className="text-[14px] font-bold text-[var(--lh-text)]">Suggested Pets</h2>
                  <button
                    type="button"
                    onClick={() => onChangeSubTab('all-pets')}
                    className="text-[12px] font-semibold text-[var(--lh-link)] hover:underline cursor-pointer"
                  >
                    See all
                  </button>
                </div>
                <div className="divide-y divide-[var(--lh-border)]">
                  {suggestedPets.map((pet) => renderPetFeedRow(pet, false))}
                </div>
              </section>

              {/* Pets You Should Buy */}
              <section className="rounded-lg border border-[var(--lh-border)] bg-[var(--lh-card)] p-4">
                <div className="mb-3 flex items-center justify-between border-b border-[var(--lh-border)] pb-2">
                  <h2 className="text-[14px] font-bold text-[var(--lh-text)]">
                    Pets You Should Buy
                  </h2>
                  <span className="text-[11px] font-medium text-[var(--lh-muted)]">
                    Within your cash budget
                  </span>
                </div>
                {petsYouShouldBuy.length === 0 ? (
                  <p className="py-4 text-center text-xs text-[var(--lh-muted)]">
                    Claim your Daily Bonus or buy cash to unlock new pets.
                  </p>
                ) : (
                  <div className="divide-y divide-[var(--lh-border)]">
                    {petsYouShouldBuy.map((pet) => renderPetFeedRow(pet, false))}
                  </div>
                )}
              </section>

              {/* Achievements Circular Badges */}
              <section className="rounded-lg border border-[var(--lh-border)] bg-[var(--lh-card)] p-4">
                <div className="mb-3 flex items-center justify-between border-b border-[var(--lh-border)] pb-2">
                  <h2 className="inline-flex items-center gap-1.5 text-[14px] font-bold text-[var(--lh-text)]">
                    <Award className="h-4 w-4 text-[var(--lh-gold)]" />
                    Achievements
                  </h2>
                  <span className="text-[11px] font-bold text-[var(--lh-gold)] tabular-nums">
                    {achievements.filter((a) => a.unlocked).length}/{achievements.length} Unlocked
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
                  {achievements.map((badge) => (
                    <button
                      key={badge.id}
                      type="button"
                      onClick={() => onGoToTab(badge.actionTab, badge.actionSubTab)}
                      title={`${badge.name}: ${badge.howToUnlock}`}
                      className="flex flex-col items-center gap-1.5 text-center cursor-pointer group"
                    >
                      <span
                        className={`relative flex h-14 w-14 items-center justify-center rounded-full border-2 text-2xl transition-transform group-hover:scale-105 ${
                          badge.unlocked
                            ? 'border-[var(--lh-gold)] bg-[var(--lh-gold)]/15 shadow-[0_0_12px_rgba(251,191,36,0.25)]'
                            : 'border-[var(--lh-border)] bg-[var(--lh-bg)] opacity-55 grayscale'
                        }`}
                      >
                        {badge.emoji}
                      </span>
                      <span className="text-[11px] font-semibold leading-tight text-[var(--lh-text)] line-clamp-2">
                        {badge.name}
                      </span>
                      <span className="text-[10px] font-semibold text-[var(--lh-muted)] tabular-nums">
                        {badge.unlocked ? 'Unlocked' : `${badge.percent}%`}
                      </span>
                    </button>
                  ))}
                </div>
              </section>

              {/* Weekly / Monthly Rankings */}
              <section className="rounded-lg border border-[var(--lh-border)] bg-[var(--lh-card)] p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--lh-border)] pb-2">
                  <h2 className="inline-flex items-center gap-1.5 text-[14px] font-bold text-[var(--lh-text)]">
                    <Trophy className="h-4 w-4 text-[var(--lh-gold)]" />
                    Rankings
                  </h2>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setRankingPeriod('weekly')}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-bold cursor-pointer ${
                        rankingPeriod === 'weekly'
                          ? 'bg-[#22c55e] text-[#052e16]'
                          : 'bg-[var(--lh-bg)] text-[var(--lh-muted)] hover:text-[var(--lh-text)]'
                      }`}
                    >
                      Weekly
                    </button>
                    <button
                      type="button"
                      onClick={() => setRankingPeriod('monthly')}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-bold cursor-pointer ${
                        rankingPeriod === 'monthly'
                          ? 'bg-[#22c55e] text-[#052e16]'
                          : 'bg-[var(--lh-bg)] text-[var(--lh-muted)] hover:text-[var(--lh-text)]'
                      }`}
                    >
                      Monthly
                    </button>
                  </div>
                </div>
                <div className="divide-y divide-[var(--lh-border)]">
                  {miniRankings.map((rec, i) => {
                    const country = getCountryMeta(rec.countryCode);
                    const isSelf = rec.userId === activeUser.id;
                    const isMine = rec.user.ownerId === activeUser.id;
                    return (
                      <div
                        key={rec.userId}
                        className="flex items-center justify-between gap-2 py-2"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="w-6 shrink-0 text-center text-[12px] font-extrabold text-[var(--lh-gold)] tabular-nums">
                            #{i + 1}
                          </span>
                          <Avatar
                            src={rec.user.avatar}
                            name={rec.username}
                            className="h-8 w-8 shrink-0 rounded-md border border-[var(--lh-border)]"
                          />
                          <button
                            type="button"
                            onClick={() => onViewProfile(rec.userId)}
                            className="truncate text-[12px] font-bold text-[var(--lh-link)] hover:underline cursor-pointer"
                          >
                            {country.flag} {rec.username}
                            {isSelf ? ' (You)' : ''}
                          </button>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <span className="text-[12px] font-bold text-[var(--lh-gold)] tabular-nums">
                            <CashDisplay
                              value={rankingPeriod === 'weekly' ? rec.assetsValue : rec.playerValue}
                            />
                          </span>
                          {!isSelf && (
                            <button
                              type="button"
                              onClick={() =>
                                isMine
                                  ? handleBuyAgainWithEnergy(rec.userId)
                                  : handleBuyWithEnergy(rec.userId)
                              }
                              className={`rounded-md px-2 py-1 text-[10px] font-bold text-white transition-colors cursor-pointer ${
                                isMine
                                  ? 'bg-[#3b82f6] hover:bg-[#2563eb]'
                                  : 'bg-[#22c55e] hover:bg-[#16a34a]'
                              }`}
                            >
                              {isMine ? 'Buy Again' : 'Buy Now'}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
                <button
                  type="button"
                  onClick={() => onChangeSubTab('leaderboards')}
                  className="mt-2 w-full rounded-md border border-[var(--lh-border)] bg-[var(--lh-bg)] py-1.5 text-[11px] font-semibold text-[var(--lh-link)] hover:bg-[var(--lh-hover)] cursor-pointer"
                >
                  View Full Top 10,000 Leaderboards
                </button>
              </section>

              {/* What's New Live Activity Feed */}
              <section className="rounded-lg border border-[var(--lh-border)] bg-[var(--lh-card)] p-4">
                <div className="mb-3 flex items-center justify-between border-b border-[var(--lh-border)] pb-2">
                  <h2 className="inline-flex items-center gap-1.5 text-[14px] font-bold text-[var(--lh-text)]">
                    <Activity className="h-4 w-4 text-[#22c55e]" />
                    What&apos;s New
                  </h2>
                  <span className="text-[11px] font-medium text-[var(--lh-muted)]">Live feed</span>
                </div>
                {recentActivity.length === 0 ? (
                  <p className="py-4 text-center text-xs text-[var(--lh-muted)]">
                    No recent trades yet. Buy a pet to kick off the feed!
                  </p>
                ) : (
                  <div className="divide-y divide-[var(--lh-border)]">
                    {recentActivity.map((entry) => {
                      const actor = usersById[entry.actorId];
                      const target = usersById[entry.targetId];
                      if (!actor || !target) return null;
                      return (
                        <div key={entry.id} className="flex items-start gap-2.5 py-2.5 text-[12px]">
                          <Avatar
                            src={actor.avatar}
                            name={actor.name}
                            className="h-8 w-8 shrink-0 rounded-md border border-[var(--lh-border)]"
                          />
                          <div className="min-w-0 flex-1 leading-snug">
                            <p className="text-[var(--lh-text)]">
                              <button
                                type="button"
                                onClick={() => onViewProfile(actor.id)}
                                className="font-bold text-[var(--lh-link)] hover:underline cursor-pointer"
                              >
                                {actor.name}
                              </button>{' '}
                              <span className="text-[var(--lh-muted)]">
                                {entry.type === 'buy'
                                  ? 'bought'
                                  : entry.type === 'buy_again'
                                  ? 'bought again'
                                  : entry.type === 'sell'
                                  ? 'released'
                                  : `gave ${entry.treatEmoji ?? '🎁'} ${entry.treatName ?? 'a treat'} to`}
                              </span>{' '}
                              <button
                                type="button"
                                onClick={() => onViewProfile(target.id)}
                                className="font-bold text-[var(--lh-link)] hover:underline cursor-pointer"
                              >
                                {target.name}
                              </button>
                            </p>
                            <p className="mt-0.5 flex items-center gap-2 text-[11px] tabular-nums">
                              <span className="font-semibold text-[var(--lh-gold)]">
                                {entry.currency === 'cash'
                                  ? formatShortCash(entry.amount)
                                  : `${entry.amount} Gold`}
                              </span>
                              <span className="text-[#64748b]">·</span>
                              <span className="text-[var(--lh-muted)]">
                                {formatRelativeTime(entry.createdAt)}
                              </span>
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </div>

            {/* RIGHT COLUMN */}
            <div className="space-y-4">
              {/* Owned By Card */}
              <section className="rounded-lg border border-[var(--lh-border)] bg-[var(--lh-card)] p-4">
                <div className="mb-3 flex items-center justify-between border-b border-[var(--lh-border)] pb-2">
                  <h2 className="text-[14px] font-bold text-[var(--lh-text)]">Owned by</h2>
                  {activeOwner && (
                    <span className="text-[11px] font-semibold text-[var(--lh-gold)]">
                      Current Owner
                    </span>
                  )}
                </div>
                {activeOwner ? (
                  <div className="flex items-start gap-3.5">
                    <button
                      type="button"
                      onClick={() => onViewProfile(activeOwner.id)}
                      className="shrink-0 cursor-pointer"
                    >
                      <Avatar
                        src={activeOwner.avatar}
                        name={activeOwner.name}
                        className="h-[76px] w-[76px] rounded-md border border-[var(--lh-border)] bg-[var(--lh-border)]"
                        online={isUserVisiblyOnline(activeOwner)}
                      />
                    </button>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onViewProfile(activeOwner.id)}
                          className="truncate text-[14px] font-bold text-[var(--lh-link)] hover:underline cursor-pointer"
                        >
                          {activeOwner.name}
                        </button>
                        <span className="rounded bg-[var(--lh-gold)] px-1.5 py-0.5 text-[10px] font-extrabold text-[var(--lh-gold-ink)]">
                          {getVipTag(
                            activeOwner.petValue,
                            rankByUserId[activeOwner.id]?.rank ?? null
                          ) ?? 'OWNER'}
                        </span>
                      </div>
                      <div className="mt-1.5 grid max-w-[240px] grid-cols-[78px_1fr] gap-y-0.5 text-[12px]">
                        <span className="text-[var(--lh-muted)]">Value:</span>
                        <span className="font-bold text-[var(--lh-gold)] tabular-nums">
                          <CashDisplay value={activeOwner.petValue} />
                        </span>
                        <span className="text-[var(--lh-muted)]">Pets:</span>
                        <span className="font-semibold text-[var(--lh-text)] tabular-nums">
                          {ownedCountByOwner[activeOwner.id] ?? 0}
                        </span>
                        <span className="text-[var(--lh-muted)]">Rank:</span>
                        <span className="font-semibold text-[var(--lh-text)] tabular-nums">
                          {rankByUserId[activeOwner.id]?.rank
                            ? `#${rankByUserId[activeOwner.id].rank}`
                            : 'Unranked'}
                        </span>
                      </div>
                      <div className="mt-2.5 flex gap-2">
                        <button
                          type="button"
                          onClick={() => onOpenChat(activeOwner.id)}
                          className="rounded-md bg-[#3b82f6] px-3 py-1 text-[11px] font-bold text-white hover:bg-[#2563eb] cursor-pointer"
                        >
                          Message Owner
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-3 rounded-md border border-[var(--lh-border)] bg-[var(--lh-bg)] p-3">
                    <div>
                      <p className="text-[13px] font-bold text-[#22c55e]">
                        You are a Free Agent
                      </p>
                      <p className="text-[11px] text-[var(--lh-muted)]">
                        Current buy price:{' '}
                        <span className="font-bold text-[var(--lh-gold)]">
                          <CashDisplay value={activeUser.petValue} />
                        </span>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onChangeSubTab('all-pets')}
                      className="shrink-0 rounded-md bg-[#22c55e] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-[#16a34a] cursor-pointer"
                    >
                      Buy Pets
                    </button>
                  </div>
                )}
              </section>

              {/* Tabbed My Pets List with Pagination */}
              <section className="rounded-lg border border-[var(--lh-border)] bg-[var(--lh-card)] p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--lh-border)] pb-2">
                  <h2 className="text-[14px] font-bold text-[var(--lh-text)]">
                    My Pets <span className="text-[var(--lh-gold)]">({myPetsRaw.length})</span>
                  </h2>
                  <span className="text-[11px] font-medium text-[var(--lh-muted)] tabular-nums">
                    Page {safeMyPetsPage} of {myPetsTotalPages}
                  </span>
                </div>

                {/* Inner Tabs */}
                <div className="mb-3 flex items-center gap-1 rounded-md border border-[var(--lh-border)] bg-[var(--lh-bg)] p-1">
                  {(
                    [
                      { id: 'all', label: 'All Owned' },
                      { id: 'value', label: 'Top Value' },
                      { id: 'recent', label: 'Recent' },
                    ] as const
                  ).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        setMyPetsTab(t.id);
                        setMyPetsPage(1);
                      }}
                      className={`flex-1 rounded px-2.5 py-1 text-[11px] font-bold transition-colors cursor-pointer ${
                        myPetsTab === t.id
                          ? 'bg-[var(--lh-hover)] text-[var(--lh-text)]'
                          : 'text-[var(--lh-muted)] hover:text-[var(--lh-text)]'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                {myPetsPageItems.length === 0 ? (
                  <div className="rounded-md border border-[var(--lh-border)] bg-[var(--lh-bg)] p-6 text-center">
                    <PawPrint className="mx-auto h-7 w-7 text-[#475569]" />
                    <p className="mt-2 text-xs font-semibold text-[var(--lh-text)]">
                      You don&apos;t own any pets yet
                    </p>
                    <p className="mt-0.5 text-[11px] text-[var(--lh-muted)]">
                      Browse Suggested Pets or All Pets to start building your empire.
                    </p>
                    <button
                      type="button"
                      onClick={() => onChangeSubTab('all-pets')}
                      className="mt-3 rounded-md bg-[#22c55e] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#16a34a] cursor-pointer"
                    >
                      Browse All Pets
                    </button>
                  </div>
                ) : (
                  <>
                    <div>{myPetsPageItems.map((pet) => renderMyPetRow(pet))}</div>
                    {myPetsTotalPages > 1 && (
                      <div className="mt-3 flex items-center justify-between border-t border-[var(--lh-border)] pt-3">
                        <button
                          type="button"
                          disabled={safeMyPetsPage <= 1}
                          onClick={() => setMyPetsPage((p) => Math.max(1, p - 1))}
                          className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-[11px] font-bold ${
                            safeMyPetsPage <= 1
                              ? 'border-[var(--lh-border)] text-[#475569] cursor-not-allowed'
                              : 'border-[var(--lh-border)] bg-[var(--lh-bg)] text-[var(--lh-text)] hover:bg-[var(--lh-hover)] cursor-pointer'
                          }`}
                        >
                          <ChevronLeft className="h-3.5 w-3.5" />
                          Prev
                        </button>
                        <span className="text-[11px] text-[var(--lh-muted)] tabular-nums">
                          {safeMyPetsPage} / {myPetsTotalPages}
                        </span>
                        <button
                          type="button"
                          disabled={safeMyPetsPage >= myPetsTotalPages}
                          onClick={() => setMyPetsPage((p) => Math.min(myPetsTotalPages, p + 1))}
                          className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-[11px] font-bold ${
                            safeMyPetsPage >= myPetsTotalPages
                              ? 'border-[var(--lh-border)] text-[#475569] cursor-not-allowed'
                              : 'border-[var(--lh-border)] bg-[var(--lh-bg)] text-[var(--lh-text)] hover:bg-[var(--lh-hover)] cursor-pointer'
                          }`}
                        >
                          Next
                          <ChevronRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </>
                )}
              </section>

              {/* Settings Box */}
              <section className="rounded-lg border border-[var(--lh-border)] bg-[var(--lh-card)] p-4">
                <div className="mb-3 flex items-center justify-between border-b border-[var(--lh-border)] pb-2">
                  <h2 className="inline-flex items-center gap-1.5 text-[14px] font-bold text-[var(--lh-text)]">
                    <Settings className="h-4 w-4 text-[var(--lh-muted)]" />
                    Settings
                  </h2>
                  <Shield className="h-4 w-4 text-[#22c55e]" />
                </div>
                <div className="space-y-3 text-[12px]">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold text-[var(--lh-text)]">Allow anyone to buy me</p>
                      <p className="text-[11px] text-[var(--lh-muted)]">
                        Toggle off to require a minimum buyer cash balance.
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={activePrivacy.allowAnyoneToBuyPet}
                      onClick={() =>
                        onUpdateProfile?.({
                          privacy: {
                            ...activePrivacy,
                            allowAnyoneToBuyPet: !activePrivacy.allowAnyoneToBuyPet,
                          },
                        })
                      }
                      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                        activePrivacy.allowAnyoneToBuyPet ? 'bg-[#22c55e]' : 'bg-[var(--lh-border)]'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 rounded-full bg-white transition-transform ${
                          activePrivacy.allowAnyoneToBuyPet ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>

                  {!activePrivacy.allowAnyoneToBuyPet && (
                    <div className="flex items-center justify-between gap-2 rounded-md border border-[var(--lh-border)] bg-[var(--lh-bg)] px-3 py-2">
                      <span className="text-[11px] text-[var(--lh-muted)]">Min buyer cash:</span>
                      <select
                        value={activePrivacy.minPetBuyCashThreshold}
                        onChange={(e) =>
                          onUpdateProfile?.({
                            privacy: {
                              ...activePrivacy,
                              minPetBuyCashThreshold: Number(e.target.value),
                            },
                          })
                        }
                        className="rounded border border-[var(--lh-border)] bg-[var(--lh-card)] px-2 py-1 text-[11px] font-semibold text-[var(--lh-gold)] focus:border-[#22c55e] focus:outline-none"
                      >
                        <option value={5000}>$5,000+</option>
                        <option value={10000}>$10,000+</option>
                        <option value={25000}>$25,000+</option>
                        <option value={50000}>$50,000+</option>
                      </select>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2 border-t border-[var(--lh-border)] pt-3">
                    <button
                      type="button"
                      onClick={() => onGoToTab('profile', 'privacy')}
                      className="rounded-md border border-[var(--lh-border)] bg-[var(--lh-bg)] px-3 py-1.5 text-[11px] font-semibold text-[var(--lh-text)] hover:bg-[var(--lh-hover)] cursor-pointer"
                    >
                      Full Privacy Settings
                    </button>
                    <button
                      type="button"
                      disabled={!dailyBonusAvailable}
                      onClick={handleClaimBonusAndEnergy}
                      className={`rounded-md px-3 py-1.5 text-[11px] font-bold ${
                        dailyBonusAvailable
                          ? 'bg-[#22c55e] text-white hover:bg-[#16a34a] cursor-pointer'
                          : 'border border-[var(--lh-border)] bg-[var(--lh-bg)] text-[#64748b] cursor-not-allowed'
                      }`}
                    >
                      {dailyBonusAvailable ? 'Claim Daily Bonus' : 'Bonus Claimed Today'}
                    </button>
                  </div>
                </div>
              </section>
            </div>
          </div>
        )}

        {/* 3. ALL PETS / BUY PETS BROWSE PAGE */}
        {(normalizedTab === 'all-pets' || normalizedTab === 'buy-pets') && (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-[260px_1fr] items-start">
            {/* Narrow Left Filter Sidebar */}
            <aside className="rounded-lg border border-[var(--lh-border)] bg-[var(--lh-card)] p-4 lg:sticky lg:top-[120px]">
              <div className="mb-3 flex items-center justify-between border-b border-[var(--lh-border)] pb-2">
                <h2 className="inline-flex items-center gap-1.5 text-[14px] font-bold text-[var(--lh-text)]">
                  <Filter className="h-4 w-4 text-[#22c55e]" />
                  Filter Pets
                </h2>
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--lh-muted)] hover:text-[var(--lh-text)] cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" />
                  Reset
                </button>
              </div>

              <form onSubmit={handleApplyFilters} className="space-y-3">
                <div>
                  <label
                    htmlFor="pets-filter-name"
                    className="mb-1 block text-[11px] font-semibold text-[var(--lh-muted)]"
                  >
                    Search by Name
                  </label>
                  <input
                    id="pets-filter-name"
                    type="text"
                    value={draftQuery}
                    onChange={(e) => setDraftQuery(e.target.value)}
                    placeholder="Name or city..."
                    className="w-full rounded-md border border-[var(--lh-border)] bg-[var(--lh-bg)] px-2.5 py-1.5 text-[12px] text-[var(--lh-text)] placeholder:text-[#64748b] focus:border-[#22c55e] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-[var(--lh-muted)]">
                    Price Range ($)
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      min={0}
                      value={draftMinPrice}
                      onChange={(e) => setDraftMinPrice(e.target.value)}
                      placeholder="Min"
                      aria-label="Minimum price"
                      className="w-full rounded-md border border-[var(--lh-border)] bg-[var(--lh-bg)] px-2 py-1.5 text-[12px] text-[var(--lh-text)] placeholder:text-[#64748b] focus:border-[#22c55e] focus:outline-none"
                    />
                    <input
                      type="number"
                      min={0}
                      value={draftMaxPrice}
                      onChange={(e) => setDraftMaxPrice(e.target.value)}
                      placeholder="Max"
                      aria-label="Maximum price"
                      className="w-full rounded-md border border-[var(--lh-border)] bg-[var(--lh-bg)] px-2 py-1.5 text-[12px] text-[var(--lh-text)] placeholder:text-[#64748b] focus:border-[#22c55e] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="pets-filter-sort"
                    className="mb-1 block text-[11px] font-semibold text-[var(--lh-muted)]"
                  >
                    Sort By
                  </label>
                  <select
                    id="pets-filter-sort"
                    value={draftSort}
                    onChange={(e) => setDraftSort(e.target.value as AllPetsSort)}
                    className="w-full rounded-md border border-[var(--lh-border)] bg-[var(--lh-bg)] px-2.5 py-1.5 text-[12px] text-[var(--lh-text)] focus:border-[#22c55e] focus:outline-none"
                  >
                    <option value="value-desc">Value: High → Low</option>
                    <option value="value-asc">Value: Low → High</option>
                    <option value="price-asc">Price: Cheapest First</option>
                    <option value="active">Recently Active</option>
                    <option value="name">Name (A–Z)</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="pets-filter-ownership"
                    className="mb-1 block text-[11px] font-semibold text-[var(--lh-muted)]"
                  >
                    Ownership
                  </label>
                  <select
                    id="pets-filter-ownership"
                    value={draftOwnership}
                    onChange={(e) => setDraftOwnership(e.target.value as OwnershipFilter)}
                    className="w-full rounded-md border border-[var(--lh-border)] bg-[var(--lh-bg)] px-2.5 py-1.5 text-[12px] text-[var(--lh-text)] focus:border-[#22c55e] focus:outline-none"
                  >
                    <option value="all">All Pets</option>
                    <option value="unowned">Free Agents Only</option>
                    <option value="owned">Currently Owned</option>
                  </select>
                </div>

                <label className="flex items-center gap-2 text-[12px] text-[var(--lh-text)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draftOnlineOnly}
                    onChange={(e) => setDraftOnlineOnly(e.target.checked)}
                    className="h-3.5 w-3.5 rounded border-[var(--lh-border)] accent-[#22c55e]"
                  />
                  <span>Online now only</span>
                </label>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="submit"
                    className="rounded-md bg-[#22c55e] py-1.5 text-[12px] font-bold text-white hover:bg-[#16a34a] cursor-pointer"
                  >
                    Filter
                  </button>
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="rounded-md border border-[var(--lh-border)] bg-[var(--lh-bg)] py-1.5 text-[12px] font-semibold text-[var(--lh-muted)] hover:bg-[var(--lh-hover)] hover:text-[var(--lh-text)] cursor-pointer"
                  >
                    Reset
                  </button>
                </div>
              </form>
            </aside>

            {/* Wide Right Pet List */}
            <section className="rounded-lg border border-[var(--lh-border)] bg-[var(--lh-card)] p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--lh-border)] pb-2">
                <h1 className="text-[15px] font-bold text-[var(--lh-text)]">
                  {normalizedTab === 'buy-pets' ? 'Buy Pets' : 'All Pets'}{' '}
                  <span className="text-[var(--lh-gold)]">({filteredAllPets.length})</span>
                </h1>
                <span className="text-[11px] font-medium text-[var(--lh-muted)]">
                  Showing live prices &amp; owners
                </span>
              </div>

              {filteredAllPets.length === 0 ? (
                <div className="py-12 text-center">
                  <p className="text-sm font-semibold text-[var(--lh-text)]">
                    No pets match your filters
                  </p>
                  <p className="mt-1 text-xs text-[var(--lh-muted)]">
                    Try widening your price range or resetting the search filters.
                  </p>
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="mt-3 rounded-md bg-[#22c55e] px-4 py-1.5 text-xs font-bold text-white hover:bg-[#16a34a] cursor-pointer"
                  >
                    Reset Filters
                  </button>
                </div>
              ) : (
                <div className="divide-y divide-[var(--lh-border)]">
                  {filteredAllPets.map((pet) => renderPetFeedRow(pet, true))}
                </div>
              )}
            </section>
          </div>
        )}

        {/* 4. MY PETS FULL TAB */}
        {normalizedTab === 'my-pets' && (
          <section className="rounded-lg border border-[var(--lh-border)] bg-[var(--lh-card)] p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--lh-border)] pb-2">
              <h1 className="text-[15px] font-bold text-[var(--lh-text)]">
                My Pets <span className="text-[var(--lh-gold)]">({myPetsRaw.length})</span>
              </h1>
              <button
                type="button"
                onClick={() => onChangeSubTab('all-pets')}
                className="rounded-md bg-[#22c55e] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-[#16a34a] cursor-pointer"
              >
                Buy More Pets
              </button>
            </div>
            {myPetsSorted.length === 0 ? (
              <p className="py-12 text-center text-xs text-[var(--lh-muted)]">
                You do not own any pets yet. Head to All Pets to make your first purchase.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                {myPetsSorted.map((pet) => (
                  <div
                    key={pet.id}
                    className="rounded-md border border-[var(--lh-border)] bg-[var(--lh-bg)] p-3"
                  >
                    {renderMyPetRow(pet)}
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* 5. WISHLIST / WISHERS TAB */}
        {normalizedTab === 'wish-list' && (
          <section className="rounded-lg border border-[var(--lh-border)] bg-[var(--lh-card)] p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--lh-border)] pb-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setWishlistMode('wished')}
                  className={`rounded-md px-3 py-1.5 text-[12px] font-bold cursor-pointer ${
                    wishlistMode === 'wished'
                      ? 'bg-[#22c55e] text-[#052e16]'
                      : 'bg-[var(--lh-bg)] text-[var(--lh-muted)] hover:text-[var(--lh-text)]'
                  }`}
                >
                  My Wishlist ({wishedUsers.length})
                </button>
                <button
                  type="button"
                  onClick={() => setWishlistMode('wishers')}
                  className={`rounded-md px-3 py-1.5 text-[12px] font-bold cursor-pointer ${
                    wishlistMode === 'wishers'
                      ? 'bg-[#22c55e] text-[#052e16]'
                      : 'bg-[var(--lh-bg)] text-[var(--lh-muted)] hover:text-[var(--lh-text)]'
                  }`}
                >
                  Wishers ({wisherUsers.length})
                </button>
              </div>
            </div>

            {wishlistMode === 'wished' ? (
              wishedUsers.length === 0 ? (
                <div className="py-12 text-center">
                  <Star className="mx-auto h-8 w-8 text-[#475569]" />
                  <p className="mt-2 text-sm font-semibold text-[var(--lh-text)]">
                    Your Wishlist is empty
                  </p>
                  <p className="mt-1 text-xs text-[var(--lh-muted)]">
                    Click Wish on any pet in All Pets or Suggested Pets to save them here.
                  </p>
                  <button
                    type="button"
                    onClick={() => onChangeSubTab('all-pets')}
                    className="mt-3 rounded-md bg-[#22c55e] px-4 py-1.5 text-xs font-bold text-white hover:bg-[#16a34a] cursor-pointer"
                  >
                    Browse All Pets
                  </button>
                </div>
              ) : (
                <div className="divide-y divide-[var(--lh-border)]">
                  {wishedUsers.map((pet) => renderPetFeedRow(pet, true))}
                </div>
              )
            ) : wisherUsers.length === 0 ? (
              <p className="py-12 text-center text-xs text-[var(--lh-muted)]">
                No players have added you to their Wishlist yet.
              </p>
            ) : (
              <div className="divide-y divide-[var(--lh-border)]">
                {wisherUsers.map((pet) => renderPetFeedRow(pet, true))}
              </div>
            )}
          </section>
        )}

        {/* 6. RANKINGS TAB */}
        {normalizedTab === 'leaderboards' && (
          <div className="space-y-4">
            <TopRankingsWidget
              allUsers={users}
              usersById={usersById}
              activeUser={activeUser}
              friendRequests={appState.friendRequests}
              onViewProfile={onViewProfile}
              onBuyPet={handleBuyWithEnergy}
              onBuyAgainPet={handleBuyAgainWithEnergy}
              dark={theme === 'dark'}
            />
          </div>
        )}

        {/* 7. PET PROFILE TAB */}
        {normalizedTab === 'profile' && (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_340px] items-start">
            <section className="rounded-lg border border-[var(--lh-border)] bg-[var(--lh-card)] p-5">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                <Avatar
                  src={activeUser.avatar}
                  name={activeUser.name}
                  className="h-24 w-24 shrink-0 rounded-md border-2 border-[var(--lh-gold)]/70"
                  online={isUserVisiblyOnline(activeUser)}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="font-display text-xl font-extrabold text-[var(--lh-link)]">
                      {activeUser.name}
                    </h1>
                    <span className="rounded bg-[var(--lh-gold)] px-2 py-0.5 text-[10px] font-extrabold text-[var(--lh-gold-ink)]">
                      {getVipTag(activeUser.petValue, activeRank) ?? 'VIP'}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[var(--lh-muted)]">
                    {activeUser.age} · {activeUser.city} ·{' '}
                    {getCountryMeta(activeUser.countryCode).flag}{' '}
                    {getCountryMeta(activeUser.countryCode).name}
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-[var(--lh-text)]">
                    {activeUser.bio}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => onGoToTab('profile', 'edit')}
                      className="inline-flex items-center gap-1.5 rounded-md bg-[#22c55e] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#16a34a] cursor-pointer"
                    >
                      <User className="h-3.5 w-3.5" />
                      Edit Full Profile
                    </button>
                    <button
                      type="button"
                      onClick={onOpenCoinStore}
                      className="rounded-md bg-[#3b82f6] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#2563eb] cursor-pointer"
                    >
                      Buy Cash / Gold
                    </button>
                  </div>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-3 border-t border-[var(--lh-border)] pt-4 sm:grid-cols-4">
                <div className="rounded-md border border-[var(--lh-border)] bg-[var(--lh-bg)] p-3">
                  <p className="text-[11px] text-[var(--lh-muted)]">Cash</p>
                  <p className="mt-0.5 text-sm font-bold text-[var(--lh-gold)] tabular-nums">
                    <CashDisplay value={activeUser.petCash} />
                  </p>
                </div>
                <div className="rounded-md border border-[var(--lh-border)] bg-[var(--lh-bg)] p-3">
                  <p className="text-[11px] text-[var(--lh-muted)]">Value</p>
                  <p className="mt-0.5 text-sm font-bold text-[var(--lh-gold)] tabular-nums">
                    <CashDisplay value={activeUser.petValue} />
                  </p>
                </div>
                <div className="rounded-md border border-[var(--lh-border)] bg-[var(--lh-bg)] p-3">
                  <p className="text-[11px] text-[var(--lh-muted)]">Assets</p>
                  <p className="mt-0.5 text-sm font-bold text-[var(--lh-text)] tabular-nums">
                    <CashDisplay value={activeStats.totalAssets} />
                  </p>
                </div>
                <div className="rounded-md border border-[var(--lh-border)] bg-[var(--lh-bg)] p-3">
                  <p className="text-[11px] text-[var(--lh-muted)]">Global Rank</p>
                  <p className="mt-0.5 text-sm font-bold text-[#22c55e] tabular-nums">
                    {activeRank ? `#${activeRank}` : 'Unranked'}
                  </p>
                </div>
              </div>
            </section>

            <section className="rounded-lg border border-[var(--lh-border)] bg-[var(--lh-card)] p-4">
              <h2 className="mb-3 border-b border-[var(--lh-border)] pb-2 text-[14px] font-bold text-[var(--lh-text)]">
                Your Badges ({achievements.filter((a) => a.unlocked).length})
              </h2>
              <div className="grid grid-cols-3 gap-3">
                {achievements.map((badge) => (
                  <div key={badge.id} className="flex flex-col items-center gap-1 text-center">
                    <span
                      className={`flex h-12 w-12 items-center justify-center rounded-full border-2 text-xl ${
                        badge.unlocked
                          ? 'border-[var(--lh-gold)] bg-[var(--lh-gold)]/15'
                          : 'border-[var(--lh-border)] bg-[var(--lh-bg)] opacity-50 grayscale'
                      }`}
                    >
                      {badge.emoji}
                    </span>
                    <span className="text-[10px] font-semibold text-[var(--lh-text)] leading-tight">
                      {badge.name}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
