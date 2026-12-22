import { ArrowRightLeft, Check, ExternalLink, Gift, ShieldCheck, X } from 'lucide-react';
import { COIN_PACKAGES } from '../data/seedData';
import type { CoinPackage, StripePaymentLinks, UserProfile } from '../types';
import { formatCash } from '../utils/storage';

interface CoinStoreModalProps {
  open: boolean;
  onClose: () => void;
  activeUser: UserProfile;
  stripeLinks: StripePaymentLinks;
  dailyBonusAvailable: boolean;
  onClaimDailyBonus: () => void;
  onConvertGoldToCash: (goldCost: number, cashGain: number) => void;
  onTestPurchase: (pkg: CoinPackage) => void;
}

export function CoinStoreModal({
  open,
  onClose,
  activeUser,
  stripeLinks,
  dailyBonusAvailable,
  onClaimDailyBonus,
  onConvertGoldToCash,
  onTestPurchase,
}: CoinStoreModalProps) {
  if (!open) return null;

  const hasAnyRealLink = Boolean(
    stripeLinks.starter || stripeLinks.popular || stripeLinks.vip
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="coin-store-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl overflow-hidden rounded-2xl bg-white shadow-2xl animate-card-in max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-6 py-5">
          <div>
            <h2
              id="coin-store-title"
              className="font-display text-2xl font-bold tracking-tight text-slate-900"
            >
              Luv-Hearts Gold Store
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Gold:{' '}
              <span className="font-bold text-slate-900 tabular-nums">
                🪙 {activeUser.coins.toLocaleString()}
              </span>
              <span className="mx-1.5 text-slate-300">·</span>
              Pet Cash:{' '}
              <span className="font-bold text-emerald-700 tabular-nums">
                {formatCash(activeUser.petCash)}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close gold store"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Daily Bonus Strip */}
        <div className="border-b border-slate-100 bg-rose-50/70 px-6 py-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#e11d48] shadow-sm">
                <Gift className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900">
                  Daily Free Bonus Reward
                </p>
                <p className="text-xs text-slate-600">
                  {dailyBonusAvailable
                    ? 'Claim +250 Gold and +$2,500 Pet Cash right now for instant play.'
                    : 'Already claimed today — switch accounts or come back tomorrow.'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClaimDailyBonus}
              disabled={!dailyBonusAvailable}
              className={`shrink-0 whitespace-nowrap rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors ${
                dailyBonusAvailable
                  ? 'bg-[#e11d48] text-white shadow-sm hover:bg-rose-700 cursor-pointer'
                  : 'bg-slate-200 text-slate-500 cursor-not-allowed'
              }`}
            >
              {dailyBonusAvailable
                ? 'Claim +250 Gold & +$2,500 Cash'
                : 'Claimed Today ✓'}
            </button>
          </div>
        </div>

        {/* Instant Gold → Pet Cash Exchange */}
        <div className="border-b border-slate-100 bg-emerald-50/60 px-6 py-3.5">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2 text-xs text-slate-700">
              <ArrowRightLeft className="h-4 w-4 text-emerald-700 shrink-0" />
              <span>
                Need Pet Cash for a high-roller flip? Trade{' '}
                <strong>100 Gold</strong> for <strong>$2,500 Pet Cash</strong>.
              </span>
            </div>
            <button
              type="button"
              onClick={() => onConvertGoldToCash(100, 2500)}
              disabled={activeUser.coins < 100}
              className={`shrink-0 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                activeUser.coins >= 100
                  ? 'bg-emerald-700 text-white hover:bg-emerald-800 cursor-pointer'
                  : 'bg-slate-200 text-slate-500 cursor-not-allowed'
              }`}
            >
              Convert 100 🪙 → $2,500
            </button>
          </div>
        </div>

        {/* Gold Packages */}
        <div className="grid gap-4 p-6 md:grid-cols-3">
          {COIN_PACKAGES.map((pkg) => {
            const link = stripeLinks[pkg.id]?.trim();
            const isPopular = pkg.id === 'popular';
            const isVip = pkg.id === 'vip';

            return (
              <div
                key={pkg.id}
                className={`relative flex flex-col justify-between rounded-2xl border p-5 transition-shadow hover:shadow-md ${
                  isPopular
                    ? 'border-[#e11d48] bg-rose-50/30'
                    : isVip
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-200 bg-white'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-xs font-semibold ${
                        isVip ? 'text-amber-300' : 'text-slate-500'
                      }`}
                    >
                      {pkg.title}
                    </span>
                    {pkg.badge && (
                      <span
                        className={`text-[11px] font-bold ${
                          isPopular ? 'text-[#e11d48]' : 'text-amber-300'
                        }`}
                      >
                        {pkg.badge}
                      </span>
                    )}
                  </div>

                  <p className="mt-3 font-display text-3xl font-extrabold tracking-tight tabular-nums">
                    {pkg.coins.toLocaleString()}
                  </p>
                  <p
                    className={`text-xs font-medium ${
                      isVip ? 'text-slate-300' : 'text-slate-500'
                    }`}
                  >
                    🪙 Luv-Hearts Gold
                  </p>

                  <p
                    className={`mt-4 text-sm leading-relaxed ${
                      isVip ? 'text-slate-200' : 'text-slate-600'
                    }`}
                  >
                    {pkg.perk}
                  </p>
                </div>

                <div className="mt-6">
                  {link ? (
                    <a
                      href={link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors ${
                        isVip
                          ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                          : isPopular
                          ? 'bg-[#e11d48] text-white hover:bg-rose-700'
                          : 'bg-slate-900 text-white hover:bg-slate-800'
                      }`}
                    >
                      Buy for {pkg.priceLabel}
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onTestPurchase(pkg)}
                      className={`flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors cursor-pointer ${
                        isVip
                          ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                          : isPopular
                          ? 'bg-[#e11d48] text-white hover:bg-rose-700'
                          : 'bg-slate-900 text-white hover:bg-slate-800'
                      }`}
                    >
                      <Check className="h-4 w-4" />
                      Add for {pkg.priceLabel}
                    </button>
                  )}
                  <p className="mt-2 text-center text-[11px] text-slate-400">
                    {link ? 'Opens Stripe Checkout' : 'Demo instant top-up'}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer note */}
        <div className="flex items-start gap-2.5 border-t border-slate-100 bg-slate-50 px-6 py-4 text-xs text-slate-600">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#2563eb]" />
          <p className="leading-relaxed">
            {hasAnyRealLink
              ? 'Stripe Payment Links are active and open securely in a new tab.'
              : 'Static-site ready: paste real Stripe Payment Link URLs into STRIPE_PAYMENT_LINKS at the top of src/App.tsx to accept live payments directly on GitHub Pages with no backend required.'}
          </p>
        </div>
      </div>
    </div>
  );
}
