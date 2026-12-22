import { useState, type FormEvent } from 'react';
import {
  Camera,
  Edit3,
  Heart,
  MessageSquare,
  Palette,
  PawPrint,
  X,
} from 'lucide-react';
import { DAILY_FREE_LUV_LIMIT } from '../data/seedData';
import type {
  AppState,
  FeedPost,
  FriendRequest,
  ProfileVisit,
  SwipeChoice,
  TopTabId,
  UserProfile,
} from '../types';
import { getUserAssetStats } from '../utils/currency';
import {
  formatRelativeTime,
  getDailyLuvRemaining,
  isUserVisiblyOnline,
} from '../utils/storage';
import { Avatar } from './Avatar';
import { CashDisplay } from './CashDisplay';
import { TierBadge } from './TierBadge';

interface HomeDashboardProps {
  appState: AppState;
  activeUser: UserProfile;
  users: UserProfile[];
  usersById: Record<string, UserProfile>;
  posts: FeedPost[];
  visits: ProfileVisit[];
  friendRequests: FriendRequest[];
  userSwipes: Record<string, SwipeChoice>;
  latestMatchUser: UserProfile | null;
  onDismissMatchBanner: () => void;
  onSwipe: (targetId: string, choice: SwipeChoice) => void;
  onCreatePost: (content: string) => void;
  onToggleLike: (postId: string) => void;
  onAddFeedComment: (postId: string, text: string) => void;
  onViewProfile: (userId: string) => void;
  onOpenChat: (userId: string) => void;
  onGoToTab: (tab: TopTabId, subTab?: string) => void;
  getUserLuvCount: (userId: string) => number;
  onOpenSendLuv: (userId: string) => void;
}

const FEED_CATEGORY_LABEL: Record<NonNullable<FeedPost['category']>, string> = {
  status: '',
  pet: 'Pets',
  match: 'Match',
  gift: 'Gift',
  wink: 'Wink 😉',
  flirt: 'Luv-Flirt 💘',
  badge: 'Badge 🏆',
  luv: 'Luv 💖',
};

