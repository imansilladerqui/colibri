import { beforeEach, describe, expect, it, vi } from "vitest";
import { issue, report } from "@/tests/fixtures/psi";
import { notifyLeadOnTelegram } from "@/lib/diagnostico/telegram";

describe("notifyLeadOnTelegram", () => {
  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("does nothing when Telegram is not configured", async () => {
    vi.stubEnv("TELEGRAM_BOT_TOKEN", "");
    vi.stubEnv("TELEGRAM_CHAT_ID", "123");
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    await expect(
      notifyLeadOnTelegram({ report: report(), email: "a@b.es" }),
    ).resolves.toBe(false);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("warns when only one of the two variables is set", async () => {
    vi.stubEnv("TELEGRAM_BOT_TOKEN", "bot-token");
    vi.stubEnv("TELEGRAM_CHAT_ID", "");
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    await expect(
      notifyLeadOnTelegram({ report: report(), email: "a@b.es" }),
    ).resolves.toBe(false);
    expect(warn).toHaveBeenCalled();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("posts an HTML message with the lead to the configured chat", async () => {
    vi.stubEnv("TELEGRAM_BOT_TOKEN", "bot-token");
    vi.stubEnv("TELEGRAM_CHAT_ID", "-100123");
    const fetchSpy = vi.fn().mockResolvedValue(new Response("{}"));
    vi.stubGlobal("fetch", fetchSpy);

    await expect(
      notifyLeadOnTelegram({
        report: report({ issues: [issue({ title: "<b>JS</b> & más" })] }),
        email: "ana@bar.es",
        name: "Ana",
      }),
    ).resolves.toBe(true);

    const [url, init] = fetchSpy.mock.calls[0];
    expect(url).toBe("https://api.telegram.org/botbot-token/sendMessage");
    const body = JSON.parse(init.body);
    expect(body.chat_id).toBe("-100123");
    expect(body.parse_mode).toBe("HTML");
    expect(body.text).toContain("Nuevo lead del diagnóstico");
    expect(body.text).toContain("ana@bar.es · Ana");
    expect(body.text).toContain("Nota global: 62/100");
    expect(body.text).toContain("Experiencia real: sin datos");
    expect(body.text).toContain("Sin datos CrUX");
    expect(body.text).toContain("&lt;b&gt;JS&lt;/b&gt; &amp; más");
  });

  it("returns false when Telegram rejects the message", async () => {
    vi.stubEnv("TELEGRAM_BOT_TOKEN", "t");
    vi.stubEnv("TELEGRAM_CHAT_ID", "1");
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response("bad", { status: 400 })),
    );
    await expect(
      notifyLeadOnTelegram({ report: report(), email: "a@b.es" }),
    ).resolves.toBe(false);
  });

  it("never throws on network errors", async () => {
    vi.stubEnv("TELEGRAM_BOT_TOKEN", "t");
    vi.stubEnv("TELEGRAM_CHAT_ID", "1");
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
    await expect(
      notifyLeadOnTelegram({ report: report(), email: "a@b.es" }),
    ).resolves.toBe(false);
  });
});
