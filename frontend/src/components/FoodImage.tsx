import { resolveImageUrl } from '@/lib/api';

interface FoodImageProps {
  src?: string | null;
  alt: string;
  className?: string;
  iconSize?: string;
}

export function FoodImage({ src, alt, className = '', iconSize = 'text-5xl' }: FoodImageProps) {
  if (src) {
    return (
      <img
        src={resolveImageUrl(src)}
        alt={alt}
        className={className}
        loading="lazy"
      />
    );
  }
  return (
    <div className={`food-placeholder ${className}`}>
      <i className={`fas fa-utensils ${iconSize}`} />
    </div>
  );
}
