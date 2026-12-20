import { cn } from "@/lib/utils";
import type { Rating } from "@/lib/diagnostico/types";

export const RATING_TEXT: Record<Rating, string> = {
  good: "text-good",
  "needs-improvement": "text-warn",
  poor: "text-bad",
};

const RATING_STROKE: Record<Rating, string> = {
  good: "stroke-good",
  "needs-improvement": "stroke-warn",
  poor: "stroke-bad",
};

type ScoreRingProps = {
  score: number | null;
  rating: Rating | null;
  size?: "sm" | "lg";
  label: string;
};

export const ScoreRing = ({
  score,
  rating,
  size = "sm",
  label,
}: ScoreRingProps) => {
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const offset =
    score === null ? circumference : circumference * (1 - score / 100);

  return (
    <div
      className={cn(
        "relative shrink-0",
        size === "lg" ? "h-36 w-36 md:h-44 md:w-44" : "h-16 w-16",
      )}
      role="img"
      aria-label={
        score === null ? `${label}: sin datos` : `${label}: ${score} de 100`
      }
    >
      <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          strokeWidth={size === "lg" ? 3 : 5}
          className="stroke-border"
        />
        {score !== null && rating && (
          <circle
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            strokeWidth={size === "lg" ? 3 : 5}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            style={{ "--from": circumference } as React.CSSProperties}
            className={cn(RATING_STROKE[rating], "diag-ring")}
          />
        )}
      </svg>
      <span
        aria-hidden
        className={cn(
          "absolute inset-0 flex items-center justify-center font-semibold tabular-nums",
          size === "lg"
            ? "font-display text-5xl md:text-6xl"
            : "font-display text-xl",
          rating ? RATING_TEXT[rating] : "text-muted",
        )}
      >
        {score === null ? "—" : score}
      </span>
    </div>
  );
};
