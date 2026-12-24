import { useState, type CSSProperties, type ReactNode } from 'react';
import { Heart, MessageCircle, PawPrint, Star, UserCheck, X } from 'lucide-react';
import type { UserProfile } from '../types';
import { formatShortCash, getUserAssetStats } from '../utils/currency';
import { getPlayerRanking } from '../utils/leaderboards';
import { isUserVisiblyOnline } from '../utils/storage';
import { Avatar } from './Avatar';
import { CashDisplay } from './CashDisplay';
import { PetActionButtons } from './PetActionButtons';
import { ProfileRankBadge } from './ProfileRankBadge';
import { TierBadge } from './TierBadge';

interface PetsStatsPanelProps {
  targetUser: UserProfile;
  allUsers: UserProfile[];
  usersById: Record<string, UserProfile>;
  activeUser: UserProfile;
  wishListIds: string[];
  wishLists?: Record<string, string[]>;
  title?: string;
  headerRight?: ReactNode;
  showOwnedList?: boolean;
  isDarkSkin?: boolean;
  borderColor?: string;
  textPrimary?: string;
  textMuted?: string;
  accentTextStyle?: CSSProperties;
  cardStyle?: CSSProperties;
  emptyOwnedMessage?: string;
  renderEmptyOwnedAction?: () => ReactNode;
  renderExtraPetRowActions?: (pet: UserProfile) => ReactNode;
  renderPetSubRow?: (pet: UserProfile) => ReactNode;
  wishersOpen?: boolean;
  onToggleWishers?: () => void;
  onOpenWishersTab?: () => void;
  onOpenSendLuv?: (userId: string) => void;
  onOpenChat?: (userId: string) => void;
  onViewProfile: (userId: string) => void;
  onBuyPet: (userId: string) => void;
  onBuyAgainPet: (userId: string) => void;
  onToggleWishList: (userId: string) => void;
}

