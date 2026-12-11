const PRIVATE_HOST =
  /^(localhost|.*\.local|.*\.internal|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|0\.0\.0\.0|\[)/i;

/**
 * Turns what a visitor typed ("tunegocio.es", "https://tunegocio.es/#ofertas")
 * into a canonical public http(s) URL, or null if it is not one.
 */
export const normalizeUrl = (input: string): string | null => {
  const raw = input?.trim();
  if (!raw || raw.length > 2048) return null;

  const withScheme = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;

  let url: URL;
  try {
    url = new URL(withScheme);
  } catch {
    return null;
  }

  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  if (url.username || url.password) return null;

  const host = url.hostname.toLowerCase();
  if (!host.includes(".") || PRIVATE_HOST.test(host)) return null;
  if (/^\d+\.\d+\.\d+\.\d+$/.test(host)) return null;

  url.hash = "";
  url.hostname = host;
  return url.toString();
};

export const displayHost = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
};
