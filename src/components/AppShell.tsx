import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  Bell,
  ChevronDown,
  Coins,
  Compass,
  Eye,
  Flame,
  Gift,
  LogOut,
  Menu,
  MessageCircle,
  Moon,
  PawPrint,
  Search,
  Settings,
  Sun,
  User,
  UserCog,
  Users,
  X,
} from 'lucide-react';
import type { ProfileSubTab, TopTabId, UserProfile } from '../types';
import { formatRelativeTime, isUserVisiblyOnline } from '../utils/storage';
import { Avatar } from './Avatar';
import { CashDisplay } from './CashDisplay';
import type { HeaderNotification, SubNavItem } from './Header';

export type PrimarySectionId =
  | 'discover'
  | 'browse'
  | 'friends'
  | 'messages'
  | 'views'
  | 'gifts'
  | 'pets'
  | 'profile';

interface AppShellProps {
  activeTab: TopTabId;
  activeSubTab: string;
  subNavItems: SubNavItem[];
  onSelectSection: (section: PrimarySectionId) => void;
  onSelectSubTab: (subTabId: string) => void;
  onGoToProfileSubTab: (sub: ProfileSubTab) => void;
  activeUser: UserProfile;
  allUsers: UserProfile[];
  onViewProfile: (userId: string) => void;
  onToggleOnlineStatus: () => void;
  unreadMessageCount: number;
  pendingFriendsCount: number;
  profileViewsCount: number;
  notifications: HeaderNotification[];
  unreadNotificationCount: number;
  onMarkNotificationsRead: () => void;
  onOpenAccountModal: () => void;
  onOpenCoinStore: () => void;
  onLogout?: () => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  children: ReactNode;
}

function getActiveSection(tab: TopTabId, subTab: string): PrimarySectionId {
  if (tab === 'meet') return 'discover';
  if (tab === 'browse') return 'browse';
  if (tab === 'messages') return 'messages';
  if (tab === 'luv') return 'gifts';
  if (tab === 'pets') return 'pets';
  if (tab === 'profile') return 'profile';
  if (tab === 'home' && subTab === 'requests') return 'friends';
  if (tab === 'home' && (subTab === 'viewed' || subTab === 'luvs' || subTab === 'feed')) {
    return 'views';
  }
  return 'discover';
}

