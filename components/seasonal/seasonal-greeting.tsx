"use client";

import { Bell, Crown, PartyPopper, TreePine } from "lucide-react";
import { FESTIVO, NOCHEVIEJA } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { SeasonId } from "@/lib/seasonal";
import { pickMessage } from "@/components/seasonal/pick-message";
import { useSeason } from "@/components/seasonal/season-clock";

const ICONS = {
  navidad: TreePine,
  "ano-nuevo": PartyPopper,
  reyes: Crown,
};

const BELLS = Array.from({ length: 12 }, (_, i) => i + 1);
const pad = (n: number) => String(n).padStart(2, "0");

const Detail = ({ children }: { children: React.ReactNode }) => (
  <span className="text-muted">
    <span className="mr-2 hidden sm:inline" aria-hidden>
      ·
    </span>
    {children}
  </span>
);

const Countdown = () => {
  const seconds = useSeason((s) => s.secondsToMidnight, 0);
  const time = `${pad(Math.floor(seconds / 3600))}:${pad(Math.floor((seconds % 3600) / 60))}:${pad(seconds % 60)}`;
  return (
    <Detail>
      {NOCHEVIEJA.countdown}{" "}
      <span className="text-foreground font-semibold tabular-nums">{time}</span>
      <span className="hidden sm:inline"> {NOCHEVIEJA.countdownSuffix}</span>
    </Detail>
  );
};

/** One grape lights up with each of the 12 bells. */
const Grapes = () => {
  const bell = useSeason((s) => s.bell, 0);
  return (
    <>
      <Detail>
        <span aria-live="polite" className="tabular-nums">
          {NOCHEVIEJA.grape(bell)}
        </span>
      </Detail>
      <span className="season-grapes" aria-hidden>
        {BELLS.map((n) => (
          <span key={n} data-eaten={n <= bell} />
        ))}
      </span>
    </>
  );
};

const PILL =
  "season-pill border-border bg-card/70 text-foreground inline-flex flex-wrap items-center justify-center gap-x-2 gap-y-1 rounded-3xl border px-4 py-1.5 text-sm shadow-sm backdrop-blur";

const Campanadas = () => (
  <p data-greeting="campanadas" className={PILL}>
    <Bell className="season-pill-icon h-4 w-4 shrink-0" aria-hidden />
    <span className="font-semibold">{NOCHEVIEJA.bells}</span>
    <Grapes />
  </p>
);

/** A random greeting of the season; on 31 Dec it counts down to midnight. */
const Pill = ({ season }: { season: SeasonId }) => {
  const nochevieja = useSeason((s) => s.moment === "nochevieja", false);
  const messages = FESTIVO[season];
  const { badge, text } = messages[pickMessage(season, messages.length)];
  const Icon = ICONS[season];

  return (
    <p data-greeting={season} className={PILL}>
      <Icon className="season-pill-icon h-4 w-4 shrink-0" aria-hidden />
      <span className="font-semibold">{badge}</span>
      {nochevieja ? <Countdown /> : <Detail>{text}</Detail>}
    </p>
  );
};

/** Empty while the feature flag is off. */
export const SeasonalGreeting = ({ className }: { className?: string }) => {
  const season = useSeason((s) => s.season, null);
  const bells = useSeason((s) => s.moment === "campanadas", false);
  return (
    <div className={cn("season-greeting", className)}>
      {bells ? <Campanadas /> : season && <Pill key={season} season={season} />}
    </div>
  );
};
