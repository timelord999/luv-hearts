import { useEffect, useState } from 'react';
import {
  Check,
  Heart,
  HelpCircle,
  MapPin,
  MessageCircle,
  RotateCcw,
  X,
} from 'lucide-react';
import type { SwipeChoice, SwipeHistoryEntry, UserProfile } from '../types';
import {
  getMemberDistanceKm,
  getUserPrivacy,
  isUserVisiblyOnline,
} from '../utils/storage';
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

const CHOICE_META: Record<SwipeChoice, { label: string; className: string }> = {
  like: { label: 'Yes', className: 'bg-[#e11d48] text-white' },
  maybe: { label: 'Maybe', className: 'bg-amber-500 text-white' },
  pass: { label: 'No', className: 'bg-slate-600 text-white' },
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
    (u) =>
      u.id !== activeUser.id &&
      !userSwipes[u.id] &&
      !getUserPrivacy(u).hiddenFromDiscover
  );
  const current = deck[0] ?? null;

  const recentVotes = swipeHistory
    .slice(0, 5)
    .map((entry) => ({ entry, user: usersById[entry.targetId] }))
    .filter(
      (item): item is { entry: SwipeHistoryEntry; user: UserProfile } =>
        Boolean(item.user)
    );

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
      if (!current || animating || latestMatchUser) return;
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
      {/* Page Title Bar */}
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            Discover
          </h1>
          <p className="text-sm text-slate-500">
            Use Yes, Maybe, or No to find mutual matches. Shortcuts: Arrow Left, Up, Right.
          </p>
        </div>
        <span className="text-xs font-medium text-slate-500 tabular-nums">
          {deck.length} left to review
        </span>
      </div>

      {/* Main 2-Column Stage */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_280px] items-start">
        {/* Centered Photo Card Stage */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
          {current ? (
            <div className="mx-auto max-w-md space-y-4">
              <article
                key={current.id}
                className={`overflow-hidden rounded-2xl border border-slate-200 bg-white ${animClass}`}
              >
                <button
                  type="button"
                  onClick={() => onViewProfile(current.id)}
                  className="relative block aspect-[4/4.2] w-full overflow-hidden bg-slate-100 text-left cursor-pointer"
                >
                  <Avatar
                    src={current.avatar}
                    name={current.name}
                    className="h-full w-full rounded-none"
                    imgClassName="object-cover object-top"
                    showGifBadge
                    gifBadgeClassName="top-3 right-3"
                  />
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-black/80 via-black/35 to-transparent" />

                  <div className="absolute inset-x-4 bottom-4 text-white">
                    <div className="flex items-center gap-2">
                      <h2 className="font-display text-2xl font-bold leading-tight">
                        {current.name}, {current.age}
                      </h2>
                      {isUserVisiblyOnline(current) && (
                        <span
                          aria-label="Online now"
                          className="h-2.5 w-2.5 shrink-0 rounded-full bg-emerald-400 ring-2 ring-white/80"
                        />
                      )}
                    </div>
                    <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-white/90">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5" />
                        {current.city}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {getMemberDistanceKm(current, activeUser)} km away
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {isUserVisiblyOnline(current) ? 'Online now' : 'Recently active'}
                      </span>
                    </p>
                  </div>
                </button>

                <div className="space-y-3 p-4">
                  <p className="text-sm leading-relaxed text-slate-600 line-clamp-2">
                    {current.bio}
                  </p>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                    <span>{current.interests.slice(0, 3).join(' · ')}</span>
                    <span className="tabular-nums font-medium text-emerald-700">
                      Pet value <CashDisplay value={current.petValue} />
                    </span>
                  </div>
                </div>
              </article>

              {/* Yes / Maybe / No Action Controls */}
              <div className="grid grid-cols-3 gap-2.5">
                <button
                  type="button"
                  onClick={() => triggerSwipe('pass')}
                  className="flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 active:scale-[0.98] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e11d48]"
                >
                  <X className="h-4 w-4" />
                  <span>No</span>
                </button>
                <button
                  type="button"
                  onClick={() => triggerSwipe('maybe')}
                  className="flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-semibold text-slate-800 transition-colors hover:bg-[#fff1f2] hover:border-rose-200 hover:text-[#e11d48] active:scale-[0.98] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e11d48]"
                >
                  <HelpCircle className="h-4 w-4" />
                  <span>Maybe</span>
                </button>
                <button
                  type="button"
                  onClick={() => triggerSwipe('like')}
                  className="flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl bg-[#e11d48] text-sm font-semibold text-white transition-colors hover:bg-[#be123c] active:scale-[0.98] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e11d48] focus-visible:ring-offset-2"
                >
                  <Check className="h-4 w-4" />
                  <span>Yes</span>
                </button>
              </div>

              <div className="flex items-center justify-between pt-1 text-xs text-slate-500">
                <button
                  type="button"
                  onClick={() => onOpenSendLuv(current.id)}
                  className="font-semibold text-[#e11d48] hover:underline cursor-pointer"
                >
                  Send Heart / Luv ({getUserLuvCount(current.id)})
                </button>
                <button
                  type="button"
                  onClick={() => onViewProfile(current.id)}
                  className="font-semibold text-slate-700 hover:text-[#e11d48] hover:underline cursor-pointer"
                >
                  View Full Profile
                </button>
              </div>
            </div>
          ) : (
            <div className="py-16 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#fff1f2] text-[#e11d48]">
                <Heart className="h-6 w-6" />
              </div>
              <h2 className="mt-4 font-display text-xl font-bold text-slate-900">
                You&apos;ve reviewed everyone
              </h2>
              <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500">
                Check your mutual matches on the right or reshuffle to go through the deck again.
              </p>
              <button
                type="button"
                onClick={onResetDeck}
                className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#e11d48] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#be123c] cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
                Reshuffle Deck
              </button>
            </div>
          )}
        </div>

        {/* Right Sidebar: Mutual Matches + Recent Votes */}
        <aside className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white">
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
              <h2 className="font-display text-sm font-bold text-slate-900">
                Mutual Matches
              </h2>
              <span className="text-xs font-medium text-slate-500 tabular-nums">
                {mutualMatchUsers.length}
              </span>
            </div>

            {mutualMatchUsers.length === 0 ? (
              <p className="px-4 py-6 text-center text-xs text-slate-500">
                Tap Yes on profiles you like. Mutual matches appear here.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {mutualMatchUsers.map((match) => (
                  <div
                    key={match.id}
                    className="flex items-center justify-between gap-2.5 px-4 py-3 transition-colors hover:bg-[#fff1f2]"
                  >
                    <button
                      type="button"
                      onClick={() => onViewProfile(match.id)}
                      className="flex min-w-0 items-center gap-2.5 text-left cursor-pointer"
                    >
                      <Avatar
                        src={match.avatar}
                        name={match.name}
                        className="h-10 w-10 rounded-full"
                        online={isUserVisiblyOnline(match)}
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900">
                          {match.name}
                        </p>
                        <p className="truncate text-xs text-slate-500">
                          {match.age} · {match.city}
                        </p>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenChat(match.id)}
                      className="shrink-0 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:border-rose-200 hover:bg-rose-50 hover:text-[#e11d48] cursor-pointer"
                    >
                      Message
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white">
            <div className="border-b border-slate-100 px-4 py-3">
              <h2 className="font-display text-sm font-bold text-slate-900">
                Recent Votes
              </h2>
            </div>
            {recentVotes.length === 0 ? (
              <p className="px-4 py-5 text-center text-xs text-slate-500">
                Your last 5 decisions will show here.
              </p>
            ) : (
              <div className="grid grid-cols-5 gap-2 p-3">
                {recentVotes.map(({ entry, user }) => {
                  const meta = CHOICE_META[entry.choice];
                  return (
                    <button
                      key={`${entry.targetId}-${entry.votedAt}`}
                      type="button"
                      onClick={() => onViewProfile(user.id)}
                      title={`${user.name} (${meta.label})`}
                      className="group text-center cursor-pointer"
                    >
                      <div className="relative overflow-hidden rounded-lg border border-slate-200">
                        <Avatar
                          src={user.avatar}
                          name={user.name}
                          className="aspect-square w-full rounded-none"
                        />
                        <span
                          className={`absolute inset-x-0 bottom-0 py-0.5 text-[9px] font-bold ${meta.className}`}
                        >
                          {meta.label}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* Mutual Match Modal */}
      {latestMatchUser && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="match-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-xs"
          onClick={onDismissMatchBanner}
        >
          <div
            className="animate-match-banner w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto flex items-center justify-center -space-x-3">
              <Avatar
                src={activeUser.avatar}
                name={activeUser.name}
                className="h-20 w-20 rounded-full ring-4 ring-white border border-slate-200"
              />
              <Avatar
                src={latestMatchUser.avatar}
                name={latestMatchUser.name}
                className="h-20 w-20 rounded-full ring-4 ring-white border border-slate-200"
              />
            </div>

            <h2
              id="match-modal-title"
              className="mt-4 font-display text-2xl font-bold text-slate-900"
            >
              It&apos;s a match
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              You and <span className="font-semibold text-slate-900">{latestMatchUser.name}</span> both said Yes.
            </p>

            <div className="mt-5 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => {
                  const id = latestMatchUser.id;
                  onDismissMatchBanner();
                  onOpenChat(id);
                }}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#e11d48] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#be123c] cursor-pointer"
              >
                <MessageCircle className="h-4 w-4" />
                Send Message
              </button>
              <button
                type="button"
                onClick={onDismissMatchBanner}
                className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-[#fff1f2] hover:text-[#e11d48] cursor-pointer"
              >
                Keep Discovering
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
