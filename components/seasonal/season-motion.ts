"use client";

import { useSyncExternalStore } from "react";

/** The visitor's choice to stop the holiday animations. */
export const MOTION_STORAGE_KEY = "colibri-season-motion";
const REDUCED = "(prefers-reduced-motion: reduce)";

const listeners = new Set<() => void>();
let paused: boolean | null = null;

const readPaused = () => {
  if (paused === null) {
    try {
      paused = window.localStorage.getItem(MOTION_STORAGE_KEY) === "off";
    } catch {
      paused = false;
    }
  }
  return paused;
};

const mirror = () =>
  document.documentElement.toggleAttribute("data-still", readPaused());

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  mirror();
  const query = window.matchMedia?.(REDUCED);
  query?.addEventListener("change", listener);
  return () => {
    listeners.delete(listener);
    query?.removeEventListener("change", listener);
  };
};

export const setSeasonPaused = (value: boolean) => {
  paused = value;
  try {
    window.localStorage.setItem(MOTION_STORAGE_KEY, value ? "off" : "on");
  } catch {
    // Private mode: the choice lasts until the page is closed.
  }
  mirror();
  listeners.forEach((l) => l());
};

export const useSeasonPaused = () =>
  useSyncExternalStore(subscribe, readPaused, () => false);

/** True when animations should run: not paused and no reduced-motion. */
export const useSeasonMotion = () =>
  useSyncExternalStore(
    subscribe,
    () => !readPaused() && !window.matchMedia?.(REDUCED).matches,
    () => false,
  );
