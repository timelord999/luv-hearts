import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Ban,
  Gift,
  Heart,
  MapPin,
  MessageCircle,
  Palette,
  X,
} from 'lucide-react';
import { PET_TREAT_OPTIONS } from '../data/seedData';
import type { AchievementProgress, PetTreatOption, UserProfile } from '../types';
import { formatFullCash, formatShortCash } from '../utils/currency';
import { buildSkinStyles } from '../utils/profileSkins';
import { formatCash, getPetTierLabel, isUserVisiblyOnline } from '../utils/storage';
import { Avatar } from './Avatar';
import { BadgeStrip } from './BadgeStrip';
import { CashDisplay } from './CashDisplay';
import { InterestTags } from './InterestTags';
import { PetActionButtons } from './PetActionButtons';
import { TierBadge } from './TierBadge';

interface ProfileDetailModalProps {
  user: UserProfile | null;
  usersById: Record<string, UserProfile>;
  activeUser: UserProfile;
  alreadyLiked: boolean;
  isWished: boolean;
  achievements: AchievementProgress[];
  onClose: () => void;
  onOpenChat: (userId: string) => void;
  onBuyPet: (userId: string) => void;
  onBuyAgainPet: (userId: string) => void;
  onBuyTreat: (userId: string, treat: PetTreatOption) => void;
  onLikeUser: (userId: string) => void;
  onToggleWishList: (userId: string) => void;
  onSendWink: (userId: string) => void;
  onOpenFlirtModal: (userId: string) => void;
  onSelectInterest: (tag: string) => void;
  onBlockUser: (userId: string) => void;
  onReportUser: (userId: string) => void;
  luvCount: number;
  onOpenSendLuv: (userId: string) => void;
}

