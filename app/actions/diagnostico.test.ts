import { beforeEach, describe, expect, it, vi } from "vitest";
import { report } from "@/tests/fixtures/psi";
import { PsiError } from "@/lib/diagnostico/psi";

const mocks = vi.hoisted(() => ({
  analyzeUrl: vi.fn(),
  sendLeadEmails: vi.fn(),
  notifyLeadOnTelegram: vi.fn(),
  saveLeadToBrevo: vi.fn(),
  verifyTurnstileToken: vi.fn(),
}));

vi.mock("@/lib/diagnostico/psi", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/diagnostico/psi")>()),
  analyzeUrl: mocks.analyzeUrl,
}));
vi.mock("@/lib/diagnostico/email", () => ({
  sendLeadEmails: mocks.sendLeadEmails,
}));
vi.mock("@/lib/diagnostico/telegram", () => ({
  notifyLeadOnTelegram: mocks.notifyLeadOnTelegram,
}));
vi.mock("@/lib/diagnostico/brevo", () => ({
  saveLeadToBrevo: mocks.saveLeadToBrevo,
}));
vi.mock("@/lib/diagnostico/antispam", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/diagnostico/antispam")>()),
  verifyTurnstileToken: mocks.verifyTurnstileToken,
}));

const { analyzeSite, requestFullReport } =
  await import("@/app/actions/diagnostico");

