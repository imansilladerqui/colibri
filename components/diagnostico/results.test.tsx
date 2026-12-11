// @vitest-environment jsdom
import "@/tests/setup-dom";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { issue, preview } from "@/tests/fixtures/psi";

vi.mock("@/app/actions/diagnostico", () => ({ requestFullReport: vi.fn() }));

const { Results } = await import("@/components/diagnostico/results");

const renderResults = (props: Partial<Parameters<typeof Results>[0]> = {}) => {
  const handlers = { onUnlocked: vi.fn(), onReset: vi.fn() };
  render(
    <Results
      report={preview()}
      unlockedIssues={null}
      {...handlers}
      {...props}
    />,
  );
  return handlers;
};

describe("Results", () => {
  it("shows the host, overall score and verdict", () => {
    renderResults();
    expect(
      screen.getByRole("heading", { name: "example.com" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("img", { name: "Nota global: 62 de 100" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/está dejando escapar clientes/i),
    ).toBeInTheDocument();
  });

  it("shows every area, including the ones without data", () => {
    renderResults();
    const areas = screen.getByRole("region", { name: "Puntuación por área" });
    expect(
      within(areas).getByRole("img", { name: "Velocidad: 40 de 100" }),
    ).toBeInTheDocument();
    expect(
      within(areas).getByRole("img", { name: "Experiencia real: sin datos" }),
    ).toBeInTheDocument();
  });

  it("explains when Google has no real-user data", () => {
    renderResults();
    expect(
      screen.getByRole("heading", {
        name: "Google no tiene datos de tus clientes reales",
      }),
    ).toBeInTheDocument();
  });

  it("shows real-user metrics when available", () => {
    renderResults({
      report: preview({
        field: {
          source: "url",
          metrics: [
            {
              id: "INP",
              label: "Respuesta al tocar o hacer clic",
              value: 540,
              display: "540 ms",
              rating: "poor",
            },
          ],
        },
      }),
    });
    expect(
      screen.getByRole("heading", { name: "Lo que viven tus clientes reales" }),
    ).toBeInTheDocument();
    expect(screen.getByText("540 ms")).toBeInTheDocument();
    expect(screen.getByText(/esta página/)).toBeInTheDocument();
  });

  it("only mentions the EAA exemption when accessibility issues were found", () => {
    const { unmount } = render(
      <Results
        report={preview({ a11yFailures: 0 })}
        unlockedIssues={null}
        onUnlocked={vi.fn()}
        onReset={vi.fn()}
      />,
    );
    expect(screen.queryByText(/microempresas/i)).not.toBeInTheDocument();
    expect(
      screen.getByText(/no hemos detectado problemas automáticos/i),
    ).toBeInTheDocument();
    unmount();

    renderResults();
    expect(screen.getByText(/microempresas/i)).toBeInTheDocument();
    expect(
      screen.getByText(/2 tipos de problemas de accesibilidad/i),
    ).toBeInTheDocument();
  });

  it("shows the top 3 issues and gates the rest behind the email form", () => {
    renderResults();
    const list = screen
      .getAllByRole("list")
      .find((l) => l.tagName === "OL" && l.querySelector("li p"))!;
    expect(within(list).getAllByRole("listitem")).toHaveLength(3);
    expect(
      screen.getByRole("heading", {
        name: "1 problema más en tu informe completo",
      }),
    ).toBeInTheDocument();
  });

  it("shows every issue and a confirmation once unlocked", () => {
    renderResults({
      unlockedIssues: [
        issue(),
        issue({ id: "a" }),
        issue({ id: "b" }),
        issue({ id: "c" }),
        issue({ id: "d" }),
      ],
    });
    expect(screen.getByRole("status")).toHaveTextContent(
      /te hemos enviado el informe/i,
    );
    expect(
      screen.queryByRole("button", { name: "Ver informe completo" }),
    ).not.toBeInTheDocument();
    expect(screen.getAllByText(/código que la página no usa/)).toHaveLength(5);
  });

  it("always offers to book a call and to analyze another site", async () => {
    const { onReset } = renderResults();
    expect(
      screen.getByRole("link", { name: /reservar 20 minutos/i }),
    ).toHaveAttribute("href");
    await userEvent.click(
      screen.getByRole("button", { name: /analizar otra web/i }),
    );
    expect(onReset).toHaveBeenCalled();
  });
});
