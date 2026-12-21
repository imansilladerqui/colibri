import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  analyzeHotel: vi.fn(),
  captureHotelDiagnosticLead: vi.fn(),
  verifyTurnstileToken: vi.fn(),
}));

const rateLimit = vi.hoisted(() => ({
  takeRateLimit: vi.fn(async () => true),
}));
vi.mock("@/lib/rate-limit", () => rateLimit);
vi.mock("@/lib/hoteles/analyze", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/hoteles/analyze")>()),
  analyzeHotel: mocks.analyzeHotel,
}));
vi.mock("@/lib/hoteles/lead", () => ({
  captureHotelDiagnosticLead: mocks.captureHotelDiagnosticLead,
}));
vi.mock("@/lib/turnstile", () => ({
  verifyTurnstileToken: mocks.verifyTurnstileToken,
}));

const { analyzeHotelSite, requestHotelReview } =
  await import("@/app/actions/hotel-diagnostico");
const { HotelAnalysisError } = await import("@/lib/hoteles/analyze");

const report = {
  url: "https://hotel.com/",
  finalUrl: "https://hotel.com/",
  host: "hotel.com",
  analyzedAt: "2026-12-21T10:00:00.000Z",
  score: 62,
  rating: "needs-improvement" as const,
  checks: [{ id: "motor" as const, status: "ok" as const, detail: "Mews" }],
};

const lead = {
  url: "hotel.com",
  hotel: " Hotel A ",
  email: "Ana@Hotel.com",
  consent: true,
  formStartedAt: 0,
};

beforeEach(() => {
  for (const fn of Object.values(mocks)) fn.mockReset();
  mocks.verifyTurnstileToken.mockResolvedValue(true);
  mocks.analyzeHotel.mockResolvedValue(report);
  mocks.captureHotelDiagnosticLead.mockResolvedValue(true);
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("analyzeHotelSite", () => {
  it("analyzes a valid URL", async () => {
    await expect(analyzeHotelSite({ url: "hotel.com" })).resolves.toEqual({
      ok: true,
      report,
    });
    expect(mocks.analyzeHotel).toHaveBeenCalledWith("https://hotel.com/");
  });

  it("rejects invalid URLs and failed bot checks", async () => {
    await expect(analyzeHotelSite({ url: "localhost" })).resolves.toEqual({
      ok: false,
      error: "invalid_url",
    });
    mocks.verifyTurnstileToken.mockResolvedValue(false);
    await expect(analyzeHotelSite({ url: "hotel.com" })).resolves.toEqual({
      ok: false,
      error: "captcha_failed",
    });
  });

  it("stops visitors over the hourly limit", async () => {
    rateLimit.takeRateLimit.mockResolvedValueOnce(false);
    await expect(analyzeHotelSite({ url: "hotel.com" })).resolves.toEqual({
      ok: false,
      error: "rate_limited",
    });
    expect(mocks.analyzeHotel).not.toHaveBeenCalled();
  });

  it("maps analysis errors", async () => {
    mocks.analyzeHotel.mockRejectedValue(new HotelAnalysisError("unreachable"));
    await expect(analyzeHotelSite({ url: "hotel.com" })).resolves.toEqual({
      ok: false,
      error: "unreachable",
    });
    mocks.analyzeHotel.mockRejectedValue(new Error("boom"));
    await expect(analyzeHotelSite({ url: "hotel.com" })).resolves.toEqual({
      ok: false,
      error: "failed",
    });
  });
});

describe("requestHotelReview", () => {
  it("captures the lead with the server-side report", async () => {
    await expect(requestHotelReview(lead)).resolves.toEqual({ ok: true });
    expect(mocks.captureHotelDiagnosticLead).toHaveBeenCalledWith(
      expect.objectContaining({
        hotel: "Hotel A",
        email: "ana@hotel.com",
        report,
      }),
    );
  });

  it("validates the form", async () => {
    await expect(requestHotelReview({ ...lead, hotel: "" })).resolves.toEqual({
      ok: false,
      error: "invalid",
    });
    await expect(
      requestHotelReview({ ...lead, url: "localhost" }),
    ).resolves.toEqual({ ok: false, error: "invalid" });
    await expect(
      requestHotelReview({ ...lead, consent: false }),
    ).resolves.toEqual({ ok: false, error: "consent" });
  });

  it("handles bots, fast forms and failed bot checks", async () => {
    await expect(
      requestHotelReview({ ...lead, company: "x" }),
    ).resolves.toEqual({ ok: true });
    await expect(
      requestHotelReview({ ...lead, formStartedAt: Date.now() }),
    ).resolves.toEqual({ ok: false, error: "blocked" });
    mocks.verifyTurnstileToken.mockResolvedValue(false);
    await expect(requestHotelReview(lead)).resolves.toEqual({
      ok: false,
      error: "captcha_failed",
    });
    expect(mocks.captureHotelDiagnosticLead).not.toHaveBeenCalled();
  });

  it("fails when the analysis can't be re-read", async () => {
    mocks.analyzeHotel.mockRejectedValue(new Error("gone"));
    await expect(requestHotelReview(lead)).resolves.toEqual({
      ok: false,
      error: "analysis_failed",
    });
  });

  it("fails in production only when no channel captured the lead", async () => {
    mocks.captureHotelDiagnosticLead.mockResolvedValue(false);
    vi.stubEnv("NODE_ENV", "production");
    await expect(requestHotelReview(lead)).resolves.toEqual({
      ok: false,
      error: "send_failed",
    });
    vi.stubEnv("NODE_ENV", "development");
    await expect(requestHotelReview(lead)).resolves.toEqual({ ok: true });
  });
});
