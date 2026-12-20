"use client";

import { Fragment } from "react";
import { PROYECTOS } from "@/lib/constants";
import { FEATHERS, featherFor } from "@/components/plumas/feathers";
import { useCycle } from "@/components/plumas/use-cycle";
import { pad } from "@/lib/utils";

/** Time each sector stays on show. */
const SECTOR_MS = 3600;

interface SectorReelProps {
  value: number;
  onChange: (value: number) => void;
  running: boolean;
}

/**
 * Proyectos: one sector at a time, each paired with a feather of the bird
 * (the stage lifts that feather out). Moves on by itself; hover, focus or a
 * click picks one.
 */
export const SectorReel = ({ value, onChange, running }: SectorReelProps) => {
  const items = PROYECTOS.items;
  const { playing, hold } = useCycle({
    count: items.length,
    value,
    onChange,
    running,
    ms: SECTOR_MS,
  });
  const item = items[value];
  const color = FEATHERS[featherFor(value)]?.fill;

  return (
    <div
      className="plumas-reel"
      data-playing={playing}
      style={
        {
          "--reel-color": color,
          "--reel-ms": `${SECTOR_MS}ms`,
        } as React.CSSProperties
      }
      {...hold}
    >
      <p className="plumas-reel-count" aria-hidden>
        {PROYECTOS.counter} <b key={value}>{pad(value + 1)}</b> /{" "}
        {pad(items.length)}
      </p>

      <div className="plumas-reel-show" aria-hidden>
        <p key={`t${value}`} className="plumas-reel-title">
          {item.title.split(" ").map((w, i) => (
            // The space sits outside the span: inside an inline-block it
            // collapses and the words run together.
            <Fragment key={i}>
              {i > 0 && " "}
              <span style={{ "--i": i } as React.CSSProperties}>{w}</span>
            </Fragment>
          ))}
        </p>
        <p key={`d${value}`} className="plumas-reel-text">
          {item.tagline}
        </p>
      </div>

      <ul className="plumas-reel-picks">
        {items.map((it, i) => (
          <li key={it.id}>
            <button
              type="button"
              aria-pressed={i === value}
              data-on={i === value}
              style={
                {
                  "--pick": FEATHERS[featherFor(i)]?.fill,
                } as React.CSSProperties
              }
              onClick={() => onChange(i)}
              onPointerEnter={() => onChange(i)}
              onFocus={() => onChange(i)}
            >
              {it.title}
              <span className="sr-only">: {it.tagline}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
};
