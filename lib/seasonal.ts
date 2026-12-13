/**
 * Holiday themes, driven by `SEASONAL_FLAG` (lib/feature-flags.ts) and the
 * browser's date and time.
 *
 * - Season (palette + scenery): navidad, ano-nuevo, reyes.
 * - Moment (special trigger): Nochevieja (countdown) and the 12 campanadas
 *   (00:00:00–00:00:35 on 1 Jan, one bell every 3 s).
 * - The hero sky is always a night sky, whatever the time.
 *
 * An inline script in <head> (`buildSeasonScript`) writes `data-season` and
 * `data-moment` on <html> before the first paint, so the sky
 * is right from the start even though the build is static. The clock in
 * `components/seasonal/season-clock.ts` keeps them current while the page is
 * open and mounts the decoration.
 */
import { SEASONAL_FLAG, type SeasonalFlag } from "./feature-flags";

export const SEASON_IDS = ["navidad", "ano-nuevo", "reyes"] as const;
export type SeasonId = (typeof SEASON_IDS)[number];

export type SeasonMoment = "nochevieja" | "campanadas";

export interface SeasonState {
  season: SeasonId | null;
  moment: SeasonMoment | null;
  /** Seconds left until midnight. */
  secondsToMidnight: number;
  /** Bell being struck (1–12) during the campanadas, otherwise 0. */
  bell: number;
}

/**
 * The instant the developer trigger simulates, in the browser's local time.
 * Always null in production: visitors get their own clock, nothing else.
 */
export const getTestInstant = ({ test }: SeasonalFlag): number | null => {
  if (process.env.NODE_ENV === "production" || !test.enabled) return null;
  const at = Date.parse(test.date);
  return isNaN(at) ? null : at;
};

/*
 * `resolveSeasonState` and `applySeasonState` are stringified into the <head>
 * script, so they must stay self-contained: no imports, no references to
 * anything outside their own body, no syntax that needs bundler helpers.
 */

/** The seasonal state of an instant, in the browser's local time. */
export const resolveSeasonState = (
  now: number,
  flag: SeasonalFlag,
): SeasonState => {
  const date = new Date(now);
  const day = date.getDate();
  const md = (date.getMonth() + 1) * 100 + day;
  const h = date.getHours();
  const min = date.getMinutes();
  const sec = date.getSeconds();
  const stamp = md * 10000 + h * 100 + min;

  let season: SeasonId | null = null;
  if (flag.enabled) {
    const ids = Object.keys(flag.windows) as SeasonId[];
    for (let i = 0; i < ids.length; i++) {
      // "12-08 00:00" → 12080000
      const a = +flag.windows[ids[i]].from.replace(/\D/g, "");
      const b = +flag.windows[ids[i]].to.replace(/\D/g, "");
      const inside =
        a <= b ? stamp >= a && stamp <= b : stamp >= a || stamp <= b;
      if (inside) {
        season = ids[i];
        break;
      }
    }
  }

  let moment: SeasonMoment | null = null;
  if (season !== null) {
    if (md === 1231) moment = "nochevieja";
    else if (md === 101 && h === 0 && min === 0 && sec < 36)
      moment = "campanadas";
  }

  return {
    season,
    moment,
    secondsToMidnight: (23 - h) * 3600 + (59 - min) * 60 + (60 - sec),
    bell: moment === "campanadas" ? Math.floor(sec / 3) + 1 : 0,
  };
};

/** Mirrors a state onto <html> data attributes (only touching what changed). */
export const applySeasonState = (el: HTMLElement, state: SeasonState) => {
  const set = (name: string, value: string | null) => {
    if (value === null) {
      if (el.hasAttribute(name)) el.removeAttribute(name);
    } else if (el.getAttribute(name) !== value) el.setAttribute(name, value);
  };
  set("data-season", state.season);
  set("data-moment", state.season ? state.moment : null);
};

/** Inline <head> script: applies the state before the first paint. Fails silently. */
export const buildSeasonScript = (flag: SeasonalFlag = SEASONAL_FLAG) => {
  if (!flag.enabled) return "";
  const at = getTestInstant(flag);
  const now = at === null ? "Date.now()" : `Date.parse("${flag.test.date}")`;
  return (
    `(function(){try{(${applySeasonState.toString()})(document.documentElement,` +
    `(${resolveSeasonState.toString()})(${now},` +
    `${JSON.stringify({ enabled: true, windows: flag.windows })}))}catch(e){}})();`
  );
};
