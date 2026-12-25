// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CONSENT_STORAGE_KEY } from "./consent";

const sendGTMEvent = vi.hoisted(() => vi.fn());
vi.mock("@next/third-parties/google", () => ({ sendGTMEvent }));

const load = (id = "GTM-TEST") => {
  vi.resetModules();
  vi.stubEnv("NEXT_PUBLIC_GTM_ID", id);
  return import("./gtm");
};

beforeEach(() => {
  sendGTMEvent.mockReset();
  localStorage.setItem(CONSENT_STORAGE_KEY, "granted");
  window.dataLayer = [];
  document.title = "Colibrí";
  history.replaceState(null, "", "/#estudio");
});

const page = {
  page_path: "/#estudio",
  page_location: "http://localhost:3000/#estudio",
  page_title: "Colibrí",
};

describe("pushGtmEvent", () => {
  it("sends nothing until the visitor accepts the cookies", async () => {
    const gtm = await load();
    localStorage.setItem(CONSENT_STORAGE_KEY, "denied");
    gtm.trackPageView();
    expect(sendGTMEvent).not.toHaveBeenCalled();
    localStorage.setItem(CONSENT_STORAGE_KEY, "granted");
    gtm.trackPageView();
    expect(sendGTMEvent).toHaveBeenCalledOnce();
  });

  it("sends nothing without a GTM container", async () => {
    const gtm = await load(" ");
    expect(gtm.isGtmEnabled()).toBe(false);
    gtm.trackPageView();
    expect(sendGTMEvent).not.toHaveBeenCalled();
    await expect(gtm.whenGtmReady()).resolves.toBeUndefined();
  });
});

describe("whenGtmReady", () => {
  it("waits for the container", async () => {
    vi.useFakeTimers();
    const gtm = await load();
    const ready = vi.fn();
    void gtm.whenGtmReady().then(ready);
    await vi.advanceTimersByTimeAsync(200);
    expect(ready).not.toHaveBeenCalled();
    window.dataLayer = [null as unknown as object, { event: "gtm.js" }];
    await vi.advanceTimersByTimeAsync(60);
    expect(ready).toHaveBeenCalledOnce();
    // Already loaded: no wait.
    await expect(gtm.whenGtmReady()).resolves.toBeUndefined();
    vi.useRealTimers();
  });

  it("stops waiting after 5 s, e.g. behind an ad blocker", async () => {
    vi.useFakeTimers();
    const gtm = await load();
    window.dataLayer = undefined;
    const ready = vi.fn();
    void gtm.whenGtmReady().then(ready);
    await vi.advanceTimersByTimeAsync(4_900);
    expect(ready).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(200);
    expect(ready).toHaveBeenCalledOnce();
    vi.useRealTimers();
  });
});

type Gtm = typeof import("./gtm");