export function AppShell({
  activeTab,
  activeSubTab,
  subNavItems,
  onSelectSection,
  onSelectSubTab,
  onGoToProfileSubTab,
  activeUser,
  allUsers,
  onViewProfile,
  onToggleOnlineStatus,
  unreadMessageCount,
  pendingFriendsCount,
  profileViewsCount,
  notifications,
  unreadNotificationCount,
  onMarkNotificationsRead,
  onOpenAccountModal,
  onOpenCoinStore,
  onLogout,
  theme,
  onToggleTheme,
  children,
}: AppShellProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [avatarMenuOpen, setAvatarMenuOpen] = useState(false);
  const [moreDrawerOpen, setMoreDrawerOpen] = useState(false);

  const searchRef = useRef<HTMLDivElement | null>(null);
  const notifRef = useRef<HTMLDivElement | null>(null);
  const avatarMenuRef = useRef<HTMLDivElement | null>(null);

  const activeSection = getActiveSection(activeTab, activeSubTab);
  const isOnline = isUserVisiblyOnline(activeUser);
  const isDark = theme === 'dark';

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      const target = e.target as Node;
      if (searchRef.current && !searchRef.current.contains(target)) {
        setSearchFocused(false);
      }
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

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return allUsers
      .filter(
        (u) =>
          u.id !== activeUser.id &&
          (u.name.toLowerCase().includes(q) ||
            u.city.toLowerCase().includes(q) ||
            u.interests.some((tag) => tag.toLowerCase().includes(q)))
      )
      .slice(0, 6);
  }, [allUsers, activeUser.id, searchQuery]);

  const navItems: {
    id: PrimarySectionId;
    label: string;
    icon: typeof Flame;
    badge?: number;
  }[] = [
    { id: 'discover', label: 'Discover', icon: Flame },
    { id: 'browse', label: 'Browse', icon: Compass },
    {
      id: 'friends',
      label: 'Friends',
      icon: Users,
      badge: pendingFriendsCount > 0 ? pendingFriendsCount : undefined,
    },
    {
      id: 'messages',
      label: 'Messages',
      icon: MessageCircle,
      badge: unreadMessageCount > 0 ? unreadMessageCount : undefined,
    },
    {
      id: 'views',
      label: 'Profile Views',
      icon: Eye,
      badge: profileViewsCount > 0 ? profileViewsCount : undefined,
    },
    { id: 'gifts', label: 'Virtual Gifts', icon: Gift },
    { id: 'pets', label: 'Pets Game', icon: PawPrint },
  ];

  return (
    <div
      className={`min-h-screen flex flex-col transition-colors ${
        isDark ? 'bg-[#121316] text-[#f1f5f9]' : 'bg-[#f8fafc] text-[#0f172a]'
      }`}
    >
      {/* Persistent Top Header + Desktop Horizontal Navigation Bar */}
      <header
        className={`sticky top-0 z-40 border-b transition-colors ${
          isDark ? 'border-[#2a2d34] bg-[#1c1e22]' : 'border-[#e2e8f0] bg-white'
        }`}
      >
        <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-3 px-3 sm:px-5">
          {/* Left: Luv-hearts Wordmark */}
          <button
            type="button"
            onClick={() => onSelectSection('discover')}
            className="flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg px-1 py-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e11d48] cursor-pointer"
          >
            <svg
              width="26"
              height="26"
              viewBox="0 0 28 28"
              fill="none"
              aria-hidden="true"
              className="shrink-0"
            >
              <rect width="28" height="28" rx="8" fill="#E11D48" />
              <path
                d="M14 21.1l-1.05-.95C8.55 16.25 6 13.95 6 11.1 6 8.8 7.8 7 10.1 7c1.3 0 2.55.6 3.35 1.55L14 9.2l.55-.65C15.35 7.6 16.6 7 17.9 7 20.2 7 22 8.8 22 11.1c0 2.85-2.55 5.15-6.95 9.05L14 21.1z"
                fill="#FFFFFF"
              />
            </svg>
            <span
              className={`font-display text-[18px] font-bold tracking-tight ${
                isDark ? 'text-[#f1f5f9]' : 'text-slate-900'
              }`}
            >
              Luv-<span className="text-[#e11d48]">hearts</span>
            </span>
          </button>

          {/* Center: Quick Search Bar */}
          <div ref={searchRef} className="relative hidden md:block flex-1 max-w-md">
            <label htmlFor="global-member-search" className="sr-only">
              Search members by name, city, or interest
            </label>
            <Search
              className={`pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 ${
                isDark ? 'text-[#94a3b8]' : 'text-slate-400'
              }`}
            />
            <input
              id="global-member-search"
              type="search"
              value={searchQuery}
              onFocus={() => setSearchFocused(true)}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search people, cities, or interests..."
              className={`h-9 w-full rounded-lg border pl-9 pr-3 text-sm transition-colors focus:outline-none focus:ring-2 ${
                isDark
                  ? 'border-[#2a2d34] bg-[#121316] text-[#f1f5f9] placeholder:text-[#64748b] focus:border-[#22c55e] focus:bg-[#121316] focus:ring-[#22c55e]/20'
                  : 'border-slate-200 bg-slate-50 text-slate-900 placeholder:text-slate-400 focus:border-[#e11d48] focus:bg-white focus:ring-rose-100'
              }`}
            />

            {searchFocused && searchQuery.trim().length > 0 && (
              <div
                className={`absolute inset-x-0 top-11 z-50 overflow-hidden rounded-xl border shadow-lg ${
                  isDark ? 'border-[#2a2d34] bg-[#1c1e22]' : 'border-slate-200 bg-white'
                }`}
              >
                {searchResults.length === 0 ? (
                  <p
                    className={`px-4 py-3 text-xs ${
                      isDark ? 'text-[#94a3b8]' : 'text-slate-500'
                    }`}
                  >
                    No members match &ldquo;{searchQuery.trim()}&rdquo;.
                  </p>
                ) : (
                  <div className={isDark ? 'divide-y divide-[#2a2d34]' : 'divide-y divide-slate-100'}>
                    {searchResults.map((member) => (
                      <button
                        key={member.id}
                        type="button"
                        onClick={() => {
                          onViewProfile(member.id);
                          setSearchFocused(false);
                          setSearchQuery('');
                        }}
                        className={`flex w-full items-center gap-3 px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
                          isDark ? 'hover:bg-[#25282e]' : 'hover:bg-[#fff1f2]'
                        }`}
                      >
                        <Avatar
                          src={member.avatar}
                          name={member.name}
                          className="h-8 w-8 rounded-full"
                          online={isUserVisiblyOnline(member)}
                        />
                        <div className="min-w-0 flex-1">
                          <p
                            className={`truncate text-sm font-semibold ${
                              isDark ? 'text-[#f1f5f9]' : 'text-slate-900'
                            }`}
                          >
                            {member.name}, {member.age}
                          </p>
                          <p
                            className={`truncate text-xs ${
                              isDark ? 'text-[#94a3b8]' : 'text-slate-500'
                            }`}
                          >
                            {member.city} · {member.interests.slice(0, 2).join(', ')}
                          </p>
                        </div>
                        <CashDisplay
                          value={member.petValue}
                          className={`shrink-0 text-xs font-semibold ${
                            isDark ? 'text-[#fbbf24]' : 'text-emerald-700'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right Controls: Theme Toggle, Online Toggle, Notification Bell, Avatar Dropdown */}
          <div className="flex shrink-0 items-center gap-2">
            {/* Dark / Light Mode Toggle */}
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 ${
                isDark
                  ? 'border-[#2a2d34] bg-[#121316] text-[#fbbf24] hover:bg-[#25282e] focus-visible:ring-[#22c55e]'
                  : 'border-[#e2e8f0] bg-[#f8fafc] text-[#0f172a] hover:bg-slate-100 focus-visible:ring-[#e11d48]'
              }`}
            >
              {isDark ? (
                <>
                  <Sun className="h-4 w-4 shrink-0" />
                  <span className="hidden sm:inline">Light</span>
                </>
              ) : (
                <>
                  <Moon className="h-4 w-4 shrink-0 text-[#d97706]" />
                  <span className="hidden sm:inline">Dark</span>
                </>
              )}
            </button>

            {/* Online Status Toggle */}
            <button
              type="button"
              onClick={onToggleOnlineStatus}
              role="switch"
              aria-checked={isOnline}
              title={isOnline ? 'Visible as Online — click to appear hidden' : 'Hidden — click to appear Online'}
              className={`hidden sm:inline-flex h-9 items-center gap-2 rounded-lg border px-3 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 ${
                isDark
                  ? isOnline
                    ? 'border-[#22c55e]/40 bg-[#22c55e]/15 text-[#4ade80] hover:bg-[#22c55e]/25 focus-visible:ring-[#22c55e]'
                    : 'border-[#2a2d34] bg-[#121316] text-[#94a3b8] hover:bg-[#25282e] focus-visible:ring-[#22c55e]'
                  : isOnline
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 focus-visible:ring-[#e11d48]'
                    : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 focus-visible:ring-[#e11d48]'
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  isOnline ? 'bg-emerald-500' : isDark ? 'bg-[#64748b]' : 'bg-slate-400'
                }`}
              />
              <span>{isOnline ? 'Online' : 'Hidden'}</span>
            </button>

            {/* Notification Bell */}
            <div ref={notifRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((prev) => !prev);
                  setAvatarMenuOpen(false);
                }}
                aria-label="Notifications"
                className={`relative flex h-9 w-9 items-center justify-center rounded-lg border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 ${
                  isDark
                    ? 'border-[#2a2d34] bg-[#121316] text-[#cbd5e1] hover:bg-[#25282e] hover:text-[#22c55e] focus-visible:ring-[#22c55e]'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-[#fff1f2] hover:text-[#e11d48] focus-visible:ring-[#e11d48]'
                }`}
              >
                <Bell className="h-4 w-4" />
                {unreadNotificationCount > 0 && (
                  <span
                    className={`absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold text-white tabular-nums ring-2 ${
                      isDark ? 'bg-[#e11d48] ring-[#1c1e22]' : 'bg-[#e11d48] ring-white'
                    }`}
                  >
                    {unreadNotificationCount > 9 ? '9+' : unreadNotificationCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div
                  className={`absolute right-0 top-11 z-50 w-80 overflow-hidden rounded-xl border shadow-lg ${
                    isDark ? 'border-[#2a2d34] bg-[#1c1e22]' : 'border-slate-200 bg-white'
                  }`}
                >
                  <div
                    className={`flex items-center justify-between border-b px-4 py-2.5 ${
                      isDark ? 'border-[#2a2d34]' : 'border-slate-100'
                    }`}
                  >
                    <span
                      className={`text-xs font-bold ${
                        isDark ? 'text-[#f1f5f9]' : 'text-slate-900'
                      }`}
                    >
                      Notifications
                    </span>
                    {unreadNotificationCount > 0 && (
                      <button
                        type="button"
                        onClick={onMarkNotificationsRead}
                        className={`text-xs font-semibold hover:underline cursor-pointer ${
                          isDark ? 'text-[#22c55e]' : 'text-[#e11d48]'
                        }`}
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div
                    className={`max-h-72 divide-y overflow-y-auto ${
                      isDark ? 'divide-[#2a2d34]' : 'divide-slate-100'
                    }`}
                  >
                    {notifications.length === 0 ? (
                      <p
                        className={`px-4 py-6 text-center text-xs ${
                          isDark ? 'text-[#94a3b8]' : 'text-slate-500'
                        }`}
                      >
                        You&apos;re all caught up.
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
                          className={`flex w-full items-start gap-2.5 px-4 py-2.5 text-left text-xs transition-colors cursor-pointer ${
                            isDark
                              ? `hover:bg-[#25282e] ${n.unread ? 'bg-[#22c55e]/10' : ''}`
                              : `hover:bg-[#fff1f2] ${n.unread ? 'bg-rose-50/50' : ''}`
                          }`}
                        >
                          <span className="mt-0.5 text-sm leading-none shrink-0" aria-hidden="true">
                            {n.icon}
                          </span>
                          <div className="min-w-0 flex-1">
                            <p
                              className={`leading-snug ${
                                isDark ? 'text-[#f1f5f9]' : 'text-slate-800'
                              }`}
                            >
                              {n.text}
                            </p>
                            <p
                              className={`mt-0.5 text-[11px] ${
                                isDark ? 'text-[#94a3b8]' : 'text-slate-400'
                              }`}
                            >
                              {formatRelativeTime(n.createdAt)}
                            </p>
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Profile Avatar Dropdown */}
            <div ref={avatarMenuRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setAvatarMenuOpen((prev) => !prev);
                  setNotifOpen(false);
                }}
                aria-label="Open profile menu"
                aria-expanded={avatarMenuOpen}
                className={`flex h-9 shrink-0 items-center gap-1.5 rounded-lg border pl-1 pr-2 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 ${
                  isDark
                    ? 'border-[#2a2d34] bg-[#121316] hover:bg-[#25282e] focus-visible:ring-[#22c55e]'
                    : 'border-slate-200 bg-white hover:bg-[#fff1f2] focus-visible:ring-[#e11d48]'
                }`}
              >
                <Avatar
                  src={activeUser.avatar}
                  name={activeUser.name}
                  className="h-7 w-7 rounded-md"
                  online={isOnline}
                />
                <span
                  className={`hidden xl:inline max-w-[100px] truncate text-xs font-semibold ${
                    isDark ? 'text-[#f1f5f9]' : 'text-slate-800'
                  }`}
                >
                  {activeUser.name.split(' ')[0]}
                </span>
                <ChevronDown
                  className={`h-3.5 w-3.5 ${isDark ? 'text-[#94a3b8]' : 'text-slate-500'}`}
                />
              </button>

              {avatarMenuOpen && (
                <div
                  className={`absolute right-0 top-11 z-50 w-56 overflow-hidden rounded-xl border py-1 shadow-lg ${
                    isDark ? 'border-[#2a2d34] bg-[#1c1e22]' : 'border-slate-200 bg-white'
                  }`}
                >
                  <div
                    className={`border-b px-3.5 py-2.5 ${
                      isDark ? 'border-[#2a2d34]' : 'border-slate-100'
                    }`}
                  >
                    <p
                      className={`truncate text-sm font-bold ${
                        isDark ? 'text-[#f1f5f9]' : 'text-slate-900'
                      }`}
                    >
                      {activeUser.name}
                    </p>
                    <p className={`text-xs ${isDark ? 'text-[#94a3b8]' : 'text-slate-500'}`}>
                      {activeUser.age} · {activeUser.city}
                    </p>
                    <div
                      className={`mt-1.5 flex items-center gap-2 text-xs tabular-nums ${
                        isDark ? 'text-[#cbd5e1]' : 'text-slate-600'
                      }`}
                    >
                      <span>{activeUser.coins.toLocaleString()} coins</span>
                      <span aria-hidden="true">·</span>
                      <CashDisplay
                        value={activeUser.petCash}
                        className={`font-semibold ${
                          isDark ? 'text-[#fbbf24]' : 'text-emerald-700'
                        }`}
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setAvatarMenuOpen(false);
                      onGoToProfileSubTab('view');
                    }}
                    className={`flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs font-medium cursor-pointer ${
                      isDark
                        ? 'text-[#cbd5e1] hover:bg-[#25282e] hover:text-[#22c55e]'
                        : 'text-slate-700 hover:bg-[#fff1f2] hover:text-[#e11d48]'
                    }`}
                  >
                    <User className="h-4 w-4" />
                    My Profile
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAvatarMenuOpen(false);
                      onGoToProfileSubTab('edit');
                    }}
                    className={`flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs font-medium cursor-pointer ${
                      isDark
                        ? 'text-[#cbd5e1] hover:bg-[#25282e] hover:text-[#22c55e]'
                        : 'text-slate-700 hover:bg-[#fff1f2] hover:text-[#e11d48]'
                    }`}
                  >
                    <Settings className="h-4 w-4" />
                    Edit Profile &amp; Settings
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAvatarMenuOpen(false);
                      onOpenCoinStore();
                    }}
                    className={`flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs font-medium cursor-pointer ${
                      isDark
                        ? 'text-[#cbd5e1] hover:bg-[#25282e] hover:text-[#22c55e]'
                        : 'text-slate-700 hover:bg-[#fff1f2] hover:text-[#e11d48]'
                    }`}
                  >
                    <Coins className="h-4 w-4" />
                    Coins &amp; Store
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAvatarMenuOpen(false);
                      onOpenAccountModal();
                    }}
                    className={`flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs font-medium cursor-pointer ${
                      isDark
                        ? 'text-[#cbd5e1] hover:bg-[#25282e] hover:text-[#22c55e]'
                        : 'text-slate-700 hover:bg-[#fff1f2] hover:text-[#e11d48]'
                    }`}
                  >
                    <UserCog className="h-4 w-4" />
                    Switch Account
                  </button>
                  {onLogout && (
                    <button
                      type="button"
                      onClick={() => {
                        setAvatarMenuOpen(false);
                        onLogout();
                      }}
                      className={`flex w-full items-center gap-2.5 border-t px-3.5 py-2 text-left text-xs font-semibold cursor-pointer ${
                        isDark
                          ? 'border-[#2a2d34] text-[#f87171] hover:bg-[#25282e]'
                          : 'border-slate-100 text-[#e11d48] hover:bg-[#fff1f2]'
                      }`}
                    >
                      <LogOut className="h-4 w-4" />
                      Sign Out
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Desktop Top Navigation Row */}
        <div
          className={`hidden lg:block border-t ${
            isDark ? 'border-[#2a2d34] bg-[#17191d]' : 'border-slate-100 bg-white'
          }`}
        >
          <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-5 py-1.5">
            <nav
              aria-label="Primary navigation"
              className="flex items-center gap-1 overflow-x-auto no-scrollbar"
            >
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectSection(item.id)}
                    className={`relative flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 ${
                      isDark
                        ? isActive
                          ? 'bg-[#25282e] font-semibold text-[#22c55e] focus-visible:ring-[#22c55e]'
                          : 'text-[#94a3b8] hover:bg-[#25282e]/70 hover:text-[#f1f5f9] focus-visible:ring-[#22c55e]'
                        : isActive
                          ? 'bg-[#fff1f2] font-semibold text-[#e11d48] focus-visible:ring-[#e11d48]'
                          : 'text-slate-700 hover:bg-[#fff1f2] hover:text-[#e11d48] focus-visible:ring-[#e11d48]'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                    {item.badge !== undefined && (
                      <span
                        className={`tabular-nums text-[11px] font-bold ${
                          isDark
                            ? isActive
                              ? 'text-[#fbbf24]'
                              : 'text-[#94a3b8]'
                            : isActive
                              ? 'text-[#e11d48]'
                              : 'text-slate-500'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => onGoToProfileSubTab('edit')}
                className={`flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 ${
                  isDark
                    ? activeSection === 'profile'
                      ? 'bg-[#25282e] font-semibold text-[#22c55e] focus-visible:ring-[#22c55e]'
                      : 'text-[#94a3b8] hover:bg-[#25282e]/70 hover:text-[#f1f5f9] focus-visible:ring-[#22c55e]'
                    : activeSection === 'profile'
                      ? 'bg-[#fff1f2] font-semibold text-[#e11d48] focus-visible:ring-[#e11d48]'
                      : 'text-slate-700 hover:bg-[#fff1f2] hover:text-[#e11d48] focus-visible:ring-[#e11d48]'
                }`}
              >
                <Settings className="h-4 w-4 shrink-0" />
                <span>Settings</span>
              </button>
            </nav>

            {/* Compact Top Balances & Coins Button */}
            <div className="flex shrink-0 items-center gap-3 text-xs">
              <button
                type="button"
                onClick={onOpenCoinStore}
                className={`inline-flex items-center gap-1 whitespace-nowrap font-semibold tabular-nums cursor-pointer ${
                  isDark
                    ? 'text-[#fbbf24] hover:text-[#fcd34d]'
                    : 'text-[#d97706] hover:text-[#b45309]'
                }`}
                title="View Coins balance"
              >
                <Coins className={`h-3.5 w-3.5 ${isDark ? 'text-[#fbbf24]' : 'text-[#d97706]'}`} />
                <span>{activeUser.coins.toLocaleString()}</span>
              </button>
              <button
                type="button"
                onClick={() => onSelectSection('pets')}
                className={`inline-flex items-center gap-1 whitespace-nowrap font-semibold hover:underline tabular-nums cursor-pointer ${
                  isDark ? 'text-[#22c55e]' : 'text-emerald-700'
                }`}
                title="View Pet Cash balance"
              >
                <CashDisplay value={activeUser.petCash} />
              </button>
              <button
                type="button"
                onClick={onOpenCoinStore}
                className={`shrink-0 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold text-white transition-colors cursor-pointer ${
                  isDark
                    ? 'bg-[#22c55e] hover:bg-[#16a34a]'
                    : 'bg-[#e11d48] hover:bg-[#be123c]'
                }`}
              >
                Get Demo Coins
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content Viewport */}
      <main
        className={
          activeTab === 'pets'
            ? `w-full flex-1 ${isDark ? 'bg-[#121316]' : 'bg-[#f8fafc]'}`
            : `mx-auto w-full max-w-[1440px] flex-1 px-3 py-4 pb-20 sm:px-5 sm:py-5 lg:pb-8 ${
                isDark ? 'lh-dark-social' : 'lh-light-social'
              }`
        }
      >
        {activeTab === 'profile' && subNavItems.length > 0 && (
          <div className="mb-4 flex items-center gap-1 overflow-x-auto no-scrollbar rounded-lg border border-slate-200 bg-white p-1">
            {subNavItems.map((item) => {
              const isSubActive = activeSubTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectSubTab(item.id)}
                  className={`shrink-0 whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    isSubActive
                      ? 'bg-[#e11d48] text-white'
                      : 'text-slate-600 hover:bg-[#fff1f2] hover:text-[#e11d48]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        )}

        {children}
      </main>

      {/* Mobile Fixed Bottom Tab Bar */}
      <nav
        aria-label="Mobile navigation"
        className={`fixed bottom-0 inset-x-0 z-40 grid h-14 grid-cols-5 items-center border-t backdrop-blur-md lg:hidden ${
          isDark
            ? 'border-[#2a2d34] bg-[#17191d]/95'
            : 'border-slate-200 bg-white/95'
        }`}
      >
        {(
          [
            { id: 'discover', label: 'Discover', icon: Flame },
            { id: 'browse', label: 'Browse', icon: Compass },
            {
              id: 'messages',
              label: 'Messages',
              icon: MessageCircle,
              badge: unreadMessageCount,
            },
            { id: 'pets', label: 'Pets', icon: PawPrint },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const isActive = activeSection === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setMoreDrawerOpen(false);
                onSelectSection(tab.id);
              }}
              className={`relative flex h-full min-h-[44px] flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition-colors cursor-pointer ${
                isDark
                  ? isActive
                    ? 'text-[#22c55e]'
                    : 'text-[#94a3b8]'
                  : isActive
                    ? 'text-[#e11d48]'
                    : 'text-slate-500'
              }`}
            >
              <Icon className="h-5 w-5" />
              <span>{tab.label}</span>
              {'badge' in tab && tab.badge > 0 && (
                <span className="absolute right-3 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#e11d48] px-1 text-[9px] font-bold text-white tabular-nums">
                  {tab.badge > 9 ? '9+' : tab.badge}
                </span>
              )}
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => setMoreDrawerOpen((prev) => !prev)}
          className={`flex h-full min-h-[44px] flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition-colors cursor-pointer ${
            moreDrawerOpen ||
            activeSection === 'friends' ||
            activeSection === 'views' ||
            activeSection === 'gifts' ||
            activeSection === 'profile'
              ? isDark
                ? 'text-[#22c55e]'
                : 'text-[#e11d48]'
              : isDark
                ? 'text-[#94a3b8]'
                : 'text-slate-500'
          }`}
        >
          <Menu className="h-5 w-5" />
          <span>More</span>
        </button>
      </nav>

      {/* Mobile "More" Slide-Up Sheet */}
      {moreDrawerOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end bg-slate-950/50 lg:hidden"
          onClick={() => setMoreDrawerOpen(false)}
        >
          <div
            className={`w-full rounded-t-2xl border-t p-4 pb-6 shadow-xl ${
              isDark ? 'border-[#2a2d34] bg-[#1c1e22]' : 'border-slate-200 bg-white'
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className={`mx-auto mb-3 h-1 w-10 rounded-full ${
                isDark ? 'bg-[#3b404b]' : 'bg-slate-300'
              }`}
            />
            <div className="mb-3 flex items-center justify-between">
              <span
                className={`font-display text-base font-bold ${
                  isDark ? 'text-[#f1f5f9]' : 'text-slate-900'
                }`}
              >
                More Sections
              </span>
              <button
                type="button"
                onClick={() => setMoreDrawerOpen(false)}
                aria-label="Close menu"
                className={`flex h-9 w-9 items-center justify-center rounded-lg cursor-pointer ${
                  isDark
                    ? 'text-[#94a3b8] hover:bg-[#25282e]'
                    : 'text-slate-500 hover:bg-slate-100'
                }`}
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setMoreDrawerOpen(false);
                  onSelectSection('friends');
                }}
                className={`flex min-h-[48px] items-center gap-2.5 rounded-xl border px-3 text-sm font-semibold cursor-pointer ${
                  isDark
                    ? 'border-[#2a2d34] bg-[#121316] text-[#f1f5f9] hover:bg-[#25282e]'
                    : 'border-slate-200 text-slate-800 hover:bg-[#fff1f2]'
                }`}
              >
                <Users className={`h-4 w-4 ${isDark ? 'text-[#22c55e]' : 'text-[#e11d48]'}`} />
                Friends{pendingFriendsCount > 0 ? ` (${pendingFriendsCount})` : ''}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMoreDrawerOpen(false);
                  onSelectSection('views');
                }}
                className={`flex min-h-[48px] items-center gap-2.5 rounded-xl border px-3 text-sm font-semibold cursor-pointer ${
                  isDark
                    ? 'border-[#2a2d34] bg-[#121316] text-[#f1f5f9] hover:bg-[#25282e]'
                    : 'border-slate-200 text-slate-800 hover:bg-[#fff1f2]'
                }`}
              >
                <Eye className={`h-4 w-4 ${isDark ? 'text-[#22c55e]' : 'text-[#e11d48]'}`} />
                Profile Views
              </button>
              <button
                type="button"
                onClick={() => {
                  setMoreDrawerOpen(false);
                  onSelectSection('gifts');
                }}
                className={`flex min-h-[48px] items-center gap-2.5 rounded-xl border px-3 text-sm font-semibold cursor-pointer ${
                  isDark
                    ? 'border-[#2a2d34] bg-[#121316] text-[#f1f5f9] hover:bg-[#25282e]'
                    : 'border-slate-200 text-slate-800 hover:bg-[#fff1f2]'
                }`}
              >
                <Gift className={`h-4 w-4 ${isDark ? 'text-[#22c55e]' : 'text-[#e11d48]'}`} />
                Virtual Gifts
              </button>
              <button
                type="button"
                onClick={() => {
                  setMoreDrawerOpen(false);
                  onGoToProfileSubTab('edit');
                }}
                className={`flex min-h-[48px] items-center gap-2.5 rounded-xl border px-3 text-sm font-semibold cursor-pointer ${
                  isDark
                    ? 'border-[#2a2d34] bg-[#121316] text-[#f1f5f9] hover:bg-[#25282e]'
                    : 'border-slate-200 text-slate-800 hover:bg-[#fff1f2]'
                }`}
              >
                <Settings className={`h-4 w-4 ${isDark ? 'text-[#22c55e]' : 'text-[#e11d48]'}`} />
                Settings
              </button>
            </div>
            <div
              className={`mt-3 flex items-center justify-between border-t pt-3 ${
                isDark ? 'border-[#2a2d34]' : 'border-slate-100'
              }`}
            >
              <button
                type="button"
                onClick={() => {
                  onToggleOnlineStatus();
                }}
                className={`inline-flex h-9 items-center gap-2 rounded-lg border px-3 text-xs font-semibold cursor-pointer ${
                  isDark
                    ? isOnline
                      ? 'border-[#22c55e]/40 bg-[#22c55e]/15 text-[#4ade80]'
                      : 'border-[#2a2d34] bg-[#121316] text-[#94a3b8]'
                    : isOnline
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                      : 'border-slate-200 bg-slate-50 text-slate-600'
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    isOnline ? 'bg-emerald-500' : isDark ? 'bg-[#64748b]' : 'bg-slate-400'
                  }`}
                />
                {isOnline ? 'Online' : 'Hidden'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMoreDrawerOpen(false);
                  onOpenCoinStore();
                }}
                className={`rounded-lg px-3 py-2 text-xs font-semibold text-white cursor-pointer ${
                  isDark ? 'bg-[#22c55e] hover:bg-[#16a34a]' : 'bg-[#e11d48]'
                }`}
              >
                {activeUser.coins.toLocaleString()} Coins
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
