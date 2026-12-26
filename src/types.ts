export type Gender = 'Woman' | 'Man' | 'Non-binary';

export type TopTabId =
  | 'home'
  | 'browse'
  | 'meet'
  | 'pets'
  | 'luv'
  | 'messages'
  | 'profile';

export type HomeSubTab = 'feed' | 'viewed' | 'requests' | 'luvs';
export type BrowseSubTab = 'all' | 'online' | 'new' | 'shared';
export type MeetSubTab = 'play' | 'matches' | 'want-to-meet' | 'liked';
export type LuvSubTab = 'received' | 'sent' | 'top';
export type PetsSubTab =
  | 'home'
  | 'buy-pets'
  | 'my-pets'
  | 'wish-list'
  | 'leaderboards'
  | 'profile'
  | 'all-pets'
  | 'wishers'
  | 'top-pets'
  | 'achievements'
  | 'activity';
export type MessagesSubTab = 'inbox' | 'gifts' | 'sent';
export type ProfileSubTab = 'view' | 'edit' | 'gallery' | 'skin' | 'privacy';

export type LuvIconId = 'heart' | 'flame' | 'kiss' | 'rose' | 'diamond' | 'angel';

export interface LuvIconOption {
  id: LuvIconId;
  emoji: string;
  label: string;
  bgClass: string;
  borderClass: string;
  textClass: string;
}

export interface LuvRecord {
  id: string;
  senderId: string;
  receiverId: string;
  iconId: LuvIconId;
  note?: string;
  anonymous: boolean;
  goldSpent: number;
  createdAt: number;
  dateKey: string;
}

export type PetValueTierId =
  | 'starter'
  | 'bronze'
  | 'silver'
  | 'gold'
  | 'diamond'
  | 'master';

export type ProfileSkinId =
  | 'classic-rose'
  | 'tagged-retro'
  | 'midnight-vip'
  | 'royal-diamond'
  | 'neon-cyber'
  | 'emerald-tycoon'
  | 'sunset-peach'
  | 'minimal-slate';

export type ProfileBackgroundPattern =
  | 'solid'
  | 'gradient'
  | 'dots'
  | 'grid'
  | 'diagonal';

export interface ProfileSkinConfig {
  presetId: ProfileSkinId;
  pattern: ProfileBackgroundPattern;
  cardOpacity: number; // 65..100
  accentColor: string;
}

export type LeaderboardCategory = 'richest' | 'expensive' | 'popular';

export type SwipeChoice = 'pass' | 'maybe' | 'like';

export type GiftId = 'rose' | 'cocktail' | 'diamond' | 'car';

export type BadgeId =
  | 'pet_tycoon'
  | 'high_roller'
  | 'hot_commodity'
  | 'heartbreaker'
  | 'generous_gifter';

export type ReportReason =
  | 'Fake Profile / Spam'
  | 'Inappropriate Photos'
  | 'Harassment'
  | 'Underage User';

export interface PrivacySettings {
  showOnlineStatus: boolean;
  allowAnyoneToBuyPet: boolean;
  minPetBuyCashThreshold: number;
  whoCanMessage: 'everyone' | 'matches';
  hiddenFromDiscover?: boolean;
}

export interface ReportRecord {
  id: string;
  reporterId: string;
  targetId: string;
  reasons: ReportReason[];
  details?: string;
  createdAt: number;
}

export interface AchievementProgress {
  id: BadgeId;
  emoji: string;
  name: string;
  description: string;
  howToUnlock: string;
  current: number;
  target: number;
  percent: number;
  unlocked: boolean;
  rewardCash: number;
  actionTab: TopTabId;
  actionSubTab?: string;
  actionLabel: string;
  displayProgress: string;
}

export interface GiftOption {
  id: GiftId;
  name: string;
  emoji: string;
  cost: number;
  tagline: string;
  cardBg: string;
  cardBorder: string;
  cardText: string;
}

export interface PetTreatOption {
  id: 'snack' | 'collar' | 'crown';
  name: string;
  emoji: string;
  currency: 'cash' | 'gold';
  cost: number;
  valueBoost: number;
  description: string;
}

