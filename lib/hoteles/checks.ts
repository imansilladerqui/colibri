/**
 * Direct-booking checks for a hotel website (/hoteles/diagnostico).
 * Pure functions over the page's HTML: no network, safe to unit-test.
 *
 * Limits: we read the HTML the server sends. A booking engine injected later
 * by JavaScript (e.g. through Google Tag Manager) can go unseen, so a missing
 * engine with a visible "Reservar" button is a warning, not a failure.
 */

export type CheckStatus = "ok" | "warn" | "bad" | "unknown";

export type HotelCheckId =
  | "motor"
  | "reservar"
  | "directo"
  | "movil"
  | "google"
  | "portales"
  | "contacto";

export type HotelCheck = {
  id: HotelCheckId;
  status: CheckStatus;
  /** Extra detail for the copy: engine name, portals found, mobile score… */
  detail?: string;
};

/** Points each check is worth; `unknown` checks are left out of the total. */
export const CHECK_WEIGHTS: Record<HotelCheckId, number> = {
  motor: 30,
  reservar: 15,
  directo: 15,
  movil: 20,
  google: 10,
  portales: 5,
  contacto: 5,
};

const STATUS_VALUE: Record<Exclude<CheckStatus, "unknown">, number> = {
  ok: 1,
  warn: 0.5,
  bad: 0,
};

/** Known booking engines, matched on domains/paths in the HTML. */
export const BOOKING_ENGINES: { name: string; patterns: string[] }[] = [
  { name: "Mews", patterns: ["mews.com", "mews.li"] },
  { name: "Cloudbeds", patterns: ["cloudbeds.com"] },
  {
    name: "SiteMinder",
    patterns: ["thebookingbutton", "siteminder.com", "direct-book.com"],
  },
  { name: "Little Hotelier", patterns: ["littlehotelier"] },
  { name: "SynXis", patterns: ["synxis.com"] },
  { name: "D-EDGE", patterns: ["d-edge.com", "availpro", "fastbooking"] },
  { name: "Roiback", patterns: ["roiback"] },
  { name: "Mirai", patterns: ["reservation.mirai.com", "static.mirai.com"] },
  { name: "Dingus", patterns: ["dingus"] },
  { name: "Neobookings", patterns: ["neobookings"] },
  { name: "Paraty Tech", patterns: ["paratytech", "paraty.es"] },
  { name: "Witbooking", patterns: ["witbooking"] },
  { name: "Hotetec", patterns: ["hotetec"] },
  { name: "Bookassist", patterns: ["bookassist"] },
  { name: "Profitroom", patterns: ["profitroom"] },
  { name: "Avirato", patterns: ["avirato"] },
  { name: "Ulyses", patterns: ["ulyses"] },
  { name: "Simple Booking", patterns: ["simplebooking"] },
  { name: "Omnibees", patterns: ["omnibees"] },
  { name: "iHotelier", patterns: ["ihotelier", "travelclick"] },
  { name: "WebHotelier", patterns: ["webhotelier"] },
  { name: "Beds24", patterns: ["beds24"] },
  { name: "Smoobu", patterns: ["smoobu"] },
  { name: "Lodgify", patterns: ["lodgify"] },
  { name: "Hotelrunner", patterns: ["hotelrunner"] },
];

/** Portals that take a commission: a link to them sends the guest away. */
export const PORTAL_DOMAINS: { name: string; pattern: RegExp }[] = [
  { name: "Booking", pattern: /(^|\.)booking\.com$/ },
  { name: "Expedia", pattern: /(^|\.)expedia\.[a-z.]+$/ },
  { name: "Airbnb", pattern: /(^|\.)airbnb\.[a-z.]+$/ },
  { name: "Hotels.com", pattern: /(^|\.)hotels\.com$/ },
  { name: "Agoda", pattern: /(^|\.)agoda\.com$/ },
];

const BOOK_CTA =
  /\b(reserv(ar|a ahora|e ya|as?)|book(ing)? now|book your stay|disponibilidad|availability|reservations?|réserver|prenota)\b/i;

const DIRECT_ADVANTAGE =
  /(mejor precio|precio garantizado|precio más bajo|best (price|rate)|lowest (price|rate)|descuento (web|online|exclusivo)|exclusiv[oa]s? (en|de) (nuestra|la) web|reserva directa|reservando directamente|book direct|direct booking|oferta web|tarifa web|millor preu)/i;

const HOTEL_SCHEMA_TYPES = new Set([
  "hotel",
  "lodgingbusiness",
  "resort",
  "bedandbreakfast",
  "hostel",
  "motel",
  "campground",
]);

type Link = { href: string; text: string };

