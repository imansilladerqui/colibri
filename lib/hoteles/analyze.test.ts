import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  fetchPublicPage: vi.fn(),
  analyzeUrl: vi.fn(),
}));

vi.mock("@/lib/hoteles/fetch-page", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/hoteles/fetch-page")>()),
  fetchPublicPage: mocks.fetchPublicPage,
}));
vi.mock("@/lib/diagnostico/psi", () => ({ analyzeUrl: mocks.analyzeUrl }));

const { analyzeHotel, clearHotelCache, HotelAnalysisError } =
  await import("./analyze");
const { FetchPageError } = await import("@/lib/hoteles/fetch-page");

const HTML = `<a href="https://app.mews.com/x">Reservar</a><a href="tel:1">Tel</a>`;

beforeEach(() => {
  clearHotelCache();
  mocks.fetchPublicPage.mockReset();
  mocks.analyzeUrl.mockReset();
  mocks.fetchPublicPage.mockResolvedValue({
    finalUrl: "https://www.hotel.com/",
    html: HTML,
  });
  mocks.analyzeUrl.mockResolvedValue({
    areas: [{ id: "velocidad", score: 72 }],
  });
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
});

describe("analyzeHotel", () => {
  it("combines the HTML checks with PageSpeed and caches the result", async () => {
    const report = await analyzeHotel("https://hotel.com/");
    expect(report.host).toBe("hotel.com");
    expect(report.checks.map((c) => c.id)).toEqual([
      "motor",
      "reservar",
      "directo",
      "movil",
      "google",
      "portales",
      "contacto",
    ]);
    expect(report.checks.find((c) => c.id === "movil")).toMatchObject({
      status: "warn",
      detail: "72",
    });
    expect(report.score).toBeGreaterThan(0);

    await analyzeHotel("https://hotel.com/");
    expect(mocks.fetchPublicPage).toHaveBeenCalledTimes(1);
  });

  it("still answers when PageSpeed fails", async () => {
    mocks.analyzeUrl.mockRejectedValue(new Error("quota"));
    const report = await analyzeHotel("https://hotel.com/");
    expect(report.checks.find((c) => c.id === "movil")?.status).toBe("unknown");
  });

  it("retries PageSpeed over http when the site has no https", async () => {
    mocks.fetchPublicPage.mockResolvedValue({
      finalUrl: "http://hotel.com/",
      html: HTML,
    });
    mocks.analyzeUrl
      .mockRejectedValueOnce(new Error("unreachable"))
      .mockResolvedValueOnce({ areas: [{ id: "velocidad", score: 95 }] });
    const report = await analyzeHotel("https://hotel.com/");
    expect(mocks.analyzeUrl).toHaveBeenLastCalledWith("http://hotel.com/");
    expect(report.checks.find((c) => c.id === "movil")?.status).toBe("ok");
  });

  it("tells bot-protected sites apart", async () => {
    mocks.fetchPublicPage.mockRejectedValue(new FetchPageError("protected"));
    await expect(analyzeHotel("https://nh.com/")).rejects.toMatchObject({
      kind: "protected",
    });
  });

  it("fails when the page can't be opened", async () => {
    mocks.fetchPublicPage.mockRejectedValue(new FetchPageError("unreachable"));
    await expect(analyzeHotel("https://hotel.com/")).rejects.toMatchObject({
      kind: "unreachable",
    });
    mocks.fetchPublicPage.mockRejectedValue(new Error("boom"));
    await expect(analyzeHotel("https://other.com/")).rejects.toBeInstanceOf(
      HotelAnalysisError,
    );
  });

  it("analyzes again after an hour", async () => {
    vi.useFakeTimers();
    await analyzeHotel("https://hotel.com/");
    vi.advanceTimersByTime(61 * 60 * 1000);
    await analyzeHotel("https://hotel.com/");
    expect(mocks.fetchPublicPage).toHaveBeenCalledTimes(2);
    vi.useRealTimers();
  });

  it("forgets the oldest hotel when the cache is full", async () => {
    for (let i = 0; i <= 200; i++) await analyzeHotel(`https://h${i}.com/`);
    mocks.fetchPublicPage.mockClear();
    await analyzeHotel("https://h1.com/");
    expect(mocks.fetchPublicPage).not.toHaveBeenCalled();
    await analyzeHotel("https://h0.com/");
    expect(mocks.fetchPublicPage).toHaveBeenCalledOnce();
  });
});
