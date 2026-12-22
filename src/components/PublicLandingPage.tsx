import { useRef, useState, type FormEvent } from 'react';
import {
  ArrowRight,
  Heart,
  LogIn,
  Palette,
  PawPrint,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { DAILY_FREE_LUV_LIMIT } from '../data/seedData';
import type { Gender, UserProfile } from '../types';
import { ANIMATED_AVATAR_PRESETS } from '../utils/animatedPresets';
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

type InfoModalKey = 'about' | 'safety' | 'guidelines' | 'pets-rules' | null;

const INFO_CONTENT: Record<
  Exclude<InfoModalKey, null>,
  { title: string; body: string[] }
> = {
  about: {
    title: 'About Luv-Hearts',
    body: [
      'Luv-Hearts brings back the energy of classic social discovery portals—mixing genuine connections, daily free Luvs, custom profile skins, animated GIF avatars, and the addictive Pets trading game.',
      'Everything in this app runs locally in your browser using localStorage so your profiles, Pet Cash, Gold, badges, Luvs, and messages stay instant and private.',
    ],
  },
  safety: {
    title: 'Safety & Privacy',
    body: [
      'Every member controls their own Privacy Settings: toggle online visibility, restrict direct messages to mutual matches, or set a minimum buyer Pet Cash threshold.',
      'You can block or report any member discreetly from their profile at any time.',
    ],
  },
  guidelines: {
    title: 'Community Guidelines',
    body: [
      'Be respectful, authentic, and kind in chats, profile comments, and Secret Admirer Luv notes.',
      'Keep profiles and uploaded photos/GIFs suitable for all adult (18+) members. Harassment, spam, or impersonation is not permitted.',
    ],
  },
  'pets-rules': {
    title: 'Pets Trading Rules',
    body: [
      'Every new member starts as a Free Agent valued at $500 with $10,000 Pet Cash and 1,000 Gold.',
      'Buying a Pet raises their value by 10%. Using Buy Again pays the 10% difference—half goes to the Pet and half goes to the previous owner as flip profit.',
      'Releasing a Pet refunds 60% of its current value. Climb from Starter through Bronze, Silver, Gold, Diamond, and Master tiers!',
    ],
  },
};

export function PublicLandingPage({
  users,
  getUserLuvCount,
  onLoginSuccess,
  onRegisterUser,
  onEnterDemo,
  onNotify,
}: PublicLandingPageProps) {
  const signupNameRef = useRef<HTMLInputElement>(null);

  // Inline top-bar login state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Floating Sign-Up card state
  const [displayName, setDisplayName] = useState('');
  const [gender, setGender] = useState<Gender>('Woman');
  const [age, setAge] = useState('24');
  const [city, setCity] = useState('London');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [formError, setFormError] = useState('');

  // Prompt modal when clicking a preview member card
  const [promptMember, setPromptMember] = useState<UserProfile | null>(null);
  const [infoModal, setInfoModal] = useState<InfoModalKey>(null);

  const previewMembers = users.slice(0, 6);
  const animatedSampleSrc = ANIMATED_AVATAR_PRESETS[0].src;
  const communityAvatars = [
    animatedSampleSrc,
    ...users.slice(0, 4).map((u) => u.avatar),
  ];

  function focusSignupCard() {
    setPromptMember(null);
    const el = document.getElementById('join-signup-card');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    window.setTimeout(() => signupNameRef.current?.focus(), 300);
  }

  function handleInlineLogin(e: FormEvent) {
    e.preventDefault();
    if (!loginEmail.trim()) {
      onNotify('Enter your email or display name to log in (or use Try Instant Demo Account).', 'warning');
      return;
    }
    onLoginSuccess(loginEmail.trim());
  }

  function handleSignupSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError('');

    const trimmedName = displayName.trim();
    const trimmedCity = city.trim();
    const trimmedEmail = email.trim();
    const parsedAge = parseInt(age, 10);

    if (!trimmedName) {
      setFormError('Please enter your display name.');
      return;
    }
    if (Number.isNaN(parsedAge) || parsedAge < 18 || parsedAge > 99) {
      setFormError('You must be at least 18 years old to join Luv-Hearts.');
      return;
    }
    if (!trimmedCity) {
      setFormError('Please enter your city.');
      return;
    }
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setFormError('Please enter a valid email address.');
      return;
    }
    if (password.length < 4) {
      setFormError('Please choose a password (at least 4 characters).');
      return;
    }

    onRegisterUser({
      name: trimmedName,
      age: parsedAge,
      gender,
      city: trimmedCity,
      bio: `New on Luv-Hearts from ${trimmedCity}. Say hi, send a Daily Luv, or buy me on Pets!`,
      avatar: animatedSampleSrc,
      gallery: [animatedSampleSrc],
      online: true,
      petValue: 500,
      ownerId: null,
      petCash: 10000,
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
    <div className="min-h-screen flex flex-col bg-[#f4f4f6] text-slate-900">
      {/* Top Navigation Bar with Inline Classic Member Log In */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-sm shadow-2xs">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          {/* Logo */}
          <a
            href="#top"
            className="flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-[#e11d48] to-[#fb7185] text-sm text-white shadow-xs">
              <Heart className="h-4 w-4 fill-white" />
            </span>
            <span className="font-display text-lg font-extrabold tracking-tight text-slate-900">
              Luv-<span className="text-[#e11d48]">Hearts</span>
            </span>
          </a>

          {/* Anchor Links */}
          <nav
            aria-label="Landing navigation"
            className="hidden lg:flex items-center gap-5 text-xs font-semibold text-slate-600"
          >
            <a href="#how-it-works" className="hover:text-[#e11d48] transition-colors whitespace-nowrap">
              How It Works
            </a>
            <a href="#meet-people" className="hover:text-[#e11d48] transition-colors whitespace-nowrap">
              Meet People
            </a>
            <a href="#play-pets" className="hover:text-[#e11d48] transition-colors whitespace-nowrap">
              Play Pets
            </a>
            <a href="#daily-luvs" className="hover:text-[#e11d48] transition-colors whitespace-nowrap">
              Daily Luvs
            </a>
          </nav>

          {/* Compact Inline Member Log In Bar */}
          <form
            onSubmit={handleInlineLogin}
            className="flex items-center gap-1.5 flex-wrap sm:flex-nowrap"
          >
            <input
              type="text"
              value={loginEmail}
              onChange={(e) => setLoginEmail(e.target.value)}
              placeholder="Email or name"
              aria-label="Member login email or name"
              className="w-32 sm:w-36 rounded-md border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#e11d48] focus:bg-white focus:outline-none"
            />
            <input
              type="password"
              value={loginPassword}
              onChange={(e) => setLoginPassword(e.target.value)}
              placeholder="Password"
              aria-label="Member login password"
              className="w-24 sm:w-28 rounded-md border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#e11d48] focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded-md bg-slate-900 px-3 py-1.5 text-xs font-bold text-white transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogIn className="h-3.5 w-3.5" />
              Log In
            </button>
          </form>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Split Hero Section (Rose-Pink to Coral Gradient) */}
        <section className="relative overflow-hidden bg-gradient-to-br from-[#e11d48] via-[#f43f5e] to-[#fb7185] text-white">
          <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:items-center lg:py-16">
            {/* Left Side: Hook & Live Community Strip */}
            <div className="lg:col-span-7 space-y-6">
              <div className="space-y-4">
                <h1 className="font-display text-[clamp(2.1rem,4.2vw,3.5rem)] font-extrabold leading-[1.08] tracking-tight text-balance">
                  Meet New People, Send Daily Luv, and Build Your Pets Empire.
                </h1>
                <p className="max-w-2xl text-base sm:text-lg leading-relaxed text-rose-50/95">
                  Join Luv-Hearts for free—get 10 Free Luvs every day, swipe in Meet Me, customize your profile skin with animated GIFs, and buy &amp; trade Pets.
                </p>
              </div>

              {/* Live Community Strip */}
              <div className="flex flex-wrap items-center gap-4 pt-1">
                <div className="flex -space-x-2.5">
                  {communityAvatars.map((src, idx) => (
                    <div
                      key={`hero-avatar-${idx}`}
                      className="relative h-11 w-11 shrink-0 overflow-hidden rounded-full ring-2 ring-white bg-rose-200 shadow-sm"
                    >
                      <Avatar
                        src={src}
                        name={`Active member ${idx + 1}`}
                        className="h-full w-full"
                        showGifBadge={idx === 0}
                        gifBadgeClassName="bottom-0 left-1/2 -translate-x-1/2 text-[7px] px-1 py-0"
                      />
                    </div>
                  ))}
                </div>

                <div className="space-y-0.5 text-xs sm:text-sm font-semibold text-white">
                  <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 tabular-nums">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-emerald-300 ring-2 ring-emerald-400/40" />
                      1,420+ Members Online Now
                    </span>
                    <span aria-hidden="true" className="text-rose-200">
                      •
                    </span>
                    <span>💖 48,900 Luvs Sent Today</span>
                  </p>
                  <p className="text-xs font-medium text-rose-100">
                    Free forever · $10,000 starter Pet Cash · Instant demo access
                  </p>
                </div>
              </div>

              {/* Secondary Hero Actions */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <a
                  href="#meet-people"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-white/15 px-4 py-2.5 text-xs font-bold text-white ring-1 ring-white/30 backdrop-blur-xs transition-colors hover:bg-white/25 whitespace-nowrap"
                >
                  See Who&apos;s Online
                  <ArrowRight className="h-3.5 w-3.5" />
                </a>
                <button
                  type="button"
                  onClick={onEnterDemo}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-white px-4 py-2.5 text-xs font-bold text-[#e11d48] shadow-sm transition-colors hover:bg-rose-50 whitespace-nowrap cursor-pointer"
                >
                  Try Instant Demo Account
                </button>
              </div>
            </div>

            {/* Right Side: Floating Join Luv-Hearts Free Card */}
            <div className="lg:col-span-5">
              <div
                id="join-signup-card"
                className="rounded-2xl bg-white p-6 text-slate-900 shadow-2xl"
              >
                <div className="mb-4">
                  <h2 className="font-display text-xl font-extrabold text-slate-900">
                    Join Luv-Hearts Free
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Start with 10 Free Luvs/day, $10,000 Pet Cash &amp; 1,000 Gold.
                  </p>
                </div>

                {formError && (
                  <div
                    role="alert"
                    className="mb-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-[#e11d48]"
                  >
                    {formError}
                  </div>
                )}

                <form onSubmit={handleSignupSubmit} className="space-y-3">
                  <div>
                    <label
                      htmlFor="landing-name"
                      className="mb-1 block text-xs font-semibold text-slate-700"
                    >
                      Display Name
                    </label>
                    <input
                      ref={signupNameRef}
                      id="landing-name"
                      type="text"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="e.g. Sophie Bennett"
                      className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-[#e11d48] focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-100"
                    />
                  </div>

                  <div className="grid grid-cols-3 gap-2.5">
                    <div className="col-span-1">
                      <label
                        htmlFor="landing-gender"
                        className="mb-1 block text-xs font-semibold text-slate-700"
                      >
                        Gender
                      </label>
                      <select
                        id="landing-gender"
                        value={gender}
                        onChange={(e) => setGender(e.target.value as Gender)}
                        className="w-full rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-2 text-sm text-slate-900 focus:border-[#e11d48] focus:bg-white focus:outline-none"
                      >
                        <option value="Woman">Woman</option>
                        <option value="Man">Man</option>
                        <option value="Non-binary">Non-binary</option>
                      </select>
                    </div>
                    <div className="col-span-1">
                      <label
                        htmlFor="landing-age"
                        className="mb-1 block text-xs font-semibold text-slate-700"
                      >
                        Age (18+)
                      </label>
                      <input
                        id="landing-age"
                        type="number"
                        min={18}
                        max={99}
                        value={age}
                        onChange={(e) => setAge(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 tabular-nums focus:border-[#e11d48] focus:bg-white focus:outline-none"
                      />
                    </div>
                    <div className="col-span-1">
                      <label
                        htmlFor="landing-city"
                        className="mb-1 block text-xs font-semibold text-slate-700"
                      >
                        City
                      </label>
                      <input
                        id="landing-city"
                        type="text"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder="London"
                        className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-[#e11d48] focus:bg-white focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label
                        htmlFor="landing-email"
                        className="mb-1 block text-xs font-semibold text-slate-700"
                      >
                        Email
                      </label>
                      <input
                        id="landing-email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-[#e11d48] focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-100"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="landing-password"
                        className="mb-1 block text-xs font-semibold text-slate-700"
                      >
                        Password
                      </label>
                      <input
                        id="landing-password"
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Create password"
                        className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-[#e11d48] focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-100"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full rounded-xl bg-[#e11d48] px-4 py-3 text-sm font-extrabold text-white shadow-sm transition-colors hover:bg-rose-700 cursor-pointer"
                  >
                    Join Free &amp; Claim 10 Free Luvs 💖
                  </button>

                  <div className="relative py-1 text-center text-[11px] font-medium text-slate-400">
                    <span className="bg-white px-2 relative z-10">or jump straight in</span>
                    <div className="absolute inset-x-0 top-1/2 border-t border-slate-200" />
                  </div>

                  <button
                    type="button"
                    onClick={onEnterDemo}
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-xs font-bold text-slate-800 transition-colors hover:bg-slate-100 cursor-pointer"
                  >
                    Try Instant Demo Account
                  </button>
                </form>
              </div>
            </div>
          </div>
        </section>

        {/* Live Preview: Who's on Luv-Hearts Right Now (6-Card Horizontal Strip) */}
        <section id="meet-people" className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
          <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
                Live Preview: Who&apos;s on Luv-Hearts Right Now
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Click any member to sign up or log in and start chatting, sending Luv, or buying them on Pets.
              </p>
            </div>
            <button
              type="button"
              onClick={focusSignupCard}
              className="inline-flex items-center gap-1 text-xs font-bold text-[#e11d48] hover:underline whitespace-nowrap cursor-pointer"
            >
              Join Free to Browse All
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {previewMembers.map((member) => {
              const luvCount = getUserLuvCount(member.id);
              const online = isUserVisiblyOnline(member);
              return (
                <button
                  key={member.id}
                  type="button"
                  onClick={() => setPromptMember(member)}
                  className="group overflow-hidden rounded-xl border border-slate-200 bg-white text-left shadow-xs transition-all hover:-translate-y-0.5 hover:border-rose-300 hover:shadow-md cursor-pointer"
                >
                  <div className="relative aspect-square w-full overflow-hidden bg-slate-100">
                    <Avatar
                      src={member.avatar}
                      name={member.name}
                      className="h-full w-full"
                      imgClassName="object-cover object-top transition-transform duration-300 group-hover:scale-105"
                      online={online}
                      showGifBadge
                    />
                  </div>
                  <div className="p-2.5 space-y-1">
                    <p className="truncate font-display text-xs font-extrabold text-slate-900 group-hover:text-[#e11d48]">
                      {member.name}, <span className="tabular-nums">{member.age}</span>
                    </p>
                    <p className="truncate text-[11px] text-slate-500">{member.city}</p>
                    <div className="flex items-center justify-between pt-1 border-t border-slate-100 text-[11px] font-bold tabular-nums">
                      <span className="text-[#e11d48]">💖 {luvCount}</span>
                      <span className="text-emerald-700">
                        🐾 <CashDisplay value={member.petValue} />
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* 3-Column Feature Showcase: Why Luv-Hearts? */}
        <section id="how-it-works" className="border-t border-slate-200 bg-white">
          <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
            <div className="mx-auto max-w-2xl text-center mb-10">
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
                Why Luv-Hearts?
              </h2>
              <p className="mt-2 text-sm sm:text-base text-slate-600">
                Classic social discovery meets daily free Luvs, competitive Pets trading, and total self-expression.
              </p>
            </div>

            <div className="grid gap-6 md:grid-cols-3">
              {/* 1. 10 Free Luvs Every Day */}
              <article
                id="daily-luvs"
                className="flex flex-col rounded-xl border border-slate-200 bg-[#f9fafb] p-6 space-y-3"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-rose-100 text-[#e11d48]">
                  <Heart className="h-5 w-5 fill-[#e11d48]" />
                </div>
                <h3 className="font-display text-lg font-extrabold text-slate-900">
                  💖 10 Free Luvs Every Day
                </h3>
                <p className="text-sm leading-relaxed text-slate-600">
                  Send custom hearts, roses, and secret admirer notes daily to climb the Most Luv&apos;d charts.
                </p>
              </article>

              {/* 2. Addictive Pets Trading Game */}
              <article
                id="play-pets"
                className="flex flex-col rounded-xl border border-slate-200 bg-[#f9fafb] p-6 space-y-3"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                  <PawPrint className="h-5 w-5" />
                </div>
                <h3 className="font-display text-lg font-extrabold text-slate-900">
                  🐾 Addictive Pets Trading Game
                </h3>
                <p className="text-sm leading-relaxed text-slate-600">
                  Start with $10,000 Pet Cash, buy undervalued pets, earn 5% flip profits, and rise from Starter to Master tier.
                </p>
              </article>

              {/* 3. Custom Skins & Animated GIFs */}
              <article className="flex flex-col rounded-xl border border-slate-200 bg-[#f9fafb] p-6 space-y-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-100 text-[#2563eb]">
                  <Palette className="h-5 w-5" />
                </div>
                <h3 className="font-display text-lg font-extrabold text-slate-900">
                  🎨 Custom Skins &amp; Animated GIFs
                </h3>
                <p className="text-sm leading-relaxed text-slate-600">
                  Express yourself with 8 profile skins, animated GIF avatars, and live real-time chat.
                </p>
              </article>
            </div>
          </div>
        </section>
      </main>

      {/* Clean Footer */}
      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-6 text-xs text-slate-600 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <span className="font-display text-sm font-extrabold text-slate-900">
              💖 Luv-Hearts
            </span>
            <button
              type="button"
              onClick={() => setInfoModal('about')}
              className="hover:text-[#e11d48] hover:underline cursor-pointer"
            >
              About Luv-Hearts
            </button>
            <button
              type="button"
              onClick={() => setInfoModal('safety')}
              className="hover:text-[#e11d48] hover:underline cursor-pointer"
            >
              Safety &amp; Privacy
            </button>
            <button
              type="button"
              onClick={() => setInfoModal('guidelines')}
              className="hover:text-[#e11d48] hover:underline cursor-pointer"
            >
              Community Guidelines
            </button>
            <button
              type="button"
              onClick={() => setInfoModal('pets-rules')}
              className="hover:text-[#e11d48] hover:underline cursor-pointer"
            >
              Pets Rules
            </button>
          </div>

          <button
            type="button"
            onClick={onEnterDemo}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-bold text-[#e11d48] transition-colors hover:bg-rose-100 whitespace-nowrap cursor-pointer"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Switch to Logged-In Home Portal
          </button>
        </div>
      </footer>

      {/* Prompt Modal when clicking a Preview Member Card */}
      {promptMember && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          onClick={() => setPromptMember(null)}
        >
          <div
            className="w-full max-w-sm overflow-hidden rounded-2xl bg-white p-6 text-center shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-end -mt-2 -mr-2">
              <button
                type="button"
                onClick={() => setPromptMember(null)}
                aria-label="Close prompt"
                className="rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <Avatar
              src={promptMember.avatar}
              name={promptMember.name}
              className="mx-auto h-24 w-24 rounded-2xl border border-slate-200"
              online={isUserVisiblyOnline(promptMember)}
              showGifBadge
            />
            <div>
              <h3 className="font-display text-xl font-extrabold text-slate-900">
                Connect with {promptMember.name}, {promptMember.age}
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                {promptMember.city} · 💖 {getUserLuvCount(promptMember.id)} Luvs · 🐾{' '}
                <CashDisplay value={promptMember.petValue} className="font-bold text-emerald-700" />
              </p>
              <p className="mt-2 text-xs text-slate-600">
                Sign up free or log in to send {promptMember.name.split(' ')[0]} a Daily Luv, start a live chat, or buy them as a Pet!
              </p>
            </div>
            <div className="space-y-2">
              <button
                type="button"
                onClick={focusSignupCard}
                className="w-full rounded-xl bg-[#e11d48] px-4 py-2.5 text-xs font-extrabold text-white hover:bg-rose-700 cursor-pointer"
              >
                Sign Up Free &amp; Claim 10 Luvs 💖
              </button>
              <button
                type="button"
                onClick={() => {
                  setPromptMember(null);
                  onEnterDemo();
                }}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-2 text-xs font-bold text-slate-800 hover:bg-slate-100 cursor-pointer"
              >
                Log In Instantly (Demo Account)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Footer Info Modal */}
      {infoModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          onClick={() => setInfoModal(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <h3 className="inline-flex items-center gap-2 font-display text-lg font-extrabold text-slate-900">
                <ShieldCheck className="h-5 w-5 text-[#e11d48]" />
                {INFO_CONTENT[infoModal].title}
              </h3>
              <button
                type="button"
                onClick={() => setInfoModal(null)}
                aria-label="Close info modal"
                className="rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-2.5 text-sm leading-relaxed text-slate-600">
              {INFO_CONTENT[infoModal].body.map((para, i) => (
                <p key={i}>{para}</p>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setInfoModal(null)}
              className="w-full rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800 cursor-pointer"
            >
              Got It
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
