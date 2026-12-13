"use client";

import { useSeason } from "@/components/seasonal/season-clock";

const TICKS = Array.from({ length: 60 }, (_, i) => i);

/**
 * The disc behind the hero colibrí: winter moon, star glow or, around New
 * Year, a clock face whose hands close in on midnight on Nochevieja.
 */
export const SeasonalHalo = () => {
  /** Minutes before (negative) or after midnight shown on the clock. */
  const minutes = useSeason(
    (s) =>
      s.moment === "nochevieja" ? -Math.ceil(s.secondsToMidnight / 60) : 0,
    0,
  );

  const active = useSeason((s) => s.season !== null, false);
  if (!active) return null;

  return (
    <div className="season-halo" aria-hidden>
      <svg viewBox="-100 -100 200 200" className="season-dial">
        {TICKS.map((i) => (
          <line
            key={i}
            y1={-96}
            y2={i % 5 ? -92 : -85}
            strokeWidth={i % 5 ? 0.6 : i % 15 ? 1.4 : 2.6}
            transform={`rotate(${i * 6})`}
          />
        ))}
        <line
          className="season-hand"
          y2={-52}
          strokeWidth={3}
          transform={`rotate(${minutes / 2})`}
        />
        <line
          className="season-hand"
          y2={-80}
          strokeWidth={1.8}
          transform={`rotate(${minutes * 6})`}
        />
      </svg>
    </div>
  );
};
