import { beforeEach, describe, expect, it, vi } from "vitest";
import { psiResponse } from "@/tests/fixtures/psi";
import { mockPsiResponse } from "@/lib/diagnostico/mock";
import { buildReport, PsiError, ratingFromScore } from "@/lib/diagnostico/psi";

const URL_ = "https://example.com/";

describe("ratingFromScore", () => {
  it.each([
    [100, "good"],
    [90, "good"],
    [89, "needs-improvement"],
    [50, "needs-improvement"],
    [49, "poor"],
    [0, "poor"],
  ])("%i → %s", (score, rating) => {
    expect(ratingFromScore(score)).toBe(rating);
  });
});

describe("buildReport · scores", () => {
  it("maps Lighthouse categories to areas (0–100)", () => {
    const r = buildReport(
      URL_,
      psiResponse({
        scores: { performance: 0.74, accessibility: 1, seo: 0.83 },
      }),
    );
    const byId = Object.fromEntries(r.areas.map((a) => [a.id, a]));
    expect(byId.velocidad.score).toBe(74);
    expect(byId.accesibilidad.score).toBe(100);
    expect(byId.seo.score).toBe(83);
    expect(byId.velocidad.rating).toBe("needs-improvement");
    expect(byId.accesibilidad.rating).toBe("good");
  });

  it("leaves 'experiencia' empty and reweights the overall score without field data", () => {
    const r = buildReport(
      URL_,
      psiResponse({ scores: { performance: 0.5, accessibility: 1, seo: 1 } }),
    );
    const exp = r.areas.find((a) => a.id === "experiencia")!;
    expect(exp.score).toBeNull();
    expect(exp.rating).toBeNull();
    expect(exp.summary).toMatch(/no tiene datos/i);
    // (50·0.35 + 100·0.25 + 100·0.15) / 0.75 = 76.67
    expect(r.overall).toBe(77);
    expect(r.overallRating).toBe("needs-improvement");
  });

  it("includes field data in the overall score when available", () => {
    const r = buildReport(
      URL_,
      psiResponse({
        scores: { performance: 1, accessibility: 1, seo: 1 },
        // all "poor" → experiencia = 20
        field: {
          LARGEST_CONTENTFUL_PAINT_MS: 6000,
          INTERACTION_TO_NEXT_PAINT: 700,
          CUMULATIVE_LAYOUT_SHIFT_SCORE: 40,
        },
      }),
    );
    expect(r.areas.find((a) => a.id === "experiencia")!.score).toBe(20);
    // 100·0.35 + 20·0.25 + 100·0.25 + 100·0.15 = 80
    expect(r.overall).toBe(80);
  });

  it("scores 0 when nothing could be measured", () => {
    const r = buildReport(
      URL_,
      psiResponse({
        scores: { performance: null, accessibility: null, seo: null },
      }),
    );
    expect(r.overall).toBe(0);
    expect(r.areas.every((a) => a.score === null)).toBe(true);
  });

  it("uses the final URL after redirects", () => {
    const r = buildReport(
      "https://example.com/",
      psiResponse({ finalUrl: "https://www.example.com/" }),
    );
    expect(r.url).toBe("https://example.com/");
    expect(r.finalUrl).toBe("https://www.example.com/");
  });
});

describe("buildReport · field data (CrUX)", () => {
  it("rates each metric with Google's thresholds and formats it in Spanish", () => {
    const r = buildReport(
      URL_,
      psiResponse({
        field: {
          LARGEST_CONTENTFUL_PAINT_MS: 2500, // good (boundary)
          INTERACTION_TO_NEXT_PAINT: 201, // needs improvement
          CUMULATIVE_LAYOUT_SHIFT_SCORE: 26, // CrUX ×100 → 0.26 poor
        },
      }),
    );
    expect(r.field.source).toBe("url");
    expect(r.field.metrics).toEqual([
      expect.objectContaining({
        id: "LCP",
        value: 2500,
        display: "2,5 s",
        rating: "good",
      }),
      expect.objectContaining({
        id: "INP",
        value: 201,
        display: "201 ms",
        rating: "needs-improvement",
      }),
      expect.objectContaining({
        id: "CLS",
        value: 0.26,
        display: "0,26",
        rating: "poor",
      }),
    ]);
  });

  it("labels the source as the whole domain when Google fell back to origin data", () => {
    const r = buildReport(
      URL_,
      psiResponse({
        field: { INTERACTION_TO_NEXT_PAINT: 100 },
        originFallback: true,
      }),
    );
    expect(r.field.source).toBe("origin");
  });

  it("falls back to originLoadingExperience when the URL has no data", () => {
    const r = buildReport(
      URL_,
      psiResponse({ originField: { LARGEST_CONTENTFUL_PAINT_MS: 4500 } }),
    );
    expect(r.field.source).toBe("origin");
    expect(r.field.metrics[0]).toMatchObject({ id: "LCP", rating: "poor" });
  });

  it("reports no field data when Google has none", () => {
    const r = buildReport(URL_, psiResponse());
    expect(r.field).toEqual({ source: null, metrics: [] });
  });
});

