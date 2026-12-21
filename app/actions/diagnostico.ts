"use server";

import { checkAntispam } from "@/lib/diagnostico/antispam";
import { saveLeadToBrevo } from "@/lib/diagnostico/brevo";
import { sendLeadEmails } from "@/lib/diagnostico/email";
import { notifyLeadOnTelegram } from "@/lib/diagnostico/telegram";
import { analyzeUrl, PsiError } from "@/lib/diagnostico/psi";
import { takeRateLimit } from "@/lib/rate-limit";
import { reachableUrl } from "@/lib/hoteles/fetch-page";
import { verifyTurnstileToken } from "@/lib/turnstile";
import { normalizeUrl } from "@/lib/diagnostico/url";
import type {
  AnalyzeResult,
  LeadResult,
  Report,
  ReportPreview,
} from "@/lib/diagnostico/types";

const FREE_ISSUES = 3;
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const toPreview = ({ issues, ...rest }: Report): ReportPreview => ({
  ...rest,
  topIssues: issues.slice(0, FREE_ISSUES),
  hiddenIssues: Math.max(0, issues.length - FREE_ISSUES),
});

/**
 * PageSpeed on the address as typed (https by default). If PageSpeed can't
 * open it and the site only answers over plain http, analyze that instead.
 */
const analyzeWithHttpFallback = async (url: string) => {
  try {
    return await analyzeUrl(url);
  } catch (error) {
    if (!(error instanceof PsiError) || error.kind !== "unreachable")
      throw error;
    const reachable = await reachableUrl(url);
    if (reachable === url || !reachable.startsWith("http://")) throw error;
    return analyzeUrl(reachable);
  }
};

export const analyzeSite = async (input: {
  url: string;
  turnstileToken?: string;
}): Promise<AnalyzeResult> => {
  const url = normalizeUrl(input.url);
  if (!url) return { ok: false, error: "invalid_url" };

  if (!(await verifyTurnstileToken(input.turnstileToken))) {
    return { ok: false, error: "captcha_failed" };
  }

  if (!(await takeRateLimit("diagnostico"))) {
    return { ok: false, error: "rate_limited" };
  }

  try {
    return { ok: true, report: toPreview(await analyzeWithHttpFallback(url)) };
  } catch (error) {
    if (error instanceof PsiError) {
      console.error("[analyzeSite]", error.kind, error.message);
      return { ok: false, error: error.kind };
    }
    console.error("[analyzeSite]", error);
    return { ok: false, error: "failed" };
  }
};

export type LeadInput = {
  url: string;
  email: string;
  name?: string;
  consent: boolean;
  company?: string;
  formStartedAt?: number;
  turnstileToken?: string;
};

/**
 * Unlocks the full report: re-reads the (cached) analysis on the server so the
 * emailed data can't be tampered with, emails the lead, notifies the studio
 * (email + Telegram) and stores the contact in Brevo.
 */
export const requestFullReport = async (
  input: LeadInput,
): Promise<LeadResult> => {
  const url = normalizeUrl(input.url);
  const email = input.email?.trim().toLowerCase();
  const name = input.name?.trim().slice(0, 120) || undefined;

  if (!url || !email || !emailPattern.test(email) || email.length > 254) {
    return { ok: false, error: "invalid" };
  }
  if (!input.consent) return { ok: false, error: "consent" };

  const antispam = checkAntispam(input);
  if (!antispam.ok) {
    // Pretend success to bots that filled the honeypot.
    return antispam.reason === "honeypot"
      ? { ok: true, issues: [] }
      : { ok: false, error: "blocked" };
  }

  if (!(await verifyTurnstileToken(input.turnstileToken))) {
    return { ok: false, error: "captcha_failed" };
  }

  let report: Report;
  try {
    report = await analyzeWithHttpFallback(url);
  } catch (error) {
    console.error("[requestFullReport] analysis", error);
    return { ok: false, error: "analysis_failed" };
  }

  const [sent, notified, saved] = await Promise.all([
    sendLeadEmails({ report, email, name }),
    notifyLeadOnTelegram({ report, email, name }),
    saveLeadToBrevo({ report, email, name }),
  ]);

  if (!sent.ok) {
    // The lead was still captured (Telegram or Brevo), or we're in development
    // without Resend: unlock the report on screen anyway.
    const devWithoutResend =
      sent.error === "not_configured" && process.env.NODE_ENV !== "production";
    if (notified || saved || devWithoutResend) {
      return { ok: true, issues: report.issues };
    }
    return { ok: false, error: sent.error };
  }

  return { ok: true, issues: report.issues };
};
