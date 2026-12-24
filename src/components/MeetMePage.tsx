import { useEffect, useState } from 'react';
import { RotateCcw, X } from 'lucide-react';
import type { SwipeChoice, SwipeHistoryEntry, UserProfile } from '../types';
import { getCountryMeta } from '../utils/leaderboards';
import { isUserVisiblyOnline } from '../utils/storage';
import { Avatar } from './Avatar';
import { CashDisplay } from './CashDisplay';

interface MeetMePageProps {
  users: UserProfile[];
  usersById: Record<string, UserProfile>;
  activeUser: UserProfile;
  userSwipes: Record<string, SwipeChoice>;
  swipeHistory: SwipeHistoryEntry[];
  mutualMatchUsers: UserProfile[];
  latestMatchUser: UserProfile | null;
  onDismissMatchBanner: () => void;
  onSwipe: (targetId: string, choice: SwipeChoice) => void;
  onResetDeck: () => void;
  onOpenChat: (userId: string) => void;
  onViewProfile: (userId: string) => void;
  getUserLuvCount: (userId: string) => number;
  onOpenSendLuv: (userId: string) => void;
}

const CHOICE_BADGE: Record<SwipeChoice, { label: string; className: string }> = {
  like: { label: 'YES', className: 'bg-[#449d44] text-white' },
  maybe: { label: 'MAYBE', className: 'bg-[#ec971f] text-white' },
  pass: { label: 'NO', className: 'bg-[#666666] text-white' },
};

