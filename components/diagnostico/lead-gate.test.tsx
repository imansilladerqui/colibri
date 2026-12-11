// @vitest-environment jsdom
import "@/tests/setup-dom";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { issue } from "@/tests/fixtures/psi";

const requestFullReport = vi.hoisted(() => vi.fn());
vi.mock("@/app/actions/diagnostico", () => ({ requestFullReport }));

const { LeadGate } = await import("@/components/diagnostico/lead-gate");

const setup = () => {
  const onUnlocked = vi.fn();
  render(
    <LeadGate
      url="https://tunegocio.es/"
      overall={62}
      hiddenIssues={5}
      onUnlocked={onUnlocked}
    />,
  );
  return { onUnlocked };
};

describe("LeadGate", () => {
  beforeEach(() => requestFullReport.mockReset());

  it("tells the visitor how many issues are locked", () => {
    setup();
    expect(
      screen.getByRole("heading", {
        name: "5 problemas más en tu informe completo",
      }),
    ).toBeInTheDocument();
  });

  it("requires consent before calling the server", async () => {
    setup();
    await userEvent.type(screen.getByLabelText("Tu email"), "ana@bar.es");
    await userEvent.click(
      screen.getByRole("button", { name: "Ver informe completo" }),
    );

    expect(screen.getByRole("alert")).toHaveTextContent(/consentimiento/i);
    expect(requestFullReport).not.toHaveBeenCalled();
  });

  it("sends the form and unlocks the full list", async () => {
    const issues = [issue()];
    requestFullReport.mockResolvedValue({ ok: true, issues });
    const { onUnlocked } = setup();

    await userEvent.type(screen.getByLabelText("Tu email"), "ana@bar.es");
    await userEvent.type(screen.getByLabelText("Tu nombre (opcional)"), "Ana");
    await userEvent.click(screen.getByRole("checkbox"));
    await userEvent.click(
      screen.getByRole("button", { name: "Ver informe completo" }),
    );

    expect(requestFullReport).toHaveBeenCalledWith(
      expect.objectContaining({
        url: "https://tunegocio.es/",
        email: "ana@bar.es",
        name: "Ana",
        consent: true,
        company: "",
        formStartedAt: expect.any(Number),
      }),
    );
    expect(onUnlocked).toHaveBeenCalledWith(issues);
  });

  it("shows the server's error in plain Spanish", async () => {
    requestFullReport.mockResolvedValue({ ok: false, error: "send_failed" });
    const { onUnlocked } = setup();

    await userEvent.type(screen.getByLabelText("Tu email"), "ana@bar.es");
    await userEvent.click(screen.getByRole("checkbox"));
    await userEvent.click(
      screen.getByRole("button", { name: "Ver informe completo" }),
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      /no hemos podido enviar el email/i,
    );
    expect(onUnlocked).not.toHaveBeenCalled();
  });

  it("keeps the honeypot out of reach of people and screen readers", () => {
    setup();
    const honeypot = document.getElementById("lead-company")!;
    expect(honeypot).toHaveAttribute("tabindex", "-1");
    expect(honeypot.closest("[aria-hidden]")).not.toBeNull();
  });
});
