import { useState, type FormEvent } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import type { ReportReason, UserProfile } from '../types';

const REPORT_REASONS: ReportReason[] = [
  'Fake Profile / Spam',
  'Inappropriate Photos',
  'Harassment',
  'Underage User',
];

interface ReportModalProps {
  target: UserProfile | null;
  onClose: () => void;
  onSubmitReport: (targetId: string, reasons: ReportReason[], details: string) => void;
}

export function ReportModal({ target, onClose, onSubmitReport }: ReportModalProps) {
  const [selectedReasons, setSelectedReasons] = useState<ReportReason[]>([]);
  const [details, setDetails] = useState('');

  if (!target) return null;

  function toggleReason(reason: ReportReason) {
    setSelectedReasons((prev) =>
      prev.includes(reason) ? prev.filter((r) => r !== reason) : [...prev, reason]
    );
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!target || selectedReasons.length === 0) return;
    onSubmitReport(target.id, selectedReasons, details.trim());
    setSelectedReasons([]);
    setDetails('');
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl animate-card-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-100 bg-amber-50 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="h-5 w-5 text-amber-600" />
            <div>
              <h2
                id="report-modal-title"
                className="font-display text-lg font-bold text-slate-900"
              >
                Report {target.name}
              </h2>
              <p className="text-xs text-slate-600">
                Help keep Luv-Hearts respectful and safe.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close report modal"
            className="flex h-8 w-8 items-center justify-center rounded-full text-slate-500 hover:bg-white/70 hover:text-slate-900 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          <div className="space-y-2">
            <p className="text-xs font-bold text-slate-700">
              Select one or more reasons:
            </p>
            {REPORT_REASONS.map((reason) => {
              const checked = selectedReasons.includes(reason);
              return (
                <label
                  key={reason}
                  className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-2.5 text-sm transition-colors ${
                    checked
                      ? 'border-amber-400 bg-amber-50 text-amber-950 font-semibold'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleReason(reason)}
                    className="h-4 w-4 accent-[#e11d48]"
                  />
                  <span>{reason}</span>
                </label>
              );
            })}
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              Additional details (optional)
            </label>
            <textarea
              rows={3}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Share any helpful context..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs text-slate-900 focus:border-amber-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={selectedReasons.length === 0}
              className={`rounded-xl px-4 py-2 text-xs font-bold transition-colors ${
                selectedReasons.length > 0
                  ? 'bg-[#e11d48] text-white hover:bg-rose-700 cursor-pointer'
                  : 'bg-slate-200 text-slate-400 cursor-not-allowed'
              }`}
            >
              Submit Report
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
