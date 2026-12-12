// @vitest-environment jsdom
import "@/tests/setup-dom";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  openCookiePreferences,
  readConsent,
  saveConsent,
} from "@/lib/analytics/consent";
import { CookieConsent } from "./cookie-consent";

vi.mock("@next/third-parties/google", () => ({
  GoogleTagManager: ({ gtmId }: { gtmId: string }) => (
    <div data-testid="gtm">{gtmId}</div>
  ),
  sendGTMEvent: vi.fn(),
}));

vi.mock("@/lib/analytics/gtm", () => ({
  GTM_ID: "GTM-TEST",
  isGtmEnabled: () => true,
}));

afterEach(() => {
  window.localStorage.clear();
});

const banner = () =>
  screen.queryByRole("dialog", { name: /preferencias de cookies/i });

describe("CookieConsent", () => {
  it("asks first and does not load GTM before a choice", () => {
    render(<CookieConsent />);
    expect(banner()).toBeInTheDocument();
    expect(screen.queryByTestId("gtm")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /más info/i })).toHaveAttribute(
      "href",
      "/cookies",
    );
  });

  it("loads GTM after accepting", async () => {
    render(<CookieConsent />);
    await userEvent.click(screen.getByRole("button", { name: "Aceptar" }));
    expect(readConsent()).toBe("granted");
    expect(banner()).not.toBeInTheDocument();
    expect(screen.getByTestId("gtm")).toHaveTextContent("GTM-TEST");
  });

  it("never loads GTM after rejecting", async () => {
    render(<CookieConsent />);
    await userEvent.click(screen.getByRole("button", { name: "Rechazar" }));
    expect(readConsent()).toBe("denied");
    expect(banner()).not.toBeInTheDocument();
    expect(screen.queryByTestId("gtm")).not.toBeInTheDocument();
  });

  it("remembers an earlier choice", () => {
    saveConsent("denied");
    render(<CookieConsent />);
    expect(banner()).not.toBeInTheDocument();
  });

  it("reopens from the preferences button and reloads when consent is withdrawn", async () => {
    const reload = vi.fn();
    vi.spyOn(window, "location", "get").mockReturnValue({
      ...window.location,
      reload,
    });
    saveConsent("granted");
    render(<CookieConsent />);
    expect(banner()).not.toBeInTheDocument();

    act(() => openCookiePreferences());
    await userEvent.click(screen.getByRole("button", { name: "Rechazar" }));

    expect(readConsent()).toBe("denied");
    expect(reload).toHaveBeenCalled();
    expect(screen.queryByTestId("gtm")).not.toBeInTheDocument();
  });
});
