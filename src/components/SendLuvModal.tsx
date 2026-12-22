import { useEffect, useState, type FormEvent } from 'react';
import { RotateCcw, Send, X } from 'lucide-react';
import {
  ANON_LUV_GOLD_COST,
  DAILY_FREE_LUV_LIMIT,
  EXTRA_LUV_GOLD_COST,
  LUV_ICON_OPTIONS,
  LUV_NOTE_PRESETS,
} from '../data/seedData';
import type { LuvIconId, UserProfile } from '../types';
import { getDailyLuvRemaining, isUserVipForFreeAnonLuv } from '../utils/storage';
import { Avatar } from './Avatar';

interface SendLuvModalProps {
  target: UserProfile | null;
  activeUser: UserProfile;
  targetLuvCount: number;
  onClose: () => void;
  onSendLuv: (
    targetId: string,
    iconId: LuvIconId,
    note: string,
    anonymous: boolean
  ) => void;
  onResetDailyLuvs: () => void;
  onOpenGoldStore: () => void;
}

export function SendLuvModal({
  target,
  activeUser,
  targetLuvCount,
  onClose,
  onSendLuv,
  onResetDailyLuvs,
  onOpenGoldStore,
}: SendLuvModalProps) {
  const [iconId, setIconId] = useState<LuvIconId>('heart');
  const [note, setNote] = useState('');
  const [anonymous, setAnonymous] = useState(false);

  useEffect(() => {
    setIconId('heart');
    setNote('');
    setAnonymous(false);
  }, [target?.id]);

  if (!target) return null;

  const freeRemaining = getDailyLuvRemaining(activeUser);
  const usingExtraGold = freeRemaining <= 0;
  const isVipFreeAnon = isUserVipForFreeAnonLuv(activeUser);
  const extraCost = usingExtraGold ? EXTRA_LUV_GOLD_COST : 0;
  const anonCost = anonymous && !isVipFreeAnon ? ANON_LUV_GOLD_COST : 0;
  const totalGoldCost = extraCost + anonCost;
  const canAfford = activeUser.coins >= totalGoldCost;

  const selectedIcon =
    LUV_ICON_OPTIONS.find((opt) => opt.id === iconId) ?? LUV_ICON_OPTIONS[0];

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!target) return;
    if (!canAfford) {
      onOpenGoldStore();
      return;
    }
    onSendLuv(target.id, iconId, note.trim().slice(0, 100), anonymous);
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="send-luv-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl animate-card-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-rose-100 bg-gradient-to-r from-rose-50 via-pink-50/60 to-white px-5 py-4">
          <div className="flex items-center gap-3 min-w-0">
            <Avatar
              src={target.avatar}
              name={target.name}
              className="h-12 w-12 rounded-full ring-2 ring-white shadow-sm"
            />
            <div className="min-w-0">
              <h2
                id="send-luv-modal-title"
                className="truncate font-display text-lg font-extrabold text-slate-900"
              >
                💖 Send Luv to {target.name.split(' ')[0]}
              </h2>
              <p className="text-xs font-medium text-rose-700 tabular-nums">
                💖 {targetLuvCount} Luvs Received · {freeRemaining}/{DAILY_FREE_LUV_LIMIT} Free Left Today
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Send Luv modal"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-slate-500 hover:bg-rose-100 hover:text-slate-900 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          {/* 6 Classic Luv Icons */}
          <div className="space-y-2">
            <p className="text-xs font-bold text-slate-800">Pick a Luv Icon</p>
            <div className="grid grid-cols-3 gap-2">
              {LUV_ICON_OPTIONS.map((opt) => {
                const selected = opt.id === iconId;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setIconId(opt.id)}
                    className={`flex flex-col items-center justify-center gap-1 rounded-xl border-2 px-2 py-2.5 text-center transition-all cursor-pointer ${
                      selected
                        ? `${opt.bgClass} ${opt.borderClass} shadow-xs scale-[1.02]`
                        : 'border-slate-100 bg-slate-50/70 hover:bg-slate-100'
                    }`}
                  >
                    <span className="text-2xl leading-none" aria-hidden="true">
                      {opt.emoji}
                    </span>
                    <span
                      className={`text-[10px] font-bold leading-tight ${
                        selected ? opt.textClass : 'text-slate-600'
                      }`}
                    >
                      {opt.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Optional Note (max 100 chars) */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="luv-note-input" className="font-bold text-slate-800">
                Add a short Luv Note (optional)
              </label>
              <span className="text-[11px] font-medium text-slate-400 tabular-nums">
                {note.length}/100
              </span>
            </div>
            <input
              id="luv-note-input"
              type="text"
              maxLength={100}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Love your profile skin!"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#e11d48] focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-100"
            />
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {LUV_NOTE_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setNote(preset)}
                  className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[10px] font-semibold text-slate-600 hover:border-rose-200 hover:bg-rose-50 hover:text-[#e11d48] cursor-pointer"
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          {/* Anonymous Toggle */}
          <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5">
            <div>
              <p className="text-xs font-bold text-slate-900">
                🎭 Send Anonymously (Secret Admirer)
              </p>
              <p className="text-[11px] text-slate-500">
                {isVipFreeAnon
                  ? 'Free for VIP / Gold members!'
                  : `Costs ${ANON_LUV_GOLD_COST} Gold (🪙) — hides your name & photo.`}
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={anonymous}
              onClick={() => setAnonymous((prev) => !prev)}
              className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                anonymous ? 'bg-[#e11d48]' : 'bg-slate-300'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 rounded-full bg-white shadow-xs transition-transform ${
                  anonymous ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {/* Daily Allowance / Cost Banner */}
          {usingExtraGold && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
              <span>
                You&apos;ve used all {DAILY_FREE_LUV_LIMIT} free Luvs today. Extra Luvs cost{' '}
                <strong>{EXTRA_LUV_GOLD_COST} Gold (🪙)</strong>.
              </span>
              <button
                type="button"
                onClick={onResetDailyLuvs}
                className="inline-flex items-center gap-1 font-bold text-[#2563eb] hover:underline cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
                Reset (Demo)
              </button>
            </div>
          )}

          {/* Action Row */}
          <div className="flex items-center justify-between gap-3 pt-1">
            <div className="text-xs text-slate-600 tabular-nums">
              Total:{' '}
              <strong className={totalGoldCost > 0 ? 'text-amber-700' : 'text-emerald-700'}>
                {totalGoldCost === 0 ? 'FREE' : `🪙 ${totalGoldCost} Gold`}
              </strong>
              <span className="ml-1.5 text-[11px] text-slate-400">
                (Balance: {activeUser.coins.toLocaleString()})
              </span>
            </div>

            <button
              type="submit"
              className={`inline-flex items-center gap-1.5 rounded-xl px-5 py-2.5 text-xs font-bold text-white shadow-sm transition-colors cursor-pointer ${
                canAfford
                  ? 'bg-[#e11d48] hover:bg-rose-700'
                  : 'bg-slate-900 hover:bg-slate-800'
              }`}
            >
              <Send className="h-3.5 w-3.5" />
              {canAfford
                ? `Send ${selectedIcon.emoji} Luv`
                : 'Get Gold in Store'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