export function MeetMePage({
  users,
  usersById,
  activeUser,
  userSwipes,
  swipeHistory,
  mutualMatchUsers,
  latestMatchUser,
  onDismissMatchBanner,
  onSwipe,
  onResetDeck,
  onOpenChat,
  onViewProfile,
  getUserLuvCount,
  onOpenSendLuv,
}: MeetMePageProps) {
  const [animating, setAnimating] = useState<SwipeChoice | null>(null);

  const deck = users.filter(
    (u) => u.id !== activeUser.id && !userSwipes[u.id]
  );
  const current = deck[0] ?? null;

  const recentVotes = swipeHistory
    .slice(0, 5)
    .map((entry) => ({ entry, user: usersById[entry.targetId] }))
    .filter((item): item is { entry: SwipeHistoryEntry; user: UserProfile } => Boolean(item.user));

  function triggerSwipe(choice: SwipeChoice) {
    if (!current || animating) return;
    setAnimating(choice);
    window.setTimeout(() => {
      onSwipe(current.id, choice);
      setAnimating(null);
    }, 180);
  }

  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (!current || animating) return;
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        triggerSwipe('pass');
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        triggerSwipe('maybe');
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        triggerSwipe('like');
      }
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  });

  const animClass =
    animating === 'pass'
      ? 'animate-swipe-left'
      : animating === 'like'
      ? 'animate-swipe-right'
      : animating === 'maybe'
      ? 'animate-swipe-up'
      : 'animate-card-in';

  return (
    <section className="space-y-3 text-[12px] text-[#333333]">
      {/* Recent Votes Filmstrip */}
      <div className="overflow-hidden rounded-[3px] border border-[#d4d4d4] bg-white">
        <div className="flex items-center justify-between border-b border-[#d4d4d4] bg-gradient-to-b from-[#f9f9f9] to-[#ececec] px-2.5 py-1.5">
          <span className="font-bold text-[#222222]">Recent Votes (Last 5)</span>
          <span className="text-[11px] font-normal text-[#666666] tabular-nums">
            {deck.length} remaining in deck
          </span>
        </div>

        <div className="flex items-center gap-2.5 overflow-x-auto p-2.5">
          {recentVotes.length === 0 ? (
            <p className="py-1 text-[11px] text-[#777777]">
              Vote Yes, Maybe, or No below to build your recent filmstrip.
            </p>
          ) : (
            recentVotes.map(({ entry, user }) => {
              const badge = CHOICE_BADGE[entry.choice];
              return (
                <button
                  key={`${entry.targetId}-${entry.votedAt}`}
                  type="button"
                  onClick={() => onViewProfile(user.id)}
                  className="group relative shrink-0 w-16 text-center cursor-pointer"
                >
                  <div className="relative overflow-hidden border border-[#cccccc] bg-[#eeeeee]">
                    <Avatar
                      src={user.avatar}
                      name={user.name}
                      className="h-16 w-16 rounded-none"
                    />
                    <span
                      className={`absolute inset-x-0 bottom-0 py-0.5 text-[9px] font-bold tracking-wide ${badge.className}`}
                    >
                      {badge.label}
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-[10px] text-[#0066cc] group-hover:underline">
                    {user.name.split(' ')[0]}
                  </p>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Celebratory Mutual Match Banner */}
      {latestMatchUser && (
        <div
          role="alert"
          className="animate-match-banner flex flex-wrap items-center justify-between gap-2 rounded-[3px] border border-[#e11d48] bg-gradient-to-r from-[#e11d48] to-[#fb7185] px-3 py-2.5 text-white"
        >
          <div className="flex items-center gap-2.5">
            <div className="flex -space-x-2">
              <Avatar src={activeUser.avatar} name={activeUser.name} className="h-9 w-9 rounded-full ring-2 ring-white" />
              <Avatar src={latestMatchUser.avatar} name={latestMatchUser.name} className="h-9 w-9 rounded-full ring-2 ring-white" />
            </div>
            <div>
              <p className="text-[13px] font-bold leading-tight">
                💖 It&apos;s a Mutual Match!
              </p>
              <p className="text-[11px] text-white/95">
                You and {latestMatchUser.name} both said Yes!
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onOpenChat(latestMatchUser.id)}
              className="rounded-[2px] border border-white/60 bg-white px-3 py-1 text-[11px] font-bold text-[#e11d48] hover:bg-rose-50 cursor-pointer"
            >
              Send Message
            </button>
            <button
              type="button"
              onClick={onDismissMatchBanner}
              aria-label="Dismiss match banner"
              className="rounded-[2px] p-1 text-white hover:bg-white/20 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Main 2-Column Layout: Meet Me Stage | Mutual Matches Sidebar */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1fr)_240px] items-start">
        <div className="overflow-hidden rounded-[3px] border border-[#d4d4d4] bg-white">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#d4d4d4] bg-gradient-to-b from-[#f9f9f9] to-[#ececec] px-2.5 py-1.5">
            <span className="font-bold text-[#222222]">
              Meet Me - Do You Want to Meet?
            </span>
            <span className="text-[11px] font-normal text-[#666666]">
              Keys: ← No · ↑ Maybe · → Yes
            </span>
          </div>

          {current ? (
            <div className="p-4 text-center">
              {/* Classic Tagged Yes / Maybe / No Buttons */}
              <div className="mb-3 flex items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => triggerSwipe('like')}
                  className="rounded-[3px] border border-[#398439] bg-gradient-to-b from-[#5cb85c] to-[#449d44] px-7 py-2 text-[14px] font-bold text-white hover:from-[#449d44] hover:to-[#398439] active:scale-[0.98] cursor-pointer"
                >
                  Yes
                </button>
                <button
                  type="button"
                  onClick={() => triggerSwipe('maybe')}
                  className="rounded-[3px] border border-[#d58512] bg-gradient-to-b from-[#f0ad4e] to-[#ec971f] px-5 py-2 text-[14px] font-bold text-white hover:from-[#ec971f] hover:to-[#d58512] active:scale-[0.98] cursor-pointer"
                >
                  Maybe
                </button>
                <button
                  type="button"
                  onClick={() => triggerSwipe('pass')}
                  className="rounded-[3px] border border-[#bbbbbb] bg-gradient-to-b from-white to-[#e6e6e6] px-7 py-2 text-[14px] font-bold text-[#444444] hover:bg-[#e0e0e0] active:scale-[0.98] cursor-pointer"
                >
                  No
                </button>
              </div>

              {/* Square Bordered Photo */}
              <div
                key={current.id}
                className={`relative mx-auto mb-2.5 w-full max-w-[340px] aspect-square overflow-hidden border-2 border-[#cccccc] bg-[#eeeeee] ${animClass}`}
              >
                <button
                  type="button"
                  onClick={() => onViewProfile(current.id)}
                  className="block h-full w-full cursor-pointer"
                >
                  <Avatar
                    src={current.avatar}
                    name={current.name}
                    className="h-full w-full rounded-none"
                    imgClassName="object-cover object-top"
                    showGifBadge
                    gifBadgeClassName="bottom-2 left-2"
                  />
                </button>

                {isUserVisiblyOnline(current) && (
                  <span className="absolute right-2 bottom-2 inline-flex items-center gap-1 rounded-[2px] border border-white/80 bg-[#2ecc71] px-1.5 py-0.5 text-[10px] font-bold text-white">
                    Online
                  </span>
                )}

                <span className="pointer-events-none absolute right-2 top-2 rounded-[2px] bg-rose-600/90 px-1.5 py-0.5 text-[10px] font-bold text-white tabular-nums">
                  💖 {getUserLuvCount(current.id)}
                </span>
              </div>

              {/* Member Info Line */}
              <div className="space-y-1">
                <p className="text-[14px]">
                  <button
                    type="button"
                    onClick={() => onViewProfile(current.id)}
                    className="font-bold text-[#0066cc] hover:underline cursor-pointer"
                  >
                    {current.name}
                  </button>
                  <span className="text-[#444444]">
                    , {current.age} • {current.city},{' '}
                    {getCountryMeta(current.countryCode).name}{' '}
                    <span aria-hidden="true">
                      {getCountryMeta(current.countryCode).flag}
                    </span>
                  </span>
                </p>

                <p className="text-[12px] font-bold text-[#2a8a00]">
                  Heart Value: <CashDisplay value={current.petValue} />
                </p>

                {current.bio && (
                  <p className="mx-auto max-w-[360px] text-[11px] text-[#666666] line-clamp-2">
                    {current.bio}
                  </p>
                )}

                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => onOpenSendLuv(current.id)}
                    className="rounded-[2px] border border-[#f5c6df] bg-[#fdf2f8] px-3 py-1 text-[11px] font-bold text-[#d62d66] hover:bg-rose-100 cursor-pointer"
                  >
                    💖 Send Luv to {current.name.split(' ')[0]}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="py-14 text-center">
              <p className="text-2xl" aria-hidden="true">💖</p>
              <h2 className="mt-2 text-[14px] font-bold text-[#222222]">
                You&apos;ve voted on everyone!
              </h2>
              <p className="mx-auto mt-1 max-w-xs text-[11px] text-[#777777]">
                Check your Mutual Matches on the right or reshuffle to play another round.
              </p>
              <button
                type="button"
                onClick={onResetDeck}
                className="mt-4 inline-flex items-center gap-1.5 rounded-[2px] border border-[#cc6600] bg-gradient-to-b from-[#ff9900] to-[#e67300] px-4 py-1.5 text-[11px] font-bold text-white hover:from-[#e67300] hover:to-[#cc6600] cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reshuffle Meet Me Deck
              </button>
            </div>
          )}
        </div>

        {/* Right Sidebar: Mutual Matches */}
        <aside className="overflow-hidden rounded-[3px] border border-[#d4d4d4] bg-white">
          <div className="border-b border-[#d4d4d4] bg-gradient-to-b from-[#f9f9f9] to-[#ececec] px-2.5 py-1.5 font-bold text-[#222222]">
            New Meet Me Matches ({mutualMatchUsers.length})
          </div>
          {mutualMatchUsers.length === 0 ? (
            <div className="p-4 text-center text-[11px] text-[#777777]">
              No mutual matches yet. Click <strong>Yes</strong> on profiles to match!
            </div>
          ) : (
            <div className="divide-y divide-[#eeeeee] p-2">
              {mutualMatchUsers.map((match) => (
                <div
                  key={match.id}
                  className="flex items-center gap-2 py-2 first:pt-0 last:pb-0 text-[11px]"
                >
                  <button
                    type="button"
                    onClick={() => onViewProfile(match.id)}
                    className="shrink-0 cursor-pointer"
                  >
                    <Avatar
                      src={match.avatar}
                      name={match.name}
                      className="h-9 w-9 rounded-none border border-[#cccccc]"
                      online={isUserVisiblyOnline(match)}
                    />
                  </button>
                  <div className="min-w-0 flex-1 leading-snug">
                    <button
                      type="button"
                      onClick={() => onViewProfile(match.id)}
                      className="block truncate font-bold text-[#0066cc] hover:underline cursor-pointer"
                    >
                      {match.name}
                    </button>
                    <p className="text-[10px] text-[#777777]">
                      {match.age} • {match.city}
                    </p>
                    <button
                      type="button"
                      onClick={() => onOpenChat(match.id)}
                      className="font-bold text-[#0066cc] hover:underline cursor-pointer"
                    >
                      Send Message »
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </aside>
      </div>
    </section>
  );
}
