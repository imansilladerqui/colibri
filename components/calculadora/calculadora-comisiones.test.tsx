// @vitest-environment jsdom
import "@/tests/setup-dom";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ requestCalculoReal: vi.fn() }));

vi.mock("@/lib/analytics/gtm", () => ({
  trackCalculatorStart: vi.fn(),
  trackCalculatorResult: vi.fn(),
  trackCalculatorLeadStart: vi.fn(),
  trackCalculatorLeadSuccess: vi.fn(),
  trackCalculatorLeadError: vi.fn(),
}));
vi.mock("@/app/actions/calculadora", () => ({
  requestCalculoReal: mocks.requestCalculoReal,
}));

import * as gtm from "@/lib/analytics/gtm";
import { CalculadoraComisiones } from "./calculadora-comisiones";

const text = (id: string) =>
  screen.getByTestId(id).textContent?.replace(/\s/g, " ");

beforeEach(() => {
  mocks.requestCalculoReal.mockReset();
});

describe("CalculadoraComisiones", () => {
  it("shows the reference hotel on Booking by default", () => {
    render(<CalculadoraComisiones />);
    expect(text("calc-yearly")).toBe("75.949 €");
    expect(
      screen.getByText(/unas 447 noches al año solo para pagar a booking/i),
    ).toBeInTheDocument();
    expect(text("calc-saving")).toBe("8.935 €");
    expect(screen.getByRole("button", { name: "Booking" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("recalculates and tracks the first change", async () => {
    render(<CalculadoraComisiones />);
    const rooms = screen.getByLabelText(/habitaciones/i);
    await userEvent.clear(rooms);
    await userEvent.type(rooms, "30");
    expect(text("calc-yearly")).toBe("151.898 €");
    expect(gtm.trackCalculatorStart).toHaveBeenCalledTimes(1);
  });

  it("switches portal: commission, labels and results follow", async () => {
    render(<CalculadoraComisiones />);
    await userEvent.click(screen.getByRole("button", { name: "Expedia" }));
    expect(screen.getByLabelText(/comisión media del portal/i)).toHaveValue(18);
    expect(text("calc-yearly")).toBe("80.417 €");
    expect(screen.getByText(/solo para pagar a expedia/i)).toBeInTheDocument();

    await userEvent.click(
      screen.getByRole("button", { name: "Varios portales" }),
    );
    expect(
      screen.getByText(/solo para pagar a los portales/i),
    ).toBeInTheDocument();
  });

  it("updates the saving with the slider", () => {
    render(<CalculadoraComisiones />);
    fireEvent.change(screen.getByLabelText(/puntos que pasarías/i), {
      target: { value: "20" },
    });
    expect(text("calc-saving")).toBe("17.870 €");
  });
});

describe("CalculadoraLeadForm", () => {
  const fill = async () => {
    await userEvent.type(screen.getByLabelText(/nombre del hotel/i), "Hotel A");
    await userEvent.type(screen.getByLabelText(/tu email/i), "a@hotel.com");
  };

  it("asks for consent before sending", async () => {
    render(<CalculadoraComisiones />);
    await fill();
    await userEvent.click(
      screen.getByRole("button", { name: /pedir mi cálculo real/i }),
    );
    expect(screen.getByRole("alert")).toHaveTextContent(/consentimiento/i);
    expect(mocks.requestCalculoReal).not.toHaveBeenCalled();
  });

  it("sends the lead with the current figures and thanks the visitor", async () => {
    mocks.requestCalculoReal.mockResolvedValue({ ok: true });
    render(<CalculadoraComisiones />);
    await userEvent.click(screen.getByRole("button", { name: "Airbnb" }));
    await fill();
    await userEvent.click(screen.getByRole("checkbox"));
    await userEvent.click(
      screen.getByRole("button", { name: /pedir mi cálculo real/i }),
    );

    expect(mocks.requestCalculoReal).toHaveBeenCalledWith(
      expect.objectContaining({
        hotel: "Hotel A",
        email: "a@hotel.com",
        consent: true,
        portal: "airbnb",
        input: expect.objectContaining({ habitaciones: 15, comision: 15.5 }),
      }),
    );
    expect(await screen.findByRole("status")).toHaveTextContent(/recibido/i);
    expect(gtm.trackCalculatorLeadSuccess).toHaveBeenCalled();
  });

  it("shows the server error", async () => {
    mocks.requestCalculoReal.mockResolvedValue({
      ok: false,
      error: "send_failed",
    });
    render(<CalculadoraComisiones />);
    await fill();
    await userEvent.click(screen.getByRole("checkbox"));
    await userEvent.click(
      screen.getByRole("button", { name: /pedir mi cálculo real/i }),
    );
    expect(await screen.findByRole("alert")).toHaveTextContent(
      /no hemos podido enviar/i,
    );
    expect(gtm.trackCalculatorLeadError).toHaveBeenCalledWith("send_failed");
  });

  it("warns about out-of-range values and snaps them on blur", async () => {
    render(<CalculadoraComisiones />);
    const occupancy = screen.getByLabelText(/ocupación anual/i);
    await userEvent.clear(occupancy);
    await userEvent.type(occupancy, "150");

    expect(occupancy).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByText(/entre 0 y 100 %/i)).toBeInTheDocument();

    await userEvent.tab();
    expect(occupancy).toHaveValue(100);
    expect(screen.queryByText(/entre 0 y 100 %/i)).not.toBeInTheDocument();
  });

  it("checks the email before anything else", async () => {
    render(<CalculadoraComisiones />);
    await userEvent.type(screen.getByLabelText(/nombre del hotel/i), "Hotel A");
    await userEvent.type(screen.getByLabelText(/tu email/i), "no-es-un-email");
    await userEvent.click(screen.getByRole("checkbox"));
    await userEvent.click(
      screen.getByRole("button", { name: /cálculo real/i }),
    );

    expect(screen.getByRole("alert")).toHaveTextContent(/email/i);
    expect(mocks.requestCalculoReal).not.toHaveBeenCalled();
  });
});
