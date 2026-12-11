import "server-only";

import {
  AREA_FALLBACK,
  AREA_LABELS,
  AREA_SUMMARY,
  AUDIT_COPY,
} from "@/lib/diagnostico/copy";
import type {
  Area,
  AreaId,
  FieldMetric,
  Issue,
  Rating,
  Report,
} from "@/lib/diagnostico/types";

const PSI_ENDPOINT =
  "https://www.googleapis.com/pagespeedonline/v5/runPagespeed";
const CATEGORIES = ["performance", "accessibility", "seo", "best-practices"];
const CACHE_TTL_MS = 60 * 60 * 1000;
const CACHE_MAX = 200;

export class PsiError extends Error {
  constructor(
    public readonly kind: "unreachable" | "quota" | "not_configured" | "failed",
    message?: string,
  ) {
    super(message ?? kind);
  }
}

// ---------------------------------------------------------------------------
// Minimal shape of the PSI v5 response we rely on.
// ---------------------------------------------------------------------------

type LhAudit = {
  id: string;
  title: string;
  score: number | null;
  scoreDisplayMode: string;
  displayValue?: string;
  numericValue?: number;
  metricSavings?: Record<string, number>;
  details?: {
    type?: string;
    overallSavingsMs?: number;
    data?: string;
  };
};

type LhCategory = {
  score: number | null;
  auditRefs: { id: string; weight: number; group?: string }[];
};

type CruxMetric = { percentile: number; category: string };

type CruxExperience = {
  origin_fallback?: boolean;
  metrics?: Record<string, CruxMetric>;
};

