import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

interface StarRatingProps {
  rating: number;
  size?: "sm" | "md" | "lg";
  showValue?: boolean;
  className?: string;
}

const starSizes = {
  sm: "h-3.5 w-3.5",
  md: "h-4 w-4",
  lg: "h-5 w-5",
};

export default function StarRating({
  rating,
  size = "md",
  showValue = false,
  className,
}: StarRatingProps) {
  const safeRating = Math.min(5, Math.max(0, rating));
  const filledStars = Math.round(safeRating);

  return (
    <div
      role="img"
      aria-label={`Avaliação: ${safeRating.toFixed(1).replace(".", ",")} de 5 estrelas`}
      className={cn("inline-flex items-center gap-1", className)}
    >
      {Array.from({ length: 5 }, (_, index) => (
        <Star
          key={index}
          aria-hidden="true"
          className={cn(
            starSizes[size],
            index < filledStars
              ? "fill-gold text-gold"
              : "fill-transparent text-muted/35",
          )}
        />
      ))}

      {showValue && (
        <span className="ml-1 text-xs font-semibold text-gold">
          {safeRating.toFixed(1).replace(".", ",")}
        </span>
      )}
    </div>
  );
}