describe("buildReport · issues", () => {
  it("ranks speed issues by estimated savings and explains them in plain language", () => {
    const r = buildReport(
      URL_,
      psiResponse({
        refs: {
          performance: [
            { id: "render-blocking-insight", weight: 0, group: "insights" },
            { id: "unused-javascript", weight: 0, group: "diagnostics" },
          ],
        },
        audits: {
          "render-blocking-insight": {
            metricSavings: { LCP: 150, FCP: 150 },
            displayValue: "Ahorro de 150 ms",
          },
          "unused-javascript": {
            details: { type: "opportunity", overallSavingsMs: 1060 },
          },
        },
      }),
    );
    expect(r.issues.map((i) => i.id)).toEqual([
      "unused-javascript",
      "render-blocking-insight",
    ]);
    expect(r.issues[0]).toMatchObject({ area: "velocidad", severity: "alta" });
    expect(r.issues[1]).toMatchObject({
      severity: "baja",
      detail: "Ahorro de 150 ms",
    });
    expect(r.issues[0].business).toMatch(/código que la página no usa/);
  });

  it("ignores metric scores, hidden legacy audits, passing audits and zero-savings insights", () => {
    const r = buildReport(
      URL_,
      psiResponse({
        refs: {
          performance: [
            { id: "largest-contentful-paint", weight: 25, group: "metrics" },
            { id: "interactive", weight: 0, group: "hidden" },
            {
              id: "network-dependency-tree-insight",
              weight: 0,
              group: "insights",
            },
            { id: "dom-size-insight", weight: 0, group: "insights" },
            { id: "font-display-insight", weight: 0, group: "insights" },
          ],
        },
        audits: {
          "largest-contentful-paint": {
            score: 0.06,
            scoreDisplayMode: "numeric",
          },
          interactive: { score: 0.54, scoreDisplayMode: "numeric" },
          "network-dependency-tree-insight": {
            score: 0,
            metricSavings: { LCP: 0 },
          },
          "dom-size-insight": { score: 1, metricSavings: { TBT: 300 } },
          "font-display-insight": {
            score: 0,
            scoreDisplayMode: "notApplicable",
            metricSavings: { FCP: 80 },
          },
        },
      }),
    );
    expect(r.issues).toEqual([]);
  });

  it("counts layout-shift savings so CLS problems are not dropped", () => {
    const r = buildReport(
      URL_,
      psiResponse({
        refs: {
          performance: [
            { id: "cls-culprits-insight", weight: 0, group: "insights" },
          ],
        },
        audits: { "cls-culprits-insight": { metricSavings: { CLS: 0.18 } } },
      }),
    );
    expect(r.issues).toHaveLength(1);
    expect(r.issues[0].business).toMatch(/salta/);
  });

  it("lists failed accessibility and SEO checks, weighted by Lighthouse, without duplicates", () => {
    const r = buildReport(
      URL_,
      psiResponse({
        refs: {
          accessibility: [
            { id: "image-alt", weight: 10 },
            { id: "color-contrast", weight: 7 },
            { id: "html-has-lang", weight: 7 }, // passes
            { id: "zero-weight", weight: 0 },
          ],
          seo: [
            { id: "image-alt", weight: 1 }, // same audit as above → only once
            { id: "meta-description", weight: 1 },
            { id: "some-new-audit", weight: 1 },
          ],
        },
        audits: {
          "image-alt": { score: 0, scoreDisplayMode: "binary" },
          "color-contrast": { score: 0, scoreDisplayMode: "binary" },
          "html-has-lang": { score: 1, scoreDisplayMode: "binary" },
          "zero-weight": { score: 0, scoreDisplayMode: "binary" },
          "meta-description": { score: 0, scoreDisplayMode: "binary" },
          "some-new-audit": { score: 0, scoreDisplayMode: "binary" },
        },
      }),
    );

    expect(r.issues.map((i) => [i.id, i.area, i.severity])).toEqual([
      ["image-alt", "accesibilidad", "alta"], // 25 + 10·5 = 75
      ["color-contrast", "accesibilidad", "media"], // 25 + 7·5 = 60
      ["meta-description", "seo", "baja"], // 25 + 1·6 = 31
      ["some-new-audit", "seo", "baja"],
    ]);
    expect(r.a11yFailures).toBe(2);
    // Unknown audits get the generic explanation for their area.
    expect(r.issues[3].business).toMatch(/Google entienda/);
  });

  it("produces a coherent report from the bundled sample data", () => {
    const r = buildReport(URL_, mockPsiResponse(URL_));
    expect(r.overall).toBeGreaterThan(0);
    expect(r.overall).toBeLessThan(100);
    expect(r.field.source).toBe("origin");
    expect(r.issues.length).toBeGreaterThan(3);
    // Sorted by weight, highest first.
    const weights = r.issues.map((i) => i.weight);
    expect([...weights].sort((a, b) => b - a)).toEqual(weights);
  });
});

