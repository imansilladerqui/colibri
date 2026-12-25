import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  COMISIONES_DEFAULTS,
  calcularComisiones,
} from "@/lib/calculadora/comisiones";

const mocks = vi.hoisted(() => ({
  sendTelegramMessage: vi.fn(),
  saveContactToBrevo: vi.fn(),
  send: vi.fn(),
}));

vi.mock("@/lib/diagnostico/telegram", () => ({
  sendTelegramMessage: mocks.sendTelegramMessage,
}));
vi.mock("@/lib/diagnostico/brevo", () => ({
  saveContactToBrevo: mocks.saveContactToBrevo,
}));
vi.mock("resend", () => ({
  Resend: class {
    emails = { send: mocks.send };
  },
}));

const { calculadoraTelegramMessage, captureCalculadoraLead } =
  await import("@/lib/calculadora/lead");

const lead = {
  hotel: "Hotel <Eixample>",
  email: "ana@hotel.com",
  name: "Ana",
  phone: "600000000",
  portal: "expedia",
  input: COMISIONES_DEFAULTS,
  result: calcularComisiones(COMISIONES_DEFAULTS),
};

beforeEach(() => {
  for (const fn of Object.values(mocks)) fn.mockReset();
  mocks.sendTelegramMessage.mockResolvedValue(false);
  mocks.saveContactToBrevo.mockResolvedValue(false);
  mocks.send.mockResolvedValue({ error: null });
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("calculadoraTelegramMessage", () => {
  it("includes the hotel, contact and figures, escaped", () => {
    const text = calculadoraTelegramMessage(lead);
    expect(text).toContain("Hotel &lt;Eixample&gt;");
    expect(text).toContain("ana@hotel.com · Ana");
    expect(text).toContain("600000000");
    expect(text).toContain("por Expedia");
    expect(text).toMatch(/75\.949\s€/);
  });
});

describe("captureCalculadoraLead", () => {
  it("is captured when only Telegram works", async () => {
    mocks.sendTelegramMessage.mockResolvedValue(true);
    await expect(captureCalculadoraLead(lead)).resolves.toBe(true);
    expect(mocks.saveContactToBrevo).toHaveBeenCalledWith(
      expect.objectContaining({
        email: "ana@hotel.com",
        core: { NOMBRE: "Ana" },
        optional: { HOTEL: "Hotel <Eixample>", COMISIONES_ANUALES: 75_949 },
      }),
    );
  });

  it("emails the studio inbox when Resend is configured", async () => {
    vi.stubEnv("RESEND_API_KEY", "re_x");
    vi.stubEnv("CONTACT_FROM_EMAIL", "web@estudiocolibri.es");
    vi.stubEnv("LEADS_INBOX_EMAIL", "leads@estudiocolibri.es");
    await expect(captureCalculadoraLead(lead)).resolves.toBe(true);
    expect(mocks.send).toHaveBeenCalledWith(
      expect.objectContaining({
        to: "leads@estudiocolibri.es",
        replyTo: "ana@hotel.com",
      }),
    );
  });

  it("is not captured when every channel fails", async () => {
    vi.stubEnv("RESEND_API_KEY", "re_x");
    vi.stubEnv("CONTACT_FROM_EMAIL", "web@estudiocolibri.es");
    vi.stubEnv("LEADS_INBOX_EMAIL", "leads@estudiocolibri.es");
    mocks.send.mockResolvedValue({ error: { message: "boom" } });
    await expect(captureCalculadoraLead(lead)).resolves.toBe(false);
  });

  it("skips the email when Resend is not configured", async () => {
    vi.stubEnv("RESEND_API_KEY", "");
    await expect(captureCalculadoraLead(lead)).resolves.toBe(false);
    expect(mocks.send).not.toHaveBeenCalled();
  });

  it("leaves out the name and phone when they are not given", async () => {
    vi.stubEnv("RESEND_API_KEY", "test-key");
    vi.stubEnv("CONTACT_FROM_EMAIL", "web@example.com");
    vi.stubEnv("LEADS_INBOX_EMAIL", "studio@example.com");
    mocks.send.mockResolvedValue({ error: null });
    await captureCalculadoraLead({
      ...lead,
      name: undefined,
      phone: undefined,
    });
    expect(mocks.send.mock.calls[0][0].text).not.toMatch(
      /Nombre|Teléfono|undefined/,
    );
    expect(mocks.sendTelegramMessage.mock.calls[0][0]).not.toMatch(
      /📞|undefined/,
    );
    expect(mocks.saveContactToBrevo.mock.calls[0][0].core).toEqual({});
  });
});
