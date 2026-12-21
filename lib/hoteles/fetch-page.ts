import "server-only";

import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { normalizeUrl } from "@/lib/diagnostico/url";

const MAX_REDIRECTS = 5;
const MAX_BYTES = 1_500_000;
const TIMEOUT_MS = 10_000;
const USER_AGENT =
  "Mozilla/5.0 (compatible; ColibriDiagnostico/1.0; +https://www.estudiocolibri.es/hoteles/diagnostico)";

export class FetchPageError extends Error {
  constructor(
    public readonly kind: "unreachable" | "blocked" | "not_html" | "protected",
    message?: string,
  ) {
    super(message ?? kind);
  }
}

/** True for loopback, private, link-local, CGNAT and unspecified addresses. */
export const isPrivateAddress = (address: string): boolean => {
  const v4 = address.startsWith("::ffff:") ? address.slice(7) : address;
  if (isIP(v4) === 4) {
    const [a, b] = v4.split(".").map(Number);
    return (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      a >= 224
    );
  }
  const v6 = address.toLowerCase();
  return (
    v6 === "::" ||
    v6 === "::1" ||
    v6.startsWith("fc") ||
    v6.startsWith("fd") ||
    v6.startsWith("fe80")
  );
};

/** Rejects URLs whose host resolves to a private address (SSRF guard). */
const assertPublic = async (url: string) => {
  const host = new URL(url).hostname;
  let addresses: { address: string }[];
  try {
    addresses = await lookup(host, { all: true });
  } catch {
    throw new FetchPageError("unreachable", `DNS lookup failed for ${host}`);
  }
  if (
    addresses.length === 0 ||
    addresses.some((a) => isPrivateAddress(a.address))
  ) {
    throw new FetchPageError(
      "blocked",
      `${host} resolves to a private address`,
    );
  }
};

const readCapped = async (response: Response): Promise<string> => {
  const reader = response.body?.getReader();
  if (!reader) return "";
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (size < MAX_BYTES) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    size += value.byteLength;
  }
  await reader.cancel().catch(() => {});
  return new TextDecoder().decode(Buffer.concat(chunks).subarray(0, MAX_BYTES));
};

/** Thrown when the server can't be reached at all (refused, TLS, DNS…). */
class ConnectionError extends FetchPageError {
  constructor(message: string) {
    super("unreachable", message);
  }
}

const fetchFrom = async (
  start: string,
): Promise<{ finalUrl: string; html: string }> => {
  let url = start;
  const signal = AbortSignal.timeout(TIMEOUT_MS);

  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    await assertPublic(url);
    let response: Response;
    try {
      response = await fetch(url, {
        redirect: "manual",
        signal,
        headers: {
          "user-agent": USER_AGENT,
          accept: "text/html,application/xhtml+xml",
          "accept-language": "es-ES,es;q=0.9,en;q=0.6",
        },
      });
    } catch (error) {
      throw hop === 0
        ? new ConnectionError(String(error))
        : new FetchPageError("unreachable", String(error));
    }

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get("location");
      const next: string | null = location
        ? normalizeUrl(new URL(location, url).toString())
        : null;
      if (!next) throw new FetchPageError("blocked", "bad redirect");
      url = next;
      continue;
    }
    // Bot protection (Akamai, Cloudflare…) turning automated visits away.
    if ([401, 403, 429].includes(response.status)) {
      throw new FetchPageError("protected", `HTTP ${response.status}`);
    }
    if (!response.ok) {
      throw new FetchPageError("unreachable", `HTTP ${response.status}`);
    }
    const type = response.headers.get("content-type") ?? "";
    if (!/html/i.test(type)) throw new FetchPageError("not_html", type);
    return { finalUrl: url, html: await readCapped(response) };
  }
  throw new FetchPageError("unreachable", "too many redirects");
};

/** "https://hotel.com/x" → "http://hotel.com/x"; null if it isn't https. */
export const httpFallback = (url: string): string | null =>
  url.startsWith("https://") ? `http://${url.slice("https://".length)}` : null;

/**
 * Downloads a public web page's HTML, following redirects by hand so every
 * hop is checked: public http(s) only, no private addresses, 10 s, 1.5 MB.
 * Accepts the address with or without http(s)://: if https can't connect
 * (no certificate, port closed), it tries plain http.
 */
export const fetchPublicPage = async (
  input: string,
): Promise<{ finalUrl: string; html: string }> => {
  const url = normalizeUrl(input);
  if (!url) throw new FetchPageError("blocked", "invalid url");
  try {
    return await fetchFrom(url);
  } catch (error) {
    const http = httpFallback(url);
    if (!(error instanceof ConnectionError) || !http) throw error;
    return fetchFrom(http);
  }
};

/**
 * The address PageSpeed should analyze: the same one, or its http:// version
 * when https doesn't connect but http answers. Never throws.
 */
export const reachableUrl = async (url: string): Promise<string> => {
  const http = httpFallback(url);
  if (!http) return url;
  try {
    const page = await fetchPublicPage(url);
    return page.finalUrl;
  } catch {
    return url;
  }
};
