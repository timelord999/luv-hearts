import { Check, X } from 'lucide-react';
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
    <section className="space-y-3 text-[12px] text-[#333333]">
      {/* Incoming Friend Requests */}
      <div className="overflow-hidden rounded-[3px] border border-[#d4d4d4] bg-white">
        <div className="border-b border-[#d4d4d4] bg-gradient-to-b from-[#f9f9f9] to-[#ececec] px-2.5 py-1.5 font-bold text-[#222222]">
          Pending Friend Requests ({incomingPending.length})
        </div>

        {incomingPending.length === 0 ? (
          <p className="px-4 py-8 text-center text-[11px] text-[#777777]">
            No pending friend requests right now.
          </p>
        ) : (
          <div className="divide-y divide-[#eeeeee]">
            {incomingPending.map((req) => {
              const sender = usersById[req.fromUserId];
              if (!sender) return null;
              return (
                <div
                  key={req.id}
                  className="flex flex-col gap-2.5 px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <button
                    type="button"
                    onClick={() => onViewProfile(sender.id)}
                    className="flex items-center gap-2.5 text-left cursor-pointer"
                  >
                    <Avatar
                      src={sender.avatar}
                      name={sender.name}
                      className="h-12 w-12 rounded-none border border-[#cccccc]"
                      online={isUserVisiblyOnline(sender)}
                    />
                    <div>
                      <p className="font-bold text-[#0066cc] hover:underline">
                        {sender.name}, {sender.age}
                      </p>
                      <p className="text-[11px] text-[#666666]">
                        {sender.city} · Requested {formatRelativeTime(req.createdAt)}
                      </p>
                    </div>
                  </button>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onAcceptRequest(req.id)}
                      className="inline-flex items-center gap-1 rounded-[2px] border border-[#398439] bg-gradient-to-b from-[#5cb85c] to-[#449d44] px-3 py-1 text-[11px] font-bold text-white hover:from-[#449d44] hover:to-[#398439] cursor-pointer"
                    >
                      <Check className="h-3 w-3" />
                      Accept
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeclineRequest(req.id)}
                      className="inline-flex items-center gap-1 rounded-[2px] border border-[#bbbbbb] bg-gradient-to-b from-white to-[#e6e6e6] px-3 py-1 text-[11px] font-bold text-[#444444] hover:bg-[#e0e0e0] cursor-pointer"
                    >
                      <X className="h-3 w-3" />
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
        <div className="overflow-hidden rounded-[3px] border border-[#d4d4d4] bg-white">
          <div className="border-b border-[#d4d4d4] bg-gradient-to-b from-[#f9f9f9] to-[#ececec] px-2.5 py-1.5 font-bold text-[#222222]">
            Sent Requests ({outgoingPending.length})
          </div>
          <div className="divide-y divide-[#eeeeee]">
            {outgoingPending.map((req) => {
              const target = usersById[req.toUserId];
              if (!target) return null;
              return (
                <div key={req.id} className="flex items-center justify-between px-3 py-2">
                  <button
                    type="button"
                    onClick={() => onViewProfile(target.id)}
                    className="flex items-center gap-2.5 text-left cursor-pointer"
                  >
                    <Avatar
                      src={target.avatar}
                      name={target.name}
                      className="h-9 w-9 rounded-none border border-[#cccccc]"
                    />
                    <div>
                      <p className="font-bold text-[#0066cc] hover:underline">
                        {target.name}, {target.age}
                      </p>
                      <p className="text-[11px] text-[#666666]">
                        Sent {formatRelativeTime(req.createdAt)}
                      </p>
                    </div>
                  </button>
                  <span className="rounded-[2px] border border-[#dcdcdc] bg-[#f2f2f2] px-2 py-0.5 text-[10px] font-bold text-[#666666]">
                    Pending
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* My Friends — Classic Tagged 5-Column Grid */}
      <div className="overflow-hidden rounded-[3px] border border-[#d4d4d4] bg-white">
        <div className="border-b border-[#d4d4d4] bg-gradient-to-b from-[#f9f9f9] to-[#ececec] px-2.5 py-1.5 font-bold text-[#222222]">
          My Friends ({acceptedFriends.length})
        </div>

        {acceptedFriends.length === 0 ? (
          <p className="px-4 py-8 text-center text-[11px] text-[#777777]">
            Accept requests above or click Add Friend on member profiles.
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-2 p-2.5 sm:grid-cols-3 md:grid-cols-5">
            {acceptedFriends.map(({ user }) => {
              const online = isUserVisiblyOnline(user);
              return (
                <div
                  key={user.id}
                  className="rounded-[2px] border border-[#dcdcdc] bg-[#fafafa] p-1.5 text-center hover:border-[#ff4d88] hover:bg-white"
                >
                  <button
                    type="button"
                    onClick={() => onViewProfile(user.id)}
                    className="block w-full aspect-square overflow-hidden border border-[#cccccc] mb-1.5 cursor-pointer"
                  >
                    <Avatar
                      src={user.avatar}
                      name={user.name}
                      className="h-full w-full rounded-none"
                      imgClassName="object-cover object-top"
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => onViewProfile(user.id)}
                    className="block w-full truncate font-bold text-[12px] text-[#0066cc] hover:underline cursor-pointer"
                  >
                    {user.name}
                  </button>
                  <p className={`text-[10px] mb-1.5 ${online ? 'font-bold text-[#2a8a00]' : 'text-[#777777]'}`}>
                    {online ? '● Online' : user.city}
                  </p>
                  <button
                    type="button"
                    onClick={() => onOpenChat(user.id)}
                    className="w-full rounded-[2px] border border-[#bbbbbb] bg-gradient-to-b from-white to-[#e6e6e6] py-0.5 text-[10px] font-bold text-[#333333] hover:bg-[#e0e0e0] cursor-pointer"
                  >
                    Send Message
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
