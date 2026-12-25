import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ lookup: vi.fn(), fetch: vi.fn() }));
vi.mock("node:dns/promises", () => ({ lookup: mocks.lookup }));
vi.mock("undici", async (original) => ({
  ...(await original<typeof import("undici")>()),
  fetch: mocks.fetch,
}));

const { fetch: realFetch } =
  await vi.importActual<typeof import("undici")>("undici");
const { fetchPublicPage, isPrivateAddress, publicLookup, reachableUrl } =
  await import("./fetch-page");

const html = (body = "<p>hola</p>", status = 200) =>
  new Response(body, {
    status,
    headers: { "content-type": "text/html; charset=utf-8" },
  });

beforeEach(() => {
  mocks.fetch.mockReset();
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
    "::ffff:7f00:1",
    "febf::1",
    "64:ff9b::a00:1",
    "255.255.255.255",
    "not an address",
  ])("blocks %s", (ip) => expect(isPrivateAddress(ip)).toBe(true));

  it.each(["93.184.216.34", "8.8.8.8", "2606:4700::1111"])("allows %s", (ip) =>
    expect(isPrivateAddress(ip)).toBe(false),
  );
});

describe("publicLookup", () => {
  const run = (all: boolean) =>
    new Promise<unknown[]>((done) =>
      publicLookup("hotel.com", { all }, (...args) => done(args)),
    );

  it("hands the socket the very addresses it checked", async () => {
    const addresses = [
      { address: "93.184.216.34", family: 4 },
      { address: "2606:4700::1111", family: 6 },
    ];
    mocks.lookup.mockResolvedValue(addresses);
    await expect(run(true)).resolves.toEqual([null, addresses]);
    await expect(run(false)).resolves.toEqual([null, "93.184.216.34", 4]);
  });

  it("refuses the host if any of its addresses is private", async () => {
    mocks.lookup.mockResolvedValue([
      { address: "93.184.216.34", family: 4 },
      { address: "10.0.0.5", family: 4 },
    ]);
    expect((await run(true))[0]).toMatchObject({ kind: "blocked" });
  });
});

describe("fetchPublicPage", () => {
  it("returns the page HTML", async () => {
    mocks.fetch.mockResolvedValue(html());
    await expect(fetchPublicPage("hotel.com")).resolves.toEqual({
      finalUrl: "https://hotel.com/",
      html: "<p>hola</p>",
    });
  });

  it("follows redirects and checks every hop", async () => {
    mocks.fetch
      .mockResolvedValueOnce(
        new Response(null, {
          status: 301,
          headers: { location: "https://www.hotel.com/es/" },
        }),
      )
      .mockResolvedValueOnce(html());
    const page = await fetchPublicPage("hotel.com");
    expect(page.finalUrl).toBe("https://www.hotel.com/es/");
    expect(mocks.fetch.mock.calls.map((c) => c[0])).toEqual([
      "https://hotel.com/",
      "https://www.hotel.com/es/",
    ]);
  });

  it("never connects to a host that resolves to a private address", async () => {
    mocks.fetch.mockImplementation(realFetch);
    const visits = vi.fn();
    const server = createServer((_, res) => {
      visits();
      res.setHeader("content-type", "text/html").end("secret");
    });
    await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
    const { port } = server.address() as AddressInfo;

    mocks.lookup.mockResolvedValue([{ address: "127.0.0.1", family: 4 }]);
    await expect(
      fetchPublicPage(`http://evil.example:${port}/`),
    ).rejects.toMatchObject({ kind: "blocked" });
    expect(mocks.lookup).toHaveBeenCalledOnce();
    expect(visits).not.toHaveBeenCalled();
    server.close();
  });

  it("refuses redirects to private hosts", async () => {
    mocks.fetch.mockResolvedValue(
      new Response(null, {
        status: 302,
        headers: { location: "http://localhost/admin" },
      }),
    );
    await expect(fetchPublicPage("hotel.com")).rejects.toMatchObject({
      kind: "blocked",
    });
  });

  it("fails on HTTP errors, non-HTML and unresolvable hosts", async () => {
    mocks.fetch.mockResolvedValue(html("x", 500));
    await expect(fetchPublicPage("hotel.com")).rejects.toMatchObject({
      kind: "unreachable",
    });

    mocks.fetch.mockResolvedValue(
      new Response("{}", {
        headers: { "content-type": "application/json" },
      }),
    );
    await expect(fetchPublicPage("hotel.com")).rejects.toMatchObject({
      kind: "not_html",
    });

    mocks.fetch.mockImplementation(realFetch);
    mocks.lookup.mockRejectedValue(new Error("ENOTFOUND"));
    await expect(fetchPublicPage("nope.example")).rejects.toMatchObject({
      kind: "unreachable",
      message: "DNS lookup failed for nope.example",
    });
  });

  it("falls back to http when https can't connect", async () => {
    mocks.fetch
      .mockRejectedValueOnce(new TypeError("fetch failed"))
      .mockResolvedValueOnce(html());
    await expect(fetchPublicPage("hotel.com")).resolves.toMatchObject({
      finalUrl: "http://hotel.com/",
    });
    expect(mocks.fetch.mock.calls.map((c) => c[0])).toEqual([
      "https://hotel.com/",
      "http://hotel.com/",
    ]);
    await expect(reachableUrl("https://hotel.com/")).resolves.toBe(
      "https://hotel.com/",
    );
  });

  it("reports sites that turn automated visits away", async () => {
    mocks.fetch.mockResolvedValue(html("Access Denied", 403));
    await expect(fetchPublicPage("nh-hotels.com")).rejects.toMatchObject({
      kind: "protected",
    });
  });

  it("finds the address PageSpeed should use", async () => {
    mocks.fetch
      .mockRejectedValueOnce(new TypeError("fetch failed"))
      .mockResolvedValueOnce(html());
    await expect(reachableUrl("https://hotel.com/")).resolves.toBe(
      "http://hotel.com/",
    );
    mocks.fetch.mockRejectedValue(new TypeError("down"));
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
    mocks.fetch.mockRejectedValue(new Error("reset"));
    await expect(fetchPublicPage("hotel.com")).rejects.toMatchObject({
      kind: "unreachable",
    });
  });
});
