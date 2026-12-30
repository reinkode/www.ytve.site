// Server-only: other domains pointed at this website, which only serve the short links.
import { getDomain } from "tldts";
import { siteHost } from "../config";
import { db } from "./db";

const bare = (host: string) => host.trim().toLowerCase().replace(/:\d+$/, "").replace(/\.$/, "").replace(/^www\./, "");

/** The domain as it is stored: no scheme, path or "www.". Empty when it is not a usable one. */
export function cleanDomain(value: string) {
  const name = bare(value.trim().replace(/^[a-z]+:\/\//i, "").split(/[/?#]/)[0]);
  const valid = name.length <= 253 && /^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]{1,62}$/.test(name);
  // An ending on its own, such as "com.ve", is nobody’s domain.
  return valid && getDomain(name) && name !== bare(siteHost) ? name : "";
}

export const listDomains = async () => (await db("SELECT name FROM domains ORDER BY name")).map((row) => String(row.name));

export async function addDomain(name: string) {
  if (!(await listDomains()).includes(name)) await db("INSERT INTO domains (name, created_at) VALUES (?, ?)", [name, new Date().toISOString()]);
}

/** Links that preferred it go back to the website's own domain; what was counted stays. */
export async function removeDomain(name: string) {
  await db("DELETE FROM domains WHERE name = ?", [name]);
  await db("UPDATE shortlinks SET domain = '' WHERE domain = ?", [name]);
}

/** The registered domain a request came through, or nothing on the website's own. */
export async function requestDomain(headers: Headers) {
  const host = bare((headers.get("x-forwarded-host") ?? headers.get("host") ?? "").split(",")[0]);
  // The website's own domain needs no look at the database.
  if (!host || host === bare(siteHost)) return "";
  const [row] = await db("SELECT name FROM domains WHERE name = ?", [host]);
  return row ? String(row.name) : "";
}
