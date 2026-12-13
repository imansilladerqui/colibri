// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { SEASONAL_FLAG } from "./feature-flags";
import {
  buildSeasonScript,
  getTestInstant,
  resolveSeasonState,
} from "./seasonal";

/** A browser-local instant, like the ones the flag is evaluated against. */
const at = (local: string) => new Date(local).getTime();
const resolve = (local: string) => resolveSeasonState(at(local), SEASONAL_FLAG);

describe("resolveSeasonState", () => {
  it.each([
    ["2026-12-07T23:59:59", null, null],
    ["2026-12-08T00:00:00", "navidad", null],
    ["2026-12-24T20:00:00", "navidad", null],
    ["2026-12-31T12:00:00", "ano-nuevo", "nochevieja"],
    ["2027-01-01T00:00:00", "ano-nuevo", "campanadas"],
    ["2027-01-01T00:00:36", "ano-nuevo", null],
    ["2027-01-02T23:59:59", "ano-nuevo", null],
    ["2027-01-03T00:00:00", "reyes", null],
    ["2027-01-06T23:59:59", "reyes", null],
    ["2027-01-07T00:00:00", null, null],
    ["2027-07-15T12:00:00", null, null],
  ])("%s → %s / %s", (local, season, moment) => {
    expect(resolve(local)).toMatchObject({ season, moment });
  });

  it("counts down to midnight and strikes one bell every 3 seconds", () => {
    expect(resolve("2026-12-31T23:59:50").secondsToMidnight).toBe(10);
    expect(resolve("2027-01-01T00:00:00").bell).toBe(1);
    expect(resolve("2027-01-01T00:00:35").bell).toBe(12);
    expect(resolve("2027-01-01T00:00:36").bell).toBe(0);
  });

  it("is off when the flag is disabled", () => {
    const off = { ...SEASONAL_FLAG, enabled: false };
    expect(resolveSeasonState(at("2026-12-25T12:00:00"), off)).toMatchObject({
      season: null,
      moment: null,
    });
    expect(buildSeasonScript(off)).toBe("");
  });

  it("follows the windows written in the flag", () => {
    const short = {
      ...SEASONAL_FLAG,
      windows: {
        ...SEASONAL_FLAG.windows,
        navidad: { from: "12-20 18:00", to: "12-26 12:00" },
      },
    };
    const season = (local: string) =>
      resolveSeasonState(at(local), short).season;
    expect(season("2026-12-20T17:59:00")).toBeNull();
    expect(season("2026-12-20T18:00:00")).toBe("navidad");
    expect(season("2026-12-26T12:01:00")).toBeNull();
  });
});

describe("getTestInstant", () => {
  const flag = {
    ...SEASONAL_FLAG,
    test: { enabled: true, date: "2026-12-31T23:59:50" },
  };

  it("simulates the developer's date, as local time", () => {
    expect(getTestInstant(flag)).toBe(at("2026-12-31T23:59:50"));
    expect(getTestInstant(SEASONAL_FLAG)).toBeNull();
  });

  it("does nothing in production", () => {
    vi.stubEnv("NODE_ENV", "production");
    expect(getTestInstant(flag)).toBeNull();
    expect(buildSeasonScript(flag)).not.toContain("2026-12-31");
  });
});

describe("buildSeasonScript", () => {
  const html = document.documentElement;
  const run = (now: string, search = "") => {
    vi.useFakeTimers({ now: at(now), toFake: ["Date"] });
    window.history.replaceState(null, "", `/${search}`);
    new Function(buildSeasonScript())();
    return html.getAttribute("data-season");
  };

  afterEach(() => {
    for (const name of ["data-season", "data-moment"])
      html.removeAttribute(name);
    vi.useRealTimers();
  });

  it("writes the attributes from the browser's clock", () => {
    expect(run("2026-12-31T20:00:00")).toBe("ano-nuevo");
    expect(html.getAttribute("data-moment")).toBe("nochevieja");
  });

  it("ignores anything written in the URL", () => {
    const search = "?fecha=2027-01-05T20:00:00&temporada=reyes";
    expect(run("2027-07-15T12:00:00", search)).toBeNull();
  });
});
