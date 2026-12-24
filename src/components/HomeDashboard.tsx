import { useMemo, useState, type FormEvent } from 'react';
import {
  Camera,
  Edit3,
  Heart,
  MessageSquare,
  Palette,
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
  computeRankedPlayers,
  getCountryMeta,
  TOP_RANK_LIMIT,
} from '../utils/leaderboards';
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
  pet: 'Hearts',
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

  const assetStats = useMemo(
    () => getUserAssetStats(activeUser, appState.users),
    [activeUser, appState.users]
  );
  const activeCountry = getCountryMeta(activeUser.countryCode);
  const owner = activeUser.ownerId ? usersById[activeUser.ownerId] : null;
  const freeLuvRemaining = getDailyLuvRemaining(activeUser);

  const rankedPlayers = useMemo(
    () => computeRankedPlayers(appState.users),
    [appState.users]
  );
  const activeRanking = useMemo(
    () => rankedPlayers.find((r) => r.userId === activeUser.id) ?? null,
    [rankedPlayers, activeUser.id]
  );
  const top3Country = useMemo(() => {
    const code = (activeUser.countryCode || 'GB').toUpperCase();
    const eligible = rankedPlayers
      .filter((r) => r.countryCode === code && r.isValueEligible)
      .sort((a, b) => (a.countryValueRank ?? 999999) - (b.countryValueRank ?? 999999))
      .slice(0, 3);
    if (eligible.length > 0) return eligible;
    return rankedPlayers.slice(0, 3);
  }, [rankedPlayers, activeUser.countryCode]);

  const myVisits = visits
    .filter((v) => v.targetId === activeUser.id && v.visitorId !== activeUser.id)
    .sort((a, b) => b.visitedAt - a.visitedAt);

  const acceptedFriendsCount = friendRequests.filter(
    (fr) =>
      fr.status === 'accepted' &&
      (fr.fromUserId === activeUser.id || fr.toUserId === activeUser.id)
  ).length;

  const mutualMatches = useMemo(() => {
    const seen = new Set<string>();
    const list: UserProfile[] = [];
    for (const m of appState.matches) {
      if (!m.userIds.includes(activeUser.id)) continue;
      const otherId = m.userIds[0] === activeUser.id ? m.userIds[1] : m.userIds[0];
      if (seen.has(otherId)) continue;
      const u = usersById[otherId];
      if (!u) continue;
      seen.add(otherId);
      list.push(u);
    }
    return list;
  }, [appState.matches, activeUser.id, usersById]);

  const meetDeck = users.filter(
    (u) => u.id !== activeUser.id && !userSwipes[u.id]
  );
  const currentMeetCard = meetDeck[0] ?? null;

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

  const onlinePeople = users.filter(
    (u) => u.id !== activeUser.id && isUserVisiblyOnline(u)
  );
  const onlineGrid = (
    onlinePeople.length > 0 ? onlinePeople : users.filter((u) => u.id !== activeUser.id)
  ).slice(0, 8);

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
    <div className="grid grid-cols-1 gap-3 lg:grid-cols-[215px_minmax(0,1fr)_235px] items-start text-[12px] text-[#333333]">
      {/* LEFT SIDEBAR: PROFILE, STATS & ONLINE FRIENDS */}
      <aside className="space-y-3">
        <section className="overflow-hidden rounded-[3px] border border-[#d4d4d4] bg-white">
          <div className="border-b border-[#d4d4d4] bg-gradient-to-b from-[#f9f9f9] to-[#ececec] px-2.5 py-1.5 font-bold text-[#222222] truncate">
            Welcome, {activeUser.name.split(' ')[0]}
          </div>

          <div className="p-2.5">
            <div className="mb-2.5 flex gap-2.5">
              <button
                type="button"
                onClick={() => onViewProfile(activeUser.id)}
                className="shrink-0 cursor-pointer"
              >
                <Avatar
                  src={activeUser.avatar}
                  name={activeUser.name}
                  className="h-16 w-16 rounded-none border border-[#bbbbbb] bg-[#dddddd]"
                  online={isUserVisiblyOnline(activeUser)}
                  showGifBadge
                />
              </button>
              <div className="min-w-0 leading-relaxed">
                <button
                  type="button"
                  onClick={() => onViewProfile(activeUser.id)}
                  className="block max-w-full truncate text-left font-bold text-[#0066cc] hover:underline cursor-pointer"
                >
                  {activeUser.name}
                </button>
                <button
                  type="button"
                  onClick={() => onGoToTab('profile', 'edit')}
                  className="block text-[11px] text-[#0066cc] hover:underline cursor-pointer"
                >
                  Edit Profile
                </button>
                <button
                  type="button"
                  onClick={() => onGoToTab('profile', 'gallery')}
                  className="block text-[11px] text-[#0066cc] hover:underline cursor-pointer"
                >
                  Add Photos ({activeUser.gallery.length})
                </button>
              </div>
            </div>

            <div className="divide-y divide-dotted divide-[#e0e0e0]">
              <div className="flex items-center justify-between py-1.5">
                <span className="text-[#555555]">Profile Views:</span>
                <button
                  type="button"
                  onClick={() => onGoToTab('home', 'viewed')}
                  className="font-bold text-[#0066cc] hover:underline tabular-nums cursor-pointer"
                >
                  {myVisits.length}
                </button>
              </div>
              <div className="flex items-center justify-between py-1.5">
                <span className="text-[#555555]">Friends:</span>
                <button
                  type="button"
                  onClick={() => onGoToTab('home', 'requests')}
                  className="font-bold text-[#0066cc] hover:underline tabular-nums cursor-pointer"
                >
                  {acceptedFriendsCount}
                </button>
              </div>
              <div className="flex items-center justify-between py-1.5">
                <span className="text-[#555555]">Mutual Matches:</span>
                <button
                  type="button"
                  onClick={() => onGoToTab('meet', 'play')}
                  className="font-bold text-[#0066cc] hover:underline tabular-nums cursor-pointer"
                >
                  {mutualMatches.length}
                </button>
              </div>
              <div className="flex items-center justify-between py-1.5">
                <span className="text-[#555555]">Total Luvs:</span>
                <button
                  type="button"
                  onClick={() => onGoToTab('home', 'luvs')}
                  className="font-bold text-[#d62d66] hover:underline tabular-nums cursor-pointer"
                >
                  💖 {getUserLuvCount(activeUser.id)}
                </button>
              </div>
              <div className="flex items-center justify-between py-1.5">
                <span className="text-[#555555]">Heart Rank:</span>
                <strong className="text-[#111111] tabular-nums">
                  {activeRanking?.countryValueRank
                    ? `#${activeRanking.countryValueRank.toLocaleString()} `
                    : activeRanking?.globalValueRank && activeRanking.globalValueRank <= TOP_RANK_LIMIT
                    ? `#${activeRanking.globalValueRank.toLocaleString()} `
                    : 'Unranked '}
                  <span aria-hidden="true">{activeCountry.flag}</span>
                </strong>
              </div>
            </div>
          </div>
        </section>

        {/* Online Friends (4-col square thumbnail grid) */}
        <section className="overflow-hidden rounded-[3px] border border-[#d4d4d4] bg-white">
          <div className="flex items-center justify-between border-b border-[#d4d4d4] bg-gradient-to-b from-[#f9f9f9] to-[#ececec] px-2.5 py-1.5 font-bold text-[#222222]">
            <span>Online Now ({onlinePeople.length || onlineGrid.length})</span>
            <button
              type="button"
              onClick={() => onGoToTab('browse', 'online')}
              className="text-[10px] font-normal text-[#0066cc] hover:underline cursor-pointer"
            >
              All »
            </button>
          </div>
          <div className="grid grid-cols-4 gap-1 p-2">
            {onlineGrid.map((member) => (
              <button
                key={member.id}
                type="button"
                onClick={() => onViewProfile(member.id)}
                title={`${member.name} (${member.city})`}
                className="group relative aspect-square overflow-hidden border border-[#cccccc] bg-[#eeeeee] hover:border-[#ff4d88] cursor-pointer"
              >
                <Avatar
                  src={member.avatar}
                  name={member.name}
                  className="h-full w-full rounded-none"
                  imgClassName="object-cover object-top"
                />
                {isUserVisiblyOnline(member) && (
                  <span className="absolute bottom-0.5 right-0.5 h-2 w-2 rounded-full border border-white bg-[#2ecc71]" />
                )}
              </button>
            ))}
          </div>
        </section>

        {/* Quick Links */}
        <section className="overflow-hidden rounded-[3px] border border-[#d4d4d4] bg-white">
          <div className="border-b border-[#d4d4d4] bg-gradient-to-b from-[#f9f9f9] to-[#ececec] px-2.5 py-1.5 font-bold text-[#222222]">
            Quick Links
          </div>
          <nav className="divide-y divide-[#eeeeee] text-[11px]">
            <button
              type="button"
              onClick={() => onGoToTab('profile', 'gallery')}
              className="flex w-full items-center gap-2 px-2.5 py-1.5 text-left text-[#0066cc] hover:bg-[#fafafa] hover:underline cursor-pointer"
            >
              <Camera className="h-3.5 w-3.5 text-[#555555]" />
              My Photos ({activeUser.gallery.length})
            </button>
            <button
              type="button"
              onClick={() => onGoToTab('profile', 'edit')}
              className="flex w-full items-center gap-2 px-2.5 py-1.5 text-left text-[#0066cc] hover:bg-[#fafafa] hover:underline cursor-pointer"
            >
              <Edit3 className="h-3.5 w-3.5 text-[#555555]" />
              Edit Profile
            </button>
            <button
              type="button"
              onClick={() => onGoToTab('profile', 'skin')}
              className="flex w-full items-center gap-2 px-2.5 py-1.5 text-left text-[#0066cc] hover:bg-[#fafafa] hover:underline cursor-pointer"
            >
              <Palette className="h-3.5 w-3.5 text-[#d62d66]" />
              Customize Profile Skin
            </button>
            <button
              type="button"
              onClick={() => onGoToTab('luv', 'received')}
              className="flex w-full items-center justify-between px-2.5 py-1.5 text-left font-bold text-[#d62d66] hover:bg-[#fff8fb] cursor-pointer"
            >
              <span>💖 Daily Free Luvs</span>
              <span className="tabular-nums">
                {freeLuvRemaining}/{DAILY_FREE_LUV_LIMIT}
              </span>
            </button>
          </nav>
        </section>
      </aside>

      {/* CENTER DYNAMIC COLUMN: SHARE UPDATE, MEET ME STRIP & NEWS FEED */}
      <div className="min-w-0 space-y-3">
        {latestMatchUser && (
          <div
            role="alert"
            className="animate-match-banner flex flex-wrap items-center justify-between gap-2 rounded-[3px] border border-[#e11d48] bg-gradient-to-r from-[#e11d48] to-[#fb7185] px-3 py-2 text-white"
          >
            <div className="flex items-center gap-2">
              <div className="flex -space-x-1.5">
                <Avatar src={activeUser.avatar} name={activeUser.name} className="h-8 w-8 rounded-full ring-2 ring-white" />
                <Avatar src={latestMatchUser.avatar} name={latestMatchUser.name} className="h-8 w-8 rounded-full ring-2 ring-white" />
              </div>
              <div>
                <p className="font-bold text-[12px] leading-tight">
                  💖 It&apos;s a Mutual Match!
                </p>
                <p className="text-[11px] text-white/95">
                  You &amp; {latestMatchUser.name} both said Yes!
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onOpenChat(latestMatchUser.id)}
                className="rounded-[2px] border border-white/60 bg-white px-2.5 py-1 text-[11px] font-bold text-[#e11d48] hover:bg-rose-50 cursor-pointer"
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

        {/* Quick Meet Me Strip (Tagged Yes / Maybe / No) */}
        <section className="overflow-hidden rounded-[3px] border border-[#d4d4d4] bg-white">
          <div className="flex items-center justify-between border-b border-[#d4d4d4] bg-gradient-to-b from-[#f9f9f9] to-[#ececec] px-2.5 py-1.5">
            <span className="font-bold text-[#222222]">Meet Me - Do You Want to Meet?</span>
            <button
              type="button"
              onClick={() => onGoToTab('meet', 'play')}
              className="text-[11px] font-normal text-[#0066cc] hover:underline cursor-pointer"
            >
              Play Full Meet Me »
            </button>
          </div>

          {currentMeetCard ? (
            <div className="flex flex-col gap-3 p-2.5 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={() => onViewProfile(currentMeetCard.id)}
                className="shrink-0 overflow-hidden border border-[#cccccc] cursor-pointer"
              >
                <Avatar
                  src={currentMeetCard.avatar}
                  name={currentMeetCard.name}
                  className="h-24 w-24 rounded-none"
                  online={isUserVisiblyOnline(currentMeetCard)}
                />
              </button>

              <div className="min-w-0 flex-1 space-y-2">
                <div>
                  <p className="text-[13px] font-bold text-[#222222]">
                    Want to meet{' '}
                    <button
                      type="button"
                      onClick={() => onViewProfile(currentMeetCard.id)}
                      className="text-[#0066cc] hover:underline cursor-pointer"
                    >
                      {currentMeetCard.name}
                    </button>
                    ?
                  </p>
                  <p className="text-[11px] text-[#666666]">
                    {currentMeetCard.age} • {currentMeetCard.city}{' '}
                    <span aria-hidden="true">
                      {getCountryMeta(currentMeetCard.countryCode).flag}
                    </span>{' '}
                    • Heart Value:{' '}
                    <CashDisplay
                      value={currentMeetCard.petValue}
                      className="font-bold text-[#2a8a00]"
                    />
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onSwipe(currentMeetCard.id, 'like')}
                    className="rounded-[3px] border border-[#398439] bg-gradient-to-b from-[#5cb85c] to-[#449d44] px-5 py-1 text-[12px] font-bold text-white hover:from-[#449d44] hover:to-[#398439] cursor-pointer"
                  >
                    Yes
                  </button>
                  <button
                    type="button"
                    onClick={() => onSwipe(currentMeetCard.id, 'maybe')}
                    className="rounded-[3px] border border-[#d58512] bg-gradient-to-b from-[#f0ad4e] to-[#ec971f] px-4 py-1 text-[12px] font-bold text-white hover:from-[#ec971f] hover:to-[#d58512] cursor-pointer"
                  >
                    Maybe
                  </button>
                  <button
                    type="button"
                    onClick={() => onSwipe(currentMeetCard.id, 'pass')}
                    className="rounded-[3px] border border-[#bbbbbb] bg-gradient-to-b from-white to-[#e6e6e6] px-5 py-1 text-[12px] font-bold text-[#444444] hover:bg-[#e0e0e0] cursor-pointer"
                  >
                    No
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenSendLuv(currentMeetCard.id)}
                    className="ml-auto rounded-[2px] border border-[#f5c6df] bg-[#fdf2f8] px-2.5 py-1 text-[11px] font-bold text-[#d62d66] hover:bg-rose-100 cursor-pointer"
                  >
                    💖 Send Luv
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="px-3 py-4 text-center text-[11px] text-[#666666]">
              You voted on everyone!{' '}
              <button
                type="button"
                onClick={() => onGoToTab('meet', 'play')}
                className="font-bold text-[#0066cc] hover:underline cursor-pointer"
              >
                Open Meet Me to reshuffle
              </button>
            </div>
          )}
        </section>

        {/* Share an Update + Friend Activity Feed (Unified Tagged Box) */}
        <section className="overflow-hidden rounded-[3px] border border-[#d4d4d4] bg-white">
          <div className="border-b border-[#d4d4d4] bg-gradient-to-b from-[#f9f9f9] to-[#ececec] px-2.5 py-1.5 font-bold text-[#222222]">
            Share an Update
          </div>
          <form
            onSubmit={handleStatusSubmit}
            className="border-b border-[#dddddd] bg-[#f9f9f9] p-2.5"
          >
            <textarea
              value={statusDraft}
              onChange={(e) => setStatusDraft(e.target.value)}
              placeholder="What's on your mind?"
              rows={2}
              className="mb-1.5 w-full resize-none rounded-[2px] border border-[#bbbbbb] bg-white p-1.5 text-[12px] text-[#333333] focus:border-[#ff4d88] focus:outline-none"
            />
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-[#777777]">
                Visible to Friends &amp; Followers
              </span>
              <button
                type="submit"
                disabled={!statusDraft.trim()}
                className={`rounded-[2px] border px-4 py-1 text-[11px] font-bold ${
                  statusDraft.trim()
                    ? 'border-[#cc6600] bg-gradient-to-b from-[#ff9900] to-[#e67300] text-white hover:from-[#e67300] hover:to-[#cc6600] cursor-pointer'
                    : 'border-[#cccccc] bg-[#e6e6e6] text-[#999999] cursor-not-allowed'
                }`}
              >
                Share
              </button>
            </div>
          </form>

          <div className="flex items-center justify-between border-b border-[#d4d4d4] bg-gradient-to-b from-[#f9f9f9] to-[#ececec] px-2.5 py-1.5">
            <span className="font-bold text-[#222222]">Friend Activity Feed</span>
            <span className="text-[11px] font-normal text-[#666666]">
              {sortedPosts.length} recent updates
            </span>
          </div>

          <div className="divide-y divide-[#eeeeee]">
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
                  className={`flex gap-2.5 p-2.5 ${
                    post.category === 'flirt' || post.category === 'luv' || post.category === 'badge'
                      ? 'bg-[#fff8fb]'
                      : ''
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onViewProfile(author.id)}
                    className="shrink-0 self-start cursor-pointer"
                  >
                    <Avatar
                      src={author.avatar}
                      name={author.name}
                      className="h-12 w-12 rounded-none border border-[#cccccc] bg-[#eeeeee]"
                      online={isUserVisiblyOnline(author)}
                    />
                  </button>

                  <div className="min-w-0 flex-1">
                    <p className="text-[12px] text-[#555555]">
                      <button
                        type="button"
                        onClick={() => onViewProfile(author.id)}
                        className="font-bold text-[#0066cc] hover:underline cursor-pointer"
                      >
                        {author.name}
                      </button>{' '}
                      <span className="text-[11px] text-[#777777]">
                        · {author.city}
                      </span>
                      {catLabel && (
                        <span className="ml-1.5 rounded-[2px] border border-[#f5c6df] bg-[#fdf2f8] px-1 py-0.5 text-[10px] font-bold text-[#d62d66]">
                          {catLabel}
                        </span>
                      )}
                    </p>

                    <p className="mt-1 text-[12px] leading-snug text-[#333333]">
                      {post.content}
                    </p>

                    {post.image && (
                      <img
                        src={post.image}
                        alt={`Update from ${author.name}`}
                        className="mt-1.5 max-h-60 w-auto max-w-full border border-[#cccccc] object-cover"
                      />
                    )}

                    {/* Classic Tagged Inline Action Row */}
                    <div className="mt-1.5 flex flex-wrap items-center gap-3 text-[11px] text-[#666666]">
                      <span>{formatRelativeTime(post.createdAt)}</span>
                      <button
                        type="button"
                        onClick={() => onToggleLike(post.id)}
                        className={`inline-flex items-center gap-1 hover:underline cursor-pointer ${
                          liked ? 'font-bold text-[#d62d66]' : 'text-[#0066cc]'
                        }`}
                      >
                        <Heart className={`h-3 w-3 ${liked ? 'fill-[#d62d66]' : ''}`} />
                        {liked ? 'Luv’d' : 'Luv'} ({post.likes.length})
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setOpenCommentPostIds((prev) => ({
                            ...prev,
                            [post.id]: !prev[post.id],
                          }))
                        }
                        className="inline-flex items-center gap-1 text-[#0066cc] hover:underline cursor-pointer"
                      >
                        <MessageSquare className="h-3 w-3" />
                        Comment{comments.length > 0 ? ` (${comments.length})` : ''}
                      </button>
                      {author.id !== activeUser.id && (
                        <button
                          type="button"
                          onClick={() => onViewProfile(author.id)}
                          className="font-bold text-[#e67300] hover:underline cursor-pointer"
                        >
                          Buy Heart (<CashDisplay value={author.petValue} />)
                        </button>
                      )}
                    </div>

                    {/* Inline Comments Thread */}
                    {commentsExpanded && (
                      <div className="mt-2 space-y-1.5 rounded-[2px] border border-[#e6e6e6] bg-[#f9f9f9] p-2">
                        {comments.map((c) => {
                          const cAuthor = usersById[c.authorId];
                          if (!cAuthor) return null;
                          return (
                            <div key={c.id} className="flex items-start gap-2 text-[11px]">
                              <button
                                type="button"
                                onClick={() => onViewProfile(cAuthor.id)}
                                className="shrink-0 cursor-pointer"
                              >
                                <Avatar
                                  src={cAuthor.avatar}
                                  name={cAuthor.name}
                                  className="h-6 w-6 rounded-none border border-[#cccccc]"
                                />
                              </button>
                              <div className="min-w-0 flex-1">
                                <p className="leading-snug text-[#333333]">
                                  <button
                                    type="button"
                                    onClick={() => onViewProfile(cAuthor.id)}
                                    className="font-bold text-[#0066cc] hover:underline cursor-pointer"
                                  >
                                    {cAuthor.name.split(' ')[0]}
                                  </button>{' '}
                                  {c.text}
                                </p>
                                <span className="text-[10px] text-[#888888]">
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
                              className="min-w-0 flex-1 rounded-[2px] border border-[#bbbbbb] bg-white px-2 py-1 text-[11px] text-[#333333] focus:border-[#ff4d88] focus:outline-none"
                            />
                            <button
                              type="submit"
                              className="shrink-0 rounded-[2px] border border-[#bbbbbb] bg-gradient-to-b from-white to-[#e6e6e6] px-2.5 py-1 text-[11px] font-bold text-[#333333] hover:bg-[#e0e0e0] cursor-pointer"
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

      {/* RIGHT SIDEBAR: MATCHES, VIEWERS, COUNTRY TOP 3 & PETS SUMMARY */}
      <aside className="space-y-3">
        {/* New Meet Me Matches */}
        <section className="overflow-hidden rounded-[3px] border border-[#d4d4d4] bg-white">
          <div className="border-b border-[#d4d4d4] bg-gradient-to-b from-[#f9f9f9] to-[#ececec] px-2.5 py-1.5 font-bold text-[#222222]">
            New Meet Me Matches
          </div>
          <div className="p-2.5">
            {mutualMatches.length === 0 ? (
              <p className="py-2 text-center text-[11px] text-[#777777]">
                Vote Yes in Meet Me to unlock matches!
              </p>
            ) : (
              <div className="divide-y divide-[#eeeeee]">
                {mutualMatches.slice(0, 3).map((match) => (
                  <div key={match.id} className="flex items-center gap-2 py-1.5 first:pt-0 last:pb-0 text-[11px]">
                    <button
                      type="button"
                      onClick={() => onViewProfile(match.id)}
                      className="shrink-0 cursor-pointer"
                    >
                      <Avatar
                        src={match.avatar}
                        name={match.name}
                        className="h-9 w-9 rounded-none border border-[#cccccc]"
                      />
                    </button>
                    <div className="min-w-0 leading-snug">
                      <p className="truncate">
                        <button
                          type="button"
                          onClick={() => onViewProfile(match.id)}
                          className="font-bold text-[#0066cc] hover:underline cursor-pointer"
                        >
                          {match.name}
                        </button>{' '}
                        matched!
                      </p>
                      <button
                        type="button"
                        onClick={() => onOpenChat(match.id)}
                        className="text-[#0066cc] hover:underline cursor-pointer"
                      >
                        Send Message »
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Country Top 3 Hearts */}
        <section className="overflow-hidden rounded-[3px] border border-[#d4d4d4] bg-white">
          <div className="border-b border-[#d4d4d4] bg-gradient-to-b from-[#f9f9f9] to-[#ececec] px-2.5 py-1.5 font-bold text-[#222222]">
            <span aria-hidden="true">{activeCountry.flag}</span> {activeCountry.name} Top 3 Hearts
          </div>
          <div className="p-2.5 text-[11px] leading-7">
            {top3Country.map((entry, idx) => (
              <div key={entry.userId} className="flex items-center justify-between gap-2">
                <span className="truncate">
                  <strong className="mr-1">#{idx + 1}</strong>
                  <button
                    type="button"
                    onClick={() => onViewProfile(entry.userId)}
                    className="font-bold text-[#0066cc] hover:underline cursor-pointer"
                  >
                    {entry.username}
                  </button>
                </span>
                <CashDisplay
                  value={entry.playerValue}
                  className="shrink-0 font-bold text-[#2a8a00]"
                />
              </div>
            ))}
            <div className="mt-1.5 border-t border-[#eeeeee] pt-1.5 text-right">
              <button
                type="button"
                onClick={() => onGoToTab('pets', 'leaderboards')}
                className="font-bold text-[#0066cc] hover:underline cursor-pointer"
              >
                View Top 10,000 »
              </button>
            </div>
          </div>
        </section>

        {/* Who Viewed Me (3x2 grid) */}
        <section className="overflow-hidden rounded-[3px] border border-[#d4d4d4] bg-white">
          <div className="flex items-center justify-between border-b border-[#d4d4d4] bg-gradient-to-b from-[#f9f9f9] to-[#ececec] px-2.5 py-1.5 font-bold text-[#222222]">
            <span>Who Viewed Me</span>
            <span className="text-[11px] font-normal text-[#666666] tabular-nums">
              {myVisits.length}
            </span>
          </div>
          <div className="p-2.5">
            {viewerThumbnails.length === 0 ? (
              <p className="py-3 text-center text-[11px] text-[#777777]">
                No visitors yet.
              </p>
            ) : (
              <div className="grid grid-cols-3 gap-1.5">
                {viewerThumbnails.map(({ visit, user }) => (
                  <button
                    key={visit.id}
                    type="button"
                    onClick={() => onViewProfile(user.id)}
                    className="group text-center cursor-pointer"
                    title={`${user.name} (${formatRelativeTime(visit.visitedAt)})`}
                  >
                    <div className="overflow-hidden border border-[#cccccc]">
                      <Avatar
                        src={user.avatar}
                        name={user.name}
                        className="aspect-square w-full rounded-none"
                        online={isUserVisiblyOnline(user)}
                        imgClassName="object-cover object-top"
                      />
                    </div>
                    <p className="mt-0.5 truncate text-[10px] text-[#0066cc] group-hover:underline">
                      {user.name.split(' ')[0]}
                    </p>
                  </button>
                ))}
              </div>
            )}
            <button
              type="button"
              onClick={() => onGoToTab('home', 'viewed')}
              className="mt-2 block w-full border-t border-[#eeeeee] pt-1.5 text-right text-[11px] font-bold text-[#0066cc] hover:underline cursor-pointer"
            >
              See all {myVisits.length} viewers »
            </button>
          </div>
        </section>

        {/* My Hearts Summary */}
        <section className="overflow-hidden rounded-[3px] border border-[#d4d4d4] bg-white">
          <div className="flex items-center justify-between border-b border-[#d4d4d4] bg-gradient-to-b from-[#f9f9f9] to-[#ececec] px-2.5 py-1.5 font-bold text-[#222222]">
            <span>My Hearts Summary</span>
            <TierBadge value={activeUser.petValue} compact />
          </div>
          <div className="p-2.5 divide-y divide-dotted divide-[#e0e0e0]">
            <div className="flex items-center justify-between py-1">
              <span className="text-[#555555]">Cash:</span>
              <CashDisplay value={activeUser.petCash} className="font-bold text-[#2a8a00]" />
            </div>
            <div className="flex items-center justify-between py-1">
              <span className="text-[#555555]">Total Assets:</span>
              <CashDisplay value={assetStats.totalAssets} className="font-bold text-[#111111]" />
            </div>
            <div className="flex items-center justify-between py-1">
              <span className="text-[#555555]">Owner:</span>
              {owner ? (
                <button
                  type="button"
                  onClick={() => onViewProfile(owner.id)}
                  className="font-bold text-[#0066cc] hover:underline cursor-pointer"
                >
                  {owner.name.split(' ')[0]}
                </button>
              ) : (
                <span className="font-bold text-[#2a8a00]">Free Agent</span>
              )}
            </div>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => onGoToTab('pets', 'buy-pets')}
                className="w-full rounded-[2px] border border-[#cc6600] bg-gradient-to-b from-[#ff9900] to-[#e67300] py-1 text-[11px] font-bold text-white hover:from-[#e67300] hover:to-[#cc6600] cursor-pointer"
              >
                Play Hearts Game »
              </button>
            </div>
          </div>
        </section>
      </aside>
    </div>
  );
}
