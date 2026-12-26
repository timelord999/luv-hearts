import { useState } from 'react';
import { Eye, Gift, Heart, MessageCircle, Users } from 'lucide-react';
import type {
  LuvRecord,
  MatchRecord,
  ProfileVisit,
  SwipeChoice,
  UserProfile,
} from '../types';
import {
  formatRelativeTime,
  getMemberDistanceKm,
  isUserVisiblyOnline,
} from '../utils/storage';
import { Avatar } from './Avatar';

type ActivityTab = 'visitors' | 'likes' | 'matches';

interface ActivityViewsPageProps {
  initialTab?: ActivityTab;
  activeUser: UserProfile;
  users: UserProfile[];
  usersById: Record<string, UserProfile>;
  visits: ProfileVisit[];
  luvs: LuvRecord[];
  matches: MatchRecord[];
  swipes: Record<string, Record<string, SwipeChoice>>;
  onViewProfile: (userId: string) => void;
  onOpenChat: (userId: string) => void;
  onSwipeLikeBack: (userId: string) => void;
  onOpenSendLuv: (userId: string) => void;
}

export function ActivityViewsPage({
  initialTab = 'visitors',
  activeUser,
  users,
  usersById,
  visits,
  luvs,
  matches,
  swipes,
  onViewProfile,
  onOpenChat,
  onSwipeLikeBack,
  onOpenSendLuv,
}: ActivityViewsPageProps) {
  const [tab, setTab] = useState<ActivityTab>(initialTab);

  const recentVisitors = visits
    .filter((v) => v.targetId === activeUser.id && v.visitorId !== activeUser.id)
    .sort((a, b) => b.visitedAt - a.visitedAt);

  // Incoming likes from swipes OR Luv hearts received
  const likeSenderMap = new Map<string, { user: UserProfile; createdAt: number; source: string }>();
  for (const u of users) {
    if (u.id === activeUser.id) continue;
    if (swipes[u.id]?.[activeUser.id] === 'like') {
      likeSenderMap.set(u.id, {
        user: u,
        createdAt: u.lastActiveAt,
        source: 'Liked you in Discover',
      });
    }
  }
  for (const l of luvs) {
    if (l.receiverId !== activeUser.id || l.anonymous) continue;
    const sender = usersById[l.senderId];
    if (!sender) continue;
    const prev = likeSenderMap.get(sender.id);
    if (!prev || l.createdAt > prev.createdAt) {
      likeSenderMap.set(sender.id, {
        user: sender,
        createdAt: l.createdAt,
        source: l.note ? `Sent a heart: "${l.note}"` : 'Sent you a heart',
      });
    }
  }
  const likesReceived = Array.from(likeSenderMap.values()).sort(
    (a, b) => b.createdAt - a.createdAt
  );

  const mutualMatches = matches
    .filter((m) => m.userIds.includes(activeUser.id))
    .map((m) => {
      const otherId = m.userIds[0] === activeUser.id ? m.userIds[1] : m.userIds[0];
      return { match: m, user: usersById[otherId] };
    })
    .filter((item): item is { match: MatchRecord; user: UserProfile } => Boolean(item.user))
    .sort((a, b) => b.match.createdAt - a.match.createdAt);

  const tabs: { id: ActivityTab; label: string; count: number; icon: typeof Eye }[] = [
    { id: 'visitors', label: 'Recent Visitors', count: recentVisitors.length, icon: Eye },
    { id: 'likes', label: 'Likes Received', count: likesReceived.length, icon: Heart },
    { id: 'matches', label: 'Mutual Matches', count: mutualMatches.length, icon: Users },
  ];

  return (
    <section className="space-y-4">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
          Profile Views &amp; Activity
        </h1>
        <p className="text-sm text-slate-500">
          See who visited your profile, liked you, or matched with you.
        </p>
      </div>

      {/* Tabbed Controls */}
      <div className="flex flex-wrap items-center gap-1 rounded-xl border border-slate-200 bg-white p-1">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                active
                  ? 'bg-[#e11d48] text-white'
                  : 'text-slate-600 hover:bg-[#fff1f2] hover:text-[#e11d48]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{t.label}</span>
              <span className="tabular-nums opacity-85">({t.count})</span>
            </button>
          );
        })}
      </div>

      {/* Feed Content */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        {tab === 'visitors' && (
          recentVisitors.length === 0 ? (
            <p className="px-6 py-14 text-center text-sm text-slate-500">
              No profile visits yet. Switch accounts in the profile menu to test live visits.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentVisitors.map((visit) => {
                const visitor = usersById[visit.visitorId];
                if (!visitor) return null;
                return (
                  <div
                    key={visit.id}
                    className="flex flex-col gap-3 px-4 py-3.5 transition-colors hover:bg-[#fff1f2] sm:flex-row sm:items-center sm:justify-between"
                  >
                    <button
                      type="button"
                      onClick={() => onViewProfile(visitor.id)}
                      className="flex min-w-0 items-center gap-3 text-left cursor-pointer"
                    >
                      <Avatar
                        src={visitor.avatar}
                        name={visitor.name}
                        className="h-12 w-12 rounded-full"
                        online={isUserVisiblyOnline(visitor)}
                      />
                      <div className="min-w-0">
                        <p className="truncate font-display text-sm font-bold text-slate-900">
                          {visitor.name}, {visitor.age}
                        </p>
                        <p className="text-xs text-slate-500">
                          {visitor.city} · {getMemberDistanceKm(visitor, activeUser)} km · Visited {formatRelativeTime(visit.visitedAt)}
                        </p>
                      </div>
                    </button>
                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onViewProfile(visitor.id)}
                        className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        View Profile
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenChat(visitor.id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#e11d48] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#be123c] cursor-pointer"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        Message
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )
        )}

        {tab === 'likes' && (
          likesReceived.length === 0 ? (
            <p className="px-6 py-14 text-center text-sm text-slate-500">
              No incoming likes yet. Check back after browsing or discovering!
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {likesReceived.map(({ user, createdAt, source }) => {
                const alreadyLiked = swipes[activeUser.id]?.[user.id] === 'like';
                return (
                  <div
                    key={user.id}
                    className="flex flex-col gap-3 px-4 py-3.5 transition-colors hover:bg-[#fff1f2] sm:flex-row sm:items-center sm:justify-between"
                  >
                    <button
                      type="button"
                      onClick={() => onViewProfile(user.id)}
                      className="flex min-w-0 items-center gap-3 text-left cursor-pointer"
                    >
                      <Avatar
                        src={user.avatar}
                        name={user.name}
                        className="h-12 w-12 rounded-full"
                        online={isUserVisiblyOnline(user)}
                      />
                      <div className="min-w-0">
                        <p className="truncate font-display text-sm font-bold text-slate-900">
                          {user.name}, {user.age}
                        </p>
                        <p className="truncate text-xs text-slate-500">
                          {source} · {formatRelativeTime(createdAt)}
                        </p>
                      </div>
                    </button>
                    <div className="flex shrink-0 items-center gap-2">
                      {!alreadyLiked ? (
                        <button
                          type="button"
                          onClick={() => onSwipeLikeBack(user.id)}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#e11d48] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#be123c] cursor-pointer"
                        >
                          <Heart className="h-3.5 w-3.5" />
                          Like Back
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onOpenChat(user.id)}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#e11d48] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#be123c] cursor-pointer"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          Message
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onOpenSendLuv(user.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        <Gift className="h-3.5 w-3.5" />
                        Send Gift
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )
        )}

        {tab === 'matches' && (
          mutualMatches.length === 0 ? (
            <p className="px-6 py-14 text-center text-sm text-slate-500">
              No mutual matches yet. Tap Yes in Discover to match!
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {mutualMatches.map(({ match, user }) => (
                <div
                  key={match.id}
                  className="flex flex-col gap-3 px-4 py-3.5 transition-colors hover:bg-[#fff1f2] sm:flex-row sm:items-center sm:justify-between"
                >
                  <button
                    type="button"
                    onClick={() => onViewProfile(user.id)}
                    className="flex min-w-0 items-center gap-3 text-left cursor-pointer"
                  >
                    <Avatar
                      src={user.avatar}
                      name={user.name}
                      className="h-12 w-12 rounded-full"
                      online={isUserVisiblyOnline(user)}
                    />
                    <div className="min-w-0">
                      <p className="truncate font-display text-sm font-bold text-slate-900">
                        {user.name}, {user.age}
                      </p>
                      <p className="text-xs text-slate-500">
                        Matched {formatRelativeTime(match.createdAt)} · {user.city}
                      </p>
                    </div>
                  </button>
                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onViewProfile(user.id)}
                      className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      View Profile
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenChat(user.id)}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#e11d48] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#be123c] cursor-pointer"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      Message
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )
        )}
      </div>
    </section>
  );
}
