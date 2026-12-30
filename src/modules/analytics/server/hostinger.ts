// Server-only: adds a domain to this website at Hostinger as an alias ("parked domain"), which is what
// makes the server answer for it and issue its certificate. Off unless HOSTINGER_API_TOKEN is set.
import { siteHost } from "../config";

const API = "https://developers.hostinger.com/api/hosting/v1";
const site = siteHost.replace(/^www\./, "");

export const canAlias = () => Boolean(process.env.HOSTINGER_API_TOKEN);

async function call(path: string, method = "GET", body?: unknown) {
  const response = await fetch(`${API}${path}`, {
    method,
    headers: { Authorization: `Bearer ${process.env.HOSTINGER_API_TOKEN}`, "content-type": "application/json", accept: "application/json" },
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error(String(data?.message ?? data?.error ?? `HTTP ${response.status}`).slice(0, 300));
  return data;
}

/** Where this website's aliases live. The hosting account is found from the website's domain. */
async function aliases() {
  const found = (await call(`/websites?domain=${encodeURIComponent(site)}`))?.data as { domain: string; username: string | null }[] | undefined;
  const username = found?.find((website) => website.domain === site)?.username;
  if (!username) throw new Error(`${site} was not found in the Hostinger account of this token`);
  return `/accounts/${encodeURIComponent(username)}/websites/${encodeURIComponent(site)}/parked-domains`;
}

const has = async (path: string, name: string) => ((await call(path)) as { domain: string }[]).some((alias) => alias.domain === name);

export const isAlias = async (name: string) => has(await aliases(), name);

export async function addAlias(name: string) {
  await call(await aliases(), "POST", { parked_domain: name });
}

/** Removes the alias if the website has it. */
export async function removeAlias(name: string) {
  const path = await aliases();
  if (await has(path, name)) await call(`${path}/${encodeURIComponent(name)}`, "DELETE");
}
