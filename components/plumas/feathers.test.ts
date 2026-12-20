import { describe, expect, it } from "vitest";
import {
  CHAPTERS,
  FEATHERS,
  VIVID,
  featherFor,
  featherPose,
  groupPose,
  isOutline,
  rnd,
} from "@/components/plumas/feathers";

describe("feathers", () => {
  it("splits the logo into its 13 colour layers", () => {
    expect(FEATHERS).toHaveLength(13);
    FEATHERS.forEach((f) => expect(f.fill).toMatch(/^rgb\(/));
  });

  it("never pairs a list item with the cream outline", () => {
    expect(VIVID).toHaveLength(12);
    for (let i = 0; i < 20; i++)
      expect(isOutline(FEATHERS[featherFor(i, 3)].fill)).toBe(false);
  });

  it("gives a stable pseudo-random number in [0, 1)", () => {
    expect(rnd(4, 2)).toBe(rnd(4, 2));
    for (let k = 0; k < 50; k++) {
      expect(rnd(k, 1)).toBeGreaterThanOrEqual(0);
      expect(rnd(k, 1)).toBeLessThan(1);
    }
  });

  it("assembles the bird in the first and last chapters", () => {
    for (let k = 0; k < FEATHERS.length; k++) {
      expect(featherPose(0, k, 13)).toEqual({ x: 0, y: 0, r: 0, s: 1 });
      expect(featherPose(CHAPTERS - 1, k, 13)).toEqual({
        x: 0,
        y: 0,
        r: 0,
        s: 1,
      });
    }
  });

  it("has a group pose for every chapter on both layouts", () => {
    for (let c = 0; c < CHAPTERS; c++) {
      expect(groupPose(c, false)).toBeDefined();
      expect(groupPose(c, true).x).toBe(0);
    }
  });
});
