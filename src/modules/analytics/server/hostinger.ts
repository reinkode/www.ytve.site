// Server-only: adds a domain to this website at Hostinger as an alias ("parked domain"), which is what
// makes the server answer for it and issue its certificate. Off unless HOSTINGER_API_TOKEN is set.
import { siteHost } from "../config";
import { domainParts } from "../shared/domain-parts";
import { siteAddresses } from "./domain-dns";

const API = "https://developers.hostinger.com/api";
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
  const found = (await call(`/hosting/v1/websites?domain=${encodeURIComponent(site)}`))?.data as { domain: string; username: string | null }[] | undefined;
  const username = found?.find((website) => website.domain === site)?.username;
  if (!username) throw new Error(`${site} was not found in the Hostinger account of this token`);
  return `/hosting/v1/accounts/${encodeURIComponent(username)}/websites/${encodeURIComponent(site)}/parked-domains`;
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

type Zone = { name: string; type: string; records: { content: string }[] }[];

/**
 * Deletes the records of this name that lead to this website, when its DNS is kept in the Hostinger account.
 * Anything pointing elsewhere, and every other name (mail included), is left alone. Returns what was deleted.
 */
export async function removeDns(name: string) {
  const { root, sub } = domainParts(name);
  const path = `/dns/v1/zones/${encodeURIComponent(root)}`;
  const zone = (await call(path)) as Zone;
  const { site: addresses } = await siteAddresses();
  const bare = (value: string) => value.toLowerCase().replace(/\.$/, "");
  // What Hostinger writes for an alias, or a record pointing at the website by name or address.
  const ours = [site, `www.${site}`, `${name}.cdn.hstgr.net`, `www.${name}.cdn.hstgr.net`];
  const leadsHere = (type: string, content: string) =>
    type === "A" ? addresses.a.includes(content)
      : type === "AAAA" ? addresses.aaaa.includes(content)
      : (type === "CNAME" || type === "ALIAS") && ours.includes(bare(content));
  // A domain of its own also has "www", which may point at the domain itself.
  const names = sub ? [sub] : ["@", "www"];
  const filters = zone
    .filter((set) => names.includes(set.name))
    .flatMap((set) => set.records.filter((r) => leadsHere(set.type, r.content) || (set.name === "www" && bare(r.content) === name)).map((r) => ({ name: set.name, type: set.type, content: r.content })));
  if (filters.length) await call(path, "DELETE", { filters });
  return filters.map((filter) => `${filter.type} ${filter.name}`);
}
