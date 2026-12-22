import { useEffect, useState } from 'react';
import { isAnimatedImage } from '../utils/storage';

interface AvatarProps {
  src: string;
  name: string;
  className?: string;
  imgClassName?: string;
  online?: boolean;
  ringClassName?: string;
  showGifBadge?: boolean;
  gifBadgeClassName?: string;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function Avatar({
  src,
  name,
  className = 'h-10 w-10 rounded-full',
  imgClassName = 'object-cover object-top',
  online,
  ringClassName = 'ring-white',
  showGifBadge = false,
  gifBadgeClassName = 'bottom-1 left-1',
}: AvatarProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const animated = showGifBadge && !failed && isAnimatedImage(src);

  return (
    <div className={`relative shrink-0 overflow-hidden bg-gradient-to-br from-rose-100 via-pink-50 to-blue-100 ${className}`}>
      {src && !failed ? (
        <img
          src={src}
          alt={name}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className={`h-full w-full ${imgClassName}`}
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center font-display text-sm font-bold text-rose-700 select-none">
          {getInitials(name)}
        </div>
      )}
      {animated && (
        <span
          title="Animated GIF"
          className={`pointer-events-none absolute rounded bg-slate-950/75 px-1.5 py-0.5 text-[9px] font-extrabold leading-none tracking-wider text-white shadow-2xs backdrop-blur-[1px] ${gifBadgeClassName}`}
        >
          GIF
        </span>
      )}
      {online && (
        <span
          title="Online now"
          aria-label="Online now"
          className={`absolute bottom-0.5 right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ${ringClassName}`}
        />
      )}
    </div>
  );
}
