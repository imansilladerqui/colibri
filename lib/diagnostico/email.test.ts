import { beforeEach, describe, expect, it, vi } from "vitest";
import { issue, report } from "@/tests/fixtures/psi";

const send = vi.fn();

vi.mock("resend", () => ({
  Resend: class {
    emails = { send };
  },
}));

const { sendLeadEmails } = await import("@/lib/diagnostico/email");

const configure = () => {
  vi.stubEnv("RESEND_API_KEY", "re_test");
  vi.stubEnv("CONTACT_FROM_EMAIL", "Estudio Colibrí <hola@estudiocolibri.es>");
  vi.stubEnv("NEXT_PUBLIC_CONTACT_EMAIL", "hola@estudiocolibri.es");
  vi.stubEnv("LEADS_INBOX_EMAIL", "");
};

describe("sendLeadEmails", () => {
  beforeEach(() => {
    send.mockReset();
    send.mockResolvedValue({ data: { id: "1" }, error: null });
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("is not configured without Resend credentials and sends nothing", async () => {
    vi.stubEnv("RESEND_API_KEY", "");
    vi.stubEnv("CONTACT_FROM_EMAIL", "");
    await expect(
      sendLeadEmails({ report: report(), email: "ana@bar.es" }),
    ).resolves.toEqual({ ok: false, error: "not_configured" });
    expect(send).not.toHaveBeenCalled();
  });

  it("sends the report to the visitor and the lead to the studio", async () => {
    configure();
    await expect(
      sendLeadEmails({ report: report(), email: "ana@bar.es", name: "Ana" }),
    ).resolves.toEqual({ ok: true });

    expect(send).toHaveBeenCalledTimes(2);
    const [toLead, toStudio] = send.mock.calls.map((c) => c[0]);

    expect(toLead).toMatchObject({
      to: "ana@bar.es",
      replyTo: "hola@estudiocolibri.es",
      subject: "Tu diagnóstico web: example.com (62/100)",
    });
    expect(toLead.html).toContain("Hola Ana,");
    expect(toLead.html).not.toContain("Reservar 20 minutos");

    expect(toStudio).toMatchObject({
      to: "hola@estudiocolibri.es",
      replyTo: "ana@bar.es",
      subject: "Lead diagnóstico: example.com — 62/100",
    });
    expect(toStudio.text).toContain("Email: ana@bar.es");
    expect(toStudio.text).toContain("Nombre: Ana");
    expect(toStudio.text).toContain("Experiencia real: sin datos");
    expect(toStudio.text).toContain("Sin datos de usuarios reales (CrUX)");
    expect(toStudio.text).toContain(
      "[ALTA] Reduce el JavaScript que no se usa",
    );
  });

  it("routes leads to LEADS_INBOX_EMAIL when set", async () => {
    configure();
    vi.stubEnv("LEADS_INBOX_EMAIL", "leads@estudiocolibri.es");
    await sendLeadEmails({ report: report(), email: "ana@bar.es" });
    expect(send.mock.calls[1][0].to).toBe("leads@estudiocolibri.es");
    expect(send.mock.calls[0][0].replyTo).toBe("leads@estudiocolibri.es");
  });

  it("escapes visitor-controlled text in the HTML email", async () => {
    configure();
    await sendLeadEmails({
      report: report({
        issues: [
          issue({
            title: "<img src=x onerror=alert(1)>",
            business: 'a "quoted" & <b>',
          }),
        ],
      }),
      email: "ana@bar.es",
      name: "<script>alert(1)</script>",
    });
    const html: string = send.mock.calls[0][0].html;
    expect(html).not.toContain("<script>");
    expect(html).not.toContain("<img src=x");
    expect(html).toContain("&lt;script&gt;");
    expect(html).toContain("a &quot;quoted&quot; &amp; &lt;b&gt;");
  });

  it("greets generically without a name and lists field data when present", async () => {
    configure();
    await sendLeadEmails({
      report: report({
        field: {
          source: "url",
          metrics: [
            {
              id: "INP",
              label: "Respuesta",
              value: 300,
              display: "300 ms",
              rating: "needs-improvement",
            },
          ],
        },
      }),
      email: "ana@bar.es",
    });
    expect(send.mock.calls[0][0].html).toContain("Hola,");
    expect(send.mock.calls[1][0].text).toContain(
      "Usuarios reales (URL): INP 300 ms",
    );
    expect(send.mock.calls[1][0].text).not.toContain("Nombre:");
  });

  it("fails when the visitor's email could not be sent", async () => {
    configure();
    send
      .mockResolvedValueOnce({
        data: null,
        error: { message: "domain not verified" },
      })
      .mockResolvedValueOnce({ data: { id: "2" }, error: null });
    await expect(
      sendLeadEmails({ report: report(), email: "ana@bar.es" }),
    ).resolves.toEqual({ ok: false, error: "send_failed" });
  });

  it("still succeeds if only the studio notification fails", async () => {
    configure();
    send
      .mockResolvedValueOnce({ data: { id: "1" }, error: null })
      .mockResolvedValueOnce({ data: null, error: { message: "boom" } });
    await expect(
      sendLeadEmails({ report: report(), email: "ana@bar.es" }),
    ).resolves.toEqual({ ok: true });
    expect(console.error).toHaveBeenCalled();
  });
});
