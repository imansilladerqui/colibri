import "server-only";

import { Resend } from "resend";

import { BOOKING_URL, SITE } from "@/lib/constants";
import { getSiteUrl } from "@/lib/site";
import { displayHost } from "@/lib/diagnostico/url";
import type { Issue, Rating, Report } from "@/lib/diagnostico/types";

/** Emails need absolute links; BOOKING_URL may be relative ("/#contacto"). */
const bookingUrl = () =>
  BOOKING_URL.startsWith("http")
    ? BOOKING_URL
    : `${getSiteUrl()}${BOOKING_URL}`;

type SendResult =
  | { ok: true }
  | { ok: false; error: "not_configured" | "send_failed" };

const RATING_LABEL: Record<Rating, string> = {
  good: "Bien",
  "needs-improvement": "Mejorable",
  poor: "Mal",
};

const RATING_COLOR: Record<Rating, string> = {
  good: "#4f7a4c",
  "needs-improvement": "#a87a1f",
  poor: "#c45a42",
};

const escapeHtml = (value: string) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const issueLine = (issue: Issue) =>
  `- [${issue.severity.toUpperCase()}] ${issue.title}${issue.detail ? ` (${issue.detail})` : ""}`;

const internalText = (report: Report, email: string, name?: string) =>
  [
    `Nuevo lead del diagnóstico`,
    ``,
    `Web: ${report.finalUrl}`,
    `Email: ${email}`,
    name ? `Nombre: ${name}` : null,
    ``,
    `Nota global: ${report.overall}/100 (${RATING_LABEL[report.overallRating]})`,
    ...report.areas.map(
      (a) => `${a.label}: ${a.score === null ? "sin datos" : `${a.score}/100`}`,
    ),
    report.field.metrics.length
      ? `Usuarios reales (${report.field.source === "url" ? "URL" : "dominio"}): ${report.field.metrics.map((m) => `${m.id} ${m.display}`).join(" · ")}`
      : "Sin datos de usuarios reales (CrUX)",
    `Problemas de accesibilidad detectados: ${report.a11yFailures}`,
    ``,
    `Problemas principales:`,
    ...report.issues.slice(0, 10).map(issueLine),
  ]
    .filter((line) => line !== null)
    .join("\n");

const leadHtml = (report: Report, name?: string) => {
  const host = escapeHtml(displayHost(report.finalUrl));
  const greeting = name ? `Hola ${escapeHtml(name)},` : "Hola,";

  const areas = report.areas
    .map(
      (a) => `<tr>
        <td style="padding:8px 0;color:#1a4d4e;font-weight:600">${escapeHtml(a.label)}</td>
        <td style="padding:8px 0;text-align:right;font-weight:700;color:${a.rating ? RATING_COLOR[a.rating] : "#4a5f5e"}">${a.score === null ? "Sin datos" : `${a.score}/100`}</td>
      </tr>`,
    )
    .join("");

  const issues = report.issues
    .slice(0, 12)
    .map(
      (i) => `<li style="margin:0 0 14px">
        <strong style="color:#1a4d4e">${escapeHtml(i.title)}</strong><br/>
        <span style="color:#4a5f5e">${escapeHtml(i.business)}</span>
        ${i.detail ? `<br/><span style="color:#8ba888;font-size:13px">${escapeHtml(i.detail)}</span>` : ""}
      </li>`,
    )
    .join("");

  return `<!doctype html><html lang="es"><body style="margin:0;background:#f9f5eb;font-family:Helvetica,Arial,sans-serif">
  <div style="max-width:560px;margin:0 auto;padding:32px 24px;color:#1a4d4e">
    <p style="font-size:12px;letter-spacing:.2em;text-transform:uppercase;color:#8ba888;margin:0 0 8px">Diagnóstico web</p>
    <h1 style="font-family:Georgia,serif;font-size:26px;margin:0 0 16px">${host}: ${report.overall}/100</h1>
    <p>${greeting}</p>
    <p>Aquí tienes el informe completo de tu web, medido en móvil, que es desde donde llega la mayoría de tus clientes.</p>
    <table style="width:100%;border-collapse:collapse;margin:16px 0 24px;border-top:1px solid #e5dfd2;border-bottom:1px solid #e5dfd2">${areas}</table>
    <h2 style="font-family:Georgia,serif;font-size:20px;margin:0 0 12px">Qué está frenando tu web</h2>
    <ol style="padding-left:20px;margin:0 0 24px">${issues}</ol>
    <div style="background:#fffdf9;border:1px solid #e5dfd2;border-radius:16px;padding:20px;margin:0 0 24px">
      <p style="margin:0 0 12px;font-weight:600">¿Quieres saber cuáles arreglar primero y cuánto te costaría?</p>
      <p style="margin:0 0 16px;color:#4a5f5e">En 20 minutos repasamos tu informe contigo y te decimos por dónde empezar. Sin compromiso.</p>
      <a href="${escapeHtml(bookingUrl())}" style="display:inline-block;background:#e67e66;color:#fff;text-decoration:none;padding:12px 24px;border-radius:999px;font-weight:600">Reservar 20 minutos</a>
    </div>
    <p style="color:#4a5f5e;font-size:13px">Este diagnóstico es automático y detecta solo una parte de los problemas, sobre todo en accesibilidad. Una auditoría manual completa la evaluación.</p>
    <p style="color:#4a5f5e;font-size:13px">${escapeHtml(SITE.name)} · ${escapeHtml(SITE.location)} · <a href="${getSiteUrl()}" style="color:#1a4d4e">${getSiteUrl().replace(/^https?:\/\//, "")}</a></p>
  </div></body></html>`;
};

export const sendLeadEmails = async ({
  report,
  email,
  name,
}: {
  report: Report;
  email: string;
  name?: string;
}): Promise<SendResult> => {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.CONTACT_FROM_EMAIL?.trim();
  const inbox =
    process.env.LEADS_INBOX_EMAIL?.trim() ||
    process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim();

  if (!apiKey || !from || !inbox) {
    console.error(
      "[sendLeadEmails] Missing env:",
      [
        !apiKey && "RESEND_API_KEY",
        !from && "CONTACT_FROM_EMAIL",
        !inbox && "LEADS_INBOX_EMAIL",
      ]
        .filter(Boolean)
        .join(", "),
    );
    return { ok: false, error: "not_configured" };
  }

  const resend = new Resend(apiKey);
  const host = displayHost(report.finalUrl);

  const [toLead, toStudio] = await Promise.all([
    resend.emails.send({
      from,
      to: email,
      replyTo: inbox,
      subject: `Tu diagnóstico web: ${host} (${report.overall}/100)`,
      html: leadHtml(report, name),
    }),
    resend.emails.send({
      from,
      to: inbox,
      replyTo: email,
      subject: `Lead diagnóstico: ${host} — ${report.overall}/100`,
      text: internalText(report, email, name),
    }),
  ]);

  if (toStudio.error) console.error("[sendLeadEmails] studio", toStudio.error);
  if (toLead.error) {
    console.error("[sendLeadEmails] lead", toLead.error);
    return { ok: false, error: "send_failed" };
  }
  return { ok: true };
};
