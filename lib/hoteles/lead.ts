import "server-only";

import { DIAGNOSTICO_HOTEL } from "@/lib/constants";
import { saveContactToBrevo } from "@/lib/diagnostico/brevo";
import { sendTelegramMessage } from "@/lib/diagnostico/telegram";
import type { HotelReport } from "@/lib/hoteles/analyze";
import type { CheckStatus, HotelCheck } from "@/lib/hoteles/checks";
import { emailStudioInbox } from "@/lib/hoteles/notify";
import { escapeHtml } from "@/lib/utils";

export type HotelDiagnosticLead = {
  hotel: string;
  email: string;
  name?: string;
  phone?: string;
  report: HotelReport;
};

const STATUS_EMOJI: Record<CheckStatus, string> = {
  ok: "🟢",
  warn: "🟠",
  bad: "🔴",
  unknown: "⚪️",
};

/** "🔴 Motor de reservas propio: Tu botón de reservar lleva a Booking…" */
export const checkLine = (check: HotelCheck) => {
  const copy = DIAGNOSTICO_HOTEL.checks[check.id];
  return `${STATUS_EMOJI[check.status]} ${copy.title}: ${copy[check.status](check.detail)}`;
};

export const hotelTelegramMessage = (lead: HotelDiagnosticLead) =>
  [
    `🏨 <b>Nuevo lead del diagnóstico de hoteles</b>`,
    ``,
    `🛎 <b>${escapeHtml(lead.hotel)}</b>`,
    `🌐 <a href="${escapeHtml(lead.report.finalUrl)}">${escapeHtml(lead.report.host)}</a>`,
    `✉️ ${escapeHtml(lead.email)}${lead.name ? ` · ${escapeHtml(lead.name)}` : ""}`,
    lead.phone ? `📞 ${escapeHtml(lead.phone)}` : null,
    ``,
    `<b>Nota de reservas directas: ${lead.report.score}/100</b>`,
    ...lead.report.checks.map((c) => escapeHtml(checkLine(c))),
  ]
    .filter((line) => line !== null)
    .join("\n");

const internalText = (lead: HotelDiagnosticLead) =>
  [
    `Nuevo lead del diagnóstico de hoteles`,
    ``,
    `Hotel: ${lead.hotel}`,
    `Web: ${lead.report.finalUrl}`,
    `Email: ${lead.email}`,
    lead.name ? `Nombre: ${lead.name}` : null,
    lead.phone ? `Teléfono: ${lead.phone}` : null,
    ``,
    `Nota de reservas directas: ${lead.report.score}/100`,
    ...lead.report.checks.map(checkLine),
  ]
    .filter((line) => line !== null)
    .join("\n");

/**
 * Sends the lead to Telegram, the studio inbox and Brevo. True if at least
 * one of them captured it.
 */
export const captureHotelDiagnosticLead = async (
  lead: HotelDiagnosticLead,
): Promise<boolean> => {
  const results = await Promise.all([
    sendTelegramMessage(hotelTelegramMessage(lead), "[hotelDiagTelegram]"),
    emailStudioInbox({
      subject: `Lead diagnóstico hotel: ${lead.hotel} (${lead.report.host}) — ${lead.report.score}/100`,
      text: internalText(lead),
      replyTo: lead.email,
      tag: "[hotelDiagEmail]",
    }),
    saveContactToBrevo({
      email: lead.email,
      core: {
        ...(lead.name ? { NOMBRE: lead.name } : {}),
        WEB: lead.report.finalUrl,
      },
      // Optional: create these attributes in Brevo to keep them.
      optional: {
        HOTEL: lead.hotel,
        NOTA_RESERVAS_DIRECTAS: lead.report.score,
      },
      tag: "[hotelDiagBrevo]",
    }),
  ]);
  return results.some(Boolean);
};
