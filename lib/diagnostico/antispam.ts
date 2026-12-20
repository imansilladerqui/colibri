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
