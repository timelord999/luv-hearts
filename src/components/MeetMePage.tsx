import { useEffect, useState } from 'react';
import { Heart, MessageCircle, RotateCcw, X } from 'lucide-react';
import type { SwipeChoice, SwipeHistoryEntry, UserProfile } from '../types';
import { formatCash, isUserVisiblyOnline } from '../utils/storage';
import { Avatar } from './Avatar';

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
  like: { label: 'YES', className: 'bg-[#e11d48] text-white' },
  maybe: { label: 'MAYBE', className: 'bg-[#2563eb] text-white' },
  pass: { label: 'NO', className: 'bg-slate-700 text-white' },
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

  // Last 5 voted members for the classic Tagged filmstrip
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
    <section className="space-y-4">
      {/* Top Classic Filmstrip Bar: Last 5 Voted */}
      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white px-4 py-3 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
          <h2 className="text-xs font-extrabold uppercase tracking-wide text-slate-600">
            Recent Votes (Last 5)
          </h2>
          <span className="text-[11px] font-medium text-slate-500 tabular-nums">
            {deck.length} remaining in deck
          </span>
        </div>

        <div className="flex items-center gap-3 overflow-x-auto pb-1">
          {recentVotes.length === 0 ? (
            <p className="text-xs text-slate-400 py-2">
              Vote YES, MAYBE, or NO below to build your recent filmstrip.
            </p>
          ) : (
            recentVotes.map(({ entry, user }) => {
              const badge = CHOICE_BADGE[entry.choice];
              return (
                <button
                  key={`${entry.targetId}-${entry.votedAt}`}
                  type="button"
                  onClick={() => onViewProfile(user.id)}
                  className="group relative shrink-0 w-18 text-center cursor-pointer"
                >
                  <div className="relative overflow-hidden rounded-md border border-slate-200 bg-slate-100">
                    <Avatar
                      src={user.avatar}
                      name={user.name}
                      className="h-16 w-16 mx-auto"
                    />
                    <span
                      className={`absolute inset-x-0 bottom-0 py-0.5 text-[9px] font-extrabold tracking-wide ${badge.className}`}
                    >
                      {badge.label}
                    </span>
                  </div>
                  <p className="mt-1 truncate text-[10px] font-semibold text-slate-700 group-hover:text-[#2563eb]">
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
          className="animate-match-banner flex flex-wrap items-center justify-between gap-3 rounded-lg bg-gradient-to-r from-[#e11d48] to-[#2563eb] p-4 text-white shadow-md"
        >
          <div className="flex items-center gap-3">
            <div className="flex -space-x-2">
              <Avatar src={activeUser.avatar} name={activeUser.name} className="h-11 w-11 rounded-full ring-2 ring-white" />
              <Avatar src={latestMatchUser.avatar} name={latestMatchUser.name} className="h-11 w-11 rounded-full ring-2 ring-white" />
            </div>
            <div>
              <p className="font-display text-base font-extrabold leading-tight">
                💖 It&apos;s a Mutual Match!
              </p>
              <p className="text-xs text-white/90">
                You and {latestMatchUser.name} both said YES!
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onOpenChat(latestMatchUser.id)}
              className="inline-flex items-center gap-1 rounded bg-white px-3.5 py-1.5 text-xs font-bold text-[#e11d48] hover:bg-rose-50 cursor-pointer"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              Send Message
            </button>
            <button
              type="button"
              onClick={onDismissMatchBanner}
              aria-label="Dismiss match banner"
              className="flex h-7 w-7 items-center justify-center rounded-full bg-white/20 text-white hover:bg-white/30 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Main 2-Column Layout: Large Centered Card | Right Mutual Matches Sidebar */}
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_280px] items-start">
        {/* Center Voting Stage */}
        <div className="rounded-lg border border-slate-200 bg-white p-4 sm:p-6 shadow-2xs">
          {current ? (
            <div className="mx-auto max-w-md space-y-4">
              {/* Header Question */}
              <div className="text-center">
                <h1 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900">
                  Want to meet{' '}
                  <button
                    type="button"
                    onClick={() => onViewProfile(current.id)}
                    className="text-[#2563eb] hover:underline cursor-pointer"
                  >
                    {current.name}
                  </button>
                  ?
                </h1>
                <p className="text-xs text-slate-500">
                  {current.age} · {current.gender} · {current.city}
                </p>
              </div>

              {/* Big YES / MAYBE / NO Bar */}
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => triggerSwipe('like')}
                  className="rounded-md bg-[#e11d48] py-2.5 text-sm font-extrabold tracking-wide text-white shadow-sm hover:bg-rose-700 active:scale-[0.98] cursor-pointer"
                >
                  YES
                </button>
                <button
                  type="button"
                  onClick={() => triggerSwipe('maybe')}
                  className="rounded-md border border-blue-300 bg-blue-50 py-2.5 text-sm font-extrabold tracking-wide text-[#2563eb] hover:bg-blue-100 active:scale-[0.98] cursor-pointer"
                >
                  MAYBE
                </button>
                <button
                  type="button"
                  onClick={() => triggerSwipe('pass')}
                  className="rounded-md border border-slate-300 bg-slate-100 py-2.5 text-sm font-extrabold tracking-wide text-slate-700 hover:bg-slate-200 active:scale-[0.98] cursor-pointer"
                >
                  NO
                </button>
              </div>

              {/* Large Centered Photo Card */}
              <article
                key={current.id}
                className={`relative overflow-hidden rounded-lg border border-slate-200 bg-slate-100 shadow-md ${animClass}`}
              >
                <button
                  type="button"
                  onClick={() => onViewProfile(current.id)}
                  className="relative block aspect-[4/5] w-full text-left cursor-pointer"
                >
                  <Avatar
                    src={current.avatar}
                    name={current.name}
                    className="h-full w-full"
                    imgClassName="object-cover object-top"
                    showGifBadge
                    gifBadgeClassName="bottom-3 right-3"
                  />
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-black/85 via-black/40 to-transparent" />

                  {isUserVisiblyOnline(current) && (
                    <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded bg-white/95 px-2 py-0.5 text-[11px] font-bold text-emerald-700 shadow-xs">
                      <span className="h-2 w-2 rounded-full bg-emerald-500" />
                      Online
                    </span>
                  )}

                  <div className="absolute right-3 top-3 flex flex-col items-end gap-1">
                    <span className="rounded bg-black/60 px-2 py-0.5 text-[11px] font-bold text-emerald-300 tabular-nums">
                      🐾 {formatCash(current.petValue)}
                    </span>
                    <span className="rounded bg-rose-600/90 px-2 py-0.5 text-[11px] font-bold text-white tabular-nums">
                      💖 {getUserLuvCount(current.id)}
                    </span>
                  </div>

                  <div className="absolute inset-x-4 bottom-3 text-white">
                    <p className="line-clamp-2 text-xs leading-relaxed text-white/95">
                      {current.bio}
                    </p>
                  </div>
                </button>
              </article>

              {/* Quick Send Luv + Keyboard Hint */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => onOpenSendLuv(current.id)}
                  className="inline-flex items-center gap-1.5 rounded-md border border-rose-200 bg-rose-50 px-3 py-1.5 font-bold text-[#e11d48] hover:bg-rose-100 cursor-pointer"
                >
                  <span aria-hidden="true">💖</span>
                  Send Luv to {current.name.split(' ')[0]}
                </button>
                <span className="text-[11px] text-slate-400">
                  Keys: ← No · ↑ Maybe · → Yes
                </span>
              </div>
            </div>
          ) : (
            <div className="py-16 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-2xl">
                💖
              </div>
              <h2 className="mt-3 font-display text-xl font-bold text-slate-900">
                You&apos;ve voted on everyone!
              </h2>
              <p className="mx-auto mt-1 max-w-sm text-xs text-slate-500">
                Check your Mutual Matches on the right or reshuffle to play another round.
              </p>
              <button
                type="button"
                onClick={onResetDeck}
                className="mt-5 inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reshuffle Meet Me Deck
              </button>
            </div>
          )}
        </div>

        {/* Right Sidebar: Mutual Matches List */}
        <aside className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-2xs">
          <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-3.5 py-2.5">
            <h2 className="inline-flex items-center gap-1.5 font-display text-xs font-extrabold text-slate-900">
              <Heart className="h-3.5 w-3.5 fill-[#e11d48] text-[#e11d48]" />
              Mutual Matches ({mutualMatchUsers.length})
            </h2>
          </div>

          {mutualMatchUsers.length === 0 ? (
            <div className="p-5 text-center text-xs text-slate-500">
              No mutual matches yet. Click <strong>YES</strong> on profiles to match!
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {mutualMatchUsers.map((match) => (
                <div
                  key={match.id}
                  className="flex items-center justify-between gap-2 px-3 py-2.5 hover:bg-slate-50"
                >
                  <button
                    type="button"
                    onClick={() => onViewProfile(match.id)}
                    className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer"
                  >
                    <Avatar
                      src={match.avatar}
                      name={match.name}
                      className="h-10 w-10 rounded border border-slate-200"
                      online={isUserVisiblyOnline(match)}
                    />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-[#2563eb] hover:underline">
                        {match.name}
                      </p>
                      <p className="truncate text-[10px] text-slate-500">
                        {match.age} · {match.city}
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => onOpenChat(match.id)}
                    className="shrink-0 rounded bg-[#2563eb] px-2 py-1 text-[10px] font-bold text-white hover:bg-blue-700 cursor-pointer"
                  >
                    Chat
                  </button>
                </div>
              ))}
            </div>
          )}
        </aside>
      </div>
    </section>
  );
}
