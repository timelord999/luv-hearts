import { useState } from 'react';
import { Send, X } from 'lucide-react';
import { FLIRT_COST_GOLD, FLIRT_PRESETS } from '../data/seedData';
import type { UserProfile } from '../types';
import { Avatar } from './Avatar';

interface FlirtModalProps {
  target: UserProfile | null;
  activeUserGold: number;
  onClose: () => void;
  onSendFlirt: (targetId: string, line: string) => void;
  onOpenGoldStore: () => void;
}

export function FlirtModal({
  target,
  activeUserGold,
  onClose,
  onSendFlirt,
  onOpenGoldStore,
}: FlirtModalProps) {
  const [selectedLine, setSelectedLine] = useState(FLIRT_PRESETS[0]);
  const [customLine, setCustomLine] = useState('');

  if (!target) return null;

  const canAfford = activeUserGold >= FLIRT_COST_GOLD;
  const finalLine = customLine.trim() || selectedLine;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="flirt-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl animate-card-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-rose-100 bg-gradient-to-r from-rose-50 to-pink-50 px-5 py-4">
          <div className="flex items-center gap-3">
            <Avatar
              src={target.avatar}
              name={target.name}
              className="h-11 w-11 rounded-full ring-2 ring-white"
              online={target.online}
            />
            <div>
              <h2
                id="flirt-modal-title"
                className="font-display text-lg font-extrabold text-slate-900"
              >
                Send Luv-Flirt 💘
              </h2>
              <p className="text-xs text-slate-600">
                To {target.name} · Costs <strong>{FLIRT_COST_GOLD} Gold 🪙</strong>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close flirt modal"
            className="flex h-8 w-8 items-center justify-center rounded-full text-slate-500 hover:bg-white/70 hover:text-slate-900 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          <div>
            <p className="mb-2 text-xs font-bold text-slate-700">
              Pick a preset icebreaker
            </p>
            <div className="space-y-1.5">
              {FLIRT_PRESETS.map((line) => {
                const isSelected = !customLine.trim() && selectedLine === line;
                return (
                  <button
                    key={line}
                    type="button"
                    onClick={() => {
                      setSelectedLine(line);
                      setCustomLine('');
                    }}
                    className={`w-full rounded-xl border px-3.5 py-2.5 text-left text-xs font-semibold transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-[#e11d48] bg-rose-50 text-[#e11d48]'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    &ldquo;{line}&rdquo;
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              Or write your own line (optional)
            </label>
            <input
              type="text"
              value={customLine}
              onChange={(e) => setCustomLine(e.target.value)}
              placeholder="Write a playful opener..."
              maxLength={120}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 focus:border-[#e11d48] focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-100"
            />
          </div>

          <div className="flex items-center justify-between gap-3 pt-1">
            <span className="text-xs text-slate-500 tabular-nums">
              Balance: <strong>🪙 {activeUserGold.toLocaleString()}</strong>
            </span>
            {canAfford ? (
              <button
                type="button"
                onClick={() => {
                  onSendFlirt(target.id, finalLine);
                  setCustomLine('');
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#e11d48] px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-rose-700 cursor-pointer"
              >
                <Send className="h-3.5 w-3.5" />
                Send Flirt ({FLIRT_COST_GOLD} Gold)
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenGoldStore();
                }}
                className="rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-amber-300 hover:bg-slate-800 cursor-pointer"
              >
                Get Gold to Send
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
