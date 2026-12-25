// @vitest-environment jsdom
import "@/tests/setup-dom";
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import {
  CALCULADORA_COMISIONES,
  DIAGNOSTICO,
  DIAGNOSTICO_HOTEL,
  HERO,
  NOT_FOUND,
  SEO,
  SITE,
} from "@/lib/constants";
import { subscribeToPreferencesRequest } from "@/lib/analytics/consent";

const og = vi.hoisted(() => ({ element: null as unknown, options: null }));

vi.mock("next/font/local", () => ({
  default: ({ variable }: { variable: string }) => ({ variable }),
}));
vi.mock("next/og", () => ({
  ImageResponse: class {
    constructor(element: unknown, options: null) {
      Object.assign(og, { element, options });
    }
  },
}));
vi.mock("@vercel/analytics/next", () => ({ Analytics: () => null }));
vi.mock("@/components/plumas/plumas", () => ({
  Plumas: () => <p>La home</p>,
}));
vi.mock("@/app/actions/diagnostico", () => ({
  analyzeSite: vi.fn(),
  requestFullReport: vi.fn(),
}));
vi.mock("@/app/actions/hotel-diagnostico", () => ({
  analyzeHotelSite: vi.fn(),
  requestHotelReview: vi.fn(),
}));
vi.mock("@/app/actions/calculadora", () => ({ requestCalculoReal: vi.fn() }));

const { default: RootLayout, metadata } = await import("./layout");
const { default: Home } = await import("./page");
const { default: NotFound } = await import("./not-found");
const cookies = await import("./cookies/page");
const diagnostico = await import("./diagnostico/page");
const hotel = await import("./hoteles/diagnostico/page");
const comisiones = await import("./hoteles/comisiones/page");
const openGraph = await import("./opengraph-image");
const twitter = await import("./twitter-image");

const search = (url?: string | string[]) => ({
  searchParams: Promise.resolve(url === undefined ? {} : { url }),
});

const jsonLd = () =>
  [...document.querySelectorAll('script[type="application/ld+json"]')].map(
    (s) => JSON.parse(s.textContent),
  );

const expectBackLink = () =>
  expect(
    screen.getByRole("link", { name: DIAGNOSTICO.homeLink.aria }),
  ).toHaveAttribute("href", "/");

describe("root layout", () => {
  const html = renderToStaticMarkup(
    <RootLayout>
      <Home />
    </RootLayout>,
  );
  const doc = new DOMParser().parseFromString(html, "text/html");

  it("wraps the page in a Spanish document with its fonts", () => {
    expect(doc.documentElement.lang).toBe("es");
    expect(doc.documentElement.className).toBe("--font-dm-sans --font-lora");
    expect(doc.querySelector("main")?.textContent).toBe("La home");
  });

  it("sets the season before the first paint and describes the studio", () => {
    expect(doc.head.querySelector("script")?.textContent).toContain(
      "data-season",
    );
    const data = doc.querySelector('script[type="application/ld+json"]');
    expect(JSON.stringify(JSON.parse(data!.textContent))).toContain(SITE.name);
  });

  it("lets search engines index the site under its own address", () => {
    expect(String(metadata.metadataBase)).toBe(new URL(SITE.url).href);
    expect(metadata.robots).toEqual({ index: true, follow: true });
    expect(metadata.title).toMatchObject({ default: SEO.home.title });
  });
});

describe("404", () => {
  it("offers the home and the alternatives, all of them tracked", () => {
    render(<NotFound />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      `${NOT_FOUND.headline} ${NOT_FOUND.headlineAccent}`,
    );
    const links = screen.getAllByRole("link");
    expect(links.map((a) => a.getAttribute("href"))).toEqual([
      "/",
      ...NOT_FOUND.alternatives.links.map((l) => l.href),
    ]);
    links.forEach((a) =>
      expect(a).toHaveAttribute("data-gtm-event", "cta_click"),
    );
  });
});

describe("/cookies", () => {
  it("lets the visitor change the choice", async () => {
    const onOpen = vi.fn();
    const stop = subscribeToPreferencesRequest(onOpen);
    render(<cookies.default />);
    expectBackLink();
    await userEvent.click(
      screen.getByRole("button", { name: /cambiar preferencias/i }),
    );
    expect(onOpen).toHaveBeenCalledOnce();
    stop();
  });
});

describe.each([
  {
    path: "/diagnostico",
    page: diagnostico,
    copy: DIAGNOSTICO.hero,
    label: DIAGNOSTICO.hero.inputLabel,
  },
  {
    path: DIAGNOSTICO_HOTEL.path,
    page: hotel,
    copy: DIAGNOSTICO_HOTEL.hero,
    label: DIAGNOSTICO_HOTEL.form.inputLabel,
  },
])("$path", ({ path, page, copy, label }) => {
  it("shows the form with the address from the link", async () => {
    render(await page.default(search("hotel.com")));
    expect(screen.getByLabelText(label)).toHaveValue("hotel.com");
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      `${copy.headline} ${copy.headlineAccent}`,
    );
    expectBackLink();
    expect(jsonLd()).toHaveLength(1);
    expect(page.metadata.alternates?.canonical).toBe(path);
  });

  it("ignores a missing or repeated address and cuts a huge one", async () => {
    const { unmount } = render(await page.default(search()));
    expect(screen.getByLabelText(label)).toHaveValue("");
    unmount();
    const second = render(await page.default(search(["a.com", "b.com"])));
    expect(screen.getByLabelText(label)).toHaveValue("");
    second.unmount();
    render(await page.default(search("a".repeat(5_000))));
    expect(screen.getByLabelText<HTMLInputElement>(label).value).toHaveLength(
      2_048,
    );
  });

  it("leaves time for the analysis", () =>
    expect(page.maxDuration).toBeGreaterThanOrEqual(60));
});

describe("/hoteles/comisiones", () => {
  it("shows the calculator", () => {
    render(<comisiones.default />);
    expectBackLink();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      CALCULADORA_COMISIONES.hero.headline,
    );
    expect(screen.getByLabelText("Habitaciones")).toBeInTheDocument();
    expect(jsonLd()).toHaveLength(1);
    expect(comisiones.metadata.alternates?.canonical).toBe(
      CALCULADORA_COMISIONES.path,
    );
  });
});

describe("social image", () => {
  it("shows the studio's headline at the size networks expect", () => {
    openGraph.default();
    expect(renderToStaticMarkup(og.element as ReactElement)).toContain(
      `${HERO.headline} ${HERO.headlineAccent}`,
    );
    expect(og.options).toEqual({ width: 1200, height: 630 });
    expect(twitter.default).toBe(openGraph.default);
  });
});
