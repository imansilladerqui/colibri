import { beforeEach, describe, expect, it, vi } from "vitest";
import { COMISIONES_DEFAULTS } from "@/lib/calculadora/comisiones";

const mocks = vi.hoisted(() => ({
  captureCalculadoraLead: vi.fn(),
  verifyTurnstileToken: vi.fn(),
}));

vi.mock("@/lib/calculadora/lead", () => ({
  captureCalculadoraLead: mocks.captureCalculadoraLead,
}));
vi.mock("@/lib/turnstile", () => ({
  verifyTurnstileToken: mocks.verifyTurnstileToken,
}));

const { requestCalculoReal } = await import("@/app/actions/calculadora");

const valid = {
  hotel: "  Hotel Eixample ",
  email: "Ana@Hotel.com",
  consent: true,
  portal: "expedia",
  input: COMISIONES_DEFAULTS,
  formStartedAt: 0,
};

beforeEach(() => {
  for (const fn of Object.values(mocks)) fn.mockReset();
  mocks.verifyTurnstileToken.mockResolvedValue(true);
  mocks.captureCalculadoraLead.mockResolvedValue(true);
});

describe("requestCalculoReal", () => {
  it("captures a valid lead with server-side figures", async () => {
    await expect(requestCalculoReal(valid)).resolves.toEqual({ ok: true });
    const lead = mocks.captureCalculadoraLead.mock.calls[0][0];
    expect(lead).toMatchObject({
      hotel: "Hotel Eixample",
      email: "ana@hotel.com",
      portal: "expedia",
    });
    expect(lead.result.comisionesAnuales).toBeCloseTo(75_949.2, 1);
  });

  it("falls back to Booking for an unknown portal", async () => {
    await requestCalculoReal({ ...valid, portal: "nope" });
    expect(mocks.captureCalculadoraLead.mock.calls[0][0].portal).toBe(
      "booking",
    );
  });

  it("rejects a missing hotel or a bad email", async () => {
    await expect(requestCalculoReal({ ...valid, hotel: " " })).resolves.toEqual(
      { ok: false, error: "invalid" },
    );
    await expect(
      requestCalculoReal({ ...valid, email: "nope" }),
    ).resolves.toEqual({ ok: false, error: "invalid" });
    expect(mocks.captureCalculadoraLead).not.toHaveBeenCalled();
  });

  it("requires consent", async () => {
    await expect(
      requestCalculoReal({ ...valid, consent: false }),
    ).resolves.toEqual({ ok: false, error: "consent" });
  });

  it("pretends success to bots and sends nothing", async () => {
    await expect(
      requestCalculoReal({ ...valid, company: "spam" }),
    ).resolves.toEqual({ ok: true });
    expect(mocks.captureCalculadoraLead).not.toHaveBeenCalled();
  });

  it("blocks forms sent too fast", async () => {
    await expect(
      requestCalculoReal({ ...valid, formStartedAt: Date.now() }),
    ).resolves.toEqual({ ok: false, error: "blocked" });
  });

  it("rejects a failed bot check", async () => {
    mocks.verifyTurnstileToken.mockResolvedValue(false);
    await expect(requestCalculoReal(valid)).resolves.toEqual({
      ok: false,
      error: "captcha_failed",
    });
  });

  it("fails in production when no channel captured the lead", async () => {
    vi.stubEnv("NODE_ENV", "production");
    mocks.captureCalculadoraLead.mockResolvedValue(false);
    await expect(requestCalculoReal(valid)).resolves.toEqual({
      ok: false,
      error: "send_failed",
    });
  });

  it("lets the flow finish in development without channels", async () => {
    vi.stubEnv("NODE_ENV", "development");
    mocks.captureCalculadoraLead.mockResolvedValue(false);
    await expect(requestCalculoReal(valid)).resolves.toEqual({ ok: true });
  });
});
