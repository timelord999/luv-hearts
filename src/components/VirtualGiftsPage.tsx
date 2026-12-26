import { useMemo, useState } from 'react';
import { Coins, Plus, Send } from 'lucide-react';
import { GIFT_OPTIONS } from '../data/seedData';
import type { GiftId, GiftOption, MessageItem, UserProfile } from '../types';
import { formatRelativeTime, isUserVisiblyOnline } from '../utils/storage';
import { Avatar } from './Avatar';

interface VirtualGiftsPageProps {
  activeUser: UserProfile;
  users: UserProfile[];
  usersById: Record<string, UserProfile>;
  messages: MessageItem[];
  onSendGift: (recipientId: string, gift: GiftOption) => void;
  onAddDemoCoins: (amount: number) => void;
  onViewProfile: (userId: string) => void;
}

function GiftSvgIllustration({ id }: { id: GiftId }) {
  if (id === 'rose') {
    return (
      <svg viewBox="0 0 80 80" className="h-16 w-16" aria-hidden="true">
        <circle cx="40" cy="40" r="36" fill="#FFF1F2" stroke="#FECDD3" strokeWidth="2" />
        <path
          d="M40 58 C24 46, 18 35, 24 26 C29 19, 36 22, 40 28 C44 22, 51 19, 56 26 C62 35, 56 46, 40 58Z"
          fill="#E11D48"
        />
        <path
          d="M32 30 C30 27, 34 25, 36 28"
          stroke="#FFE4E6"
          strokeWidth="2.5"
          strokeLinecap="round"
          fill="none"
        />
        <path d="M40 56 V66" stroke="#15803D" strokeWidth="3" strokeLinecap="round" />
        <path d="M40 61 C45 59, 49 60, 50 63 C46 64, 42 63, 40 61Z" fill="#22C55E" />
      </svg>
    );
  }
  if (id === 'cocktail') {
    return (
      <svg viewBox="0 0 80 80" className="h-16 w-16" aria-hidden="true">
        <circle cx="40" cy="40" r="36" fill="#FFFBEB" stroke="#FDE68A" strokeWidth="2" />
        <path d="M22 26 H58 L40 46 Z" fill="#FB7185" stroke="#BE123C" strokeWidth="2" strokeLinejoin="round" />
        <path d="M40 46 V60 M31 60 H49" stroke="#334155" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="54" cy="24" r="6" fill="#F59E0B" />
        <path d="M36 33 L48 18" stroke="#0F172A" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }
  if (id === 'diamond') {
    return (
      <svg viewBox="0 0 80 80" className="h-16 w-16" aria-hidden="true">
        <circle cx="40" cy="40" r="36" fill="#F0F9FF" stroke="#BAE6FD" strokeWidth="2" />
        <polygon points="26,26 54,26 62,36 40,58 18,36" fill="#38BDF8" stroke="#0284C7" strokeWidth="2" strokeLinejoin="round" />
        <polygon points="26,26 40,36 18,36" fill="#BAE6FD" />
        <polygon points="54,26 40,36 62,36" fill="#7DD3FC" />
        <polygon points="40,36 62,36 40,58" fill="#0EA5E9" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 80 80" className="h-16 w-16" aria-hidden="true">
      <circle cx="40" cy="40" r="36" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="2" />
      <path d="M18 46 L24 34 H50 L62 42 V50 H18 Z" fill="#E11D48" stroke="#9F1239" strokeWidth="2" strokeLinejoin="round" />
      <path d="M27 36 H47 L53 42 H25 Z" fill="#E0F2FE" />
      <circle cx="28" cy="51" r="6" fill="#0F172A" />
      <circle cx="28" cy="51" r="2.5" fill="#CBD5E1" />
      <circle cx="52" cy="51" r="6" fill="#0F172A" />
      <circle cx="52" cy="51" r="2.5" fill="#CBD5E1" />
    </svg>
  );
}

export function VirtualGiftsPage({
  activeUser,
  users,
  usersById,
  messages,
  onSendGift,
  onAddDemoCoins,
  onViewProfile,
}: VirtualGiftsPageProps) {
  const recipients = useMemo(
    () => users.filter((u) => u.id !== activeUser.id),
    [users, activeUser.id]
  );
  const [selectedRecipientId, setSelectedRecipientId] = useState<string>(
    recipients[0]?.id ?? ''
  );

  const giftHistory = useMemo(
    () =>
      messages
        .filter(
          (m) =>
            m.kind === 'gift' &&
            m.gift &&
            (m.senderId === activeUser.id || m.receiverId === activeUser.id)
        )
        .sort((a, b) => b.createdAt - a.createdAt)
        .slice(0, 12),
    [messages, activeUser.id]
  );

  const selectedRecipient = usersById[selectedRecipientId] ?? recipients[0] ?? null;

  return (
    <section className="space-y-5">
      {/* Header + Balance */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            Virtual Gifts &amp; Coins
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Send illustrated badges and hearts to members using your local demo coin balance.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm font-bold text-slate-900 tabular-nums">
            <Coins className="h-4 w-4 text-amber-500" />
            <span>{activeUser.coins.toLocaleString()} coins</span>
          </div>
          <button
            type="button"
            onClick={() => onAddDemoCoins(500)}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#e11d48] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#be123c] cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Add 500 Demo Coins
          </button>
        </div>
      </div>

      {/* Recipient Picker */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4">
        <label className="mb-2.5 block text-xs font-bold text-slate-600">
          Choose recipient
        </label>
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {recipients.map((user) => {
            const active = selectedRecipient?.id === user.id;
            return (
              <button
                key={user.id}
                type="button"
                onClick={() => setSelectedRecipientId(user.id)}
                className={`flex shrink-0 items-center gap-2 rounded-xl border px-3 py-2 text-left transition-colors cursor-pointer ${
                  active
                    ? 'border-[#e11d48] bg-[#fff1f2] text-[#e11d48]'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Avatar
                  src={user.avatar}
                  name={user.name}
                  className="h-8 w-8 rounded-full"
                  online={isUserVisiblyOnline(user)}
                />
                <div className="leading-tight">
                  <p className="text-xs font-bold whitespace-nowrap">{user.name}</p>
                  <p className="text-[11px] text-slate-500 whitespace-nowrap">{user.city}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Illustrated SVG Gift Catalog */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        {GIFT_OPTIONS.map((gift) => {
          const canAfford = activeUser.coins >= gift.cost;
          return (
            <article
              key={gift.id}
              className="flex flex-col items-center justify-between rounded-2xl border border-slate-200 bg-white p-5 text-center transition-colors hover:border-rose-200"
            >
              <div className="space-y-2.5">
                <div className="mx-auto flex justify-center">
                  <GiftSvgIllustration id={gift.id} />
                </div>
                <div>
                  <h2 className="font-display text-base font-bold text-slate-900">
                    {gift.name}
                  </h2>
                  <p className="text-xs text-slate-500">{gift.tagline}</p>
                </div>
                <p className="text-sm font-bold text-slate-900 tabular-nums">
                  {gift.cost.toLocaleString()} coins
                </p>
              </div>

              <button
                type="button"
                disabled={!selectedRecipient || !canAfford}
                onClick={() => selectedRecipient && onSendGift(selectedRecipient.id, gift)}
                className={`mt-4 inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
                  selectedRecipient && canAfford
                    ? 'bg-[#e11d48] text-white hover:bg-[#be123c] cursor-pointer'
                    : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                }`}
              >
                <Send className="h-3.5 w-3.5" />
                {selectedRecipient
                  ? canAfford
                    ? `Send to ${selectedRecipient.name.split(' ')[0]}`
                    : 'Not enough coins'
                  : 'Select recipient'}
              </button>
            </article>
          );
        })}
      </div>

      {/* Recent Gift History */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="border-b border-slate-100 px-4 py-3">
          <h2 className="font-display text-sm font-bold text-slate-900">
            Recent Gift Activity
          </h2>
        </div>

        {giftHistory.length === 0 ? (
          <p className="px-6 py-10 text-center text-sm text-slate-500">
            No gifts sent or received yet. Pick a member above to send your first badge!
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {giftHistory.map((item) => {
              const isSender = item.senderId === activeUser.id;
              const partner = usersById[isSender ? item.receiverId : item.senderId];
              if (!partner || !item.gift) return null;
              return (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-[#fff1f2]"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="text-2xl leading-none" aria-hidden="true">
                      {item.gift.emoji}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm text-slate-800">
                        {isSender ? 'You sent ' : ''}
                        <button
                          type="button"
                          onClick={() => onViewProfile(partner.id)}
                          className="font-semibold text-[#e11d48] hover:underline cursor-pointer"
                        >
                          {partner.name}
                        </button>
                        {!isSender ? ` sent you ` : ' '}
                        <strong>{item.gift.name}</strong>
                      </p>
                      <p className="text-xs text-slate-500 tabular-nums">
                        {item.gift.cost} coins · {formatRelativeTime(item.createdAt)}
                      </p>
                    </div>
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