beforeEach(() => {
  for (const fn of Object.values(mocks)) fn.mockReset();
  mocks.verifyTurnstileToken.mockResolvedValue(true);
  mocks.analyzeUrl.mockResolvedValue(report());
  mocks.sendLeadEmails.mockResolvedValue({ ok: true });
  mocks.notifyLeadOnTelegram.mockResolvedValue(false);
  mocks.saveLeadToBrevo.mockResolvedValue(false);
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("analyzeSite", () => {
  it("rejects an invalid URL before doing anything", async () => {
    await expect(analyzeSite({ url: "localhost" })).resolves.toEqual({
      ok: false,
      error: "invalid_url",
    });
    expect(mocks.verifyTurnstileToken).not.toHaveBeenCalled();
    expect(mocks.analyzeUrl).not.toHaveBeenCalled();
  });

  it("rejects a failed bot check", async () => {
    mocks.verifyTurnstileToken.mockResolvedValue(false);
    await expect(
      analyzeSite({ url: "tunegocio.es", turnstileToken: "x" }),
    ).resolves.toEqual({
      ok: false,
      error: "captcha_failed",
    });
    expect(mocks.analyzeUrl).not.toHaveBeenCalled();
  });

  it("analyzes the normalized URL and returns only a preview (top 3 issues)", async () => {
    const result = await analyzeSite({ url: "TuNegocio.es" });
    expect(mocks.analyzeUrl).toHaveBeenCalledWith("https://tunegocio.es/");
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.report.topIssues).toHaveLength(3);
    expect(result.report.hiddenIssues).toBe(1);
    expect(result.report).not.toHaveProperty("issues");
  });

  it("reports zero hidden issues when there are three or fewer", async () => {
    mocks.analyzeUrl.mockResolvedValue(
      report({ issues: report().issues.slice(0, 2) }),
    );
    const result = await analyzeSite({ url: "tunegocio.es" });
    expect(result.ok && result.report.hiddenIssues).toBe(0);
  });

  it.each(["unreachable", "quota", "not_configured", "failed"] as const)(
    "passes PageSpeed '%s' errors through",
    async (kind) => {
      mocks.analyzeUrl.mockRejectedValue(new PsiError(kind));
      await expect(analyzeSite({ url: "tunegocio.es" })).resolves.toEqual({
        ok: false,
        error: kind,
      });
    },
  );

  it("maps unexpected errors to 'failed'", async () => {
    mocks.analyzeUrl.mockRejectedValue(new TypeError("boom"));
    await expect(analyzeSite({ url: "tunegocio.es" })).resolves.toEqual({
      ok: false,
      error: "failed",
    });
  });
});

describe("requestFullReport", () => {
  const valid = {
    url: "tunegocio.es",
    email: "  Ana@Bar.es ",
    name: " Ana ",
    consent: true,
    company: "",
    formStartedAt: Date.now() - 10_000,
  };

  it("unlocks every issue and notifies all channels with the cleaned-up data", async () => {
    const result = await requestFullReport(valid);
    expect(result).toEqual({ ok: true, issues: report().issues });

    const expected = { report: report(), email: "ana@bar.es", name: "Ana" };
    expect(mocks.sendLeadEmails).toHaveBeenCalledWith(expected);
    expect(mocks.notifyLeadOnTelegram).toHaveBeenCalledWith(expected);
    expect(mocks.saveLeadToBrevo).toHaveBeenCalledWith(expected);
  });

  it("re-reads the analysis on the server instead of trusting the client", async () => {
    await requestFullReport(valid);
    expect(mocks.analyzeUrl).toHaveBeenCalledWith("https://tunegocio.es/");
  });

  it.each([
    ["bad email", { email: "nope" }],
    ["empty email", { email: "" }],
    ["too long email", { email: `${"a".repeat(250)}@b.es` }],
    ["bad url", { url: "localhost" }],
  ])("rejects %s", async (_label, patch) => {
    await expect(requestFullReport({ ...valid, ...patch })).resolves.toEqual({
      ok: false,
      error: "invalid",
    });
    expect(mocks.sendLeadEmails).not.toHaveBeenCalled();
  });

  it("requires consent", async () => {
    await expect(
      requestFullReport({ ...valid, consent: false }),
    ).resolves.toEqual({
      ok: false,
      error: "consent",
    });
  });

  it("silently drops bots that fill the honeypot", async () => {
    await expect(
      requestFullReport({ ...valid, company: "Bot Inc" }),
    ).resolves.toEqual({
      ok: true,
      issues: [],
    });
    expect(mocks.analyzeUrl).not.toHaveBeenCalled();
    expect(mocks.sendLeadEmails).not.toHaveBeenCalled();
  });

  it("blocks submissions that are too fast", async () => {
    await expect(
      requestFullReport({ ...valid, formStartedAt: Date.now() }),
    ).resolves.toEqual({ ok: false, error: "blocked" });
  });

  it("rejects a failed bot check", async () => {
    mocks.verifyTurnstileToken.mockResolvedValue(false);
    await expect(requestFullReport(valid)).resolves.toEqual({
      ok: false,
      error: "captcha_failed",
    });
  });

  it("fails if the analysis can no longer be produced", async () => {
    mocks.analyzeUrl.mockRejectedValue(new PsiError("quota"));
    await expect(requestFullReport(valid)).resolves.toEqual({
      ok: false,
      error: "analysis_failed",
    });
  });

  describe("when the emails fail", () => {
    beforeEach(() => {
      mocks.sendLeadEmails.mockResolvedValue({
        ok: false,
        error: "send_failed",
      });
    });

    it("errors if the lead was not captured anywhere else", async () => {
      await expect(requestFullReport(valid)).resolves.toEqual({
        ok: false,
        error: "send_failed",
      });
    });

    it("still unlocks the report if Telegram got the lead", async () => {
      mocks.notifyLeadOnTelegram.mockResolvedValue(true);
      await expect(requestFullReport(valid)).resolves.toMatchObject({
        ok: true,
      });
    });

    it("still unlocks the report if Brevo stored the lead", async () => {
      mocks.saveLeadToBrevo.mockResolvedValue(true);
      await expect(requestFullReport(valid)).resolves.toMatchObject({
        ok: true,
      });
    });
  });

  describe("without Resend configured", () => {
    beforeEach(() => {
      mocks.sendLeadEmails.mockResolvedValue({
        ok: false,
        error: "not_configured",
      });
    });

    it("unlocks the report in development so the flow can be tested", async () => {
      vi.stubEnv("NODE_ENV", "development");
      await expect(requestFullReport(valid)).resolves.toMatchObject({
        ok: true,
      });
    });

    it("errors in production", async () => {
      vi.stubEnv("NODE_ENV", "production");
      await expect(requestFullReport(valid)).resolves.toEqual({
        ok: false,
        error: "not_configured",
      });
    });
  });
});
