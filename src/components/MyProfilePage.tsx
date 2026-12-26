import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Ban,
  Camera,
  Film,
  ImagePlus,
  Plus,
  Save,
  ShieldCheck,
  Trash2,
  Unlock,
  Upload,
  X,
} from 'lucide-react';
import { POPULAR_INTERESTS } from '../data/seedData';
import type {
  AchievementProgress,
  Gender,
  PrivacySettings,
  ProfileSkinConfig,
  ProfileSubTab,
  UserProfile,
} from '../types';
import type { AnimatedAvatarPreset } from '../utils/animatedPresets';
import { COUNTRY_OPTIONS, getCountryMeta, getPlayerRanking } from '../utils/leaderboards';
import { buildSkinStyles } from '../utils/profileSkins';
import {
  formatCash,
  getUserPrivacy,
  IMAGE_FILE_ACCEPT,
  isUserVisiblyOnline,
  processImageFile,
} from '../utils/storage';
import { AnimatedGifPicker } from './AnimatedGifPicker';
import { Avatar } from './Avatar';
import { BadgeStrip } from './BadgeStrip';
import { CashDisplay } from './CashDisplay';
import { ProfileRankBadge } from './ProfileRankBadge';
import { ProfileSkinDesigner } from './ProfileSkinDesigner';
import { TierBadge } from './TierBadge';

interface MyProfilePageProps {
  activeSubTab?: ProfileSubTab;
  activeUser: UserProfile;
  allUsers: UserProfile[];
  usersById: Record<string, UserProfile>;
  achievements: AchievementProgress[];
  blockedUserIds: string[];
  onUnblockUser: (userId: string) => void;
  onUpdateProfile: (updates: Partial<UserProfile>) => void;
  onSelectInterest: (tag: string) => void;
  onNotify: (text: string, tone?: 'success' | 'info' | 'warning') => void;
}

