/**
 * Feature flags. Evaluated in the visitor's browser, against the browser's own
 * date and time.
 */

export interface SeasonWindow {
  /** "MM-DD HH:mm", inclusive. A window may cross New Year. */
  from: string;
  to: string;
}

export interface SeasonalFlag {
  enabled: boolean;
  windows: Record<"navidad" | "ano-nuevo" | "reyes", SeasonWindow>;
  test: { enabled: boolean; date: string };
}

/**
 * Holiday decoration on the home's first and last chapters. Outside the
 * windows (or with `enabled: false`) the site is the everyday one: no
 * attributes, no decoration, no timers.
 */
export const SEASONAL_FLAG: SeasonalFlag = {
  /** Kill switch: `false` turns the whole feature off. */
  enabled: true,
  windows: {
    navidad: { from: "12-08 00:00", to: "12-30 23:59" },
    "ano-nuevo": { from: "12-31 00:00", to: "01-02 23:59" },
    reyes: { from: "01-03 00:00", to: "01-06 23:59" },
  },
  /**
   * 🧪 Developer trigger, ignored in production builds: `enabled: true` makes
   * `pnpm dev` believe it is `date` (the clock keeps running from there).
   *
   *   "2026-12-13T12:00:00"  Navidad (gorro)
   *   "2027-01-01T00:30:00"  Año Nuevo (fuegos artificiales)
   *   "2027-01-04T12:00:00"  Reyes (estrella de Belén)
   *   "2027-07-15T12:00:00"  Sin fiesta
   */
  test: { enabled: false, date: "2027-01-01T00:30:00" },
};
