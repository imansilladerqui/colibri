import type { PsiResponse } from "@/lib/diagnostico/psi";
import type { Issue, Report, ReportPreview } from "@/lib/diagnostico/types";

type Audit = PsiResponse["lighthouseResult"]["audits"][string];
type Ref = { id: string; weight: number; group?: string };

/** Minimal PSI response builder: pass only what a test cares about. */
export const psiResponse = ({
  scores = { performance: 0.5, accessibility: 0.8, seo: 0.9 },
  audits = {},
  refs = {},
  field,
  originField,
  originFallback,
  finalUrl = "https://example.com/",
  runtimeError,
}: {
  scores?: Partial<
    Record<"performance" | "accessibility" | "seo", number | null>
  >;
  audits?: Record<string, Partial<Audit>>;
  refs?: Partial<Record<"performance" | "accessibility" | "seo", Ref[]>>;
  field?: Record<string, number>;
  originField?: Record<string, number>;
  originFallback?: boolean;
  finalUrl?: string;
  runtimeError?: { code: string; message: string };
} = {}): PsiResponse => {
  const toMetrics = (values?: Record<string, number>) =>
    values
      ? Object.fromEntries(
          Object.entries(values).map(([k, v]) => [
            k,
            { percentile: v, category: "AVERAGE" },
          ]),
        )
      : undefined;

  const fullAudits = Object.fromEntries(
    Object.entries(audits).map(([id, a]) => [
      id,
      {
        id,
        title: `Title ${id}`,
        score: 0,
        scoreDisplayMode: "metricSavings",
        ...a,
      },
    ]),
  ) as Record<string, Audit>;

  return {
    loadingExperience: field
      ? { origin_fallback: originFallback, metrics: toMetrics(field) }
      : undefined,
    originLoadingExperience: originField
      ? { metrics: toMetrics(originField) }
      : undefined,
    lighthouseResult: {
      finalDisplayedUrl: finalUrl,
      runtimeError,
      categories: {
        performance: {
          score: scores.performance ?? null,
          auditRefs: refs.performance ?? [],
        },
        accessibility: {
          score: scores.accessibility ?? null,
          auditRefs: refs.accessibility ?? [],
        },
        seo: { score: scores.seo ?? null, auditRefs: refs.seo ?? [] },
      },
      audits: fullAudits,
    },
  };
};

export const issue = (overrides: Partial<Issue> = {}): Issue => ({
  id: "unused-javascript",
  area: "velocidad",
  title: "Reduce el JavaScript que no se usa",
  business: "Se descarga código que la página no usa.",
  detail: "Ahorro estimado de 228 KiB",
  severity: "alta",
  weight: 90,
  ...overrides,
});

export const report = (overrides: Partial<Report> = {}): Report => ({
  url: "https://example.com/",
  finalUrl: "https://example.com/",
  analyzedAt: "2026-12-11T10:00:00.000Z",
  strategy: "mobile",
  overall: 62,
  overallRating: "needs-improvement",
  areas: [
    {
      id: "velocidad",
      label: "Velocidad",
      score: 40,
      rating: "poor",
      summary: "Lenta.",
    },
    {
      id: "experiencia",
      label: "Experiencia real",
      score: null,
      rating: null,
      summary: "Sin datos.",
    },
    {
      id: "accesibilidad",
      label: "Accesibilidad",
      score: 80,
      rating: "needs-improvement",
      summary: "Barreras.",
    },
    {
      id: "seo",
      label: "SEO técnico",
      score: 92,
      rating: "good",
      summary: "Bien.",
    },
  ],
  field: { source: null, metrics: [] },
  lab: {},
  issues: [
    issue(),
    issue({
      id: "image-alt",
      area: "accesibilidad",
      title: "Imágenes sin alt",
      business: "Sin texto alternativo.",
      severity: "media",
      weight: 60,
      detail: undefined,
    }),
    issue({
      id: "meta-description",
      area: "seo",
      title: "Sin metadescripción",
      business: "Falta la descripción.",
      severity: "baja",
      weight: 31,
      detail: undefined,
    }),
    issue({
      id: "color-contrast",
      area: "accesibilidad",
      title: "Poco contraste",
      business: "Textos con poco contraste.",
      severity: "baja",
      weight: 30,
      detail: undefined,
    }),
  ],
  a11yFailures: 2,
  ...overrides,
});

export const preview = (
  overrides: Partial<ReportPreview> = {},
): ReportPreview => {
  const { issues, ...rest } = report();
  return {
    ...rest,
    topIssues: issues.slice(0, 3),
    hiddenIssues: issues.length - 3,
    ...overrides,
  };
};
