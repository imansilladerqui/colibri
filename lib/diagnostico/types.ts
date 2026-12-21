export type Rating = "good" | "needs-improvement" | "poor";

export type AreaId = "velocidad" | "experiencia" | "accesibilidad" | "seo";

export type Area = {
  id: AreaId;
  label: string;
  /** 0–100, or null when there is no data (e.g. no CrUX field data). */
  score: number | null;
  rating: Rating | null;
  summary: string;
};

export type FieldMetric = {
  id: "LCP" | "INP" | "CLS";
  label: string;
  value: number;
  display: string;
  rating: Rating;
};

export type Issue = {
  id: string;
  area: AreaId;
  title: string;
  /** Plain-language explanation aimed at a non-technical business owner. */
  business: string;
  /** Lighthouse's own (localized) display value, e.g. "Ahorro estimado de 1,2 s". */
  detail?: string;
  severity: "alta" | "media" | "baja";
  /** Higher sorts first. */
  weight: number;
};

export type Report = {
  url: string;
  finalUrl: string;
  analyzedAt: string;
  strategy: "mobile";
  overall: number;
  overallRating: Rating;
  areas: Area[];
  field: {
    source: "url" | "origin" | null;
    metrics: FieldMetric[];
  };
  lab: {
    lcp?: string;
    tbt?: string;
    cls?: string;
    fcp?: string;
    speedIndex?: string;
  };
  issues: Issue[];
  a11yFailures: number;
  screenshot?: string;
};

/** What the visitor sees before leaving their email. */
export type ReportPreview = Omit<Report, "issues"> & {
  topIssues: Issue[];
  hiddenIssues: number;
};

export type AnalyzeError =
  | "invalid_url"
  | "captcha_failed"
  | "unreachable"
  | "quota"
  | "rate_limited"
  | "not_configured"
  | "failed";

export type AnalyzeResult =
  | { ok: true; report: ReportPreview }
  | { ok: false; error: AnalyzeError };

export type LeadError =
  | "invalid"
  | "consent"
  | "captcha_failed"
  | "blocked"
  | "analysis_failed"
  | "not_configured"
  | "send_failed";

export type LeadResult =
  | { ok: true; issues: Issue[] }
  | { ok: false; error: LeadError };
