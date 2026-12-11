import { afterEach, describe, expect, it, vi } from "vitest";
import {
  checkAntispam,
  verifyTurnstileToken,
} from "@/lib/diagnostico/antispam";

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

describe("verifyTurnstileToken", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("passes when Turnstile is not configured", async () => {
    vi.stubEnv("TURNSTILE_SECRET_KEY", "");
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    await expect(verifyTurnstileToken(undefined)).resolves.toBe(true);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("warns in production when Turnstile is not configured", async () => {
    vi.stubEnv("TURNSTILE_SECRET_KEY", "");
    vi.stubEnv("NODE_ENV", "production");
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    await expect(verifyTurnstileToken(undefined)).resolves.toBe(true);
    expect(warn).toHaveBeenCalled();
  });

  it("fails without a token when configured", async () => {
    vi.stubEnv("TURNSTILE_SECRET_KEY", "secret");
    await expect(verifyTurnstileToken("  ")).resolves.toBe(false);
  });

  it("asks Cloudflare and trusts its answer", async () => {
    vi.stubEnv("TURNSTILE_SECRET_KEY", "secret");
    const fetchSpy = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify({ success: true })));
    vi.stubGlobal("fetch", fetchSpy);

    await expect(verifyTurnstileToken("tok")).resolves.toBe(true);
    const [url, init] = fetchSpy.mock.calls[0];
    expect(url).toContain("challenges.cloudflare.com/turnstile");
    expect(String(init.body)).toContain("secret=secret");
    expect(String(init.body)).toContain("response=tok");
  });

  it("fails when Cloudflare rejects the token", async () => {
    vi.stubEnv("TURNSTILE_SECRET_KEY", "secret");
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(new Response(JSON.stringify({ success: false }))),
    );
    await expect(verifyTurnstileToken("tok")).resolves.toBe(false);
  });

  it("fails when Cloudflare is down", async () => {
    vi.stubEnv("TURNSTILE_SECRET_KEY", "secret");
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response("", { status: 500 })),
    );
    await expect(verifyTurnstileToken("tok")).resolves.toBe(false);
  });
});
