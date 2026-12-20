// @vitest-environment jsdom
import "@/tests/setup-dom";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const sendContactEmail = vi.hoisted(() => vi.fn());
vi.mock("@/app/actions/contact", () => ({ sendContactEmail }));

const { ContactSentence } =
  await import("@/components/plumas/contact-sentence");

const fill = async () => {
  await userEvent.type(screen.getByLabelText("Nombre"), "Ana");
  await userEvent.type(screen.getByLabelText("Email"), "ana@bar.es");
  await userEvent.type(screen.getByLabelText("Mensaje"), "Una app");
};

describe("ContactSentence", () => {
  beforeEach(() => sendContactEmail.mockReset());

  it("asks for the name before calling the server", async () => {
    render(<ContactSentence />);
    await userEvent.click(
      screen.getByRole("button", { name: "Enviar mensaje" }),
    );
    expect(await screen.findByRole("status")).toHaveTextContent(
      "Introduce tu nombre",
    );
    expect(sendContactEmail).not.toHaveBeenCalled();
  });

  it("sends the sentence and thanks the visitor", async () => {
    sendContactEmail.mockResolvedValue({ success: true });
    render(<ContactSentence />);
    await fill();
    await userEvent.click(
      screen.getByRole("button", { name: "Enviar mensaje" }),
    );
    expect(sendContactEmail).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "Ana",
        email: "ana@bar.es",
        message: "Una app",
      }),
    );
    expect(await screen.findByRole("status")).toHaveTextContent(
      "Mensaje enviado",
    );
  });

  it("shows the server error", async () => {
    sendContactEmail.mockResolvedValue({
      success: false,
      error: "send_failed",
    });
    render(<ContactSentence />);
    await fill();
    await userEvent.click(
      screen.getByRole("button", { name: "Enviar mensaje" }),
    );
    expect(await screen.findByRole("status")).toHaveTextContent(
      "No se pudo enviar el mensaje",
    );
  });
});
