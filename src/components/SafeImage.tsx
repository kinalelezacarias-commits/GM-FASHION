import { useState } from 'react';
import { safeImageUrl } from '../lib/format';

interface SafeImageProps {
  src?: string | null;
  alt: string;
  className?: string;
  loading?: 'lazy' | 'eager';
  fetchPriority?: 'high' | 'low' | 'auto';
}

export function SafeImage({
  src,
  alt,
  className = '',
  loading = 'lazy',
  fetchPriority = 'auto',
}: SafeImageProps) {
  const [failed, setFailed] = useState(false);
  const validSrc = safeImageUrl(src);

  if (!validSrc || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex items-center justify-center bg-gradient-to-br from-[#F6E6E2] via-[#F2EAE2] to-[#E8D5D0] text-[#987842] ${className}`}
      >
        <div className="flex flex-col items-center text-center px-3">
          <span className="font-serif-display text-2xl sm:text-3xl tracking-[0.15em]">GM</span>
          <span className="mt-1 text-[10px] tracking-[0.22em] text-[#5E5250] line-clamp-2">{alt}</span>
        </div>
      </div>
    );
  }

  return (
    <img
      src={validSrc}
      alt={alt}
      loading={loading}
      decoding="async"
      fetchPriority={fetchPriority}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
