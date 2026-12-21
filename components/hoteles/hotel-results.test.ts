import { describe, expect, it, vi } from "vitest";

vi.mock("@/app/actions/hotel-diagnostico", () => ({}));

const { byUrgency } = await import("./hotel-results");

describe("byUrgency", () => {
  it("puts what's missing first, then what can improve, keeping importance", () => {
    const sorted = byUrgency([
      { id: "motor", status: "ok" },
      { id: "reservar", status: "warn" },
      { id: "movil", status: "bad" },
      { id: "google", status: "unknown" },
      { id: "portales", status: "bad" },
    ]);
    expect(sorted.map((c) => c.id)).toEqual([
      "movil",
      "portales",
      "reservar",
      "google",
      "motor",
    ]);
  });
});
