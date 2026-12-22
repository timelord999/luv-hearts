import { useMemo, useState } from 'react';
import { Crown, Heart, RotateCcw, Send } from 'lucide-react';
import { DAILY_FREE_LUV_LIMIT, LUV_ICON_OPTIONS } from '../data/seedData';
import type { LuvRecord, LuvSubTab, UserProfile } from '../types';
import {
  formatRelativeTime,
  getDailyLuvRemaining,
  getTodayKey,
  isUserVisiblyOnline,
} from '../utils/storage';
import { Avatar } from './Avatar';
import { TierBadge } from './TierBadge';

interface LuvPageProps {
  activeSubTab: LuvSubTab;
  onChangeSubTab: (sub: LuvSubTab) => void;
  luvs: LuvRecord[];
  visibleUsers: UserProfile[];
  usersById: Record<string, UserProfile>;
  activeUser: UserProfile;
  onOpenSendLuv: (userId: string) => void;
  onViewProfile: (userId: string) => void;
  onResetDailyLuvs: () => void;
}

export function LuvPage({
  activeSubTab,
  onChangeSubTab,
  luvs,
  visibleUsers,
  usersById,
  activeUser,
  onOpenSendLuv,
  onViewProfile,
  onResetDailyLuvs,
}: LuvPageProps) {
  const [sentScope, setSentScope] = useState<'all' | 'today'>('all');
  const todayKey = getTodayKey();
  const freeRemaining = getDailyLuvRemaining(activeUser);

  const iconById = useMemo(() => {
    const map: Record<string, (typeof LUV_ICON_OPTIONS)[number]> = {};
    for (const opt of LUV_ICON_OPTIONS) {
      map[opt.id] = opt;
    }
    return map;
  }, []);

  const receivedLuvs = useMemo(
    () =>
      luvs
        .filter((l) => l.receiverId === activeUser.id)
        .sort((a, b) => b.createdAt - a.createdAt),
    [luvs, activeUser.id]
  );

  const sentAllLuvs = useMemo(
    () =>
      luvs
        .filter((l) => l.senderId === activeUser.id)
        .sort((a, b) => b.createdAt - a.createdAt),
    [luvs, activeUser.id]
  );

  const sentTodayLuvs = useMemo(
    () => sentAllLuvs.filter((l) => l.dateKey === todayKey),
    [sentAllLuvs, todayKey]
  );

  const displayedSent = sentScope === 'today' ? sentTodayLuvs : sentAllLuvs;

  const leaderboard = useMemo(() => {
    return visibleUsers
      .map((user) => {
        const allCount = luvs.filter((l) => l.receiverId === user.id).length;
        const todayCount = luvs.filter(
          (l) => l.receiverId === user.id && l.dateKey === todayKey
        ).length;
        return {
          user,
          totalLuvs: Math.max(allCount, user.luvReceived ?? 0),
          todayLuvs: todayCount,
        };
      })
      .sort((a, b) => {
        if (b.totalLuvs !== a.totalLuvs) return b.totalLuvs - a.totalLuvs;
        return b.todayLuvs - a.todayLuvs;
      });
  }, [visibleUsers, luvs, todayKey]);

  const activeUserTotalLuvs = Math.max(
    receivedLuvs.length,
    activeUser.luvReceived ?? 0
  );

  return (
    <section className="space-y-5">
      {/* Top Luv Allowance Summary Header */}
      <div className="flex flex-col gap-4 rounded-xl border border-rose-200 bg-gradient-to-r from-rose-50 via-white to-pink-50 p-5 shadow-xs md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-900">
            💖 Luv Center
          </h1>
          <p className="mt-0.5 text-xs text-slate-600">
            Send up to {DAILY_FREE_LUV_LIMIT} free Luvs every day (resets automatically at midnight). Extra Luvs cost 5 Gold.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="rounded-lg border border-rose-200 bg-white px-3.5 py-2 shadow-2xs">
            <p className="text-[10px] font-semibold text-rose-600">Daily Free Luvs</p>
            <p className="font-display text-base font-extrabold text-[#e11d48] tabular-nums">
              💖 {freeRemaining} / {DAILY_FREE_LUV_LIMIT} Left
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 shadow-2xs">
            <p className="text-[10px] font-semibold text-slate-500">Total Luv Received</p>
            <p className="font-display text-base font-extrabold text-slate-900 tabular-nums">
              💖 {activeUserTotalLuvs}
            </p>
          </div>
          <button
            type="button"
            onClick={onResetDailyLuvs}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5 text-[#2563eb]" />
            Reset Daily Luvs (Demo)
          </button>
        </div>
      </div>

      {/* 1. LUV RECEIVED */}
      {activeSubTab === 'received' && (
        <div className="space-y-4">
          {receivedLuvs.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white px-6 py-14 text-center shadow-xs">
              <Heart className="mx-auto h-9 w-9 text-rose-200" />
              <h2 className="mt-3 font-display text-lg font-bold text-slate-900">
                No Luv received yet
              </h2>
              <p className="mx-auto mt-1 max-w-sm text-xs text-slate-500">
                Send Luv to friends in Browse or switch accounts to see incoming Luv cards here!
              </p>
            </div>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {receivedLuvs.map((luv) => {
                const icon = iconById[luv.iconId] ?? LUV_ICON_OPTIONS[0];
                const sender = usersById[luv.senderId];
                const isAnon = luv.anonymous;

                return (
                  <article
                    key={luv.id}
                    className={`flex flex-col justify-between gap-3 rounded-xl border p-4 shadow-xs ${icon.bgClass} ${icon.borderClass}`}
                  >
                    <div className="flex items-start gap-3">
                      <span
                        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white text-2xl shadow-2xs"
                        aria-hidden="true"
                      >
                        {icon.emoji}
                      </span>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className={`text-[11px] font-extrabold ${icon.textClass}`}>
                            {icon.label}
                          </span>
                          <span className="text-[11px] text-slate-500 tabular-nums">
                            {formatRelativeTime(luv.createdAt)}
                          </span>
                        </div>

                        {isAnon || !sender ? (
                          <p className="mt-1 font-display text-base font-bold text-slate-900">
                            Secret Admirer 🎭
                          </p>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onViewProfile(sender.id)}
                            className="mt-1 inline-flex items-center gap-2 text-left cursor-pointer group"
                          >
                            <Avatar
                              src={sender.avatar}
                              name={sender.name}
                              className="h-6 w-6 rounded-full"
                              online={isUserVisiblyOnline(sender)}
                            />
                            <span className="font-display text-sm font-bold text-slate-900 group-hover:text-[#e11d48]">
                              {sender.name}
                            </span>
                            <span className="text-xs text-slate-500">· {sender.city}</span>
                          </button>
                        )}

                        {luv.note && (
                          <p className="mt-2 rounded-lg bg-white/80 px-3 py-1.5 text-xs italic text-slate-700">
                            &ldquo;{luv.note}&rdquo;
                          </p>
                        )}
                      </div>
                    </div>

                    {!isAnon && sender && (
                      <div className="flex justify-end border-t border-black/5 pt-2.5">
                        <button
                          type="button"
                          onClick={() => onOpenSendLuv(sender.id)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#e11d48] px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-700 cursor-pointer"
                        >
                          <span>💖</span>
                          Send Luv Back
                        </button>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 2. LUV SENT */}
      {activeSubTab === 'sent' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs text-slate-600 tabular-nums">
              Sent <strong>{sentTodayLuvs.length}</strong> today ·{' '}
              <strong>{sentAllLuvs.length}</strong> all-time
            </p>
            <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-1">
              <button
                type="button"
                onClick={() => setSentScope('all')}
                className={`rounded-md px-3 py-1 text-xs font-semibold cursor-pointer ${
                  sentScope === 'all'
                    ? 'bg-[#e11d48] text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                All-Time ({sentAllLuvs.length})
              </button>
              <button
                type="button"
                onClick={() => setSentScope('today')}
                className={`rounded-md px-3 py-1 text-xs font-semibold cursor-pointer ${
                  sentScope === 'today'
                    ? 'bg-[#e11d48] text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Today ({sentTodayLuvs.length})
              </button>
            </div>
          </div>

          {displayedSent.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white px-6 py-14 text-center shadow-xs">
              <Send className="mx-auto h-9 w-9 text-slate-300" />
              <h2 className="mt-3 font-display text-lg font-bold text-slate-900">
                No Luv sent {sentScope === 'today' ? 'today' : 'yet'}
              </h2>
              <p className="mx-auto mt-1 max-w-sm text-xs text-slate-500">
                You still have {freeRemaining} free Luvs ready to send today!
              </p>
              <button
                type="button"
                onClick={() => onChangeSubTab('top')}
                className="mt-4 rounded-lg bg-[#e11d48] px-4 py-2 text-xs font-bold text-white hover:bg-rose-700 cursor-pointer"
              >
                Browse Most Luv&apos;d Members
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
              {displayedSent.map((luv) => {
                const icon = iconById[luv.iconId] ?? LUV_ICON_OPTIONS[0];
                const recipient = usersById[luv.receiverId];
                if (!recipient) return null;

                return (
                  <div
                    key={luv.id}
                    className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border text-xl ${icon.bgClass} ${icon.borderClass}`}
                      >
                        {icon.emoji}
                      </span>
                      <button
                        type="button"
                        onClick={() => onViewProfile(recipient.id)}
                        className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer"
                      >
                        <Avatar
                          src={recipient.avatar}
                          name={recipient.name}
                          className="h-9 w-9 rounded-full"
                          online={isUserVisiblyOnline(recipient)}
                        />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-slate-900 hover:text-[#e11d48]">
                            {recipient.name}
                            {luv.anonymous && (
                              <span className="ml-1.5 text-[11px] font-semibold text-slate-500">
                                (Sent Anonymously 🎭)
                              </span>
                            )}
                          </p>
                          <p className="truncate text-xs text-slate-500">
                            {luv.note ? `“${luv.note}”` : icon.label}
                          </p>
                        </div>
                      </button>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-[11px] font-semibold text-slate-400 tabular-nums">
                        {formatRelativeTime(luv.createdAt)}
                        {luv.goldSpent > 0 ? ` · 🪙 ${luv.goldSpent}` : ' · Free'}
                      </span>
                      <button
                        type="button"
                        onClick={() => onOpenSendLuv(recipient.id)}
                        className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-bold text-[#e11d48] hover:bg-rose-100 cursor-pointer"
                      >
                        Send Again
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 3. MOST LUV'D TODAY LEADERBOARD */}
      {activeSubTab === 'top' && (
        <div className="space-y-4">
          {/* Top 3 Podium */}
          <div className="grid gap-4 md:grid-cols-3">
            {leaderboard.slice(0, 3).map((entry, idx) => {
              const rank = idx + 1;
              const medal = rank === 1 ? '🥇' : rank === 2 ? '🥈' : '🥉';
              const podiumBg =
                rank === 1
                  ? 'border-amber-300 bg-gradient-to-br from-amber-50 via-rose-50/40 to-white'
                  : rank === 2
                  ? 'border-slate-300 bg-gradient-to-br from-slate-100 via-white to-white'
                  : 'border-orange-300/80 bg-gradient-to-br from-orange-50 via-white to-white';
              const isSelf = entry.user.id === activeUser.id;

              return (
                <article
                  key={entry.user.id}
                  className={`flex flex-col justify-between rounded-2xl border-2 p-5 shadow-xs ${podiumBg}`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-sm font-extrabold text-slate-800">
                        {medal} Rank #{rank}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-extrabold text-[#e11d48] tabular-nums">
                        💖 {entry.totalLuvs}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => onViewProfile(entry.user.id)}
                      className="mt-4 flex items-center gap-3 text-left cursor-pointer"
                    >
                      <Avatar
                        src={entry.user.avatar}
                        name={entry.user.name}
                        className="h-16 w-16 rounded-2xl ring-2 ring-white shadow-sm"
                        online={isUserVisiblyOnline(entry.user)}
                      />
                      <div className="min-w-0">
                        <p className="truncate font-display text-lg font-bold text-slate-900 hover:text-[#e11d48]">
                          {entry.user.name}
                        </p>
                        <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                          <span>{entry.user.city}</span>
                          <TierBadge value={entry.user.petValue} compact />
                        </div>
                        <p className="mt-0.5 text-[11px] font-semibold text-rose-600 tabular-nums">
                          +{entry.todayLuvs} Luvs today
                        </p>
                      </div>
                    </button>
                  </div>

                  {!isSelf && (
                    <button
                      type="button"
                      onClick={() => onOpenSendLuv(entry.user.id)}
                      className="mt-4 w-full rounded-xl bg-[#e11d48] py-2 text-xs font-bold text-white shadow-2xs hover:bg-rose-700 cursor-pointer"
                    >
                      💖 Send Luv
                    </button>
                  )}
                </article>
              );
            })}
          </div>

          {/* Full Ranking List */}
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
            <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-4 py-3">
              <h2 className="inline-flex items-center gap-1.5 font-display text-sm font-bold text-slate-900">
                <Crown className="h-4 w-4 text-amber-500" />
                Most Luv&apos;d Leaderboard
              </h2>
              <span className="text-xs text-slate-500">Ranked by total Luvs received</span>
            </div>
            <div className="divide-y divide-slate-100">
              {leaderboard.map((entry, idx) => {
                const isSelf = entry.user.id === activeUser.id;
                return (
                  <div
                    key={entry.user.id}
                    className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-slate-50/70"
                  >
                    <button
                      type="button"
                      onClick={() => onViewProfile(entry.user.id)}
                      className="flex items-center gap-3 min-w-0 text-left cursor-pointer"
                    >
                      <span className="w-6 text-center font-display text-sm font-extrabold text-slate-400 tabular-nums">
                        #{idx + 1}
                      </span>
                      <Avatar
                        src={entry.user.avatar}
                        name={entry.user.name}
                        className="h-10 w-10 rounded-full"
                        online={isUserVisiblyOnline(entry.user)}
                      />
                      <div className="min-w-0">
                        <p className="truncate font-display text-sm font-bold text-slate-900">
                          {entry.user.name}, {entry.user.age}
                        </p>
                        <p className="text-[11px] text-slate-500 tabular-nums">
                          {entry.user.city} · +{entry.todayLuvs} today
                        </p>
                      </div>
                    </button>

                    <div className="flex items-center gap-3 shrink-0">
                      <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-extrabold text-[#e11d48] tabular-nums">
                        💖 {entry.totalLuvs}
                      </span>
                      {!isSelf && (
                        <button
                          type="button"
                          onClick={() => onOpenSendLuv(entry.user.id)}
                          className="rounded-lg bg-[#e11d48] px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-700 cursor-pointer"
                        >
                          Send Luv
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
