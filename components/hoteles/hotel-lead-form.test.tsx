// @vitest-environment jsdom
import "@/tests/setup-dom";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { HotelLeadForm } from "./hotel-lead-form";

const copy = {
  heading: "Título",
  text: "Texto",
  submit: "Enviar",
  success: "Recibido",
  consent: "Acepto",
};

const setup = () => {
  const send = vi.fn().mockResolvedValue({ ok: true });
  render(<HotelLeadForm copy={copy} send={send} />);
  return {
    send,
    hotel: screen.getByLabelText("Nombre del hotel"),
    email: screen.getByLabelText("Tu email"),
    submit: () =>
      userEvent.click(screen.getByRole("button", { name: "Enviar" })),
  };
};

describe("HotelLeadForm", () => {
  it("marks only the missing hotel and moves the focus there", async () => {
    const { send, hotel, email, submit } = setup();
    await userEvent.type(email, "ana@hotel.com");
    await submit();
    expect(hotel).toHaveFocus();
    expect(hotel).toBeInvalid();
    expect(hotel).toHaveAccessibleDescription("Escribe el nombre del hotel.");
    expect(email).toBeValid();
    expect(send).not.toHaveBeenCalled();
  });

  it("marks only the wrong email", async () => {
    const { hotel, email, submit } = setup();
    await userEvent.type(hotel, "Hotel Eixample");
    await userEvent.type(email, "ana@hotel");
    await submit();
    expect(email).toHaveFocus();
    expect(email).toHaveAccessibleDescription(/no parece válido/);
    expect(hotel).toBeValid();
  });

  it("asks for consent, then sends", async () => {
    const { send, hotel, email, submit } = setup();
    await userEvent.type(hotel, "Hotel Eixample");
    await userEvent.type(email, "ana@hotel.com");
    await submit();
    const consent = screen.getByRole("checkbox");
    expect(consent).toHaveFocus();
    expect(consent).toHaveAccessibleDescription(/consentimiento/);
    await userEvent.click(consent);
    await submit();
    expect(send).toHaveBeenCalledOnce();
    expect(await screen.findByRole("status")).toHaveTextContent("Recibido");
  });
});
