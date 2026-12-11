import "server-only";

import type { Report } from "@/lib/diagnostico/types";

const BREVO_CONTACTS = "https://api.brevo.com/v3/contacts";

/** Attributes that already exist in the studio's Brevo account. */
const coreAttributes = (report: Report, name?: string) => ({
  ...(name ? { NOMBRE: name } : {}),
  WEB: report.finalUrl,
});

/**
 * Optional attributes. Create them in Brevo (Contacts → Settings → Contact
 * attributes) with these names and types; until then the contact is saved
 * without them.
 */
const diagnosticAttributes = (report: Report) => ({
  NOTA_DIAGNOSTICO: report.overall, // Number
  FECHA_DIAGNOSTICO: report.analyzedAt.slice(0, 10), // Date (YYYY-MM-DD)
});

const upsertContact = (
  apiKey: string,
  body: Record<string, unknown>,
): Promise<Response> =>
  fetch(BREVO_CONTACTS, {
    method: "POST",
    headers: {
      "api-key": apiKey,
      "content-type": "application/json",
      accept: "application/json",
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(8_000),
  });

/**
 * Saves (or updates) the lead as a Brevo contact in BREVO_LIST_ID. Never
 * throws: storing the lead must not block the visitor from getting their report.
 */
export const saveLeadToBrevo = async ({
  report,
  email,
  name,
}: {
  report: Report;
  email: string;
  name?: string;
}): Promise<boolean> => {
  const apiKey = process.env.BREVO_API_KEY?.trim();
  const listId = Number(process.env.BREVO_LIST_ID);
  if (!apiKey) return false;

  const base = {
    email,
    updateEnabled: true,
    ...(Number.isInteger(listId) && listId > 0 ? { listIds: [listId] } : {}),
  };
  const core = coreAttributes(report, name);

  try {
    let response = await upsertContact(apiKey, {
      ...base,
      attributes: { ...core, ...diagnosticAttributes(report) },
    });

    // Optional attributes not created in Brevo yet: save the contact without them.
    if (response.status === 400) {
      const detail = await response.text();
      console.warn(
        "[saveLeadToBrevo] retrying without custom attributes:",
        detail,
      );
      response = await upsertContact(apiKey, {
        ...base,
        attributes: core,
      });
    }

    if (!response.ok) {
      console.error(
        "[saveLeadToBrevo]",
        response.status,
        await response.text(),
      );
      return false;
    }
    return true;
  } catch (error) {
    console.error("[saveLeadToBrevo]", error);
    return false;
  }
};
