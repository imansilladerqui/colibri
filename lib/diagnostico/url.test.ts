import { describe, expect, it } from "vitest";
import { displayHost, normalizeUrl } from "@/lib/diagnostico/url";

describe("normalizeUrl", () => {
  it.each([
    ["tunegocio.es", "https://tunegocio.es/"],
    ["  www.tunegocio.es  ", "https://www.tunegocio.es/"],
    ["http://tunegocio.es", "http://tunegocio.es/"],
    ["HTTPS://TuNegocio.ES/Carta", "https://tunegocio.es/Carta"],
    ["https://tunegocio.es/#reservas", "https://tunegocio.es/"],
    ["tunegocio.es/menu?dia=lunes", "https://tunegocio.es/menu?dia=lunes"],
  ])("accepts %s", (input, expected) => {
    expect(normalizeUrl(input)).toBe(expected);
  });

  it.each([
    ["empty", ""],
    ["spaces", "   "],
    ["no dot", "localhost"],
    ["localhost with port", "http://localhost:3000"],
    ["loopback", "127.0.0.1"],
    ["private 10.x", "10.0.0.5"],
    ["private 192.168.x", "192.168.1.10"],
    ["private 172.16-31.x", "172.20.0.1"],
    ["any raw IPv4", "8.8.8.8"],
    ["IPv6", "http://[::1]/"],
    [".local host", "printer.local"],
    [".internal host", "api.internal"],
    ["credentials", "https://user:pass@tunegocio.es"],
    ["other scheme", "ftp://tunegocio.es"],
    ["javascript scheme", "javascript:alert(1)"],
    ["garbage", "not a url at all"],
    ["too long", `https://a.es/${"x".repeat(2100)}`],
  ])("rejects %s", (_label, input) => {
    expect(normalizeUrl(input)).toBeNull();
  });
});

describe("displayHost", () => {
  it("strips the www. prefix", () => {
    expect(displayHost("https://www.tunegocio.es/carta")).toBe("tunegocio.es");
  });

  it("returns the input when it is not a URL", () => {
    expect(displayHost("nope")).toBe("nope");
  });
});
