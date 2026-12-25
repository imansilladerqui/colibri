// @vitest-environment jsdom
import "@/tests/setup-dom";
import { act, render } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useSeasonMotion } from "./season-motion";

const load = async () => {
  vi.resetModules();
  const { SEASONAL_FLAG } = await import("@/lib/feature-flags");
  const { SeasonClockSync } = await import("./season-clock-sync");
  return { SEASONAL_FLAG, SeasonClockSync };
};
const season = () => document.documentElement.getAttribute("data-season");

describe("the holiday clock", () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: new Date("2026-12-30T23:59:00") });
    document.documentElement.removeAttribute("data-season");
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("changes the season while the page is open, and stops with it", async () => {
    const { SeasonClockSync } = await load();
    const first = render(<SeasonClockSync />);
    const second = render(<SeasonClockSync />);
    expect(season()).toBe("navidad");
    act(() => vi.advanceTimersByTime(90_000));
    expect(season()).toBe("ano-nuevo");

    first.unmount();
    expect(vi.getTimerCount()).toBe(1);
    second.unmount();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("does nothing when the holidays are switched off", async () => {
    const { SeasonClockSync, SEASONAL_FLAG } = await load();
    SEASONAL_FLAG.enabled = false;
    render(<SeasonClockSync />);
    expect(season()).toBeNull();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("runs from the developer's test date outside production", async () => {
    const { SeasonClockSync, SEASONAL_FLAG } = await load();
    SEASONAL_FLAG.test = { enabled: true, date: "2027-01-02T23:59:00" };
    render(<SeasonClockSync />);
    expect(season()).toBe("ano-nuevo");
    act(() => vi.advanceTimersByTime(90_000));
    expect(season()).toBe("reyes");
  });

  it("renders on the server without a clock", async () => {
    const { SeasonClockSync } = await load();
    expect(renderToString(<SeasonClockSync />)).toBe("");
  });
});

describe("useSeasonMotion", () => {
  const Probe = () => <p>{String(useSeasonMotion())}</p>;

  it("follows the visitor's reduced-motion setting", () => {
    let onChange = () => {};
    const query = {
      matches: false,
      addEventListener: (_: string, fn: () => void) => (onChange = fn),
      removeEventListener: vi.fn(),
    };
    vi.stubGlobal("matchMedia", () => query);
    const { container, unmount } = render(<Probe />);
    expect(container).toHaveTextContent("true");
    query.matches = true;
    act(() => onChange());
    expect(container).toHaveTextContent("false");
    unmount();
    expect(query.removeEventListener).toHaveBeenCalledOnce();
  });

  it("stays still on the server", () =>
    expect(renderToString(<Probe />)).toBe("<p>false</p>"));
});
