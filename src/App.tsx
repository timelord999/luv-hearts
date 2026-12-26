import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Heart, MessageCircle, RotateCcw, ShieldCheck, X } from 'lucide-react';
import { AccountModal } from './components/AccountModal';
import { ActivityViewsPage } from './components/ActivityViewsPage';
import { AppShell, type PrimarySectionId } from './components/AppShell';
import { Avatar } from './components/Avatar';
import { BrowsePage } from './components/BrowsePage';
import { CoinStoreModal } from './components/CoinStoreModal';
import { FlirtModal } from './components/FlirtModal';
import { FriendRequestsPage } from './components/FriendRequestsPage';
import type { HeaderNotification, SubNavItem } from './components/Header';
import { MeetMePage } from './components/MeetMePage';
import { MessagesPage } from './components/MessagesPage';
import { MyProfilePage } from './components/MyProfilePage';
import { PetActionButtons } from './components/PetActionButtons';
import { PetsGamePage } from './components/PetsGamePage';
import { PublicLandingPage } from './components/PublicLandingPage';
import { ReportModal } from './components/ReportModal';
import { SendLuvModal } from './components/SendLuvModal';
import { TierBadge } from './components/TierBadge';
import { Toast, type ToastMessage } from './components/Toast';
import { UserProfilePage } from './components/UserProfilePage';
import { VirtualGiftsPage } from './components/VirtualGiftsPage';
import {
  ANON_LUV_GOLD_COST,
  DAILY_FREE_LUV_LIMIT,
  EXTRA_LUV_GOLD_COST,
  FLIRT_COST_GOLD,
  LUV_ICON_OPTIONS,
} from './data/seedData';
import type {
  AppState,
  BrowseSubTab,
  CoinPackage,
  GiftOption,
  HomeSubTab,
  LuvIconId,
  LuvSubTab,
  MeetSubTab,
  MessagesSubTab,
  PetsSubTab,
  PetTreatOption,
  ProfileSubTab,
  ReportReason,
  StripePaymentLinks,
  SwipeChoice,
  TopTabId,
  UserProfile,
} from './types';
import { BADGE_REWARD_CASH, computeUserAchievements } from './utils/achievements';
import { getBuyAgainCost } from './utils/currency';
import { buildSimulatedReply } from './utils/replies';
import {
  formatCash,
  getDailyLuvRemaining,
  getTodayKey,
  getUserPrivacy,
  isUserVipForFreeAnonLuv,
  isUserVisiblyOnline,
  loadAppState,
  resetAppState,
  saveAppState,
} from './utils/storage';

/**
 * Optional Stripe Payment Links for static GitHub Pages deployments (zero backend required!).
 * Paste your live Stripe Payment Link URLs below to open real Stripe Checkout from the Gold Store.
 * Leave empty strings to use instant demo top-ups for testing.
 */
export const STRIPE_PAYMENT_LINKS: StripePaymentLinks = {
  starter: '', // e.g. 'https://buy.stripe.com/your_500_gold_link'
  popular: '', // e.g. 'https://buy.stripe.com/your_1500_gold_link'
  vip: '',     // e.g. 'https://buy.stripe.com/your_5000_gold_link'
};

const SESSION_STORAGE_KEY = 'luv_hearts_logged_in_v1';
const THEME_STORAGE_KEY = 'luv_hearts_theme_v1';

export type AppTheme = 'dark' | 'light';

function loadInitialTheme(): AppTheme {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // ignore storage errors
  }
  return 'dark';
}

