import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ lookup: vi.fn() }));
vi.mock("node:dns/promises", () => ({ lookup: mocks.lookup }));

const { fetchPublicPage, isPrivateAddress, reachableUrl, FetchPageError } =
  await import("./fetch-page");

const html = (body = "<p>hola</p>", status = 200) =>
  new Response(body, {
    status,
    headers: { "content-type": "text/html; charset=utf-8" },
  });

beforeEach(() => {
  mocks.lookup.mockReset();
  mocks.lookup.mockResolvedValue([{ address: "93.184.216.34", family: 4 }]);
});

describe("isPrivateAddress", () => {
  it.each([
    "127.0.0.1",
    "10.1.2.3",
    "172.20.0.1",
    "192.168.1.1",
    "169.254.169.254",
    "100.64.0.1",
    "0.0.0.0",
    "::1",
    "fd00::1",
    "fe80::1",
    "::ffff:10.0.0.1",
  ])("blocks %s", (ip) => expect(isPrivateAddress(ip)).toBe(true));

  it.each(["93.184.216.34", "8.8.8.8", "2606:4700::1111"])("allows %s", (ip) =>
    expect(isPrivateAddress(ip)).toBe(false),
  );
});

describe("fetchPublicPage", () => {
  it("returns the page HTML", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(html()));
    await expect(fetchPublicPage("hotel.com")).resolves.toEqual({
      finalUrl: "https://hotel.com/",
      html: "<p>hola</p>",
    });
  });

  it("follows redirects and checks every hop", async () => {
    const fetchSpy = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(null, {
          status: 301,
          headers: { location: "https://www.hotel.com/es/" },
        }),
      )
      .mockResolvedValueOnce(html());
    vi.stubGlobal("fetch", fetchSpy);
    const page = await fetchPublicPage("hotel.com");
    expect(page.finalUrl).toBe("https://www.hotel.com/es/");
    expect(mocks.lookup).toHaveBeenCalledTimes(2);
  });

  it("refuses hosts that resolve to a private address", async () => {
    mocks.lookup.mockResolvedValue([{ address: "10.0.0.5", family: 4 }]);
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    await expect(fetchPublicPage("evil.example")).rejects.toMatchObject({
      kind: "blocked",
    });
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("refuses redirects to private hosts", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(null, {
          status: 302,
          headers: { location: "http://localhost/admin" },
        }),
      ),
    );
    await expect(fetchPublicPage("hotel.com")).rejects.toMatchObject({
      kind: "blocked",
    });
  });

  it("fails on HTTP errors, non-HTML and unresolvable hosts", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(html("x", 500)));
    await expect(fetchPublicPage("hotel.com")).rejects.toMatchObject({
      kind: "unreachable",
    });

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response("{}", {
          headers: { "content-type": "application/json" },
        }),
      ),
    );
    await expect(fetchPublicPage("hotel.com")).rejects.toMatchObject({
      kind: "not_html",
    });

    mocks.lookup.mockRejectedValue(new Error("ENOTFOUND"));
    await expect(fetchPublicPage("nope.example")).rejects.toBeInstanceOf(
      FetchPageError,
    );
  });

  it("falls back to http when https can't connect", async () => {
    const fetchSpy = vi
      .fn()
      .mockRejectedValueOnce(new TypeError("fetch failed"))
      .mockResolvedValueOnce(html());
    vi.stubGlobal("fetch", fetchSpy);
    await expect(fetchPublicPage("hotel.com")).resolves.toMatchObject({
      finalUrl: "http://hotel.com/",
    });
    expect(fetchSpy.mock.calls.map((c) => c[0])).toEqual([
      "https://hotel.com/",
      "http://hotel.com/",
    ]);
    await expect(reachableUrl("https://hotel.com/")).resolves.toBe(
      "https://hotel.com/",
    );
  });

  it("reports sites that turn automated visits away", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(html("Access Denied", 403)),
    );
    await expect(fetchPublicPage("nh-hotels.com")).rejects.toMatchObject({
      kind: "protected",
    });
  });

  it("finds the address PageSpeed should use", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockRejectedValueOnce(new TypeError("fetch failed"))
        .mockResolvedValueOnce(html()),
    );
    await expect(reachableUrl("https://hotel.com/")).resolves.toBe(
      "http://hotel.com/",
    );
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("down")));
    await expect(reachableUrl("https://hotel.com/")).resolves.toBe(
      "https://hotel.com/",
    );
    await expect(reachableUrl("http://hotel.com/")).resolves.toBe(
      "http://hotel.com/",
    );
  });

  it("rejects invalid input and network errors", async () => {
    await expect(fetchPublicPage("localhost")).rejects.toMatchObject({
      kind: "blocked",
    });
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("reset")));
    await expect(fetchPublicPage("hotel.com")).rejects.toMatchObject({
      kind: "unreachable",
    });
  });
});
