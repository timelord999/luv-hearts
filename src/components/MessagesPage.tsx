import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Ban,
  Gift,
  Lock,
  MoreVertical,
  Send,
} from 'lucide-react';
import { GIFT_OPTIONS } from '../data/seedData';
import type { GiftOption, MatchRecord, MessageItem, UserProfile } from '../types';
import { formatRelativeTime, getUserPrivacy, isUserVisiblyOnline } from '../utils/storage';
import { Avatar } from './Avatar';

interface MessagesPageProps {
  users: UserProfile[];
  activeUser: UserProfile;
  messages: MessageItem[];
  matches: MatchRecord[];
  selectedUserId: string | null;
  typingUserId: string | null;
  onSelectUser: (userId: string) => void;
  onSendMessage: (recipientId: string, text: string) => void;
  onSendGift: (recipientId: string, gift: GiftOption) => void;
  onViewProfile: (userId: string) => void;
  onBlockUser: (userId: string) => void;
  onReportUser: (userId: string) => void;
}

export function MessagesPage({
  users,
  activeUser,
  messages,
  matches,
  selectedUserId,
  typingUserId,
  onSelectUser,
  onSendMessage,
  onSendGift,
  onViewProfile,
  onBlockUser,
  onReportUser,
}: MessagesPageProps) {
  const [draft, setDraft] = useState('');
  const [mobileShowChat, setMobileShowChat] = useState(Boolean(selectedUserId));
  const [safetyMenuOpen, setSafetyMenuOpen] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const otherUsers = useMemo(
    () => users.filter((u) => u.id !== activeUser.id),
    [users, activeUser.id]
  );

  const activePartnerId = selectedUserId ?? otherUsers[0]?.id ?? null;
  const activePartner = otherUsers.find((u) => u.id === activePartnerId) ?? null;

  const threadMessages = useMemo(() => {
    if (!activePartnerId) return [];
    return messages
      .filter(
        (m) =>
          (m.senderId === activeUser.id && m.receiverId === activePartnerId) ||
          (m.senderId === activePartnerId && m.receiverId === activeUser.id)
      )
      .sort((a, b) => a.createdAt - b.createdAt);
  }, [messages, activeUser.id, activePartnerId]);

  const matchedIds = useMemo(() => {
    const set = new Set<string>();
    for (const m of matches) {
      if (m.userIds[0] === activeUser.id) set.add(m.userIds[1]);
      if (m.userIds[1] === activeUser.id) set.add(m.userIds[0]);
    }
    return set;
  }, [matches, activeUser.id]);

  useEffect(() => {
    if (selectedUserId) {
      setMobileShowChat(true);
    }
  }, [selectedUserId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [threadMessages.length, typingUserId]);

  useEffect(() => {
    setSafetyMenuOpen(false);
  }, [activePartnerId]);

  const partnerRequiresMatch = Boolean(
    activePartner &&
      getUserPrivacy(activePartner).whoCanMessage === 'matches' &&
      !matchedIds.has(activePartner.id)
  );

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!activePartner || !draft.trim() || partnerRequiresMatch) return;
    onSendMessage(activePartner.id, draft.trim());
    setDraft('');
  }

  return (
    <section className="space-y-4">
      <div>
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-slate-900">
          Messages &amp; Gifts
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Send a note or surprise someone with a virtual gift card.
        </p>
      </div>

      <div className="grid overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm lg:grid-cols-12 min-h-[600px] lg:h-[640px]">
        {/* Left Member List */}
        <aside
          className={`flex flex-col border-r border-slate-100 lg:col-span-4 ${
            mobileShowChat ? 'hidden lg:flex' : 'flex'
          }`}
        >
          <div className="border-b border-slate-100 px-4 py-3">
            <p className="text-xs font-bold text-slate-500">
              Conversations ({otherUsers.length})
            </p>
          </div>
          <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
            {otherUsers.map((user) => {
              const lastMsg = messages
                .filter(
                  (m) =>
                    (m.senderId === activeUser.id && m.receiverId === user.id) ||
                    (m.senderId === user.id && m.receiverId === activeUser.id)
                )
                .sort((a, b) => b.createdAt - a.createdAt)[0];

              const isSelected = user.id === activePartnerId;
              const isMatch = matchedIds.has(user.id);

              return (
                <button
                  key={user.id}
                  type="button"
                  onClick={() => {
                    onSelectUser(user.id);
                    setMobileShowChat(true);
                  }}
                  className={`flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors cursor-pointer ${
                    isSelected ? 'bg-rose-50/70' : 'hover:bg-slate-50'
                  }`}
                >
                  <Avatar
                    src={user.avatar}
                    name={user.name}
                    className="h-12 w-12 rounded-full"
                    online={isUserVisiblyOnline(user)}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-bold text-slate-900">
                        {user.name}
                        {isMatch && (
                          <span className="ml-1.5 text-xs" title="Mutual match">
                            💖
                          </span>
                        )}
                      </p>
                      {lastMsg && (
                        <span className="shrink-0 text-[11px] text-slate-400 tabular-nums">
                          {formatRelativeTime(lastMsg.createdAt)}
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 truncate text-xs text-slate-500">
                      {lastMsg
                        ? lastMsg.gift
                          ? `${lastMsg.gift.emoji} Sent ${lastMsg.gift.name}`
                          : lastMsg.kind === 'wink'
                          ? '😉 Sent a Wink'
                          : lastMsg.kind === 'flirt'
                          ? `💘 ${lastMsg.text}`
                          : lastMsg.text
                        : `${user.city} · Start a conversation`}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Right Chat Window */}
        <div
          className={`flex flex-col lg:col-span-8 min-h-0 ${
            mobileShowChat ? 'flex' : 'hidden lg:flex'
          }`}
        >
          {activePartner ? (
            <>
              {/* Chat Header */}
              <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3 sm:px-5">
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => setMobileShowChat(false)}
                    aria-label="Back to conversations"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-slate-600 hover:bg-slate-100 lg:hidden cursor-pointer"
                  >
                    <ArrowLeft className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onViewProfile(activePartner.id)}
                    className="flex items-center gap-3 min-w-0 text-left cursor-pointer"
                  >
                    <Avatar
                      src={activePartner.avatar}
                      name={activePartner.name}
                      className="h-10 w-10 rounded-full"
                      online={isUserVisiblyOnline(activePartner)}
                    />
                    <div className="min-w-0">
                      <p className="truncate font-display text-base font-bold text-slate-900">
                        {activePartner.name}, {activePartner.age}
                      </p>
                      <p className="truncate text-xs text-slate-500">
                        {activePartner.city} ·{' '}
                        {isUserVisiblyOnline(activePartner) ? 'Online now' : 'Offline'}
                      </p>
                    </div>
                  </button>
                </div>
                <div className="relative flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onViewProfile(activePartner.id)}
                    className="shrink-0 whitespace-nowrap rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    View Profile
                  </button>
                  <button
                    type="button"
                    onClick={() => setSafetyMenuOpen((prev) => !prev)}
                    aria-label="Conversation safety options"
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer"
                  >
                    <MoreVertical className="h-4 w-4" />
                  </button>

                  {safetyMenuOpen && (
                    <div className="absolute right-0 top-10 z-20 w-44 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg">
                      <button
                        type="button"
                        onClick={() => {
                          setSafetyMenuOpen(false);
                          onBlockUser(activePartner.id);
                        }}
                        className="flex w-full items-center gap-2 px-3.5 py-2.5 text-left text-xs font-semibold text-slate-700 hover:bg-rose-50 hover:text-[#e11d48] cursor-pointer"
                      >
                        <Ban className="h-3.5 w-3.5" />
                        🚫 Block User
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSafetyMenuOpen(false);
                          onReportUser(activePartner.id);
                        }}
                        className="flex w-full items-center gap-2 border-t border-slate-100 px-3.5 py-2.5 text-left text-xs font-semibold text-slate-700 hover:bg-amber-50 hover:text-amber-700 cursor-pointer"
                      >
                        <AlertTriangle className="h-3.5 w-3.5" />
                        ⚠️ Report Profile
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Messages List */}
              <div className="flex-1 space-y-3 overflow-y-auto bg-[#f9f9fb] p-4 sm:p-5">
                {threadMessages.length === 0 ? (
                  <div className="flex h-full flex-col items-center justify-center text-center px-6">
                    <Avatar
                      src={activePartner.avatar}
                      name={activePartner.name}
                      className="h-16 w-16 rounded-full"
                    />
                    <p className="mt-3 font-display text-base font-bold text-slate-900">
                      Break the ice with {activePartner.name.split(' ')[0]}
                    </p>
                    <p className="mt-1 max-w-xs text-xs text-slate-500">
                      Send a friendly hello or tap one of the virtual gifts below to stand out!
                    </p>
                  </div>
                ) : (
                  threadMessages.map((msg) => {
                    const isMine = msg.senderId === activeUser.id;
                    const giftMeta = msg.gift
                      ? GIFT_OPTIONS.find((g) => g.id === msg.gift?.id)
                      : null;

                    if (msg.gift && giftMeta) {
                      return (
                        <div
                          key={msg.id}
                          className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}
                        >
                          <div
                            className={`max-w-[290px] rounded-2xl border p-4 shadow-sm ${giftMeta.cardBg} ${giftMeta.cardBorder} ${giftMeta.cardText}`}
                          >
                            <div className="flex items-center gap-3">
                              <span className="text-3xl leading-none" aria-hidden="true">
                                {msg.gift.emoji}
                              </span>
                              <div>
                                <p className="text-[11px] font-semibold opacity-75">
                                  {isMine ? 'You sent a virtual gift' : 'Virtual gift received'}
                                </p>
                                <p className="font-display text-base font-extrabold leading-tight">
                                  {msg.gift.name}
                                </p>
                              </div>
                            </div>
                            <p className="mt-2.5 text-xs opacity-90">{msg.text}</p>
                            <div className="mt-2 flex items-center justify-between text-[11px] opacity-70 tabular-nums">
                              <span>🪙 {msg.gift.cost.toLocaleString()} coins</span>
                              <span>{formatRelativeTime(msg.createdAt)}</span>
                            </div>
                          </div>
                        </div>
                      );
                    }

                    if (msg.kind === 'wink') {
                      return (
                        <div
                          key={msg.id}
                          className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}
                        >
                          <div className="inline-flex items-center gap-2 rounded-2xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-xs font-semibold text-blue-900 shadow-2xs">
                            <span className="text-lg" aria-hidden="true">😉</span>
                            <div>
                              <p>{msg.text}</p>
                              <p className="text-[10px] font-normal text-blue-600 tabular-nums">
                                Free Wink · {formatRelativeTime(msg.createdAt)}
                              </p>
                            </div>
                          </div>
                        </div>
                      );
                    }

                    if (msg.kind === 'flirt') {
                      return (
                        <div
                          key={msg.id}
                          className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}
                        >
                          <div className="max-w-[300px] rounded-2xl border border-rose-200 bg-gradient-to-br from-rose-50 via-pink-50 to-white p-4 text-rose-950 shadow-sm">
                            <div className="flex items-center gap-2 text-xs font-extrabold text-[#e11d48]">
                              <span className="text-lg" aria-hidden="true">💘</span>
                              <span>Luv-Flirt</span>
                            </div>
                            <p className="mt-1.5 text-sm font-semibold leading-snug">
                              &ldquo;{msg.text}&rdquo;
                            </p>
                            <div className="mt-2 flex items-center justify-between text-[10px] text-rose-700/80 tabular-nums">
                              <span>🪙 {msg.flirtCost ?? 10} Gold</span>
                              <span>{formatRelativeTime(msg.createdAt)}</span>
                            </div>
                          </div>
                        </div>
                      );
                    }

                    return (
                      <div
                        key={msg.id}
                        className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed shadow-sm ${
                            isMine
                              ? 'bg-[#2563eb] text-white rounded-br-md'
                              : 'bg-white text-slate-800 border border-slate-200/70 rounded-bl-md'
                          }`}
                        >
                          <p>{msg.text}</p>
                          <p
                            className={`mt-1 text-[10px] tabular-nums ${
                              isMine ? 'text-blue-100' : 'text-slate-400'
                            }`}
                          >
                            {formatRelativeTime(msg.createdAt)}
                          </p>
                        </div>
                      </div>
                    );
                  })
                )}

                {typingUserId === activePartner.id && (
                  <div className="flex justify-start">
                    <div className="rounded-2xl rounded-bl-md border border-slate-200/70 bg-white px-4 py-2.5 text-xs font-medium text-slate-500">
                      {activePartner.name.split(' ')[0]} is typing...
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Quick-Send Virtual Gifts Bar */}
              <div className="border-t border-slate-100 bg-white px-3 py-2.5 sm:px-4">
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                  <span className="inline-flex shrink-0 items-center gap-1 pr-1 text-[11px] font-semibold text-slate-500">
                    <Gift className="h-3.5 w-3.5 text-[#e11d48]" />
                    Gifts:
                  </span>
                  {GIFT_OPTIONS.map((gift) => (
                    <button
                      key={gift.id}
                      type="button"
                      onClick={() => onSendGift(activePartner.id, gift)}
                      className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 transition-colors hover:border-rose-300 hover:bg-rose-50 hover:text-[#e11d48] cursor-pointer"
                    >
                      <span aria-hidden="true">{gift.emoji}</span>
                      <span>{gift.name}</span>
                      <span className="text-slate-500 tabular-nums">({gift.cost})</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Message Composer */}
              {partnerRequiresMatch ? (
                <div className="flex items-center justify-center gap-2 border-t border-slate-100 bg-amber-50 px-4 py-3.5 text-xs font-semibold text-amber-900">
                  <Lock className="h-4 w-4 text-amber-600 shrink-0" />
                  <span>
                    {activePartner.name.split(' ')[0]} only accepts messages from Mutual Matches. Like them in Meet Me first!
                  </span>
                </div>
              ) : (
                <form
                  onSubmit={handleSubmit}
                  className="flex items-center gap-2 border-t border-slate-100 bg-white px-3 py-3 sm:px-4"
                >
                  <input
                    type="text"
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder={`Message ${activePartner.name.split(' ')[0]}...`}
                    className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#2563eb] focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
                  />
                  <button
                    type="submit"
                    disabled={!draft.trim()}
                    className={`inline-flex h-[42px] shrink-0 items-center gap-1.5 rounded-xl px-4 text-sm font-semibold transition-colors ${
                      draft.trim()
                        ? 'bg-[#e11d48] text-white hover:bg-rose-700 cursor-pointer'
                        : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    <Send className="h-4 w-4" />
                    <span className="hidden sm:inline">Send</span>
                  </button>
                </form>
              )}
            </>
          ) : (
            <div className="flex h-full items-center justify-center p-6 text-sm text-slate-500">
              Select a member on the left to start chatting.
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
