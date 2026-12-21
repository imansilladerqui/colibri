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
 * Saves (or updates) a contact in BREVO_LIST_ID with `core` attributes, plus
 * `optional` ones when they exist in Brevo. Never throws: storing the lead
 * must not block the visitor. `tag` prefixes the logs.
 */
export const saveContactToBrevo = async ({
  email,
  core,
  optional,
  tag = "[saveLeadToBrevo]",
}: {
  email: string;
  core: Record<string, unknown>;
  optional: Record<string, unknown>;
  tag?: string;
}): Promise<boolean> => {
  const apiKey = process.env.BREVO_API_KEY?.trim();
  const listId = Number(process.env.BREVO_LIST_ID);
  if (!apiKey) return false;

  const base = {
    email,
    updateEnabled: true,
    ...(Number.isInteger(listId) && listId > 0 ? { listIds: [listId] } : {}),
  };

  try {
    let response = await upsertContact(apiKey, {
      ...base,
      attributes: { ...core, ...optional },
    });

    // Optional attributes not created in Brevo yet: save the contact without them.
    if (response.status === 400) {
      const detail = await response.text();
      console.warn(`${tag} retrying without custom attributes:`, detail);
      response = await upsertContact(apiKey, { ...base, attributes: core });
    }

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

/** Saves a diagnosis lead as a Brevo contact. Never throws. */
export const saveLeadToBrevo = ({
  report,
  email,
  name,
}: {
  report: Report;
  email: string;
  name?: string;
}): Promise<boolean> =>
  saveContactToBrevo({
    email,
    core: coreAttributes(report, name),
    optional: diagnosticAttributes(report),
  });
