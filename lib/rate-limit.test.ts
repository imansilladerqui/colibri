import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ headers: vi.fn() }));
vi.mock("next/headers", () => ({ headers: mocks.headers }));

const { takeRateLimit, clearRateLimits, clientIp } =
  await import("./rate-limit");

const fromIp = (ip: string) =>
  mocks.headers.mockResolvedValue(new Headers({ "x-forwarded-for": ip }));

beforeEach(() => {
  clearRateLimits();
  fromIp("1.1.1.1");
  vi.unstubAllEnvs();
  vi.stubEnv("NODE_ENV", "production");
});

afterEach(() => vi.unstubAllGlobals());

describe("takeRateLimit (memory)", () => {
  it("allows 5 analyses per IP and tool, with no time window", async () => {
    vi.useFakeTimers();
    for (let i = 0; i < 5; i++) {
      expect(await takeRateLimit("diagnostico")).toBe(true);
    }
    expect(await takeRateLimit("diagnostico")).toBe(false);
    vi.advanceTimersByTime(7 * 24 * 60 * 60 * 1000);
    expect(await takeRateLimit("diagnostico")).toBe(false);
    vi.useRealTimers();

    expect(await takeRateLimit("diagnostico-hotel")).toBe(true);
    fromIp("2.2.2.2");
    expect(await takeRateLimit("diagnostico")).toBe(true);
  });
});

describe("takeRateLimit (development)", () => {
  it("never limits outside production", async () => {
    vi.stubEnv("NODE_ENV", "development");
    for (let i = 0; i < 10; i++) {
      expect(await takeRateLimit("diagnostico")).toBe(true);
    }
  });
});

describe("clientIp", () => {
  it("prefers x-real-ip and survives missing request context", async () => {
    mocks.headers.mockResolvedValue(
      new Headers({ "x-real-ip": "9.9.9.9", "x-forwarded-for": "1.1.1.1" }),
    );
    expect(await clientIp()).toBe("9.9.9.9");
    mocks.headers.mockRejectedValue(new Error("outside request"));
    expect(await clientIp()).toBe("unknown");
  });
});

describe("takeRateLimit (Upstash)", () => {
  beforeEach(() => {
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "https://redis.example/");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "t");
  });

  it("uses the shared Redis counter", async () => {
    const fetchSpy = vi.fn().mockResolvedValue(Response.json({ result: 6 }));
    vi.stubGlobal("fetch", fetchSpy);
    expect(await takeRateLimit("diagnostico")).toBe(false);
    expect(fetchSpy).toHaveBeenCalledWith(
      "https://redis.example/incr/rl:diagnostico:1.1.1.1",
      expect.objectContaining({ method: "POST" }),
    );
  });

  it("lets visitors through when Redis fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response("", { status: 500 })),
    );
    expect(await takeRateLimit("diagnostico")).toBe(true);
  });

  it("lets visitors through when Redis answers something else", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "https://redis.example/");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "token");
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(Response.json({ error: "WRONGTYPE" })),
    );
    expect(await takeRateLimit("diagnostico")).toBe(true);
  });
});
