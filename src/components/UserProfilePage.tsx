import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Ban,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Heart,
  MessageCircle,
  Palette,
  PawPrint,
  Star,
  X,
} from 'lucide-react';
import type {
  AchievementProgress,
  FriendRequest,
  PetActivityEntry,
  ProfileComment,
  ProfileSubTab,
  TopTabId,
  UserProfile,
} from '../types';
import { formatShortCash, getBuyAgainCost, getUserAssetStats } from '../utils/currency';
import {
  computeRankedPlayers,
  getCountryMeta,
  TOP_RANK_LIMIT,
} from '../utils/leaderboards';
import { buildSkinStyles } from '../utils/profileSkins';
import {
  formatRelativeTime,
  getFriendshipStatus,
  isUserVisiblyOnline,
} from '../utils/storage';
import { Avatar } from './Avatar';
import { BadgeStrip } from './BadgeStrip';
import { CashDisplay } from './CashDisplay';
import { InterestTags } from './InterestTags';
import { TierBadge } from './TierBadge';

interface UserProfilePageProps {
  user: UserProfile;
  allUsers: UserProfile[];
  usersById: Record<string, UserProfile>;
  activeUser: UserProfile;
  achievements: AchievementProgress[];
  isWished: boolean;
  wishListIds: string[];
  wishLists?: Record<string, string[]>;
  petActivity?: PetActivityEntry[];
  luvCount: number;
  profileComments: ProfileComment[];
  friendRequests: FriendRequest[];
  onBack?: () => void;
  onViewProfile: (userId: string) => void;
  onOpenChat: (userId: string) => void;
  onOpenSendLuv: (userId: string) => void;
  onSendWink: (userId: string) => void;
  onOpenFlirtModal: (userId: string) => void;
  onSendFriendRequest: (targetId: string) => void;
  onAcceptFriendRequestFromUser: (fromUserId: string) => void;
  onBuyPet: (userId: string) => void;
  onBuyAgainPet: (userId: string) => void;
  onToggleWishList: (userId: string) => void;
  onAddProfileComment: (profileUserId: string, text: string) => void;
  onSelectInterest: (tag: string) => void;
  onBlockUser: (userId: string) => void;
  onReportUser: (userId: string) => void;
  onGoToProfileSubTab: (sub: ProfileSubTab) => void;
  onGoToTab: (tab: TopTabId, subTab?: string) => void;
}

