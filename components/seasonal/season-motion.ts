"use client";

import { useSyncExternalStore } from "react";

const REDUCED = "(prefers-reduced-motion: reduce)";

const subscribe = (listener: () => void) => {
  const query = window.matchMedia?.(REDUCED);
  query?.addEventListener("change", listener);
  return () => query?.removeEventListener("change", listener);
};

/** True when the holiday animations should run: no reduced-motion. */
export const useSeasonMotion = () =>
  useSyncExternalStore(
    subscribe,
    () => !window.matchMedia?.(REDUCED).matches,
    () => false,
  );
