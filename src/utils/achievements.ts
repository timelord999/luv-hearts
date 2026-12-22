import type { AchievementProgress, AppState, BadgeId } from '../types';

export const BADGE_REWARD_CASH = 2500;

export const BADGE_META: Record<
  BadgeId,
  { emoji: string; name: string; howToUnlock: string; description: string }
> = {
  pet_tycoon: {
    emoji: '👑',
    name: 'Pet Tycoon',
    howToUnlock: 'Own 5 or more Pets at the same time.',
    description: 'Master collector running a thriving Pets empire.',
  },
  high_roller: {
    emoji: '💎',
    name: 'High Roller',
    howToUnlock: 'Reach $50,000+ own Pet Value or buy a pet worth $25,000+.',
    description: 'Making big-ticket moves in the Pets market.',
  },
  hot_commodity: {
    emoji: '🔥',
    name: 'Hot Commodity',
    howToUnlock: 'Be bought or flipped 3 or more times in Pets.',
    description: 'Everyone wants you in their collection.',
  },
  heartbreaker: {
    emoji: '💘',
    name: 'Heartbreaker',
    howToUnlock: 'Get 5 or more mutual matches in Meet Me.',
    description: 'Turning heads and sparking mutual chemistry.',
  },
  generous_gifter: {
    emoji: '🎁',
    name: 'Generous Gifter',
    howToUnlock: 'Send 3 or more virtual gifts in Messages.',
    description: 'Spoiling matches with roses, diamonds, and rides.',
  },
};

export function computeUserAchievements(
  state: AppState,
  userId: string
): AchievementProgress[] {
  const user = state.users.find((u) => u.id === userId);
  const previouslyUnlocked = new Set<BadgeId>(state.unlockedBadges[userId] ?? []);

  const ownedPetsCount = state.users.filter((u) => u.ownerId === userId).length;
  const ownPetValue = user?.petValue ?? 0;
  const maxSinglePurchase = state.petActivity
    .filter((a) => a.type === 'buy' && a.actorId === userId)
    .reduce((max, a) => Math.max(max, a.amount), 0);

  const timesFlipped = state.petActivity.filter(
    (a) => a.type === 'buy' && a.targetId === userId
  ).length;

  const mutualMatchesCount = state.matches.filter(
    (m) => m.userIds[0] === userId || m.userIds[1] === userId
  ).length;

  const giftsSentCount = state.messages.filter(
    (m) => m.senderId === userId && Boolean(m.gift)
  ).length;

  const highRollerByValue = ownPetValue >= 50000;
  const highRollerByBuy = maxSinglePurchase >= 25000;
  const highRollerUnlocked =
    highRollerByValue || highRollerByBuy || previouslyUnlocked.has('high_roller');
  const highRollerPercent = highRollerUnlocked
    ? 100
    : Math.min(
        99,
        Math.round(
          Math.max(ownPetValue / 50000, maxSinglePurchase / 25000) * 100
        )
      );

  const items: AchievementProgress[] = [
    {
      id: 'pet_tycoon',
      ...BADGE_META.pet_tycoon,
      current: ownedPetsCount,
      target: 5,
      percent: Math.min(100, Math.round((ownedPetsCount / 5) * 100)),
      unlocked: ownedPetsCount >= 5 || previouslyUnlocked.has('pet_tycoon'),
      rewardCash: BADGE_REWARD_CASH,
      actionTab: 'pets',
      actionSubTab: 'buy-pets',
      actionLabel: 'Buy More Pets',
      displayProgress: `${Math.min(ownedPetsCount, 5)} / 5 pets owned`,
    },
    {
      id: 'high_roller',
      ...BADGE_META.high_roller,
      current: Math.max(ownPetValue, maxSinglePurchase),
      target: 50000,
      percent: highRollerPercent,
      unlocked: highRollerUnlocked,
      rewardCash: BADGE_REWARD_CASH,
      actionTab: 'pets',
      actionSubTab: 'buy-pets',
      actionLabel: 'Explore High Rollers',
      displayProgress: highRollerUnlocked
        ? 'Milestone reached!'
        : `Value $${ownPetValue.toLocaleString()} / $50,000 · Max buy $${maxSinglePurchase.toLocaleString()} / $25,000`,
    },
    {
      id: 'hot_commodity',
      ...BADGE_META.hot_commodity,
      current: timesFlipped,
      target: 3,
      percent: Math.min(100, Math.round((timesFlipped / 3) * 100)),
      unlocked: timesFlipped >= 3 || previouslyUnlocked.has('hot_commodity'),
      rewardCash: BADGE_REWARD_CASH,
      actionTab: 'pets',
      actionSubTab: 'activity',
      actionLabel: 'View Pet Activity',
      displayProgress: `${Math.min(timesFlipped, 3)} / 3 times bought`,
    },
    {
      id: 'heartbreaker',
      ...BADGE_META.heartbreaker,
      current: mutualMatchesCount,
      target: 5,
      percent: Math.min(100, Math.round((mutualMatchesCount / 5) * 100)),
      unlocked: mutualMatchesCount >= 5 || previouslyUnlocked.has('heartbreaker'),
      rewardCash: BADGE_REWARD_CASH,
      actionTab: 'meet',
      actionSubTab: 'play',
      actionLabel: 'Play Meet Me',
      displayProgress: `${Math.min(mutualMatchesCount, 5)} / 5 mutual matches`,
    },
    {
      id: 'generous_gifter',
      ...BADGE_META.generous_gifter,
      current: giftsSentCount,
      target: 3,
      percent: Math.min(100, Math.round((giftsSentCount / 3) * 100)),
      unlocked: giftsSentCount >= 3 || previouslyUnlocked.has('generous_gifter'),
      rewardCash: BADGE_REWARD_CASH,
      actionTab: 'messages',
      actionSubTab: 'inbox',
      actionLabel: 'Send a Gift',
      displayProgress: `${Math.min(giftsSentCount, 3)} / 3 gifts sent`,
    },
  ];

  return items;
}
