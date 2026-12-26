import type { AppState, PrivacySettings, ProfileSkinId, UserProfile } from '../types';
import { createSeedState, DAILY_FREE_LUV_LIMIT } from '../data/seedData';
import { formatShortCash, getPetTierMeta } from './currency';
import { getUserSkinConfig } from './profileSkins';

const FALLBACK_SKINS: ProfileSkinId[] = [
  'classic-rose',
  'tagged-retro',
  'sunset-peach',
  'emerald-tycoon',
  'royal-diamond',
  'neon-cyber',
];

export const STORAGE_KEY = 'luv_hearts_github_v1';

export const DEFAULT_PRIVACY: PrivacySettings = {
  showOnlineStatus: true,
  allowAnyoneToBuyPet: true,
  minPetBuyCashThreshold: 10000,
  whoCanMessage: 'everyone',
  hiddenFromDiscover: false,
};

const SEED_DISTANCES_KM: Record<string, number> = {
  u_chloe: 3,
  u_marcus: 18,
  u_priya: 12,
  u_oliver: 29,
  u_sophie: 8,
  u_tariq: 5,
};

export function getMemberDistanceKm(user: UserProfile, viewer?: UserProfile): number {
  if (typeof user.distanceKm === 'number' && user.distanceKm >= 0) {
    return user.distanceKm;
  }
  if (viewer && viewer.city.trim().toLowerCase() === user.city.trim().toLowerCase()) {
    return 4;
  }
  if (user.id in SEED_DISTANCES_KM) {
    return SEED_DISTANCES_KM[user.id];
  }
  let hash = 0;
  for (let i = 0; i < user.id.length; i += 1) {
    hash = (hash * 31 + user.id.charCodeAt(i)) % 95;
  }
  return hash + 3;
}

export function getUserPrivacy(user: UserProfile): PrivacySettings {
  return {
    ...DEFAULT_PRIVACY,
    ...(user.privacy ?? {}),
  };
}

export function isUserVisiblyOnline(user: UserProfile): boolean {
  const privacy = getUserPrivacy(user);
  return user.online && privacy.showOnlineStatus;
}

export function getDailyLuvRemaining(user: UserProfile): number {
  const today = getTodayKey();
  if (user.lastLuvResetDate !== today) return DAILY_FREE_LUV_LIMIT;
  return typeof user.dailyLuvRemaining === 'number'
    ? Math.max(0, user.dailyLuvRemaining)
    : DAILY_FREE_LUV_LIMIT;
}

export function isUserVipForFreeAnonLuv(user: UserProfile): boolean {
  return user.petValue >= 1_000_000 || user.coins >= 1500;
}

export function getFriendshipStatus(
  friendRequests: AppState['friendRequests'],
  activeUserId: string,
  targetUserId: string
): 'none' | 'friends' | 'pending_outgoing' | 'pending_incoming' {
  for (const fr of friendRequests) {
    const isPair =
      (fr.fromUserId === activeUserId && fr.toUserId === targetUserId) ||
      (fr.fromUserId === targetUserId && fr.toUserId === activeUserId);
    if (!isPair) continue;
    if (fr.status === 'accepted') return 'friends';
    if (fr.status === 'pending') {
      return fr.fromUserId === activeUserId ? 'pending_outgoing' : 'pending_incoming';
    }
  }
  return 'none';
}

