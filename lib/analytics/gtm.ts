import { sendGTMEvent } from "@next/third-parties/google";
import { hasAnalyticsConsent } from "./consent";

export const GTM_ID = process.env.NEXT_PUBLIC_GTM_ID?.trim() ?? "";

export const isGtmEnabled = () => Boolean(GTM_ID);

const GTM_JS_EVENT = "gtm.js";
const GTM_READY_TIMEOUT_MS = 5_000;

const hasGtmContainerLoaded = (): boolean => {
  if (typeof window === "undefined") {
    return true;
  }

  const dataLayer = window.dataLayer;
  if (!Array.isArray(dataLayer)) {
    return false;
  }

  return dataLayer.some(
    (entry) =>
      typeof entry === "object" &&
      entry !== null &&
      "event" in entry &&
      (entry as { event?: string }).event === GTM_JS_EVENT,
  );
};

/** Waits until GTM has fired `gtm.js` so the Google tag can load before dataLayer events. */
export const whenGtmReady = (): Promise<void> => {
  if (typeof window === "undefined" || !isGtmEnabled()) {
    return Promise.resolve();
  }

  if (hasGtmContainerLoaded()) {
    return Promise.resolve();
  }

  return new Promise((resolve) => {
    const startedAt = Date.now();

    const check = () => {
      if (
        hasGtmContainerLoaded() ||
        Date.now() - startedAt >= GTM_READY_TIMEOUT_MS
      ) {
        resolve();
        return;
      }

      window.setTimeout(check, 50);
    };

    check();
  });
};

export const GTM_EVENTS = {
  PAGE_VIEW: "page_view",
  SECTION_VIEW: "section_view",
  SCROLL_DEPTH: "scroll_depth",
  NAVIGATION_CLICK: "navigation_click",
  CTA_CLICK: "cta_click",
  CONTACT_FORM_START: "contact_form_start",
  CONTACT_FORM_SUBMIT: "contact_form_submit",
  CONTACT_FORM_SUCCESS: "contact_form_success",
  CONTACT_FORM_ERROR: "contact_form_error",
  OUTBOUND_CLICK: "outbound_click",
  MENU_TOGGLE: "menu_toggle",
  LOGO_CLICK: "logo_click",
  DIAGNOSTIC_START: "diagnostic_start",
  DIAGNOSTIC_COMPLETE: "diagnostic_complete",
  DIAGNOSTIC_ERROR: "diagnostic_error",
  LEAD_FORM_START: "diagnostic_lead_start",
  LEAD_SUBMIT: "diagnostic_lead_submit",
  LEAD_SUCCESS: "generate_lead",
  LEAD_ERROR: "diagnostic_lead_error",
} as const;

export type GtmEventName = (typeof GTM_EVENTS)[keyof typeof GTM_EVENTS];

export type GtmLocation =
  | "header"
  | "header_mobile"
  | "footer"
  | "hero"
  | "contact"
  | "chapters";

export type GtmEventPayload = {
  event: GtmEventName | string;
  [key: string]: string | number | boolean | undefined;
};

export const pushGtmEvent = (payload: GtmEventPayload) => {
  if (!isGtmEnabled() || !hasAnalyticsConsent()) return;
  sendGTMEvent(payload);
};

export const getPageContext = () => {
  if (typeof window === "undefined") {
    return {
      page_path: "/",
      page_location: "",
      page_title: "",
    };
  }

  return {
    page_path: `${window.location.pathname}${window.location.hash || ""}`,
    page_location: window.location.href,
    page_title: document.title,
  };
};

export const trackPageView = (
  overrides?: Partial<ReturnType<typeof getPageContext>>,
) => {
  pushGtmEvent({
    event: GTM_EVENTS.PAGE_VIEW,
    ...getPageContext(),
    ...overrides,
  });
};

export const trackSectionView = (sectionId: string, sectionName: string) => {
  pushGtmEvent({
    event: GTM_EVENTS.SECTION_VIEW,
    section_id: sectionId,
    section_name: sectionName,
    ...getPageContext(),
  });
};

export const trackScrollDepth = (percent: number) => {
  pushGtmEvent({
    event: GTM_EVENTS.SCROLL_DEPTH,
    scroll_depth: percent,
    ...getPageContext(),
  });
};

