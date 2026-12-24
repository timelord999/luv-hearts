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
  const composerRef = useRef<HTMLInputElement | null>(null);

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

  const incomingCount = useMemo(
    () =>
      otherUsers.filter((u) => {
        const last = messages
          .filter(
            (m) =>
              (m.senderId === activeUser.id && m.receiverId === u.id) ||
              (m.senderId === u.id && m.receiverId === activeUser.id)
          )
          .sort((a, b) => b.createdAt - a.createdAt)[0];
        return last?.senderId === u.id;
      }).length,
    [otherUsers, messages, activeUser.id]
  );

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
    <section className="text-[12px] text-[#333333]">
      <div className="overflow-hidden rounded-[3px] border border-[#d4d4d4] bg-white">
        {/* Classic Tagged Box Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#d4d4d4] bg-gradient-to-b from-[#f9f9f9] to-[#ececec] px-2.5 py-1.5">
          <span className="font-bold text-[#222222]">
            Messages Inbox ({otherUsers.length} Conversations
            {incomingCount > 0 ? ` · ${incomingCount} To Reply` : ''})
          </span>
          <button
            type="button"
            onClick={() => composerRef.current?.focus()}
            className="rounded-[2px] border border-[#cc6600] bg-gradient-to-b from-[#ff9900] to-[#e67300] px-2.5 py-1 text-[11px] font-bold text-white hover:from-[#e67300] hover:to-[#cc6600] cursor-pointer"
          >
            + New Message
          </button>
        </div>

        {/* 2-Pane Classic Mail Layout */}
        <div className="grid min-h-[540px] lg:h-[600px] lg:grid-cols-[290px_minmax(0,1fr)]">
          {/* Left Conversations Pane */}
          <aside
            className={`flex flex-col border-r border-[#d4d4d4] ${
              mobileShowChat ? 'hidden lg:flex' : 'flex'
            }`}
          >
            <div className="border-b border-[#eeeeee] bg-[#fafafa] px-2.5 py-1.5 text-[11px] font-bold text-[#555555]">
              Inbox
            </div>
            <div className="flex-1 overflow-y-auto divide-y divide-[#eeeeee]">
              {otherUsers.map((user) => {
                const pairMsgs = messages
                  .filter(
                    (m) =>
                      (m.senderId === activeUser.id && m.receiverId === user.id) ||
                      (m.senderId === user.id && m.receiverId === activeUser.id)
                  )
                  .sort((a, b) => b.createdAt - a.createdAt);
                const lastMsg = pairMsgs[0];
                const hasUnread = Boolean(lastMsg && lastMsg.senderId === user.id && user.id !== activePartnerId);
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
                    className={`flex w-full items-center gap-2.5 px-2.5 py-2 text-left transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#fff3f8] border-l-2 border-l-[#ff4d88]'
                        : hasUnread
                        ? 'bg-[#fff8fb] hover:bg-[#f5f5f5]'
                        : 'hover:bg-[#f5f5f5]'
                    }`}
                  >
                    <Avatar
                      src={user.avatar}
                      name={user.name}
                      className="h-9 w-9 shrink-0 rounded-none border border-[#cccccc]"
                      online={isUserVisiblyOnline(user)}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1.5">
                        <p className={`truncate text-[12px] ${hasUnread || isSelected ? 'font-bold text-[#0066cc]' : 'font-semibold text-[#333333]'}`}>
                          {user.name}
                          {isMatch && (
                            <span className="ml-1 text-[10px]" title="Mutual match">
                              💖
                            </span>
                          )}
                        </p>
                        {lastMsg && (
                          <span className="shrink-0 text-[10px] text-[#777777] tabular-nums">
                            {formatRelativeTime(lastMsg.createdAt)}
                          </span>
                        )}
                      </div>
                      <p className={`mt-0.5 truncate text-[11px] ${hasUnread ? 'font-bold text-[#222222]' : 'text-[#666666]'}`}>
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

          {/* Right Thread Pane */}
          <div
            className={`flex flex-col min-h-0 ${
              mobileShowChat ? 'flex' : 'hidden lg:flex'
            }`}
          >
            {activePartner ? (
              <>
                <div className="flex items-center justify-between gap-2 border-b border-[#e0e0e0] bg-[#fafafa] px-3 py-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <button
                      type="button"
                      onClick={() => setMobileShowChat(false)}
                      aria-label="Back to conversations"
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[2px] border border-[#cccccc] bg-white text-[#444444] lg:hidden cursor-pointer"
                    >
                      <ArrowLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onViewProfile(activePartner.id)}
                      className="flex items-center gap-2 min-w-0 text-left cursor-pointer"
                    >
                      <Avatar
                        src={activePartner.avatar}
                        name={activePartner.name}
                        className="h-8 w-8 rounded-none border border-[#cccccc]"
                        online={isUserVisiblyOnline(activePartner)}
                      />
                      <div className="min-w-0 leading-tight">
                        <p className="truncate font-bold text-[#0066cc] hover:underline">
                          {activePartner.name}, {activePartner.age}
                        </p>
                        <p className="truncate text-[10px] text-[#666666]">
                          {activePartner.city} ·{' '}
                          {isUserVisiblyOnline(activePartner) ? 'Online now' : 'Offline'}
                        </p>
                      </div>
                    </button>
                  </div>

                  <div className="relative flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onViewProfile(activePartner.id)}
                      className="rounded-[2px] border border-[#bbbbbb] bg-gradient-to-b from-white to-[#e6e6e6] px-2.5 py-1 text-[11px] font-bold text-[#333333] hover:bg-[#e0e0e0] cursor-pointer"
                    >
                      View Profile
                    </button>
                    <button
                      type="button"
                      onClick={() => setSafetyMenuOpen((prev) => !prev)}
                      aria-label="Conversation safety options"
                      className="flex h-7 w-7 items-center justify-center rounded-[2px] border border-[#bbbbbb] bg-white text-[#555555] hover:bg-[#f2f2f2] cursor-pointer"
                    >
                      <MoreVertical className="h-3.5 w-3.5" />
                    </button>

                    {safetyMenuOpen && (
                      <div className="absolute right-0 top-8 z-20 w-40 overflow-hidden rounded-[2px] border border-[#cccccc] bg-white shadow-md">
                        <button
                          type="button"
                          onClick={() => {
                            setSafetyMenuOpen(false);
                            onBlockUser(activePartner.id);
                          }}
                          className="flex w-full items-center gap-1.5 px-3 py-2 text-left text-[11px] font-bold text-[#333333] hover:bg-[#fff8fb] hover:text-[#e11d48] cursor-pointer"
                        >
                          <Ban className="h-3 w-3" />
                          Block User
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setSafetyMenuOpen(false);
                            onReportUser(activePartner.id);
                          }}
                          className="flex w-full items-center gap-1.5 border-t border-[#eeeeee] px-3 py-2 text-left text-[11px] font-bold text-[#333333] hover:bg-amber-50 hover:text-amber-700 cursor-pointer"
                        >
                          <AlertTriangle className="h-3 w-3" />
                          Report Profile
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Messages Stream */}
                <div className="flex-1 space-y-2.5 overflow-y-auto bg-[#f7f7f7] p-3">
                  {threadMessages.length === 0 ? (
                    <div className="flex h-full flex-col items-center justify-center text-center px-4">
                      <Avatar
                        src={activePartner.avatar}
                        name={activePartner.name}
                        className="h-14 w-14 rounded-none border border-[#cccccc]"
                      />
                      <p className="mt-2 font-bold text-[#222222]">
                        Break the ice with {activePartner.name.split(' ')[0]}
                      </p>
                      <p className="mt-0.5 max-w-xs text-[11px] text-[#666666]">
                        Send a message or click one of the virtual gifts below!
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
                          <div key={msg.id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                            <div className={`max-w-[260px] rounded-[3px] border p-3 ${giftMeta.cardBg} ${giftMeta.cardBorder} ${giftMeta.cardText}`}>
                              <div className="flex items-center gap-2.5">
                                <span className="text-2xl leading-none" aria-hidden="true">
                                  {msg.gift.emoji}
                                </span>
                                <div>
                                  <p className="text-[10px] font-bold opacity-75">
                                    {isMine ? 'You sent a gift' : 'Gift received'}
                                  </p>
                                  <p className="text-[13px] font-bold">{msg.gift.name}</p>
                                </div>
                              </div>
                              <p className="mt-1.5 text-[11px] opacity-90">{msg.text}</p>
                              <div className="mt-1.5 flex items-center justify-between text-[10px] opacity-70 tabular-nums">
                                <span>🪙 {msg.gift.cost.toLocaleString()}</span>
                                <span>{formatRelativeTime(msg.createdAt)}</span>
                              </div>
                            </div>
                          </div>
                        );
                      }

                      if (msg.kind === 'wink') {
                        return (
                          <div key={msg.id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                            <div className="inline-flex items-center gap-2 rounded-[3px] border border-blue-200 bg-blue-50 px-3 py-2 text-[11px] font-bold text-blue-900">
                              <span className="text-base" aria-hidden="true">😉</span>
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
                          <div key={msg.id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                            <div className="max-w-[270px] rounded-[3px] border border-[#f5c6df] bg-[#fff8fb] p-3 text-rose-950">
                              <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#d62d66]">
                                <span aria-hidden="true">💘</span>
                                <span>Luv-Flirt</span>
                              </div>
                              <p className="mt-1 text-[12px] font-semibold">&ldquo;{msg.text}&rdquo;</p>
                              <div className="mt-1.5 flex items-center justify-between text-[10px] text-rose-700/80 tabular-nums">
                                <span>🪙 {msg.flirtCost ?? 10} Gold</span>
                                <span>{formatRelativeTime(msg.createdAt)}</span>
                              </div>
                            </div>
                          </div>
                        );
                      }

                      return (
                        <div key={msg.id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                          <div
                            className={`max-w-[78%] rounded-[3px] border px-3 py-2 text-[12px] leading-snug ${
                              isMine
                                ? 'border-[#0052a3] bg-[#0066cc] text-white'
                                : 'border-[#d4d4d4] bg-white text-[#333333]'
                            }`}
                          >
                            <p>{msg.text}</p>
                            <p className={`mt-1 text-[10px] tabular-nums ${isMine ? 'text-blue-100' : 'text-[#888888]'}`}>
                              {formatRelativeTime(msg.createdAt)}
                            </p>
                          </div>
                        </div>
                      );
                    })
                  )}

                  {typingUserId === activePartner.id && (
                    <div className="flex justify-start">
                      <div className="rounded-[3px] border border-[#d4d4d4] bg-white px-3 py-1.5 text-[11px] text-[#666666]">
                        {activePartner.name.split(' ')[0]} is typing...
                      </div>
                    </div>
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {/* Quick-Send Virtual Gifts Bar */}
                <div className="border-t border-[#e0e0e0] bg-[#fafafa] px-2.5 py-2">
                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                    <span className="inline-flex shrink-0 items-center gap-1 pr-1 text-[11px] font-bold text-[#555555]">
                      <Gift className="h-3.5 w-3.5 text-[#d62d66]" />
                      Gifts:
                    </span>
                    {GIFT_OPTIONS.map((gift) => (
                      <button
                        key={gift.id}
                        type="button"
                        onClick={() => onSendGift(activePartner.id, gift)}
                        className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-[2px] border border-[#cccccc] bg-white px-2 py-1 text-[11px] font-bold text-[#333333] hover:border-[#ff4d88] hover:bg-[#fff8fb] cursor-pointer"
                      >
                        <span aria-hidden="true">{gift.emoji}</span>
                        <span>{gift.name}</span>
                        <span className="font-normal text-[#2a8a00] tabular-nums">
                          ({gift.cost})
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Composer */}
                {partnerRequiresMatch ? (
                  <div className="flex items-center justify-center gap-1.5 border-t border-[#d4d4d4] bg-amber-50 px-3 py-2.5 text-[11px] font-bold text-amber-900">
                    <Lock className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                    <span>
                      {activePartner.name.split(' ')[0]} only accepts messages from Mutual Matches. Like them in Meet Me first!
                    </span>
                  </div>
                ) : (
                  <form
                    onSubmit={handleSubmit}
                    className="flex items-center gap-2 border-t border-[#d4d4d4] bg-white px-2.5 py-2"
                  >
                    <input
                      ref={composerRef}
                      type="text"
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                      placeholder={`Write a message to ${activePartner.name.split(' ')[0]}...`}
                      className="flex-1 rounded-[2px] border border-[#bbbbbb] bg-white px-2.5 py-1.5 text-[12px] text-[#333333] focus:border-[#ff4d88] focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={!draft.trim()}
                      className={`inline-flex shrink-0 items-center gap-1 rounded-[2px] border px-3.5 py-1.5 text-[11px] font-bold ${
                        draft.trim()
                          ? 'border-[#cc6600] bg-gradient-to-b from-[#ff9900] to-[#e67300] text-white hover:from-[#e67300] hover:to-[#cc6600] cursor-pointer'
                          : 'border-[#cccccc] bg-[#e6e6e6] text-[#999999] cursor-not-allowed'
                      }`}
                    >
                      <Send className="h-3.5 w-3.5" />
                      Send
                    </button>
                  </form>
                )}
              </>
            ) : (
              <div className="flex h-full items-center justify-center p-6 text-[12px] text-[#777777]">
                Select a conversation on the left to start chatting.
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
