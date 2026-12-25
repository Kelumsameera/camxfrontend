import { Star } from "lucide-react";

export default function Stars({ rating, count, size = 15 }: { rating: number; count?: number; size?: number }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-sm text-subtle">
      <span role="img" aria-label={`${rating.toFixed(1)} out of 5 stars`} className="flex">
        {[1, 2, 3, 4, 5].map((step) => <Star key={step} size={size} aria-hidden className={step <= Math.round(rating) ? "fill-amber-500 text-amber-500" : "text-border"} />)}
      </span>
      {count !== undefined && <span>({count})</span>}
    </span>
  );
}
