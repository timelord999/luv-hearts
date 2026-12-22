import { PawPrint, RefreshCw, Star } from 'lucide-react';
import type { UserProfile } from '../types';
import { formatFullCash, formatShortCash, getBuyAgainCost } from '../utils/currency';

interface PetActionButtonsProps {
  target: UserProfile;
  activeUser: UserProfile;
  isWished: boolean;
  onBuyPet: (userId: string) => void;
  onBuyAgainPet: (userId: string) => void;
  onToggleWishList: (userId: string) => void;
  compact?: boolean;
  hideWishList?: boolean;
  className?: string;
}

export function PetActionButtons({
  target,
  activeUser,
  isWished,
  onBuyPet,
  onBuyAgainPet,
  onToggleWishList,
  compact = false,
  hideWishList = false,
  className = '',
}: PetActionButtonsProps) {
  if (target.id === activeUser.id) return null;

  const isMyPet = target.ownerId === activeUser.id;
  const buyAgainDiff = getBuyAgainCost(target.petValue);
  const fullPriceTitle = isMyPet
    ? `Pay the 10% difference (${formatFullCash(buyAgainDiff)}) to boost ${target.name}'s value to ${formatFullCash(
        target.petValue + buyAgainDiff
      )}`
    : `Buy ${target.name} for ${formatFullCash(target.petValue)} (+10% value bump, half profit to pet & half to previous owner)`;

  const sizeClass = compact
    ? 'min-h-[30px] px-2.5 py-1 text-[11px] rounded-lg'
    : 'min-h-[38px] px-3 py-2 text-xs rounded-lg';

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      {isMyPet ? (
        <button
          type="button"
          onClick={() => onBuyAgainPet(target.id)}
          title={fullPriceTitle}
          className={`flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap bg-amber-400 font-bold text-slate-950 shadow-2xs transition-colors hover:bg-amber-500 active:scale-[0.99] cursor-pointer ${sizeClass}`}
        >
          <RefreshCw className={compact ? 'h-3 w-3 shrink-0' : 'h-3.5 w-3.5 shrink-0'} />
          <span className="tabular-nums">
            Buy Again (+{formatShortCash(buyAgainDiff)})
          </span>
        </button>
      ) : (
        <button
          type="button"
          onClick={() => onBuyPet(target.id)}
          title={fullPriceTitle}
          className={`flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap bg-emerald-600 font-bold text-white shadow-2xs transition-colors hover:bg-emerald-700 active:scale-[0.99] cursor-pointer ${sizeClass}`}
        >
          <PawPrint className={compact ? 'h-3 w-3 shrink-0' : 'h-3.5 w-3.5 shrink-0'} />
          <span className="tabular-nums">
            Buy for {formatShortCash(target.petValue)}
          </span>
        </button>
      )}

      {!hideWishList && (
        <button
          type="button"
          onClick={() => onToggleWishList(target.id)}
          title={isWished ? 'Remove from Wish List' : 'Add to Wish List'}
          className={`inline-flex shrink-0 items-center justify-center gap-1 whitespace-nowrap border font-semibold transition-colors cursor-pointer ${sizeClass} ${
            isWished
              ? 'border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100'
              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
          }`}
        >
          <Star
            className={`${compact ? 'h-3 w-3' : 'h-3.5 w-3.5'} ${
              isWished ? 'fill-amber-400 text-amber-500' : ''
            }`}
          />
          <span>{isWished ? 'On Wish List' : 'Wish List'}</span>
        </button>
      )}
    </div>
  );
}
