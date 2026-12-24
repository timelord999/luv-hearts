import { useMemo, useRef, useState, type FormEvent } from 'react';
import { ShieldCheck, X } from 'lucide-react';
import { DAILY_FREE_LUV_LIMIT } from '../data/seedData';
import type { Gender, UserProfile } from '../types';
import { ANIMATED_AVATAR_PRESETS } from '../utils/animatedPresets';
import { formatShortCash } from '../utils/currency';
import { COUNTRY_OPTIONS, getCountryMeta } from '../utils/leaderboards';
import { getTodayKey, isUserVisiblyOnline } from '../utils/storage';
import { Avatar } from './Avatar';
import { CashDisplay } from './CashDisplay';

interface PublicLandingPageProps {
  users: UserProfile[];
  getUserLuvCount: (userId: string) => number;
  onLoginSuccess: (identifier: string) => void;
  onRegisterUser: (newUser: Omit<UserProfile, 'id'>) => void;
  onEnterDemo: () => void;
  onNotify: (text: string, tone?: 'success' | 'info' | 'warning') => void;
}

type InfoModalKey = 'about' | 'terms' | 'privacy' | 'safety' | 'help' | null;

const INFO_CONTENT: Record<
  Exclude<InfoModalKey, null>,
  { title: string; body: string[] }
