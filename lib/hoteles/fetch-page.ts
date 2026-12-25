import "server-only";

import { lookup } from "node:dns/promises";
import { BlockList, isIP, type LookupFunction } from "node:net";
import { Agent, fetch, type Response } from "undici";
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

const PRIVATE_RANGES = new BlockList();
for (const [net, prefix] of [
  ["0.0.0.0", 8], // unspecified
  ["10.0.0.0", 8],
  ["100.64.0.0", 10], // carrier-grade NAT
  ["127.0.0.0", 8], // loopback
  ["169.254.0.0", 16], // link-local, cloud metadata
  ["172.16.0.0", 12],
  ["192.0.0.0", 24],
  ["192.168.0.0", 16],
  ["198.18.0.0", 15], // network tests
  ["224.0.0.0", 3], // multicast, reserved, broadcast
] as const)
  PRIVATE_RANGES.addSubnet(net, prefix, "ipv4");
for (const [net, prefix] of [
  ["::", 127], // unspecified and loopback
  ["64:ff9b::", 96], // IPv4 behind NAT64
  ["64:ff9b:1::", 48],
  ["2002::", 16], // IPv4 behind 6to4
  ["fc00::", 7], // private
  ["fe80::", 10], // link-local
  ["fec0::", 10],
  ["ff00::", 8], // multicast
] as const)
  PRIVATE_RANGES.addSubnet(net, prefix, "ipv6");

/** True for any address that is not a public one, or not an address at all. */
export const isPrivateAddress = (address: string): boolean => {
  const family = isIP(address);
  if (family === 0) return true;
  return PRIVATE_RANGES.check(address, family === 4 ? "ipv4" : "ipv6");
};

/**
 * The DNS lookup of every connection (SSRF guard). The address checked here is
 * the one the socket connects to: nothing resolves the host a second time, so
 * a domain cannot answer with a public address first and a private one later.
 */
export const publicLookup: LookupFunction = (host, options, callback) => {
  lookup(host, { ...options, all: true }).then(
    (addresses) => {
      if (
        addresses.length === 0 ||
        addresses.some((a) => isPrivateAddress(a.address))
      ) {
        const error = new FetchPageError(
          "blocked",
          `${host} resolves to a private address`,
        );
        return callback(error, "", 0);
      }
      if (options.all) return callback(null, addresses);
      callback(null, addresses[0].address, addresses[0].family);
    },
    () =>
      callback(
        new FetchPageError("unreachable", `DNS lookup failed for ${host}`),
        "",
        0,
      ),
  );
};

const publicOnly = new Agent({ connect: { lookup: publicLookup } });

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
    // Sockets skip the lookup for a bare IP address.
    if (isIP(new URL(url).hostname.replace(/^\[|\]$/g, ""))) {
      throw new FetchPageError("blocked", "bare IP address");
    }
    let response: Response;
    try {
      response = await fetch(url, {
        dispatcher: publicOnly,
        redirect: "manual",
        signal,
        headers: {
          "user-agent": USER_AGENT,
          accept: "text/html,application/xhtml+xml",
          "accept-language": "es-ES,es;q=0.9,en;q=0.6",
        },
      });
    } catch (error) {
      // The lookup's own verdict, wrapped by fetch.
      if (error instanceof Error && error.cause instanceof FetchPageError) {
        throw error.cause;
      }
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
