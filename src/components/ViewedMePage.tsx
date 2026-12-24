import type { ProfileVisit, UserProfile } from '../types';
import { formatRelativeTime, isUserVisiblyOnline } from '../utils/storage';
import { Avatar } from './Avatar';
import { CashDisplay } from './CashDisplay';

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
    <section className="text-[12px] text-[#333333]">
      <div className="overflow-hidden rounded-[3px] border border-[#d4d4d4] bg-white">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#d4d4d4] bg-gradient-to-b from-[#f9f9f9] to-[#ececec] px-2.5 py-1.5">
          <span className="font-bold text-[#222222]">
            Who Viewed Your Profile ({myVisits.length} Recent{' '}
            {myVisits.length === 1 ? 'Visitor' : 'Visitors'})
          </span>
          <span className="text-[11px] font-normal text-[#666666]">
            Switch accounts in the top menu to log new visits
          </span>
        </div>

        <div className="p-2.5">
          {myVisits.length === 0 ? (
            <div className="py-12 text-center">
              <p className="font-bold text-[#222222]">No profile visits yet</p>
              <p className="mx-auto mt-1 max-w-sm text-[11px] text-[#777777]">
                Switch to another user in the top-right account menu and view{' '}
                {activeUser.name.split(' ')[0]}&apos;s profile to see a live visit appear here.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-5">
              {myVisits.map((visit) => {
                const visitor = usersById[visit.visitorId];
                if (!visitor) return null;
                const online = isUserVisiblyOnline(visitor);

                return (
                  <div
                    key={visit.id}
                    className="rounded-[2px] border border-[#dcdcdc] bg-[#fafafa] p-1.5 text-center hover:border-[#ff4d88] hover:bg-white"
                  >
                    <button
                      type="button"
                      onClick={() => onViewProfile(visitor.id)}
                      className="relative mb-1.5 block w-full aspect-square overflow-hidden border border-[#cccccc] cursor-pointer"
                    >
                      <Avatar
                        src={visitor.avatar}
                        name={visitor.name}
                        className="h-full w-full rounded-none"
                        imgClassName="object-cover object-top"
                      />
                      {online && (
                        <span
                          title="Online Now"
                          className="absolute bottom-1 right-1 h-2.5 w-2.5 rounded-full border border-white bg-[#2ecc71]"
                        />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => onViewProfile(visitor.id)}
                      className="block w-full truncate font-bold text-[12px] text-[#0066cc] hover:underline cursor-pointer"
                    >
                      {visitor.name}
                    </button>
                    <p className="text-[10px] text-[#666666]">
                      Viewed {formatRelativeTime(visit.visitedAt)}
                    </p>
                    <p className="mb-1.5 text-[11px] font-bold text-[#2a8a00]">
                      <CashDisplay value={visitor.petValue} />
                    </p>

                    <div className="grid grid-cols-2 gap-1">
                      <button
                        type="button"
                        onClick={() => onViewProfile(visitor.id)}
                        className="rounded-[2px] border border-[#bbbbbb] bg-gradient-to-b from-white to-[#e6e6e6] py-0.5 text-[10px] font-bold text-[#333333] hover:bg-[#e0e0e0] cursor-pointer"
                      >
                        Profile
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenChat(visitor.id)}
                        className="rounded-[2px] border border-[#cc6600] bg-gradient-to-b from-[#ff9900] to-[#e67300] py-0.5 text-[10px] font-bold text-white hover:from-[#e67300] hover:to-[#cc6600] cursor-pointer"
                      >
                        Chat
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
