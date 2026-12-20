import "server-only";

/**
 * Verifies a Cloudflare Turnstile token, for the contact form and /diagnostico.
 * Without TURNSTILE_SECRET_KEY the check only passes outside production, so a
 * deploy that lost the key rejects submissions instead of letting bots in.
 */
export const verifyTurnstileToken = async (
  token: string | undefined,
): Promise<boolean> => {
  const secret = process.env.TURNSTILE_SECRET_KEY?.trim();
  if (!secret) {
    if (process.env.NODE_ENV === "production") {
      console.error("[turnstile] TURNSTILE_SECRET_KEY not set: rejecting");
      return false;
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