export default function App() {
  const [state, setState] = useState<AppState>(() => loadAppState());
  const [theme, setTheme] = useState<AppTheme>(() => loadInitialTheme());
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(SESSION_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [activeTab, setActiveTab] = useState<TopTabId>('pets');

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('dark', 'light');
    root.classList.add(theme);
    root.dataset.theme = theme;
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);
  const [subTabs, setSubTabs] = useState<{
    home: HomeSubTab;
    browse: BrowseSubTab;
    meet: MeetSubTab;
    luv: LuvSubTab;
    pets: PetsSubTab;
    messages: MessagesSubTab;
    profile: ProfileSubTab;
  }>({
    home: 'feed',
    browse: 'all',
    meet: 'play',
    luv: 'received',
    pets: 'home',
    messages: 'inbox',
    profile: 'view',
  });

  const [selectedInterest, setSelectedInterest] = useState<string | null>(null);
  const [selectedChatUserId, setSelectedChatUserId] = useState<string | null>(null);
  const [viewingUserId, setViewingUserId] = useState<string | null>(null);
  const [flirtTargetId, setFlirtTargetId] = useState<string | null>(null);
  const [luvTargetId, setLuvTargetId] = useState<string | null>(null);
  const [reportTargetId, setReportTargetId] = useState<string | null>(null);
  const [reportBanner, setReportBanner] = useState<string | null>(null);
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [coinStoreOpen, setCoinStoreOpen] = useState(false);
  const [latestMatchUserId, setLatestMatchUserId] = useState<string | null>(null);
  const [typingUserId, setTypingUserId] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const toastTimerRef = useRef<number | null>(null);
  const replyTimersRef = useRef<number[]>([]);

  const notify = useCallback(
    (text: string, tone: 'success' | 'info' | 'warning' = 'success') => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      setToast({ id: Date.now(), text, tone });
      toastTimerRef.current = window.setTimeout(() => {
        setToast(null);
      }, 4000);
    },
    []
  );

  // Persist every state change to localStorage (luv_hearts_github_v1)
  useEffect(() => {
    const ok = saveAppState(state);
    if (!ok) {
      notify(
        'Browser storage is nearly full — try deleting an older gallery photo.',
        'warning'
      );
    }
  }, [state, notify]);

  useEffect(() => {
    try {
      window.localStorage.setItem(SESSION_STORAGE_KEY, isLoggedIn ? 'true' : 'false');
    } catch {
      // ignore storage errors
    }
  }, [isLoggedIn]);

  // Automatically unlock badges and award $2,500 Pet Cash bonus per newly unlocked badge
  useEffect(() => {
    const newlyEarned: { userId: string; badgeId: string; name: string; emoji: string }[] = [];

    for (const user of state.users) {
      const progress = computeUserAchievements(state, user.id);
      const already = new Set(state.unlockedBadges[user.id] ?? []);
      for (const b of progress) {
        if (b.unlocked && !already.has(b.id)) {
          newlyEarned.push({
            userId: user.id,
            badgeId: b.id,
            name: b.name,
            emoji: b.emoji,
          });
        }
      }
    }

    if (newlyEarned.length === 0) return;

    setState((prev) => {
      const nextUnlocked: AppState['unlockedBadges'] = { ...prev.unlockedBadges };
      const bonusByUser: Record<string, number> = {};
      const newBadgePosts: AppState['posts'] = [];

      for (const item of newlyEarned) {
        const list = nextUnlocked[item.userId] ?? [];
        if (!list.includes(item.badgeId as AppState['unlockedBadges'][string][number])) {
          nextUnlocked[item.userId] = [
            ...list,
            item.badgeId as AppState['unlockedBadges'][string][number],
          ];
          bonusByUser[item.userId] = (bonusByUser[item.userId] ?? 0) + BADGE_REWARD_CASH;
          newBadgePosts.push({
            id: `p_badge_${item.userId}_${item.badgeId}_${Date.now()}`,
            authorId: item.userId,
            content: `Unlocked the ${item.emoji} ${item.name} badge and earned +${formatCash(
              BADGE_REWARD_CASH
            )} Pet Cash!`,
            createdAt: Date.now(),
            likes: [],
            category: 'badge',
          });
        }
      }

      if (Object.keys(bonusByUser).length === 0) return prev;

      return {
        ...prev,
        unlockedBadges: nextUnlocked,
        users: prev.users.map((u) =>
          bonusByUser[u.id]
            ? { ...u, petCash: u.petCash + bonusByUser[u.id] }
            : u
        ),
        posts: [...newBadgePosts, ...prev.posts],
      };
    });

    const activeEarned = newlyEarned.filter((e) => e.userId === state.activeUserId);
    if (activeEarned.length > 0) {
      const names = activeEarned.map((e) => `${e.emoji} ${e.name}`).join(', ');
      notify(
        `Badge unlocked: ${names}! +${formatCash(
          activeEarned.length * BADGE_REWARD_CASH
        )} Pet Cash added!`,
        'success'
      );
    }
  }, [state, notify]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      replyTimersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const usersById = useMemo(() => {
    const map: Record<string, UserProfile> = {};
    for (const user of state.users) {
      map[user.id] = user;
    }
    return map;
  }, [state.users]);

  const activeUser = usersById[state.activeUserId] ?? state.users[0];
  const viewingUser = viewingUserId ? usersById[viewingUserId] ?? null : null;
  const flirtTarget = flirtTargetId ? usersById[flirtTargetId] ?? null : null;
  const luvTarget = luvTargetId ? usersById[luvTargetId] ?? null : null;
  const reportTarget = reportTargetId ? usersById[reportTargetId] ?? null : null;
  const latestMatchUser = latestMatchUserId ? usersById[latestMatchUserId] ?? null : null;
  const userSwipes = state.swipes[activeUser.id] ?? {};
  const wishListIds = state.wishLists[activeUser.id] ?? [];
  const dailyBonusAvailable = activeUser.lastDailyBonusDate !== getTodayKey();

  const blockedUserIds = useMemo(
    () => state.blockedUsers[activeUser.id] ?? [],
    [state.blockedUsers, activeUser.id]
  );

  const blockedSet = useMemo(() => new Set(blockedUserIds), [blockedUserIds]);

  const visibleUsers = useMemo(
    () => state.users.filter((u) => !blockedSet.has(u.id)),
    [state.users, blockedSet]
  );

  const wishersForActiveCount = useMemo(
    () =>
      visibleUsers.filter(
        (u) =>
          u.id !== activeUser.id &&
          (state.wishLists[u.id] ?? []).includes(activeUser.id)
      ).length,
    [visibleUsers, activeUser.id, state.wishLists]
  );

  const visiblePosts = useMemo(
    () => state.posts.filter((p) => !blockedSet.has(p.authorId)),
    [state.posts, blockedSet]
  );

  const visibleVisits = useMemo(
    () => state.visits.filter((v) => !blockedSet.has(v.visitorId)),
    [state.visits, blockedSet]
  );

  const visibleMessages = useMemo(
    () =>
      state.messages.filter(
        (m) => !blockedSet.has(m.senderId) && !blockedSet.has(m.receiverId)
      ),
    [state.messages, blockedSet]
  );

  const visibleLuvs = useMemo(
    () =>
      state.luvs.filter(
        (l) =>
          (l.anonymous || !blockedSet.has(l.senderId)) &&
          !blockedSet.has(l.receiverId)
      ),
    [state.luvs, blockedSet]
  );

  const getUserLuvCount = useCallback(
    (userId: string) => {
      const recordCount = state.luvs.filter((l) => l.receiverId === userId).length;
      return Math.max(recordCount, usersById[userId]?.luvReceived ?? 0);
    },
    [state.luvs, usersById]
  );

  const receivedLuvCountForActive = useMemo(
    () => visibleLuvs.filter((l) => l.receiverId === activeUser.id).length,
    [visibleLuvs, activeUser.id]
  );

  const getUserAchievements = useCallback(
    (userId: string) => computeUserAchievements(state, userId),
    [state]
  );

  const activeUserAchievements = useMemo(
    () => getUserAchievements(activeUser.id),
    [getUserAchievements, activeUser.id]
  );

  const unlockedBadgeCountForActive = activeUserAchievements.filter((b) => b.unlocked).length;

  const myPetsCount = useMemo(
    () => state.users.filter((u) => u.ownerId === activeUser.id).length,
    [state.users, activeUser.id]
  );

  const myVisitsCount = useMemo(
    () =>
      visibleVisits.filter(
        (v) => v.targetId === activeUser.id && v.visitorId !== activeUser.id
      ).length,
    [visibleVisits, activeUser.id]
  );

  const matchUsersForActive = useMemo(() => {
    return state.matches
      .filter((m) => m.userIds[0] === activeUser.id || m.userIds[1] === activeUser.id)
      .map((m) => (m.userIds[0] === activeUser.id ? m.userIds[1] : m.userIds[0]))
      .filter((id) => !blockedSet.has(id))
      .map((id) => usersById[id])
      .filter(Boolean);
  }, [state.matches, activeUser.id, usersById, blockedSet]);

  const likedUsersForActive = useMemo(
    () =>
      Object.entries(userSwipes)
        .filter(([id, choice]) => choice === 'like' && !blockedSet.has(id))
        .map(([id]) => usersById[id])
        .filter(Boolean),
    [userSwipes, usersById, blockedSet]
  );

  const wantToMeetYouUsers = useMemo(() => {
    const matchedIds = new Set(matchUsersForActive.map((u) => u.id));
    return visibleUsers.filter(
      (u) =>
        u.id !== activeUser.id &&
        !matchedIds.has(u.id) &&
        state.swipes[u.id]?.[activeUser.id] === 'like'
    );
  }, [visibleUsers, activeUser.id, matchUsersForActive, state.swipes]);

  const pendingIncomingRequestsCount = useMemo(
    () =>
      state.friendRequests.filter(
        (r) => r.toUserId === activeUser.id && r.status === 'pending' && !blockedSet.has(r.fromUserId)
      ).length,
    [state.friendRequests, activeUser.id, blockedSet]
  );

  const lastReadAt = state.notificationsReadAt?.[activeUser.id] ?? 0;

  const notifications = useMemo<HeaderNotification[]>(() => {
    const list: HeaderNotification[] = [];

    for (const req of state.friendRequests) {
      if (req.toUserId === activeUser.id && req.status === 'pending' && !blockedSet.has(req.fromUserId)) {
        const sender = usersById[req.fromUserId];
        if (!sender) continue;
        list.push({
          id: `notif_fr_${req.id}`,
          icon: '🤝',
          text: `${sender.name} sent you a friend request`,
          createdAt: req.createdAt,
          unread: req.createdAt > lastReadAt,
          onClick: () => {
            setViewingUserId(null);
            setActiveTab('home');
            setSubTabs((prev) => ({ ...prev, home: 'requests' }));
          },
        });
      }
    }

    for (const luv of visibleLuvs) {
      if (luv.receiverId === activeUser.id) {
        const sender = usersById[luv.senderId];
        const senderLabel = luv.anonymous || !sender ? 'A Secret Admirer 🎭' : sender.name;
        const icon = LUV_ICON_OPTIONS.find((i) => i.id === luv.iconId)?.emoji ?? '💖';
        list.push({
          id: `notif_luv_${luv.id}`,
          icon,
          text: `${senderLabel} sent you Luv${luv.note ? `: "${luv.note}"` : '!'}`,
          createdAt: luv.createdAt,
          unread: luv.createdAt > lastReadAt,
          onClick: () => {
            setViewingUserId(null);
            setActiveTab('luv');
            setSubTabs((prev) => ({ ...prev, luv: 'received' }));
          },
        });
      }
    }

    for (const v of visibleVisits) {
      if (v.targetId === activeUser.id && v.visitorId !== activeUser.id) {
        const visitor = usersById[v.visitorId];
        if (!visitor) continue;
        list.push({
          id: `notif_visit_${v.id}`,
          icon: '👀',
          text: `${visitor.name} viewed your profile`,
          createdAt: v.visitedAt,
          unread: v.visitedAt > lastReadAt,
          onClick: () => {
            setViewingUserId(null);
            setActiveTab('home');
            setSubTabs((prev) => ({ ...prev, home: 'viewed' }));
          },
        });
      }
    }

    for (const we of state.wishEvents ?? []) {
      if (we.targetId === activeUser.id && we.actorId !== activeUser.id && !blockedSet.has(we.actorId)) {
        const actor = usersById[we.actorId];
        if (!actor) continue;
        list.push({
          id: `notif_wish_${we.id}`,
          icon: '👀',
          text: `${actor.name} added you to their Wish List!`,
          createdAt: we.createdAt,
          unread: we.createdAt > lastReadAt,
          onClick: () => {
            setViewingUserId(null);
            setActiveTab('pets');
            setSubTabs((prev) => ({ ...prev, pets: 'wishers' }));
          },
        });
      }
    }

    return list.sort((a, b) => b.createdAt - a.createdAt);
  }, [state.friendRequests, state.wishEvents, visibleLuvs, visibleVisits, activeUser.id, blockedSet, usersById, lastReadAt]);

  const unreadNotificationCount = useMemo(
    () => notifications.filter((n) => n.unread).length,
    [notifications]
  );

  const unreadMessageCount = useMemo(() => {
    const readMap = state.lastReadByPair ?? {};
    return visibleMessages.filter((m) => {
      if (m.receiverId !== activeUser.id) return false;
      const lastRead = readMap[`${activeUser.id}:${m.senderId}`] ?? 0;
      return m.createdAt > lastRead;
    }).length;
  }, [visibleMessages, activeUser.id, state.lastReadByPair]);

  const subNavItems = useMemo<SubNavItem[]>(() => {
    switch (activeTab) {
      case 'home':
        return [
          { id: 'feed', label: 'News Feed' },
          { id: 'viewed', label: 'Who Viewed Me', badge: myVisitsCount },
          { id: 'requests', label: 'Friend Requests', badge: pendingIncomingRequestsCount },
          { id: 'luvs', label: 'My Luvs', badge: receivedLuvCountForActive },
        ];
      case 'browse':
        return [
          { id: 'all', label: 'All People' },
          { id: 'online', label: 'Online Now' },
          { id: 'new', label: 'New Members' },
          { id: 'shared', label: 'Shared Interests' },
        ];
      case 'meet':
        return [
          { id: 'play', label: 'Play Meet Me' },
          { id: 'matches', label: 'Mutual Matches', badge: matchUsersForActive.length },
          { id: 'want-to-meet', label: 'Want to Meet You', badge: wantToMeetYouUsers.length },
          { id: 'liked', label: 'People You Liked', badge: likedUsersForActive.length },
        ];
      case 'luv':
        return [
          { id: 'received', label: 'Luv Received', badge: receivedLuvCountForActive },
          { id: 'sent', label: 'Luv Sent' },
          { id: 'top', label: "Most Luv'd" },
        ];
      case 'pets':
        return [
          { id: 'my-pets', label: 'My Pets', badge: myPetsCount },
          { id: 'buy-pets', label: 'Browse Pets' },
          { id: 'wish-list', label: 'Wish List', badge: wishListIds.length },
          { id: 'wishers', label: 'Wishers', badge: wishersForActiveCount },
          { id: 'top-pets', label: 'Top Pets' },
          { id: 'leaderboards', label: 'Leaderboards' },
          { id: 'achievements', label: 'Achievements', badge: unlockedBadgeCountForActive },
          { id: 'activity', label: 'Pet Activity' },
        ];
      case 'messages':
        return [
          { id: 'inbox', label: 'Inbox' },
          { id: 'gifts', label: 'Virtual Gifts' },
          { id: 'sent', label: 'Sent' },
        ];
      case 'profile':
        return [
          { id: 'view', label: 'View My Profile' },
          { id: 'edit', label: 'Edit Profile' },
          { id: 'gallery', label: 'Photos & Gallery', badge: activeUser.gallery.length },
          { id: 'skin', label: 'Customize Skin' },
          { id: 'privacy', label: 'Privacy & Blocked' },
        ];
    }
  }, [
    activeTab,
    myVisitsCount,
    pendingIncomingRequestsCount,
    receivedLuvCountForActive,
    matchUsersForActive.length,
    wantToMeetYouUsers.length,
    likedUsersForActive.length,
    myPetsCount,
    wishListIds.length,
    wishersForActiveCount,
    unlockedBadgeCountForActive,
    activeUser.gallery.length,
  ]);

  function handleSelectSection(section: PrimarySectionId) {
    setViewingUserId(null);
    switch (section) {
      case 'discover':
        setActiveTab('meet');
        setSubTabs((prev) => ({ ...prev, meet: 'play' }));
        break;
      case 'browse':
        setActiveTab('browse');
        setSubTabs((prev) => ({ ...prev, browse: 'all' }));
        break;
      case 'friends':
        setActiveTab('home');
        setSubTabs((prev) => ({ ...prev, home: 'requests' }));
        break;
      case 'messages':
        setActiveTab('messages');
        setSubTabs((prev) => ({ ...prev, messages: 'inbox' }));
        break;
      case 'views':
        setActiveTab('home');
        setSubTabs((prev) => ({ ...prev, home: 'viewed' }));
        break;
      case 'gifts':
        setActiveTab('luv');
        setSubTabs((prev) => ({ ...prev, luv: 'received' }));
        break;
      case 'pets':
        setActiveTab('pets');
        setSubTabs((prev) => ({ ...prev, pets: 'home' }));
        break;
      case 'profile':
        setActiveTab('profile');
        setSubTabs((prev) => ({ ...prev, profile: 'edit' }));
        break;
    }
  }

  function handleToggleOnlineStatus() {
    const currentlyVisible = isUserVisiblyOnline(activeUser);
    const nextOnline = !currentlyVisible;
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) => {
        if (u.id !== prev.activeUserId) return u;
        const currentPrivacy = getUserPrivacy(u);
        return {
          ...u,
          online: nextOnline,
          lastActiveAt: Date.now(),
          privacy: { ...currentPrivacy, showOnlineStatus: nextOnline },
        };
      }),
    }));
    notify(
      nextOnline ? 'You are now Online.' : 'Hidden mode enabled — you appear offline.',
      'info'
    );
  }

  function markThreadRead(partnerId: string) {
    const key = `${activeUser.id}:${partnerId}`;
    setState((prev) => ({
      ...prev,
      lastReadByPair: {
        ...(prev.lastReadByPair ?? {}),
        [key]: Date.now(),
      },
    }));
  }

  function handleSelectChatUser(partnerId: string) {
    setSelectedChatUserId(partnerId);
    markThreadRead(partnerId);
  }

  function handleToggleMessageReaction(messageId: string, emoji: string) {
    setState((prev) => {
      const uid = prev.activeUserId;
      return {
        ...prev,
        messages: prev.messages.map((m) => {
          if (m.id !== messageId) return m;
          const current = { ...(m.reactions ?? {}) };
          const list = current[emoji] ?? [];
          if (list.includes(uid)) {
            const nextList = list.filter((id) => id !== uid);
            if (nextList.length === 0) delete current[emoji];
            else current[emoji] = nextList;
          } else {
            current[emoji] = [...list, uid];
          }
          return { ...m, reactions: current };
        }),
      };
    });
  }

  function handleAddDemoCoins(amount: number) {
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === prev.activeUserId ? { ...u, coins: u.coins + amount } : u
      ),
    }));
    notify(`Added +${amount.toLocaleString()} Demo Coins to your balance!`, 'success');
  }

  function handleSelectSubTab(subTabId: string) {
    setViewingUserId(null);
    setSubTabs((prev) => ({ ...prev, [activeTab]: subTabId }));
  }

  function handleGoToTab(tab: TopTabId, subTab?: string) {
    setViewingUserId(null);
    setActiveTab(tab);
    if (subTab) {
      setSubTabs((prev) => ({ ...prev, [tab]: subTab }));
    }
  }

  function handleMarkNotificationsRead() {
    setState((prev) => ({
      ...prev,
      notificationsReadAt: {
        ...(prev.notificationsReadAt ?? {}),
        [prev.activeUserId]: Date.now(),
      },
    }));
  }

  function handleSelectInterestTag(tag: string) {
    setViewingUserId(null);
    setSelectedInterest(tag);
    setActiveTab('browse');
    setSubTabs((prev) => ({ ...prev, browse: 'all' }));
    notify(`Showing members interested in #${tag}.`, 'info');
  }

  function handleViewProfile(targetId: string) {
    setViewingUserId(targetId);
    if (targetId === activeUser.id) return;
    setState((prev) => ({
      ...prev,
      visits: [
        {
          id: `v_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          visitorId: prev.activeUserId,
          targetId,
          visitedAt: Date.now(),
        },
        ...prev.visits.slice(0, 99),
      ],
    }));
  }

  function handleOpenChat(targetId: string) {
    setSelectedChatUserId(targetId);
    markThreadRead(targetId);
    setActiveTab('messages');
    setSubTabs((prev) => ({ ...prev, messages: 'inbox' }));
    setLatestMatchUserId(null);
  }

  function scheduleSimulatedReply(
    recipientId: string,
    senderId: string,
    senderName: string,
    sentText: string,
    giftId?: GiftOption['id'],
    kind?: 'text' | 'gift' | 'wink' | 'flirt'
  ) {
    const recipient = usersById[recipientId];
    if (!recipient || !recipient.isSample) return;

    setTypingUserId(recipientId);
    const timerId = window.setTimeout(() => {
      const replyText = buildSimulatedReply(recipient, senderName, sentText, giftId, kind);
      setState((prev) => ({
        ...prev,
        messages: [
          ...prev.messages,
          {
            id: `m_reply_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            senderId: recipientId,
            receiverId: senderId,
            text: replyText,
            createdAt: Date.now(),
            kind: 'text',
          },
        ],
      }));
      setTypingUserId((current) => (current === recipientId ? null : current));
    }, 950 + Math.floor(Math.random() * 650));

    replyTimersRef.current.push(timerId);
  }

  function handleSendWink(targetId: string) {
    const target = usersById[targetId];
    if (!target || targetId === activeUser.id) return;

    const senderId = activeUser.id;
    const senderName = activeUser.name;
    const winkText = `${senderName.split(' ')[0]} sent you a wink!`;

    setState((prev) => ({
      ...prev,
      messages: [
        ...prev.messages,
        {
          id: `m_wink_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
          senderId,
          receiverId: targetId,
          text: winkText,
          createdAt: Date.now(),
          kind: 'wink',
        },
      ],
      posts: [
        {
          id: `p_wink_${Date.now()}`,
          authorId: senderId,
          targetUserId: targetId,
          content: `Sent a 😉 Wink to ${target.name}!`,
          createdAt: Date.now(),
          likes: [],
          category: 'wink',
        },
        ...prev.posts,
      ],
    }));

    notify(`😉 Wink sent to ${target.name}!`, 'success');
    scheduleSimulatedReply(targetId, senderId, senderName, 'wink', undefined, 'wink');
  }

  function handleSendFlirt(targetId: string, line: string) {
    const target = usersById[targetId];
    if (!target || targetId === activeUser.id) return;

    if (activeUser.coins < FLIRT_COST_GOLD) {
      notify(`You need ${FLIRT_COST_GOLD} Gold to send a Luv-Flirt.`, 'warning');
      setCoinStoreOpen(true);
      return;
    }

    const senderId = activeUser.id;
    const senderName = activeUser.name;

    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === senderId ? { ...u, coins: u.coins - FLIRT_COST_GOLD } : u
      ),
      messages: [
        ...prev.messages,
        {
          id: `m_flirt_${Date.now()}`,
          senderId,
          receiverId: targetId,
          text: line,
          createdAt: Date.now(),
          kind: 'flirt',
          flirtCost: FLIRT_COST_GOLD,
        },
      ],
      posts: [
        {
          id: `p_flirt_${Date.now()}`,
          authorId: senderId,
          targetUserId: targetId,
          content: `Sent a 💘 Luv-Flirt to ${target.name}: "${line}"`,
          createdAt: Date.now(),
          likes: [],
          category: 'flirt',
        },
        ...prev.posts,
      ],
    }));

    notify(`💘 Luv-Flirt sent to ${target.name}!`, 'success');
    scheduleSimulatedReply(targetId, senderId, senderName, line, undefined, 'flirt');
  }

  function handleSendLuv(
    targetId: string,
    iconId: LuvIconId,
    note: string,
    anonymous: boolean
  ) {
    const target = usersById[targetId];
    if (!target || targetId === activeUser.id) return;

    const freeLeft = getDailyLuvRemaining(activeUser);
    const usedFree = freeLeft > 0;
    const extraCost = usedFree ? 0 : EXTRA_LUV_GOLD_COST;
    const anonCost =
      anonymous && !isUserVipForFreeAnonLuv(activeUser) ? ANON_LUV_GOLD_COST : 0;
    const totalGoldCost = extraCost + anonCost;

    if (activeUser.coins < totalGoldCost) {
      notify(
        `You need ${totalGoldCost} Gold to send this Luv.`,
        'warning'
      );
      setCoinStoreOpen(true);
      return;
    }

    const icon =
      LUV_ICON_OPTIONS.find((opt) => opt.id === iconId) ?? LUV_ICON_OPTIONS[0];
    const today = getTodayKey();
    const senderId = activeUser.id;
    const now = Date.now();
    const cleanNote = note.trim().slice(0, 100);

    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) => {
        if (u.id === senderId) {
          const currentLeft = getDailyLuvRemaining(u);
          return {
            ...u,
            coins: u.coins - totalGoldCost,
            dailyLuvRemaining: currentLeft > 0 ? currentLeft - 1 : 0,
            lastLuvResetDate: today,
          };
        }
        if (u.id === targetId) {
          return {
            ...u,
            luvReceived: (u.luvReceived ?? 0) + 1,
          };
        }
        return u;
      }),
      luvs: [
        {
          id: `luv_${now}_${Math.random().toString(36).slice(2, 6)}`,
          senderId,
          receiverId: targetId,
          iconId,
          note: cleanNote,
          anonymous,
          usedFreeAllowance: usedFree,
          goldSpent: totalGoldCost,
          createdAt: now,
          dateKey: today,
        },
        ...prev.luvs,
      ],
      posts: anonymous
        ? prev.posts
        : [
            {
              id: `p_luv_${now}`,
              authorId: senderId,
              targetUserId: targetId,
              content: cleanNote
                ? `Sent ${icon.emoji} ${icon.label} Luv to ${target.name}: "${cleanNote}"`
                : `Sent ${icon.emoji} ${icon.label} Luv to ${target.name}!`,
              createdAt: now,
              likes: [],
              category: 'luv',
            },
            ...prev.posts,
          ],
    }));

    const costLabel = totalGoldCost > 0 ? ` (${totalGoldCost} Gold)` : ' (Free)';
    notify(
      `${icon.emoji} Sent Luv to ${target.name}${anonymous ? ' as a Secret Admirer' : ''}${costLabel}!`,
      'success'
    );
  }

  function handleResetDailyLuvs() {
    const today = getTodayKey();
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === prev.activeUserId
          ? {
              ...u,
              dailyLuvRemaining: DAILY_FREE_LUV_LIMIT,
              lastLuvResetDate: today,
            }
          : u
      ),
    }));
    notify(
      `💖 Daily Luvs refilled! You have ${DAILY_FREE_LUV_LIMIT}/${DAILY_FREE_LUV_LIMIT} free Luvs today.`,
      'success'
    );
  }

  function handleBuyPet(targetId: string) {
    const target = usersById[targetId];
    if (!target || target.id === activeUser.id) return;
    if (target.ownerId === activeUser.id) {
      notify(`You already own ${target.name}.`, 'info');
      return;
    }

    const privacy = getUserPrivacy(target);
    if (!privacy.allowAnyoneToBuyPet && activeUser.petCash < privacy.minPetBuyCashThreshold) {
      notify(
        `${target.name}'s privacy setting requires at least ${formatCash(
          privacy.minPetBuyCashThreshold
        )} Pet Cash to buy them as a Pet.`,
        'warning'
      );
      return;
    }

    const price = target.petValue;
    if (activeUser.petCash < price) {
      notify(
        `You need ${formatCash(price)} Pet Cash to buy ${target.name}. Convert Gold or claim your daily bonus!`,
        'warning'
      );
      setCoinStoreOpen(true);
      return;
    }

    const previousOwnerId = target.ownerId;
    const previousOwner = previousOwnerId ? usersById[previousOwnerId] : null;
    const nextValue = Math.round(price * 1.1);
    const totalProfit = nextValue - price;
    // Half of the 10% profit goes to the Pet, half to the previous owner
    const petBonus = Math.round(totalProfit * 0.5);
    const originalPaidByPrevOwner = previousOwner
      ? target.lastPurchasePrice ?? Math.round(price / 1.1)
      : 0;
    const ownerProfit = previousOwner ? totalProfit - petBonus : 0;
    const ownerPayout = previousOwner ? originalPaidByPrevOwner + ownerProfit : 0;

    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) => {
        if (u.id === prev.activeUserId) {
          return { ...u, petCash: u.petCash - price, lastActiveAt: Date.now() };
        }
        if (previousOwnerId && u.id === previousOwnerId) {
          return { ...u, petCash: u.petCash + ownerPayout };
        }
        if (u.id === targetId) {
          return {
            ...u,
            ownerId: prev.activeUserId,
            petValue: nextValue,
            lastPurchasePrice: price,
            petCash: u.petCash + petBonus,
          };
        }
        return u;
      }),
      petActivity: [
        {
          id: `pa_buy_${Date.now()}`,
          type: 'buy',
          actorId: prev.activeUserId,
          targetId,
          previousOwnerId,
          amount: price,
          currency: 'cash',
          newValue: nextValue,
          petBonus,
          ownerPayout: previousOwner ? ownerPayout : undefined,
          ownerProfit: previousOwner ? ownerProfit : undefined,
          createdAt: Date.now(),
        },
        ...prev.petActivity.slice(0, 99),
      ],
      posts: [
        {
          id: `p_pet_${Date.now()}`,
          authorId: prev.activeUserId,
          content: previousOwner
            ? `Flipped ${target.name} from ${previousOwner.name} for ${formatCash(price)}! New value: ${formatCash(nextValue)} (+10%), ${target.name.split(' ')[0]} earned +${formatCash(petBonus)}, and ${previousOwner.name.split(' ')[0]} banked +${formatCash(ownerProfit)} profit!`
            : `Bought ${target.name} for ${formatCash(price)}! New value: ${formatCash(nextValue)} (+10%) and +${formatCash(petBonus)} bonus sent to ${target.name.split(' ')[0]}.`,
          createdAt: Date.now(),
          likes: [],
          category: 'pet',
        },
        ...prev.posts,
      ],
    }));

    notify(
      previousOwner
        ? `Bought ${target.name}! Value → ${formatCash(nextValue)}, pet +${formatCash(petBonus)}, ${previousOwner.name.split(' ')[0]} received ${formatCash(ownerPayout)} (+${formatCash(ownerProfit)} profit).`
        : `Bought ${target.name}! New value: ${formatCash(nextValue)} (+10%), pet bonus +${formatCash(petBonus)}.`,
      'success'
    );
  }

  function handleBuyAgainPet(targetId: string) {
    const target = usersById[targetId];
    if (!target || target.ownerId !== activeUser.id) return;

    const diff = getBuyAgainCost(target.petValue);
    if (activeUser.petCash < diff) {
      notify(
        `You need ${formatCash(diff)} Pet Cash to Buy Again on ${target.name}. Convert Gold or claim your daily bonus!`,
        'warning'
      );
      setCoinStoreOpen(true);
      return;
    }

    const nextValue = target.petValue + diff;
    const petBonus = Math.round(diff * 0.5);
    const prevPaid = target.lastPurchasePrice ?? Math.round(target.petValue / 1.1);

    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) => {
        if (u.id === prev.activeUserId) {
          return { ...u, petCash: u.petCash - diff, lastActiveAt: Date.now() };
        }
        if (u.id === targetId) {
          return {
            ...u,
            petValue: nextValue,
            lastPurchasePrice: prevPaid + diff,
            petCash: u.petCash + petBonus,
          };
        }
        return u;
      }),
      petActivity: [
        {
          id: `pa_buyagain_${Date.now()}`,
          type: 'buy_again',
          actorId: prev.activeUserId,
          targetId,
          amount: diff,
          currency: 'cash',
          newValue: nextValue,
          petBonus,
          createdAt: Date.now(),
        },
        ...prev.petActivity.slice(0, 99),
      ],
      posts: [
        {
          id: `p_ba_${Date.now()}`,
          authorId: prev.activeUserId,
          content: `Used Buy Again on ${target.name} (+${formatCash(diff)})! New Pet Value: ${formatCash(nextValue)} and +${formatCash(petBonus)} bonus sent to ${target.name.split(' ')[0]}.`,
          createdAt: Date.now(),
          likes: [],
          category: 'pet',
        },
        ...prev.posts,
      ],
    }));

    notify(
      `Buy Again complete! Paid ${formatCash(diff)} — ${target.name}'s value boosted to ${formatCash(nextValue)}!`,
      'success'
    );
  }

  function handleSellPet(targetId: string) {
    const target = usersById[targetId];
    if (!target || target.ownerId !== activeUser.id) return;

    const refund = Math.round(target.petValue * 0.6);

    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) => {
        if (u.id === prev.activeUserId) {
          return { ...u, petCash: u.petCash + refund };
        }
        if (u.id === targetId) {
          return { ...u, ownerId: null, lastPurchasePrice: undefined };
        }
        return u;
      }),
      petActivity: [
        {
          id: `pa_sell_${Date.now()}`,
          type: 'sell',
          actorId: prev.activeUserId,
          targetId,
          amount: refund,
          currency: 'cash',
          newValue: target.petValue,
          createdAt: Date.now(),
        },
        ...prev.petActivity.slice(0, 99),
      ],
    }));

    notify(
      `Released ${target.name} and received a 60% refund of ${formatCash(refund)}.`,
      'info'
    );
  }

  function handleBuyTreat(targetId: string, treat: PetTreatOption) {
    const target = usersById[targetId];
    if (!target) return;

    if (treat.currency === 'cash' && activeUser.petCash < treat.cost) {
      notify(`You need ${formatCash(treat.cost)} Pet Cash for ${treat.name}.`, 'warning');
      setCoinStoreOpen(true);
      return;
    }
    if (treat.currency === 'gold' && activeUser.coins < treat.cost) {
      notify(`You need ${treat.cost} Gold for ${treat.name}.`, 'warning');
      setCoinStoreOpen(true);
      return;
    }

    const nextValue = target.petValue + treat.valueBoost;

    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) => {
        if (u.id === prev.activeUserId) {
          return treat.currency === 'cash'
            ? { ...u, petCash: u.petCash - treat.cost }
            : { ...u, coins: u.coins - treat.cost };
        }
        if (u.id === targetId) {
          return { ...u, petValue: nextValue };
        }
        return u;
      }),
      petActivity: [
        {
          id: `pa_treat_${Date.now()}`,
          type: 'treat',
          actorId: prev.activeUserId,
          targetId,
          amount: treat.cost,
          currency: treat.currency,
          newValue: nextValue,
          treatName: treat.name,
          treatEmoji: treat.emoji,
          createdAt: Date.now(),
        },
        ...prev.petActivity.slice(0, 99),
      ],
    }));

    notify(
      `${treat.emoji} Gave ${treat.name} to ${target.name}! Value boosted to ${formatCash(nextValue)}.`,
      'success'
    );
  }

  function handleToggleWishList(targetId: string) {
    const target = usersById[targetId];
    if (!target || targetId === activeUser.id) return;
    const currentList = state.wishLists[activeUser.id] ?? [];
    const exists = currentList.includes(targetId);

    setState((prev) => ({
      ...prev,
      wishLists: {
        ...prev.wishLists,
        [prev.activeUserId]: exists
          ? (prev.wishLists[prev.activeUserId] ?? []).filter((id) => id !== targetId)
          : [targetId, ...(prev.wishLists[prev.activeUserId] ?? [])],
      },
      wishEvents: exists
        ? prev.wishEvents ?? []
        : [
            {
              id: `we_${Date.now()}`,
              actorId: prev.activeUserId,
              targetId,
              createdAt: Date.now(),
            },
            ...(prev.wishEvents ?? []).slice(0, 79),
          ],
    }));

    notify(
      exists
        ? `Removed ${target.name} from your Wish List.`
        : `⭐ Added ${target.name} to your Wish List!`,
      exists ? 'info' : 'success'
    );
  }

  function handleSwipe(targetId: string, choice: SwipeChoice) {
    const target = usersById[targetId];
    if (!target || targetId === activeUser.id) return;

    const targetLikedMe = state.swipes[targetId]?.[activeUser.id] === 'like';
    const alreadyMatched = state.matches.some(
      (m) =>
        (m.userIds[0] === activeUser.id && m.userIds[1] === targetId) ||
        (m.userIds[0] === targetId && m.userIds[1] === activeUser.id)
    );
    const isNewMutualMatch = choice === 'like' && targetLikedMe && !alreadyMatched;

    setState((prev) => ({
      ...prev,
      swipes: {
        ...prev.swipes,
        [prev.activeUserId]: {
          ...(prev.swipes[prev.activeUserId] ?? {}),
          [targetId]: choice,
        },
      },
      swipeHistory: {
        ...prev.swipeHistory,
        [prev.activeUserId]: [
          { targetId, choice, votedAt: Date.now() },
          ...(prev.swipeHistory[prev.activeUserId] ?? []).filter(
            (e) => e.targetId !== targetId
          ),
        ].slice(0, 20),
      },
      matches: isNewMutualMatch
        ? [
            {
              id: `match_${Date.now()}`,
              userIds: [prev.activeUserId, targetId],
              createdAt: Date.now(),
            },
            ...prev.matches,
          ]
        : prev.matches,
      posts: isNewMutualMatch
        ? [
            {
              id: `p_match_${Date.now()}`,
              authorId: prev.activeUserId,
              content: `Just got a mutual match with ${target.name}!`,
              createdAt: Date.now(),
              likes: [targetId],
              category: 'match',
            },
            ...prev.posts,
          ]
        : prev.posts,
    }));

    if (isNewMutualMatch) {
      setLatestMatchUserId(targetId);
      notify(`💖 Mutual match with ${target.name}!`, 'success');
    } else if (choice === 'like') {
      notify(`Voted YES on ${target.name}.`, 'info');
    } else if (choice === 'maybe') {
      notify(`Saved ${target.name} as a maybe.`, 'info');
    }
  }

  function handleResetDeck() {
    setState((prev) => {
      const nextSwipes = { ...prev.swipes };
      nextSwipes[prev.activeUserId] = {};
      return { ...prev, swipes: nextSwipes };
    });
    setLatestMatchUserId(null);
    notify('Meet Me deck reshuffled!', 'info');
  }

  function handleSendMessage(recipientId: string, text: string) {
    const recipient = usersById[recipientId];
    if (!recipient) return;

    const privacy = getUserPrivacy(recipient);
    if (privacy.whoCanMessage === 'matches') {
      const isMatch = state.matches.some(
        (m) =>
          (m.userIds[0] === activeUser.id && m.userIds[1] === recipientId) ||
          (m.userIds[0] === recipientId && m.userIds[1] === activeUser.id)
      );
      if (!isMatch) {
        notify(
          `${recipient.name} only accepts messages from mutual matches.`,
          'warning'
        );
        return;
      }
    }

    const senderId = activeUser.id;
    const senderName = activeUser.name;

    setState((prev) => ({
      ...prev,
      messages: [
        ...prev.messages,
        {
          id: `m_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          senderId,
          receiverId: recipientId,
          text,
          createdAt: Date.now(),
          kind: 'text',
        },
      ],
    }));

    scheduleSimulatedReply(recipientId, senderId, senderName, text, undefined, 'text');
  }

  function handleSendGift(recipientId: string, gift: GiftOption) {
    const recipient = usersById[recipientId];
    if (!recipient) return;

    if (activeUser.coins < gift.cost) {
      notify(
        `You need ${gift.cost.toLocaleString()} Gold to send a ${gift.name}.`,
        'warning'
      );
      setCoinStoreOpen(true);
      return;
    }

    const senderId = activeUser.id;
    const senderName = activeUser.name;

    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === senderId ? { ...u, coins: u.coins - gift.cost } : u
      ),
      messages: [
        ...prev.messages,
        {
          id: `m_gift_${Date.now()}`,
          senderId,
          receiverId: recipientId,
          text: gift.tagline,
          createdAt: Date.now(),
          kind: 'gift',
          gift: {
            id: gift.id,
            name: gift.name,
            emoji: gift.emoji,
            cost: gift.cost,
          },
        },
      ],
      posts: [
        {
          id: `p_gift_${Date.now()}`,
          authorId: senderId,
          content: `Sent ${gift.emoji} ${gift.name} to ${recipient.name}!`,
          createdAt: Date.now(),
          likes: [],
          category: 'gift',
        },
        ...prev.posts,
      ],
    }));

    notify(`Sent ${gift.emoji} ${gift.name} to ${recipient.name}!`, 'success');
    scheduleSimulatedReply(recipientId, senderId, senderName, gift.name, gift.id, 'gift');
  }

  function handleCreatePost(content: string, image?: string) {
    setState((prev) => ({
      ...prev,
      posts: [
        {
          id: `p_${Date.now()}`,
          authorId: prev.activeUserId,
          content,
          image,
          createdAt: Date.now(),
          likes: [],
          category: 'status',
        },
        ...prev.posts,
      ],
    }));
    notify('Status posted!', 'success');
  }

  function handleTogglePostLike(postId: string) {
    setState((prev) => ({
      ...prev,
      posts: prev.posts.map((post) => {
        if (post.id !== postId) return post;
        const alreadyLiked = post.likes.includes(prev.activeUserId);
        return {
          ...post,
          likes: alreadyLiked
            ? post.likes.filter((id) => id !== prev.activeUserId)
            : [...post.likes, prev.activeUserId],
        };
      }),
    }));
  }

  function handleAddFeedComment(postId: string, text: string) {
    const trimmed = text.trim();
    if (!trimmed) return;
    setState((prev) => ({
      ...prev,
      posts: prev.posts.map((post) =>
        post.id === postId
          ? {
              ...post,
              comments: [
                ...(post.comments ?? []),
                {
                  id: `fc_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
                  authorId: prev.activeUserId,
                  text: trimmed,
                  createdAt: Date.now(),
                },
              ],
            }
          : post
      ),
    }));
  }

  function handleAddProfileComment(profileUserId: string, text: string) {
    const trimmed = text.trim();
    if (!trimmed) return;
    setState((prev) => ({
      ...prev,
      profileComments: [
        {
          id: `pc_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
          profileUserId,
          authorId: prev.activeUserId,
          text: trimmed,
          createdAt: Date.now(),
        },
        ...prev.profileComments,
      ],
    }));
    notify('Comment posted on profile wall!', 'success');
  }

  function handleSendFriendRequest(targetId: string) {
    const target = usersById[targetId];
    if (!target || targetId === activeUser.id) return;
    setState((prev) => ({
      ...prev,
      friendRequests: [
        {
          id: `fr_${Date.now()}`,
          fromUserId: prev.activeUserId,
          toUserId: targetId,
          status: 'pending',
          createdAt: Date.now(),
        },
        ...prev.friendRequests,
      ],
    }));
    notify(`Friend request sent to ${target.name}!`, 'success');
  }

  function handleAcceptFriendRequest(requestId: string) {
    setState((prev) => ({
      ...prev,
      friendRequests: prev.friendRequests.map((r) =>
        r.id === requestId ? { ...r, status: 'accepted' } : r
      ),
    }));
    notify('Friend request accepted!', 'success');
  }

  function handleAcceptFriendRequestFromUser(fromUserId: string) {
    const target = usersById[fromUserId];
    setState((prev) => ({
      ...prev,
      friendRequests: prev.friendRequests.map((r) =>
        r.fromUserId === fromUserId && r.toUserId === prev.activeUserId && r.status === 'pending'
          ? { ...r, status: 'accepted' }
          : r
      ),
    }));
    notify(
      target ? `You and ${target.name} are now Friends!` : 'Friend request accepted!',
      'success'
    );
  }

  function handleDeclineFriendRequest(requestId: string) {
    setState((prev) => ({
      ...prev,
      friendRequests: prev.friendRequests.map((r) =>
        r.id === requestId ? { ...r, status: 'declined' } : r
      ),
    }));
    notify('Friend request declined.', 'info');
  }

  function handleUpdateProfile(updates: Partial<UserProfile>) {
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === prev.activeUserId ? { ...u, ...updates } : u
      ),
    }));
  }

  function handleSwitchUser(userId: string) {
    const next = usersById[userId];
    if (!next) return;
    setState((prev) => ({ ...prev, activeUserId: userId }));
    setSelectedChatUserId(null);
    setLatestMatchUserId(null);
    setReportTargetId(null);
    setLuvTargetId(null);
    setReportBanner(null);
    notify(`Signed in as ${next.name}.`, 'info');
  }

  function handleBlockUser(targetId: string) {
    const target = usersById[targetId];
    if (!target || targetId === activeUser.id) return;

    setState((prev) => {
      const existing = prev.blockedUsers[prev.activeUserId] ?? [];
      if (existing.includes(targetId)) return prev;
      return {
        ...prev,
        blockedUsers: {
          ...prev.blockedUsers,
          [prev.activeUserId]: [targetId, ...existing],
        },
      };
    });

    if (viewingUserId === targetId) setViewingUserId(null);
    if (selectedChatUserId === targetId) setSelectedChatUserId(null);
    if (flirtTargetId === targetId) setFlirtTargetId(null);
    if (luvTargetId === targetId) setLuvTargetId(null);
    notify(
      `${target.name} has been blocked and hidden from your Browse, Meet Me, Feed, and Messages.`,
      'info'
    );
  }

  function handleUnblockUser(targetId: string) {
    const target = usersById[targetId];
    setState((prev) => ({
      ...prev,
      blockedUsers: {
        ...prev.blockedUsers,
        [prev.activeUserId]: (prev.blockedUsers[prev.activeUserId] ?? []).filter(
          (id) => id !== targetId
        ),
      },
    }));
    notify(
      target ? `${target.name} has been unblocked.` : 'User unblocked.',
      'success'
    );
  }

  function handleSubmitReport(targetId: string, reasons: ReportReason[], details: string) {
    const target = usersById[targetId];
    if (!target) return;

    setState((prev) => ({
      ...prev,
      reports: [
        {
          id: `rep_${Date.now()}`,
          reporterId: prev.activeUserId,
          targetId,
          reasons,
          details,
          createdAt: Date.now(),
        },
        ...prev.reports,
      ],
    }));

    setReportTargetId(null);
    setReportBanner(
      `Report submitted for ${target.name} (${reasons.join(', ')}). Our safety team logs every report locally for review.`
    );
    notify(`⚠️ Report logged for ${target.name}. Thank you for keeping Luv-Hearts safe.`, 'success');
  }

  function handleCreateUser(profileData: Omit<UserProfile, 'id'>) {
    const newId = `u_${Date.now()}`;
    const newUser: UserProfile = { ...profileData, id: newId };

    setState((prev) => ({
      ...prev,
      activeUserId: newId,
      users: [newUser, ...prev.users],
      swipes: {
        ...prev.swipes,
        u_chloe: { ...(prev.swipes.u_chloe ?? {}), [newId]: 'like' },
        u_marcus: { ...(prev.swipes.u_marcus ?? {}), [newId]: 'like' },
      },
      posts: [
        {
          id: `p_join_${Date.now()}`,
          authorId: newId,
          content: `Just joined Luv-Hearts from ${newUser.city}! Say hi or buy me on Pets.`,
          createdAt: Date.now(),
          likes: [],
          category: 'status',
        },
        ...prev.posts,
      ],
    }));

    setActiveTab('pets');
    setSubTabs((prev) => ({ ...prev, pets: 'buy-pets' }));
    setSelectedChatUserId(null);
    setLatestMatchUserId(null);
    setIsLoggedIn(true);
    notify(
      `Welcome, ${newUser.name}! ${formatCash(newUser.petCash)} Starting Cash, ${formatCash(newUser.petValue)} Value, 10 Free Luvs & ${newUser.coins.toLocaleString()} Gold added.`,
      'success'
    );
  }

  function handleInlineLogin(identifier: string) {
    const query = identifier.trim().toLowerCase();
    const matched = state.users.find(
      (u) =>
        u.name.toLowerCase().includes(query) ||
        u.id.toLowerCase() === query ||
        u.name.toLowerCase().split(' ')[0] === query.split('@')[0]
    );
    const targetUser = matched ?? activeUser;
    const now = Date.now();
    setState((prev) => ({
      ...prev,
      activeUserId: targetUser.id,
      users: prev.users.map((u) =>
        u.id === targetUser.id ? { ...u, online: true, lastActiveAt: now } : u
      ),
    }));
    setActiveTab('pets');
    setSubTabs((prev) => ({ ...prev, pets: 'home' }));
    setViewingUserId(null);
    setIsLoggedIn(true);
    notify(`Welcome back, ${targetUser.name}!`, 'success');
  }

  function handleEnterDemo() {
    setActiveTab('pets');
    setSubTabs((prev) => ({ ...prev, pets: 'home' }));
    setViewingUserId(null);
    setIsLoggedIn(true);
    notify(`Signed in as ${activeUser.name} (Instant Demo Mode)!`, 'success');
  }

  function handleLogout() {
    setViewingUserId(null);
    setIsLoggedIn(false);
    notify('Signed out — showing the public Welcome page.', 'info');
  }

  function handleClaimDailyBonus() {
    if (!dailyBonusAvailable) {
      notify('You already claimed today’s free bonus.', 'info');
      return;
    }
    const today = getTodayKey();
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === prev.activeUserId
          ? {
              ...u,
              coins: u.coins + 250,
              petCash: u.petCash + 2500,
              lastDailyBonusDate: today,
            }
          : u
      ),
    }));
    notify('Claimed +250 Gold & +$2,500 Pet Cash!', 'success');
  }

  function handleConvertGoldToCash(goldCost: number, cashGain: number) {
    if (activeUser.coins < goldCost) {
      notify(`You need ${goldCost} Gold to convert.`, 'warning');
      return;
    }
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === prev.activeUserId
          ? { ...u, coins: u.coins - goldCost, petCash: u.petCash + cashGain }
          : u
      ),
    }));
    notify(`Converted ${goldCost} Gold into ${formatCash(cashGain)} Pet Cash!`, 'success');
  }

  function handleTestPurchase(pkg: CoinPackage) {
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === prev.activeUserId ? { ...u, coins: u.coins + pkg.coins } : u
      ),
    }));
    notify(`Added +${pkg.coins.toLocaleString()} Gold (${pkg.title})!`, 'success');
  }

  function handleResetDemoData() {
    const fresh = resetAppState();
    setState(fresh);
    setActiveTab('pets');
    setSubTabs({
      home: 'viewed',
      browse: 'all',
      meet: 'play',
      luv: 'received',
      pets: 'home',
      messages: 'inbox',
      profile: 'view',
    });
    setSelectedInterest(null);
    setSelectedChatUserId(null);
    setViewingUserId(null);
    setFlirtTargetId(null);
    setLuvTargetId(null);
    setReportTargetId(null);
    setReportBanner(null);
    setLatestMatchUserId(null);
    setConfirmReset(false);
    notify('Demo data reset to fresh defaults.', 'info');
  }

  function renderSimpleUserGrid(title: string, emptyText: string, list: UserProfile[], icon: ReactNode) {
    return (
      <section className="mx-auto max-w-4xl space-y-4">
        <h1 className="inline-flex items-center gap-2 font-display text-2xl font-extrabold text-slate-900">
          {icon}
          {title} ({list.length})
        </h1>
        {list.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
            {emptyText}
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
            {list.map((u) => (
              <div
                key={u.id}
                className="flex flex-col rounded-xl border border-slate-200 bg-white p-4 shadow-xs"
              >
                <button
                  type="button"
                  onClick={() => handleViewProfile(u.id)}
                  className="flex items-center gap-3 text-left cursor-pointer"
                >
                  <Avatar src={u.avatar} name={u.name} className="h-14 w-14 rounded-full" online={isUserVisiblyOnline(u)} />
                  <div className="min-w-0">
                    <p className="truncate font-display text-base font-bold text-slate-900">{u.name}</p>
                    <p className="text-xs text-slate-500">{u.age} · {u.city}</p>
                    <div className="mt-0.5 flex items-center gap-1.5">
                      <span className="text-xs font-semibold text-emerald-700 tabular-nums">{formatCash(u.petValue)}</span>
                      <TierBadge value={u.petValue} compact />
                    </div>
                  </div>
                </button>
                <div className="mt-3 space-y-2">
                  <PetActionButtons
                    target={u}
                    activeUser={activeUser}
                    isWished={wishListIds.includes(u.id)}
                    onBuyPet={handleBuyPet}
                    onBuyAgainPet={handleBuyAgainPet}
                    onToggleWishList={handleToggleWishList}
                    compact
                  />
                  <button
                    type="button"
                    onClick={() => handleOpenChat(u.id)}
                    className="w-full inline-flex items-center justify-center gap-1 rounded-lg bg-[#2563eb] py-1.5 text-xs font-bold text-white hover:bg-blue-700 cursor-pointer"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    Chat
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    );
  }

  if (!isLoggedIn) {
    return (
      <>
        <PublicLandingPage
          users={state.users}
          getUserLuvCount={getUserLuvCount}
          onLoginSuccess={handleInlineLogin}
          onRegisterUser={handleCreateUser}
          onEnterDemo={handleEnterDemo}
          onNotify={notify}
        />
        <Toast toast={toast} onDismiss={() => setToast(null)} />
      </>
    );
  }

  return (
    <>
      <AppShell
        activeTab={activeTab}
        activeSubTab={subTabs[activeTab]}
        subNavItems={subNavItems}
        onSelectSection={handleSelectSection}
        onSelectSubTab={handleSelectSubTab}
        onGoToProfileSubTab={(sub) => handleGoToTab('profile', sub)}
        activeUser={activeUser}
        allUsers={visibleUsers}
        onViewProfile={handleViewProfile}
        onToggleOnlineStatus={handleToggleOnlineStatus}
        unreadMessageCount={unreadMessageCount}
        pendingFriendsCount={pendingIncomingRequestsCount}
        profileViewsCount={myVisitsCount}
        notifications={notifications}
        unreadNotificationCount={unreadNotificationCount}
        onMarkNotificationsRead={handleMarkNotificationsRead}
        onOpenAccountModal={() => setAccountModalOpen(true)}
        onOpenCoinStore={() => setCoinStoreOpen(true)}
        onLogout={handleLogout}
        theme={theme}
        onToggleTheme={handleToggleTheme}
      >
        {reportBanner && (
          <div
            role="status"
            className="mb-4 flex items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-900 shadow-2xs"
          >
            <span className="inline-flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
              <span>{reportBanner}</span>
            </span>
            <button
              type="button"
              onClick={() => setReportBanner(null)}
              aria-label="Dismiss report confirmation"
              className="rounded-md p-1 text-emerald-700 hover:bg-emerald-100 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Full-Page Classic Tagged User Profile when viewing any member */}
        {viewingUser ? (
          <UserProfilePage
            user={viewingUser}
            allUsers={visibleUsers}
            usersById={usersById}
            activeUser={activeUser}
            achievements={getUserAchievements(viewingUser.id)}
            isWished={wishListIds.includes(viewingUser.id)}
            wishListIds={wishListIds}
            wishLists={state.wishLists}
            petActivity={state.petActivity}
            luvCount={getUserLuvCount(viewingUser.id)}
            profileComments={state.profileComments}
            friendRequests={state.friendRequests}
            onBack={() => setViewingUserId(null)}
            onViewProfile={handleViewProfile}
            onOpenChat={(id) => {
              setViewingUserId(null);
              handleOpenChat(id);
            }}
            onOpenSendLuv={setLuvTargetId}
            onSendWink={handleSendWink}
            onOpenFlirtModal={setFlirtTargetId}
            onSendFriendRequest={handleSendFriendRequest}
            onAcceptFriendRequestFromUser={handleAcceptFriendRequestFromUser}
            onBuyPet={handleBuyPet}
            onBuyAgainPet={handleBuyAgainPet}
            onToggleWishList={handleToggleWishList}
            onAddProfileComment={handleAddProfileComment}
            onSelectInterest={handleSelectInterestTag}
            onBlockUser={handleBlockUser}
            onReportUser={setReportTargetId}
            onGoToProfileSubTab={(sub) => handleGoToTab('profile', sub)}
            onGoToTab={handleGoToTab}
          />
        ) : (
          <>
            {/* ACTIVITY & PROFILE VIEWS */}
            {activeTab === 'home' && subTabs.home !== 'requests' && (
              <ActivityViewsPage
                key={subTabs.home}
                initialTab={subTabs.home === 'luvs' ? 'likes' : 'visitors'}
                activeUser={activeUser}
                users={visibleUsers}
                usersById={usersById}
                visits={visibleVisits}
                luvs={visibleLuvs}
                matches={state.matches}
                swipes={state.swipes}
                onViewProfile={handleViewProfile}
                onOpenChat={handleOpenChat}
                onSwipeLikeBack={(id) => handleSwipe(id, 'like')}
                onOpenSendLuv={setLuvTargetId}
              />
            )}
            {activeTab === 'home' && subTabs.home === 'requests' && (
              <FriendRequestsPage
                friendRequests={state.friendRequests}
                usersById={usersById}
                activeUser={activeUser}
                onAcceptRequest={handleAcceptFriendRequest}
                onDeclineRequest={handleDeclineFriendRequest}
                onViewProfile={handleViewProfile}
                onOpenChat={handleOpenChat}
              />
            )}

            {/* BROWSE */}
            {activeTab === 'browse' && (
              <BrowsePage
                activeSubTab={subTabs.browse}
                users={visibleUsers}
                activeUser={activeUser}
                wishListIds={wishListIds}
                friendRequests={state.friendRequests}
                selectedInterest={selectedInterest}
                onClearInterest={() => setSelectedInterest(null)}
                onSelectInterest={handleSelectInterestTag}
                onViewProfile={handleViewProfile}
                onOpenChat={handleOpenChat}
                onSendFriendRequest={handleSendFriendRequest}
                onBuyPet={handleBuyPet}
                onBuyAgainPet={handleBuyAgainPet}
                onToggleWishList={handleToggleWishList}
                getUserLuvCount={getUserLuvCount}
                onOpenSendLuv={setLuvTargetId}
              />
            )}

            {/* MEET ME */}
            {activeTab === 'meet' && subTabs.meet === 'play' && (
              <MeetMePage
                users={visibleUsers}
                usersById={usersById}
                activeUser={activeUser}
                userSwipes={userSwipes}
                swipeHistory={state.swipeHistory[activeUser.id] ?? []}
                mutualMatchUsers={matchUsersForActive}
                latestMatchUser={latestMatchUser}
                onDismissMatchBanner={() => setLatestMatchUserId(null)}
                onSwipe={handleSwipe}
                onResetDeck={handleResetDeck}
                onOpenChat={handleOpenChat}
                onViewProfile={handleViewProfile}
                getUserLuvCount={getUserLuvCount}
                onOpenSendLuv={setLuvTargetId}
              />
            )}
            {activeTab === 'meet' && subTabs.meet === 'matches' &&
              renderSimpleUserGrid(
                'Mutual Matches',
                'Keep playing Meet Me to spark mutual matches!',
                matchUsersForActive,
                <Heart className="h-5 w-5 fill-[#e11d48] text-[#e11d48]" />
              )}
            {activeTab === 'meet' && subTabs.meet === 'want-to-meet' &&
              renderSimpleUserGrid(
                'Want to Meet You',
                'No new admirers right now — check back after playing Meet Me!',
                wantToMeetYouUsers,
                <Heart className="h-5 w-5 text-[#e11d48]" />
              )}
            {activeTab === 'meet' && subTabs.meet === 'liked' &&
              renderSimpleUserGrid(
                'People You Liked',
                'No likes yet — play Meet Me to start voting YES on profiles.',
                likedUsersForActive,
                <Heart className="h-5 w-5 fill-[#e11d48] text-[#e11d48]" />
              )}

            {/* VIRTUAL GIFTS & COINS */}
            {activeTab === 'luv' && (
              <VirtualGiftsPage
                activeUser={activeUser}
                users={visibleUsers}
                usersById={usersById}
                messages={visibleMessages}
                onSendGift={handleSendGift}
                onAddDemoCoins={handleAddDemoCoins}
                onViewProfile={handleViewProfile}
              />
            )}

            {/* PETS GAME */}
            {activeTab === 'pets' && (
              <PetsGamePage
                appState={state}
                activeSubTab={subTabs.pets}
                onChangeSubTab={(s) => setSubTabs((prev) => ({ ...prev, pets: s }))}
                users={visibleUsers}
                usersById={usersById}
                activeUser={activeUser}
                wishListIds={wishListIds}
                petActivity={state.petActivity}
                getUserAchievements={getUserAchievements}
                onBuyPet={handleBuyPet}
                onBuyAgainPet={handleBuyAgainPet}
                onSellPet={handleSellPet}
                onBuyTreat={handleBuyTreat}
                onToggleWishList={handleToggleWishList}
                onViewProfile={handleViewProfile}
                onOpenSendLuv={setLuvTargetId}
                onOpenChat={handleOpenChat}
                onOpenCoinStore={() => setCoinStoreOpen(true)}
                dailyBonusAvailable={dailyBonusAvailable}
                onClaimDailyBonus={handleClaimDailyBonus}
                onSelectInterest={handleSelectInterestTag}
                onGoToTab={handleGoToTab}
                onUpdateProfile={handleUpdateProfile}
                theme={theme}
              />
            )}

            {/* MESSAGES */}
            {activeTab === 'messages' && subTabs.messages === 'gifts' && (
              <section className="mx-auto max-w-4xl space-y-4">
                <h1 className="font-display text-2xl font-extrabold text-slate-900">
                  Virtual Gifts &amp; Flirts Log
                </h1>
                {visibleMessages.filter((m) => m.gift || m.kind === 'flirt' || m.kind === 'wink').length === 0 ? (
                  <div className="rounded-xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
                    No virtual gifts, winks, or Luv-Flirts sent yet.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
                    {visibleMessages
                      .filter((m) => m.gift || m.kind === 'flirt' || m.kind === 'wink')
                      .sort((a, b) => b.createdAt - a.createdAt)
                      .map((m) => {
                        const sender = usersById[m.senderId];
                        const receiver = usersById[m.receiverId];
                        if (!sender || !receiver) return null;
                        return (
                          <div key={m.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                            <div className="flex items-center gap-3 min-w-0">
                              <span className="text-2xl shrink-0">
                                {m.gift ? m.gift.emoji : m.kind === 'flirt' ? '💘' : '😉'}
                              </span>
                              <p className="truncate">
                                <strong>{sender.name}</strong>{' '}
                                {m.gift
                                  ? `sent ${m.gift.name} to `
                                  : m.kind === 'flirt'
                                  ? `sent a Luv-Flirt to `
                                  : `winked at `}
                                <strong>{receiver.name}</strong>
                                {m.kind === 'flirt' && (
                                  <span className="text-slate-500"> — &ldquo;{m.text}&rdquo;</span>
                                )}
                              </p>
                            </div>
                            <span className="shrink-0 text-xs font-semibold text-slate-500 tabular-nums">
                              {m.gift
                                ? `🪙 ${m.gift.cost} Gold`
                                : m.kind === 'flirt'
                                ? `🪙 ${m.flirtCost ?? FLIRT_COST_GOLD} Gold`
                                : 'Free'}
                            </span>
                          </div>
                        );
                      })}
                  </div>
                )}
              </section>
            )}
            {activeTab === 'messages' && (subTabs.messages === 'inbox' || subTabs.messages === 'sent') && (
              <MessagesPage
                users={visibleUsers}
                activeUser={activeUser}
                messages={visibleMessages}
                matches={state.matches}
                lastReadByPair={state.lastReadByPair ?? {}}
                selectedUserId={selectedChatUserId}
                typingUserId={typingUserId}
                onSelectUser={handleSelectChatUser}
                onSendMessage={handleSendMessage}
                onSendGift={handleSendGift}
                onToggleReaction={handleToggleMessageReaction}
                onViewProfile={handleViewProfile}
                onBlockUser={handleBlockUser}
                onReportUser={setReportTargetId}
              />
            )}

            {/* PROFILE */}
            {activeTab === 'profile' && subTabs.profile === 'view' && (
              <UserProfilePage
                user={activeUser}
                allUsers={visibleUsers}
                usersById={usersById}
                activeUser={activeUser}
                achievements={activeUserAchievements}
                isWished={false}
                wishListIds={wishListIds}
                wishLists={state.wishLists}
                petActivity={state.petActivity}
                luvCount={getUserLuvCount(activeUser.id)}
                profileComments={state.profileComments}
                friendRequests={state.friendRequests}
                onViewProfile={handleViewProfile}
                onOpenChat={handleOpenChat}
                onOpenSendLuv={setLuvTargetId}
                onSendWink={handleSendWink}
                onOpenFlirtModal={setFlirtTargetId}
                onSendFriendRequest={handleSendFriendRequest}
                onAcceptFriendRequestFromUser={handleAcceptFriendRequestFromUser}
                onBuyPet={handleBuyPet}
                onBuyAgainPet={handleBuyAgainPet}
                onToggleWishList={handleToggleWishList}
                onAddProfileComment={handleAddProfileComment}
                onSelectInterest={handleSelectInterestTag}
                onBlockUser={handleBlockUser}
                onReportUser={setReportTargetId}
                onGoToProfileSubTab={(sub) => handleGoToTab('profile', sub)}
                onGoToTab={handleGoToTab}
              />
            )}
            {activeTab === 'profile' && subTabs.profile !== 'view' && (
              <MyProfilePage
                activeSubTab={subTabs.profile}
                activeUser={activeUser}
                allUsers={state.users}
                usersById={usersById}
                achievements={activeUserAchievements}
                blockedUserIds={blockedUserIds}
                onUpdateProfile={handleUpdateProfile}
                onSelectInterest={handleSelectInterestTag}
                onUnblockUser={handleUnblockUser}
                onNotify={notify}
              />
            )}
          </>
        )}
      {/* Footer */}
      <footer
        className={
          activeTab === 'pets'
            ? theme === 'dark'
              ? 'border-t border-[#2a2d34] bg-[#17191d] pb-16 lg:pb-0'
              : 'border-t border-[#e2e8f0] bg-white pb-16 lg:pb-0'
            : theme === 'dark'
              ? 'mt-10 border-t border-[#2a2d34] bg-[#1c1e22] rounded-xl'
              : 'mt-10 border-t border-[#e2e8f0] bg-white rounded-xl'
        }
      >
        <div
          className={`flex flex-col gap-3 px-4 py-4 text-xs sm:flex-row sm:items-center sm:justify-between ${
            activeTab === 'pets' ? 'mx-auto max-w-[1160px]' : ''
          } ${theme === 'dark' ? 'text-[#94a3b8]' : 'text-slate-600'}`}
        >
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span
              className={`font-display font-bold ${
                theme === 'dark' ? 'text-[#f1f5f9]' : 'text-[#0f172a]'
              }`}
            >
              Luv-hearts
            </span>
            <span aria-hidden="true">·</span>
            <span>All profiles, Pet Cash, Coins, badges, messages, and photos save locally in your browser.</span>
          </div>

          <div className="flex items-center gap-2">
            {confirmReset ? (
              <>
                <span className={`font-medium ${theme === 'dark' ? 'text-[#f1f5f9]' : 'text-[#0f172a]'}`}>
                  Reset all local data?
                </span>
                <button
                  type="button"
                  onClick={handleResetDemoData}
                  className="rounded-lg bg-[#e11d48] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#be123c] cursor-pointer"
                >
                  Confirm Reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                    theme === 'dark'
                      ? 'border-[#2a2d34] bg-[#1c1e22] text-[#f1f5f9] hover:bg-[#25282e]'
                      : 'border-[#e2e8f0] bg-white text-[#0f172a] hover:bg-slate-50'
                  }`}
                >
                  Cancel
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={handleLogout}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    theme === 'dark'
                      ? 'border-[#2a2d34] bg-[#1c1e22] text-[#f1f5f9] hover:bg-[#25282e]'
                      : 'border-[#e2e8f0] bg-white text-[#0f172a] hover:border-rose-200 hover:bg-[#fff1f2] hover:text-[#be123c]'
                  }`}
                >
                  View Welcome Page
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    theme === 'dark'
                      ? 'border-[#2a2d34] bg-[#1c1e22] text-[#f1f5f9] hover:border-rose-500/50 hover:text-rose-400'
                      : 'border-[#e2e8f0] bg-white text-[#0f172a] hover:border-rose-200 hover:bg-[#fff1f2] hover:text-[#e11d48]'
                  }`}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset Demo Data
                </button>
              </>
            )}
          </div>
        </div>
      </footer>
      </AppShell>

      {/* Modals */}

      <ReportModal
        target={reportTarget}
        onClose={() => setReportTargetId(null)}
        onSubmitReport={handleSubmitReport}
      />

      <FlirtModal
        target={flirtTarget}
        activeUserGold={activeUser.coins}
        onClose={() => setFlirtTargetId(null)}
        onSendFlirt={handleSendFlirt}
        onOpenGoldStore={() => setCoinStoreOpen(true)}
      />

      <SendLuvModal
        target={luvTarget}
        activeUser={activeUser}
        targetLuvCount={luvTarget ? getUserLuvCount(luvTarget.id) : 0}
        onClose={() => setLuvTargetId(null)}
        onSendLuv={handleSendLuv}
        onResetDailyLuvs={handleResetDailyLuvs}
        onOpenGoldStore={() => setCoinStoreOpen(true)}
      />

      <AccountModal
        open={accountModalOpen}
        onClose={() => setAccountModalOpen(false)}
        users={state.users}
        activeUserId={activeUser.id}
        onSwitchUser={handleSwitchUser}
        onCreateUser={handleCreateUser}
        onNotify={notify}
      />

      <CoinStoreModal
        open={coinStoreOpen}
        onClose={() => setCoinStoreOpen(false)}
        activeUser={activeUser}
        stripeLinks={STRIPE_PAYMENT_LINKS}
        dailyBonusAvailable={dailyBonusAvailable}
        onClaimDailyBonus={handleClaimDailyBonus}
        onConvertGoldToCash={handleConvertGoldToCash}
        onTestPurchase={handleTestPurchase}
      />

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </>
  );
}
