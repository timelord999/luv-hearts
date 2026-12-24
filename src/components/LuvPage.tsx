import { useMemo, useState } from 'react';
import { RotateCcw } from 'lucide-react';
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
    <section className="space-y-3 text-[12px] text-[#333333]">
      {/* Classic Tagged Luv Center Summary Box */}
      <div className="overflow-hidden rounded-[3px] border border-[#d4d4d4] bg-white">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#d4d4d4] bg-gradient-to-b from-[#f9f9f9] to-[#ececec] px-2.5 py-1.5">
          <span className="font-bold text-[#222222]">
            💖 Luv Center &amp; Virtual Luv Gifts
          </span>
          <button
            type="button"
            onClick={onResetDailyLuvs}
            className="inline-flex items-center gap-1 rounded-[2px] border border-[#bbbbbb] bg-gradient-to-b from-white to-[#e6e6e6] px-2 py-0.5 text-[11px] font-bold text-[#333333] hover:bg-[#e0e0e0] cursor-pointer"
          >
            <RotateCcw className="h-3 w-3 text-[#0066cc]" />
            Reset Daily Luvs (Demo)
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 p-3">
          <p className="text-[11px] text-[#555555]">
            Send up to <strong>{DAILY_FREE_LUV_LIMIT} free Luvs</strong> every day (resets automatically at midnight). Extra Luvs cost 5 Gold.
          </p>
          <div className="flex items-center gap-2">
            <div className="rounded-[2px] border border-[#f5c6df] bg-[#fff8fb] px-2.5 py-1 text-[11px]">
              Free Left:{' '}
              <strong className="text-[#d62d66] tabular-nums">
                💖 {freeRemaining}/{DAILY_FREE_LUV_LIMIT}
              </strong>
            </div>
            <div className="rounded-[2px] border border-[#d4d4d4] bg-[#fafafa] px-2.5 py-1 text-[11px]">
              Total Received:{' '}
              <strong className="text-[#111111] tabular-nums">
                💖 {activeUserTotalLuvs}
              </strong>
            </div>
          </div>
        </div>
      </div>

      {/* 1. LUV RECEIVED — Classic 4-col Gift Grid */}
      {activeSubTab === 'received' && (
        <div className="overflow-hidden rounded-[3px] border border-[#d4d4d4] bg-white">
          <div className="border-b border-[#d4d4d4] bg-gradient-to-b from-[#f9f9f9] to-[#ececec] px-2.5 py-1.5 font-bold text-[#222222]">
            Luvs Received ({receivedLuvs.length})
          </div>
          <div className="p-2.5">
            {receivedLuvs.length === 0 ? (
              <p className="py-10 text-center text-[11px] text-[#777777]">
                No Luv received yet. Send Luv to friends in Browse or switch accounts to test!
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
                {receivedLuvs.map((luv) => {
                  const icon = iconById[luv.iconId] ?? LUV_ICON_OPTIONS[0];
                  const sender = usersById[luv.senderId];
                  const isAnon = luv.anonymous;

                  return (
                    <article
                      key={luv.id}
                      className="flex flex-col justify-between rounded-[2px] border border-[#e0e0e0] bg-[#fafafa] p-2.5 text-center hover:border-[#ff4d88]"
                    >
                      <div>
                        <span className="mb-1 block text-[32px] leading-none" aria-hidden="true">
                          {icon.emoji}
                        </span>
                        <p className={`text-[11px] font-bold ${icon.textClass}`}>
                          {icon.label}
                        </p>
                        <p className="text-[10px] text-[#777777]">
                          {formatRelativeTime(luv.createdAt)}
                        </p>

                        {isAnon || !sender ? (
                          <p className="mt-1.5 font-bold text-[#333333]">
                            Secret Admirer 🎭
                          </p>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onViewProfile(sender.id)}
                            className="mt-1.5 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <Avatar
                              src={sender.avatar}
                              name={sender.name}
                              className="h-5 w-5 rounded-none border border-[#cccccc]"
                            />
                            <span className="truncate text-[11px] font-bold text-[#0066cc] hover:underline">
                              {sender.name}
                            </span>
                          </button>
                        )}

                        {luv.note && (
                          <p className="mt-1.5 rounded-[2px] border border-[#e6e6e6] bg-white px-2 py-1 text-[11px] italic text-[#555555]">
                            &ldquo;{luv.note}&rdquo;
                          </p>
                        )}
                      </div>

                      {!isAnon && sender && (
                        <button
                          type="button"
                          onClick={() => onOpenSendLuv(sender.id)}
                          className="mt-2 w-full rounded-[2px] border border-[#cc6600] bg-gradient-to-b from-[#ff9900] to-[#e67300] py-1 text-[11px] font-bold text-white hover:from-[#e67300] hover:to-[#cc6600] cursor-pointer"
                        >
                          Send Luv Back
                        </button>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2. LUV SENT */}
      {activeSubTab === 'sent' && (
        <div className="overflow-hidden rounded-[3px] border border-[#d4d4d4] bg-white">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#d4d4d4] bg-gradient-to-b from-[#f9f9f9] to-[#ececec] px-2.5 py-1.5">
            <span className="font-bold text-[#222222]">
              Luvs Sent ({sentAllLuvs.length} all-time · {sentTodayLuvs.length} today)
            </span>
            <div className="flex items-center gap-1 text-[11px]">
              <button
                type="button"
                onClick={() => setSentScope('all')}
                className={`rounded-[2px] border px-2 py-0.5 font-bold cursor-pointer ${
                  sentScope === 'all'
                    ? 'border-[#333333] bg-[#333333] text-white'
                    : 'border-[#bbbbbb] bg-white text-[#333333]'
                }`}
              >
                All-Time
              </button>
              <button
                type="button"
                onClick={() => setSentScope('today')}
                className={`rounded-[2px] border px-2 py-0.5 font-bold cursor-pointer ${
                  sentScope === 'today'
                    ? 'border-[#333333] bg-[#333333] text-white'
                    : 'border-[#bbbbbb] bg-white text-[#333333]'
                }`}
              >
                Today
              </button>
            </div>
          </div>

          {displayedSent.length === 0 ? (
            <div className="p-8 text-center">
              <p className="font-bold text-[#222222]">
                No Luv sent {sentScope === 'today' ? 'today' : 'yet'}
              </p>
              <p className="mt-1 text-[11px] text-[#777777]">
                You still have {freeRemaining} free Luvs ready to send today!
              </p>
              <button
                type="button"
                onClick={() => onChangeSubTab('top')}
                className="mt-3 rounded-[2px] border border-[#cc6600] bg-gradient-to-b from-[#ff9900] to-[#e67300] px-3 py-1 text-[11px] font-bold text-white cursor-pointer"
              >
                Browse Most Luv&apos;d Members
              </button>
            </div>
          ) : (
            <div className="divide-y divide-[#eeeeee]">
              {displayedSent.map((luv) => {
                const icon = iconById[luv.iconId] ?? LUV_ICON_OPTIONS[0];
                const recipient = usersById[luv.receiverId];
                if (!recipient) return null;

                return (
                  <div
                    key={luv.id}
                    className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 hover:bg-[#fafafa]"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="text-xl leading-none" aria-hidden="true">
                        {icon.emoji}
                      </span>
                      <Avatar
                        src={recipient.avatar}
                        name={recipient.name}
                        className="h-8 w-8 rounded-none border border-[#cccccc]"
                        online={isUserVisiblyOnline(recipient)}
                      />
                      <div className="min-w-0">
                        <button
                          type="button"
                          onClick={() => onViewProfile(recipient.id)}
                          className="font-bold text-[#0066cc] hover:underline cursor-pointer"
                        >
                          {recipient.name}
                        </button>
                        {luv.anonymous && (
                          <span className="ml-1 text-[10px] text-[#777777]">(Anonymous)</span>
                        )}
                        <p className="truncate text-[11px] text-[#666666]">
                          {luv.note ? `“${luv.note}”` : icon.label}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      <span className="text-[10px] text-[#777777] tabular-nums">
                        {formatRelativeTime(luv.createdAt)} ·{' '}
                        {luv.goldSpent > 0 ? `🪙 ${luv.goldSpent}` : 'Free'}
                      </span>
                      <button
                        type="button"
                        onClick={() => onOpenSendLuv(recipient.id)}
                        className="rounded-[2px] border border-[#cc6600] bg-gradient-to-b from-[#ff9900] to-[#e67300] px-2.5 py-0.5 text-[10px] font-bold text-white cursor-pointer"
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

      {/* 3. MOST LUV'D LEADERBOARD — Classic Tagged Table */}
      {activeSubTab === 'top' && (
        <div className="overflow-hidden rounded-[3px] border border-[#d4d4d4] bg-white">
          <div className="flex items-center justify-between border-b border-[#d4d4d4] bg-gradient-to-b from-[#f9f9f9] to-[#ececec] px-2.5 py-1.5">
            <span className="font-bold text-[#222222]">
              Most Luv&apos;d Leaderboard
            </span>
            <span className="text-[11px] font-normal text-[#666666]">
              Ranked by total Luvs received
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-[12px]">
              <thead>
                <tr className="border-b border-[#d4d4d4] bg-[#f5f5f5] text-left text-[11px] text-[#555555]">
                  <th className="px-2.5 py-1.5 w-12">Rank</th>
                  <th className="px-2.5 py-1.5">Member</th>
                  <th className="px-2.5 py-1.5 text-right">Today</th>
                  <th className="px-2.5 py-1.5 text-right">Total Luvs</th>
                  <th className="px-2.5 py-1.5 text-right w-28">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eeeeee]">
                {leaderboard.map((entry, idx) => {
                  const isSelf = entry.user.id === activeUser.id;
                  const medal = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : '';
                  return (
                    <tr key={entry.user.id} className="hover:bg-[#fafafa]">
                      <td className="px-2.5 py-2 font-bold text-[#333333] tabular-nums">
                        {medal || `#${idx + 1}`}
                      </td>
                      <td className="px-2.5 py-2">
                        <div className="flex items-center gap-2">
                          <Avatar
                            src={entry.user.avatar}
                            name={entry.user.name}
                            className="h-9 w-9 rounded-none border border-[#cccccc]"
                            online={isUserVisiblyOnline(entry.user)}
                          />
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => onViewProfile(entry.user.id)}
                              className="font-bold text-[#0066cc] hover:underline cursor-pointer"
                            >
                              {entry.user.name}
                            </button>
                            <div className="flex items-center gap-1.5 text-[10px] text-[#777777]">
                              <span>
                                {entry.user.age} · {entry.user.city}
                              </span>
                              <TierBadge value={entry.user.petValue} compact />
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-2.5 py-2 text-right text-[#666666] tabular-nums">
                        +{entry.todayLuvs}
                      </td>
                      <td className="px-2.5 py-2 text-right font-bold text-[#d62d66] tabular-nums">
                        💖 {entry.totalLuvs}
                      </td>
                      <td className="px-2.5 py-2 text-right">
                        {isSelf ? (
                          <span className="text-[11px] text-[#888888]">You</span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onOpenSendLuv(entry.user.id)}
                            className="rounded-[2px] border border-[#cc6600] bg-gradient-to-b from-[#ff9900] to-[#e67300] px-2.5 py-1 text-[11px] font-bold text-white hover:from-[#e67300] hover:to-[#cc6600] cursor-pointer"
                          >
                            Send Luv
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
