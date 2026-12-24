import { useEffect, useRef, useState } from 'react';
import {
  Bell,
  ChevronDown,
  LogOut,
  Mail,
  Palette,
  ShieldCheck,
  User,
  UserCog,
  Users,
} from 'lucide-react';
import type { ProfileSubTab, TopTabId, UserProfile } from '../types';
import { formatRelativeTime, isUserVisiblyOnline } from '../utils/storage';
import { Avatar } from './Avatar';
import { CashDisplay } from './CashDisplay';

export interface SubNavItem {
  id: string;
  label: string;
  badge?: number;
}

export interface HeaderNotification {
  id: string;
  icon: string;
  text: string;
  createdAt: number;
  unread: boolean;
  onClick: () => void;
}

interface HeaderProps {
  activeTab: TopTabId;
  activeSubTab: string;
  subNavItems: SubNavItem[];
  onSelectTab: (tab: TopTabId) => void;
  onSelectSubTab: (subTabId: string) => void;
  onGoToProfileSubTab: (sub: ProfileSubTab) => void;
  activeUser: UserProfile;
  unreadMessageCount: number;
  notifications: HeaderNotification[];
  unreadNotificationCount: number;
  onMarkNotificationsRead: () => void;
  onOpenAccountModal: () => void;
  onOpenCoinStore: () => void;
  freeLuvRemaining: number;
  onGoToLuv: () => void;
  onGoToMessages: () => void;
  onLogout?: () => void;
}

const TOP_NAV_ITEMS: { id: TopTabId; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'browse', label: 'Browse' },
  { id: 'messages', label: 'Messages' },
  { id: 'meet', label: 'Meet Me' },
  { id: 'luv', label: 'Luv' },
  { id: 'pets', label: 'Pets' },
  { id: 'profile', label: 'Profile' },
];

