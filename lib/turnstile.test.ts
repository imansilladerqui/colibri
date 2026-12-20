import { afterEach, describe, expect, it, vi } from "vitest";
import { verifyTurnstileToken } from "@/lib/turnstile";

describe("verifyTurnstileToken", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("passes outside production when Turnstile is not configured", async () => {
    vi.stubEnv("TURNSTILE_SECRET_KEY", "");
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    await expect(verifyTurnstileToken(undefined)).resolves.toBe(true);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("rejects in production when Turnstile is not configured", async () => {
    vi.stubEnv("TURNSTILE_SECRET_KEY", "");
    vi.stubEnv("NODE_ENV", "production");
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    await expect(verifyTurnstileToken("tok")).resolves.toBe(false);
    expect(error).toHaveBeenCalled();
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
