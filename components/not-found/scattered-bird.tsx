import type { CSSProperties } from "react";
import { FEATHERS, isOutline, rnd } from "@/components/plumas/feathers";

/*
 * The logo with its feathers blown apart. Each feather gets a stable offset and
 * turn; CSS (app/not-found.css) brings them home when the home link is hovered
 * or focused, and keeps them still for reduced motion.
 */
export const scatterFor = (k: number) => ({
  x: Math.round((rnd(k, 1) - 0.5) * 900),
  y: Math.round((rnd(k, 2) - 0.5) * 520),
  r: Math.round((rnd(k, 3) - 0.5) * 140),
});

export const ScatteredBird = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="-300 -200 1855 1236"
    className="nf-bird"
    aria-hidden
    focusable="false"
  >
    {FEATHERS.map((feather, k) => {
      const { x, y, r } = scatterFor(k);
      return (
        <path
          key={k}
          d={feather.d}
          fill={feather.fill}
          className={
            isOutline(feather.fill) ? "nf-feather nf-outline" : "nf-feather"
          }
          style={
            {
              "--nf-x": `${x}px`,
              "--nf-y": `${y}px`,
              "--nf-r": `${r}deg`,
              "--nf-delay": `${k * 35}ms`,
            } as CSSProperties
          }
        />
      );
    })}
  </svg>
);