// The names and fields the GTM container reads: changing one breaks a report.
const EVENTS: [string, (g: Gtm) => void, Record<string, unknown>][] = [
  [
    "page_view",
    (g) => g.trackPageView({ page_title: "Otra" }),
    { page_title: "Otra" },
  ],
  [
    "section_view",
    (g) => g.trackSectionView("estudio", "Estudio"),
    { section_id: "estudio", section_name: "Estudio" },
  ],
  ["scroll_depth", (g) => g.trackScrollDepth(50), { scroll_depth: 50 }],
  [
    "navigation_click",
    (g) =>
      g.trackNavigationClick({
        linkText: "Contacto",
        linkUrl: "#contacto",
        location: "chapters",
      }),
    {
      link_text: "Contacto",
      link_url: "#contacto",
      link_location: "chapters",
    },
  ],
  [
    "cta_click",
    (g) =>
      g.trackCtaClick({
        ctaName: "Iniciar",
        location: "hero",
        destination: "#contacto",
      }),
    {
      cta_name: "Iniciar",
      cta_location: "hero",
      cta_destination: "#contacto",
    },
  ],
  [
    "outbound_click",
    (g) =>
      g.trackOutboundClick({
        linkUrl: "https://x.es",
        linkText: "X",
        location: "footer",
      }),
    { link_url: "https://x.es", link_text: "X", link_location: "footer" },
  ],
  [
    "contact_form_start",
    (g) => g.trackContactFormStart(),
    { form_name: "contact" },
  ],
  [
    "contact_form_submit",
    (g) => g.trackContactFormSubmit(),
    { form_name: "contact" },
  ],
  [
    "contact_form_success",
    (g) => g.trackContactFormSuccess(),
    { form_name: "contact" },
  ],
  [
    "contact_form_error",
    (g) => g.trackContactFormError("invalid"),
    { form_name: "contact", error_type: "invalid" },
  ],
  [
    "diagnostic_start",
    (g) => g.trackDiagnosticStart("bar.es"),
    { site_host: "bar.es" },
  ],
  [
    "diagnostic_complete",
    (g) =>
      g.trackDiagnosticComplete({
        host: "bar.es",
        overall: 62,
        hasFieldData: true,
        issues: 8,
      }),
    {
      site_host: "bar.es",
      overall_score: 62,
      has_field_data: true,
      issues_count: 8,
    },
  ],
  [
    "diagnostic_error",
    (g) => g.trackDiagnosticError("quota"),
    { error_type: "quota" },
  ],
  ["diagnostic_lead_start", (g) => g.trackLeadFormStart(), {}],
  ["diagnostic_lead_submit", (g) => g.trackLeadSubmit(), {}],
  [
    "generate_lead",
    (g) => g.trackLeadSuccess(62),
    { form_name: "diagnostico", overall_score: 62 },
  ],
  [
    "diagnostic_lead_error",
    (g) => g.trackLeadError("consent"),
    { error_type: "consent" },
  ],
  [
    "calculator_start",
    (g) => g.trackCalculatorStart(),
    { form_name: "calculadora_comisiones" },
  ],
  [
    "calculator_result",
    (g) =>
      g.trackCalculatorResult({
        portal: "booking",
        rooms: 20,
        otaShare: 60,
        yearlyCommission: 1234.6,
      }),
    { portal: "booking", rooms: 20, ota_share: 60, yearly_commission: 1235 },
  ],
  [
    "calculator_lead_start",
    (g) => g.trackCalculatorLeadStart(),
    { form_name: "calculadora_comisiones" },
  ],
  [
    "generate_lead",
    (g) =>
      g.trackCalculatorLeadSuccess({
        portal: "expedia",
        yearlyCommission: 99.5,
      }),
    {
      form_name: "calculadora_comisiones",
      portal: "expedia",
      yearly_commission: 100,
    },
  ],
  [
    "calculator_lead_error",
    (g) => g.trackCalculatorLeadError("blocked"),
    { form_name: "calculadora_comisiones", error_type: "blocked" },
  ],
  [
    "hotel_diagnostic_start",
    (g) => g.trackHotelDiagnosticStart("hotel.com"),
    { form_name: "diagnostico_hotel", site_host: "hotel.com" },
  ],
  [
    "hotel_diagnostic_complete",
    (g) => g.trackHotelDiagnosticComplete({ host: "hotel.com", score: 45 }),
    { overall_score: 45, booking_engine: "none" },
  ],
  [
    "hotel_diagnostic_complete",
    (g) =>
      g.trackHotelDiagnosticComplete({
        host: "hotel.com",
        score: 80,
        engine: "Mews",
      }),
    { overall_score: 80, booking_engine: "Mews" },
  ],
  [
    "hotel_diagnostic_error",
    (g) => g.trackHotelDiagnosticError("failed"),
    { error_type: "failed" },
  ],
  [
    "hotel_diagnostic_lead_start",
    (g) => g.trackHotelLeadStart(),
    { form_name: "diagnostico_hotel" },
  ],
  [
    "generate_lead",
    (g) => g.trackHotelLeadSuccess(45),
    { form_name: "diagnostico_hotel", overall_score: 45 },
  ],
  [
    "hotel_diagnostic_lead_error",
    (g) => g.trackHotelLeadError("consent"),
    { form_name: "diagnostico_hotel", error_type: "consent" },
  ],
];

describe("events", () => {
  it.each(EVENTS)(
    "%s carries its data and the page",
    async (event, fire, data) => {
      fire(await load());
      expect(sendGTMEvent).toHaveBeenCalledExactlyOnceWith(
        expect.objectContaining({ ...page, event, ...data }),
      );
    },
  );
});