export function HomeDashboard({
  appState,
  activeUser,
  users,
  usersById,
  posts,
  visits,
  friendRequests,
  userSwipes,
  latestMatchUser,
  onDismissMatchBanner,
  onSwipe,
  onCreatePost,
  onToggleLike,
  onAddFeedComment,
  onViewProfile,
  onOpenChat,
  onGoToTab,
  getUserLuvCount,
  onOpenSendLuv,
}: HomeDashboardProps) {
  const [statusDraft, setStatusDraft] = useState('');
  const [openCommentPostIds, setOpenCommentPostIds] = useState<Record<string, boolean>>({});
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});

  const assetStats = getUserAssetStats(activeUser, appState.users);
  const owner = activeUser.ownerId ? usersById[activeUser.ownerId] : null;
  const freeLuvRemaining = getDailyLuvRemaining(activeUser);

  const myVisits = visits
    .filter((v) => v.targetId === activeUser.id && v.visitorId !== activeUser.id)
    .sort((a, b) => b.visitedAt - a.visitedAt);

  const acceptedFriendsCount = friendRequests.filter(
    (fr) =>
      fr.status === 'accepted' &&
      (fr.fromUserId === activeUser.id || fr.toUserId === activeUser.id)
  ).length;

  const meetDeck = users.filter(
    (u) => u.id !== activeUser.id && !userSwipes[u.id]
  );
  const currentMeetCard = meetDeck[0] ?? null;

  // Unique 2x3 grid of visitors
  const viewerThumbnails: { visit: ProfileVisit; user: UserProfile }[] = [];
  const seenVisitorIds = new Set<string>();
  for (const v of myVisits) {
    if (seenVisitorIds.has(v.visitorId)) continue;
    const visitor = usersById[v.visitorId];
    if (!visitor) continue;
    seenVisitorIds.add(v.visitorId);
    viewerThumbnails.push({ visit: v, user: visitor });
    if (viewerThumbnails.length >= 6) break;
  }

  // 2x3 grid of online people
  const onlinePeople = users.filter(
    (u) => u.id !== activeUser.id && isUserVisiblyOnline(u)
  );
  const onlineGrid = (
    onlinePeople.length > 0 ? onlinePeople : users.filter((u) => u.id !== activeUser.id)
  ).slice(0, 6);

  const sortedPosts = [...posts]
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, 15);

  function handleStatusSubmit(e: FormEvent) {
    e.preventDefault();
    if (!statusDraft.trim()) return;
    onCreatePost(statusDraft.trim());
    setStatusDraft('');
  }

  function handleCommentSubmit(e: FormEvent, postId: string) {
    e.preventDefault();
    const text = (commentDrafts[postId] ?? '').trim();
    if (!text) return;
    onAddFeedComment(postId, text);
    setCommentDrafts((prev) => ({ ...prev, [postId]: '' }));
    setOpenCommentPostIds((prev) => ({ ...prev, [postId]: true }));
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[240px_minmax(0,1fr)_280px] items-start">
      {/* LEFT SIDEBAR (240px) */}
      <aside className="space-y-3">
        {/* Profile Photo Card */}
        <section className="overflow-hidden rounded-lg border border-slate-200 bg-white p-3 shadow-2xs">
          <button
            type="button"
            onClick={() => onViewProfile(activeUser.id)}
            className="block w-full overflow-hidden rounded border border-slate-200 bg-slate-100 cursor-pointer"
          >
            <Avatar
              src={activeUser.avatar}
              name={activeUser.name}
              className="aspect-square w-full"
              online={isUserVisiblyOnline(activeUser)}
              showGifBadge
            />
          </button>

          <div className="mt-1.5 flex items-center justify-between text-[11px]">
            <button
              type="button"
              onClick={() => onGoToTab('profile', 'gallery')}
              className="font-semibold text-[#2563eb] hover:underline cursor-pointer"
            >
              Edit Photo
            </button>
            <button
              type="button"
              onClick={() => onViewProfile(activeUser.id)}
              className="font-semibold text-[#e11d48] hover:underline cursor-pointer"
            >
              View My Profile
            </button>
          </div>

          <div className="mt-2.5 border-t border-slate-100 pt-2">
            <h2 className="truncate font-display text-base font-extrabold text-slate-900">
              {activeUser.name}
            </h2>
            <p className="text-xs text-slate-500">
              {activeUser.age} · {activeUser.city}
            </p>
          </div>

          {/* Quick Stats Table */}
          <table className="mt-3 w-full border-collapse border border-slate-200 text-xs">
            <tbody className="divide-y divide-slate-200">
              <tr>
                <td className="px-2 py-1.5 text-slate-600">
                  <button
                    type="button"
                    onClick={() => onGoToTab('home', 'viewed')}
                    className="hover:text-[#2563eb] hover:underline cursor-pointer"
                  >
                    Profile Views
                  </button>
                </td>
                <td className="px-2 py-1.5 text-right font-bold text-slate-900 tabular-nums">
                  <button
                    type="button"
                    onClick={() => onGoToTab('home', 'viewed')}
                    className="hover:text-[#2563eb] cursor-pointer"
                  >
                    {myVisits.length}
                  </button>
                </td>
              </tr>
              <tr>
                <td className="px-2 py-1.5 text-slate-600">
                  <button
                    type="button"
                    onClick={() => onGoToTab('home', 'requests')}
                    className="hover:text-[#2563eb] hover:underline cursor-pointer"
                  >
                    Friends
                  </button>
                </td>
                <td className="px-2 py-1.5 text-right font-bold text-slate-900 tabular-nums">
                  <button
                    type="button"
                    onClick={() => onGoToTab('home', 'requests')}
                    className="hover:text-[#2563eb] cursor-pointer"
                  >
                    {acceptedFriendsCount}
                  </button>
                </td>
              </tr>
              <tr>
                <td className="px-2 py-1.5 text-slate-600">
                  <button
                    type="button"
                    onClick={() => onGoToTab('home', 'luvs')}
                    className="hover:text-[#e11d48] hover:underline cursor-pointer"
                  >
                    Total Luvs 💖
                  </button>
                </td>
                <td className="px-2 py-1.5 text-right font-bold text-[#e11d48] tabular-nums">
                  <button
                    type="button"
                    onClick={() => onGoToTab('home', 'luvs')}
                    className="cursor-pointer"
                  >
                    {getUserLuvCount(activeUser.id)}
                  </button>
                </td>
              </tr>
              <tr>
                <td className="px-2 py-1.5 text-slate-600">
                  <button
                    type="button"
                    onClick={() => onGoToTab('pets', 'my-pets')}
                    className="hover:text-emerald-700 hover:underline cursor-pointer"
                  >
                    Pet Value $
                  </button>
                </td>
                <td className="px-2 py-1.5 text-right font-bold text-emerald-700 tabular-nums">
                  <button
                    type="button"
                    onClick={() => onGoToTab('pets', 'my-pets')}
                    className="cursor-pointer"
                  >
                    <CashDisplay value={activeUser.petValue} />
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </section>

        {/* Quick Links Menu */}
        <section className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-2xs">
          <div className="border-b border-slate-200 bg-slate-50 px-3 py-2">
            <h3 className="text-[11px] font-extrabold uppercase tracking-wide text-slate-600">
              Quick Links
            </h3>
          </div>
          <nav className="divide-y divide-slate-100 text-xs">
            <button
              type="button"
              onClick={() => onGoToTab('profile', 'gallery')}
              className="flex w-full items-center gap-2 px-3 py-2 text-left font-medium text-slate-700 hover:bg-slate-50 hover:text-[#2563eb] cursor-pointer"
            >
              <Camera className="h-3.5 w-3.5 text-[#2563eb]" />
              My Photos ({activeUser.gallery.length})
            </button>
            <button
              type="button"
              onClick={() => onGoToTab('profile', 'edit')}
              className="flex w-full items-center gap-2 px-3 py-2 text-left font-medium text-slate-700 hover:bg-slate-50 hover:text-[#2563eb] cursor-pointer"
            >
              <Edit3 className="h-3.5 w-3.5 text-slate-500" />
              Edit Profile
            </button>
            <button
              type="button"
              onClick={() => onGoToTab('profile', 'skin')}
              className="flex w-full items-center gap-2 px-3 py-2 text-left font-medium text-slate-700 hover:bg-slate-50 hover:text-[#e11d48] cursor-pointer"
            >
              <Palette className="h-3.5 w-3.5 text-[#e11d48]" />
              Customize Skin
            </button>
            <button
              type="button"
              onClick={() => onGoToTab('luv', 'received')}
              className="flex w-full items-center justify-between px-3 py-2 text-left font-semibold text-[#e11d48] hover:bg-rose-50/70 cursor-pointer"
            >
              <span>💖 Daily Free Luvs</span>
              <span className="tabular-nums font-bold">
                {freeLuvRemaining}/{DAILY_FREE_LUV_LIMIT}
              </span>
            </button>
          </nav>
        </section>
      </aside>

      {/* CENTER COLUMN (1fr) */}
      <div className="min-w-0 space-y-4">
        {/* Warm Luv-Hearts Welcome Banner */}
        <section className="overflow-hidden rounded-lg border border-rose-200/80 bg-gradient-to-r from-[#e11d48] via-[#f43f5e] to-[#fb7185] p-4 text-white shadow-xs">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <h2 className="font-display text-base sm:text-lg font-extrabold leading-tight">
                Welcome back, {activeUser.name.split(' ')[0]}!
              </h2>
              <p className="mt-0.5 text-xs text-rose-50/95">
                You have{' '}
                <strong className="tabular-nums">
                  {freeLuvRemaining}/{DAILY_FREE_LUV_LIMIT} Free Luvs
                </strong>{' '}
                left today and{' '}
                <strong>
                  <CashDisplay value={activeUser.petCash} />
                </strong>{' '}
                ready to spend.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => onGoToTab('browse', 'all')}
                className="rounded-lg bg-white px-2.5 py-1.5 text-[11px] font-bold text-[#e11d48] shadow-2xs transition-colors hover:bg-rose-50 whitespace-nowrap cursor-pointer"
              >
                Send Daily Luv 💖
              </button>
              <button
                type="button"
                onClick={() => onGoToTab('meet', 'play')}
                className="rounded-lg bg-white/15 px-2.5 py-1.5 text-[11px] font-bold text-white ring-1 ring-white/30 transition-colors hover:bg-white/25 whitespace-nowrap cursor-pointer"
              >
                Play Meet Me 🔥
              </button>
              <button
                type="button"
                onClick={() => onGoToTab('pets', 'buy-pets')}
                className="rounded-lg bg-slate-900/80 px-2.5 py-1.5 text-[11px] font-bold text-white transition-colors hover:bg-slate-900 whitespace-nowrap cursor-pointer"
              >
                Browse Pets 🐾
              </button>
            </div>
          </div>
        </section>

        {latestMatchUser && (
          <div
            role="alert"
            className="animate-match-banner flex flex-wrap items-center justify-between gap-3 rounded-lg bg-gradient-to-r from-[#e11d48] to-[#2563eb] p-3.5 text-white shadow-sm"
          >
            <div className="flex items-center gap-2.5">
              <div className="flex -space-x-2">
                <Avatar src={activeUser.avatar} name={activeUser.name} className="h-9 w-9 rounded-full ring-2 ring-white" />
                <Avatar src={latestMatchUser.avatar} name={latestMatchUser.name} className="h-9 w-9 rounded-full ring-2 ring-white" />
              </div>
              <div>
                <p className="font-display text-sm font-extrabold leading-tight">
                  💖 It&apos;s a Mutual Match!
                </p>
                <p className="text-[11px] text-white/90">
                  You &amp; {latestMatchUser.name} liked each other!
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onOpenChat(latestMatchUser.id)}
                className="rounded bg-white px-2.5 py-1 text-xs font-bold text-[#e11d48] hover:bg-rose-50 cursor-pointer"
              >
                Message
              </button>
              <button
                type="button"
                onClick={onDismissMatchBanner}
                aria-label="Dismiss match banner"
                className="rounded-full bg-white/20 p-1 text-white hover:bg-white/30 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Top Box: "Meet Me" Quick-Play Strip */}
        <section className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-2xs">
          <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-3.5 py-2">
            <h2 className="font-display text-sm font-extrabold text-slate-900">
              Meet Me
            </h2>
            <button
              type="button"
              onClick={() => onGoToTab('meet', 'play')}
              className="text-[11px] font-semibold text-[#2563eb] hover:underline cursor-pointer"
            >
              Play Full Meet Me →
            </button>
          </div>

          {currentMeetCard ? (
            <div className="flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={() => onViewProfile(currentMeetCard.id)}
                className="shrink-0 overflow-hidden rounded border border-slate-200 cursor-pointer"
              >
                <Avatar
                  src={currentMeetCard.avatar}
                  name={currentMeetCard.name}
                  className="h-32 w-full sm:h-24 sm:w-24"
                  online={isUserVisiblyOnline(currentMeetCard)}
                />
              </button>

              <div className="min-w-0 flex-1 space-y-2">
                <div>
                  <p className="font-display text-base font-extrabold text-slate-900">
                    Want to meet{' '}
                    <button
                      type="button"
                      onClick={() => onViewProfile(currentMeetCard.id)}
                      className="text-[#2563eb] hover:underline cursor-pointer"
                    >
                      {currentMeetCard.name.split(' ')[0]}
                    </button>
                    ?
                  </p>
                  <p className="text-xs text-slate-500">
                    {currentMeetCard.age} · {currentMeetCard.city} · {currentMeetCard.gender}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onSwipe(currentMeetCard.id, 'like')}
                    className="rounded bg-[#e11d48] px-4 py-1.5 text-xs font-extrabold text-white shadow-2xs hover:bg-rose-700 cursor-pointer"
                  >
                    Yes
                  </button>
                  <button
                    type="button"
                    onClick={() => onSwipe(currentMeetCard.id, 'maybe')}
                    className="rounded border border-blue-300 bg-blue-50 px-3.5 py-1.5 text-xs font-bold text-[#2563eb] hover:bg-blue-100 cursor-pointer"
                  >
                    Maybe
                  </button>
                  <button
                    type="button"
                    onClick={() => onSwipe(currentMeetCard.id, 'pass')}
                    className="rounded border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    No
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenSendLuv(currentMeetCard.id)}
                    className="ml-auto rounded border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-[11px] font-bold text-[#e11d48] hover:bg-rose-100 cursor-pointer"
                  >
                    💖 Send Luv
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="px-4 py-5 text-center text-xs text-slate-500">
              You voted on everyone!{' '}
              <button
                type="button"
                onClick={() => onGoToTab('meet', 'play')}
                className="font-semibold text-[#2563eb] hover:underline cursor-pointer"
              >
                Open Meet Me to reshuffle
              </button>
            </div>
          )}
        </section>

        {/* Status Update Box */}
        <section className="overflow-hidden rounded-lg border border-slate-200 bg-white p-3.5 shadow-2xs">
          <form onSubmit={handleStatusSubmit} className="flex items-center gap-2">
            <Avatar
              src={activeUser.avatar}
              name={activeUser.name}
              className="h-9 w-9 shrink-0 rounded border border-slate-200"
            />
            <input
              type="text"
              value={statusDraft}
              onChange={(e) => setStatusDraft(e.target.value)}
              placeholder="What are you doing right now?"
              className="min-w-0 flex-1 rounded border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#2563eb] focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              disabled={!statusDraft.trim()}
              className={`shrink-0 rounded px-4 py-2 text-xs font-bold transition-colors ${
                statusDraft.trim()
                  ? 'bg-[#2563eb] text-white hover:bg-blue-700 cursor-pointer'
                  : 'bg-slate-200 text-slate-400 cursor-not-allowed'
              }`}
            >
              Share
            </button>
          </form>
        </section>

        {/* Friend Updates / Activity Stream */}
        <section className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-2xs">
          <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-3.5 py-2">
            <h2 className="font-display text-sm font-extrabold text-slate-900">
              News Feed
            </h2>
            <span className="text-[11px] text-slate-500">
              {sortedPosts.length} recent updates
            </span>
          </div>

          <div className="divide-y divide-slate-100">
            {sortedPosts.map((post) => {
              const author = usersById[post.authorId];
              if (!author) return null;
              const liked = post.likes.includes(activeUser.id);
              const comments = post.comments ?? [];
              const commentsExpanded = Boolean(openCommentPostIds[post.id]) || comments.length > 0;
              const catLabel = post.category ? FEED_CATEGORY_LABEL[post.category] : '';

              return (
                <article
                  key={post.id}
                  className={`flex gap-3 p-3.5 ${
                    post.category === 'flirt' || post.category === 'luv' || post.category === 'badge'
                      ? 'bg-rose-50/30'
                      : ''
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onViewProfile(author.id)}
                    className="shrink-0 cursor-pointer self-start"
                  >
                    <Avatar
                      src={author.avatar}
                      name={author.name}
                      className="h-10 w-10 rounded border border-slate-200"
                      online={isUserVisiblyOnline(author)}
                    />
                  </button>

                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-slate-500">
                      <button
                        type="button"
                        onClick={() => onViewProfile(author.id)}
                        className="font-bold text-[#2563eb] hover:underline cursor-pointer"
                      >
                        {author.name}
                      </button>{' '}
                      <span className="text-slate-400">
                        · {author.city} · {formatRelativeTime(post.createdAt)}
                      </span>
                      {catLabel && (
                        <span className="ml-1.5 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-[#e11d48]">
                          {catLabel}
                        </span>
                      )}
                    </p>

                    <p className="mt-1 text-[13px] leading-relaxed text-slate-800">
                      {post.content}
                    </p>

                    {post.image && (
                      <img
                        src={post.image}
                        alt={`Update from ${author.name}`}
                        className="mt-2 max-h-64 w-full rounded border border-slate-200 object-cover"
                      />
                    )}

                    {/* Inline Like & Comment Links */}
                    <div className="mt-2 flex items-center gap-4 text-[11px] font-semibold">
                      <button
                        type="button"
                        onClick={() => onToggleLike(post.id)}
                        className={`inline-flex items-center gap-1 cursor-pointer ${
                          liked ? 'text-[#e11d48]' : 'text-[#2563eb] hover:underline'
                        }`}
                      >
                        <Heart className={`h-3 w-3 ${liked ? 'fill-[#e11d48]' : ''}`} />
                        {liked ? 'Liked' : 'Like'} ({post.likes.length})
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setOpenCommentPostIds((prev) => ({
                            ...prev,
                            [post.id]: !prev[post.id],
                          }))
                        }
                        className="inline-flex items-center gap-1 text-[#2563eb] hover:underline cursor-pointer"
                      >
                        <MessageSquare className="h-3 w-3" />
                        Comment{comments.length > 0 ? ` (${comments.length})` : ''}
                      </button>
                    </div>

                    {/* Inline Comments Thread */}
                    {commentsExpanded && (
                      <div className="mt-2.5 space-y-2 rounded border border-slate-100 bg-slate-50/90 p-2.5">
                        {comments.map((c) => {
                          const cAuthor = usersById[c.authorId];
                          if (!cAuthor) return null;
                          return (
                            <div key={c.id} className="flex items-start gap-2 text-xs">
                              <button
                                type="button"
                                onClick={() => onViewProfile(cAuthor.id)}
                                className="shrink-0 cursor-pointer"
                              >
                                <Avatar
                                  src={cAuthor.avatar}
                                  name={cAuthor.name}
                                  className="h-6 w-6 rounded border border-slate-200"
                                />
                              </button>
                              <div className="min-w-0 flex-1">
                                <p className="leading-snug text-slate-700">
                                  <button
                                    type="button"
                                    onClick={() => onViewProfile(cAuthor.id)}
                                    className="font-bold text-[#2563eb] hover:underline cursor-pointer"
                                  >
                                    {cAuthor.name.split(' ')[0]}
                                  </button>{' '}
                                  {c.text}
                                </p>
                                <span className="text-[10px] text-slate-400">
                                  {formatRelativeTime(c.createdAt)}
                                </span>
                              </div>
                            </div>
                          );
                        })}

                        {Boolean(openCommentPostIds[post.id]) && (
                          <form
                            onSubmit={(e) => handleCommentSubmit(e, post.id)}
                            className="flex items-center gap-1.5 pt-1"
                          >
                            <input
                              type="text"
                              value={commentDrafts[post.id] ?? ''}
                              onChange={(e) =>
                                setCommentDrafts((prev) => ({
                                  ...prev,
                                  [post.id]: e.target.value,
                                }))
                              }
                              placeholder="Write a comment..."
                              className="min-w-0 flex-1 rounded border border-slate-300 bg-white px-2.5 py-1 text-xs text-slate-900 focus:border-[#2563eb] focus:outline-none"
                            />
                            <button
                              type="submit"
                              className="shrink-0 rounded bg-[#2563eb] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-blue-700 cursor-pointer"
                            >
                              Post
                            </button>
                          </form>
                        )}
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      </div>

      {/* RIGHT SIDEBAR (280px) */}
      <aside className="space-y-3">
        {/* Who Viewed Me (2x3 Grid) */}
        <section className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-2xs">
          <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-3 py-2">
            <h2 className="font-display text-xs font-extrabold text-slate-900">
              Who Viewed Me
            </h2>
            <span className="text-[11px] font-bold text-slate-500 tabular-nums">
              {myVisits.length}
            </span>
          </div>

          <div className="p-3">
            {viewerThumbnails.length === 0 ? (
              <p className="py-4 text-center text-xs text-slate-500">
                No visitors yet — switch accounts to test!
              </p>
            ) : (
              <div className="grid grid-cols-3 gap-2">
                {viewerThumbnails.map(({ visit, user }) => (
                  <button
                    key={visit.id}
                    type="button"
                    onClick={() => onViewProfile(user.id)}
                    className="group text-center cursor-pointer"
                    title={`${user.name} (${formatRelativeTime(visit.visitedAt)})`}
                  >
                    <div className="overflow-hidden rounded border border-slate-200">
                      <Avatar
                        src={user.avatar}
                        name={user.name}
                        className="aspect-square w-full"
                        online={isUserVisiblyOnline(user)}
                        imgClassName="object-cover object-top transition-transform group-hover:scale-105"
                      />
                    </div>
                    <p className="mt-0.5 truncate text-[10px] font-semibold text-slate-700 group-hover:text-[#2563eb]">
                      {user.name.split(' ')[0]}
                    </p>
                  </button>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={() => onGoToTab('home', 'viewed')}
              className="mt-2.5 block w-full border-t border-slate-100 pt-2 text-right text-[11px] font-semibold text-[#2563eb] hover:underline cursor-pointer"
            >
              See all {myVisits.length} viewers →
            </button>
          </div>
        </section>

        {/* New People Online (2x3 Grid) */}
        <section className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-2xs">
          <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-3 py-2">
            <h2 className="font-display text-xs font-extrabold text-slate-900">
              New People Online
            </h2>
            <button
              type="button"
              onClick={() => onGoToTab('browse', 'online')}
              className="text-[11px] font-semibold text-[#2563eb] hover:underline cursor-pointer"
            >
              See All
            </button>
          </div>
          <div className="grid grid-cols-3 gap-2 p-3">
            {onlineGrid.map((member) => (
              <button
                key={member.id}
                type="button"
                onClick={() => onViewProfile(member.id)}
                className="group text-center cursor-pointer"
              >
                <div className="relative overflow-hidden rounded border border-slate-200">
                  <Avatar
                    src={member.avatar}
                    name={member.name}
                    className="aspect-square w-full"
                    imgClassName="object-cover object-top transition-transform group-hover:scale-105"
                  />
                  {isUserVisiblyOnline(member) && (
                    <span
                      aria-label="Online"
                      className="absolute bottom-1 right-1 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-white"
                    />
                  )}
                </div>
                <p className="mt-0.5 truncate text-[10px] font-semibold text-slate-700 group-hover:text-[#e11d48]">
                  {member.name.split(' ')[0]}
                </p>
              </button>
            ))}
          </div>
        </section>

        {/* My Pets Summary Box */}
        <section className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-2xs">
          <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-3 py-2">
            <h2 className="inline-flex items-center gap-1 font-display text-xs font-extrabold text-slate-900">
              <PawPrint className="h-3.5 w-3.5 text-[#e11d48]" />
              My Pets Summary
            </h2>
            <TierBadge value={activeUser.petValue} compact />
          </div>

          <div className="space-y-2 p-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-600">Pet Cash</span>
              <CashDisplay value={activeUser.petCash} className="font-bold text-emerald-700" />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-600">Total Assets</span>
              <CashDisplay value={assetStats.totalAssets} className="font-bold text-slate-900" />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-600">Current Owner</span>
              {owner ? (
                <button
                  type="button"
                  onClick={() => onViewProfile(owner.id)}
                  className="font-bold text-[#2563eb] hover:underline cursor-pointer"
                >
                  {owner.name.split(' ')[0]}
                </button>
              ) : (
                <span className="font-semibold text-emerald-700">Unowned</span>
              )}
            </div>

            <button
              type="button"
              onClick={() => onGoToTab('pets', 'buy-pets')}
              className="mt-2 block w-full rounded bg-emerald-600 py-1.5 text-center text-xs font-bold text-white hover:bg-emerald-700 cursor-pointer"
            >
              Play Pets →
            </button>
          </div>
        </section>
      </aside>
    </div>
  );
}