export function Header({
  activeTab,
  activeSubTab,
  subNavItems,
  onSelectTab,
  onSelectSubTab,
  onGoToProfileSubTab,
  activeUser,
  unreadMessageCount,
  notifications,
  unreadNotificationCount,
  onMarkNotificationsRead,
  onOpenAccountModal,
  onOpenCoinStore,
  freeLuvRemaining,
  onGoToLuv,
  onGoToMessages,
  onLogout,
}: HeaderProps) {
  const [notifOpen, setNotifOpen] = useState(false);
  const [avatarMenuOpen, setAvatarMenuOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement | null>(null);
  const avatarMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      const target = e.target as Node;
      if (notifRef.current && !notifRef.current.contains(target)) {
        setNotifOpen(false);
      }
      if (avatarMenuRef.current && !avatarMenuRef.current.contains(target)) {
        setAvatarMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  return (
    <header className="sticky top-0 z-40 bg-white">
      {/* Primary Compact Top Bar (52px height, classic Tagged style) */}
      <div className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-[52px] max-w-7xl items-center justify-between gap-2 px-3 sm:px-5">
          {/* Left: Logo + Inline Pipe-Separated Primary Links */}
          <div className="flex min-w-0 items-center gap-3 lg:gap-4">
            <button
              type="button"
              onClick={() => onSelectTab('home')}
              className="flex shrink-0 items-center gap-1 whitespace-nowrap text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 rounded"
            >
              <span className="text-lg leading-none" aria-hidden="true">
                💖
              </span>
              <span className="font-display text-lg font-extrabold tracking-tight text-slate-900">
                Luv-<span className="text-[#e11d48]">Hearts</span>
              </span>
            </button>

            <nav
              aria-label="Primary navigation"
              className="hidden md:flex items-center whitespace-nowrap"
            >
              {TOP_NAV_ITEMS.map((item, idx) => {
                const isActive = activeTab === item.id;
                return (
                  <span key={item.id} className="inline-flex items-center">
                    {idx > 0 && (
                      <span
                        aria-hidden="true"
                        className="mx-1.5 text-slate-300 select-none text-xs"
                      >
                        |
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => onSelectTab(item.id)}
                      className={`whitespace-nowrap px-1.5 py-1 text-[13px] transition-colors cursor-pointer rounded ${
                        isActive
                          ? 'font-extrabold text-[#e11d48]'
                          : 'font-semibold text-slate-700 hover:text-[#2563eb]'
                      }`}
                    >
                      {item.label}
                    </button>
                  </span>
                );
              })}
            </nav>
          </div>

          {/* Right: Bell, Messages Envelope, Luvs Counter, Gold Counter, Avatar Dropdown */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {/* Notification Bell */}
            <div ref={notifRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((prev) => !prev);
                  setAvatarMenuOpen(false);
                }}
                aria-label="Notifications"
                title="Notifications"
                className="relative flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 hover:text-slate-950 cursor-pointer"
              >
                <Bell className="h-4 w-4" />
                {unreadNotificationCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#e11d48] px-1 text-[9px] font-bold text-white tabular-nums ring-2 ring-white">
                    {unreadNotificationCount > 9 ? '9+' : unreadNotificationCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 top-10 z-50 w-80 overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xl">
                  <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-3 py-2">
                    <span className="text-xs font-extrabold text-slate-900">
                      Notifications
                    </span>
                    {unreadNotificationCount > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          onMarkNotificationsRead();
                        }}
                        className="text-[11px] font-semibold text-[#2563eb] hover:underline cursor-pointer"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-72 divide-y divide-slate-100 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <p className="px-4 py-6 text-center text-xs text-slate-500">
                        You&apos;re all caught up!
                      </p>
                    ) : (
                      notifications.slice(0, 8).map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            setNotifOpen(false);
                            onMarkNotificationsRead();
                            n.onClick();
                          }}
                          className={`flex w-full items-start gap-2.5 px-3 py-2.5 text-left text-xs transition-colors hover:bg-slate-50 cursor-pointer ${
                            n.unread ? 'bg-rose-50/40' : ''
                          }`}
                        >
                          <span className="text-base leading-none shrink-0 mt-0.5" aria-hidden="true">
                            {n.icon}
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="leading-snug text-slate-800">{n.text}</p>
                            <p className="mt-0.5 text-[10px] text-slate-400">
                              {formatRelativeTime(n.createdAt)}
                            </p>
                          </div>
                          {n.unread && (
                            <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#e11d48]" />
                          )}
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Messages Envelope Icon */}
            <button
              type="button"
              onClick={onGoToMessages}
              aria-label="Messages"
              title="Messages Inbox"
              className="relative flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 hover:text-slate-950 cursor-pointer"
            >
              <Mail className="h-4 w-4" />
              {unreadMessageCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#2563eb] px-1 text-[9px] font-bold text-white tabular-nums ring-2 ring-white">
                  {unreadMessageCount > 9 ? '9+' : unreadMessageCount}
                </span>
              )}
            </button>

            {/* Live Free Luvs Counter */}
            <button
              type="button"
              onClick={onGoToLuv}
              title={`${freeLuvRemaining}/10 daily free Luvs remaining`}
              className="hidden sm:inline-flex h-8 shrink-0 items-center gap-1 whitespace-nowrap rounded-md border border-rose-200 bg-rose-50 px-2 text-xs font-bold text-[#e11d48] hover:bg-rose-100 cursor-pointer"
            >
              <span aria-hidden="true">💖</span>
              <span className="tabular-nums">{freeLuvRemaining}/10</span>
              <span className="hidden xl:inline font-semibold">Luvs</span>
            </button>

            {/* Live Pet Cash Counter */}
            <button
              id="header-cash"
              type="button"
              onClick={() => onSelectTab('pets')}
              title="Pet Cash balance — click to open Pets"
              className="hidden lg:inline-flex h-8 shrink-0 items-center gap-1 whitespace-nowrap rounded-md border border-emerald-200 bg-emerald-50 px-2 text-xs font-bold text-[#15803d] hover:bg-emerald-100 cursor-pointer"
            >
              <span aria-hidden="true">💵</span>
              <CashDisplay value={activeUser.petCash} />
            </button>

            {/* Live Gold Counter */}
            <button
              type="button"
              onClick={onOpenCoinStore}
              title="Gold balance — click to open Store"
              className="inline-flex h-8 shrink-0 items-center gap-1 whitespace-nowrap rounded-md border border-slate-800 bg-slate-900 px-2 text-xs font-bold text-white hover:bg-slate-800 cursor-pointer"
            >
              <span aria-hidden="true">🪙</span>
              <span className="tabular-nums">{activeUser.coins.toLocaleString()}</span>
            </button>

            {/* Mini Avatar Dropdown */}
            <div ref={avatarMenuRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setAvatarMenuOpen((prev) => !prev);
                  setNotifOpen(false);
                }}
                aria-label="Account menu"
                aria-expanded={avatarMenuOpen}
                className="flex h-8 shrink-0 items-center gap-1 rounded-md border border-slate-200 bg-white pl-0.5 pr-1.5 hover:bg-slate-50 cursor-pointer"
              >
                <Avatar
                  src={activeUser.avatar}
                  name={activeUser.name}
                  className="h-6 w-6 rounded"
                  online={isUserVisiblyOnline(activeUser)}
                />
                <ChevronDown className="h-3.5 w-3.5 text-slate-500" />
              </button>

              {avatarMenuOpen && (
                <div className="absolute right-0 top-10 z-50 w-52 overflow-hidden rounded-lg border border-slate-200 bg-white py-1 shadow-xl">
                  <div className="border-b border-slate-100 px-3 py-2">
                    <p className="truncate text-xs font-extrabold text-slate-900">
                      {activeUser.name}
                    </p>
                    <p className="text-[10px] text-slate-500">
                      {activeUser.age} · {activeUser.city}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setAvatarMenuOpen(false);
                      onGoToProfileSubTab('view');
                    }}
                    className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    <User className="h-3.5 w-3.5 text-[#2563eb]" />
                    View My Profile
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAvatarMenuOpen(false);
                      onGoToProfileSubTab('edit');
                    }}
                    className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    <UserCog className="h-3.5 w-3.5 text-slate-500" />
                    Edit Profile
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAvatarMenuOpen(false);
                      onGoToProfileSubTab('skin');
                    }}
                    className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    <Palette className="h-3.5 w-3.5 text-[#e11d48]" />
                    Customize Skin
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAvatarMenuOpen(false);
                      onGoToProfileSubTab('privacy');
                    }}
                    className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                    Privacy Settings
                  </button>
                  <div className="my-1 border-t border-slate-100" />
                  <button
                    type="button"
                    onClick={() => {
                      setAvatarMenuOpen(false);
                      onOpenAccountModal();
                    }}
                    className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-bold text-[#2563eb] hover:bg-blue-50 cursor-pointer"
                  >
                    <Users className="h-3.5 w-3.5" />
                    Switch Account
                  </button>
                  {onLogout && (
                    <button
                      type="button"
                      onClick={() => {
                        setAvatarMenuOpen(false);
                        onLogout();
                      }}
                      className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-semibold text-slate-600 hover:bg-rose-50 hover:text-[#e11d48] cursor-pointer"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      Log Out / Welcome Page
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Mobile Primary Nav Strip */}
        <nav
          aria-label="Mobile primary navigation"
          className="flex md:hidden items-center gap-1 overflow-x-auto no-scrollbar border-t border-slate-100 px-3 py-1"
        >
          {TOP_NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`shrink-0 whitespace-nowrap rounded px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                  isActive
                    ? 'bg-rose-50 font-bold text-[#e11d48]'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Contextual Secondary Sub-Navigation Bar (Light gray classic Tagged bar) */}
      <div className="border-b border-slate-300/80 bg-[#edf0f5]">
        <div className="mx-auto flex h-9 max-w-7xl items-center justify-between gap-4 overflow-x-auto no-scrollbar px-3 sm:px-5">
          <nav
            aria-label="Section sub-navigation"
            className="flex items-center whitespace-nowrap"
          >
            {subNavItems.map((sub, idx) => {
              const isActive = activeSubTab === sub.id;
              return (
                <span key={sub.id} className="inline-flex items-center">
                  {idx > 0 && (
                    <span
                      aria-hidden="true"
                      className="mx-2 text-slate-300 select-none text-[11px]"
                    >
                      |
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => onSelectSubTab(sub.id)}
                    className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded px-1.5 py-0.5 text-[12px] transition-colors cursor-pointer ${
                      isActive
                        ? 'font-extrabold text-[#2563eb] underline underline-offset-4 decoration-2'
                        : 'font-medium text-slate-700 hover:text-[#e11d48]'
                    }`}
                  >
                    <span>{sub.label}</span>
                    {typeof sub.badge === 'number' && sub.badge > 0 && (
                      <span
                        className={`inline-flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold tabular-nums ${
                          isActive
                            ? 'bg-[#2563eb] text-white'
                            : 'bg-slate-300/80 text-slate-800'
                        }`}
                      >
                        {sub.badge}
                      </span>
                    )}
                  </button>
                </span>
              );
            })}
          </nav>

          {/* Compact mobile Luvs readout */}
          <button
            type="button"
            onClick={onGoToLuv}
            className="sm:hidden shrink-0 whitespace-nowrap text-[11px] font-bold text-[#e11d48] tabular-nums cursor-pointer"
          >
            💖 {freeLuvRemaining}/10 Luvs
          </button>
        </div>
      </div>
    </header>
  );
}
