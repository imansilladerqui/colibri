// @vitest-environment jsdom
import "@/tests/setup-dom";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { UrlForm } from "@/components/diagnostico/url-form";

describe("UrlForm", () => {
  it("disables submit until a URL is typed", async () => {
    const onSubmit = vi.fn();
    render(<UrlForm busy={false} onSubmit={onSubmit} />);

    const button = screen.getByRole("button", { name: /analizar mi web/i });
    expect(button).toBeDisabled();

    await userEvent.type(
      screen.getByLabelText(/dirección de tu web/i),
      "tunegocio.es",
    );
    expect(button).toBeEnabled();
  });

  it("submits the typed URL", async () => {
    const onSubmit = vi.fn();
    render(<UrlForm busy={false} onSubmit={onSubmit} />);

    await userEvent.type(
      screen.getByLabelText(/dirección de tu web/i),
      "tunegocio.es{Enter}",
    );
    expect(onSubmit).toHaveBeenCalledWith("tunegocio.es", undefined);
  });

  it("prefills the URL (e.g. from ?url=)", () => {
    render(
      <UrlForm busy={false} defaultUrl="mirestaurante.es" onSubmit={vi.fn()} />,
    );
    expect(screen.getByLabelText(/dirección de tu web/i)).toHaveValue(
      "mirestaurante.es",
    );
  });

  it("shows errors accessibly", () => {
    render(
      <UrlForm
        busy={false}
        error="Esa dirección no parece válida."
        onSubmit={vi.fn()}
      />,
    );
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Esa dirección no parece válida.",
    );
    expect(screen.getByLabelText(/dirección de tu web/i)).toHaveAttribute(
      "aria-invalid",
      "true",
    );
  });

  it("locks the form while busy", () => {
    render(<UrlForm busy defaultUrl="tunegocio.es" onSubmit={vi.fn()} />);
    expect(screen.getByLabelText(/dirección de tu web/i)).toBeDisabled();
    expect(screen.getByRole("button", { name: /analizando/i })).toBeDisabled();
  });
});
