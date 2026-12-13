"use client";

import { Pause, Play } from "lucide-react";
import { DECORACION } from "@/lib/constants";
import {
  setSeasonPaused,
  useSeasonPaused,
} from "@/components/seasonal/season-motion";

export const MotionToggle = () => {
  const paused = useSeasonPaused();
  const Icon = paused ? Play : Pause;
  const label = paused ? DECORACION.play : DECORACION.pause;

  return (
    <button
      type="button"
      onClick={() => setSeasonPaused(!paused)}
      className="season-toggle"
      aria-label={label}
      title={label}
      data-gtm-event="cta_click"
      data-gtm-name={label}
      data-gtm-location="hero"
    >
      <Icon className="h-3.5 w-3.5" aria-hidden />
    </button>
  );
};
