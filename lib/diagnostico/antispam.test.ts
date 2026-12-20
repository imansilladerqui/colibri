import { describe, expect, it } from "vitest";
import { checkAntispam } from "@/lib/diagnostico/antispam";

describe("checkAntispam", () => {
  const now = 1_000_000;

  it("rejects a filled honeypot", () => {
    expect(checkAntispam({ company: "ACME" }, now)).toEqual({
      ok: false,
      reason: "honeypot",
    });
  });

  it("rejects forms submitted faster than a human could", () => {
    expect(checkAntispam({ formStartedAt: now - 500 }, now)).toEqual({
      ok: false,
      reason: "timing",
    });
  });

  it("accepts a normal submission", () => {
    expect(
      checkAntispam({ company: "  ", formStartedAt: now - 5_000 }, now),
    ).toEqual({
      ok: true,
    });
  });

  it("accepts submissions without timing info", () => {
    expect(checkAntispam({}, now)).toEqual({ ok: true });
  });
});
