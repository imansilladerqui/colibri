"use client";

import { useSeason } from "@/components/seasonal/season-clock";

/** Keeps the seasonal <html> attributes current on every page. */
export const SeasonClockSync = () => {
  useSeason((s) => s.season, null);
  return null;
};
