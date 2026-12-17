import { Star } from 'lucide-react';

/** Five-star rating with partial fill (e.g. 4.3 fills 4 stars and 30% of the fifth). */
export default function Stars({ rating = 0, size = 14, className = '' }: { rating?: number | null; size?: number; className?: string }) {
  const value = Math.max(0, Math.min(5, Number(rating) || 0));
  return (
    <span className={`inline-flex items-center gap-0.5 ${className}`} role="img" aria-label={`${value.toFixed(1)} out of 5 stars`}>
      {[0, 1, 2, 3, 4].map((i) => {
        const fill = Math.max(0, Math.min(1, value - i));
        return (
          <span key={i} className="relative inline-block" style={{ width: size, height: size }}>
            <Star width={size} height={size} className="absolute inset-0 text-muted-foreground/40" strokeWidth={1.75} />
            <span className="absolute inset-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
              <Star width={size} height={size} className="fill-amber-400 text-amber-400" strokeWidth={1.75} />
            </span>
          </span>
        );
      })}
    </span>
  );
}