export function UserProfilePage({
  user,
  allUsers,
  usersById,
  activeUser,
  achievements,
  isWished,
  wishLists,
  petActivity = [],
  luvCount,
  profileComments,
  friendRequests,
  onBack,
  onViewProfile,
  onOpenChat,
  onOpenSendLuv,
  onSendWink,
  onOpenFlirtModal,
  onSendFriendRequest,
  onAcceptFriendRequestFromUser,
  onBuyPet,
  onBuyAgainPet,
  onToggleWishList,
  onAddProfileComment,
  onSelectInterest,
  onBlockUser,
  onReportUser,
  onGoToProfileSubTab,
  onGoToTab,
}: UserProfilePageProps) {
  const [commentDraft, setCommentDraft] = useState('');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [showAllOwned, setShowAllOwned] = useState(false);
  const [wishersExpanded, setWishersExpanded] = useState(false);

  useEffect(() => {
    setCommentDraft('');
    setLightboxIndex(null);
    setShowAllOwned(false);
    setWishersExpanded(false);
  }, [user.id]);

  const isSelf = user.id === activeUser.id;
  const isMine = user.ownerId === activeUser.id;
  const owner = user.ownerId ? usersById[user.ownerId] : null;
  const firstName = user.name.split(' ')[0];
  const targetStats = useMemo(() => getUserAssetStats(user, allUsers), [user, allUsers]);
  const allRanked = useMemo(() => computeRankedPlayers(allUsers), [allUsers]);
  const userRanking = useMemo(
    () => allRanked.find((r) => r.userId === user.id) ?? null,
    [allRanked, user.id]
  );
  const ownerRanking = useMemo(
    () => (owner ? allRanked.find((r) => r.userId === owner.id) ?? null : null),
    [allRanked, owner]
  );

  const countryMeta = getCountryMeta(user.countryCode);
  const ownerCountryMeta = owner ? getCountryMeta(owner.countryCode) : null;

  const ownedPets = useMemo(
    () =>
      allUsers
        .filter((u) => u.ownerId === user.id)
        .sort((a, b) => b.petValue - a.petValue),
    [allUsers, user.id]
  );
  const visibleOwnedPets = showAllOwned ? ownedPets : ownedPets.slice(0, 4);

  const wishers = useMemo(
    () =>
      wishLists
        ? allUsers.filter(
            (u) => u.id !== user.id && (wishLists[u.id] ?? []).includes(user.id)
          )
        : [],
    [wishLists, allUsers, user.id]
  );

  const ownershipHistory = useMemo(
    () =>
      [...petActivity]
        .filter((e) => e.targetId === user.id && (e.type === 'buy' || e.type === 'buy_again' || e.type === 'sell' || e.type === 'treat'))
        .sort((a, b) => b.createdAt - a.createdAt)
        .slice(0, 6),
    [petActivity, user.id]
  );

  const photos = user.gallery.length > 0 ? user.gallery : [user.avatar];
  const wallComments = [...profileComments]
    .filter((c) => c.profileUserId === user.id)
    .sort((a, b) => b.createdAt - a.createdAt);

  const friendshipStatus = isSelf
    ? 'none'
    : getFriendshipStatus(friendRequests, activeUser.id, user.id);

  const nextPrice = Math.round(user.petValue * 1.1);
  const buyAgainCost = getBuyAgainCost(user.petValue);
  const memberSinceYear = new Date(user.joinedAt).getFullYear();

  const {
    preset,
    wrapperStyle,
    cardStyle,
    accentTextStyle,
    accentBorderStyle,
  } = buildSkinStyles(user.profileSkin);

  const isDark = preset.isDark;
  const headerBarStyle = {
    background: isDark
      ? 'rgba(255,255,255,0.08)'
      : 'linear-gradient(to bottom, #f9f9f9, #ececec)',
    borderColor: isDark ? preset.borderColor : '#d4d4d4',
    color: isDark ? preset.textPrimary : '#222222',
  };
  const linkClass = isDark
    ? 'font-bold text-sky-300 hover:underline cursor-pointer'
    : 'font-bold text-[#0066cc] hover:underline cursor-pointer';
  const mutedTextStyle = { color: preset.textMuted };
  const primaryTextStyle = { color: preset.textPrimary };

  function handleCommentSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = commentDraft.trim();
    if (!trimmed) return;
    onAddProfileComment(user.id, trimmed);
    setCommentDraft('');
  }

  return (
    <section
      style={{ ...wrapperStyle, ...accentBorderStyle }}
      className="rounded-lg border-2 p-2.5 sm:p-4 shadow-sm text-[12px]"
    >
      {/* Compact Skin & Back Bar */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1 rounded-[3px] border border-[#c4c4c4] bg-white/95 px-2.5 py-1 text-[11px] font-bold text-[#333333] hover:bg-white cursor-pointer"
            >
              <ArrowLeft className="h-3 w-3" />
              Back
            </button>
          )}
          <span
            style={{
              backgroundColor: isDark ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.92)',
              color: isDark ? '#ffffff' : '#222222',
            }}
            className="inline-flex items-center gap-1.5 rounded-[3px] border border-black/10 px-2 py-1 text-[11px] font-bold"
          >
            <Palette className="h-3 w-3" style={accentTextStyle} />
            {preset.name}
          </span>
        </div>

        {isSelf && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onGoToProfileSubTab('edit')}
              className="inline-flex items-center gap-1 rounded-[3px] border border-[#c4c4c4] bg-white/95 px-2.5 py-1 text-[11px] font-bold text-[#333333] hover:bg-white cursor-pointer"
            >
              <Edit3 className="h-3 w-3 text-[#0066cc]" />
              Edit Profile
            </button>
            <button
              type="button"
              onClick={() => onGoToProfileSubTab('skin')}
              className="inline-flex items-center gap-1 rounded-[3px] bg-[#ff4d88] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#e11d48] cursor-pointer"
            >
              <Palette className="h-3 w-3" />
              Customize Skin
            </button>
          </div>
        )}
      </div>

      {/* CLASSIC TAGGED 3-COLUMN PROFILE LAYOUT (230px | 1fr | 220px) */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-[230px_minmax(0,1fr)_220px] items-start">
        {/* LEFT COLUMN: AVATAR & QUICK ACTIONS */}
        <aside className="space-y-3">
          <div style={cardStyle} className="overflow-hidden rounded-[3px] border shadow-2xs">
            <div
              style={headerBarStyle}
              className="flex items-center justify-between gap-2 border-b px-2.5 py-1.5 text-[12px] font-bold"
            >
              <span className="truncate">{user.name}</span>
              <span
                className={`inline-flex shrink-0 items-center gap-1 text-[11px] font-bold ${
                  isUserVisiblyOnline(user)
                    ? isDark
                      ? 'text-emerald-300'
                      : 'text-[#2a8a00]'
                    : isDark
                    ? 'text-slate-400'
                    : 'text-[#888888]'
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    isUserVisiblyOnline(user) ? 'bg-[#2ecc71]' : 'bg-slate-400'
                  }`}
                />
                {isUserVisiblyOnline(user) ? 'Online' : 'Offline'}
              </span>
            </div>

            <div className="p-2.5">
              {/* Main Square Photo */}
              <button
                type="button"
                onClick={() => setLightboxIndex(0)}
                title="Click to enlarge photo"
                className="group relative block aspect-square w-full overflow-hidden rounded-none border border-[#bbbbbb] bg-[#dddddd] cursor-pointer"
              >
                <Avatar
                  src={user.avatar}
                  name={user.name}
                  className="h-full w-full"
                  imgClassName="object-cover object-top transition-transform group-hover:scale-[1.03]"
                  showGifBadge
                  gifBadgeClassName="bottom-1.5 left-1.5"
                />
              </button>

              {/* Gallery Thumbnails */}
              {photos.length > 1 && (
                <div className="mt-1.5 flex gap-1 overflow-x-auto pb-0.5">
                  {photos.map((photo, idx) => (
                    <button
                      key={`${user.id}-thumb-${idx}`}
                      type="button"
                      onClick={() => setLightboxIndex(idx)}
                      title="Enlarge photo"
                      className="h-10 w-10 shrink-0 overflow-hidden rounded-none border border-[#cccccc] hover:border-[#ff4d88] cursor-pointer"
                    >
                      <Avatar
                        src={photo}
                        name={`${user.name} photo ${idx + 1}`}
                        className="h-full w-full"
                        showGifBadge
                      />
                    </button>
                  ))}
                </div>
              )}

              {/* Compact Bio Meta */}
              <div style={mutedTextStyle} className="mt-2 leading-relaxed text-[12px]">
                <p>
                  {user.age} / {user.gender}
                </p>
                <p>
                  {user.city}, {countryMeta.name}{' '}
                  <span aria-hidden="true">{countryMeta.flag}</span>
                </p>
                <p className="text-[11px] opacity-80">Member since {memberSinceYear}</p>
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 rounded bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-[#e11d48] tabular-nums">
                    💖 {luvCount} {luvCount === 1 ? 'Luv' : 'Luvs'}
                  </span>
                  <TierBadge value={user.petValue} compact />
                </div>
              </div>

              {/* Action Links List (Classic Tagged) */}
              {!isSelf && (
                <ul
                  style={{ borderColor: preset.borderColor }}
                  className="mt-2.5 divide-y border-t text-[12px]"
                >
                  <li>
                    <button
                      type="button"
                      onClick={() => onOpenChat(user.id)}
                      className={`flex w-full items-center gap-2 px-1 py-1.5 text-left ${linkClass} hover:bg-black/5`}
                    >
                      <span aria-hidden="true">✉️</span>
                      Send Message
                    </button>
                  </li>
                  <li>
                    {friendshipStatus === 'friends' ? (
                      <span className="flex w-full items-center gap-2 px-1 py-1.5 font-bold text-[#2a8a00]">
                        <span aria-hidden="true">✅</span>
                        Friends
                      </span>
                    ) : friendshipStatus === 'pending_outgoing' ? (
                      <span style={mutedTextStyle} className="flex w-full items-center gap-2 px-1 py-1.5 font-semibold">
                        <span aria-hidden="true">⏳</span>
                        Friend Request Sent
                      </span>
                    ) : friendshipStatus === 'pending_incoming' ? (
                      <button
                        type="button"
                        onClick={() => onAcceptFriendRequestFromUser(user.id)}
                        className="flex w-full items-center gap-2 px-1 py-1.5 text-left font-bold text-[#2a8a00] hover:bg-emerald-50 cursor-pointer"
                      >
                        <span aria-hidden="true">✅</span>
                        Accept Friend Request
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onSendFriendRequest(user.id)}
                        className={`flex w-full items-center gap-2 px-1 py-1.5 text-left ${linkClass} hover:bg-black/5`}
                      >
                        <span aria-hidden="true">➕</span>
                        Add as Friend
                      </button>
                    )}
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => onOpenSendLuv(user.id)}
                      className={`flex w-full items-center gap-2 px-1 py-1.5 text-left ${linkClass} hover:bg-black/5`}
                    >
                      <span aria-hidden="true">❤️</span>
                      Send Daily Luv
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => onSendWink(user.id)}
                      className={`flex w-full items-center gap-2 px-1 py-1.5 text-left ${linkClass} hover:bg-black/5`}
                    >
                      <span aria-hidden="true">😉</span>
                      Send a Wink
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => onOpenFlirtModal(user.id)}
                      className={`flex w-full items-center gap-2 px-1 py-1.5 text-left ${linkClass} hover:bg-black/5`}
                    >
                      <span aria-hidden="true">💘</span>
                      Send Luv-Flirt
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => onToggleWishList(user.id)}
                      className={`flex w-full items-center gap-2 px-1 py-1.5 text-left ${linkClass} hover:bg-black/5`}
                    >
                      <span aria-hidden="true">{isWished ? '★' : '⭐'}</span>
                      {isWished ? 'Remove from Wish List' : 'Add to Wish List'}
                    </button>
                  </li>
                </ul>
              )}
            </div>
          </div>

          {/* Safety Controls */}
          {!isSelf && (
            <div className="flex items-center justify-center gap-3 text-[11px]">
              <button
                type="button"
                onClick={() => onBlockUser(user.id)}
                className="inline-flex items-center gap-1 rounded-[2px] border border-black/10 bg-white/90 px-2 py-1 font-semibold text-[#555555] hover:text-[#e11d48] cursor-pointer"
              >
                <Ban className="h-3 w-3" />
                Block
              </button>
              <button
                type="button"
                onClick={() => onReportUser(user.id)}
                className="inline-flex items-center gap-1 rounded-[2px] border border-black/10 bg-white/90 px-2 py-1 font-semibold text-[#555555] hover:text-amber-600 cursor-pointer"
              >
                <AlertTriangle className="h-3 w-3" />
                Report
              </button>
            </div>
          )}
        </aside>

        {/* CENTER COLUMN: BUY BOX, STATS, OWNED GRID, INFO & WALL */}
        <main className="min-w-0 space-y-3">
          {/* LUV HEARTS GAME STATS & BUY BANNER */}
          <div style={cardStyle} className="overflow-hidden rounded-[3px] border shadow-2xs">
            <div
              style={headerBarStyle}
              className="flex items-center justify-between border-b px-2.5 py-1.5 text-[12px] font-bold"
            >
              <span>Luv Hearts Game Stats</span>
              <span style={mutedTextStyle} className="text-[11px] font-normal">
                ID: #{user.id.replace(/^u_/, '').toUpperCase()}
              </span>
            </div>

            <div className="p-2.5 space-y-3">
              {/* Classic Cream/Orange Buy Banner */}
              <div
                className={`flex flex-col gap-3 rounded-[3px] border p-3 sm:flex-row sm:items-center sm:justify-between ${
                  isDark
                    ? 'border-amber-400/40 bg-amber-500/10'
                    : 'border-[#f5d5b5] bg-[#fff9f2]'
                }`}
              >
                <div>
                  <p
                    style={mutedTextStyle}
                    className="text-[10px] font-bold uppercase tracking-wide"
                  >
                    {isMine ? 'Your Pet — Current Value' : 'Current Buy Price'}
                  </p>
                  <p
                    className={`text-[20px] font-extrabold leading-tight ${
                      isDark ? 'text-emerald-300' : 'text-[#2a8a00]'
                    }`}
                  >
                    <CashDisplay value={user.petValue} />
                  </p>
                  <p style={mutedTextStyle} className="text-[11px]">
                    Next value after purchase:{' '}
                    <strong style={primaryTextStyle}>
                      <CashDisplay value={nextPrice} />
                    </strong>{' '}
                    (+10%)
                  </p>
                </div>

                {!isSelf && (
                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    {isMine ? (
                      <button
                        type="button"
                        onClick={() => onBuyAgainPet(user.id)}
                        className="rounded-[3px] border border-[#d9a300] bg-gradient-to-b from-[#ffda44] to-[#f2b705] px-4 py-2 text-[12px] font-bold text-[#222222] hover:from-[#f2b705] hover:to-[#e0a800] cursor-pointer"
                      >
                        Buy Again (+{formatShortCash(buyAgainCost)})
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onBuyPet(user.id)}
                        className="rounded-[3px] border border-[#cc6600] bg-gradient-to-b from-[#ff9900] to-[#e67300] px-4 py-2 text-[12px] font-bold text-white hover:from-[#e67300] hover:to-[#cc6600] cursor-pointer"
                      >
                        Buy Heart
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onToggleWishList(user.id)}
                      className="rounded-[3px] border border-[#bbbbbb] bg-gradient-to-b from-white to-[#e6e6e6] px-3 py-2 text-[12px] font-bold text-[#333333] hover:from-[#f7f7f7] hover:to-[#dcdcdc] cursor-pointer"
                    >
                      {isWished ? '★ Wish Listed' : '+ Wish List'}
                    </button>
                  </div>
                )}
              </div>

              {/* 2-Column Financial Breakdown & Owner Comparison */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="divide-y divide-dotted divide-[#e0e0e0] text-[12px]">
                  <div className="flex items-center justify-between py-1">
                    <span style={mutedTextStyle}>Cash on Hand:</span>
                    <strong className={isDark ? 'text-emerald-300' : 'text-[#2a8a00]'}>
                      <CashDisplay value={user.petCash} />
                    </strong>
                  </div>
                  <div className="flex items-center justify-between py-1">
                    <span style={mutedTextStyle}>Total Assets:</span>
                    <strong style={primaryTextStyle}>
                      <CashDisplay value={targetStats.totalAssets} />
                    </strong>
                  </div>
                  <div className="flex items-center justify-between py-1">
                    <span style={mutedTextStyle}>Pets Owned:</span>
                    <strong style={primaryTextStyle} className="tabular-nums">
                      {targetStats.ownedPetsCount}
                    </strong>
                  </div>
                  <div className="flex items-center justify-between py-1">
                    <span style={mutedTextStyle}>Liquidity Ratio:</span>
                    <strong
                      className={`tabular-nums ${
                        userRanking?.isValueEligible
                          ? isDark
                            ? 'text-emerald-300'
                            : 'text-[#2a8a00]'
                          : isDark
                          ? 'text-amber-300'
                          : 'text-[#888888]'
                      }`}
                    >
                      {targetStats.cashToAssetRatio}%{' '}
                      {userRanking?.isValueEligible ? '(Eligible)' : '(Low Liquidity)'}
                    </strong>
                  </div>
                </div>

                {/* Current Owner Card */}
                <div>
                  <p style={mutedTextStyle} className="mb-1 text-[11px] font-bold">
                    Owned By:
                  </p>
                  {owner ? (
                    <div
                      style={{ borderColor: isDark ? preset.borderColor : '#e2e2e2' }}
                      className={`flex items-center gap-2.5 rounded-[2px] border p-2 ${
                        isDark ? 'bg-white/5' : 'bg-[#f9f9f9]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onViewProfile(owner.id)}
                        className="shrink-0 cursor-pointer"
                      >
                        <Avatar
                          src={owner.avatar}
                          name={owner.name}
                          className="h-11 w-11 rounded-none border border-[#bbbbbb]"
                          online={isUserVisiblyOnline(owner)}
                        />
                      </button>
                      <div className="min-w-0 leading-snug">
                        <button
                          type="button"
                          onClick={() => onViewProfile(owner.id)}
                          className={`truncate ${linkClass}`}
                        >
                          {owner.id === activeUser.id ? `${owner.name} (You)` : owner.name}
                        </button>{' '}
                        {ownerCountryMeta && (
                          <span aria-hidden="true">{ownerCountryMeta.flag}</span>
                        )}
                        <p style={mutedTextStyle} className="text-[11px]">
                          Value: <CashDisplay value={owner.petValue} className="font-bold" />
                        </p>
                        <p style={mutedTextStyle} className="text-[11px]">
                          Country Rank:{' '}
                          {ownerRanking?.countryValueRank
                            ? `#${ownerRanking.countryValueRank.toLocaleString()}`
                            : 'Unranked'}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div
                      style={{ borderColor: isDark ? preset.borderColor : '#d6ebd0' }}
                      className={`rounded-[2px] border border-dashed p-2.5 ${
                        isDark ? 'bg-emerald-500/10' : 'bg-[#f4fbf1]'
                      }`}
                    >
                      <p className={`text-[12px] font-bold ${isDark ? 'text-emerald-300' : 'text-[#2a8a00]'}`}>
                        🐾 Free Agent (Unowned)
                      </p>
                      <p style={mutedTextStyle} className="text-[11px]">
                        Available to buy at base price
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* TOP OWNED HEARTS / PETS THUMBNAIL GRID (4-COLUMN CLASSIC TAGGED) */}
          <div style={cardStyle} className="overflow-hidden rounded-[3px] border shadow-2xs">
            <div
              style={headerBarStyle}
              className="flex items-center justify-between border-b px-2.5 py-1.5 text-[12px] font-bold"
            >
              <span>Top Owned Hearts ({ownedPets.length} Total)</span>
              {ownedPets.length > 4 && (
                <button
                  type="button"
                  onClick={() => setShowAllOwned((prev) => !prev)}
                  className={`text-[11px] font-normal ${linkClass}`}
                >
                  {showAllOwned ? 'Show Top 4' : `View All ${ownedPets.length} »`}
                </button>
              )}
            </div>
            <div className="p-2.5">
              {ownedPets.length === 0 ? (
                <p style={mutedTextStyle} className="py-4 text-center text-[11px]">
                  {firstName} doesn&apos;t own any Hearts yet.
                </p>
              ) : (
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {visibleOwnedPets.map((pet) => (
                    <button
                      key={pet.id}
                      type="button"
                      onClick={() => onViewProfile(pet.id)}
                      className={`group rounded-[2px] border p-1.5 text-center transition-colors cursor-pointer ${
                        isDark
                          ? 'border-white/15 bg-white/5 hover:border-[#ff4d88]'
                          : 'border-[#e0e0e0] bg-[#fafafa] hover:border-[#ff4d88] hover:bg-white'
                      }`}
                    >
                      <div className="mb-1 aspect-square w-full overflow-hidden border border-[#cccccc] bg-[#eeeeee]">
                        <Avatar
                          src={pet.avatar}
                          name={pet.name}
                          className="h-full w-full"
                          imgClassName="object-cover object-top"
                          showGifBadge
                        />
                      </div>
                      <span
                        className={`block truncate text-[11px] font-bold group-hover:underline ${
                          isDark ? 'text-sky-300' : 'text-[#0066cc]'
                        }`}
                      >
                        {pet.name}
                      </span>
                      <span
                        className={`text-[11px] font-bold ${
                          isDark ? 'text-emerald-300' : 'text-[#2a8a00]'
                        }`}
                      >
                        <CashDisplay value={pet.petValue} />
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* ABOUT ME, BASIC INFO, INTERESTS & BADGES */}
          <div style={cardStyle} className="overflow-hidden rounded-[3px] border shadow-2xs">
            <div
              style={headerBarStyle}
              className="border-b px-2.5 py-1.5 text-[12px] font-bold"
            >
              About {firstName}
            </div>
            <div className="p-2.5 space-y-2.5">
              <p style={primaryTextStyle} className="text-[12px] leading-relaxed">
                {user.bio}
              </p>
              <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-2 divide-y divide-dotted divide-[#e0e0e0] text-[11px]">
                <div className="flex justify-between py-1">
                  <span style={mutedTextStyle}>Relationship:</span>
                  <strong style={primaryTextStyle}>
                    {user.relationshipStatus ?? 'Single'}
                  </strong>
                </div>
                <div className="flex justify-between py-1">
                  <span style={mutedTextStyle}>Looking For:</span>
                  <strong style={primaryTextStyle} className="truncate ml-2">
                    {user.lookingFor ?? 'Dating, New Friends & Fun'}
                  </strong>
                </div>
              </div>
              <InterestTags
                interests={user.interests}
                activeUserInterests={activeUser.interests}
                highlightShared={!isSelf}
                onSelectTag={onSelectInterest}
              />
              <div className="rounded-[2px] border border-slate-200/80 bg-white/95 p-2 text-slate-900">
                <BadgeStrip achievements={achievements} label="Achievements Showcase" />
              </div>
            </div>
          </div>

          {/* PROFILE WALL COMMENTS */}
          <div style={cardStyle} className="overflow-hidden rounded-[3px] border shadow-2xs">
            <div
              style={headerBarStyle}
              className="border-b px-2.5 py-1.5 text-[12px] font-bold"
            >
              {firstName}&apos;s Wall ({wallComments.length})
            </div>
            <div className="p-2.5">
              <form onSubmit={handleCommentSubmit} className="space-y-1.5">
                <textarea
                  value={commentDraft}
                  onChange={(e) => setCommentDraft(e.target.value)}
                  maxLength={240}
                  placeholder={`Write a comment on ${firstName}'s wall...`}
                  className="h-14 w-full resize-y rounded-[2px] border border-[#cccccc] bg-white p-2 text-[12px] text-[#333333] placeholder:text-[#999999] focus:border-[#ff4d88] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={!commentDraft.trim()}
                  className={`rounded-[3px] border px-3 py-1.5 text-[12px] font-bold ${
                    commentDraft.trim()
                      ? 'border-[#bbbbbb] bg-gradient-to-b from-white to-[#e6e6e6] text-[#333333] hover:from-[#f5f5f5] hover:to-[#dcdcdc] cursor-pointer'
                      : 'border-[#dcdcdc] bg-[#f4f4f4] text-[#aaaaaa] cursor-not-allowed'
                  }`}
                >
                  Post Comment
                </button>
              </form>

              <div className="mt-2.5 divide-y divide-[#eeeeee]">
                {wallComments.length === 0 ? (
                  <p style={mutedTextStyle} className="py-4 text-center text-[11px]">
                    No comments yet. Be the first to post on {firstName}&apos;s wall!
                  </p>
                ) : (
                  wallComments.map((c) => {
                    const author = usersById[c.authorId];
                    if (!author) return null;
                    return (
                      <article key={c.id} className="flex gap-2 py-2">
                        <button
                          type="button"
                          onClick={() => onViewProfile(author.id)}
                          className="shrink-0 cursor-pointer"
                        >
                          <Avatar
                            src={author.avatar}
                            name={author.name}
                            className="h-9 w-9 rounded-none border border-[#cccccc]"
                            online={isUserVisiblyOnline(author)}
                          />
                        </button>
                        <div className="min-w-0 flex-1 leading-snug">
                          <div className="flex flex-wrap items-baseline gap-1.5">
                            <button
                              type="button"
                              onClick={() => onViewProfile(author.id)}
                              className={linkClass}
                            >
                              {author.name}
                            </button>
                            <span style={mutedTextStyle} className="text-[11px]">
                              • {formatRelativeTime(c.createdAt)}
                            </span>
                          </div>
                          <p style={primaryTextStyle} className="mt-0.5 text-[12px]">
                            {c.text}
                          </p>
                        </div>
                      </article>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </main>

        {/* RIGHT COLUMN: LEADERBOARD STANDINGS, WISHERS & OWNERSHIP HISTORY */}
        <aside className="space-y-3">
          {/* Leaderboard Standings */}
          <div style={cardStyle} className="overflow-hidden rounded-[3px] border shadow-2xs">
            <div
              style={headerBarStyle}
              className="border-b px-2.5 py-1.5 text-[12px] font-bold"
            >
              Leaderboard Standings
            </div>
            <div className="p-2.5 space-y-2">
              <div
                className={`rounded-[3px] border p-2 text-center ${
                  isDark
                    ? 'border-rose-400/30 bg-rose-500/15'
                    : 'border-[#f5c6df] bg-[#fdf2f8]'
                }`}
              >
                <p style={mutedTextStyle} className="text-[11px]">
                  <span aria-hidden="true">{countryMeta.flag}</span> {countryMeta.name} Rank
                </p>
                <p className={`text-[18px] font-extrabold tabular-nums ${isDark ? 'text-rose-200' : 'text-[#d62d66]'}`}>
                  {userRanking?.isValueEligible && userRanking.countryValueRank
                    ? `#${userRanking.countryValueRank.toLocaleString()}`
                    : 'Unranked'}
                </p>
              </div>

              <div
                className={`rounded-[3px] border p-2 text-center ${
                  isDark
                    ? 'border-white/15 bg-white/5'
                    : 'border-[#dddddd] bg-[#f7f7f7]'
                }`}
              >
                <p style={mutedTextStyle} className="text-[11px]">
                  🌍 Global Top 10,000
                </p>
                <p style={primaryTextStyle} className="text-[16px] font-extrabold tabular-nums">
                  {userRanking?.isValueEligible && userRanking.globalValueRank
                    ? userRanking.globalValueRank <= TOP_RANK_LIMIT
                      ? `#${userRanking.globalValueRank.toLocaleString()}`
                      : '10,000+'
                    : 'Unranked'}
                </p>
              </div>

              {userRanking && !userRanking.isValueEligible && (
                <p
                  title={userRanking.valueIneligibleReasons.join(' · ')}
                  style={mutedTextStyle}
                  className="text-center text-[10px]"
                >
                  🏳️ Low Liquidity — {userRanking.valueIneligibleReasons[0]}
                </p>
              )}

              <div className="pt-0.5 text-center">
                <button
                  type="button"
                  onClick={() => onGoToTab('pets', 'leaderboards')}
                  className={`text-[11px] font-normal ${linkClass}`}
                >
                  View Full Top 10,000 »
                </button>
              </div>
            </div>
          </div>

          {/* Wishers Box */}
          {wishLists && (
            <div style={cardStyle} className="overflow-hidden rounded-[3px] border shadow-2xs">
              <div
                style={headerBarStyle}
                className="flex items-center justify-between border-b px-2.5 py-1.5 text-[12px] font-bold"
              >
                <span className="inline-flex items-center gap-1">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                  Wishers ({wishers.length})
                </span>
                {wishers.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setWishersExpanded((prev) => !prev)}
                    className={`text-[11px] font-normal ${linkClass}`}
                  >
                    {wishersExpanded ? 'Hide' : 'Show »'}
                  </button>
                )}
              </div>
              <div className="p-2.5 text-[11px]">
                {wishers.length === 0 ? (
                  <p style={mutedTextStyle}>Nobody has wish-listed {firstName} yet.</p>
                ) : !wishersExpanded ? (
                  <div className="flex flex-wrap items-center gap-1">
                    {wishers.slice(0, 6).map((w) => (
                      <button
                        key={w.id}
                        type="button"
                        onClick={() => onViewProfile(w.id)}
                        title={`${w.name} · Cash: ${formatShortCash(w.petCash)}`}
                        className="cursor-pointer"
                      >
                        <Avatar
                          src={w.avatar}
                          name={w.name}
                          className="h-8 w-8 rounded-none border border-[#cccccc]"
                          online={isUserVisiblyOnline(w)}
                        />
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="divide-y divide-[#eeeeee]">
                    {wishers.map((w) => (
                      <div key={w.id} className="py-1.5 space-y-1">
                        <div className="flex items-center gap-2">
                          <Avatar
                            src={w.avatar}
                            name={w.name}
                            className="h-7 w-7 shrink-0 rounded-none border border-[#cccccc]"
                          />
                          <div className="min-w-0 leading-tight">
                            <button
                              type="button"
                              onClick={() => onViewProfile(w.id)}
                              className={`block truncate ${linkClass}`}
                            >
                              {w.name}
                            </button>
                            <span style={mutedTextStyle} className="text-[10px]">
                              Cash: <CashDisplay value={w.petCash} />
                            </span>
                          </div>
                        </div>
                        {w.id !== activeUser.id && (
                          <div className="flex gap-1">
                            <button
                              type="button"
                              onClick={() =>
                                w.ownerId === activeUser.id
                                  ? onBuyAgainPet(w.id)
                                  : onBuyPet(w.id)
                              }
                              className="inline-flex items-center gap-0.5 rounded-[2px] border border-[#cc6600] bg-[#ff9900] px-1.5 py-0.5 text-[10px] font-bold text-white cursor-pointer"
                            >
                              <PawPrint className="h-2.5 w-2.5" />
                              Buy
                            </button>
                            <button
                              type="button"
                              onClick={() => onOpenSendLuv(w.id)}
                              className="inline-flex items-center gap-0.5 rounded-[2px] bg-[#e11d48] px-1.5 py-0.5 text-[10px] font-bold text-white cursor-pointer"
                            >
                              <Heart className="h-2.5 w-2.5" />
                              Luv
                            </button>
                            <button
                              type="button"
                              onClick={() => onOpenChat(w.id)}
                              className="inline-flex items-center gap-0.5 rounded-[2px] bg-[#0066cc] px-1.5 py-0.5 text-[10px] font-bold text-white cursor-pointer"
                            >
                              <MessageCircle className="h-2.5 w-2.5" />
                              Chat
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Ownership History */}
          <div style={cardStyle} className="overflow-hidden rounded-[3px] border shadow-2xs">
            <div
              style={headerBarStyle}
              className="border-b px-2.5 py-1.5 text-[12px] font-bold"
            >
              Ownership History
            </div>
            <div className="p-2.5 text-[11px] leading-relaxed">
              {ownershipHistory.length === 0 ? (
                <p style={mutedTextStyle}>No purchase history recorded yet.</p>
              ) : (
                <ul className="space-y-1.5">
                  {ownershipHistory.map((entry) => {
                    const actor = usersById[entry.actorId];
                    if (!actor) return null;
                    return (
                      <li key={entry.id} style={primaryTextStyle}>
                        •{' '}
                        {entry.type === 'sell' ? (
                          <>
                            Released by{' '}
                            <button
                              type="button"
                              onClick={() => onViewProfile(actor.id)}
                              className={linkClass}
                            >
                              {actor.name}
                            </button>
                          </>
                        ) : entry.type === 'treat' ? (
                          <>
                            {entry.treatEmoji} {entry.treatName} from{' '}
                            <button
                              type="button"
                              onClick={() => onViewProfile(actor.id)}
                              className={linkClass}
                            >
                              {actor.name}
                            </button>
                          </>
                        ) : (
                          <>
                            {entry.type === 'buy_again' ? 'Re-bought by ' : 'Bought by '}
                            <button
                              type="button"
                              onClick={() => onViewProfile(actor.id)}
                              className={linkClass}
                            >
                              {actor.name}
                            </button>{' '}
                            for{' '}
                            <strong>
                              <CashDisplay value={entry.amount} />
                            </strong>
                          </>
                        )}{' '}
                        <span style={mutedTextStyle} className="text-[10px]">
                          ({formatRelativeTime(entry.createdAt)})
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        </aside>
      </div>

      {/* Photo Lightbox Overlay */}
      {lightboxIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Photo lightbox"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
          onClick={() => setLightboxIndex(null)}
        >
          <div
            className="relative max-w-2xl w-full flex flex-col items-center"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLightboxIndex(null)}
              aria-label="Close photo lightbox"
              className="absolute -top-10 right-0 flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/30 cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            <img
              src={photos[lightboxIndex] ?? user.avatar}
              alt={`${user.name} photo ${lightboxIndex + 1}`}
              className="max-h-[78vh] w-auto rounded-lg object-contain shadow-2xl"
            />

            {photos.length > 1 && (
              <div className="mt-4 flex items-center gap-4 text-white">
                <button
                  type="button"
                  onClick={() =>
                    setLightboxIndex((prev) =>
                      prev === null ? 0 : (prev - 1 + photos.length) % photos.length
                    )
                  }
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/15 hover:bg-white/30 cursor-pointer"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <span className="text-xs font-bold tabular-nums">
                  {lightboxIndex + 1} / {photos.length}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setLightboxIndex((prev) =>
                      prev === null ? 0 : (prev + 1) % photos.length
                    )
                  }
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/15 hover:bg-white/30 cursor-pointer"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
