// Minimal server-only client for the Brevo API. Never import it from a client component.
const API = "https://api.brevo.com/v3";

export function brevoConfig() {
  const apiKey = process.env.BREVO_API_KEY;
  const listId = Number(process.env.BREVO_LIST_ID);
  return apiKey && Number.isInteger(listId) && listId > 0 ? { apiKey, listId } : null;
}

type Lead = {
  email: string;
  name: string;
  /** Text of the CRM note added to the contact. */
  note: string;
  /** Extra attributes; they must exist in Brevo and replace what the contact had. */
  attributes?: Record<string, string>;
};

function client() {
  const config = brevoConfig();
  if (!config) throw new Error("Brevo is not configured");
  const call = (path: string, body?: unknown, method = body ? "POST" : "GET") =>
    fetch(`${API}${path}`, {
      method,
      headers: { "api-key": config.apiKey, "content-type": "application/json", accept: "application/json" },
      body: body ? JSON.stringify(body) : undefined,
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
  return { config, call };
}

/** Creates the text attributes that the account does not have yet. */
export async function ensureAttributes(names: string[]) {
  const { call } = client();
  const listed = await call("/contacts/attributes");
  if (!listed.ok) throw new Error(`Brevo attributes error ${listed.status}`);
  const have = new Set(((await listed.json()).attributes as { name: string }[]).map((a) => a.name));
  for (const name of names.filter((n) => !have.has(n))) {
    const created = await call(`/contacts/attributes/normal/${name}`, { type: "text" });
    if (!created.ok) throw new Error(`Brevo attribute ${name} error ${created.status}`);
  }
}

/** Adds the lead to the contact list and keeps the note on the contact. */
export async function saveLead({ email, name, note: text, attributes = {} }: Lead) {
  const { config, call } = client();

  let contactId: number;
  const created = await call("/contacts", { email, attributes: { ...attributes, FIRSTNAME: name }, listIds: [config.listId] });
  if (created.ok) {
    contactId = (await created.json()).id;
  } else {
    const error = await created.json().catch(() => ({}));
    if (error.code !== "duplicate_parameter") throw new Error(`Brevo contact error ${created.status}: ${error.code}`);

    // Existing contact: add it to the list without overwriting its name.
    const found = await call(`/contacts/${encodeURIComponent(email)}`);
    if (!found.ok) throw new Error(`Brevo lookup error ${found.status}`);
    const contact = await found.json();
    contactId = contact.id;
    if (Object.keys(attributes).length) {
      const updated = await call(`/contacts/${encodeURIComponent(email)}`, { attributes }, "PUT");
      if (!updated.ok) throw new Error(`Brevo update error ${updated.status}`);
    }
    if (!contact.listIds?.includes(config.listId)) {
      const added = await call(`/contacts/lists/${config.listId}/contacts/add`, { emails: [email] });
      if (!added.ok) throw new Error(`Brevo list error ${added.status}`);
    }
  }

  const note = await call("/crm/notes", { text: text.slice(0, 3000), contactIds: [contactId] });
  if (!note.ok) throw new Error(`Brevo note error ${note.status}`);
}
