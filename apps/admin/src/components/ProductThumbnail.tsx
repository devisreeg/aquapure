import { useEffect, useState } from 'react';
import { Package } from 'lucide-react';

interface ProductThumbnailProps {
  imageUrl: string;
  alt: string;
  sizeClass?: string;
}

export function ProductThumbnail({
  imageUrl,
  alt,
  sizeClass = 'h-12 w-12',
}: ProductThumbnailProps) {
  const [hasError, setHasError] = useState(false);
  const trimmedUrl = imageUrl.trim();

  useEffect(() => {
    setHasError(false);
  }, [trimmedUrl]);

  if (!trimmedUrl || hasError) {
    return (
      <div
        className={`flex shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-400 ${sizeClass}`}
        aria-label={`${alt} placeholder`}
      >
        <Package className="h-5 w-5" />
      </div>
    );
  }

  return (
    <img
      src={trimmedUrl}
      alt={alt}
      onError={() => setHasError(true)}
      className={`shrink-0 rounded-xl border border-slate-200 bg-white object-contain p-1 ${sizeClass}`}
    />
  );
}
