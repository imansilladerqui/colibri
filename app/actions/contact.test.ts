import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  send: vi.fn(),
  verifyTurnstileToken: vi.fn(),
}));

vi.mock("resend", () => ({
  Resend: class {
    emails = { send: mocks.send };
  },
}));
vi.mock("@/lib/turnstile", () => ({
  verifyTurnstileToken: mocks.verifyTurnstileToken,
}));

const { sendContactEmail } = await import("@/app/actions/contact");

const valid = {
  name: " Ana ",
  email: " ana@bar.es ",
  message: " Una app de reservas ",
  formStartedAt: 0,
  turnstileToken: "token",
};

beforeEach(() => {
  for (const fn of Object.values(mocks)) fn.mockReset();
  mocks.verifyTurnstileToken.mockResolvedValue(true);
  mocks.send.mockResolvedValue({ error: null });
  vi.stubEnv("RESEND_API_KEY", "test-key");
  vi.stubEnv("NEXT_PUBLIC_CONTACT_EMAIL", "studio@example.com");
  vi.stubEnv("CONTACT_FROM_EMAIL", "web@example.com");
});

describe("sendContactEmail", () => {
  it("emails the studio, with replies going to the visitor", async () => {
    await expect(sendContactEmail(valid)).resolves.toEqual({ success: true });
    expect(mocks.verifyTurnstileToken).toHaveBeenCalledWith("token");
    expect(mocks.send).toHaveBeenCalledExactlyOnceWith({
      from: "web@example.com",
      to: "studio@example.com",
      replyTo: "ana@bar.es",
      subject: "Consulta de Ana — Estudio Colibrí",
      text: "Nombre: Ana\nEmail: ana@bar.es\n\nUna app de reservas",
    });
  });

  it("keeps line breaks out of the subject", async () => {
    await sendContactEmail({ ...valid, name: "Ana\r\nBcc: x@y.es" });
    expect(mocks.send.mock.calls[0][0].subject).toBe(
      "Consulta de Ana Bcc: x@y.es — Estudio Colibrí",
    );
  });

  it.each([
    ["an empty name", { name: " " }],
    ["an empty message", { message: "" }],
    ["a malformed email", { email: "ana@bar" }],
    ["an overlong email", { email: `${"a".repeat(250)}@bar.es` }],
  ])("rejects %s", async (_, change) => {
    await expect(sendContactEmail({ ...valid, ...change })).resolves.toEqual({
      success: false,
      error: "invalid",
    });
    expect(mocks.send).not.toHaveBeenCalled();
  });

  it("pretends success to bots and sends nothing", async () => {
    await expect(
      sendContactEmail({ ...valid, company: "spam" }),
    ).resolves.toEqual({ success: true });
    expect(mocks.send).not.toHaveBeenCalled();
  });

  it("blocks a form sent too fast", async () => {
    await expect(
      sendContactEmail({ ...valid, formStartedAt: Date.now() }),
    ).resolves.toEqual({ success: false, error: "blocked" });
    expect(mocks.send).not.toHaveBeenCalled();
  });

  it("stops when the captcha fails", async () => {
    mocks.verifyTurnstileToken.mockResolvedValue(false);
    await expect(sendContactEmail(valid)).resolves.toEqual({
      success: false,
      error: "captcha_failed",
    });
    expect(mocks.send).not.toHaveBeenCalled();
  });

  it("says so when the email settings are missing", async () => {
    vi.stubEnv("RESEND_API_KEY", "");
    await expect(sendContactEmail(valid)).resolves.toEqual({
      success: false,
      error: "not_configured",
    });
  });

  it.each([
    ["Something broke", "send_failed"],
    [
      "You can only send testing emails to your own email address",
      "testing_sender_restricted",
    ],
  ])("reports a Resend error: %s", async (message, error) => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.send.mockResolvedValue({ error: { message } });
    await expect(sendContactEmail(valid)).resolves.toEqual({
      success: false,
      error,
    });
  });

  it.each(["development", "production"])(
    "names the missing settings only in the %s log",
    async (env) => {
      const log = vi.spyOn(console, "error").mockImplementation(() => {});
      vi.stubEnv("NODE_ENV", env);
      vi.stubEnv("RESEND_API_KEY", "");
      vi.stubEnv("NEXT_PUBLIC_CONTACT_EMAIL", "");
      vi.stubEnv("CONTACT_FROM_EMAIL", "");
      await expect(sendContactEmail(valid)).resolves.toEqual({
        success: false,
        error: "not_configured",
      });
      if (env === "production") expect(log).not.toHaveBeenCalled();
      else
        expect(log).toHaveBeenCalledWith(
          "[sendContactEmail] Missing env:",
          "RESEND_API_KEY, NEXT_PUBLIC_CONTACT_EMAIL, CONTACT_FROM_EMAIL",
        );
    },
  );

  it("does not trip on an error without a message", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.send.mockResolvedValue({ error: { name: "unknown" } });
    await expect(sendContactEmail(valid)).resolves.toEqual({
      success: false,
      error: "send_failed",
    });
  });
});