export const trackNavigationClick = ({
  linkText,
  linkUrl,
  location,
}: {
  linkText: string;
  linkUrl: string;
  location: GtmLocation;
}) => {
  pushGtmEvent({
    event: GTM_EVENTS.NAVIGATION_CLICK,
    link_text: linkText,
    link_url: linkUrl,
    link_location: location,
    ...getPageContext(),
  });
};

export const trackCtaClick = ({
  ctaName,
  location,
  destination,
}: {
  ctaName: string;
  location: GtmLocation;
  destination?: string;
}) => {
  pushGtmEvent({
    event: GTM_EVENTS.CTA_CLICK,
    cta_name: ctaName,
    cta_location: location,
    cta_destination: destination,
    ...getPageContext(),
  });
};

export const trackContactFormStart = () => {
  pushGtmEvent({
    event: GTM_EVENTS.CONTACT_FORM_START,
    form_name: "contact",
    ...getPageContext(),
  });
};

export const trackContactFormSubmit = () => {
  pushGtmEvent({
    event: GTM_EVENTS.CONTACT_FORM_SUBMIT,
    form_name: "contact",
    ...getPageContext(),
  });
};

export const trackContactFormSuccess = () => {
  pushGtmEvent({
    event: GTM_EVENTS.CONTACT_FORM_SUCCESS,
    form_name: "contact",
    ...getPageContext(),
  });
};

export const trackContactFormError = (errorType: string) => {
  pushGtmEvent({
    event: GTM_EVENTS.CONTACT_FORM_ERROR,
    form_name: "contact",
    error_type: errorType,
    ...getPageContext(),
  });
};

export const trackOutboundClick = ({
  linkUrl,
  linkText,
  location,
}: {
  linkUrl: string;
  linkText: string;
  location: GtmLocation | "contact";
}) => {
  pushGtmEvent({
    event: GTM_EVENTS.OUTBOUND_CLICK,
    link_url: linkUrl,
    link_text: linkText,
    link_location: location,
    ...getPageContext(),
  });
};

export const trackMenuToggle = (open: boolean) => {
  pushGtmEvent({
    event: GTM_EVENTS.MENU_TOGGLE,
    menu_state: open ? "open" : "close",
    ...getPageContext(),
  });
};

export const trackLogoClick = (location: GtmLocation) => {
  pushGtmEvent({
    event: GTM_EVENTS.LOGO_CLICK,
    link_location: location,
    ...getPageContext(),
  });
};

export const SECTION_LABELS: Record<string, string> = {
  inicio: "Inicio",
  estudio: "Estudio",
  proyectos: "Proyectos",
  servicios: "Servicios",
  contacto: "Contacto",
};

export const TRACKED_SECTION_IDS = Object.keys(SECTION_LABELS);

// --- Diagnóstico web (/diagnostico) ---

const diagnosticEvent = (
  event: GtmEventName,
  payload: Omit<GtmEventPayload, "event"> = {},
) => pushGtmEvent({ event, ...payload, ...getPageContext() });

export const trackDiagnosticStart = (host: string) =>
  diagnosticEvent(GTM_EVENTS.DIAGNOSTIC_START, { site_host: host });

export const trackDiagnosticComplete = (p: {
  host: string;
  overall: number;
  hasFieldData: boolean;
  issues: number;
}) =>
  diagnosticEvent(GTM_EVENTS.DIAGNOSTIC_COMPLETE, {
    site_host: p.host,
    overall_score: p.overall,
    has_field_data: p.hasFieldData,
    issues_count: p.issues,
  });

export const trackDiagnosticError = (error: string) =>
  diagnosticEvent(GTM_EVENTS.DIAGNOSTIC_ERROR, { error_type: error });

export const trackLeadFormStart = () =>
  diagnosticEvent(GTM_EVENTS.LEAD_FORM_START);

export const trackLeadSubmit = () => diagnosticEvent(GTM_EVENTS.LEAD_SUBMIT);

export const trackLeadSuccess = (overall: number) =>
  diagnosticEvent(GTM_EVENTS.LEAD_SUCCESS, {
    overall_score: overall,
    form_name: "diagnostico",
  });

export const trackLeadError = (error: string) =>
  diagnosticEvent(GTM_EVENTS.LEAD_ERROR, { error_type: error });
