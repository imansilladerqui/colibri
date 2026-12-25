// @vitest-environment jsdom
import "@/tests/setup-dom";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import {
  CHAPTERS,
  CONTACTO,
  HERO,
  PROYECTOS,
  SERVICIOS,
} from "@/lib/constants";
import { FEATHERS, featherFor } from "./feathers";

// GSAP keeps the clock it finds when it loads, so the fake one goes first.
vi.useFakeTimers();

/** Scroll length of the page: 1,000 px per chapter. */
const LENGTH = 4_000;

type Scene = { progress: number; onUpdate: (self: Scene) => void };
const scroll = vi.hoisted(() => ({
  scene: null as Scene | null,
  track: vi.fn(),
}));

// jsdom has no layout, so the page length is given; the rest of GSAP is real.
vi.mock("gsap/ScrollTrigger", () => ({
  ScrollTrigger: class {
    static register = () => {};
    static create = (options: Scene) =>
      (scroll.scene = Object.assign(options, {
        start: 0,
        end: 4_000,
        progress: window.scrollY / 4_000,
      }));
  },
}));
vi.mock("@/lib/analytics/gtm", () => ({
  trackCtaClick: scroll.track,
  trackNavigationClick: scroll.track,
  trackPageView: vi.fn(),
  trackOutboundClick: vi.fn(),
  trackContactFormStart: vi.fn(),
}));
vi.mock("@/app/actions/contact", () => ({ sendContactEmail: vi.fn() }));
vi.mock("@marsidev/react-turnstile", () => ({ Turnstile: () => "captcha" }));
vi.stubEnv("NEXT_PUBLIC_TURNSTILE_SITE_KEY", "test-site-key");

const { Plumas } = await import("./plumas");

const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));
/** A chapter change (1.2 s) and the moment it holds (0.8 s). */
const settle = () => wait(2_100);

const chapters = () => [
  ...document.querySelectorAll<HTMLElement>(".plumas-ov"),
];
/** The chapter that can be read and clicked. */
const shown = () =>
  chapters().findIndex((el) => el.style.pointerEvents === "auto");
const key = (name: string, init = {}, target: Element = document.body) =>
  fireEvent.keyDown(target, { key: name, ...init });
const wheel = (deltaY: number) => {
  fireEvent.wheel(window, { deltaY });
  wait(50);
};
const bird = () =>
  document.querySelector(".plumas-art > g")!.getAttribute("transform");
const feathers = () => [
  ...document.querySelectorAll<SVGGElement>(".plumas-feather"),
];
const pose = () =>
  feathers()
    .map((f) => f.getAttribute("transform"))
    .join();
/** How far the feather furthest from its place in the logo is. */
const furthest = () =>
  Math.max(
    ...feathers().map((f) => {
      const [x, y] = /^translate\((\S+) (\S+)\)/
        .exec(f.getAttribute("transform")!)!
        .slice(1);
      return Math.hypot(Number(x), Number(y));
    }),
  );