describe("analyzeUrl", () => {
  // The module keeps an in-memory cache: load a fresh copy for every test.
  const load = async () => {
    vi.resetModules();
    return import("@/lib/diagnostico/psi");
  };

  const okResponse = () =>
    new Response(
      JSON.stringify(
        psiResponse({
          scores: { performance: 0.9, accessibility: 0.9, seo: 0.9 },
        }),
      ),
    );

  beforeEach(() => {
    vi.stubEnv("PAGESPEED_API_KEY", "test-key");
    vi.stubEnv("PSI_MOCK", "");
  });

  it("calls PageSpeed in Spanish, on mobile, with every category and the API key", async () => {
    const fetchSpy = vi.fn().mockResolvedValue(okResponse());
    vi.stubGlobal("fetch", fetchSpy);
    const { analyzeUrl } = await load();

    await analyzeUrl(URL_);

    const requested = new URL(fetchSpy.mock.calls[0][0]);
    expect(requested.origin + requested.pathname).toBe(
      "https://www.googleapis.com/pagespeedonline/v5/runPagespeed",
    );
    expect(requested.searchParams.get("url")).toBe(URL_);
    expect(requested.searchParams.get("strategy")).toBe("mobile");
    expect(requested.searchParams.get("locale")).toBe("es");
    expect(requested.searchParams.get("key")).toBe("test-key");
    expect(requested.searchParams.getAll("category")).toEqual([
      "performance",
      "accessibility",
      "seo",
      "best-practices",
    ]);
  });

  it("caches results per URL", async () => {
    const fetchSpy = vi.fn().mockImplementation(async () => okResponse());
    vi.stubGlobal("fetch", fetchSpy);
    const { analyzeUrl } = await load();

    const first = await analyzeUrl(URL_);
    const second = await analyzeUrl(URL_);
    await analyzeUrl("https://other.es/");

    expect(second).toBe(first);
    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });

  it("re-analyzes once the cache entry is older than an hour", async () => {
    vi.useFakeTimers();
    try {
      const fetchSpy = vi.fn().mockImplementation(async () => okResponse());
      vi.stubGlobal("fetch", fetchSpy);
      const { analyzeUrl } = await load();

      await analyzeUrl(URL_);
      vi.advanceTimersByTime(60 * 60 * 1000 + 1);
      await analyzeUrl(URL_);

      expect(fetchSpy).toHaveBeenCalledTimes(2);
    } finally {
      vi.useRealTimers();
    }
  });

  it.each([
    [429, { error: { message: "Quota exceeded" } }, "quota"],
    [
      400,
      {
        error: {
          message: "Lighthouse returned error: FAILED_DOCUMENT_REQUEST",
        },
      },
      "unreachable",
    ],
    [500, { error: { message: "ERRORED_DOCUMENT_REQUEST" } }, "unreachable"],
    [500, { error: { message: "Internal error" } }, "failed"],
    [503, "not json", "failed"],
  ])("maps HTTP %i to '%s'… kind %s", async (status, body, kind) => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(typeof body === "string" ? body : JSON.stringify(body), {
          status,
        }),
      ),
    );
    const { analyzeUrl, PsiError: FreshPsiError } = await load();

    const error = await analyzeUrl(URL_).catch((e) => e);
    expect(error).toBeInstanceOf(FreshPsiError);
    expect(error.kind).toBe(kind);
  });

  it("treats a Lighthouse runtime error as an unreachable site", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify(
            psiResponse({
              runtimeError: { code: "NO_FCP", message: "No content" },
            }),
          ),
        ),
      ),
    );
    const { analyzeUrl } = await load();
    await expect(analyzeUrl(URL_)).rejects.toMatchObject({
      kind: "unreachable",
    });
  });

  it("refuses to run in production without an API key", async () => {
    vi.stubEnv("PAGESPEED_API_KEY", "");
    vi.stubEnv("NODE_ENV", "production");
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    const { analyzeUrl } = await load();

    await expect(analyzeUrl(URL_)).rejects.toMatchObject({
      kind: "not_configured",
    });
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("serves sample data with PSI_MOCK=1 and no key, without calling Google", async () => {
    vi.useFakeTimers();
    try {
      vi.stubEnv("PAGESPEED_API_KEY", "");
      vi.stubEnv("PSI_MOCK", "1");
      const fetchSpy = vi.fn();
      vi.stubGlobal("fetch", fetchSpy);
      const { analyzeUrl } = await load();

      const pending = analyzeUrl(URL_);
      await vi.advanceTimersByTimeAsync(4_000);
      const r = await pending;

      expect(r.issues.length).toBeGreaterThan(0);
      expect(fetchSpy).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });

  it("exposes PsiError with its kind", () => {
    const e = new PsiError("quota", "msg");
    expect(e).toBeInstanceOf(Error);
    expect(e.kind).toBe("quota");
    expect(e.message).toBe("msg");
  });
});
