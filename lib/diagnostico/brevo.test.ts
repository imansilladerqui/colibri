import { beforeEach, describe, expect, it, vi } from "vitest";
import { report } from "@/tests/fixtures/psi";
import { saveLeadToBrevo } from "@/lib/diagnostico/brevo";

const bodyOf = (call: unknown[]) =>
  JSON.parse((call[1] as RequestInit).body as string);

describe("saveLeadToBrevo", () => {
  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.stubEnv("BREVO_API_KEY", "xkeysib-test");
    vi.stubEnv("BREVO_LIST_ID", "7");
  });

  it("does nothing without an API key", async () => {
    vi.stubEnv("BREVO_API_KEY", "");
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    await expect(
      saveLeadToBrevo({ report: report(), email: "a@b.es" }),
    ).resolves.toBe(false);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("upserts the contact into the list with the diagnosis attributes", async () => {
    const fetchSpy = vi
      .fn()
      .mockResolvedValue(new Response(null, { status: 201 }));
    vi.stubGlobal("fetch", fetchSpy);

    await expect(
      saveLeadToBrevo({ report: report(), email: "ana@bar.es", name: "Ana" }),
    ).resolves.toBe(true);

    const [url, init] = fetchSpy.mock.calls[0];
    expect(url).toBe("https://api.brevo.com/v3/contacts");
    expect(init.method).toBe("POST");
    expect(init.headers["api-key"]).toBe("xkeysib-test");
    expect(bodyOf(fetchSpy.mock.calls[0])).toEqual({
      email: "ana@bar.es",
      updateEnabled: true,
      listIds: [7],
      attributes: {
        NOMBRE: "Ana",
        WEB: "https://example.com/",
        NOTA_DIAGNOSTICO: 62,
        FECHA_DIAGNOSTICO: "2026-12-11",
      },
    });
  });

  it("treats an update of an existing contact (204) as success", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response(null, { status: 204 })),
    );
    await expect(
      saveLeadToBrevo({ report: report(), email: "a@b.es" }),
    ).resolves.toBe(true);
  });

  it.each([
    ["", "missing"],
    ["abc", "not a number"],
    ["0", "zero"],
  ])("omits listIds when BREVO_LIST_ID is %s (%s)", async (value) => {
    vi.stubEnv("BREVO_LIST_ID", value);
    const fetchSpy = vi
      .fn()
      .mockResolvedValue(new Response(null, { status: 201 }));
    vi.stubGlobal("fetch", fetchSpy);
    await saveLeadToBrevo({ report: report(), email: "a@b.es" });
    expect(bodyOf(fetchSpy.mock.calls[0])).not.toHaveProperty("listIds");
  });

  it("retries without custom attributes when Brevo does not know them yet", async () => {
    const fetchSpy = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            code: "invalid_parameter",
            message: "Attribute not found",
          }),
          {
            status: 400,
          },
        ),
      )
      .mockResolvedValueOnce(new Response(null, { status: 201 }));
    vi.stubGlobal("fetch", fetchSpy);

    await expect(
      saveLeadToBrevo({ report: report(), email: "a@b.es", name: "Ana" }),
    ).resolves.toBe(true);
    expect(fetchSpy).toHaveBeenCalledTimes(2);
    expect(bodyOf(fetchSpy.mock.calls[1]).attributes).toEqual({
      NOMBRE: "Ana",
      WEB: "https://example.com/",
    });
  });

  it("returns false when Brevo rejects the request (e.g. unknown IP)", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ code: "unauthorized" }), {
          status: 401,
        }),
      ),
    );
    await expect(
      saveLeadToBrevo({ report: report(), email: "a@b.es" }),
    ).resolves.toBe(false);
    expect(console.error).toHaveBeenCalled();
  });

  it("never throws on network errors", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
    await expect(
      saveLeadToBrevo({ report: report(), email: "a@b.es" }),
    ).resolves.toBe(false);
  });
});
