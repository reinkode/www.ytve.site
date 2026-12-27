// Minimal server-only client for the Brevo API. Never import it from a client component.
const API = "https://api.brevo.com/v3";

export function brevoConfig() {
  const apiKey = process.env.BREVO_API_KEY;
  const listId = Number(process.env.BREVO_LIST_ID);
  return apiKey && Number.isInteger(listId) && listId > 0 ? { apiKey, listId } : null;
}

type Lead = { email: string; name: string; message: string; locale: string };

/** Adds the lead to the contact list and keeps the message as a CRM note on the contact. */
export async function saveLead({ email, name, message, locale }: Lead) {
  const config = brevoConfig();
  if (!config) throw new Error("Brevo is not configured");

  const call = (path: string, body?: unknown) =>
    fetch(`${API}${path}`, {
      method: body ? "POST" : "GET",
      headers: { "api-key": config.apiKey, "content-type": "application/json", accept: "application/json" },
      body: body ? JSON.stringify(body) : undefined,
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });

  let contactId: number;
  const created = await call("/contacts", { email, attributes: { FIRSTNAME: name }, listIds: [config.listId] });
  if (created.ok) {
    contactId = (await created.json()).id;
  } else {
    const error = await created.json().catch(() => ({}));
    if (error.code !== "duplicate_parameter") throw new Error(`Brevo contact error ${created.status}: ${error.code}`);

    // Existing contact: add it to the list without overwriting its data.
    const found = await call(`/contacts/${encodeURIComponent(email)}`);
    if (!found.ok) throw new Error(`Brevo lookup error ${found.status}`);
    const contact = await found.json();
    contactId = contact.id;
    if (!contact.listIds?.includes(config.listId)) {
      const added = await call(`/contacts/lists/${config.listId}/contacts/add`, { emails: [email] });
      if (!added.ok) throw new Error(`Brevo list error ${added.status}`);
    }
  }

  const note = await call("/crm/notes", {
    text: `Website form (${locale})\nName: ${name}\n\n${message}`,
    contactIds: [contactId],
  });
  if (!note.ok) throw new Error(`Brevo note error ${note.status}`);
}
