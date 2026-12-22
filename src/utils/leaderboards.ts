import type { AppState, LeaderboardCategory, UserProfile } from '../types';

export interface LeaderboardEntry {
  rank: number;
  user: UserProfile;
  score: number;
  ownedPetsCount: number;
  ownedPetsValue: number;
  viewsCount: number;
  matchesCount: number;
  winksFlirtsCount: number;
}

export function computeLeaderboards(
  state: AppState,
  category: LeaderboardCategory,
  usersSubset?: UserProfile[]
): LeaderboardEntry[] {
  const users = usersSubset ?? state.users;

  const entries: LeaderboardEntry[] = users.map((user) => {
    const ownedPets = state.users.filter((u) => u.ownerId === user.id);
    const ownedPetsValue = ownedPets.reduce((sum, pet) => sum + pet.petValue, 0);
    const netWorth = user.petCash + ownedPetsValue;

    const viewsCount = state.visits.filter(
      (v) => v.targetId === user.id && v.visitorId !== user.id
    ).length;

    const matchesCount = state.matches.filter(
      (m) => m.userIds[0] === user.id || m.userIds[1] === user.id
    ).length;

    const winksFlirtsCount = state.messages.filter(
      (m) =>
        m.receiverId === user.id && (m.kind === 'wink' || m.kind === 'flirt')
    ).length;

    const popularityScore = viewsCount + matchesCount + winksFlirtsCount;

    const score =
      category === 'richest'
        ? netWorth
        : category === 'expensive'
        ? user.petValue
        : popularityScore;

    return {
      rank: 0,
      user,
      score,
      ownedPetsCount: ownedPets.length,
      ownedPetsValue,
      viewsCount,
      matchesCount,
      winksFlirtsCount,
    };
  });

  entries.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return b.user.petValue - a.user.petValue;
  });

  return entries.map((entry, idx) => ({ ...entry, rank: idx + 1 }));
}
