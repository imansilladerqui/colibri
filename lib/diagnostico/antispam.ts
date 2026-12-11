import "server-only";

const MIN_FORM_MS = 2_000;

export type AntispamInput = {
  /** Honeypot field: real users never fill it. */
  company?: string;
  formStartedAt?: number;
};

export type AntispamResult =
  | { ok: true }
  | { ok: false; reason: "honeypot" | "timing" };

export const checkAntispam = (
  input: AntispamInput,
  now = Date.now(),
): AntispamResult => {
  if (input.company?.trim()) return { ok: false, reason: "honeypot" };
  if (
    typeof input.formStartedAt === "number" &&
    now - input.formStartedAt < MIN_FORM_MS
  ) {
    return { ok: false, reason: "timing" };
  }
  return { ok: true };
};

/**
 * Verifies a Cloudflare Turnstile token. When Turnstile is not configured the
 * check passes (with a warning in production), so set TURNSTILE_SECRET_KEY
 * before launch to protect the PageSpeed quota.
 */
export const verifyTurnstileToken = async (
  token: string | undefined,
): Promise<boolean> => {
  const secret = process.env.TURNSTILE_SECRET_KEY?.trim();
  if (!secret) {
    if (process.env.NODE_ENV === "production") {
      console.warn(
        "[turnstile] TURNSTILE_SECRET_KEY not set: bot check skipped",
      );
    }
    return true;
  }
  if (!token?.trim()) return false;

  const response = await fetch(
    "https://challenges.cloudflare.com/turnstile/v0/siteverify",
    {
      method: "POST",
      body: new URLSearchParams({ secret, response: token }),
    },
  );
  if (!response.ok) return false;

  const result = (await response.json()) as { success?: boolean };
  return result.success === true;
};
