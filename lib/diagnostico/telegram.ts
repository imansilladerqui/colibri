import "server-only";

import { displayHost } from "@/lib/diagnostico/url";
import type { Report } from "@/lib/diagnostico/types";
import { escapeHtml } from "@/lib/utils";

const RATING_EMOJI = {
  good: "🟢",
  "needs-improvement": "🟠",
  poor: "🔴",
} as const;

const leadMessage = (report: Report, email: string, name?: string) => {
  const host = escapeHtml(displayHost(report.finalUrl));
  const areas = report.areas
    .map(
      (a) =>
        `${a.rating ? RATING_EMOJI[a.rating] : "⚪️"} ${escapeHtml(a.label)}: ${a.score === null ? "sin datos" : a.score}`,
    )
    .join("\n");
  const field = report.field.metrics.length
    ? report.field.metrics.map((m) => `${m.id} ${m.display}`).join(" · ")
    : "Sin datos CrUX";
  const top = report.issues
    .slice(0, 3)
    .map((i) => `• ${escapeHtml(i.title)}`)
    .join("\n");

  return [
    `🐦 <b>Nuevo lead del diagnóstico</b>`,
    ``,
    `🌐 <a href="${escapeHtml(report.finalUrl)}">${host}</a>`,
    `✉️ ${escapeHtml(email)}${name ? ` · ${escapeHtml(name)}` : ""}`,
    ``,
    `${RATING_EMOJI[report.overallRating]} <b>Nota global: ${report.overall}/100</b>`,
    areas,
    `👥 Usuarios reales: ${field}`,
    `♿️ Problemas de accesibilidad: ${report.a11yFailures}`,
    ``,
    `<b>Principales problemas</b>`,
    top,
  ].join("\n");
};

/**
 * Sends an HTML message to the studio's Telegram chat via the Bot API. Never
 * throws: a failed notification must not block the visitor. `tag` prefixes
 * the logs.
 */
export const sendTelegramMessage = async (
  text: string,
  tag = "[notifyLeadOnTelegram]",
): Promise<boolean> => {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  const chatId = process.env.TELEGRAM_CHAT_ID?.trim();
  if (!token || !chatId) {
    // Only one of the two set is a misconfiguration (e.g. chat ID forgotten in Vercel).
    if (token || chatId) {
      console.warn(
        `${tag} TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID are both required; lead not sent to Telegram.`,
      );
    }
    return false;
  }

  try {
    const response = await fetch(
      `https://api.telegram.org/bot${token}/sendMessage`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: chatId,
          text,
          parse_mode: "HTML",
          link_preview_options: { is_disabled: true },
        }),
        signal: AbortSignal.timeout(8_000),
      },
    );
    if (!response.ok) {
      console.error(tag, response.status, await response.text());
      return false;
    }
    return true;
  } catch (error) {
    console.error(tag, error);
    return false;
  }
};

/** Sends a diagnosis lead to the studio's Telegram chat. Never throws. */
export const notifyLeadOnTelegram = ({
  report,
  email,
  name,
}: {
  report: Report;
  email: string;
  name?: string;
}): Promise<boolean> => sendTelegramMessage(leadMessage(report, email, name));
