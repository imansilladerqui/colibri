// @vitest-environment jsdom
import "@/tests/setup-dom";
import { act, render, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  pathname: "/hoteles/comisiones",
  consent: "granted",
  trackPageView: vi.fn(),
  trackSectionView: vi.fn(),
  trackScrollDepth: vi.fn(),
  pushGtmEvent: vi.fn(),
}));

vi.mock("next/navigation", () => ({ usePathname: () => mocks.pathname }));
vi.mock("./use-consent", () => ({ useConsent: () => mocks.consent }));
vi.mock("@/lib/analytics/gtm", () => ({
  isGtmEnabled: () => true,
  pushGtmEvent: mocks.pushGtmEvent,
  SECTION_LABELS: { estudio: "Estudio" },
  TRACKED_SECTION_IDS: ["estudio"],
  trackPageView: mocks.trackPageView,
  trackScrollDepth: mocks.trackScrollDepth,
  trackSectionView: mocks.trackSectionView,
  whenGtmReady: () => Promise.resolve(),
}));

const { GtmTracker } = await import("./gtm-tracker");

let watched: Element[] = [];
let notify: (entries: { target: Element; isIntersecting: boolean }[]) => void;

beforeEach(() => {
  watched = [];
  mocks.pathname = "/";
  mocks.consent = "granted";
  document.body.replaceChildren();
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(callback: typeof notify) {
        notify = callback;
      }
      observe = (el: Element) => watched.push(el);
      disconnect = () => (watched = []);
    },
  );
});

const start = async () => {
  const view = render(<GtmTracker />);
  await waitFor(() => expect(mocks.trackPageView).toHaveBeenCalled());
  return view;
};

const addSection = (id: string) => {
  const section = document.createElement("div");
  section.id = id;
  document.body.append(section);
  return section;
};

const scrollTo = (y: number, height = 1_000 + window.innerHeight) => {
  Object.defineProperty(document.documentElement, "scrollHeight", {
    configurable: true,
    value: height,
  });
  window.scrollY = y;
  window.dispatchEvent(new Event("scroll"));
};

describe("GtmTracker", () => {
  it("tracks the home's sections when arriving from another page of the site", async () => {
    mocks.pathname = "/hoteles/comisiones";
    const { rerender } = await start();
    expect(watched).toEqual([]);

    const section = addSection("estudio");
    mocks.pathname = "/";
    rerender(<GtmTracker />);

    await waitFor(() => expect(mocks.trackPageView).toHaveBeenCalledTimes(2));
    expect(watched).toEqual([section]);
  });

  it("does nothing until the visitor accepts the cookies", async () => {
    mocks.consent = "denied";
    render(<GtmTracker />);
    await act(async () => {});
    expect(mocks.trackPageView).not.toHaveBeenCalled();
  });

  it("does not start if the visitor leaves before GTM is ready", async () => {
    render(<GtmTracker />).unmount();
    await act(async () => {});
    expect(mocks.trackPageView).not.toHaveBeenCalled();
  });

  it("counts each section once, when it is on screen", async () => {
    const section = addSection("estudio");
    await start();
    notify([{ target: section, isIntersecting: false }]);
    expect(mocks.trackSectionView).not.toHaveBeenCalled();
    notify([{ target: section, isIntersecting: true }]);
    notify([
      { target: section, isIntersecting: true },
      { target: addSection("otra"), isIntersecting: true },
    ]);
    expect(mocks.trackSectionView).toHaveBeenCalledExactlyOnceWith(
      "estudio",
      "Estudio",
    );
  });

  it("reports each scroll depth once", async () => {
    await start();
    scrollTo(0, 100);
    expect(mocks.trackScrollDepth).not.toHaveBeenCalled();
    scrollTo(550);
    scrollTo(560);
    scrollTo(1_000);
    expect(mocks.trackScrollDepth.mock.calls.flat()).toEqual([25, 50, 75, 90]);
  });

  it("counts a page view when the hash changes, until it unmounts", async () => {
    const { unmount } = await start();
    window.dispatchEvent(new Event("hashchange"));
    expect(mocks.trackPageView).toHaveBeenCalledTimes(2);
    unmount();
    window.dispatchEvent(new Event("hashchange"));
    expect(mocks.trackPageView).toHaveBeenCalledTimes(2);
  });

  it("sends the clicks marked in the HTML with their data", async () => {
    await start();
    document.body.insertAdjacentHTML(
      "beforeend",
      `<a id="cta" data-gtm-event="cta_click" data-gtm-name="volver"
          data-gtm-location="not_found" data-gtm-url="/"
          data-gtm-param-plan="pro"> <b>Volver</b> </a>
       <i data-gtm-event="logo_click" data-gtm-text="Colibrí">x</i>
       <u data-gtm-event="">vacío</u><p>texto</p>`,
    );
    const click = (selector: string) =>
      userEvent.click(document.querySelector(selector)!);
    await click("p");
    await click("u");
    expect(mocks.pushGtmEvent).not.toHaveBeenCalled();
    await click("b");
    expect(mocks.pushGtmEvent).toHaveBeenLastCalledWith({
      event: "cta_click",
      element_id: "cta",
      element_text: "Volver",
      link_url: "/",
      link_location: "not_found",
      cta_name: "volver",
      plan: "pro",
    });
    await click("i");
    expect(mocks.pushGtmEvent).toHaveBeenLastCalledWith(
      expect.objectContaining({
        event: "logo_click",
        element_id: undefined,
        element_text: "Colibrí",
      }),
    );
    document.dispatchEvent(new MouseEvent("click"));
    expect(mocks.pushGtmEvent).toHaveBeenCalledTimes(2);
  });
});