export interface CoinPackage {
  id: 'starter' | 'popular' | 'vip';
  coins: number;
  priceLabel: string;
  title: string;
  perk: string;
  badge?: string;
}

export interface UserProfile {
  id: string;
  name: string;
  age: number;
  gender: Gender;
  city: string;
  countryCode?: string;
  distanceKm?: number;
  bio: string;
  avatar: string;
  gallery: string[];
  online: boolean;
  petValue: number;
  lastPurchasePrice?: number;
  ownerId: string | null;
  petCash: number;
  coins: number;
  lastActiveAt: number;
  joinedAt: number;
  lastDailyBonusDate?: string;
  interests: string[];
  isSample?: boolean;
  privacy?: PrivacySettings;
  profileSkin?: ProfileSkinConfig;
  dailyLuvRemaining?: number;
  lastLuvResetDate?: string;
  luvReceived?: number;
  relationshipStatus?: 'Single' | 'Dating' | "It's Complicated" | 'Open to Anything';
  lookingFor?: string;
}

export interface MessageItem {
  id: string;
  senderId: string;
  receiverId: string;
  text: string;
  createdAt: number;
  kind?: 'text' | 'gift' | 'wink' | 'flirt';
  gift?: {
    id: GiftId;
    name: string;
    emoji: string;
    cost: number;
  };
  flirtCost?: number;
  reactions?: Record<string, string[]>;
}

export interface FeedComment {
  id: string;
  authorId: string;
  text: string;
  createdAt: number;
}

export interface FeedPost {
  id: string;
  authorId: string;
  targetUserId?: string;
  content: string;
  image?: string;
  createdAt: number;
  likes: string[];
  comments?: FeedComment[];
  category?: 'status' | 'pet' | 'match' | 'gift' | 'wink' | 'flirt' | 'badge' | 'luv';
}

export interface ProfileComment {
  id: string;
  profileUserId: string;
  authorId: string;
  text: string;
  createdAt: number;
}

export interface FriendRequest {
  id: string;
  fromUserId: string;
  toUserId: string;
  status: 'pending' | 'accepted' | 'declined';
  createdAt: number;
}

export interface SwipeHistoryEntry {
  targetId: string;
  choice: SwipeChoice;
  votedAt: number;
}

export interface ProfileVisit {
  id: string;
  visitorId: string;
  targetId: string;
  visitedAt: number;
}

export interface MatchRecord {
  id: string;
  userIds: [string, string];
  createdAt: number;
}

export interface PetActivityEntry {
  id: string;
  type: 'buy' | 'buy_again' | 'sell' | 'treat';
  actorId: string;
  targetId: string;
  previousOwnerId?: string | null;
  amount: number;
  currency: 'cash' | 'gold';
  newValue: number;
  petBonus?: number;
  ownerPayout?: number;
  ownerProfit?: number;
  treatName?: string;
  treatEmoji?: string;
  createdAt: number;
}

export interface WishEvent {
  id: string;
  actorId: string;
  targetId: string;
  createdAt: number;
}

export interface AppState {
  version: number;
  activeUserId: string;
  users: UserProfile[];
  swipes: Record<string, Record<string, SwipeChoice>>;
  matches: MatchRecord[];
  messages: MessageItem[];
  posts: FeedPost[];
  visits: ProfileVisit[];
  wishLists: Record<string, string[]>;
  wishEvents?: WishEvent[];
  petActivity: PetActivityEntry[];
  unlockedBadges: Record<string, BadgeId[]>;
  blockedUsers: Record<string, string[]>;
  reports: ReportRecord[];
  luvs: LuvRecord[];
  profileComments: ProfileComment[];
  friendRequests: FriendRequest[];
  swipeHistory: Record<string, SwipeHistoryEntry[]>;
  notificationsReadAt?: Record<string, number>;
  lastReadByPair?: Record<string, number>;
}

export type StripePaymentLinks = {
  starter: string;
  popular: string;
  vip: string;
};
