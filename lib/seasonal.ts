/**
 * Holiday themes, driven by `SEASONAL_FLAG` (lib/feature-flags.ts) and the
 * browser's date and time.
 *
 * - navidad: Santa hat on the colibrí.
 * - ano-nuevo: fireworks around it.
 * - reyes: the star of Bethlehem.
 * Only on the home's first and last chapters (components/plumas).
 *
 * An inline script in <head> (`buildSeasonScript`) writes `data-season` on
 * <html> before the first paint, so the decoration is right from the start
 * even though the build is static. The clock in
 * `components/seasonal/season-clock.ts` keeps it current while the page is
 * open.
 */
import { SEASONAL_FLAG, type SeasonalFlag } from "./feature-flags";

export type SeasonId = "navidad" | "ano-nuevo" | "reyes";

export interface SeasonState {
  season: SeasonId | null;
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
  const md = (date.getMonth() + 1) * 100 + date.getDate();
  const stamp = md * 10000 + date.getHours() * 100 + date.getMinutes();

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

  return { season };
};

/** Mirrors a state onto <html> data attributes (only touching what changed). */
export const applySeasonState = (el: HTMLElement, state: SeasonState) => {
  const set = (name: string, value: string | null) => {
    if (value === null) {
      if (el.hasAttribute(name)) el.removeAttribute(name);
    } else if (el.getAttribute(name) !== value) el.setAttribute(name, value);
  };
  set("data-season", state.season);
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
