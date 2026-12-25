import { beforeEach, describe, expect, it, vi } from "vitest";
import { DIAGNOSTICO_HOTEL } from "@/lib/constants";
import type { HotelCheck } from "./checks";

const mocks = vi.hoisted(() => ({
  sendTelegramMessage: vi.fn(),
  saveContactToBrevo: vi.fn(),
  emailStudioInbox: vi.fn(),
}));

vi.mock("@/lib/diagnostico/telegram", () => ({
  sendTelegramMessage: mocks.sendTelegramMessage,
}));
vi.mock("@/lib/diagnostico/brevo", () => ({
  saveContactToBrevo: mocks.saveContactToBrevo,
}));
vi.mock("@/lib/hoteles/notify", () => ({
  emailStudioInbox: mocks.emailStudioInbox,
}));

const { captureHotelDiagnosticLead, checkLine, hotelTelegramMessage } =
  await import("./lead");

const lead = {
  hotel: "Hotel <A>",
  email: "ana@hotel.com",
  name: "Ana",
  phone: "600",
  report: {
    url: "https://hotel.com/",
    finalUrl: "https://hotel.com/",
    host: "hotel.com",
    analyzedAt: "2026-12-21T10:00:00.000Z",
    score: 40,
    rating: "poor" as const,
    checks: [
      { id: "motor" as const, status: "bad" as const, detail: "Booking" },
      { id: "movil" as const, status: "unknown" as const },
    ],
  },
};

beforeEach(() => {
  for (const fn of Object.values(mocks)) fn.mockReset();
  mocks.sendTelegramMessage.mockResolvedValue(false);
  mocks.saveContactToBrevo.mockResolvedValue(false);
  mocks.emailStudioInbox.mockResolvedValue(false);
});

describe("hotel lead messages", () => {
  it("describes each check with its status", () => {
    expect(checkLine(lead.report.checks[0])).toBe(
      "🔴 Motor de reservas propio: Tu botón de reservar lleva a Booking: cada reserva desde tu propia web paga comisión.",
    );
    expect(checkLine(lead.report.checks[1])).toMatch(/^⚪️ Velocidad/);
  });

  it("builds an escaped Telegram message with contact and score", () => {
    const text = hotelTelegramMessage(lead);
    expect(text).toContain("Hotel &lt;A&gt;");
    expect(text).toContain("ana@hotel.com · Ana");
    expect(text).toContain("📞 600");
    expect(text).toContain("40/100");
  });
});

describe("captureHotelDiagnosticLead", () => {
  it("is captured if any channel works, with Brevo attributes", async () => {
    mocks.emailStudioInbox.mockResolvedValue(true);
    await expect(captureHotelDiagnosticLead(lead)).resolves.toBe(true);
    expect(mocks.saveContactToBrevo).toHaveBeenCalledWith(
      expect.objectContaining({
        core: { NOMBRE: "Ana", WEB: "https://hotel.com/" },
        optional: { HOTEL: "Hotel <A>", NOTA_RESERVAS_DIRECTAS: 40 },
      }),
    );
  });

  it("is not captured when every channel fails", async () => {
    await expect(captureHotelDiagnosticLead(lead)).resolves.toBe(false);
  });

  it("leaves out the name and phone when they are not given", async () => {
    mocks.emailStudioInbox.mockResolvedValue(true);
    await captureHotelDiagnosticLead({
      ...lead,
      name: undefined,
      phone: undefined,
    });
    const { text } = mocks.emailStudioInbox.mock.calls[0][0];
    expect(text).toContain("Hotel: Hotel <A>");
    expect(text).not.toMatch(/Nombre|Teléfono|undefined/);
    expect(mocks.sendTelegramMessage.mock.calls[0][0]).not.toMatch(
      /📞|undefined/,
    );
    expect(mocks.saveContactToBrevo.mock.calls[0][0].core).toEqual({
      WEB: "https://hotel.com/",
    });
  });

  it.each(Object.keys(DIAGNOSTICO_HOTEL.checks) as HotelCheck["id"][])(
    "has a finished sentence for every result of %s",
    (id) => {
      const lines = (["ok", "warn", "bad", "unknown"] as const).map((status) =>
        checkLine({ id, status, detail: "Booking" }),
      );
      expect(new Set(lines).size).toBe(4);
      lines.forEach((line) => {
        expect(line).toMatch(/\.$/);
        expect(line).not.toContain("undefined");
      });
    },
  );
});
