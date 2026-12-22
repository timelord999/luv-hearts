import { formatFullCash, formatShortCash } from '../utils/currency';

interface CashDisplayProps {
  value: number;
  className?: string;
  prefix?: string;
  suffix?: string;
}

export function CashDisplay({
  value,
  className = '',
  prefix = '',
  suffix = '',
}: CashDisplayProps) {
  const fullText = formatFullCash(value);
  const shortText = formatShortCash(value);

  return (
    <span
      title={`Exact amount: ${fullText}`}
      className={`tabular-nums cursor-help ${className}`}
    >
      {prefix}
      {shortText}
      {suffix}
    </span>
  );
}
