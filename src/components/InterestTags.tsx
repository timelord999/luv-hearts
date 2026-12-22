interface InterestTagsProps {
  interests: string[];
  activeUserInterests?: string[];
  highlightShared?: boolean;
  maxVisible?: number;
  onSelectTag: (tag: string) => void;
}

export function InterestTags({
  interests,
  activeUserInterests = [],
  highlightShared = false,
  maxVisible,
  onSelectTag,
}: InterestTagsProps) {
  if (!interests || interests.length === 0) return null;

  const activeSet = new Set(activeUserInterests.map((i) => i.toLowerCase()));
  const shown = maxVisible ? interests.slice(0, maxVisible) : interests;
  const remaining = maxVisible ? Math.max(0, interests.length - maxVisible) : 0;

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {shown.map((tag) => {
        const isShared = highlightShared && activeSet.has(tag.toLowerCase());
        return (
          <button
            key={tag}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSelectTag(tag);
            }}
            title={
              isShared
                ? `Shared interest! Browse members into #${tag}`
                : `Browse members into #${tag}`
            }
            className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition-colors cursor-pointer ${
              isShared
                ? 'bg-rose-50 text-[#e11d48] ring-1 ring-[#e11d48]/30 hover:bg-rose-100'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
            }`}
          >
            #{tag}
          </button>
        );
      })}
      {remaining > 0 && (
        <span className="text-[10px] font-semibold text-slate-400">
          +{remaining} more
        </span>
      )}
    </div>
  );
}
