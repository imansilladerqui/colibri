// @vitest-environment jsdom
import "@/tests/setup-dom";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DIAGNOSTICO, SITE } from "@/lib/constants";

const mocks = vi.hoisted(() => ({
  pathname: "/diagnostico",
  trackOutboundClick: vi.fn(),
}));
vi.mock("next/navigation", () => ({ usePathname: () => mocks.pathname }));
vi.mock("@/lib/analytics/gtm", () => ({
  trackOutboundClick: mocks.trackOutboundClick,
}));

const { Footer } = await import("@/components/layout/footer");
const { ContactIcons } = await import("./contact-icons");
const { Button } = await import("./button");
const { Logo } = await import("./logo");
const { AnalysisProgress } = await import("@/components/diagnostico/progress");

// jsdom does not navigate: keep it from logging an error on each click.
beforeEach(() => {
  document.addEventListener("click", (e) => e.preventDefault(), { once: true });
});

describe("ContactIcons", () => {
  it.each([
    [`Escribir a ${SITE.email}`, `mailto:${SITE.email}`],
    [/^Instagram de/, SITE.instagram.url],
  ])("links to %s and tracks the click", async (name, linkUrl) => {
    render(<ContactIcons location="contact" />);
    const link = screen.getByRole("link", { name });
    expect(link).toHaveAttribute("href", linkUrl);
    await userEvent.click(link);
    expect(mocks.trackOutboundClick).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ linkUrl, location: "contact" }),
    );
  });
});

describe("Footer", () => {
  it("shows the contact links on every page but the home", () => {
    const { rerender } = render(<Footer />);
    expect(screen.getAllByRole("link")).toHaveLength(2);
    mocks.pathname = "/";
    rerender(<Footer key="home" />);
    expect(screen.queryByRole("contentinfo")).not.toBeInTheDocument();
  });
});

describe("Button", () => {
  it("can lend its look to a link", () => {
    render(
      <Button asChild>
        <a href="/x">Ir</a>
      </Button>,
    );
    expect(screen.getByRole("link", { name: "Ir" })).toHaveClass(
      "rounded-full",
    );
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});

describe("Logo", () => {
  it("is an image with the studio's name", () => {
    render(<Logo />);
    expect(screen.getByRole("img", { name: SITE.name })).toBeInTheDocument();
  });
});

describe("AnalysisProgress", () => {
  it("goes through the steps and stays on the last one", () => {
    vi.useFakeTimers();
    render(<AnalysisProgress host="bar.es" />);
    const [first, second] = DIAGNOSTICO.progress;
    expect(screen.getByText(first)).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(4_500));
    expect(screen.getByText(second)).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(600_000));
    expect(screen.getByText(DIAGNOSTICO.progress.at(-1)!)).toBeInTheDocument();
    vi.useRealTimers();
  });
});
