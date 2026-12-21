import "server-only";

import { headers } from "next/headers";

/**
 * Lifetime cap per visitor IP for the free analyses, which spend PageSpeed
 * quota and up to 60 s of function time. No time window: once used up, it
 * stays used up.
 *
 * With UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN the counters live in
 * Redis and hold across every Vercel instance. Without them they live in this
 * instance's memory, so they reset when the instance restarts.
 * If Redis fails we let the request through rather than block real visitors.
 */

export const ANALYSIS_LIMIT = 5;

const memory = new Map<string, number>();
const MEMORY_MAX_KEYS = 10_000;

export const clearRateLimits = () => memory.clear();

const hitMemory = (key: string): number => {
  if (!memory.has(key) && memory.size >= MEMORY_MAX_KEYS) memory.clear();
  const count = (memory.get(key) ?? 0) + 1;
  memory.set(key, count);
  return count;
};

const hitRedis = async (
  key: string,
  url: string,
  token: string,
): Promise<number | null> => {
  try {
    const res = await fetch(`${url.replace(/\/$/, "")}/incr/${key}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(2_000),
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const { result } = (await res.json()) as { result?: number };
    return typeof result === "number" ? result : null;
  } catch (error) {
    console.error("[rateLimit] redis", error);
    return null;
  }
};

/** Visitor IP as Vercel reports it; "unknown" outside a request. */
export const clientIp = async (): Promise<string> => {
  try {
    const h = await headers();
    return (
      h.get("x-real-ip")?.trim() ||
      h.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      "unknown"
    );
  } catch {
    return "unknown";
  }
};

/** Counts one use of `scope` for this visitor. False once over the limit. */
export const takeRateLimit = async (
  scope: string,
  max = ANALYSIS_LIMIT,
): Promise<boolean> => {
  // No limit in local development (pnpm dev).
  if (process.env.NODE_ENV !== "production") return true;

  const key = `rl:${scope}:${encodeURIComponent(await clientIp())}`;
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();

  const count =
    url && token ? ((await hitRedis(key, url, token)) ?? 0) : hitMemory(key);
  return count <= max;
};
