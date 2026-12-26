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
      className="min-h-screen flex flex-col bg-[#f5f6f8] text-slate-900"
    >
      {/* 1. CLEAN PERSISTENT HEADER WITH INLINE LOGIN */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#e11d48] text-white shadow-xs">
              <svg viewBox="0 0 24 24" className="h-4.5 w-4.5 fill-current" aria-hidden="true">
                <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
              </svg>
            </span>
            <div className="leading-none">
              <span className="font-display text-xl font-extrabold tracking-tight text-slate-900">
                Luv<span className="text-[#e11d48]">-hearts</span>
              </span>
              <span className="hidden sm:block text-[11px] font-medium text-slate-500 mt-0.5">
                Meet, match, and play together
              </span>
            </div>
          </div>

          <form
            onSubmit={handleInlineLogin}
            className="flex flex-wrap items-end gap-2"
          >
            <div>
              <label
                htmlFor="login-email"
                className="mb-1 block text-[11px] font-semibold text-slate-600"
              >
                Email or Username
              </label>
              <input
                id="login-email"
                type="text"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="e.g. Chloe Bennett"
                className="h-9 w-[160px] rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs text-slate-900 focus:border-[#e11d48] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#e11d48]/15"
              />
            </div>
            <div>
              <label
                htmlFor="login-pass"
                className="mb-1 block text-[11px] font-semibold text-slate-600"
              >
                Password
              </label>
              <input
                id="login-pass"
                type="password"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="••••••"
                className="h-9 w-[135px] rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs text-slate-900 focus:border-[#e11d48] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#e11d48]/15"
              />
            </div>
            <button
              type="submit"
              className="h-9 rounded-lg bg-[#e11d48] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#be123c] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e11d48]/40"
            >
              Sign In
            </button>
          </form>
        </div>
      </header>

      {/* 2. SPLIT-SCREEN MAIN CONTAINER */}
      <main className="mx-auto my-8 grid w-full max-w-6xl flex-1 grid-cols-1 items-start gap-6 px-4 sm:px-6 lg:grid-cols-[1fr_380px]">
        {/* LEFT COLUMN: PHOTO SHOWCASE & FEATURES */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs">
          <p className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[#e11d48]">
            Original Social Discovery
          </p>
          <h1 className="font-display text-3xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-4xl">
            Discover people nearby, match fast &amp; climb the charts.
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-600">
            Browse real-looking profiles, vote in Discover, chat with live reactions, send custom virtual gifts, and play the Luv-hearts Pets game in one crisp dashboard.
          </p>

          {/* 6x2 Member Collage */}
          <div className="mt-6 grid grid-cols-3 gap-2.5 sm:grid-cols-6">
            {wallTiles.map(({ key, user }) => {
              const country = getCountryMeta(user.countryCode);
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setPromptMember(user)}
                  title={`${user.name} (${country.name}) — Click to join`}
                  className="group relative aspect-square overflow-hidden rounded-xl border border-slate-200 bg-slate-100 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e11d48]"
                >
                  <Avatar
                    src={user.avatar}
                    name={user.name}
                    className="h-full w-full rounded-none"
                    imgClassName="object-cover object-top transition-transform duration-200 group-hover:scale-105"
                  />
                  <span className="pointer-events-none absolute inset-x-0 bottom-0 truncate bg-gradient-to-t from-slate-950/80 via-slate-950/45 to-transparent px-1.5 pb-1 pt-3 text-left text-[10px] font-semibold text-white tabular-nums">
                    {country.flag} {formatShortCash(user.petValue)}
                  </span>
                </button>
              );
            })}
          </div>

          {/* 3 Feature Columns */}
          <div className="mt-6 grid grid-cols-1 gap-4 border-t border-slate-100 pt-5 sm:grid-cols-3">
            <div>
              <h2 className="font-display text-sm font-bold text-slate-900">
                Discover &amp; Match
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Use Yes, Maybe, or No with keyboard shortcuts and trigger instant mutual match alerts.
              </p>
            </div>
            <div>
              <h2 className="font-display text-sm font-bold text-slate-900">
                Real-Time Messages
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Split-pane inbox with unread badges, emoji reactions, and custom SVG virtual gifts.
              </p>
            </div>
            <div>
              <h2 className="font-display text-sm font-bold text-slate-900">
                Pets Game &amp; Rankings
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Start with $100,000 bonus cash, trade favorites, and climb global country boards.
              </p>
            </div>
          </div>

          {/* Instant Demo Action Strip */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200/80 bg-[#fff1f2] px-4 py-3">
            <span className="text-xs font-medium text-slate-700">
              Want to explore right away without registering?
            </span>
            <button
              type="button"
              onClick={onEnterDemo}
              className="rounded-lg bg-white border border-rose-200 px-3.5 py-2 text-xs font-semibold text-[#be123c] shadow-2xs transition-colors hover:bg-[#e11d48] hover:text-white hover:border-[#e11d48] cursor-pointer"
            >
              Try Instant Demo Account
            </button>
          </div>
        </section>

        {/* RIGHT COLUMN: REGISTRATION CARD */}
        <aside
          id="join-signup-card"
          className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
        >
          <div className="border-b border-slate-100 bg-white px-5 py-4">
            <h2 className="font-display text-lg font-extrabold leading-tight text-slate-900">
              Join Luv-hearts Free
            </h2>
            <p className="mt-1 text-xs font-semibold text-emerald-700">
              Includes $100,000 Starting Cash Bonus
            </p>
          </div>

          <form onSubmit={handleSignupSubmit} className="space-y-3.5 p-5">
            {formError && (
              <div
                role="alert"
                className="rounded-lg border border-rose-200 bg-[#fff1f2] px-3 py-2 text-xs font-semibold text-[#be123c]"
              >
                {formError}
              </div>
            )}

            <div>
              <label
                htmlFor="reg-username"
                className="mb-1 block text-xs font-semibold text-slate-700"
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
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-[#e11d48] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#e11d48]/15"
                required
              />
            </div>

            <div>
              <label
                htmlFor="reg-email"
                className="mb-1 block text-xs font-semibold text-slate-700"
              >
                Email Address
              </label>
              <input
                id="reg-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-[#e11d48] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#e11d48]/15"
                required
              />
            </div>

            <div>
              <label
                htmlFor="reg-password"
                className="mb-1 block text-xs font-semibold text-slate-700"
              >
                Password
              </label>
              <input
                id="reg-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Create a password"
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-[#e11d48] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#e11d48]/15"
                required
              />
            </div>

            <div>
              <label
                htmlFor="reg-gender"
                className="mb-1 block text-xs font-semibold text-slate-700"
              >
                Gender
              </label>
              <select
                id="reg-gender"
                value={gender}
                onChange={(e) => setGender(e.target.value as Gender)}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-[#e11d48] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#e11d48]/15"
              >
                <option value="Woman">Female</option>
                <option value="Man">Male</option>
                <option value="Non-binary">Non-binary</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Birthday (Must be 18+)
              </label>
              <div className="grid grid-cols-[1fr_1.4fr_1fr] gap-2">
                <select
                  aria-label="Birth day"
                  value={birthDay}
                  onChange={(e) => setBirthDay(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2 py-2 text-xs text-slate-900 focus:border-[#e11d48] focus:bg-white focus:outline-none"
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
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2 py-2 text-xs text-slate-900 focus:border-[#e11d48] focus:bg-white focus:outline-none"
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
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2 py-2 text-xs text-slate-900 focus:border-[#e11d48] focus:bg-white focus:outline-none"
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
                className="mb-1 block text-xs font-semibold text-slate-700"
              >
                Country (Sets Your Leaderboard Flag)
              </label>
              <select
                id="reg-country"
                value={countryCode}
                onChange={(e) => setCountryCode(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-[#e11d48] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#e11d48]/15"
              >
                {COUNTRY_OPTIONS.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.flag} {c.name}
                  </option>
                ))}
              </select>
            </div>

            <p className="text-[11px] leading-snug text-slate-500">
              By clicking <strong>Join Now</strong>, you confirm you are 18 or older and agree to the Luv-hearts{' '}
              <button
                type="button"
                onClick={() => setInfoModal('terms')}
                className="font-semibold text-[#e11d48] hover:underline cursor-pointer"
              >
                Terms of Service
              </button>{' '}
              and{' '}
              <button
                type="button"
                onClick={() => setInfoModal('privacy')}
                className="font-semibold text-[#e11d48] hover:underline cursor-pointer"
              >
                Privacy Policy
              </button>
              .
            </p>

            <button
              type="submit"
              className="w-full rounded-lg bg-[#e11d48] py-2.5 text-sm font-bold text-white shadow-xs transition-colors hover:bg-[#be123c] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e11d48]/40"
            >
              Join Now
            </button>
          </form>
        </aside>
      </main>

      {/* 3. FOOTER */}
      <footer className="mx-auto mb-6 flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-4 pt-4 text-xs text-slate-500 sm:px-6">
        <div>&copy; 2026 Luv-hearts. All rights reserved.</div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setInfoModal('about')}
            className="hover:text-[#e11d48] hover:underline cursor-pointer"
          >
            About
          </button>
          <button
            type="button"
            onClick={() => setInfoModal('terms')}
            className="hover:text-[#e11d48] hover:underline cursor-pointer"
          >
            Terms
          </button>
          <button
            type="button"
            onClick={() => setInfoModal('privacy')}
            className="hover:text-[#e11d48] hover:underline cursor-pointer"
          >
            Privacy
          </button>
          <button
            type="button"
            onClick={() => setInfoModal('safety')}
            className="hover:text-[#e11d48] hover:underline cursor-pointer"
          >
            Safety Tips
          </button>
          <button
            type="button"
            onClick={() => setInfoModal('help')}
            className="hover:text-[#e11d48] hover:underline cursor-pointer"
          >
            Help
          </button>
        </div>
      </footer>

      {/* Prompt Modal when clicking a Collage Tile */}
      {promptMember && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          onClick={() => setPromptMember(null)}
        >
          <div
            className="w-full max-w-xs overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
              <strong className="font-display text-sm font-bold text-slate-900">
                Meet {promptMember.name}
              </strong>
              <button
                type="button"
                onClick={() => setPromptMember(null)}
                aria-label="Close prompt"
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-3 p-5 text-center">
              <Avatar
                src={promptMember.avatar}
                name={promptMember.name}
                className="mx-auto h-24 w-24 rounded-2xl border border-slate-200"
                online={isUserVisiblyOnline(promptMember)}
                showGifBadge
              />
              <div>
                <p className="font-display text-base font-bold text-slate-900">
                  {promptMember.name}, {promptMember.age}
                </p>
                <p className="text-xs text-slate-500">
                  {getCountryMeta(promptMember.countryCode).flag}{' '}
                  {promptMember.city} · {getUserLuvCount(promptMember.id)} Luvs
                </p>
                <p className="mt-1 text-xs font-bold text-emerald-700 tabular-nums">
                  Heart Value: <CashDisplay value={promptMember.petValue} />
                </p>
              </div>
              <button
                type="button"
                onClick={focusSignupCard}
                className="w-full rounded-lg bg-[#e11d48] py-2.5 text-xs font-bold text-white transition-colors hover:bg-[#be123c] cursor-pointer"
              >
                Join Free &amp; Get $100,000 Cash
              </button>
              <button
                type="button"
                onClick={() => {
                  setPromptMember(null);
                  onEnterDemo();
                }}
                className="w-full rounded-lg border border-slate-200 bg-white py-2 text-xs font-semibold text-slate-700 hover:bg-[#fff1f2] hover:text-[#be123c] cursor-pointer"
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          onClick={() => setInfoModal(null)}
        >
          <div
            className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <strong className="inline-flex items-center gap-2 font-display text-sm font-bold text-slate-900">
                <ShieldCheck className="h-4 w-4 text-[#e11d48]" />
                {INFO_CONTENT[infoModal].title}
              </strong>
              <button
                type="button"
                onClick={() => setInfoModal(null)}
                aria-label="Close info modal"
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-3 p-5 text-sm leading-relaxed text-slate-600">
              {INFO_CONTENT[infoModal].body.map((para, i) => (
                <p key={i}>{para}</p>
              ))}
              <div className="pt-2 text-right">
                <button
                  type="button"
                  onClick={() => setInfoModal(null)}
                  className="rounded-lg border border-slate-200 bg-white px-4 py-1.5 text-xs font-semibold text-slate-700 hover:bg-[#fff1f2] hover:text-[#be123c] cursor-pointer"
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
