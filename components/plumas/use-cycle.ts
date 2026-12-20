"use client";

import { useEffect, useState } from "react";

interface CycleOptions {
  count: number;
  value: number;
  onChange: (value: number) => void;
  /** Cycles only while true (e.g. while its chapter is on screen). */
  running: boolean;
  /** Time each item stays on show. */
  ms: number;
}

const reducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Moves to the next item every `ms` while running. Hover or focus pauses it,
 * so the visitor can read and choose; reduced motion turns it off.
 */
export const useCycle = ({
  count,
  value,
  onChange,
  running,
  ms,
}: CycleOptions) => {
  const [paused, setPaused] = useState(false);
  const playing = running && !paused && !reducedMotion();

  useEffect(() => {
    if (!playing) return;
    const id = window.setTimeout(() => onChange((value + 1) % count), ms);
    return () => window.clearTimeout(id);
  }, [playing, value, count, ms, onChange]);

  const hold = {
    onPointerEnter: () => setPaused(true),
    onPointerLeave: () => setPaused(false),
    onFocus: () => setPaused(true),
    onBlur: (e: React.FocusEvent) => {
      if (!e.currentTarget.contains(e.relatedTarget)) setPaused(false);
    },
  };

  return { playing, hold };
};
