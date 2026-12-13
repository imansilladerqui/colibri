// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import { pickMessage, resetPicks } from "./pick-message";

describe("pickMessage", () => {
  beforeEach(() => {
    localStorage.clear();
    resetPicks();
  });

  it("keeps the same message during one visit", () => {
    const first = pickMessage("navidad", 5);
    expect(pickMessage("navidad", 5)).toBe(first);
  });

  it("never repeats the previous visit's message", () => {
    let last = pickMessage("navidad", 3);
    for (let visit = 0; visit < 60; visit++) {
      resetPicks();
      const next = pickMessage("navidad", 3);
      expect(next).not.toBe(last);
      expect(next).toBeGreaterThanOrEqual(0);
      expect(next).toBeLessThan(3);
      last = next;
    }
  });

  it("copes with a single message and broken storage", () => {
    expect(pickMessage("campanadas", 1)).toBe(0);
    localStorage.setItem("colibri-season-message", "{oops");
    expect(pickMessage("reyes", 3)).toBeLessThan(3);
  });
});