> = {
  about: {
    title: 'About Luv Hearts',
    body: [
      'Luv Hearts brings back the classic social discovery experience—combining daily free Luvs, Meet Me voting, real-time messaging, custom profile skins, animated GIFs, and the Hearts trading game.',
      'Everything runs instantly in your browser via local storage so your accounts, cash, leaderboards, and conversations stay fast and private.',
    ],
  },
  terms: {
    title: 'Terms of Service',
    body: [
      'You must be at least 18 years old to register or participate on Luv Hearts.',
      'Be respectful and authentic when interacting with other members, posting status updates, or sending Luv notes.',
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    body: [
      'Every member controls their own privacy settings, including online visibility, who can send direct messages, and minimum buyer cash thresholds.',
      'All profile data and uploaded GIFs/photos are stored locally inside your browser storage for this session.',
    ],
  },
  safety: {
    title: 'Safety Tips',
    body: [
      'Use the Block or Report options on any member profile or conversation if someone makes you uncomfortable.',
      'Never share sensitive personal or financial details in public wall comments or early messages.',
    ],
  },
  help: {
    title: 'Help & Game Rules',
    body: [
      'New members start with $100,000 Cash, $10,000 Player Value, 1,000 Gold, and 10 Free Daily Luvs.',
      'Buying a Heart raises their value by 10%. Releasing a Heart refunds 60%. To qualify for Value leaderboards, keep Assets >= 45% of Value and Cash >= 10% of Assets.',
    ],
  },
};

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const DAYS = Array.from({ length: 31 }, (_, i) => i + 1);
const YEARS = Array.from({ length: 2008 - 1950 + 1 }, (_, i) => 2008 - i);

function computeAge(day: number, month: number, year: number): number {
  const now = new Date();
  let age = now.getFullYear() - year;
  const mDiff = now.getMonth() + 1 - month;
  if (mDiff < 0 || (mDiff === 0 && now.getDate() < day)) {
    age -= 1;
  }
  return age;
}

export function PublicLandingPage({
  users,
  getUserLuvCount,
  onLoginSuccess,
  onRegisterUser,
  onEnterDemo,
  onNotify,
}: PublicLandingPageProps) {
  const signupNameRef = useRef<HTMLInputElement>(null);

  // Top dark header inline login
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Right-side classic Tagged registration form
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [gender, setGender] = useState<Gender>('Woman');
  const [birthDay, setBirthDay] = useState(15);
  const [birthMonth, setBirthMonth] = useState(6);
  const [birthYear, setBirthYear] = useState(1998);
  const [countryCode, setCountryCode] = useState('GB');
  const [formError, setFormError] = useState('');

  const [promptMember, setPromptMember] = useState<UserProfile | null>(null);
  const [infoModal, setInfoModal] = useState<InfoModalKey>(null);

  const animatedSampleSrc = ANIMATED_AVATAR_PRESETS[0].src;

  // Build 12-tile 6x2 collage from live members (fallback cycles if <12 users)
  const wallTiles = useMemo(() => {
    if (users.length === 0) return [];
    const sorted = [...users].sort((a, b) => b.petValue - a.petValue);
    const tiles: { key: string; user: UserProfile }[] = [];
    const targetCount = 12;
    for (let i = 0; i < targetCount; i += 1) {
      const user = sorted[i % sorted.length];
      tiles.push({ key: `${user.id}-${i}`, user });
    }
    return tiles;
  }, [users]);

  function focusSignupCard() {
    setPromptMember(null);
    const el = document.getElementById('join-signup-card');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    window.setTimeout(() => signupNameRef.current?.focus(), 200);
  }

  function handleInlineLogin(e: FormEvent) {
    e.preventDefault();
    if (!loginEmail.trim()) {
      onNotify(
        'Enter your email or username to sign in (or click Try Instant Demo Account).',
        'warning'
      );
      return;
    }
    onLoginSuccess(loginEmail.trim());
  }

  function handleSignupSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError('');

    const trimmedName = username.trim();
    const trimmedEmail = email.trim();
    const age = computeAge(birthDay, birthMonth, birthYear);
    const countryMeta = getCountryMeta(countryCode);

    if (!trimmedName || trimmedName.length < 3) {
      setFormError('Username must be at least 3 characters.');
      return;
    }
    if (users.some((u) => u.name.trim().toLowerCase() === trimmedName.toLowerCase())) {
      setFormError('That username is already registered. Please choose another.');
      return;
    }
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setFormError('Please enter a valid email address.');
      return;
    }
    if (password.length < 4) {
      setFormError('Please create a password (at least 4 characters).');
      return;
    }
    if (age < 18) {
      setFormError('You must be at least 18 years old to join Luv Hearts.');
      return;
    }

    onRegisterUser({
      name: trimmedName,
      age,
      gender,
      city: countryMeta.name === 'United Kingdom' ? 'London' : countryMeta.name,
      countryCode: countryMeta.code,
      bio: `New on Luv Hearts from ${countryMeta.name}. Say hi, send Daily Luv, or buy my Heart!`,
      avatar: animatedSampleSrc,
      gallery: [animatedSampleSrc],
      online: true,
      petValue: 10000,
      ownerId: null,
      petCash: 100000,
      coins: 1000,
      lastActiveAt: Date.now(),
      joinedAt: Date.now(),
      interests: ['Travel', 'Music', 'Coffee'],
      isSample: false,
      profileSkin: {
        presetId: 'classic-rose',
        pattern: 'gradient',
        cardOpacity: 95,
        accentColor: '#e11d48',
      },
      dailyLuvRemaining: DAILY_FREE_LUV_LIMIT,
      lastLuvResetDate: getTodayKey(),
      luvReceived: 0,
      relationshipStatus: 'Single',
      lookingFor: 'Dating, New Friends & Fun',
    });
  }

  return (
    <div
      id="top"
      className="min-h-screen flex flex-col bg-gradient-to-b from-[#e9e9e9] via-[#f5f5f5] to-[#f5f5f5] text-[12px] text-[#333333]"
    >
      {/* 1. TOP DARK HEADER WITH INLINE LOGIN FORM (Classic Tagged) */}
      <header className="border-b border-black bg-gradient-to-b from-[#333333] to-[#1a1a1a] py-2.5 text-white">
        <div className="mx-auto flex max-w-[980px] flex-wrap items-center justify-between gap-3 px-3">
          <div className="flex items-baseline gap-2">
            <span className="text-[26px] font-bold leading-none tracking-tight text-[#ff4d88]">
              LuvHearts
            </span>
            <span className="hidden sm:inline text-[12px] font-normal text-[#bbbbbb]">
              The Social Network for Meeting New People
            </span>
          </div>

          <form
            onSubmit={handleInlineLogin}
            className="flex flex-wrap items-end gap-2"
          >
            <div>
              <label
                htmlFor="login-email"
                className="mb-0.5 block text-[11px] text-[#cccccc]"
              >
                Email or Username
              </label>
              <input
                id="login-email"
                type="text"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="e.g. Chloe Bennett"
                className="h-[25px] w-[145px] rounded-[2px] border border-[#111111] bg-white px-1.5 text-[12px] text-[#222222] focus:outline-none focus:ring-1 focus:ring-[#ff4d88]"
              />
            </div>
            <div>
              <label
                htmlFor="login-pass"
                className="mb-0.5 block text-[11px] text-[#cccccc]"
              >
                Password
              </label>
              <input
                id="login-pass"
                type="password"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="••••••"
                className="h-[25px] w-[125px] rounded-[2px] border border-[#111111] bg-white px-1.5 text-[12px] text-[#222222] focus:outline-none focus:ring-1 focus:ring-[#ff4d88]"
              />
            </div>
            <button
              type="submit"
              className="h-[25px] rounded-[2px] border border-[#222222] bg-gradient-to-b from-[#666666] to-[#444444] px-3 text-[12px] font-bold text-white hover:from-[#555555] hover:to-[#3a3a3a] cursor-pointer"
            >
              Sign In
            </button>
          </form>
        </div>
      </header>

      {/* 2. SPLIT-SCREEN MAIN CONTAINER */}
      <main className="mx-auto my-5 grid w-full max-w-[980px] flex-1 grid-cols-1 items-start gap-5 px-3 md:grid-cols-[1fr_340px]">
        {/* LEFT COLUMN: PHOTO COLLAGE & GAME SHOWCASE */}
        <section className="rounded-[3px] border border-[#d4d4d4] bg-white p-4">
          <h1 className="mb-1.5 text-[20px] font-bold leading-snug text-[#222222]">
            Meet New People, Play Hearts &amp; Climb the Top 10,000!
          </h1>
          <p className="mb-3.5 text-[13px] text-[#666666]">
            Join players buying Hearts, voting on Meet Me, sending Daily Luv, and competing for #1 in their country.
          </p>

          {/* 6x2 Square Member & Value Collage */}
          <div className="mb-3.5 grid grid-cols-3 gap-1.5 sm:grid-cols-6">
            {wallTiles.map(({ key, user }) => {
              const country = getCountryMeta(user.countryCode);
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setPromptMember(user)}
                  title={`${user.name} (${country.name}) — Click to join`}
                  className="group relative aspect-square overflow-hidden border border-[#cccccc] bg-[#eeeeee] cursor-pointer"
                >
                  <Avatar
                    src={user.avatar}
                    name={user.name}
                    className="h-full w-full rounded-none"
                    imgClassName="object-cover object-top transition-transform duration-200 group-hover:scale-105"
                  />
                  <span className="pointer-events-none absolute inset-x-0 bottom-0 truncate bg-black/75 px-0.5 py-0.5 text-center text-[10px] font-bold text-[#8ce000] tabular-nums">
                    {country.flag} {formatShortCash(user.petValue)}
                  </span>
                </button>
              );
            })}
          </div>

          {/* 3 Classic Tagged Pillars */}
          <div className="grid grid-cols-1 gap-3 border-t border-[#eeeeee] pt-3 sm:grid-cols-3">
            <div>
              <strong className="mb-1 block text-[12px] text-[#d62d66]">
                ❤️ Play Luv Hearts
              </strong>
              <p className="text-[11px] leading-relaxed text-[#666666]">
                Start with $100,000 free cash, buy your favorite members, and grow your value.
              </p>
            </div>
            <div>
              <strong className="mb-1 block text-[12px] text-[#d62d66]">
                🏆 Top 10,000 Rankings
              </strong>
              <p className="text-[11px] leading-relaxed text-[#666666]">
                Compete on live country and global leaderboards with country flag badges.
              </p>
            </div>
            <div>
              <strong className="mb-1 block text-[12px] text-[#d62d66]">
                💬 Meet Me &amp; Browse
              </strong>
              <p className="text-[11px] leading-relaxed text-[#666666]">
                Vote Yes or No on Meet Me, send Luv Gifts, and message new friends worldwide.
              </p>
            </div>
          </div>

          {/* Instant Demo Action Strip */}
          <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 rounded-[2px] border border-[#e6e6e6] bg-[#f9f9f9] px-3 py-2">
            <span className="text-[11px] text-[#555555]">
              Want to explore right away without registering?
            </span>
            <button
              type="button"
              onClick={onEnterDemo}
              className="rounded-[2px] border border-[#bbbbbb] bg-gradient-to-b from-white to-[#e6e6e6] px-3 py-1 text-[11px] font-bold text-[#333333] hover:bg-[#e0e0e0] cursor-pointer"
            >
              Try Instant Demo Account »
            </button>
          </div>
        </section>

        {/* RIGHT COLUMN: CLASSIC TAGGED REGISTRATION CARD */}
        <aside
          id="join-signup-card"
          className="rounded-[3px] border border-[#c8c8c8] bg-white shadow-[0_1px_3px_rgba(0,0,0,0.08)]"
        >
          <div className="border-b border-[#d4d4d4] bg-gradient-to-b from-[#f9f9f9] to-[#ececec] px-3.5 py-2.5">
            <h2 className="text-[16px] font-bold leading-tight text-[#222222]">
              Join Luv Hearts Free
            </h2>
            <span className="text-[11px] font-bold text-[#2a8a00]">
              🎁 Includes $100,000 Starting Cash Bonus!
            </span>
          </div>

          <form onSubmit={handleSignupSubmit} className="space-y-2.5 p-3.5">
            {formError && (
              <div
                role="alert"
                className="rounded-[2px] border border-[#f5c6cb] bg-[#f8d7da] px-2.5 py-1.5 text-[11px] font-bold text-[#721c24]"
              >
                {formError}
              </div>
            )}

            <div>
              <label
                htmlFor="reg-username"
                className="mb-0.5 block text-[11px] font-bold text-[#444444]"
              >
                Username
              </label>
              <input
                ref={signupNameRef}
                id="reg-username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Choose a display name"
                className="w-full rounded-[2px] border border-[#bbbbbb] bg-white px-2 py-1.5 text-[12px] text-[#333333] focus:border-[#ff4d88] focus:outline-none"
                required
              />
            </div>

            <div>
              <label
                htmlFor="reg-email"
                className="mb-0.5 block text-[11px] font-bold text-[#444444]"
              >
                Email Address
              </label>
              <input
                id="reg-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-[2px] border border-[#bbbbbb] bg-white px-2 py-1.5 text-[12px] text-[#333333] focus:border-[#ff4d88] focus:outline-none"
                required
              />
            </div>

            <div>
              <label
                htmlFor="reg-password"
                className="mb-0.5 block text-[11px] font-bold text-[#444444]"
              >
                Password
              </label>
              <input
                id="reg-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Create a password"
                className="w-full rounded-[2px] border border-[#bbbbbb] bg-white px-2 py-1.5 text-[12px] text-[#333333] focus:border-[#ff4d88] focus:outline-none"
                required
              />
            </div>

            <div>
              <label
                htmlFor="reg-gender"
                className="mb-0.5 block text-[11px] font-bold text-[#444444]"
              >
                Gender
              </label>
              <select
                id="reg-gender"
                value={gender}
                onChange={(e) => setGender(e.target.value as Gender)}
                className="w-full rounded-[2px] border border-[#bbbbbb] bg-white px-2 py-1.5 text-[12px] text-[#333333] focus:border-[#ff4d88] focus:outline-none"
              >
                <option value="Woman">Female</option>
                <option value="Man">Male</option>
                <option value="Non-binary">Non-binary</option>
              </select>
            </div>

            <div>
              <label className="mb-0.5 block text-[11px] font-bold text-[#444444]">
                Birthday (Must be 18+)
              </label>
              <div className="grid grid-cols-[1fr_1.4fr_1fr] gap-1.5">
                <select
                  aria-label="Birth day"
                  value={birthDay}
                  onChange={(e) => setBirthDay(Number(e.target.value))}
                  className="w-full rounded-[2px] border border-[#bbbbbb] bg-white px-1.5 py-1.5 text-[12px] text-[#333333]"
                >
                  {DAYS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Birth month"
                  value={birthMonth}
                  onChange={(e) => setBirthMonth(Number(e.target.value))}
                  className="w-full rounded-[2px] border border-[#bbbbbb] bg-white px-1.5 py-1.5 text-[12px] text-[#333333]"
                >
                  {MONTHS.map((m, idx) => (
                    <option key={m} value={idx + 1}>
                      {m}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Birth year"
                  value={birthYear}
                  onChange={(e) => setBirthYear(Number(e.target.value))}
                  className="w-full rounded-[2px] border border-[#bbbbbb] bg-white px-1.5 py-1.5 text-[12px] text-[#333333]"
                >
                  {YEARS.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor="reg-country"
                className="mb-0.5 block text-[11px] font-bold text-[#444444]"
              >
                Country (Sets Your Leaderboard Flag)
              </label>
              <select
                id="reg-country"
                value={countryCode}
                onChange={(e) => setCountryCode(e.target.value)}
                className="w-full rounded-[2px] border border-[#bbbbbb] bg-white px-2 py-1.5 text-[12px] text-[#333333] focus:border-[#ff4d88] focus:outline-none"
              >
                {COUNTRY_OPTIONS.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.flag} {c.name}
                  </option>
                ))}
              </select>
            </div>

            <p className="text-[10px] leading-snug text-[#777777]">
              By clicking <strong>Join Now</strong>, you confirm you are 18 or older and agree to the Luv Hearts{' '}
              <button
                type="button"
                onClick={() => setInfoModal('terms')}
                className="text-[#0066cc] hover:underline cursor-pointer"
              >
                Terms of Service
              </button>{' '}
              and{' '}
              <button
                type="button"
                onClick={() => setInfoModal('privacy')}
                className="text-[#0066cc] hover:underline cursor-pointer"
              >
                Privacy Policy
              </button>
              .
            </p>

            <button
              type="submit"
              className="w-full rounded-[3px] border border-[#cc6600] bg-gradient-to-b from-[#ff9900] to-[#e67300] py-2 text-[14px] font-bold text-white hover:from-[#e67300] hover:to-[#cc6600] cursor-pointer"
            >
              Join Now &raquo;
            </button>
          </form>
        </aside>
      </main>

      {/* 3. FOOTER */}
      <footer className="mx-auto mb-5 flex w-full max-w-[980px] flex-wrap items-center justify-between gap-2 border-t border-[#d4d4d4] px-3 pt-2.5 text-[11px] text-[#777777]">
        <div>&copy; 2026 Luv Hearts. All rights reserved.</div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setInfoModal('about')}
            className="text-[#0066cc] hover:underline cursor-pointer"
          >
            About
          </button>
          <span>•</span>
          <button
            type="button"
            onClick={() => setInfoModal('terms')}
            className="text-[#0066cc] hover:underline cursor-pointer"
          >
            Terms
          </button>
          <span>•</span>
          <button
            type="button"
            onClick={() => setInfoModal('privacy')}
            className="text-[#0066cc] hover:underline cursor-pointer"
          >
            Privacy
          </button>
          <span>•</span>
          <button
            type="button"
            onClick={() => setInfoModal('safety')}
            className="text-[#0066cc] hover:underline cursor-pointer"
          >
            Safety Tips
          </button>
          <span>•</span>
          <button
            type="button"
            onClick={() => setInfoModal('help')}
            className="text-[#0066cc] hover:underline cursor-pointer"
          >
            Help
          </button>
        </div>
      </footer>

      {/* Prompt Modal when clicking a Collage Tile */}
      {promptMember && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setPromptMember(null)}
        >
          <div
            className="w-full max-w-xs overflow-hidden rounded-[3px] border border-[#cccccc] bg-white shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#d4d4d4] bg-gradient-to-b from-[#f9f9f9] to-[#ececec] px-3 py-2">
              <strong className="text-[12px] text-[#222222]">
                Meet {promptMember.name}
              </strong>
              <button
                type="button"
                onClick={() => setPromptMember(null)}
                aria-label="Close prompt"
                className="text-[#666666] hover:text-[#111111] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-2.5 p-4 text-center">
              <Avatar
                src={promptMember.avatar}
                name={promptMember.name}
                className="mx-auto h-24 w-24 rounded-none border border-[#cccccc]"
                online={isUserVisiblyOnline(promptMember)}
                showGifBadge
              />
              <div>
                <p className="font-bold text-[14px] text-[#222222]">
                  {promptMember.name}, {promptMember.age}
                </p>
                <p className="text-[11px] text-[#666666]">
                  {getCountryMeta(promptMember.countryCode).flag}{' '}
                  {promptMember.city} • 💖 {getUserLuvCount(promptMember.id)} Luvs
                </p>
                <p className="mt-0.5 text-[12px] font-bold text-[#2a8a00]">
                  Heart Value: <CashDisplay value={promptMember.petValue} />
                </p>
              </div>
              <button
                type="button"
                onClick={focusSignupCard}
                className="w-full rounded-[3px] border border-[#cc6600] bg-gradient-to-b from-[#ff9900] to-[#e67300] py-2 text-[12px] font-bold text-white hover:from-[#e67300] hover:to-[#cc6600] cursor-pointer"
              >
                Join Free &amp; Get $100,000 Cash »
              </button>
              <button
                type="button"
                onClick={() => {
                  setPromptMember(null);
                  onEnterDemo();
                }}
                className="w-full rounded-[2px] border border-[#bbbbbb] bg-gradient-to-b from-white to-[#e6e6e6] py-1.5 text-[11px] font-bold text-[#333333] hover:bg-[#e0e0e0] cursor-pointer"
              >
                Sign In with Demo Account
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Footer Info Modal */}
      {infoModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setInfoModal(null)}
        >
          <div
            className="w-full max-w-md overflow-hidden rounded-[3px] border border-[#cccccc] bg-white shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#d4d4d4] bg-gradient-to-b from-[#f9f9f9] to-[#ececec] px-3 py-2">
              <strong className="inline-flex items-center gap-1.5 text-[13px] text-[#222222]">
                <ShieldCheck className="h-4 w-4 text-[#d62d66]" />
                {INFO_CONTENT[infoModal].title}
              </strong>
              <button
                type="button"
                onClick={() => setInfoModal(null)}
                aria-label="Close info modal"
                className="text-[#666666] hover:text-[#111111] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-2 p-4 text-[12px] leading-relaxed text-[#444444]">
              {INFO_CONTENT[infoModal].body.map((para, i) => (
                <p key={i}>{para}</p>
              ))}
              <div className="pt-2 text-right">
                <button
                  type="button"
                  onClick={() => setInfoModal(null)}
                  className="rounded-[2px] border border-[#bbbbbb] bg-gradient-to-b from-white to-[#e6e6e6] px-4 py-1 text-[11px] font-bold text-[#333333] hover:bg-[#e0e0e0] cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
