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
  lastReadByPair: Record<string, number>;
  selectedUserId: string | null;
  typingUserId: string | null;
  onSelectUser: (userId: string) => void;
  onSendMessage: (recipientId: string, text: string) => void;
  onSendGift: (recipientId: string, gift: GiftOption) => void;
  onToggleReaction: (messageId: string, emoji: string) => void;
  onViewProfile: (userId: string) => void;
  onBlockUser: (userId: string) => void;
  onReportUser: (userId: string) => void;
}

const QUICK_REACTIONS = ['❤️', '😊', '🔥', '👍'];

export function MessagesPage({
  users,
  activeUser,
  messages,
  matches,
  lastReadByPair,
  selectedUserId,
  typingUserId,
  onSelectUser,
  onSendMessage,
  onSendGift,
  onToggleReaction,
  onViewProfile,
  onBlockUser,
  onReportUser,
}: MessagesPageProps) {
  const [draft, setDraft] = useState('');
  const [mobileShowChat, setMobileShowChat] = useState(Boolean(selectedUserId));
  const [safetyMenuOpen, setSafetyMenuOpen] = useState(false);
  const [openReactionMsgId, setOpenReactionMsgId] = useState<string | null>(null);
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

  const getUnreadCountForUser = (partnerId: string): number => {
    if (partnerId === activePartnerId && mobileShowChat) return 0;
    const readAt = lastReadByPair[`${activeUser.id}:${partnerId}`] ?? 0;
    return messages.filter(
      (m) =>
        m.senderId === partnerId &&
        m.receiverId === activeUser.id &&
        m.createdAt > readAt
    ).length;
  };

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
    setOpenReactionMsgId(null);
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
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
          Messages
        </h1>
        <p className="text-sm text-slate-500">
          Chat locally, react with emojis, or send a virtual gift directly in the thread.
        </p>
      </div>

      <div className="grid min-h-[560px] overflow-hidden rounded-2xl border border-slate-200 bg-white lg:h-[640px] lg:grid-cols-[300px_minmax(0,1fr)]">
        {/* Left Conversations List */}
        <aside
          className={`flex flex-col border-r border-slate-200 ${
            mobileShowChat ? 'hidden lg:flex' : 'flex'
          }`}
        >
          <div className="border-b border-slate-100 px-4 py-3 text-xs font-bold text-slate-500">
            Conversations ({otherUsers.length})
          </div>
          <div className="flex-1 divide-y divide-slate-100 overflow-y-auto">
            {otherUsers.map((user) => {
              const pairMsgs = messages
                .filter(
                  (m) =>
                    (m.senderId === activeUser.id && m.receiverId === user.id) ||
                    (m.senderId === user.id && m.receiverId === activeUser.id)
                )
                .sort((a, b) => b.createdAt - a.createdAt);
              const lastMsg = pairMsgs[0];
              const unread = getUnreadCountForUser(user.id);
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
                  className={`flex w-full items-center gap-3 px-4 py-3 text-left transition-colors cursor-pointer ${
                    isSelected ? 'bg-[#fff1f2]' : 'hover:bg-slate-50'
                  }`}
                >
                  <Avatar
                    src={user.avatar}
                    name={user.name}
                    className="h-11 w-11 shrink-0 rounded-full"
                    online={isUserVisiblyOnline(user)}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p
                        className={`truncate text-sm ${
                          unread > 0 || isSelected
                            ? 'font-bold text-slate-900'
                            : 'font-semibold text-slate-800'
                        }`}
                      >
                        {user.name}
                        {isMatch && (
                          <span className="ml-1 text-xs text-[#e11d48]" title="Mutual match">
                            ♥
                          </span>
                        )}
                      </p>
                      {lastMsg && (
                        <span className="shrink-0 text-[11px] text-slate-400 tabular-nums">
                          {formatRelativeTime(lastMsg.createdAt)}
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 flex items-center justify-between gap-2">
                      <p
                        className={`truncate text-xs ${
                          unread > 0 ? 'font-semibold text-slate-800' : 'text-slate-500'
                        }`}
                      >
                        {lastMsg
                          ? lastMsg.gift
                            ? `${lastMsg.gift.emoji} Sent ${lastMsg.gift.name}`
                            : lastMsg.kind === 'wink'
                            ? 'Sent a wink'
                            : lastMsg.kind === 'flirt'
                            ? lastMsg.text
                            : lastMsg.text
                          : `${user.city} · Start chatting`}
                      </p>
                      {unread > 0 && (
                        <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-[#e11d48] px-1.5 text-[10px] font-bold text-white tabular-nums">
                          {unread}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Right Live Chat Pane */}
        <div
          className={`flex min-h-0 flex-col ${
            mobileShowChat ? 'flex' : 'hidden lg:flex'
          }`}
        >
          {activePartner ? (
            <>
              <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setMobileShowChat(false)}
                    aria-label="Back to conversations"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-600 lg:hidden cursor-pointer"
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onViewProfile(activePartner.id)}
                    className="flex min-w-0 items-center gap-2.5 text-left cursor-pointer"
                  >
                    <Avatar
                      src={activePartner.avatar}
                      name={activePartner.name}
                      className="h-10 w-10 rounded-full"
                      online={isUserVisiblyOnline(activePartner)}
                    />
                    <div className="min-w-0">
                      <p className="truncate font-display text-sm font-bold text-slate-900">
                        {activePartner.name}, {activePartner.age}
                      </p>
                      <p className="truncate text-xs text-slate-500">
                        {activePartner.city} ·{' '}
                        {isUserVisiblyOnline(activePartner) ? 'Online now' : 'Offline'}
                      </p>
                    </div>
                  </button>
                </div>

                <div className="relative flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onViewProfile(activePartner.id)}
                    className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-[#fff1f2] hover:text-[#e11d48] cursor-pointer"
                  >
                    View Profile
                  </button>
                  <button
                    type="button"
                    onClick={() => setSafetyMenuOpen((prev) => !prev)}
                    aria-label="Safety options"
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
                        className="flex w-full items-center gap-2 px-3.5 py-2.5 text-left text-xs font-semibold text-slate-700 hover:bg-[#fff1f2] hover:text-[#e11d48] cursor-pointer"
                      >
                        <Ban className="h-3.5 w-3.5" />
                        Block User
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
                        Report Profile
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Message Thread */}
              <div className="flex-1 space-y-3 overflow-y-auto bg-[#f8f9fb] p-4">
                {threadMessages.length === 0 ? (
                  <div className="flex h-full flex-col items-center justify-center px-6 text-center">
                    <Avatar
                      src={activePartner.avatar}
                      name={activePartner.name}
                      className="h-16 w-16 rounded-full"
                    />
                    <p className="mt-3 font-display text-base font-bold text-slate-900">
                      Say hello to {activePartner.name.split(' ')[0]}
                    </p>
                    <p className="mt-1 max-w-xs text-xs text-slate-500">
                      Write a message or send a virtual gift using the bar below.
                    </p>
                  </div>
                ) : (
                  threadMessages.map((msg) => {
                    const isMine = msg.senderId === activeUser.id;
                    const giftMeta = msg.gift
                      ? GIFT_OPTIONS.find((g) => g.id === msg.gift?.id)
                      : null;
                    const reactionEntries = Object.entries(msg.reactions ?? {}).filter(
                      ([, ids]) => ids.length > 0
                    );
                    const pickerOpen = openReactionMsgId === msg.id;

                    return (
                      <div
                        key={msg.id}
                        className={`group flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                      >
                        <div className="flex items-end gap-1.5 max-w-[82%]">
                          {isMine && (
                            <button
                              type="button"
                              onClick={() =>
                                setOpenReactionMsgId((prev) => (prev === msg.id ? null : msg.id))
                              }
                              aria-label="Add reaction"
                              className="opacity-0 transition-opacity group-hover:opacity-100 focus:opacity-100 rounded-full border border-slate-200 bg-white px-1.5 py-0.5 text-[11px] text-slate-500 hover:bg-[#fff1f2] cursor-pointer"
                            >
                              +
                            </button>
                          )}

                          {msg.gift && giftMeta ? (
                            <div
                              className={`rounded-2xl border p-3.5 ${giftMeta.cardBg} ${giftMeta.cardBorder} ${giftMeta.cardText}`}
                            >
                              <div className="flex items-center gap-2.5">
                                <span className="text-2xl leading-none" aria-hidden="true">
                                  {msg.gift.emoji}
                                </span>
                                <div>
                                  <p className="text-[11px] font-semibold opacity-75">
                                    {isMine ? 'You sent a gift' : 'Gift received'}
                                  </p>
                                  <p className="font-display text-sm font-bold">
                                    {msg.gift.name}
                                  </p>
                                </div>
                              </div>
                              <p className="mt-1.5 text-xs opacity-90">{msg.text}</p>
                              <p className="mt-1.5 text-[10px] opacity-70 tabular-nums">
                                {msg.gift.cost} coins · {formatRelativeTime(msg.createdAt)}
                              </p>
                            </div>
                          ) : msg.kind === 'wink' ? (
                            <div className="rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-medium text-slate-800">
                              <p>{msg.text}</p>
                              <p className="mt-0.5 text-[10px] text-slate-400 tabular-nums">
                                Wink · {formatRelativeTime(msg.createdAt)}
                              </p>
                            </div>
                          ) : (
                            <div
                              onClick={() =>
                                setOpenReactionMsgId((prev) => (prev === msg.id ? null : msg.id))
                              }
                              className={`cursor-pointer rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                                isMine
                                  ? 'bg-[#e11d48] text-white rounded-br-md'
                                  : 'border border-slate-200 bg-white text-slate-800 rounded-bl-md'
                              }`}
                            >
                              <p>{msg.text}</p>
                              <p
                                className={`mt-1 text-[10px] tabular-nums ${
                                  isMine ? 'text-rose-100' : 'text-slate-400'
                                }`}
                              >
                                {formatRelativeTime(msg.createdAt)}
                              </p>
                            </div>
                          )}

                          {!isMine && (
                            <button
                              type="button"
                              onClick={() =>
                                setOpenReactionMsgId((prev) => (prev === msg.id ? null : msg.id))
                              }
                              aria-label="Add reaction"
                              className="opacity-0 transition-opacity group-hover:opacity-100 focus:opacity-100 rounded-full border border-slate-200 bg-white px-1.5 py-0.5 text-[11px] text-slate-500 hover:bg-[#fff1f2] cursor-pointer"
                            >
                              +
                            </button>
                          )}
                        </div>

                        {/* Quick Reaction Picker */}
                        {pickerOpen && (
                          <div className="mt-1 flex items-center gap-1 rounded-full border border-slate-200 bg-white px-1.5 py-1 shadow-sm">
                            {QUICK_REACTIONS.map((emoji) => (
                              <button
                                key={emoji}
                                type="button"
                                onClick={() => {
                                  onToggleReaction(msg.id, emoji);
                                  setOpenReactionMsgId(null);
                                }}
                                className="flex h-7 w-7 items-center justify-center rounded-full text-sm transition-transform hover:scale-110 hover:bg-[#fff1f2] cursor-pointer"
                              >
                                {emoji}
                              </button>
                            ))}
                          </div>
                        )}

                        {/* Active Reactions */}
                        {reactionEntries.length > 0 && (
                          <div className="mt-1 flex flex-wrap gap-1">
                            {reactionEntries.map(([emoji, userIds]) => {
                              const reactedByMe = userIds.includes(activeUser.id);
                              return (
                                <button
                                  key={emoji}
                                  type="button"
                                  onClick={() => onToggleReaction(msg.id, emoji)}
                                  className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium tabular-nums cursor-pointer ${
                                    reactedByMe
                                      ? 'border-rose-200 bg-[#fff1f2] text-[#e11d48]'
                                      : 'border-slate-200 bg-white text-slate-600'
                                  }`}
                                >
                                  <span>{emoji}</span>
                                  <span>{userIds.length}</span>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}

                {typingUserId === activePartner.id && (
                  <div className="flex justify-start">
                    <div className="rounded-2xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-500">
                      {activePartner.name.split(' ')[0]} is typing...
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Quick-Send Virtual Gifts Strip */}
              <div className="border-t border-slate-100 bg-white px-3 py-2">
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
                      className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:border-rose-200 hover:bg-[#fff1f2] hover:text-[#e11d48] cursor-pointer"
                    >
                      <span aria-hidden="true">{gift.emoji}</span>
                      <span>{gift.name}</span>
                      <span className="tabular-nums text-slate-500">({gift.cost})</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Composer */}
              {partnerRequiresMatch ? (
                <div className="flex items-center justify-center gap-2 border-t border-slate-100 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-900">
                  <Lock className="h-4 w-4 shrink-0 text-amber-600" />
                  <span>
                    {activePartner.name.split(' ')[0]} only accepts messages from Mutual Matches.
                  </span>
                </div>
              ) : (
                <form
                  onSubmit={handleSubmit}
                  className="flex items-center gap-2 border-t border-slate-100 bg-white px-3 py-2.5"
                >
                  <input
                    type="text"
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder={`Message ${activePartner.name.split(' ')[0]}...`}
                    className="h-10 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#e11d48] focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-100"
                  />
                  <button
                    type="submit"
                    disabled={!draft.trim()}
                    className={`inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl px-4 text-sm font-semibold transition-colors ${
                      draft.trim()
                        ? 'bg-[#e11d48] text-white hover:bg-[#be123c] cursor-pointer'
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
              Select a conversation on the left to start chatting.
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
