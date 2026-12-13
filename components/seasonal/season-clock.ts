"use client";

import { useSyncExternalStore } from "react";
import { SEASONAL_FLAG } from "@/lib/feature-flags";
import {
  applySeasonState,
  getTestInstant,
  resolveSeasonState,
  type SeasonState,
} from "@/lib/seasonal";

type Listener = () => void;

const listeners = new Set<Listener>();
let state: SeasonState | null = null;
let timer: ReturnType<typeof setInterval> | null = null;
/** Survives resubscribes, so a simulated clock does not start over. */
let startedAt: number | null = null;

const tick = (now: () => number) => {
  const next = resolveSeasonState(now(), SEASONAL_FLAG);
  applySeasonState(document.documentElement, next);
  state = next;
  listeners.forEach((l) => l());
};

/**
 * One shared clock while anyone listens: keeps the <html> attributes, the
 * countdown and the campanadas current.
 */
const subscribe = (listener: Listener) => {
  listeners.add(listener);
  if (!timer && SEASONAL_FLAG.enabled) {
    const at = getTestInstant(SEASONAL_FLAG);
    const start = (startedAt ??= Date.now());
    const now = () => (at === null ? Date.now() : at + (Date.now() - start));
    tick(now);
    timer = setInterval(() => tick(now), 250);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && timer) {
      clearInterval(timer);
      timer = null;
    }
  };
};

/**
 * Live value picked from the seasonal state; `fallback` on the server and
 * before the first tick. Components re-render only when the value changes, so
 * `select` must return a primitive.
 */
export const useSeason = <T extends string | number | boolean | null>(
  select: (state: SeasonState) => T,
  fallback: T,
) =>
  useSyncExternalStore(
    subscribe,
    () => (state ? select(state) : fallback),
    () => fallback,
  );
