"use server";

import {
  type ComisionesInput,
  calcularComisiones,
  findPortal,
  sanitizeComisiones,
} from "@/lib/calculadora/comisiones";
import { captureCalculadoraLead } from "@/lib/calculadora/lead";
import { checkAntispam } from "@/lib/diagnostico/antispam";
import { verifyTurnstileToken } from "@/lib/turnstile";
import type { HotelLeadResult } from "@/components/hoteles/hotel-lead-form";

export type CalculadoraLeadInput = {
  hotel: string;
  email: string;
  name?: string;
  phone?: string;
  consent: boolean;
  portal: string;
  input: ComisionesInput;
  /** Honeypot. */
  company?: string;
  formStartedAt?: number;
  turnstileToken?: string;
};

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const clean = (value: string | undefined, max: number) =>
  value?.trim().slice(0, max) || undefined;

/**
 * "Quiero mi cálculo real": validates the form, recomputes the figures on the
 * server and sends the lead to Telegram, the studio inbox and Brevo.
 */
export const requestCalculoReal = async (
  data: CalculadoraLeadInput,
): Promise<HotelLeadResult> => {
  const email = data.email?.trim().toLowerCase();
  const hotel = clean(data.hotel, 120);
  if (!hotel || !email || !emailPattern.test(email) || email.length > 254) {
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

  const input = sanitizeComisiones(data.input);
  const captured = await captureCalculadoraLead({
    hotel,
    email,
    name: clean(data.name, 120),
    phone: clean(data.phone, 40),
    portal: findPortal(data.portal).id,
    input,
    result: calcularComisiones(input),
  });

  // In development nothing may be configured: let the flow finish.
  if (!captured && process.env.NODE_ENV === "production") {
    return { ok: false, error: "send_failed" };
  }
  return { ok: true };
};