const stripTags = (html: string) =>
  html
    .replace(/<script\b[\s\S]*?<\/script\b[^>]*>/gi, " ")
    .replace(/<style\b[\s\S]*?<\/style\b[^>]*>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ");

/** Anchors and buttons with their visible text (and aria-label/value). */
export const extractLinks = (html: string, base: string): Link[] => {
  const links: Link[] = [];
  const anchor = /<a\b([^>]*)>([\s\S]*?)<\/a>/gi;
  for (const m of html.matchAll(anchor)) {
    const attrs = m[1];
    const href = /\bhref\s*=\s*["']([^"']+)["']/i.exec(attrs)?.[1];
    const aria = /\baria-label\s*=\s*["']([^"']+)["']/i.exec(attrs)?.[1] ?? "";
    let abs = "";
    if (href) {
      try {
        abs = new URL(href, base).toString();
      } catch {
        abs = href;
      }
    }
    links.push({ href: abs, text: `${stripTags(m[2])} ${aria}`.trim() });
  }
  const button = /<button\b[^>]*>([\s\S]*?)<\/button>/gi;
  for (const m of html.matchAll(button)) {
    links.push({ href: "", text: stripTags(m[1]).trim() });
  }
  const input = /<input\b[^>]*type\s*=\s*["']submit["'][^>]*>/gi;
  for (const m of html.matchAll(input)) {
    const value = /\bvalue\s*=\s*["']([^"']+)["']/i.exec(m[0])?.[1];
    if (value) links.push({ href: "", text: value });
  }
  return links;
};

const hostOf = (href: string) => {
  try {
    return new URL(href).hostname.toLowerCase();
  } catch {
    return "";
  }
};

const portalOf = (href: string) => {
  const host = hostOf(href);
  return host
    ? PORTAL_DOMAINS.find((p) => p.pattern.test(host))?.name
    : undefined;
};

export const detectEngine = (html: string): string | undefined => {
  const lower = html.toLowerCase();
  return BOOKING_ENGINES.find((e) => e.patterns.some((p) => lower.includes(p)))
    ?.name;
};

/** schema.org types declared in JSON-LD blocks, lower-cased. */
export const schemaTypes = (html: string): string[] => {
  const types: string[] = [];
  const blocks =
    /<script[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script\b[^>]*>/gi;
  const collect = (node: unknown) => {
    if (Array.isArray(node)) return node.forEach(collect);
    if (!node || typeof node !== "object") return;
    const obj = node as Record<string, unknown>;
    const t = obj["@type"];
    for (const v of Array.isArray(t) ? t : [t]) {
      if (typeof v === "string") types.push(v.toLowerCase());
    }
    if (obj["@graph"]) collect(obj["@graph"]);
  };
  for (const m of html.matchAll(blocks)) {
    try {
      collect(JSON.parse(m[1]));
    } catch {
      // Broken JSON-LD: Google ignores it too.
    }
  }
  return types;
};

/** Every check that can be answered from the HTML (all but `movil`). */
export const analyzeHotelHtml = (
  html: string,
  pageUrl: string,
): HotelCheck[] => {
  const links = extractLinks(html, pageUrl);
  const text = stripTags(html);
  const engine = detectEngine(html);

  const ctas = links.filter((l) => BOOK_CTA.test(l.text));
  const ctaPortals = [
    ...new Set(ctas.map((l) => portalOf(l.href)).filter(Boolean)),
  ] as string[];
  const ownCta = ctas.some((l) => !portalOf(l.href));
  const portals = [
    ...new Set(links.map((l) => portalOf(l.href)).filter(Boolean)),
  ] as string[];

  const motor: HotelCheck = engine
    ? { id: "motor", status: "ok", detail: engine }
    : ctaPortals.length > 0 && !ownCta
      ? { id: "motor", status: "bad", detail: ctaPortals.join(", ") }
      : ownCta
        ? { id: "motor", status: "warn" }
        : { id: "motor", status: "bad" };

  const reservar: HotelCheck = {
    id: "reservar",
    status: ownCta ? "ok" : ctaPortals.length > 0 ? "warn" : "bad",
  };

  const directo: HotelCheck = {
    id: "directo",
    status: DIRECT_ADVANTAGE.test(text) ? "ok" : "warn",
  };

  const types = schemaTypes(html);
  const google: HotelCheck = types.some((t) => HOTEL_SCHEMA_TYPES.has(t))
    ? { id: "google", status: "ok" }
    : types.length > 0
      ? { id: "google", status: "warn" }
      : { id: "google", status: "bad" };

  const portales: HotelCheck =
    portals.length > 0
      ? { id: "portales", status: "bad", detail: portals.join(", ") }
      : { id: "portales", status: "ok" };

  const hasPhone = links.some((l) => /^tel:/i.test(l.href));
  const hasWhatsapp = links.some((l) =>
    /(^|\.)(wa\.me|api\.whatsapp\.com|web\.whatsapp\.com)$/.test(
      hostOf(l.href),
    ),
  );
  const contacto: HotelCheck = {
    id: "contacto",
    status: hasPhone || hasWhatsapp ? "ok" : "warn",
    detail:
      [hasPhone && "teléfono", hasWhatsapp && "WhatsApp"]
        .filter(Boolean)
        .join(" y ") || undefined,
  };

  return [motor, reservar, directo, google, portales, contacto];
};

/** Mobile check from the PageSpeed performance score (0–100), if any. */
export const mobileCheck = (score: number | null | undefined): HotelCheck => {
  if (score === null || score === undefined) {
    return { id: "movil", status: "unknown" };
  }
  return {
    id: "movil",
    status: score >= 90 ? "ok" : score >= 50 ? "warn" : "bad",
    detail: String(score),
  };
};

/** Weighted 0–100 score over the checks we could answer. */
export const scoreChecks = (checks: HotelCheck[]): number => {
  let total = 0;
  let max = 0;
  for (const c of checks) {
    if (c.status === "unknown") continue;
    const w = CHECK_WEIGHTS[c.id];
    max += w;
    total += w * STATUS_VALUE[c.status];
  }
  return max === 0 ? 0 : Math.round((total / max) * 100);
};

export const ratingFromHotelScore = (score: number) =>
  score >= 80 ? "good" : score >= 50 ? "needs-improvement" : "poor";

/** Display order: the most important first. */
export const CHECK_ORDER: HotelCheckId[] = [
  "motor",
  "reservar",
  "directo",
  "movil",
  "google",
  "portales",
  "contacto",
];

export const sortChecks = (checks: HotelCheck[]) =>
  [...checks].sort(
    (a, b) => CHECK_ORDER.indexOf(a.id) - CHECK_ORDER.indexOf(b.id),
  );
