import "server-only";

import { analyzeUrl } from "@/lib/diagnostico/psi";
import { displayHost } from "@/lib/diagnostico/url";
import type { Rating } from "@/lib/diagnostico/types";
import {
  type HotelCheck,
  analyzeHotelHtml,
  mobileCheck,
  ratingFromHotelScore,
  scoreChecks,
  sortChecks,
} from "@/lib/hoteles/checks";
import { FetchPageError, fetchPublicPage } from "@/lib/hoteles/fetch-page";

export type HotelReport = {
  url: string;
  finalUrl: string;
  host: string;
  analyzedAt: string;
  score: number;
  rating: Rating;
  checks: HotelCheck[];
};

export class HotelAnalysisError extends Error {
  constructor(public readonly kind: "unreachable" | "protected" | "failed") {
    super(kind);
  }
}

const CACHE_TTL_MS = 60 * 60 * 1000;
const CACHE_MAX = 200;
const cache = new Map<string, { at: number; report: HotelReport }>();

const fromCache = (url: string) => {
  const hit = cache.get(url);
  if (!hit) return null;
  if (Date.now() - hit.at > CACHE_TTL_MS) {
    cache.delete(url);
    return null;
  }
  return hit.report;
};

const toCache = (url: string, report: HotelReport) => {
  if (cache.size >= CACHE_MAX) {
    const oldest = cache.keys().next().value;
    if (oldest) cache.delete(oldest);
  }
  cache.set(url, { at: Date.now(), report });
};

/** Test helper. */
export const clearHotelCache = () => cache.clear();

/**
 * Reads the hotel's home page (booking engine, CTAs, schema, portal links…)
 * and, in parallel, PageSpeed on mobile. PageSpeed failing only blanks the
 * mobile check; the page not opening fails the analysis.
 */
export const analyzeHotel = async (url: string): Promise<HotelReport> => {
  const cached = fromCache(url);
  if (cached) return cached;

  const [page, psi] = await Promise.allSettled([
    fetchPublicPage(url),
    analyzeUrl(url),
  ]);

  if (page.status === "rejected") {
    console.error("[analyzeHotel] page", page.reason);
    const reason = page.reason;
    throw new HotelAnalysisError(
      reason instanceof FetchPageError
        ? reason.kind === "protected"
          ? "protected"
          : "unreachable"
        : "failed",
    );
  }
  let speedReport = psi.status === "fulfilled" ? psi.value : null;
  // The page only opened over plain http: PageSpeed tried https, so retry.
  if (
    !speedReport &&
    !url.startsWith("http://") &&
    page.value.finalUrl.startsWith("http://")
  ) {
    speedReport = await analyzeUrl(page.value.finalUrl).catch(() => null);
  }
  if (!speedReport) {
    console.warn(
      "[analyzeHotel] PageSpeed unavailable:",
      psi.status === "rejected" ? psi.reason : "",
    );
  }

  const speed = speedReport?.areas.find((a) => a.id === "velocidad")?.score;
  const checks = sortChecks([
    ...analyzeHotelHtml(page.value.html, page.value.finalUrl),
    mobileCheck(speed),
  ]);
  const score = scoreChecks(checks);

  const report: HotelReport = {
    url,
    finalUrl: page.value.finalUrl,
    host: displayHost(page.value.finalUrl),
    analyzedAt: new Date().toISOString(),
    score,
    rating: ratingFromHotelScore(score),
    checks,
  };
  toCache(url, report);
  return report;
};