export function loadAppState(): AppState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return createSeedState();
    }
    const parsed = JSON.parse(raw) as Partial<AppState>;
    if (
      !parsed ||
      !Array.isArray(parsed.users) ||
      parsed.users.length === 0 ||
      !parsed.activeUserId
    ) {
      return createSeedState();
    }

    const now = Date.now();
    const today = getTodayKey();
    const luvs = Array.isArray(parsed.luvs) ? parsed.luvs : [];
    const users = parsed.users.map((u, idx) => {
      const needsLuvReset = u.lastLuvResetDate !== today;
      const computedReceived = luvs.filter((l) => l.receiverId === u.id).length;
      return {
        ...u,
        petCash: typeof u.petCash === 'number' ? u.petCash : 10000,
        coins: typeof u.coins === 'number' ? u.coins : 1000,
        petValue:
          parsed.version && parsed.version >= 2
            ? u.petValue
            : Math.max(500, Math.round((u.petValue || 250) * 10)),
        lastPurchasePrice:
          typeof u.lastPurchasePrice === 'number'
            ? u.lastPurchasePrice
            : u.ownerId
            ? Math.round((u.petValue || 500) / 1.1)
            : undefined,
        lastActiveAt: typeof u.lastActiveAt === 'number' ? u.lastActiveAt : now - idx * 600000,
        joinedAt: typeof u.joinedAt === 'number' ? u.joinedAt : now - (idx + 1) * 86400000,
        interests: Array.isArray(u.interests) ? u.interests : ['Coffee', 'Travel'],
        privacy: {
          ...DEFAULT_PRIVACY,
          ...(u.privacy ?? {}),
        },
        profileSkin: u.profileSkin
          ? getUserSkinConfig(u.profileSkin)
          : getUserSkinConfig({
              presetId: FALLBACK_SKINS[idx % FALLBACK_SKINS.length],
              pattern: 'gradient',
              cardOpacity: 94,
              accentColor: '',
            }),
        dailyLuvRemaining: needsLuvReset
          ? DAILY_FREE_LUV_LIMIT
          : typeof u.dailyLuvRemaining === 'number'
          ? Math.max(0, u.dailyLuvRemaining)
          : DAILY_FREE_LUV_LIMIT,
        lastLuvResetDate: today,
        luvReceived:
          typeof u.luvReceived === 'number'
            ? Math.max(u.luvReceived, computedReceived)
            : computedReceived,
        relationshipStatus: u.relationshipStatus ?? 'Single',
        lookingFor: u.lookingFor ?? 'Dating, New Friends & Fun',
        countryCode: (u.countryCode || 'GB').toUpperCase(),
      };
    });

    const activeUserId = users.some((u) => u.id === parsed.activeUserId)
      ? parsed.activeUserId
      : users[0].id;

    const rawWishLists =
      parsed.wishLists && typeof parsed.wishLists === 'object' ? parsed.wishLists : {};
    const wishLists: Record<string, string[]> = { ...rawWishLists };
    const wishListUserKeys = Object.keys(wishLists);
    // Gentle one-time upgrade for older saved states that only seeded u_chloe's list
    if (
      wishListUserKeys.length <= 1 &&
      (!parsed.wishEvents || parsed.wishEvents.length === 0)
    ) {
      const seed = createSeedState();
      for (const [uid, list] of Object.entries(seed.wishLists)) {
        if (!wishLists[uid]) {
          wishLists[uid] = list;
        }
      }
    }

    return {
      version: 8,
      activeUserId,
      users,
      swipes: parsed.swipes ?? {},
      matches: Array.isArray(parsed.matches) ? parsed.matches : [],
      messages: Array.isArray(parsed.messages) ? parsed.messages : [],
      posts: Array.isArray(parsed.posts) ? parsed.posts : [],
      visits: Array.isArray(parsed.visits) ? parsed.visits : [],
      wishLists,
      wishEvents: Array.isArray(parsed.wishEvents)
        ? parsed.wishEvents
        : createSeedState().wishEvents ?? [],
      petActivity: Array.isArray(parsed.petActivity) ? parsed.petActivity : [],
      unlockedBadges:
        parsed.unlockedBadges && typeof parsed.unlockedBadges === 'object'
          ? parsed.unlockedBadges
          : {},
      blockedUsers:
        parsed.blockedUsers && typeof parsed.blockedUsers === 'object'
          ? parsed.blockedUsers
          : {},
      reports: Array.isArray(parsed.reports) ? parsed.reports : [],
      luvs,
      profileComments: Array.isArray(parsed.profileComments) ? parsed.profileComments : [],
      friendRequests: Array.isArray(parsed.friendRequests) ? parsed.friendRequests : [],
      swipeHistory:
        parsed.swipeHistory && typeof parsed.swipeHistory === 'object'
          ? parsed.swipeHistory
          : {},
      notificationsReadAt:
        parsed.notificationsReadAt && typeof parsed.notificationsReadAt === 'object'
          ? parsed.notificationsReadAt
          : {},
    };
  } catch {
    return createSeedState();
  }
}

export function saveAppState(state: AppState): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function resetAppState(): AppState {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
  const fresh = createSeedState();
  saveAppState(fresh);
  return fresh;
}

export function formatCash(amount: number): string {
  return formatShortCash(amount);
}

export function getPetTierLabel(value: number): string {
  return getPetTierMeta(value).label;
}

export const IMAGE_FILE_ACCEPT = 'image/jpeg,image/png,image/webp,image/gif';
export const MAX_GIF_BYTES = 10 * 1024 * 1024; // 10 MB animated GIF upload limit

export function isAnimatedImage(src: string): boolean {
  if (!src) return false;
  const lower = src.toLowerCase();
  if (lower.startsWith('data:image/gif')) return true;
  if (/\.gif(\?|#|$)/i.test(lower)) return true;
  if (lower.startsWith('data:image/svg+xml') && lower.includes('animate')) return true;
  return false;
}

export async function processImageFile(
  file: File,
  maxDimension = 400,
  quality = 0.82
): Promise<{ dataUrl: string; isGif: boolean }> {
  const isGif =
    file.type === 'image/gif' ||
    (!file.type && /\.gif$/i.test(file.name));

  if (!isGif && !file.type.startsWith('image/')) {
    throw new Error('Please select a JPG, PNG, WebP, or GIF image file.');
  }

  if (isGif) {
    if (file.size > MAX_GIF_BYTES) {
      const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
      throw new Error(
        `This GIF is ${sizeMb} MB — please pick an animated GIF under 10 MB.`
      );
    }

    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Could not read the selected GIF.'));
      reader.onload = () => {
        resolve({ dataUrl: String(reader.result), isGif: true });
      };
      reader.readAsDataURL(file);
    });
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Could not decode the selected image.'));
      img.onload = () => {
        let { width, height } = img;
        if (width > height) {
          if (width > maxDimension) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          }
        } else if (height > maxDimension) {
          width = Math.round((width * maxDimension) / height);
          height = maxDimension;
        }

        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, width);
        canvas.height = Math.max(1, height);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable.'));
          return;
        }

        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve({ dataUrl, isGif: false });
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export async function compressImageFile(
  file: File,
  maxDimension = 400,
  quality = 0.82
): Promise<string> {
  const result = await processImageFile(file, maxDimension, quality);
  return result.dataUrl;
}

export function formatRelativeTime(timestamp: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
  if (diffSec < 45) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay === 1) return 'Yesterday';
  if (diffDay < 7) return `${diffDay}d ago`;
  return new Date(timestamp).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
  });
}

export function getTodayKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
}