export type PsiResponse = {
  loadingExperience?: CruxExperience;
  originLoadingExperience?: CruxExperience;
  lighthouseResult: {
    finalUrl?: string;
    finalDisplayedUrl?: string;
    runtimeError?: { code: string; message: string };
    categories: Record<string, LhCategory>;
    audits: Record<string, LhAudit>;
  };
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

export const ratingFromScore = (score: number): Rating =>
  score >= 90 ? "good" : score >= 50 ? "needs-improvement" : "poor";

const toScore = (value: number | null | undefined) =>
  typeof value === "number" ? Math.round(value * 100) : null;

const summaryKey = (score: number | null) =>
  score === null ? "none" : score >= 90 ? "good" : score >= 50 ? "mid" : "bad";

const FIELD_DEFS = [
  {
    id: "LCP",
    key: "LARGEST_CONTENTFUL_PAINT_MS",
    label: "Carga del contenido principal",
    thresholds: [2500, 4000],
    format: (v: number) => `${(v / 1000).toFixed(1).replace(".", ",")} s`,
    normalize: (v: number) => v,
  },
  {
    id: "INP",
    key: "INTERACTION_TO_NEXT_PAINT",
    label: "Respuesta al tocar o hacer clic",
    thresholds: [200, 500],
    format: (v: number) => `${Math.round(v)} ms`,
    normalize: (v: number) => v,
  },
  {
    id: "CLS",
    key: "CUMULATIVE_LAYOUT_SHIFT_SCORE",
    label: "Estabilidad visual",
    thresholds: [0.1, 0.25],
    format: (v: number) => v.toFixed(2).replace(".", ","),
    // CrUX reports CLS multiplied by 100.
    normalize: (v: number) => v / 100,
  },
] as const;

const fieldRating = (value: number, [good, poor]: readonly number[]): Rating =>
  value <= good ? "good" : value <= poor ? "needs-improvement" : "poor";

const RATING_POINTS: Record<Rating, number> = {
  good: 100,
  "needs-improvement": 60,
  poor: 20,
};

const extractField = (data: PsiResponse) => {
  const candidates: { source: "url" | "origin"; exp?: CruxExperience }[] = [
    {
      source: data.loadingExperience?.origin_fallback ? "origin" : "url",
      exp: data.loadingExperience,
    },
    { source: "origin", exp: data.originLoadingExperience },
  ];

  for (const { source, exp } of candidates) {
    const metrics: FieldMetric[] = [];
    for (const def of FIELD_DEFS) {
      const raw = exp?.metrics?.[def.key];
      if (!raw || typeof raw.percentile !== "number") continue;
      const value = def.normalize(raw.percentile);
      metrics.push({
        id: def.id,
        label: def.label,
        value,
        display: def.format(value),
        rating: fieldRating(value, def.thresholds),
      });
    }
    if (metrics.length > 0) return { source, metrics };
  }

  return { source: null, metrics: [] as FieldMetric[] };
};

const isFailing = (audit: LhAudit | undefined) =>
  !!audit &&
  audit.score !== null &&
  audit.score < 0.9 &&
  !["notApplicable", "manual", "informative", "error"].includes(
    audit.scoreDisplayMode,
  );

const severityFrom = (weight: number): Issue["severity"] =>
  weight >= 70 ? "alta" : weight >= 35 ? "media" : "baja";

const buildIssues = (data: PsiResponse): Issue[] => {
  const { audits, categories } = data.lighthouseResult;
  const issues: Issue[] = [];
  const seen = new Set<string>();

  const push = (area: AreaId, audit: LhAudit, weight: number) => {
    // Same audit (e.g. image-alt) can appear in several categories.
    if (seen.has(audit.id)) return;
    seen.add(audit.id);
    issues.push({
      id: audit.id,
      area,
      title: audit.title,
      business: AUDIT_COPY[audit.id] ?? AREA_FALLBACK[area],
      detail: audit.displayValue || undefined,
      severity: severityFrom(weight),
      weight,
    });
  };

  // Velocidad: anything with estimated savings, ranked by how much time it costs.
  for (const ref of categories.performance?.auditRefs ?? []) {
    const audit = audits[ref.id];
    // "metrics" are the scores themselves; "hidden" are legacy metric audits.
    if (!isFailing(audit) || ref.group === "metrics" || ref.group === "hidden")
      continue;
    const savingsMs =
      audit.details?.overallSavingsMs ??
      audit.metricSavings?.LCP ??
      audit.metricSavings?.FCP ??
      0;
    const tbt = audit.metricSavings?.TBT ?? 0;
    const cls = (audit.metricSavings?.CLS ?? 0) * 1000;
    const impact = Math.max(savingsMs, tbt, cls);
    // Lighthouse 13 flags some insights with zero estimated savings: not worth showing.
    if (impact <= 0) continue;
    // 1s of savings ≈ 70 → "alta".
    const weight = Math.min(100, Math.round(impact / 14) + 20);
    push("velocidad", audit, weight);
  }

  // Accesibilidad and SEO: binary pass/fail weighted by Lighthouse's own weights.
  const binary: [string, AreaId, number][] = [
    ["accessibility", "accesibilidad", 5],
    ["seo", "seo", 6],
  ];
  for (const [categoryId, area, multiplier] of binary) {
    for (const ref of categories[categoryId]?.auditRefs ?? []) {
      const audit = audits[ref.id];
      if (!audit || ref.weight <= 0 || audit.score !== 0) continue;
      push(area, audit, Math.min(100, 25 + ref.weight * multiplier));
    }
  }

  return issues.sort((a, b) => b.weight - a.weight);
};

export const buildReport = (url: string, data: PsiResponse): Report => {
  const lh = data.lighthouseResult;
  const field = extractField(data);

  const perf = toScore(lh.categories.performance?.score);
  const a11y = toScore(lh.categories.accessibility?.score);
  const seo = toScore(lh.categories.seo?.score);
  const experience =
    field.metrics.length > 0
      ? Math.round(
          field.metrics.reduce((sum, m) => sum + RATING_POINTS[m.rating], 0) /
            field.metrics.length,
        )
      : null;

  const scores: Record<AreaId, number | null> = {
    velocidad: perf,
    experiencia: experience,
    accesibilidad: a11y,
    seo,
  };

  const areas: Area[] = (Object.keys(scores) as AreaId[]).map((id) => ({
    id,
    label: AREA_LABELS[id],
    score: scores[id],
    rating: scores[id] === null ? null : ratingFromScore(scores[id]!),
    summary: AREA_SUMMARY[id][summaryKey(scores[id])],
  }));

  const weights: Record<AreaId, number> = {
    velocidad: 0.35,
    experiencia: 0.25,
    accesibilidad: 0.25,
    seo: 0.15,
  };
  let total = 0;
  let weightSum = 0;
  for (const area of areas) {
    if (area.score === null) continue;
    total += area.score * weights[area.id];
    weightSum += weights[area.id];
  }
  const overall = weightSum > 0 ? Math.round(total / weightSum) : 0;

  const issues = buildIssues(data);
  const audit = (id: string) => lh.audits[id]?.displayValue;

  return {
    url,
    finalUrl: lh.finalDisplayedUrl ?? lh.finalUrl ?? url,
    analyzedAt: new Date().toISOString(),
    strategy: "mobile",
    overall,
    overallRating: ratingFromScore(overall),
    areas,
    field,
    lab: {
      lcp: audit("largest-contentful-paint"),
      tbt: audit("total-blocking-time"),
      cls: audit("cumulative-layout-shift"),
      fcp: audit("first-contentful-paint"),
      speedIndex: audit("speed-index"),
    },
    issues,
    a11yFailures: issues.filter((i) => i.area === "accesibilidad").length,
    screenshot: lh.audits["final-screenshot"]?.details?.data,
  };
};

// ---------------------------------------------------------------------------
// Fetching + cache
// ---------------------------------------------------------------------------

const cache = new Map<string, { at: number; report: Report }>();

const fromCache = (key: string) => {
  const hit = cache.get(key);
  if (!hit) return null;
  if (Date.now() - hit.at > CACHE_TTL_MS) {
    cache.delete(key);
    return null;
  }
  return hit.report;
};

const toCache = (key: string, report: Report) => {
  if (cache.size >= CACHE_MAX) {
    const oldest = cache.keys().next().value;
    if (oldest) cache.delete(oldest);
  }
  cache.set(key, { at: Date.now(), report });
};

const fetchPsi = async (url: string): Promise<PsiResponse> => {
  const apiKey = process.env.PAGESPEED_API_KEY?.trim();

  if (!apiKey && process.env.PSI_MOCK === "1") {
    const { mockPsiResponse } = await import("@/lib/diagnostico/mock");
    await new Promise((r) => setTimeout(r, 4_000));
    return mockPsiResponse(url);
  }

  if (!apiKey && process.env.NODE_ENV === "production") {
    throw new PsiError("not_configured", "PAGESPEED_API_KEY missing");
  }

  const params = new URLSearchParams({ url, strategy: "mobile", locale: "es" });
  for (const category of CATEGORIES) params.append("category", category);
  if (apiKey) params.set("key", apiKey);

  const response = await fetch(`${PSI_ENDPOINT}?${params}`, {
    cache: "no-store",
    signal: AbortSignal.timeout(55_000),
  });

  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as {
      error?: { code?: number; message?: string };
    } | null;
    const message = body?.error?.message ?? `HTTP ${response.status}`;
    if (response.status === 429) throw new PsiError("quota", message);
    if (
      response.status === 400 ||
      /FAILED_DOCUMENT_REQUEST|ERRORED_DOCUMENT_REQUEST|DNS_FAILURE|NO_FCP/i.test(
        message,
      )
    ) {
      throw new PsiError("unreachable", message);
    }
    throw new PsiError("failed", message);
  }

  const data = (await response.json()) as PsiResponse;
  if (data.lighthouseResult?.runtimeError?.code) {
    throw new PsiError(
      "unreachable",
      data.lighthouseResult.runtimeError.message,
    );
  }
  return data;
};

/** Runs (or reuses) a mobile analysis of `url`. Results are cached for 1 hour. */
export const analyzeUrl = async (url: string): Promise<Report> => {
  const cached = fromCache(url);
  if (cached) return cached;

  const report = buildReport(url, await fetchPsi(url));
  toCache(url, report);
  return report;
};
