import { Check, UserCheck, UserPlus, X } from 'lucide-react';
import type { FriendRequest, UserProfile } from '../types';
import { formatRelativeTime, isUserVisiblyOnline } from '../utils/storage';
import { Avatar } from './Avatar';

interface FriendRequestsPageProps {
  friendRequests: FriendRequest[];
  usersById: Record<string, UserProfile>;
  activeUser: UserProfile;
  onAcceptRequest: (requestId: string) => void;
  onDeclineRequest: (requestId: string) => void;
  onViewProfile: (userId: string) => void;
  onOpenChat: (userId: string) => void;
}

export function FriendRequestsPage({
  friendRequests,
  usersById,
  activeUser,
  onAcceptRequest,
  onDeclineRequest,
  onViewProfile,
  onOpenChat,
}: FriendRequestsPageProps) {
  const incomingPending = friendRequests
    .filter((r) => r.toUserId === activeUser.id && r.status === 'pending')
    .sort((a, b) => b.createdAt - a.createdAt);

  const outgoingPending = friendRequests
    .filter((r) => r.fromUserId === activeUser.id && r.status === 'pending')
    .sort((a, b) => b.createdAt - a.createdAt);

  const acceptedFriends = friendRequests
    .filter(
      (r) =>
        r.status === 'accepted' &&
        (r.fromUserId === activeUser.id || r.toUserId === activeUser.id)
    )
    .map((r) => {
      const friendId = r.fromUserId === activeUser.id ? r.toUserId : r.fromUserId;
      return { request: r, user: usersById[friendId] };
    })
    .filter((item): item is { request: FriendRequest; user: UserProfile } => Boolean(item.user));

  return (
    <section className="mx-auto max-w-4xl space-y-5">
      {/* Incoming Requests */}
      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-2xs">
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-2.5">
          <h1 className="inline-flex items-center gap-2 font-display text-base font-extrabold text-slate-900">
            <UserPlus className="h-4 w-4 text-[#e11d48]" />
            Pending Friend Requests ({incomingPending.length})
          </h1>
        </div>

        {incomingPending.length === 0 ? (
          <p className="px-4 py-10 text-center text-xs text-slate-500">
            No pending friend requests right now.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {incomingPending.map((req) => {
              const sender = usersById[req.fromUserId];
              if (!sender) return null;
              return (
                <div
                  key={req.id}
                  className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <button
                    type="button"
                    onClick={() => onViewProfile(sender.id)}
                    className="flex items-center gap-3 text-left cursor-pointer"
                  >
                    <Avatar
                      src={sender.avatar}
                      name={sender.name}
                      className="h-12 w-12 rounded-md border border-slate-200"
                      online={isUserVisiblyOnline(sender)}
                    />
                    <div>
                      <p className="font-display text-sm font-bold text-[#2563eb] hover:underline">
                        {sender.name}, {sender.age}
                      </p>
                      <p className="text-xs text-slate-500">
                        {sender.city} · Requested {formatRelativeTime(req.createdAt)}
                      </p>
                    </div>
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onAcceptRequest(req.id)}
                      className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 cursor-pointer"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Accept
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeclineRequest(req.id)}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                      Decline
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Outgoing Sent Requests */}
      {outgoingPending.length > 0 && (
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-2xs">
          <div className="border-b border-slate-200 bg-slate-50 px-4 py-2.5">
            <h2 className="font-display text-sm font-bold text-slate-900">
              Sent Requests ({outgoingPending.length})
            </h2>
          </div>
          <div className="divide-y divide-slate-100">
            {outgoingPending.map((req) => {
              const target = usersById[req.toUserId];
              if (!target) return null;
              return (
                <div key={req.id} className="flex items-center justify-between px-4 py-3">
                  <button
                    type="button"
                    onClick={() => onViewProfile(target.id)}
                    className="flex items-center gap-3 text-left cursor-pointer"
                  >
                    <Avatar
                      src={target.avatar}
                      name={target.name}
                      className="h-10 w-10 rounded-md border border-slate-200"
                    />
                    <div>
                      <p className="text-sm font-bold text-slate-900 hover:text-[#2563eb]">
                        {target.name}, {target.age}
                      </p>
                      <p className="text-xs text-slate-500">
                        Sent {formatRelativeTime(req.createdAt)}
                      </p>
                    </div>
                  </button>
                  <span className="rounded bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600">
                    Pending
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Accepted Friends */}
      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-2xs">
        <div className="border-b border-slate-200 bg-slate-50 px-4 py-2.5">
          <h2 className="inline-flex items-center gap-2 font-display text-sm font-bold text-slate-900">
            <UserCheck className="h-4 w-4 text-emerald-600" />
            My Friends ({acceptedFriends.length})
          </h2>
        </div>

        {acceptedFriends.length === 0 ? (
          <p className="px-4 py-8 text-center text-xs text-slate-500">
            Accept requests above or click Add Friend on member profiles.
          </p>
        ) : (
          <div className="grid gap-3 p-4 sm:grid-cols-2 md:grid-cols-3">
            {acceptedFriends.map(({ user }) => (
              <div
                key={user.id}
                className="flex items-center gap-3 rounded-md border border-slate-200 bg-slate-50/60 p-2.5"
              >
                <button
                  type="button"
                  onClick={() => onViewProfile(user.id)}
                  className="shrink-0 cursor-pointer"
                >
                  <Avatar
                    src={user.avatar}
                    name={user.name}
                    className="h-12 w-12 rounded-md border border-slate-200"
                    online={isUserVisiblyOnline(user)}
                  />
                </button>
                <div className="min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={() => onViewProfile(user.id)}
                    className="block truncate text-xs font-bold text-[#2563eb] hover:underline cursor-pointer"
                  >
                    {user.name}
                  </button>
                  <p className="text-[11px] text-slate-500 truncate">{user.city}</p>
                  <button
                    type="button"
                    onClick={() => onOpenChat(user.id)}
                    className="mt-1 text-[11px] font-semibold text-[#e11d48] hover:underline cursor-pointer"
                  >
                    Send Message
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
