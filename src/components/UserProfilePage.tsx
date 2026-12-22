import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Ban,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Edit3,
  MessageCircle,
  Palette,
  PawPrint,
  UserPlus,
  X,
} from 'lucide-react';
import type {
  AchievementProgress,
  FriendRequest,
  ProfileComment,
  ProfileSubTab,
  TopTabId,
  UserProfile,
} from '../types';
import { buildSkinStyles } from '../utils/profileSkins';
import { getUserAssetStats } from '../utils/currency';
import {
  formatRelativeTime,
  getFriendshipStatus,
  isUserVisiblyOnline,
} from '../utils/storage';
import { Avatar } from './Avatar';
import { BadgeStrip } from './BadgeStrip';
import { CashDisplay } from './CashDisplay';
import { InterestTags } from './InterestTags';
import { PetActionButtons } from './PetActionButtons';
import { PetsStatsPanel } from './PetsStatsPanel';
import { TierBadge } from './TierBadge';

interface UserProfilePageProps {
  user: UserProfile;
  allUsers: UserProfile[];
  usersById: Record<string, UserProfile>;
  activeUser: UserProfile;
  achievements: AchievementProgress[];
  isWished: boolean;
  wishListIds: string[];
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
  wishListIds,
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

  useEffect(() => {
    setCommentDraft('');
    setLightboxIndex(null);
  }, [user.id]);

  const isSelf = user.id === activeUser.id;
  const owner = user.ownerId ? usersById[user.ownerId] : null;
  const targetStats = getUserAssetStats(user, allUsers);
  const photos = user.gallery.length > 0 ? user.gallery : [user.avatar];
  const wallComments = [...profileComments]
    .filter((c) => c.profileUserId === user.id)
    .sort((a, b) => b.createdAt - a.createdAt);

  const friendshipStatus = isSelf
    ? 'none'
    : getFriendshipStatus(friendRequests, activeUser.id, user.id);

