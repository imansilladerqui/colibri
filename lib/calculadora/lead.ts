import "server-only";

import {
  type ComisionesInput,
  type ComisionesResult,
  findPortal,
  formatEuros,
  formatNumber,
} from "@/lib/calculadora/comisiones";
import { saveContactToBrevo } from "@/lib/diagnostico/brevo";
import { sendTelegramMessage } from "@/lib/diagnostico/telegram";
import { emailStudioInbox } from "@/lib/hoteles/notify";
import { escapeHtml } from "@/lib/utils";

export type CalculadoraLead = {
  hotel: string;
  email: string;
  name?: string;
  phone?: string;
  portal: string;
  input: ComisionesInput;
  result: ComisionesResult;
};

const figures = ({ portal, input, result }: CalculadoraLead) => {
  const p = findPortal(portal);
  return [
    `${input.habitaciones} hab. · ${formatEuros(input.tarifa)} tarifa media · ${input.ocupacion}% ocupación`,
    `${input.cuotaOta}% por ${p.label} · ${input.comision}% de comisión`,
    `Comisiones: ${formatEuros(result.comisionesAnuales)}/año (${formatNumber(result.nochesParaOta)} noches)`,
    `Ahorro con ${input.puntosADirecta} puntos a directa: ${formatEuros(result.ahorroAnual)}/año`,
  ];
};

export const calculadoraTelegramMessage = (lead: CalculadoraLead) =>
  [
    `🏨 <b>Nuevo lead de la calculadora de comisiones</b>`,
    ``,
    `🛎 <b>${escapeHtml(lead.hotel)}</b>`,
    `✉️ ${escapeHtml(lead.email)}${lead.name ? ` · ${escapeHtml(lead.name)}` : ""}`,
    lead.phone ? `📞 ${escapeHtml(lead.phone)}` : null,
    ``,
    ...figures(lead).map(escapeHtml),
  ]
    .filter((line) => line !== null)
    .join("\n");

const internalText = (lead: CalculadoraLead) =>
  [
    `Nuevo lead de la calculadora de comisiones`,
    ``,
    `Hotel: ${lead.hotel}`,
    `Email: ${lead.email}`,
    lead.name ? `Nombre: ${lead.name}` : null,
    lead.phone ? `Teléfono: ${lead.phone}` : null,
    ``,
    ...figures(lead),
  ]
    .filter((line) => line !== null)
    .join("\n");

/** Emails the lead to the studio inbox. Never throws. */
export const emailCalculadoraLead = (lead: CalculadoraLead): Promise<boolean> =>
  emailStudioInbox({
    subject: `Lead calculadora: ${lead.hotel} — ${formatEuros(lead.result.comisionesAnuales)}/año en comisiones`,
    text: internalText(lead),
    replyTo: lead.email,
    tag: "[emailCalculadoraLead]",
  });

/**
 * Sends the lead to every channel the diagnosis uses: Telegram, the studio
 * inbox and Brevo. True if at least one of them captured it.
 */
export const captureCalculadoraLead = async (
  lead: CalculadoraLead,
): Promise<boolean> => {
  const results = await Promise.all([
    sendTelegramMessage(
      calculadoraTelegramMessage(lead),
      "[calculadoraTelegram]",
    ),
    emailCalculadoraLead(lead),
    saveContactToBrevo({
      email: lead.email,
      core: { ...(lead.name ? { NOMBRE: lead.name } : {}) },
      // Optional: create these attributes in Brevo to keep them.
      optional: {
        HOTEL: lead.hotel,
        COMISIONES_ANUALES: Math.round(lead.result.comisionesAnuales),
      },
      tag: "[calculadoraBrevo]",
    }),
  ]);
  return results.some(Boolean);
};