export function PetsStatsPanel({
  targetUser,
  allUsers,
  usersById,
  activeUser,
  wishListIds,
  wishLists,
  title,
  headerRight,
  showOwnedList = true,
  isDarkSkin = false,
  borderColor,
  textPrimary,
  textMuted,
  accentTextStyle,
  cardStyle,
  emptyOwnedMessage,
  renderEmptyOwnedAction,
  renderExtraPetRowActions,
  renderPetSubRow,
  wishersOpen: controlledWishersOpen,
  onToggleWishers,
  onOpenWishersTab,
  onOpenSendLuv,
  onOpenChat,
  onViewProfile,
  onBuyPet,
  onBuyAgainPet,
  onToggleWishList,
}: PetsStatsPanelProps) {
  const [localWishersOpen, setLocalWishersOpen] = useState(false);
  const wishersOpen = controlledWishersOpen ?? localWishersOpen;

  const stats = getUserAssetStats(targetUser, allUsers);
  const ranking = getPlayerRanking(targetUser.id, allUsers);
  const owner = targetUser.ownerId ? usersById[targetUser.ownerId] : null;
  const ownerStats = owner ? getUserAssetStats(owner, allUsers) : null;
  const ownedPets = allUsers
    .filter((u) => u.ownerId === targetUser.id)
    .sort((a, b) => b.petValue - a.petValue);
  const wishers = wishLists
    ? allUsers.filter(
        (u) => u.id !== targetUser.id && (wishLists[u.id] ?? []).includes(targetUser.id)
      )
    : [];

  function handleWishersClick() {
    if (onOpenWishersTab) {
      onOpenWishersTab();
      return;
    }
    if (onToggleWishers) {
      onToggleWishers();
    } else {
      setLocalWishersOpen((prev) => !prev);
    }
  }

  const isSelf = targetUser.id === activeUser.id;
  const firstName = targetUser.name.split(' ')[0];
  const heading = title ?? `🐾 ${firstName}'s Pets Stats`;

  const ratioProfile =
    stats.cashToAssetRatio >= 60
      ? { label: 'Cash-Rich Buyer', tone: isDarkSkin ? 'bg-emerald-500/20 text-emerald-200' : 'bg-emerald-50 text-emerald-700 border border-emerald-200' }
      : stats.cashToAssetRatio >= 30
        ? { label: 'Balanced Trader', tone: isDarkSkin ? 'bg-blue-500/20 text-blue-200' : 'bg-blue-50 text-[#2563eb] border border-blue-200' }
        : { label: 'Asset-Heavy Collector', tone: isDarkSkin ? 'bg-amber-500/20 text-amber-200' : 'bg-amber-50 text-amber-800 border border-amber-200' };

  const dividerColor = borderColor ?? (isDarkSkin ? 'rgba(255,255,255,0.14)' : '#e2e8f0');
  const subtleBgClass = isDarkSkin ? 'bg-white/5' : 'bg-slate-50/80';
  const rowHoverClass = isDarkSkin ? 'hover:bg-white/5' : 'hover:bg-slate-50';
  const cashClass = isDarkSkin ? 'text-emerald-300' : 'text-emerald-700';
  const assetClass = isDarkSkin ? 'text-sky-300' : 'text-[#2563eb]';
  const valueClass = isDarkSkin ? 'text-rose-300' : 'text-[#e11d48]';

  const defaultCardStyle: CSSProperties = cardStyle ?? {
    backgroundColor: '#ffffff',
    borderColor: '#e2e8f0',
  };

  return (
    <div style={defaultCardStyle} className="overflow-hidden rounded-xl border shadow-xs">
      {/* Header Row */}
      <div
        style={{ borderColor: dividerColor }}
        className={`flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2.5 ${subtleBgClass}`}
      >
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <h2
            style={textPrimary ? { color: textPrimary } : undefined}
            className="font-display text-sm sm:text-base font-extrabold text-slate-900 truncate"
          >
            {heading}
          </h2>
          <span
            title="Based on liquid Pet Cash relative to Total Assets"
            className={`inline-flex shrink-0 items-center rounded-md px-2 py-0.5 text-[10px] font-bold ${ratioProfile.tone}`}
          >
            {ratioProfile.label}
          </span>
          <ProfileRankBadge ranking={ranking} compact isDarkSkin={isDarkSkin} />
          {wishLists && (
            <button
              type="button"
              onClick={handleWishersClick}
              title={`See who has ${firstName} on their Wish List`}
              className={`inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-bold transition-colors cursor-pointer ${
                isDarkSkin
                  ? 'bg-amber-400/20 text-amber-200 hover:bg-amber-400/30'
                  : 'border border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
              }`}
            >
              <Star className="h-3 w-3 fill-amber-400 text-amber-500" />
              <span className="tabular-nums">Wishers: {wishers.length}</span>
            </button>
          )}
        </div>
        {headerRight && <div className="flex items-center gap-2 shrink-0">{headerRight}</div>}
      </div>

      {/* 4-Column Classic Tagged Financial Breakdown Table */}
      <div
        style={{ borderColor: dividerColor }}
        className="grid grid-cols-2 sm:grid-cols-4 border-b divide-y sm:divide-y-0 divide-x"
      >
        {/* 1. Value */}
        <div style={{ borderColor: dividerColor }} className="p-3 sm:p-3.5 min-w-0">
          <div className="flex items-center justify-between gap-1">
            <span
              style={textMuted ? { color: textMuted } : undefined}
              className="text-[11px] font-bold uppercase tracking-wide text-slate-500"
            >
              Value
            </span>
            <TierBadge value={targetUser.petValue} compact />
          </div>
          <p className={`mt-1 font-display text-xl sm:text-2xl font-extrabold leading-tight ${valueClass}`}>
            <CashDisplay value={targetUser.petValue} />
          </p>
          <p
            style={textMuted ? { color: textMuted } : undefined}
            className="mt-0.5 text-[10px] text-slate-500"
          >
            Current purchase price
          </p>
        </div>

        {/* 2. Cash */}
        <div style={{ borderColor: dividerColor }} className="p-3 sm:p-3.5 min-w-0">
          <span
            style={textMuted ? { color: textMuted } : undefined}
            className="block text-[11px] font-bold uppercase tracking-wide text-slate-500"
          >
            Cash
          </span>
          <p className={`mt-1 font-display text-xl sm:text-2xl font-extrabold leading-tight ${cashClass}`}>
            <CashDisplay value={targetUser.petCash} />
          </p>
          <p
            style={textMuted ? { color: textMuted } : undefined}
            className="mt-0.5 text-[10px] text-slate-500"
          >
            Liquid Pet Cash
          </p>
        </div>

        {/* 3. Assets */}
        <div style={{ borderColor: dividerColor }} className="p-3 sm:p-3.5 min-w-0">
          <span
            style={textMuted ? { color: textMuted } : undefined}
            className="block text-[11px] font-bold uppercase tracking-wide text-slate-500"
          >
            Assets
          </span>
          <p className={`mt-1 font-display text-xl sm:text-2xl font-extrabold leading-tight ${assetClass}`}>
            <CashDisplay value={stats.totalAssets} />
          </p>
          <p
            style={textMuted ? { color: textMuted } : undefined}
            className="mt-0.5 text-[10px] text-slate-500"
          >
            Cash + {stats.ownedPetsCount} {stats.ownedPetsCount === 1 ? 'pet' : 'pets'}
          </p>
        </div>

        {/* 4. Cash / Asset Ratio */}
        <div style={{ borderColor: dividerColor }} className="p-3 sm:p-3.5 min-w-0">
          <span
            style={textMuted ? { color: textMuted } : undefined}
            className="block text-[11px] font-bold uppercase tracking-wide text-slate-500"
          >
            Cash / Asset Ratio
          </span>
          <p
            style={textPrimary ? { color: textPrimary } : undefined}
            className="mt-1 font-display text-xl sm:text-2xl font-extrabold leading-tight text-slate-900 tabular-nums"
          >
            {stats.cashToAssetRatio}%
          </p>
          <div className={`mt-1.5 h-1.5 w-full overflow-hidden rounded-full ${isDarkSkin ? 'bg-white/15' : 'bg-slate-200'}`}>
            <div
              style={{ width: `${stats.cashToAssetRatio}%` }}
              className="h-full rounded-full bg-emerald-500 transition-all duration-300"
            />
          </div>
          <p
            style={textMuted ? { color: textMuted } : undefined}
            className="mt-0.5 text-[10px] text-slate-500 tabular-nums"
          >
            {stats.cashToAssetRatio}% cash · {100 - stats.cashToAssetRatio}% invested
          </p>
        </div>
      </div>

      {/* Expandable Inline Wishers Drawer (for Profile Views) */}
      {wishLists && !onOpenWishersTab && wishersOpen && (
        <div
          style={{ borderColor: dividerColor }}
          className={`border-b px-4 py-3 space-y-2.5 ${subtleBgClass}`}
        >
          <div className="flex items-center justify-between gap-2">
            <span
              style={textPrimary ? { color: textPrimary } : undefined}
              className="inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-900"
            >
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
              {firstName}&apos;s Wishers ({wishers.length})
            </span>
            <button
              type="button"
              onClick={handleWishersClick}
              aria-label="Close wishers list"
              className="rounded p-0.5 text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          {wishers.length === 0 ? (
            <p
              style={textMuted ? { color: textMuted } : undefined}
              className="text-xs text-slate-500"
            >
              Nobody has added {firstName} to their Wish List yet.
            </p>
          ) : (
            <div className="divide-y" style={{ borderColor: dividerColor }}>
              {wishers.map((wisher) => {
                const canBuyTarget = wisher.petCash >= targetUser.petValue;
                const wisherOwner = wisher.ownerId ? usersById[wisher.ownerId] : null;
                return (
                  <div
                    key={wisher.id}
                    style={{ borderColor: dividerColor }}
                    className="flex flex-col gap-2 py-2 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <button
                      type="button"
                      onClick={() => onViewProfile(wisher.id)}
                      className="flex items-center gap-2.5 text-left cursor-pointer min-w-0"
                    >
                      <Avatar
                        src={wisher.avatar}
                        name={wisher.name}
                        className="h-9 w-9 shrink-0 rounded-md border border-slate-200"
                        online={isUserVisiblyOnline(wisher)}
                        showGifBadge
                      />
                      <div className="min-w-0">
                        <p
                          style={accentTextStyle ?? (textPrimary ? { color: textPrimary } : undefined)}
                          className="truncate text-xs font-extrabold hover:underline"
                        >
                          {wisher.id === activeUser.id ? `${wisher.name} (You)` : wisher.name}
                        </p>
                        <p
                          style={textMuted ? { color: textMuted } : undefined}
                          className="text-[10px] text-slate-500"
                        >
                          Cash:{' '}
                          <CashDisplay value={wisher.petCash} className={`font-bold ${cashClass}`} />
                          {canBuyTarget ? ' (can buy now!)' : ''} · Value:{' '}
                          <CashDisplay value={wisher.petValue} className="font-bold" /> · Owner:{' '}
                          {wisherOwner ? wisherOwner.name.split(' ')[0] : 'Free Agent'}
                        </p>
                      </div>
                    </button>

                    {wisher.id !== activeUser.id && (
                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            wisher.ownerId === activeUser.id
                              ? onBuyAgainPet(wisher.id)
                              : onBuyPet(wisher.id)
                          }
                          className="inline-flex items-center gap-1 rounded bg-emerald-600 px-2 py-1 text-[10px] font-bold text-white hover:bg-emerald-700 cursor-pointer"
                        >
                          <PawPrint className="h-3 w-3" />
                          Buy ({formatShortCash(wisher.petValue)})
                        </button>
                        {onOpenSendLuv && (
                          <button
                            type="button"
                            onClick={() => onOpenSendLuv(wisher.id)}
                            className="inline-flex items-center gap-1 rounded bg-[#e11d48] px-2 py-1 text-[10px] font-bold text-white hover:bg-rose-700 cursor-pointer"
                          >
                            <Heart className="h-3 w-3" />
                            Luv
                          </button>
                        )}
                        {onOpenChat && (
                          <button
                            type="button"
                            onClick={() => onOpenChat(wisher.id)}
                            className="inline-flex items-center gap-1 rounded bg-[#2563eb] px-2 py-1 text-[10px] font-bold text-white hover:bg-blue-700 cursor-pointer"
                          >
                            <MessageCircle className="h-3 w-3" />
                            Chat
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Ownership Chain: Owner Box */}
      <div
        style={{ borderColor: dividerColor }}
        className={`px-4 py-3 ${showOwnedList ? 'border-b' : ''}`}
      >
        <div className="mb-2 flex items-center justify-between gap-2">
          <span
            style={textMuted ? { color: textMuted } : undefined}
            className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wide text-slate-600"
          >
            <UserCheck className="h-3.5 w-3.5 text-[#2563eb]" />
            Owner
          </span>
          {!isSelf && owner && (
            <span
              style={textMuted ? { color: textMuted } : undefined}
              className="text-[10px] font-medium text-slate-500"
            >
              Paid{' '}
              <CashDisplay
                value={targetUser.lastPurchasePrice ?? Math.round(targetUser.petValue / 1.1)}
                className="font-bold"
              />
            </span>
          )}
        </div>

        {owner && ownerStats ? (
          <div
            style={{ borderColor: dividerColor }}
            className={`flex flex-col gap-3 rounded-lg border p-2.5 sm:flex-row sm:items-center sm:justify-between ${subtleBgClass}`}
          >
            <button
              type="button"
              onClick={() => onViewProfile(owner.id)}
              className="group flex items-center gap-3 text-left cursor-pointer min-w-0"
            >
              <Avatar
                src={owner.avatar}
                name={owner.name}
                className="h-12 w-12 shrink-0 rounded-lg border border-slate-200"
                online={isUserVisiblyOnline(owner)}
                showGifBadge
              />
              <div className="min-w-0">
                <p
                  style={accentTextStyle}
                  className="truncate font-display text-sm font-extrabold text-[#2563eb] group-hover:underline"
                >
                  {owner.id === activeUser.id ? `${owner.name} (You)` : owner.name}
                </p>
                <p
                  style={textMuted ? { color: textMuted } : undefined}
                  className="text-[11px] text-slate-500"
                >
                  {owner.age} · {owner.city} · {ownerStats.ownedPetsCount}{' '}
                  {ownerStats.ownedPetsCount === 1 ? 'pet' : 'pets'}
                </p>
              </div>
            </button>

            <div className="grid grid-cols-3 gap-3 text-xs sm:text-right shrink-0">
              <div>
                <p
                  style={textMuted ? { color: textMuted } : undefined}
                  className="text-[10px] font-semibold uppercase text-slate-500"
                >
                  Value
                </p>
                <p className={`font-bold ${valueClass}`}>
                  <CashDisplay value={owner.petValue} />
                </p>
              </div>
              <div>
                <p
                  style={textMuted ? { color: textMuted } : undefined}
                  className="text-[10px] font-semibold uppercase text-slate-500"
                >
                  Cash
                </p>
                <p className={`font-bold ${cashClass}`}>
                  <CashDisplay value={owner.petCash} />
                </p>
              </div>
              <div>
                <p
                  style={textMuted ? { color: textMuted } : undefined}
                  className="text-[10px] font-semibold uppercase text-slate-500"
                >
                  Assets
                </p>
                <p className={`font-bold ${assetClass}`}>
                  <CashDisplay value={ownerStats.totalAssets} />
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div
            style={{ borderColor: dividerColor }}
            className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border border-dashed px-3 py-2.5 ${subtleBgClass}`}
          >
            <div className="flex items-center gap-2">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
                <PawPrint className="h-4 w-4" />
              </span>
              <div>
                <p className={`text-xs font-extrabold ${cashClass}`}>
                  Unowned — Free Agent
                </p>
                <p
                  style={textMuted ? { color: textMuted } : undefined}
                  className="text-[11px] text-slate-500"
                >
                  Available to buy at current base value
                </p>
              </div>
            </div>
            {!isSelf && (
              <div className="shrink-0">
                <PetActionButtons
                  target={targetUser}
                  activeUser={activeUser}
                  isWished={wishListIds.includes(targetUser.id)}
                  onBuyPet={onBuyPet}
                  onBuyAgainPet={onBuyAgainPet}
                  onToggleWishList={onToggleWishList}
                  compact
                />
              </div>
            )}
          </div>
        )}
      </div>

      {/* Ownership Chain: Pets Owned Table */}
      {showOwnedList && (
        <div>
          <div
            style={{ borderColor: dividerColor }}
            className={`flex items-center justify-between border-b px-4 py-2 ${subtleBgClass}`}
          >
            <span
              style={textPrimary ? { color: textPrimary } : undefined}
              className="inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-800"
            >
              <PawPrint className="h-3.5 w-3.5 text-[#e11d48]" />
              Pets Owned ({ownedPets.length} {ownedPets.length === 1 ? 'Pet' : 'Pets'})
            </span>
            {ownedPets.length > 0 && (
              <span
                style={textMuted ? { color: textMuted } : undefined}
                className="text-[11px] text-slate-500"
              >
                Portfolio value:{' '}
                <CashDisplay
                  value={stats.ownedMarketValue}
                  className={`font-bold ${cashClass}`}
                />
              </span>
            )}
          </div>

          {ownedPets.length === 0 ? (
            <div className="px-4 py-8 text-center">
              <p
                style={textMuted ? { color: textMuted } : undefined}
                className="text-xs text-slate-500"
              >
                {emptyOwnedMessage ?? `${firstName} doesn't own any pets yet.`}
              </p>
              {renderEmptyOwnedAction && (
                <div className="mt-3">{renderEmptyOwnedAction()}</div>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead
                  style={{ borderColor: dividerColor, color: textMuted }}
                  className={`border-b text-[10px] font-bold uppercase tracking-wide text-slate-500 ${subtleBgClass}`}
                >
                  <tr>
                    <th className="px-3 py-2">Pet</th>
                    <th className="px-2.5 py-2 text-right">Value</th>
                    <th className="px-2.5 py-2 text-right">Cash</th>
                    <th className="px-2.5 py-2 text-right">Assets</th>
                    <th className="px-3 py-2 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody style={{ borderColor: dividerColor }} className="divide-y">
                  {ownedPets.map((pet) => {
                    const petStats = getUserAssetStats(pet, allUsers);
                    const isPetActiveUser = pet.id === activeUser.id;
                    const subRow = renderPetSubRow ? renderPetSubRow(pet) : null;

                    return (
                      <PetOwnedRow
                        key={pet.id}
                        pet={pet}
                        petStats={petStats}
                        isPetActiveUser={isPetActiveUser}
                        activeUser={activeUser}
                        isWished={wishListIds.includes(pet.id)}
                        dividerColor={dividerColor}
                        rowHoverClass={rowHoverClass}
                        textPrimary={textPrimary}
                        textMuted={textMuted}
                        accentTextStyle={accentTextStyle}
                        valueClass={valueClass}
                        cashClass={cashClass}
                        assetClass={assetClass}
                        onViewProfile={onViewProfile}
                        onBuyPet={onBuyPet}
                        onBuyAgainPet={onBuyAgainPet}
                        onToggleWishList={onToggleWishList}
                        extraActions={renderExtraPetRowActions?.(pet)}
                        subRow={subRow}
                      />
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

interface PetOwnedRowProps {
  pet: UserProfile;
  petStats: ReturnType<typeof getUserAssetStats>;
  isPetActiveUser: boolean;
  activeUser: UserProfile;
  isWished: boolean;
  dividerColor: string;
  rowHoverClass: string;
  textPrimary?: string;
  textMuted?: string;
  accentTextStyle?: CSSProperties;
  valueClass: string;
  cashClass: string;
  assetClass: string;
  onViewProfile: (userId: string) => void;
  onBuyPet: (userId: string) => void;
  onBuyAgainPet: (userId: string) => void;
  onToggleWishList: (userId: string) => void;
  extraActions?: ReactNode;
  subRow?: ReactNode;
}

function PetOwnedRow({
  pet,
  petStats,
  isPetActiveUser,
  activeUser,
  isWished,
  dividerColor,
  rowHoverClass,
  textPrimary,
  textMuted,
  accentTextStyle,
  valueClass,
  cashClass,
  assetClass,
  onViewProfile,
  onBuyPet,
  onBuyAgainPet,
  onToggleWishList,
  extraActions,
  subRow,
}: PetOwnedRowProps) {
  return (
    <>
      <tr style={{ borderColor: dividerColor }} className={`transition-colors ${rowHoverClass}`}>
        <td className="px-3 py-2.5">
          <button
            type="button"
            onClick={() => onViewProfile(pet.id)}
            className="group flex items-center gap-2.5 text-left cursor-pointer min-w-[140px]"
          >
            <Avatar
              src={pet.avatar}
              name={pet.name}
              className="h-10 w-10 shrink-0 rounded-md border border-slate-200"
              online={isUserVisiblyOnline(pet)}
              showGifBadge
            />
            <div className="min-w-0">
              <p
                style={accentTextStyle ?? (textPrimary ? { color: textPrimary } : undefined)}
                className="truncate font-display text-xs font-extrabold text-slate-900 group-hover:underline"
              >
                {pet.name}
                {isPetActiveUser ? ' (You)' : ''}
              </p>
              <div className="mt-0.5 flex flex-wrap items-center gap-1">
                <TierBadge value={pet.petValue} compact />
                <span
                  style={textMuted ? { color: textMuted } : undefined}
                  className="text-[10px] text-slate-500"
                >
                  {petStats.ownedPetsCount} {petStats.ownedPetsCount === 1 ? 'pet' : 'pets'}
                </span>
              </div>
            </div>
          </button>
        </td>
        <td className={`px-2.5 py-2.5 text-right font-extrabold whitespace-nowrap ${valueClass}`}>
          <CashDisplay value={pet.petValue} />
        </td>
        <td className={`px-2.5 py-2.5 text-right font-bold whitespace-nowrap ${cashClass}`}>
          <CashDisplay value={pet.petCash} />
        </td>
        <td className={`px-2.5 py-2.5 text-right font-bold whitespace-nowrap ${assetClass}`}>
          <CashDisplay value={petStats.totalAssets} />
        </td>
        <td className="px-3 py-2.5 text-right">
          <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
            {isPetActiveUser ? (
              <span
                style={textMuted ? { color: textMuted } : undefined}
                className="text-[11px] font-medium text-slate-400"
              >
                This is you
              </span>
            ) : (
              <PetActionButtons
                target={pet}
                activeUser={activeUser}
                isWished={isWished}
                onBuyPet={onBuyPet}
                onBuyAgainPet={onBuyAgainPet}
                onToggleWishList={onToggleWishList}
                compact
              />
            )}
            {extraActions}
          </div>
        </td>
      </tr>
      {subRow && (
        <tr style={{ borderColor: dividerColor }}>
          <td colSpan={5} className="px-3 pb-3 pt-1">
            {subRow}
          </td>
        </tr>
      )}
    </>
  );
}
