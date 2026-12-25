// @vitest-environment jsdom
import { render, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  pathname: "/hoteles/comisiones",
  trackPageView: vi.fn(),
  observe: vi.fn(),
}));

vi.mock("next/navigation", () => ({ usePathname: () => mocks.pathname }));
vi.mock("./use-consent", () => ({ useConsent: () => "granted" }));
vi.mock("@/lib/analytics/gtm", () => ({
  isGtmEnabled: () => true,
  pushGtmEvent: vi.fn(),
  SECTION_LABELS: {},
  TRACKED_SECTION_IDS: ["estudio"],
  trackPageView: mocks.trackPageView,
  trackScrollDepth: vi.fn(),
  trackSectionView: vi.fn(),
  whenGtmReady: () => Promise.resolve(),
}));

const { GtmTracker } = await import("./gtm-tracker");

beforeEach(() => {
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      observe = mocks.observe;
      disconnect = vi.fn();
    },
  );
});

it("tracks the home's sections when arriving from another page of the site", async () => {
  const { rerender } = render(<GtmTracker />);
  await waitFor(() => expect(mocks.trackPageView).toHaveBeenCalledTimes(1));
  expect(mocks.observe).not.toHaveBeenCalled();

  const section = document.createElement("div");
  section.id = "estudio";
  document.body.append(section);
  mocks.pathname = "/";
  rerender(<GtmTracker />);

  await waitFor(() => expect(mocks.trackPageView).toHaveBeenCalledTimes(2));
  expect(mocks.observe).toHaveBeenCalledExactlyOnceWith(section);
});
