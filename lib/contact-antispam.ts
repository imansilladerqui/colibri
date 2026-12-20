export type ContactAntispamInput = {
  name: string;
  email: string;
  message: string;
  company?: string;
  formStartedAt?: number;
};

export type AntispamRejectReason = "honeypot" | "timing" | "content";

export type AntispamCheckResult =
  | { ok: true }
  | { ok: false; reason: AntispamRejectReason };

const MIN_FORM_MS = 2_500;
const MAX_NAME_LENGTH = 120;
const MAX_MESSAGE_LENGTH = 4_000;
const MAX_LINKS = 8;

const linkPattern = /https?:\/\/|www\./gi;

export const checkContactAntispam = (
  input: ContactAntispamInput,
  now = Date.now(),
): AntispamCheckResult => {
  if (input.company?.trim()) {
    return { ok: false, reason: "honeypot" };
  }

  const startedAt = input.formStartedAt;
  if (typeof startedAt === "number" && now - startedAt < MIN_FORM_MS) {
    return { ok: false, reason: "timing" };
  }

  if (
    input.name.length > MAX_NAME_LENGTH ||
    input.message.length > MAX_MESSAGE_LENGTH ||
    (input.message.match(linkPattern)?.length ?? 0) > MAX_LINKS
  ) {
    return { ok: false, reason: "content" };
  }

  return { ok: true };
};
