"use client";

import { useSeason } from "@/components/seasonal/season-clock";

/** Renders its children only while the holiday feature flag is on. */
export const SeasonGate = ({ children }: { children: React.ReactNode }) => {
  const active = useSeason((s) => s.season !== null, false);
  return active ? children : null;
};