  const {
    preset,
    wrapperStyle,
    cardStyle,
    accentTextStyle,
    accentBorderStyle,
  } = buildSkinStyles(user.profileSkin);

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
      className="rounded-xl border-2 p-3 sm:p-5 shadow-md"
    >
      {/* Top Skin & Back Navigation Bar */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white/95 px-2.5 py-1 text-xs font-bold text-slate-800 shadow-2xs hover:bg-white cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back
            </button>
          )}
          <span
            style={{
              backgroundColor: preset.isDark ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.88)',
              color: preset.isDark ? '#ffffff' : '#0f172a',
            }}
            className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-bold shadow-2xs"
          >
            <Palette className="h-3.5 w-3.5" style={accentTextStyle} />
            {preset.name}
          </span>
        </div>

        {isSelf && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onGoToProfileSubTab('edit')}
              className="inline-flex items-center gap-1 rounded-md bg-white/95 px-3 py-1 text-xs font-bold text-slate-800 shadow-2xs hover:bg-white cursor-pointer"
            >
              <Edit3 className="h-3.5 w-3.5 text-[#2563eb]" />
              Edit Profile
            </button>
            <button
              type="button"
              onClick={() => onGoToProfileSubTab('skin')}
              className="inline-flex items-center gap-1 rounded-md bg-[#e11d48] px-3 py-1 text-xs font-bold text-white shadow-2xs hover:bg-rose-700 cursor-pointer"
            >
              <Palette className="h-3.5 w-3.5" />
              Customize Skin
            </button>
          </div>
        )}
      </div>

      {/* Main 2-Column Tagged Profile Grid (260px Left | 1fr Right) */}
      <div className="grid gap-4 md:grid-cols-[260px_minmax(0,1fr)] items-start">
        {/* LEFT COLUMN (260px) */}
        <aside className="space-y-3">
          {/* Main Photo + Gallery Thumbnail Strip */}
          <div style={cardStyle} className="overflow-hidden rounded-lg border p-2.5 shadow-sm">
            <button
              type="button"
              onClick={() => setLightboxIndex(0)}
              title="Click to enlarge photo"
              className="group relative block aspect-square w-full overflow-hidden rounded border border-slate-200 bg-slate-100 cursor-pointer"
            >
              <Avatar
                src={user.avatar}
                name={user.name}
                className="h-full w-full"
                imgClassName="object-cover object-top transition-transform group-hover:scale-[1.03]"
                showGifBadge
                gifBadgeClassName="bottom-2 left-2"
              />
              {isUserVisiblyOnline(user) && (
                <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded bg-white/95 px-2 py-0.5 text-[10px] font-bold text-emerald-700 shadow-2xs">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  Online Now
                </span>
              )}
            </button>

            {/* Gallery Thumbnail Strip */}
            <div className="mt-2 flex gap-1.5 overflow-x-auto pb-0.5">
              {photos.map((photo, idx) => (
                <button
                  key={`${user.id}-thumb-${idx}`}
                  type="button"
                  onClick={() => setLightboxIndex(idx)}
                  title="View full photo"
                  className="h-12 w-12 shrink-0 overflow-hidden rounded border border-slate-200 hover:border-[#e11d48] cursor-pointer"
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
            <p
              style={{ color: preset.textMuted }}
              className="mt-1 text-center text-[10px] font-medium"
            >
              {photos.length} {photos.length === 1 ? 'photo' : 'photos'} · Click to enlarge
            </p>
          </div>

          {/* Action Box (Stacked Full-Width Buttons) */}
          {!isSelf && (
            <div style={cardStyle} className="overflow-hidden rounded-lg border p-3 shadow-sm space-y-2">
              <button
                type="button"
                onClick={() => onOpenChat(user.id)}
                className="flex w-full items-center justify-center gap-2 rounded-md bg-[#2563eb] py-2 text-xs font-bold text-white shadow-2xs hover:bg-blue-700 cursor-pointer"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                Send Message
              </button>

              <button
                type="button"
                onClick={() => onOpenSendLuv(user.id)}
                className="flex w-full items-center justify-center gap-2 rounded-md bg-[#e11d48] py-2 text-xs font-bold text-white shadow-2xs hover:bg-rose-700 cursor-pointer"
              >
                <span aria-hidden="true">💖</span>
                Send Luv
              </button>

              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => onSendWink(user.id)}
                  className="flex items-center justify-center gap-1 rounded-md border border-slate-300 bg-white py-1.5 text-[11px] font-bold text-slate-800 hover:bg-slate-50 cursor-pointer"
                >
                  <span aria-hidden="true">😉</span>
                  Wink
                </button>
                <button
                  type="button"
                  onClick={() => onOpenFlirtModal(user.id)}
                  className="flex items-center justify-center gap-1 rounded-md border border-rose-300 bg-rose-50 py-1.5 text-[11px] font-bold text-[#e11d48] hover:bg-rose-100 cursor-pointer"
                >
                  <span aria-hidden="true">💘</span>
                  Luv-Flirt
                </button>
              </div>

              {friendshipStatus === 'friends' ? (
                <div className="flex w-full items-center justify-center gap-1.5 rounded-md border border-emerald-300 bg-emerald-50 py-2 text-xs font-bold text-emerald-800">
                  <Check className="h-3.5 w-3.5" />
                  Friends
                </div>
              ) : friendshipStatus === 'pending_outgoing' ? (
                <div className="flex w-full items-center justify-center gap-1.5 rounded-md border border-slate-300 bg-slate-100 py-2 text-xs font-semibold text-slate-600">
                  <Clock className="h-3.5 w-3.5" />
                  Request Sent
                </div>
              ) : friendshipStatus === 'pending_incoming' ? (
                <button
                  type="button"
                  onClick={() => onAcceptFriendRequestFromUser(user.id)}
                  className="flex w-full items-center justify-center gap-1.5 rounded-md bg-emerald-600 py-2 text-xs font-bold text-white hover:bg-emerald-700 cursor-pointer"
                >
                  <Check className="h-3.5 w-3.5" />
                  Accept Friend Request
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onSendFriendRequest(user.id)}
                  className="flex w-full items-center justify-center gap-1.5 rounded-md border border-slate-300 bg-white py-2 text-xs font-bold text-slate-800 hover:bg-slate-50 cursor-pointer"
                >
                  <UserPlus className="h-3.5 w-3.5 text-[#2563eb]" />
                  Add Friend
                </button>
              )}
            </div>
          )}

          {/* Pets Box */}
          <div style={cardStyle} className="overflow-hidden rounded-lg border shadow-sm">
            <div
              style={{ borderColor: preset.borderColor }}
              className="flex items-center justify-between border-b px-3 py-2"
            >
              <span
                style={{ color: preset.textPrimary }}
                className="inline-flex items-center gap-1.5 text-xs font-extrabold"
              >
                <PawPrint className="h-3.5 w-3.5 text-[#e11d48]" />
                Pets Info
              </span>
              <TierBadge value={user.petValue} compact />
            </div>

            <div className="p-3 space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span style={{ color: preset.textMuted }} className="font-medium">
                  Value
                </span>
                <CashDisplay
                  value={user.petValue}
                  className={`font-display text-base font-extrabold ${
                    preset.isDark ? 'text-rose-300' : 'text-[#e11d48]'
                  }`}
                />
              </div>

              <div className="flex items-center justify-between">
                <span style={{ color: preset.textMuted }} className="font-medium">
                  Cash
                </span>
                <CashDisplay
                  value={user.petCash}
                  className={`font-bold ${
                    preset.isDark ? 'text-emerald-300' : 'text-emerald-700'
                  }`}
                />
              </div>

              <div className="flex items-center justify-between">
                <span style={{ color: preset.textMuted }} className="font-medium">
                  Assets ({targetStats.cashToAssetRatio}% Cash)
                </span>
                <CashDisplay
                  value={targetStats.totalAssets}
                  className={`font-bold ${
                    preset.isDark ? 'text-sky-300' : 'text-[#2563eb]'
                  }`}
                />
              </div>

              <div className="flex items-center justify-between">
                <span style={{ color: preset.textMuted }} className="font-medium">
                  Current Owner
                </span>
                {owner ? (
                  <button
                    type="button"
                    onClick={() => onViewProfile(owner.id)}
                    style={accentTextStyle}
                    className="font-bold hover:underline cursor-pointer"
                  >
                    {owner.name.split(' ')[0]}
                  </button>
                ) : (
                  <span className={preset.isDark ? 'font-semibold text-emerald-300' : 'font-semibold text-emerald-700'}>
                    Unowned
                  </span>
                )}
              </div>

              {!isSelf && (
                <div className="pt-1">
                  <PetActionButtons
                    target={user}
                    activeUser={activeUser}
                    isWished={isWished}
                    onBuyPet={onBuyPet}
                    onBuyAgainPet={onBuyAgainPet}
                    onToggleWishList={onToggleWishList}
                    compact
                  />
                </div>
              )}
            </div>
          </div>

          {/* Discreet Safety Controls */}
          {!isSelf && (
            <div className="flex items-center justify-center gap-4 px-2 pt-1 text-[11px]">
              <button
                type="button"
                onClick={() => onBlockUser(user.id)}
                className="inline-flex items-center gap-1 rounded bg-white/85 px-2 py-1 font-semibold text-slate-700 hover:text-[#e11d48] cursor-pointer"
              >
                <Ban className="h-3 w-3" />
                Block User
              </button>
              <button
                type="button"
                onClick={() => onReportUser(user.id)}
                className="inline-flex items-center gap-1 rounded bg-white/85 px-2 py-1 font-semibold text-slate-700 hover:text-amber-600 cursor-pointer"
              >
                <AlertTriangle className="h-3 w-3" />
                Report
              </button>
            </div>
          )}
        </aside>

        {/* RIGHT COLUMN (1fr) */}
        <div className="min-w-0 space-y-4">
          {/* Profile Header + Badges */}
          <div style={cardStyle} className="rounded-lg border p-4 sm:p-5 shadow-sm space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h1
                  style={accentTextStyle}
                  className="font-display text-2xl sm:text-3xl font-extrabold leading-tight"
                >
                  {user.name}, <span className="tabular-nums">{user.age}</span>
                </h1>
                <p
                  style={{ color: preset.textMuted }}
                  className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium"
                >
                  <span>{user.gender}</span>
                  <span aria-hidden="true">·</span>
                  <span>{user.city}, UK</span>
                  <span aria-hidden="true">·</span>
                  <span
                    className={
                      isUserVisiblyOnline(user)
                        ? preset.isDark
                          ? 'font-bold text-emerald-300'
                          : 'font-bold text-emerald-700'
                        : ''
                    }
                  >
                    {isUserVisiblyOnline(user) ? '● Online Now' : 'Offline'}
                  </span>
                </p>
              </div>

              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-3 py-1 text-xs font-extrabold text-[#e11d48] tabular-nums">
                  <span aria-hidden="true">💖</span>
                  {luvCount} {luvCount === 1 ? 'Luv' : 'Luvs'}
                </span>
                <TierBadge value={user.petValue} />
              </div>
            </div>

            <div className="rounded-md border border-slate-200/80 bg-white/95 p-2.5 text-slate-900">
              <BadgeStrip achievements={achievements} label="Achievements Showcase" />
            </div>
          </div>

          {/* Classic Tagged Info Tables (2-Column Key/Value Grid) */}
          <div style={cardStyle} className="overflow-hidden rounded-lg border shadow-sm">
            <div
              style={{ borderColor: preset.borderColor }}
              className="border-b px-4 py-2.5"
            >
              <h2 style={{ color: preset.textPrimary }} className="font-display text-sm font-extrabold">
                Basic Info
              </h2>
            </div>

            <div className="divide-y text-xs" style={{ borderColor: preset.borderColor }}>
              <div className="grid sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x" style={{ borderColor: preset.borderColor }}>
                <div className="flex justify-between gap-3 px-4 py-2.5">
                  <span style={{ color: preset.textMuted }} className="font-semibold">Gender</span>
                  <span style={{ color: preset.textPrimary }} className="font-bold">{user.gender}</span>
                </div>
                <div className="flex justify-between gap-3 px-4 py-2.5">
                  <span style={{ color: preset.textMuted }} className="font-semibold">Age</span>
                  <span style={{ color: preset.textPrimary }} className="font-bold tabular-nums">{user.age}</span>
                </div>
              </div>
              <div className="grid sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x" style={{ borderColor: preset.borderColor }}>
                <div className="flex justify-between gap-3 px-4 py-2.5">
                  <span style={{ color: preset.textMuted }} className="font-semibold">Location</span>
                  <span style={{ color: preset.textPrimary }} className="font-bold">{user.city}, UK</span>
                </div>
                <div className="flex justify-between gap-3 px-4 py-2.5">
                  <span style={{ color: preset.textMuted }} className="font-semibold">Relationship Status</span>
                  <span style={{ color: preset.textPrimary }} className="font-bold">
                    {user.relationshipStatus ?? 'Single'}
                  </span>
                </div>
              </div>
              <div className="flex flex-col sm:flex-row sm:justify-between gap-1 px-4 py-2.5">
                <span style={{ color: preset.textMuted }} className="font-semibold">Looking For</span>
                <span style={{ color: preset.textPrimary }} className="font-bold">
                  {user.lookingFor ?? 'Dating, New Friends & Fun'}
                </span>
              </div>
            </div>

            {/* About Me */}
            <div style={{ borderColor: preset.borderColor }} className="border-t px-4 py-3.5 space-y-1.5">
              <h3 style={{ color: preset.textPrimary }} className="font-display text-sm font-extrabold">
                About Me
              </h3>
              <p style={{ color: preset.textPrimary }} className="text-xs sm:text-sm leading-relaxed opacity-95">
                {user.bio}
              </p>
            </div>

            {/* Interests */}
            <div style={{ borderColor: preset.borderColor }} className="border-t px-4 py-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <h3 style={{ color: preset.textPrimary }} className="font-display text-sm font-extrabold">
                  Interests
                </h3>
                {!isSelf && (
                  <span style={{ color: preset.textMuted }} className="text-[10px] font-medium">
                    Shared interests highlighted in pink
                  </span>
                )}
              </div>
              <InterestTags
                interests={user.interests}
                activeUserInterests={activeUser.interests}
                highlightShared={!isSelf}
                onSelectTag={onSelectInterest}
              />
            </div>
          </div>

          {/* Classic Tagged Pets Stats + Ownership Chain Card */}
          <PetsStatsPanel
            targetUser={user}
            allUsers={allUsers}
            usersById={usersById}
            activeUser={activeUser}
            wishListIds={wishListIds}
            title={`🐾 ${user.name.split(' ')[0]}'s Pets Stats`}
            headerRight={
              <button
                type="button"
                onClick={() => onGoToTab('pets', 'buy-pets')}
                style={accentTextStyle}
                className="text-[11px] font-bold hover:underline cursor-pointer"
              >
                Visit Pets Game →
              </button>
            }
            isDarkSkin={preset.isDark}
            borderColor={preset.borderColor}
            textPrimary={preset.textPrimary}
            textMuted={preset.textMuted}
            accentTextStyle={accentTextStyle}
            cardStyle={cardStyle}
            onViewProfile={onViewProfile}
            onBuyPet={onBuyPet}
            onBuyAgainPet={onBuyAgainPet}
            onToggleWishList={onToggleWishList}
          />

          {/* Profile Comments Wall ("Leave a Comment") */}
          <div style={cardStyle} className="overflow-hidden rounded-lg border shadow-sm">
            <div
              style={{ borderColor: preset.borderColor }}
              className="border-b px-4 py-2.5"
            >
              <h2 style={{ color: preset.textPrimary }} className="font-display text-sm font-extrabold">
                Profile Comments ({wallComments.length})
              </h2>
            </div>

            <form
              onSubmit={handleCommentSubmit}
              style={{ borderColor: preset.borderColor }}
              className="border-b p-4 space-y-2"
            >
              <label
                htmlFor="profile-wall-comment"
                style={{ color: preset.textMuted }}
                className="block text-[11px] font-bold"
              >
                Leave a Comment on {user.name.split(' ')[0]}&apos;s Wall
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  id="profile-wall-comment"
                  type="text"
                  maxLength={240}
                  value={commentDraft}
                  onChange={(e) => setCommentDraft(e.target.value)}
                  placeholder={`Say something nice to ${user.name.split(' ')[0]}...`}
                  className="min-w-0 flex-1 rounded-md border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#2563eb] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={!commentDraft.trim()}
                  className={`shrink-0 rounded-md px-4 py-2 text-xs font-bold ${
                    commentDraft.trim()
                      ? 'bg-[#e11d48] text-white hover:bg-rose-700 cursor-pointer'
                      : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  Post Comment
                </button>
              </div>
            </form>

            {wallComments.length === 0 ? (
              <p style={{ color: preset.textMuted }} className="px-4 py-8 text-center text-xs">
                No comments yet. Be the first to leave a message on {user.name.split(' ')[0]}&apos;s wall!
              </p>
            ) : (
              <div className="divide-y" style={{ borderColor: preset.borderColor }}>
                {wallComments.map((c) => {
                  const author = usersById[c.authorId];
                  if (!author) return null;
                  return (
                    <article key={c.id} className="flex gap-3 p-4">
                      <button
                        type="button"
                        onClick={() => onViewProfile(author.id)}
                        className="shrink-0 cursor-pointer"
                      >
                        <Avatar
                          src={author.avatar}
                          name={author.name}
                          className="h-10 w-10 rounded border border-slate-200"
                          online={isUserVisiblyOnline(author)}
                        />
                      </button>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => onViewProfile(author.id)}
                            style={accentTextStyle}
                            className="text-xs font-extrabold hover:underline cursor-pointer"
                          >
                            {author.name}
                          </button>
                          <span style={{ color: preset.textMuted }} className="text-[10px]">
                            {formatRelativeTime(c.createdAt)}
                          </span>
                        </div>
                        <p style={{ color: preset.textPrimary }} className="mt-1 text-xs leading-relaxed">
                          {c.text}
                        </p>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>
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
