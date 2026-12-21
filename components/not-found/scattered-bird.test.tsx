// @vitest-environment jsdom
import "@/tests/setup-dom";
import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { FEATHERS } from "@/components/plumas/feathers";
import { ScatteredBird, scatterFor } from "./scattered-bird";

describe("ScatteredBird", () => {
  it("draws every feather of the logo, hidden from screen readers", () => {
    const { container } = render(<ScatteredBird />);
    const svg = container.querySelector("svg");
    expect(svg?.getAttribute("aria-hidden")).toBe("true");
    expect(container.querySelectorAll("path")).toHaveLength(FEATHERS.length);
  });

  it("scatters the same way on every render (no hydration mismatch)", () => {
    expect(scatterFor(3)).toEqual(scatterFor(3));
    expect(scatterFor(3)).not.toEqual(scatterFor(4));
  });
});
