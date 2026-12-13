import { SeasonGate } from "@/components/seasonal/season-gate";
import { SeasonalCanvas } from "@/components/seasonal/seasonal-canvas";
import { SeasonalGarland } from "@/components/seasonal/seasonal-garland";
import { SeasonalLandscape } from "@/components/seasonal/seasonal-landscape";

/**
 * Everything decorative in the hero. The sky itself is the section's
 * background (seasonal.css); this adds the star, the weather, the garland and
 * the horizon. Hidden outside the seasons.
 */
export const SeasonalScenery = () => (
  <SeasonGate>
    <div className="season-scenery" aria-hidden>
      <svg className="season-bethlehem" viewBox="0 0 260 120">
        <defs>
          <linearGradient id="season-tail" x1="1" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#f2b53f" stopOpacity="0.9" />
            <stop offset="1" stopColor="#f2b53f" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d="M206,42 L4,92 L14,112 Z" fill="url(#season-tail)" />
        <path d="M208,36 L40,70 L44,78 Z" fill="url(#season-tail)" />
        <path
          className="season-twinkle"
          fill="#ffd36b"
          d="M212,4 L218,32 L250,40 L218,48 L212,82 L206,48 L176,40 L206,32 Z"
        />
        <circle cx="212" cy="40" r="7" fill="#fff6d6" />
      </svg>
      <SeasonalCanvas />
      <SeasonalGarland />
      <SeasonalLandscape />
    </div>
  </SeasonGate>
);
