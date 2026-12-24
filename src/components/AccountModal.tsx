import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Check, Film, Upload, UserPlus, Users, X } from 'lucide-react';
import type { Gender, UserProfile } from '../types';
import { DAILY_FREE_LUV_LIMIT } from '../data/seedData';
import type { AnimatedAvatarPreset } from '../utils/animatedPresets';
import { COUNTRY_OPTIONS } from '../utils/leaderboards';
import {
  formatCash,
  getTodayKey,
  IMAGE_FILE_ACCEPT,
  processImageFile,
} from '../utils/storage';
import { AnimatedGifPicker } from './AnimatedGifPicker';
import { Avatar } from './Avatar';

interface AccountModalProps {
  open: boolean;
  onClose: () => void;
  users: UserProfile[];
  activeUserId: string;
  onSwitchUser: (userId: string) => void;
  onCreateUser: (newUser: Omit<UserProfile, 'id'>) => void;
  onNotify: (text: string, tone?: 'success' | 'info' | 'warning') => void;
}

export function AccountModal({
  open,
  onClose,
  users,
  activeUserId,
  onSwitchUser,
  onCreateUser,
  onNotify,
}: AccountModalProps) {
  const [mode, setMode] = useState<'switch' | 'create'>('switch');
  const [name, setName] = useState('');
  const [age, setAge] = useState('27');
  const [gender, setGender] = useState<Gender>('Woman');
  const [city, setCity] = useState('London');
  const [countryCode, setCountryCode] = useState('GB');
  const [bio, setBio] = useState('');
  const [avatarData, setAvatarData] = useState('');
  const [uploading, setUploading] = useState(false);
  const [gifPickerOpen, setGifPickerOpen] = useState(false);

  if (!open) return null;

  async function handleAvatarChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const { dataUrl, isGif } = await processImageFile(file, 400, 0.82);
      setAvatarData(dataUrl);
      onNotify(
        isGif
          ? 'Animated GIF preserved & ready for your profile!'
          : 'Photo resized & ready for your profile!',
        'success'
      );
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Could not process that image.',
        'warning'
      );
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  }

  function handleSelectPreset(preset: AnimatedAvatarPreset) {
    setAvatarData(preset.src);
    onNotify(`Selected animated "${preset.label}" avatar!`, 'success');
  }

  function handleCreateSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedCity = city.trim();
    const parsedAge = Math.min(99, Math.max(18, parseInt(age, 10) || 25));
    if (!trimmedName) {
      onNotify('Please enter a display name.', 'warning');
      return;
    }
    if (!trimmedCity) {
      onNotify('Please enter your city.', 'warning');
      return;
    }

    onCreateUser({
      name: trimmedName,
      age: parsedAge,
      gender,
      city: trimmedCity,
      countryCode,
      bio:
        bio.trim() ||
        `New on Luv-Hearts from ${trimmedCity}. Say hi, swap a recommendation, or challenge me in the Pets Arena!`,
      avatar: avatarData,
      gallery: avatarData ? [avatarData] : [],
      online: true,
      petValue: 500,
      ownerId: null,
      petCash: 10000,
      coins: 1000,
      lastActiveAt: Date.now(),
      joinedAt: Date.now(),
      interests: ['Travel', 'Coffee', 'Music'],
      isSample: false,
      profileSkin: {
        presetId: 'classic-rose',
        pattern: 'gradient',
        cardOpacity: 95,
        accentColor: '#e11d48',
      },
      dailyLuvRemaining: DAILY_FREE_LUV_LIMIT,
      lastLuvResetDate: getTodayKey(),
      luvReceived: 0,
      relationshipStatus: 'Single',
      lookingFor: 'Dating, New Friends & Fun',
    });

    setName('');
    setAge('27');
    setCity('London');
    setCountryCode('GB');
    setBio('');
    setAvatarData('');
    setMode('switch');
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="account-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-2xl bg-white shadow-2xl animate-card-in max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 border-b border-slate-100 px-6 py-4">
          <div>
            <h2
              id="account-modal-title"
              className="font-display text-xl font-bold text-slate-900"
            >
              Accounts & Profiles
            </h2>
            <p className="text-xs text-slate-500">
              Switch accounts to test multi-user activity or create your own.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close accounts modal"
            className="flex h-9 w-9 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Segmented mode switch */}
        <div className="border-b border-slate-100 px-6 py-3">
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setMode('switch')}
              className={`flex items-center justify-center gap-2 rounded-lg py-2 text-sm font-semibold transition-colors cursor-pointer ${
                mode === 'switch'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Users className="h-4 w-4" />
              Switch User ({users.length})
            </button>
            <button
              type="button"
              onClick={() => setMode('create')}
              className={`flex items-center justify-center gap-2 rounded-lg py-2 text-sm font-semibold transition-colors cursor-pointer ${
                mode === 'create'
                  ? 'bg-white text-[#e11d48] shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <UserPlus className="h-4 w-4" />
              Create Account
            </button>
          </div>
        </div>

        <div className="overflow-y-auto px-6 py-5">
          {mode === 'switch' ? (
            <div className="divide-y divide-slate-100">
              {users.map((user) => {
                const isActive = user.id === activeUserId;
                return (
                  <button
                    key={user.id}
                    type="button"
                    onClick={() => {
                      onSwitchUser(user.id);
                      onClose();
                    }}
                    className={`flex w-full items-center justify-between gap-3 py-3 px-2 rounded-xl text-left transition-colors cursor-pointer ${
                      isActive ? 'bg-rose-50/70' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar
                        src={user.avatar}
                        name={user.name}
                        className="h-12 w-12 rounded-full"
                        online={user.online}
                      />
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-slate-900">
                          {user.name}, {user.age}
                        </p>
                        <p className="truncate text-xs text-slate-500 tabular-nums">
                          {user.city} · {formatCash(user.petCash)} Cash · 🪙{' '}
                          {user.coins.toLocaleString()} Gold
                        </p>
                      </div>
                    </div>
                    {isActive ? (
                      <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[#e11d48]">
                        <Check className="h-4 w-4" />
                        Active
                      </span>
                    ) : (
                      <span className="shrink-0 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-slate-300">
                        Switch
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ) : (
            <form onSubmit={handleCreateSubmit} className="space-y-4">
              {/* Photo & Animated GIF upload */}
              <div className="space-y-3">
                <div className="flex items-center gap-4">
                  <Avatar
                    src={avatarData}
                    name={name || 'New Member'}
                    className="h-18 w-18 rounded-2xl border border-slate-200"
                    showGifBadge
                  />
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap gap-2">
                      <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50">
                        <Upload className="h-3.5 w-3.5 text-[#2563eb]" />
                        {uploading ? 'Processing...' : 'Upload Photo or Animated GIF'}
                        <input
                          type="file"
                          accept={IMAGE_FILE_ACCEPT}
                          onChange={handleAvatarChange}
                          className="sr-only"
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => setGifPickerOpen((prev) => !prev)}
                        className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                          gifPickerOpen
                            ? 'border-rose-300 bg-rose-50 text-[#e11d48]'
                            : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <Film className="h-3.5 w-3.5 text-[#e11d48]" />
                        🎞️ Choose Animated GIF Avatar
                      </button>
                    </div>
                    <p className="text-[11px] text-slate-500">
                      JPG/PNG/WebP auto-resize to 400px. Animated GIFs play in full motion (max 10 MB).
                    </p>
                  </div>
                </div>

                {gifPickerOpen && (
                  <AnimatedGifPicker
                    selectedSrc={avatarData}
                    onSelect={handleSelectPreset}
                    compact
                  />
                )}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Display Name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Jordan Taylor"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#e11d48] focus:outline-none focus:ring-2 focus:ring-rose-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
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

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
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
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    City
                  </label>
                  <input
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="e.g. Edinburgh"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#e11d48] focus:outline-none focus:ring-2 focus:ring-rose-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Country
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

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Short Bio
                </label>
                <textarea
                  rows={3}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Share what you're into, your ideal weekend, or a fun opener..."
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#e11d48] focus:outline-none focus:ring-2 focus:ring-rose-100"
                />
              </div>

              <div className="flex items-center justify-between gap-3 pt-2">
                <p className="text-xs text-slate-500">
                  Includes <strong className="text-emerald-700">$10,000 Cash</strong> &amp;{' '}
                  <strong className="text-slate-800">🪙 1,000 Gold</strong>
                </p>
                <button
                  type="submit"
                  className="rounded-xl bg-[#e11d48] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-rose-700 cursor-pointer"
                >
                  Create & Sign In
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
