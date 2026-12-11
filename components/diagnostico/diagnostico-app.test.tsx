// @vitest-environment jsdom
import "@/tests/setup-dom";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { preview } from "@/tests/fixtures/psi";

const actions = vi.hoisted(() => ({
  analyzeSite: vi.fn(),
  requestFullReport: vi.fn(),
}));
vi.mock("@/app/actions/diagnostico", () => actions);

const { DiagnosticoApp } =
  await import("@/components/diagnostico/diagnostico-app");

describe("DiagnosticoApp (full flow)", () => {
  beforeEach(() => {
    actions.analyzeSite.mockReset();
    actions.requestFullReport.mockReset();
    // jsdom does not implement scrolling.
    Element.prototype.scrollIntoView = vi.fn();
  });

  it("goes from URL → progress → results", async () => {
    let resolve!: (v: unknown) => void;
    actions.analyzeSite.mockReturnValue(new Promise((r) => (resolve = r)));
    render(<DiagnosticoApp />);

    await userEvent.type(
      screen.getByLabelText(/dirección de tu web/i),
      "www.tunegocio.es{Enter}",
    );

    expect(actions.analyzeSite).toHaveBeenCalledWith({
      url: "www.tunegocio.es",
      turnstileToken: undefined,
    });
    expect(screen.getByText("Analizando tunegocio.es")).toBeInTheDocument();

    await act(async () => resolve({ ok: true, report: preview() }));

    expect(
      screen.getByRole("heading", { name: "example.com" }),
    ).toBeInTheDocument();
  });

  it("returns to the form with a friendly message on error", async () => {
    actions.analyzeSite.mockResolvedValue({ ok: false, error: "unreachable" });
    render(<DiagnosticoApp initialUrl="tunegocio.es" />);

    await userEvent.click(
      screen.getByRole("button", { name: /analizar mi web/i }),
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      /no hemos podido abrir esa web/i,
    );
    // The URL is kept so the visitor can fix it.
    expect(screen.getByLabelText(/dirección de tu web/i)).toHaveValue(
      "tunegocio.es",
    );
  });

  it("unlocks the full report and can start over", async () => {
    actions.analyzeSite.mockResolvedValue({ ok: true, report: preview() });
    actions.requestFullReport.mockResolvedValue({
      ok: true,
      issues: preview().topIssues,
    });
    render(<DiagnosticoApp initialUrl="tunegocio.es" />);

    await userEvent.click(
      screen.getByRole("button", { name: /analizar mi web/i }),
    );
    await userEvent.type(
      await screen.findByLabelText("Tu email"),
      "ana@bar.es",
    );
    await userEvent.click(screen.getByRole("checkbox"));
    await userEvent.click(
      screen.getByRole("button", { name: "Ver informe completo" }),
    );

    expect(await screen.findByRole("status")).toHaveTextContent(
      /te hemos enviado/i,
    );

    await userEvent.click(
      screen.getByRole("button", { name: /analizar otra web/i }),
    );
    expect(screen.getByLabelText(/dirección de tu web/i)).toBeInTheDocument();
  });
});