const start = ({ mobile = false, reduce = false, hash = "" } = {}) => {
  vi.stubGlobal("matchMedia", (media: string) => ({
    media,
    matches: media.includes("reduce")
      ? reduce
      : media.includes(mobile ? "max-width" : "min-width"),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
  window.history.replaceState(null, "", `/${hash}`);
  const view = render(<Plumas />);
  wait(50);
  return view;
};

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_TURNSTILE_SITE_KEY", "test-site-key");
  window.scrollY = 0;
  Object.assign(SVGElement.prototype, {
    getBBox: () => ({ x: 0, y: 0, width: 10, height: 10 }),
  });
  vi.spyOn(window, "scrollTo").mockImplementation(((o: ScrollToOptions) => {
    window.scrollY = Math.max(0, Math.min(LENGTH, o.top ?? 0));
    if (!scroll.scene) return;
    scroll.scene.progress = window.scrollY / LENGTH;
    scroll.scene.onUpdate(scroll.scene);
  }) as typeof window.scrollTo);
});
afterAll(() => {
  vi.useRealTimers();
});

describe("moving between chapters", () => {
  it("opens on the first one, with the rest out of reach", () => {
    start();
    expect(shown()).toBe(0);
    expect(chapters().map((c) => c.style.opacity)).toEqual([
      "1",
      "0",
      "0",
      "0",
      "0",
    ]);
    expect(
      screen.getByRole("heading", { level: 1, name: /creamos productos/i }),
    ).toBeInTheDocument();
  });

  it("moves one chapter per wheel gesture and then holds for a moment", () => {
    start();
    wheel(100);
    wait(400);
    wheel(100); // still moving
    wait(900);
    expect(shown()).toBe(1);
    wheel(100); // holding
    wait(1_000);
    expect(shown()).toBe(1);
    wheel(100);
    settle();
    expect(shown()).toBe(2);
    wheel(-100);
    settle();
    expect(shown()).toBe(1);
  });

  it.each([
    ["ArrowDown", "ArrowUp"],
    ["PageDown", "PageUp"],
    [" ", "Home"],
  ])("moves with the keyboard: %s and %s", (next, back) => {
    start();
    key(next);
    settle();
    expect(shown()).toBe(1);
    key(back);
    settle();
    expect(shown()).toBe(0);
  });

  it("stops at both ends", () => {
    start();
    key("ArrowUp");
    settle();
    expect(shown()).toBe(0);
    for (let i = 0; i < 6; i++) {
      key("ArrowDown");
      settle();
    }
    expect(shown()).toBe(4);
    expect(window.scrollY).toBe(LENGTH);
  });

  it("leaves the keys to the forms, the buttons and the browser", () => {
    start();
    key("ArrowDown", {}, screen.getByLabelText("Nombre"));
    key(" ", {}, screen.getByRole("button", { name: "Estudio" }));
    key("ArrowDown", { metaKey: true });
    key("ArrowDown", { ctrlKey: true });
    key("a");
    settle();
    expect(shown()).toBe(0);
  });

  it("shows the rest of a chapter taller than the screen first", () => {
    start();
    const first = chapters()[0];
    first.style.overflowY = "auto";
    Object.defineProperties(first, {
      scrollHeight: { value: 300 },
      clientHeight: { value: 200 },
    });
    first.scrollBy = vi.fn(() => (first.scrollTop = 100)) as never;
    key("ArrowDown");
    settle();
    expect(first.scrollBy).toHaveBeenCalledExactlyOnceWith({
      top: 140,
      behavior: "smooth",
    });
    expect(shown()).toBe(0);
    key("ArrowDown");
    settle();
    expect(shown()).toBe(1);
  });

  it("lands on the chapter of the address", () => {
    start({ hash: "#contacto" });
    settle();
    expect(shown()).toBe(4);
  });

  it("goes to a chapter from its number, tracking the click", () => {
    start();
    const nav = screen.getByRole("navigation", { name: CHAPTERS.label });
    const button = within(nav).getByRole("button", { name: "Servicios" });
    fireEvent.click(button);
    settle();
    expect(shown()).toBe(3);
    expect(button).toHaveAttribute("aria-current", "step");
    expect(window.location.hash).toBe("#servicios");
    expect(scroll.track).toHaveBeenCalledWith({
      linkText: "Servicios",
      linkUrl: "#servicios",
      location: "chapters",
    });
  });

  it("takes the main button to the contact form", () => {
    start();
    fireEvent.click(
      screen.getByRole("button", { name: new RegExp(HERO.ctaContact) }),
    );
    settle();
    expect(shown()).toBe(4);
    expect(scroll.track).toHaveBeenCalledWith({
      ctaName: HERO.ctaContact,
      location: "hero",
      destination: "#contacto",
    });
  });

  it("brings in the chapter that gets the keyboard focus", () => {
    start();
    act(() => screen.getByLabelText("Email").focus());
    settle();
    expect(shown()).toBe(4);
  });

  it("stops listening when the visitor leaves the page", () => {
    start().unmount();
    vi.mocked(window.scrollTo).mockClear();
    key("ArrowDown");
    fireEvent.wheel(window, { deltaY: 100 });
    settle();
    expect(window.scrollTo).not.toHaveBeenCalled();
  });
});

describe("the bird", () => {
  it("comes together on opening, apart in Estudio and together again at the end", () => {
    start();
    expect(Number(feathers()[12].style.opacity)).toBeLessThan(1);
    fireEvent.click(screen.getByRole("button", { name: /^parar/i }));
    wait(3_000);
    feathers().forEach((f) => expect(f.style.opacity).toBe("1"));
    expect(furthest()).toBe(0);
    key("ArrowDown");
    settle();
    expect(furthest()).toBeGreaterThan(200);
    fireEvent.click(screen.getByRole("button", { name: "Contacto" }));
    settle();
    expect(furthest()).toBeLessThan(2);
  });

  it("sits beside the text on a computer and above it on a phone", () => {
    const { unmount } = start();
    expect(bird()).toMatch(/^translate\(400 10\)/);
    unmount();
    start({ mobile: true });
    expect(bird()).toMatch(/^translate\(0 0\)/);
  });

  it("breathes until the visitor stops it", () => {
    start();
    wait(3_000);
    const before = pose();
    wait(500);
    expect(pose()).not.toBe(before);

    fireEvent.click(screen.getByRole("button", { name: CHAPTERS.motion.stop }));
    wait(50);
    const still = pose();
    wait(1_000);
    expect(pose()).toBe(still);

    fireEvent.click(
      screen.getByRole("button", { name: CHAPTERS.motion.resume }),
    );
    wait(500);
    expect(pose()).not.toBe(still);
  });

  it("stays still with reduced motion, and chapters change at once", () => {
    start({ reduce: true });
    feathers().forEach((f) => expect(f.style.opacity).toBe("1"));
    const still = pose();
    wait(1_000);
    expect(pose()).toBe(still);
    expect(
      screen.queryByRole("button", { name: CHAPTERS.motion.stop }),
    ).not.toBeInTheDocument();
    key("ArrowDown");
    wait(100);
    expect(shown()).toBe(1);
  });
});

describe("inside the chapters", () => {
  const lit = () => feathers().findIndex((f) => f.classList.contains("is-lit"));
  const goTo = (label: string) => {
    fireEvent.click(screen.getByRole("button", { name: label }));
    settle();
  };

  it("lights the feather of the sector on show, which changes by itself", () => {
    start();
    expect(lit()).toBe(-1);
    goTo("Proyectos");
    expect(lit()).toBe(featherFor(0));
    wait(3_700);
    expect(lit()).toBe(featherFor(1));

    const last = PROYECTOS.items.at(-1)!;
    const pick = screen.getByRole("button", { name: new RegExp(last.title) });
    fireEvent.pointerEnter(pick);
    fireEvent.focus(pick);
    expect(pick).toHaveAttribute("aria-pressed", "true");
    expect(lit()).toBe(featherFor(PROYECTOS.items.length - 1));
    expect(FEATHERS[lit()]).toBeDefined();
  });

  it("holds the sector while the visitor points at it", () => {
    start();
    goTo("Proyectos");
    const reel = document.querySelector(".plumas-reel")!;
    fireEvent.pointerEnter(reel);
    wait(10_000);
    expect(lit()).toBe(featherFor(0));
    fireEvent.pointerLeave(reel);
    wait(3_700);
    expect(lit()).toBe(featherFor(1));
  });

  it("walks through the services and lets the visitor pick one", () => {
    start();
    goTo("Servicios");
    const { step, title } = SERVICIOS.items[2];
    const pick = screen.getByRole("button", { name: new RegExp(`^${step}`) });
    fireEvent.focus(pick);
    fireEvent.pointerEnter(pick);
    fireEvent.click(pick);
    expect(pick).toHaveAttribute("data-state", "on");
    expect(lit()).toBe(featherFor(2, 3));
    expect(document.querySelector(".plumas-path-title")).toHaveTextContent(
      title,
    );
    // Leaving the list, not just moving inside it, starts it again.
    const path = document.querySelector(".plumas-path")!;
    fireEvent.pointerLeave(path);
    fireEvent.blur(pick, { relatedTarget: path.querySelector("button") });
    fireEvent.blur(pick, { relatedTarget: document.body });
    wait(3_900);
    expect(lit()).toBe(featherFor(3, 3));
  });

  it("loads the captcha only near the form", () => {
    start();
    goTo("Proyectos");
    expect(screen.queryByText("captcha")).not.toBeInTheDocument();
    goTo("Servicios");
    expect(screen.getByText("captcha")).toBeInTheDocument();
  });

  it("names the companies once for screen readers", () => {
    start();
    const strip = screen.getByRole("region", {
      name: CONTACTO.experience.label,
    });
    expect(within(strip).getAllByRole("listitem")).toHaveLength(
      CONTACTO.experience.items.length,
    );
  });
});
