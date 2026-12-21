"use server";

import type { HotelLeadResult } from "@/components/hoteles/hotel-lead-form";
import { checkAntispam } from "@/lib/diagnostico/antispam";
import { normalizeUrl } from "@/lib/diagnostico/url";
import {
  type HotelReport,
  HotelAnalysisError,
  analyzeHotel,
} from "@/lib/hoteles/analyze";
import { captureHotelDiagnosticLead } from "@/lib/hoteles/lead";
import { takeRateLimit } from "@/lib/rate-limit";
import { verifyTurnstileToken } from "@/lib/turnstile";

export type HotelAnalyzeError =
  | "invalid_url"
  | "captcha_failed"
  | "unreachable"
  | "protected"
  | "rate_limited"
  | "failed";

export type HotelAnalyzeResult =
  | { ok: true; report: HotelReport }
  | { ok: false; error: HotelAnalyzeError };

export const analyzeHotelSite = async (input: {
  url: string;
  turnstileToken?: string;
}): Promise<HotelAnalyzeResult> => {
  const url = normalizeUrl(input.url);
  if (!url) return { ok: false, error: "invalid_url" };

  if (!(await verifyTurnstileToken(input.turnstileToken))) {
    return { ok: false, error: "captcha_failed" };
  }

  if (!(await takeRateLimit("diagnostico-hotel"))) {
    return { ok: false, error: "rate_limited" };
  }

  try {
    return { ok: true, report: await analyzeHotel(url) };
  } catch (error) {
    if (error instanceof HotelAnalysisError) {
      return { ok: false, error: error.kind };
    }
    console.error("[analyzeHotelSite]", error);
    return { ok: false, error: "failed" };
  }
};

export type HotelReviewInput = {
  url: string;
  hotel: string;
  email: string;
  name?: string;
  phone?: string;
  consent: boolean;
  /** Honeypot. */
  company?: string;
  formStartedAt?: number;
  turnstileToken?: string;
};

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const clean = (value: string | undefined, max: number) =>
  value?.trim().slice(0, max) || undefined;

/**
 * "Quiero el informe completo": re-reads the (cached) analysis on the server,
 * so the checks sent to the studio can't be tampered with, and sends the lead
 * to Telegram, the studio inbox and Brevo.
 */
export const requestHotelReview = async (
  data: HotelReviewInput,
): Promise<HotelLeadResult> => {
  const url = normalizeUrl(data.url);
  const email = data.email?.trim().toLowerCase();
  const hotel = clean(data.hotel, 120);
  if (
    !url ||
    !hotel ||
    !email ||
    !emailPattern.test(email) ||
    email.length > 254
  ) {
    return { ok: false, error: "invalid" };
  }
  if (!data.consent) return { ok: false, error: "consent" };

  const antispam = checkAntispam(data);
  if (!antispam.ok) {
    // Pretend success to bots that filled the honeypot.
    return antispam.reason === "honeypot"
      ? { ok: true }
      : { ok: false, error: "blocked" };
  }

  if (!(await verifyTurnstileToken(data.turnstileToken))) {
    return { ok: false, error: "captcha_failed" };
  }

  let report: HotelReport;
  try {
    report = await analyzeHotel(url);
  } catch (error) {
    console.error("[requestHotelReview] analysis", error);
    return { ok: false, error: "analysis_failed" };
  }

  const captured = await captureHotelDiagnosticLead({
    hotel,
    email,
    name: clean(data.name, 120),
    phone: clean(data.phone, 40),
    report,
  });

  // In development nothing may be configured: let the flow finish.
  if (!captured && process.env.NODE_ENV === "production") {
    return { ok: false, error: "send_failed" };
  }
  return { ok: true };
};
