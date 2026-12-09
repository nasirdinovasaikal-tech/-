import {useEffect, useState} from 'react';

interface ProductImageProps {
  src?: string;
  alt: string;
  category?: string;
  className?: string;
}

function CategoryIllustration({category}: {category?: string}) {
  switch (category) {
    case 'Булочкалар':
      return (
        <svg width="54" height="54" viewBox="0 0 64 64" fill="none" className="mb-3 opacity-80" aria-hidden="true">
          <path d="M14 40C14 27 22 20 32 20C42 20 50 27 50 40H14Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M23 23C25 28 25 34 23 40M32 20C33 27 33 33 32 40M41 23C39 28 39 34 41 40" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          <path d="M10 44H54" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case 'Пирогдор':
      return (
        <svg width="54" height="54" viewBox="0 0 64 64" fill="none" className="mb-3 opacity-80" aria-hidden="true">
          <ellipse cx="32" cy="34" rx="20" ry="10" stroke="currentColor" strokeWidth="1.5" />
          <path d="M12 34L17 44H47L52 34" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M20 27L44 41M20 41L44 27" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
      );
    case 'Кекстер':
      return (
        <svg width="54" height="54" viewBox="0 0 64 64" fill="none" className="mb-3 opacity-80" aria-hidden="true">
          <path d="M20 34L24 48H40L44 34" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M18 34C18 27 23 22 32 22C41 22 46 27 46 34H18Z" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="32" cy="18" r="3" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      );
    case 'Боорсок':
      return (
        <svg width="54" height="54" viewBox="0 0 64 64" fill="none" className="mb-3 opacity-80" aria-hidden="true">
          <rect x="16" y="24" width="16" height="14" rx="5" transform="rotate(-10 16 24)" stroke="currentColor" strokeWidth="1.5" />
          <rect x="31" y="21" width="17" height="14" rx="5" transform="rotate(12 31 21)" stroke="currentColor" strokeWidth="1.5" />
          <rect x="23" y="34" width="18" height="14" rx="5" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      );
    case 'Макаронс':
      return (
        <svg width="54" height="54" viewBox="0 0 64 64" fill="none" className="mb-3 opacity-80" aria-hidden="true">
          <rect x="16" y="22" width="32" height="8" rx="4" stroke="currentColor" strokeWidth="1.5" />
          <path d="M18 32H46" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
          <rect x="16" y="34" width="32" height="8" rx="4" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      );
    case 'Шоколад':
      return (
        <svg width="54" height="54" viewBox="0 0 64 64" fill="none" className="mb-3 opacity-80" aria-hidden="true">
          <rect x="18" y="16" width="28" height="32" rx="3" stroke="currentColor" strokeWidth="1.5" />
          <path d="M27 16V48M37 16V48M18 27H46M18 37H46" stroke="currentColor" strokeWidth="1.3" />
        </svg>
      );
    default:
      return (
        <svg width="54" height="54" viewBox="0 0 64 64" fill="none" className="mb-3 opacity-80" aria-hidden="true">
          <path d="M14 36C14 26.0589 22.0589 18 32 18C41.9411 18 50 26.0589 50 36" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="32" cy="14" r="3" stroke="currentColor" strokeWidth="1.5" />
          <path d="M10 38H54" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M24 38V48M40 38V48M18 48H46" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
  }
}

export function ProductImage({src, alt, category, className = ''}: ProductImageProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`w-full h-full object-cover ${className}`}
      />
    );
  }

  return (
    <div
      className={`w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#F5F2ED] via-[#EFECE6] to-[#E8E3DA] text-[#6D213C] p-6 select-none ${className}`}
      role="img"
      aria-label={alt}
    >
      <CategoryIllustration category={category} />
      <span className="font-display text-sm font-medium text-[#1C1917] text-center line-clamp-2 max-w-[200px]">
        {alt}
      </span>
      {category && (
        <span className="mt-1 text-[11px] text-[#6B6560] tracking-wide">{category}</span>
      )}
    </div>
  );
}
