import { Check, MessageCircle, X } from 'lucide-react';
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
    <section className="space-y-4">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
          Friends
        </h1>
        <p className="text-sm text-slate-500">
          Manage incoming requests and chat with your connections.
        </p>
      </div>

      {/* Pending Friend Requests */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
          <h2 className="font-display text-sm font-bold text-slate-900">
            Pending Requests
          </h2>
          <span className="text-xs font-medium text-slate-500 tabular-nums">
            {incomingPending.length}
          </span>
        </div>

        {incomingPending.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-slate-500">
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
                  className="flex flex-col gap-3 px-4 py-3.5 hover:bg-[#fff1f2] sm:flex-row sm:items-center sm:justify-between"
                >
                  <button
                    type="button"
                    onClick={() => onViewProfile(sender.id)}
                    className="flex items-center gap-3 text-left cursor-pointer"
                  >
                    <Avatar
                      src={sender.avatar}
                      name={sender.name}
                      className="h-12 w-12 rounded-full"
                      online={isUserVisiblyOnline(sender)}
                    />
                    <div>
                      <p className="font-display text-sm font-bold text-slate-900">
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
                      className="inline-flex min-h-[38px] items-center gap-1 rounded-lg bg-[#e11d48] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#be123c] cursor-pointer"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Accept
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeclineRequest(req.id)}
                      className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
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

      {/* Outgoing Requests */}
      {outgoingPending.length > 0 && (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="border-b border-slate-100 px-4 py-3">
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
                      className="h-10 w-10 rounded-full"
                    />
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        {target.name}, {target.age}
                      </p>
                      <p className="text-xs text-slate-500">
                        Sent {formatRelativeTime(req.createdAt)}
                      </p>
                    </div>
                  </button>
                  <span className="text-xs font-medium text-slate-500">Pending</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Accepted Friends Grid */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
          <h2 className="font-display text-sm font-bold text-slate-900">
            Your Friends
          </h2>
          <span className="text-xs font-medium text-slate-500 tabular-nums">
            {acceptedFriends.length}
          </span>
        </div>

        {acceptedFriends.length === 0 ? (
          <p className="px-4 py-10 text-center text-sm text-slate-500">
            Accept requests above or tap Add Friend on any profile in Browse.
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
            {acceptedFriends.map(({ user }) => {
              const online = isUserVisiblyOnline(user);
              return (
                <div
                  key={user.id}
                  className="overflow-hidden rounded-xl border border-slate-200 bg-white transition-colors hover:border-rose-200"
                >
                  <button
                    type="button"
                    onClick={() => onViewProfile(user.id)}
                    className="relative block aspect-square w-full overflow-hidden bg-slate-100 cursor-pointer"
                  >
                    <Avatar
                      src={user.avatar}
                      name={user.name}
                      className="h-full w-full rounded-none"
                      imgClassName="object-cover object-top"
                    />
                    {online && (
                      <span
                        aria-label="Online now"
                        className="absolute bottom-2 right-2 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-white"
                      />
                    )}
                  </button>
                  <div className="space-y-2 p-2.5 text-center">
                    <div>
                      <button
                        type="button"
                        onClick={() => onViewProfile(user.id)}
                        className="block w-full truncate font-display text-sm font-bold text-slate-900 hover:text-[#e11d48] cursor-pointer"
                      >
                        {user.name}
                      </button>
                      <p className="text-xs text-slate-500">
                        {online ? 'Online' : user.city}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenChat(user.id)}
                      className="inline-flex min-h-[34px] w-full items-center justify-center gap-1 rounded-lg bg-[#e11d48] px-2.5 text-xs font-semibold text-white hover:bg-[#be123c] cursor-pointer"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      Message
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