export function ProfileDetailModal({
  user,
  usersById,
  activeUser,
  alreadyLiked,
  isWished,
  achievements,
  onClose,
  onOpenChat,
  onBuyPet,
  onBuyAgainPet,
  onBuyTreat,
  onLikeUser,
  onToggleWishList,
  onSendWink,
  onOpenFlirtModal,
  onSelectInterest,
  onBlockUser,
  onReportUser,
  luvCount,
  onOpenSendLuv,
}: ProfileDetailModalProps) {
  const [selectedPhotoIdx, setSelectedPhotoIdx] = useState(0);
  const [showTreats, setShowTreats] = useState(false);

  useEffect(() => {
    setSelectedPhotoIdx(0);
    setShowTreats(false);
  }, [user?.id]);

  if (!user) return null;

  const isSelf = user.id === activeUser.id;
  const owner = user.ownerId ? usersById[user.ownerId] : null;
  const photos = user.gallery.length > 0 ? user.gallery : [user.avatar];
  const safeIdx = Math.min(selectedPhotoIdx, photos.length - 1);
  const currentPhoto = photos[safeIdx] ?? user.avatar;

  const activeInterestSet = new Set(activeUser.interests.map((i) => i.toLowerCase()));
  const sharedCount = isSelf
    ? 0
    : user.interests.filter((t) => activeInterestSet.has(t.toLowerCase())).length;

  const {
    preset,
    config: skinConfig,
    wrapperStyle,
    cardStyle,
    accentBgStyle,
    accentTextStyle,
    accentBorderStyle,
  } = buildSkinStyles(user.profileSkin);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-3 sm:p-5 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-detail-title"
      onClick={onClose}
    >
      {/* Outer Skinned Profile Canvas */}
      <div
        style={{ ...wrapperStyle, ...accentBorderStyle }}
        className="w-full max-w-3xl overflow-hidden rounded-2xl border-2 p-2.5 sm:p-4 shadow-2xl animate-card-in max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Skin Indicator Bar */}
        <div className="mb-2.5 flex items-center justify-between gap-2 px-1">
          <span
            style={{
              backgroundColor: preset.isDark ? 'rgba(255,255,255,0.14)' : 'rgba(15,23,42,0.08)',
              color: preset.textPrimary,
            }}
            className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-bold"
          >
            <Palette className="h-3.5 w-3.5" style={accentTextStyle} />
            <span>{preset.name}</span>
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile"
            style={{
              backgroundColor: preset.isDark ? 'rgba(255,255,255,0.15)' : 'rgba(255,255,255,0.9)',
              color: preset.isDark ? '#ffffff' : '#0f172a',
            }}
            className="flex h-8 w-8 items-center justify-center rounded-full shadow-sm hover:opacity-90 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Inner Skinned Profile Card */}
        <div
          style={cardStyle}
          className="overflow-hidden rounded-xl border shadow-lg grid md:grid-cols-12"
        >
          {/* Photo column */}
          <div className="relative md:col-span-5 bg-slate-900/10">
            <Avatar
              src={currentPhoto}
              name={user.name}
              className="aspect-[3/4] w-full md:h-full md:aspect-auto"
            />
            {photos.length > 1 && (
              <div
                style={{ borderColor: preset.borderColor }}
                className="flex gap-2 overflow-x-auto p-2.5 border-t backdrop-blur-sm"
              >
                {photos.map((photo, idx) => (
                  <button
                    key={`${user.id}-gal-${idx}`}
                    type="button"
                    onClick={() => setSelectedPhotoIdx(idx)}
                    style={idx === safeIdx ? accentBorderStyle : undefined}
                    className={`h-14 w-14 shrink-0 overflow-hidden rounded-lg border-2 transition-opacity cursor-pointer ${
                      idx === safeIdx ? 'opacity-100' : 'border-transparent opacity-70 hover:opacity-100'
                    }`}
                  >
                    <Avatar src={photo} name={`${user.name} photo ${idx + 1}`} className="h-full w-full" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Info column */}
          <div className="flex flex-col justify-between p-5 sm:p-6 md:col-span-7">
            <div className="space-y-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2
                    id="profile-detail-title"
                    style={accentTextStyle}
                    className="font-display text-2xl font-extrabold leading-tight"
                  >
                    {user.name}, <span className="tabular-nums">{user.age}</span>
                  </h2>
                  <TierBadge value={user.petValue} />
                  <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-extrabold text-[#e11d48] tabular-nums">
                    <span aria-hidden="true">💖</span>
                    {luvCount} {luvCount === 1 ? 'Luv' : 'Luvs'}
                  </span>
                </div>
                <p
                  style={{ color: preset.textMuted }}
                  className="mt-1 flex flex-wrap items-center gap-1.5 text-xs font-medium"
                >
                  <MapPin className="h-3.5 w-3.5" />
                  <span>{user.city}</span>
                  <span aria-hidden="true">·</span>
                  <span>{user.gender}</span>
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
                    {isUserVisiblyOnline(user) ? '● Online now' : 'Offline'}
                  </span>
                </p>
              </div>

              <p
                style={{ color: preset.textPrimary }}
                className="text-sm leading-relaxed opacity-95"
              >
                {user.bio}
              </p>

              {/* Clickable Interest Tags with Shared Highlight */}
              {user.interests.length > 0 && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span style={{ color: preset.textMuted }} className="font-bold">
                      Interests
                    </span>
                    {!isSelf && sharedCount > 0 && (
                      <span style={accentTextStyle} className="font-bold">
                        {sharedCount} shared with you
                      </span>
                    )}
                  </div>
                  <InterestTags
                    interests={user.interests}
                    activeUserInterests={activeUser.interests}
                    highlightShared={!isSelf}
                    onSelectTag={(tag) => {
                      onClose();
                      onSelectInterest(tag);
                    }}
                  />
                </div>
              )}

              {/* Achievements Showcase strip */}
              <div className="rounded-xl border border-slate-200/80 bg-white/95 p-3 text-slate-900">
                <BadgeStrip achievements={achievements} label="Achievements Showcase" />
              </div>

              {/* Pets info divider */}
              <div
                style={{ borderColor: preset.borderColor }}
                className="flex flex-wrap items-center justify-between gap-4 border-y py-3.5"
              >
                <div>
                  <p style={{ color: preset.textMuted }} className="text-[11px] font-semibold">
                    Pet Value · {getPetTierLabel(user.petValue)}
                  </p>
                  <div className="mt-0.5 flex items-center gap-2">
                    <CashDisplay
                      value={user.petValue}
                      className={`font-display text-2xl font-extrabold ${
                        preset.isDark ? 'text-emerald-300' : 'text-emerald-700'
                      }`}
                    />
                    <TierBadge value={user.petValue} compact />
                  </div>
                </div>
                <div className="text-right">
                  <p style={{ color: preset.textMuted }} className="text-[11px] font-semibold">
                    Current Owner
                  </p>
                  <p
                    style={{ color: preset.textPrimary }}
                    className="mt-0.5 text-sm font-bold"
                  >
                    {owner ? owner.name : 'Unowned'}
                  </p>
                </div>
              </div>

              {/* Optional Treat selector */}
              {showTreats && (
                <div className="rounded-xl border border-blue-200 bg-blue-50/95 p-3 space-y-2 text-slate-900">
                  <p className="text-xs font-bold">
                    Boost {user.name.split(' ')[0]}&apos;s Pet Value with a Treat
                  </p>
                  <div className="grid gap-1.5">
                    {PET_TREAT_OPTIONS.map((treat) => (
                      <button
                        key={treat.id}
                        type="button"
                        onClick={() => {
                          onBuyTreat(user.id, treat);
                          setShowTreats(false);
                        }}
                        className="flex items-center justify-between rounded-lg bg-white px-3 py-2 text-xs hover:bg-blue-50 cursor-pointer"
                      >
                        <span className="font-semibold text-slate-900">
                          {treat.emoji} {treat.name} (+
                          <span title={formatFullCash(treat.valueBoost)}>
                            {formatShortCash(treat.valueBoost)}
                          </span>
                          )
                        </span>
                        <span className="font-bold text-slate-700 tabular-nums">
                          {treat.currency === 'cash' ? formatCash(treat.cost) : `🪙 ${treat.cost}`}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {!isSelf && (
              <div className="mt-5 space-y-2.5">
                {/* Unified Pet Action Buttons: Green Buy / Gold Buy Again + Wish List */}
                <PetActionButtons
                  target={user}
                  activeUser={activeUser}
                  isWished={isWished}
                  onBuyPet={onBuyPet}
                  onBuyAgainPet={onBuyAgainPet}
                  onToggleWishList={onToggleWishList}
                />

                {/* Quick Flirt / Wink Bar */}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => onSendWink(user.id)}
                    className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50 cursor-pointer"
                  >
                    <span aria-hidden="true">😉</span>
                    Send Wink (Free)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenFlirtModal(user.id);
                    }}
                    style={{
                      backgroundColor: `${skinConfig.accentColor}1f`,
                      borderColor: `${skinConfig.accentColor}66`,
                      color: preset.isDark ? '#ffffff' : skinConfig.accentColor,
                    }}
                    className="flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold hover:opacity-90 cursor-pointer"
                  >
                    <span aria-hidden="true">💘</span>
                    Luv-Flirt (10🪙)
                  </button>
                </div>

                {/* Send Luv + Chat / Like / Treat Row */}
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenSendLuv(user.id)}
                    className="flex flex-1 min-w-[115px] items-center justify-center gap-1.5 rounded-xl bg-[#e11d48] px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-rose-700 cursor-pointer"
                  >
                    <span aria-hidden="true">💖</span>
                    Send Luv
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenChat(user.id);
                    }}
                    style={accentBgStyle}
                    className="flex flex-1 min-w-[100px] items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold shadow-sm hover:opacity-95 cursor-pointer"
                  >
                    <MessageCircle className="h-4 w-4" />
                    Chat
                  </button>

                  <button
                    type="button"
                    onClick={() => onLikeUser(user.id)}
                    className={`flex items-center justify-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-xs font-bold cursor-pointer ${
                      alreadyLiked
                        ? 'border-rose-300 bg-rose-50 text-[#e11d48]'
                        : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50'
                    }`}
                  >
                    <Heart className={`h-4 w-4 ${alreadyLiked ? 'fill-[#e11d48] text-[#e11d48]' : ''}`} />
                    {alreadyLiked ? 'Liked' : 'Like'}
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowTreats((prev) => !prev)}
                    className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                  >
                    <Gift className="h-3.5 w-3.5 text-[#2563eb]" />
                    Treat
                  </button>
                </div>

                {/* Discreet Safety Controls */}
                <div
                  style={{ borderColor: preset.borderColor, color: preset.textMuted }}
                  className="flex items-center justify-end gap-4 border-t pt-2.5 text-[11px]"
                >
                  <button
                    type="button"
                    onClick={() => {
                      onBlockUser(user.id);
                      onClose();
                    }}
                    className="inline-flex items-center gap-1 font-medium hover:text-[#e11d48] cursor-pointer"
                  >
                    <Ban className="h-3.5 w-3.5" />
                    Block User
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onReportUser(user.id);
                    }}
                    className="inline-flex items-center gap-1 font-medium hover:text-amber-500 cursor-pointer"
                  >
                    <AlertTriangle className="h-3.5 w-3.5" />
                    Report Profile
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
