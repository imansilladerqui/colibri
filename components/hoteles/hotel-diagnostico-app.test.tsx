// @vitest-environment jsdom
import "@/tests/setup-dom";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  analyzeHotelSite: vi.fn(),
  requestHotelReview: vi.fn(),
}));

vi.mock("@/app/actions/hotel-diagnostico", () => mocks);
vi.mock("@/lib/analytics/gtm", () => ({
  trackHotelDiagnosticStart: vi.fn(),
  trackHotelDiagnosticComplete: vi.fn(),
  trackHotelDiagnosticError: vi.fn(),
  trackHotelLeadStart: vi.fn(),
  trackHotelLeadSuccess: vi.fn(),
  trackHotelLeadError: vi.fn(),
}));

import * as gtm from "@/lib/analytics/gtm";
import { HotelDiagnosticoApp } from "./hotel-diagnostico-app";

const report = {
  url: "https://hotel.com/",
  finalUrl: "https://hotel.com/",
  host: "hotel.com",
  analyzedAt: "2026-12-21T10:00:00.000Z",
  score: 45,
  rating: "poor",
  checks: [
    { id: "motor", status: "bad", detail: "Booking" },
    { id: "movil", status: "ok", detail: "92" },
  ],
};

beforeEach(() => {
  Element.prototype.scrollIntoView = vi.fn();
  mocks.analyzeHotelSite.mockReset();
  mocks.requestHotelReview.mockReset();
});

const analyze = async () => {
  await userEvent.type(screen.getByLabelText(/web de tu hotel/i), "hotel.com");
  await userEvent.click(
    screen.getByRole("button", { name: /analizar mi hotel/i }),
  );
};

describe("HotelDiagnosticoApp", () => {
  it("shows the score and every check after analyzing", async () => {
    mocks.analyzeHotelSite.mockResolvedValue({ ok: true, report });
    render(<HotelDiagnosticoApp />);
    await analyze();

    expect(await screen.findByText("45")).toBeInTheDocument();
    expect(
      screen.getByText(/manda tus huéspedes a los portales/i),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/tu botón de reservar lleva a booking/i),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/va rápida en el móvil \(92\/100\)/i),
    ).toBeInTheDocument();
    expect(gtm.trackHotelDiagnosticComplete).toHaveBeenCalledWith(
      expect.objectContaining({ host: "hotel.com", score: 45 }),
    );
    expect(
      screen.getByLabelText("1 puntos faltan, 0 son mejorables y 1 están bien"),
    ).toBeInTheDocument();
    const [problems, fine] = screen
      .getAllByRole("heading", { level: 2 })
      .slice(1);
    expect(problems).toHaveTextContent(/te está costando reservas/i);
    expect(fine).toHaveTextContent(/ya haces bien/i);
    expect(
      screen.queryByRole("link", { name: /calcula cuánto pagas/i }),
    ).not.toBeInTheDocument();
  });

  it("shows the error and keeps the form", async () => {
    mocks.analyzeHotelSite.mockResolvedValue({
      ok: false,
      error: "unreachable",
    });
    render(<HotelDiagnosticoApp />);
    await analyze();
    expect(await screen.findByRole("alert")).toHaveTextContent(
      /no hemos podido abrir esa web/i,
    );
  });

  it("sends the lead with the analyzed URL", async () => {
    mocks.analyzeHotelSite.mockResolvedValue({ ok: true, report });
    mocks.requestHotelReview.mockResolvedValue({ ok: true });
    render(<HotelDiagnosticoApp />);
    await analyze();

    await userEvent.type(
      await screen.findByLabelText(/nombre del hotel/i),
      "Hotel A",
    );
    await userEvent.type(screen.getByLabelText(/tu email/i), "a@hotel.com");
    await userEvent.click(screen.getByRole("checkbox"));
    await userEvent.click(
      screen.getByRole("button", { name: /quiero el informe completo/i }),
    );

    expect(mocks.requestHotelReview).toHaveBeenCalledWith(
      expect.objectContaining({
        url: "https://hotel.com/",
        hotel: "Hotel A",
        email: "a@hotel.com",
      }),
    );
    expect(await screen.findByRole("status")).toHaveTextContent(/recibido/i);
    expect(gtm.trackHotelLeadSuccess).toHaveBeenCalledWith(45);
  });
});
