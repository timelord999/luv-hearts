import { Eye, MessageCircle } from 'lucide-react';
import type { ProfileVisit, UserProfile } from '../types';
import { formatCash, formatRelativeTime, isUserVisiblyOnline } from '../utils/storage';
import { Avatar } from './Avatar';

interface ViewedMePageProps {
  visits: ProfileVisit[];
  usersById: Record<string, UserProfile>;
  activeUser: UserProfile;
  onViewProfile: (userId: string) => void;
  onOpenChat: (userId: string) => void;
}

export function ViewedMePage({
  visits,
  usersById,
  activeUser,
  onViewProfile,
  onOpenChat,
}: ViewedMePageProps) {
  const myVisits = visits
    .filter((v) => v.targetId === activeUser.id && v.visitorId !== activeUser.id)
    .sort((a, b) => b.visitedAt - a.visitedAt);

  return (
    <section className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-col gap-1">
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-900">
          Who Viewed Me
        </h1>
        <p className="text-xs text-slate-600">
          Members who recently opened your profile · Switch accounts to test logging new visits.
        </p>
      </div>

      {myVisits.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white px-6 py-14 text-center shadow-xs">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-500">
            <Eye className="h-6 w-6" />
          </div>
          <h2 className="mt-4 font-display text-lg font-bold text-slate-900">
            No profile visits yet
          </h2>
          <p className="mx-auto mt-1 max-w-sm text-xs text-slate-500">
            Try switching to another user in the top-right account menu and viewing{' '}
            {activeUser.name.split(' ')[0]}&apos;s profile to see a live visit appear here.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs divide-y divide-slate-100">
          {myVisits.map((visit) => {
            const visitor = usersById[visit.visitorId];
            if (!visitor) return null;

            return (
              <div
                key={visit.id}
                className="flex flex-col gap-3 p-4 transition-colors hover:bg-slate-50/70 sm:flex-row sm:items-center sm:justify-between sm:px-5"
              >
                <button
                  type="button"
                  onClick={() => onViewProfile(visitor.id)}
                  className="flex items-center gap-3.5 min-w-0 text-left cursor-pointer"
                >
                  <Avatar
                    src={visitor.avatar}
                    name={visitor.name}
                    className="h-14 w-14 rounded-full"
                    online={isUserVisiblyOnline(visitor)}
                  />
                  <div className="min-w-0">
                    <p className="truncate font-display text-base font-bold text-slate-900">
                      {visitor.name}, {visitor.age}
                    </p>
                    <p className="text-xs text-slate-500">
                      {visitor.city} · Viewed {formatRelativeTime(visit.visitedAt)}
                    </p>
                    <p className="mt-0.5 text-xs font-semibold text-emerald-700 tabular-nums">
                      Pet Value: {formatCash(visitor.petValue)}
                    </p>
                  </div>
                </button>

                <div className="flex items-center gap-2 shrink-0 sm:pl-3">
                  <button
                    type="button"
                    onClick={() => onViewProfile(visitor.id)}
                    className="flex-1 sm:flex-none rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    View Profile
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenChat(visitor.id)}
                    className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#2563eb] px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    Chat
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