export function MyProfilePage({
  activeSubTab,
  activeUser,
  allUsers,
  usersById,
  achievements,
  blockedUserIds,
  onUnblockUser,
  onUpdateProfile,
  onSelectInterest,
  onNotify,
}: MyProfilePageProps) {
  const [name, setName] = useState(activeUser.name);
  const [age, setAge] = useState(String(activeUser.age));
  const [gender, setGender] = useState<Gender>(activeUser.gender);
  const [city, setCity] = useState(activeUser.city);
  const [countryCode, setCountryCode] = useState((activeUser.countryCode || 'GB').toUpperCase());
  const [bio, setBio] = useState(activeUser.bio);
  const [relationshipStatus, setRelationshipStatus] = useState<
    NonNullable<UserProfile['relationshipStatus']>
  >(activeUser.relationshipStatus ?? 'Single');
  const [lookingFor, setLookingFor] = useState(
    activeUser.lookingFor ?? 'Dating, New Friends & Fun'
  );
  const [newInterest, setNewInterest] = useState('');
  const [processingAvatar, setProcessingAvatar] = useState(false);
  const [processingGallery, setProcessingGallery] = useState(false);
  const [gifPickerOpen, setGifPickerOpen] = useState(false);

  const privacy = getUserPrivacy(activeUser);
  const visiblyOnline = isUserVisiblyOnline(activeUser);

  function updatePrivacy(patch: Partial<PrivacySettings>) {
    onUpdateProfile({
      privacy: {
        ...privacy,
        ...patch,
      },
    });
  }

  useEffect(() => {
    setName(activeUser.name);
    setAge(String(activeUser.age));
    setGender(activeUser.gender);
    setCity(activeUser.city);
    setCountryCode((activeUser.countryCode || 'GB').toUpperCase());
    setBio(activeUser.bio);
    setRelationshipStatus(activeUser.relationshipStatus ?? 'Single');
    setLookingFor(activeUser.lookingFor ?? 'Dating, New Friends & Fun');
  }, [
    activeUser.id,
    activeUser.name,
    activeUser.age,
    activeUser.gender,
    activeUser.city,
    activeUser.countryCode,
    activeUser.bio,
    activeUser.relationshipStatus,
    activeUser.lookingFor,
  ]);

  useEffect(() => {
    if (!activeSubTab || activeSubTab === 'view') return;
    const sectionMap: Record<Exclude<ProfileSubTab, 'view'>, string> = {
      edit: 'profile-edit-section',
      skin: 'profile-skin-designer',
      gallery: 'profile-gallery-section',
      privacy: 'profile-privacy-section',
    };
    const el = document.getElementById(sectionMap[activeSubTab]);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [activeSubTab]);

  const owner = activeUser.ownerId ? usersById[activeUser.ownerId] : null;
  const activeRanking = getPlayerRanking(activeUser.id, allUsers);
  const previewCountry = getCountryMeta(countryCode);
  const { preset: skinPreset, wrapperStyle: skinWrapperStyle } = buildSkinStyles(
    activeUser.profileSkin
  );

  function handleUpdateSkin(nextSkin: ProfileSkinConfig) {
    onUpdateProfile({ profileSkin: nextSkin });
  }

  async function handleMainPhotoUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setProcessingAvatar(true);
    try {
      const { dataUrl, isGif } = await processImageFile(file, 400, 0.82);
      const nextGallery = activeUser.gallery.includes(dataUrl)
        ? activeUser.gallery
        : [dataUrl, ...activeUser.gallery];
      onUpdateProfile({ avatar: dataUrl, gallery: nextGallery });
      onNotify(
        isGif
          ? 'Animated GIF saved — playing smoothly everywhere!'
          : 'Main profile photo updated & compressed for storage!',
        'success'
      );
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Could not update profile photo.',
        'warning'
      );
    } finally {
      setProcessingAvatar(false);
      e.target.value = '';
    }
  }

  function handleSelectPresetAvatar(preset: AnimatedAvatarPreset) {
    const nextGallery = activeUser.gallery.includes(preset.src)
      ? activeUser.gallery
      : [preset.src, ...activeUser.gallery];
    onUpdateProfile({ avatar: preset.src, gallery: nextGallery });
    onNotify(`Set "${preset.label}" animated GIF as your avatar!`, 'success');
  }

  async function handleGalleryUpload(e: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    setProcessingGallery(true);
    try {
      const processedList: string[] = [];
      let gifCount = 0;
      for (const file of files) {
        const { dataUrl, isGif } = await processImageFile(file, 400, 0.8);
        processedList.push(dataUrl);
        if (isGif) gifCount += 1;
      }
      onUpdateProfile({ gallery: [...activeUser.gallery, ...processedList] });
      onNotify(
        gifCount > 0
          ? `Added ${processedList.length} ${processedList.length === 1 ? 'item' : 'items'} (${gifCount} animated GIF) to your gallery!`
          : `Added ${processedList.length} ${
              processedList.length === 1 ? 'photo' : 'photos'
            } to your gallery!`,
        'success'
      );
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Could not upload gallery images.',
        'warning'
      );
    } finally {
      setProcessingGallery(false);
      e.target.value = '';
    }
  }

  function handleSetMainFromGallery(photoUrl: string) {
    onUpdateProfile({ avatar: photoUrl });
    onNotify('Updated your main profile photo.', 'success');
  }

  function handleRemoveGalleryPhoto(index: number) {
    const target = activeUser.gallery[index];
    const nextGallery = activeUser.gallery.filter((_, i) => i !== index);
    const updates: Partial<UserProfile> = { gallery: nextGallery };
    if (activeUser.avatar === target) {
      updates.avatar = nextGallery[0] ?? '';
    }
    onUpdateProfile(updates);
    onNotify('Removed photo from gallery.', 'info');
  }

  function handleAddInterest(rawTag: string) {
    const cleaned = rawTag.replace(/^#/, '').trim();
    if (!cleaned) return;
    if (activeUser.interests.some((t) => t.toLowerCase() === cleaned.toLowerCase())) {
      onNotify(`#${cleaned} is already on your profile.`, 'info');
      return;
    }
    onUpdateProfile({ interests: [...activeUser.interests, cleaned] });
    setNewInterest('');
    onNotify(`Added #${cleaned} to your interests!`, 'success');
  }

  function handleRemoveInterest(tag: string) {
    onUpdateProfile({
      interests: activeUser.interests.filter((t) => t !== tag),
    });
  }

  function handleSaveDetails(e: FormEvent) {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedCity = city.trim();
    const parsedAge = Math.min(99, Math.max(18, parseInt(age, 10) || activeUser.age));

    if (!trimmedName || !trimmedCity) {
      onNotify('Display name and city are required.', 'warning');
      return;
    }

    onUpdateProfile({
      name: trimmedName,
      age: parsedAge,
      gender,
      city: trimmedCity,
      countryCode,
      bio: bio.trim(),
      relationshipStatus,
      lookingFor: lookingFor.trim(),
    });
    onNotify('Profile saved to your browser!', 'success');
  }

  return (
    <section className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-900">
          My Profile
        </h1>
        <p className="mt-0.5 text-xs text-slate-600">
          Update your details, manage your clickable #interest tags, showcase badges, and build your photo gallery.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12 items-start">
        {/* Left: Live Card Preview & Badges */}
        <div className="lg:col-span-4 space-y-4">
          <div
            style={skinWrapperStyle}
            className="overflow-hidden rounded-xl border border-slate-200 p-2 shadow-xs"
          >
            <div className="overflow-hidden rounded-lg border border-white/60 bg-white/95 shadow-xs">
              <div className="relative aspect-[3/4] w-full bg-slate-100">
                <Avatar
                  src={activeUser.avatar}
                  name={activeUser.name}
                  className="h-full w-full"
                  showGifBadge
                  gifBadgeClassName="right-3 top-3"
                />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/80 via-black/40 to-transparent" />
                <span className="absolute left-3 top-3 rounded-md bg-black/55 px-2 py-0.5 text-[10px] font-bold text-white backdrop-blur-xs">
                  🎨 {skinPreset.name}
                </span>
                <div className="absolute inset-x-4 bottom-4 text-white">
                  <h2 className="font-display text-2xl font-bold">
                    {name || activeUser.name}, <span className="tabular-nums">{age || activeUser.age}</span>
                  </h2>
                  <p className="text-xs text-white/90">
                    {previewCountry.flag} {city || activeUser.city}, {previewCountry.code} · {gender}
                  </p>
                </div>
              </div>

              <div className="space-y-3 p-4">
                <div className="flex flex-wrap items-center gap-1.5">
                  <ProfileRankBadge ranking={activeRanking} compact />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                  <span className="inline-flex items-center gap-1.5">
                    <span>Pet Value:</span>
                    <CashDisplay value={activeUser.petValue} className="font-bold text-emerald-700" />
                    <TierBadge value={activeUser.petValue} compact />
                  </span>
                  <span>
                    Owner:{' '}
                    <strong className="text-slate-900">
                      {owner ? owner.name.split(' ')[0] : 'Unowned'}
                    </strong>
                  </span>
                </div>

                <div className="border-t border-slate-100 pt-3">
                  <BadgeStrip achievements={achievements} label="Achievements Showcase" />
                </div>

                <div className="space-y-2">
                  <label className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-slate-800">
                    <Camera className="h-4 w-4" />
                    {processingAvatar ? 'Processing...' : 'Upload Photo or Animated GIF'}
                    <input
                      type="file"
                      accept={IMAGE_FILE_ACCEPT}
                      onChange={handleMainPhotoUpload}
                      className="sr-only"
                    />
                  </label>

                  <button
                    type="button"
                    onClick={() => setGifPickerOpen((prev) => !prev)}
                    className={`flex w-full items-center justify-center gap-2 rounded-xl border px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                      gifPickerOpen
                        ? 'border-rose-300 bg-rose-50 text-[#e11d48]'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <Film className="h-4 w-4 text-[#e11d48]" />
                    🎞️ Choose Animated GIF Avatar
                  </button>

                  {gifPickerOpen && (
                    <AnimatedGifPicker
                      selectedSrc={activeUser.avatar}
                      onSelect={handleSelectPresetAvatar}
                    />
                  )}

                  <p className="text-center text-[10px] text-slate-500">
                    JPG/PNG/WebP auto-resize · Animated GIFs keep full motion (max 10 MB).
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Edit Form, Interest Tags & Gallery */}
        <div className="lg:col-span-8 space-y-6">
          <form
            id="profile-edit-section"
            onSubmit={handleSaveDetails}
            className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs space-y-4 scroll-mt-28"
          >
            <h2 className="font-display text-xl font-bold text-slate-900">
              Edit Profile Details
            </h2>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Display Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#e11d48] focus:outline-none focus:ring-2 focus:ring-rose-100"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Age
                </label>
                <input
                  type="number"
                  min={18}
                  max={99}
                  required
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 tabular-nums focus:border-[#e11d48] focus:outline-none focus:ring-2 focus:ring-rose-100"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Gender
                </label>
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value as Gender)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#e11d48] focus:outline-none focus:ring-2 focus:ring-rose-100"
                >
                  <option value="Woman">Woman</option>
                  <option value="Man">Man</option>
                  <option value="Non-binary">Non-binary</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  City
                </label>
                <input
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#e11d48] focus:outline-none focus:ring-2 focus:ring-rose-100"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Country (Rankings)
                </label>
                <select
                  value={countryCode}
                  onChange={(e) => setCountryCode(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-[#e11d48] focus:outline-none focus:ring-2 focus:ring-rose-100"
                >
                  {COUNTRY_OPTIONS.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.flag} {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Relationship Status
                </label>
                <select
                  value={relationshipStatus}
                  onChange={(e) =>
                    setRelationshipStatus(
                      e.target.value as NonNullable<UserProfile['relationshipStatus']>
                    )
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#e11d48] focus:outline-none focus:ring-2 focus:ring-rose-100"
                >
                  <option value="Single">Single</option>
                  <option value="Dating">Dating</option>
                  <option value="It's Complicated">It&apos;s Complicated</option>
                  <option value="Open to Anything">Open to Anything</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Looking For
                </label>
                <input
                  type="text"
                  value={lookingFor}
                  onChange={(e) => setLookingFor(e.target.value)}
                  placeholder="e.g. Dating, New Friends & Fun"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#e11d48] focus:outline-none focus:ring-2 focus:ring-rose-100"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Bio
              </label>
              <textarea
                rows={4}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 focus:border-[#e11d48] focus:outline-none focus:ring-2 focus:ring-rose-100"
              />
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-xl bg-[#e11d48] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-rose-700 cursor-pointer"
              >
                <Save className="h-4 w-4" />
                Save Changes
              </button>
            </div>
          </form>

          {/* Tagged Profile Skin Designer */}
          <div id="profile-skin-designer" className="scroll-mt-28">
            <ProfileSkinDesigner
              activeUser={activeUser}
              onUpdateSkin={handleUpdateSkin}
              onNotify={onNotify}
            />
          </div>

          {/* Interest Tags Editor */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
            <div>
              <h2 className="font-display text-xl font-bold text-slate-900">
                Interest Tags ({activeUser.interests.length})
              </h2>
              <p className="text-xs text-slate-500">
                Click any tag to browse members with the same interest, or add/remove your own below.
              </p>
            </div>

            {/* Active user's tags */}
            <div className="flex flex-wrap gap-2">
              {activeUser.interests.length === 0 ? (
                <p className="text-xs text-slate-400">No tags yet — pick from popular interests below.</p>
              ) : (
                activeUser.interests.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1 rounded-full bg-rose-50 pl-3 pr-1.5 py-1 text-xs font-semibold text-[#e11d48] ring-1 ring-[#e11d48]/25"
                  >
                    <button
                      type="button"
                      onClick={() => onSelectInterest(tag)}
                      className="hover:underline cursor-pointer"
                    >
                      #{tag}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveInterest(tag)}
                      aria-label={`Remove ${tag}`}
                      className="flex h-4 w-4 items-center justify-center rounded-full hover:bg-rose-200 cursor-pointer"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))
              )}
            </div>

            {/* Add custom tag */}
            <div className="flex gap-2">
              <input
                type="text"
                value={newInterest}
                onChange={(e) => setNewInterest(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddInterest(newInterest);
                  }
                }}
                placeholder="Add a custom interest (e.g. Board Games)..."
                className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs text-slate-900 focus:border-[#2563eb] focus:bg-white focus:outline-none"
              />
              <button
                type="button"
                onClick={() => handleAddInterest(newInterest)}
                className="inline-flex items-center gap-1 rounded-xl bg-[#2563eb] px-4 py-2 text-xs font-bold text-white hover:bg-blue-700 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Add
              </button>
            </div>

            {/* Quick-add popular tags */}
            <div>
              <p className="mb-1.5 text-[11px] font-semibold text-slate-500">
                Quick-add popular tags:
              </p>
              <div className="flex flex-wrap gap-1.5">
                {POPULAR_INTERESTS.filter(
                  (p) => !activeUser.interests.some((t) => t.toLowerCase() === p.toLowerCase())
                ).map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => handleAddInterest(tag)}
                    className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:border-rose-300 hover:bg-rose-50 hover:text-[#e11d48] cursor-pointer"
                  >
                    + #{tag}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Multi-Photo Gallery */}
          <div id="profile-gallery-section" className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs space-y-4 scroll-mt-28">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-display text-xl font-bold text-slate-900">
                  Photo Gallery ({activeUser.gallery.length})
                </h2>
                <p className="text-xs text-slate-500">
                  Upload photos or animated GIFs (max 10 MB). Click any item to set it as main.
                </p>
              </div>
              <label className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#2563eb] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-700">
                <ImagePlus className="h-4 w-4" />
                {processingGallery ? 'Adding items...' : 'Add Photos / GIFs'}
                <input
                  type="file"
                  accept={IMAGE_FILE_ACCEPT}
                  multiple
                  onChange={handleGalleryUpload}
                  className="sr-only"
                />
              </label>
            </div>

            {activeUser.gallery.length === 0 ? (
              <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 bg-slate-50 py-12 text-center hover:border-blue-300 hover:bg-blue-50/40 transition-colors">
                <Upload className="h-7 w-7 text-slate-400" />
                <p className="mt-2 text-sm font-semibold text-slate-700">
                  Drop in photos or animated GIFs from your device
                </p>
                <p className="text-xs text-slate-500">
                  JPG/PNG/WebP auto-resize · Animated GIFs preserved (max 10 MB)
                </p>
                <input
                  type="file"
                  accept={IMAGE_FILE_ACCEPT}
                  multiple
                  onChange={handleGalleryUpload}
                  className="sr-only"
                />
              </label>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {activeUser.gallery.map((photo, idx) => {
                  const isMain = photo === activeUser.avatar;
                  return (
                    <div
                      key={`${activeUser.id}-gallery-${idx}`}
                      className={`group relative overflow-hidden rounded-xl border ${
                        isMain ? 'border-[#e11d48] ring-2 ring-rose-100' : 'border-slate-200'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleSetMainFromGallery(photo)}
                        className="block aspect-square w-full cursor-pointer"
                        title="Set as main profile photo"
                      >
                        <Avatar
                          src={photo}
                          name={`${activeUser.name} gallery ${idx + 1}`}
                          className="h-full w-full"
                          showGifBadge
                        />
                      </button>

                      {isMain && (
                        <span className="absolute left-2 top-2 rounded-full bg-[#e11d48] px-2 py-0.5 text-[10px] font-bold text-white shadow-sm">
                          Main Photo
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={() => handleRemoveGalleryPhoto(idx)}
                        aria-label="Delete gallery photo"
                        className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-slate-900/75 text-white opacity-90 hover:bg-rose-600 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Privacy & Safety Settings */}
          <div id="profile-privacy-section" className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs space-y-5 scroll-mt-28">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="inline-flex items-center gap-2 font-display text-xl font-bold text-slate-900">
                  <ShieldCheck className="h-5 w-5 text-[#2563eb]" />
                  Privacy Settings
                </h2>
                <p className="text-xs text-slate-500">
                  Control your visibility, who can buy you as a Pet, and who can send you messages.
                </p>
              </div>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                  visiblyOnline
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    visiblyOnline ? 'bg-emerald-500' : 'bg-slate-400'
                  }`}
                />
                {visiblyOnline ? 'Online Now' : 'Stealth Mode'}
              </span>
            </div>

            <div className="divide-y divide-slate-100">
              {/* Toggle 1: Show Online Status */}
              <div className="flex items-center justify-between gap-4 py-3.5">
                <div>
                  <p className="text-sm font-bold text-slate-900">Show Online Status</p>
                  <p className="text-xs text-slate-500">
                    Turn off to browse in Stealth / Appear Offline mode.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={privacy.showOnlineStatus}
                  onClick={() => {
                    const next = !privacy.showOnlineStatus;
                    updatePrivacy({ showOnlineStatus: next });
                    onNotify(
                      next
                        ? 'Online status visible to members.'
                        : 'Stealth mode enabled — you now appear offline.',
                      'info'
                    );
                  }}
                  className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                    privacy.showOnlineStatus ? 'bg-emerald-500' : 'bg-slate-300'
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${
                      privacy.showOnlineStatus ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              {/* Toggle 1b: Hide profile from Discover */}
              <div className="flex items-center justify-between gap-4 py-3.5">
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    Hide profile from Discover
                  </p>
                  <p className="text-xs text-slate-500">
                    Turn on to pause appearing in the Discover match deck while keeping your account active.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={Boolean(privacy.hiddenFromDiscover)}
                  onClick={() => {
                    const next = !Boolean(privacy.hiddenFromDiscover);
                    updatePrivacy({ hiddenFromDiscover: next });
                    onNotify(
                      next
                        ? 'Your profile is now hidden from Discover.'
                        : 'Your profile is now visible in Discover.',
                      'info'
                    );
                  }}
                  className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e11d48]/40 ${
                    privacy.hiddenFromDiscover ? 'bg-[#e11d48]' : 'bg-slate-300'
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${
                      privacy.hiddenFromDiscover ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              {/* Toggle 2: Allow Anyone to Buy Me as a Pet */}
              <div className="py-3.5 space-y-3">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-bold text-slate-900">
                      Allow Anyone to Buy Me as a Pet
                    </p>
                    <p className="text-xs text-slate-500">
                      Turn off to require buyers to hold a minimum Pet Cash balance.
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={privacy.allowAnyoneToBuyPet}
                    onClick={() => {
                      const next = !privacy.allowAnyoneToBuyPet;
                      updatePrivacy({ allowAnyoneToBuyPet: next });
                      onNotify(
                        next
                          ? 'Anyone can now buy you as a Pet.'
                          : `Buy protection enabled (min ${formatCash(privacy.minPetBuyCashThreshold)} Cash).`,
                        'info'
                      );
                    }}
                    className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                      privacy.allowAnyoneToBuyPet ? 'bg-emerald-500' : 'bg-slate-300'
                    }`}
                  >
                    <span
                      className={`inline-block h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${
                        privacy.allowAnyoneToBuyPet ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>

                {!privacy.allowAnyoneToBuyPet && (
                  <div className="flex flex-wrap items-center gap-2 rounded-xl bg-slate-50 p-3 text-xs">
                    <span className="font-semibold text-slate-700">
                      Minimum buyer Pet Cash required:
                    </span>
                    <select
                      value={privacy.minPetBuyCashThreshold}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        updatePrivacy({ minPetBuyCashThreshold: val });
                        onNotify(`Updated minimum buyer Cash threshold to ${formatCash(val)}.`, 'info');
                      }}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-900"
                    >
                      <option value={5000}>$5,000+</option>
                      <option value={10000}>$10,000+</option>
                      <option value={25000}>$25,000+</option>
                      <option value={50000}>$50,000+</option>
                    </select>
                  </div>
                )}
              </div>

              {/* Control 3: Who Can Message Me */}
              <div className="flex flex-col gap-2.5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-bold text-slate-900">Who Can Message Me</p>
                  <p className="text-xs text-slate-500">
                    Choose between open inbox or Mutual Matches Only.
                  </p>
                </div>
                <div className="flex items-center gap-1 self-start rounded-lg bg-slate-100 p-1 sm:self-auto">
                  <button
                    type="button"
                    onClick={() => {
                      updatePrivacy({ whoCanMessage: 'everyone' });
                      onNotify('Anyone can message you.', 'info');
                    }}
                    className={`rounded-md px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                      privacy.whoCanMessage === 'everyone'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Everyone
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      updatePrivacy({ whoCanMessage: 'matches' });
                      onNotify('Inbox restricted to Mutual Matches Only.', 'info');
                    }}
                    className={`rounded-md px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                      privacy.whoCanMessage === 'matches'
                        ? 'bg-white text-[#e11d48] shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Mutual Matches Only
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Blocked Users Management */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
            <div>
              <h2 className="inline-flex items-center gap-2 font-display text-xl font-bold text-slate-900">
                <Ban className="h-5 w-5 text-slate-500" />
                Blocked Users ({blockedUserIds.length})
              </h2>
              <p className="text-xs text-slate-500">
                Blocked members are hidden from Browse, Meet Me, Feed, and Messages until unblocked.
              </p>
            </div>

            {blockedUserIds.length === 0 ? (
              <p className="rounded-xl bg-slate-50 px-4 py-6 text-center text-xs text-slate-500">
                You haven&apos;t blocked anyone.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 rounded-xl border border-slate-100">
                {blockedUserIds.map((id) => {
                  const u = usersById[id];
                  if (!u) return null;
                  return (
                    <div
                      key={id}
                      className="flex items-center justify-between gap-3 px-4 py-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <Avatar src={u.avatar} name={u.name} className="h-10 w-10 rounded-full opacity-75 grayscale" />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-slate-900">
                            {u.name}
                          </p>
                          <p className="text-xs text-slate-500">
                            {u.age} · {u.city}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onUnblockUser(u.id)}
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        <Unlock className="h-3.5 w-3.5" />
                        Unblock
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
