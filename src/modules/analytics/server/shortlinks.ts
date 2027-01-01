// Server-only short links: <site>/<slug> redirects elsewhere and counts each click.
import { randomBytes } from "node:crypto";
import { reservedSlugs } from "../config";
import { db, type Row } from "./db";
import { aliasesOf, targetUrl, utmFields } from "../shared/link-url";

export { targetUrl, utmFields };
export const redirectTypes = [302, 301, 307] as const;

export type Shortlink = Record<"slug" | "title" | "destination" | "ios" | "android" | "fallback" | "expires" | "created_at" | "folder" | "tags" | "params" | "workspace" | "aliases" | "alias_utms" | "description" | "domain" | (typeof utmFields)[number], string> & {
  max_clicks: number;
  status: number;
  enabled: number;
  /** Adds a click identifier to the destination, to receive its conversions. */
  track: number;
};


export const isSlug = (value: string) => /^[a-z0-9][a-z0-9_-]{0,63}$/.test(value);
export const isReserved = (value: string) => reservedSlugs.includes(value);
export const randomSlug = () => randomBytes(8).toString("base64url").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 6).padEnd(6, "0");

/** A path on this site or a full http(s) address. */
export function isDestination(value: string) {
  if (value.length > 1000) return false;
  if (value.startsWith("/")) return !value.startsWith("//") && !value.includes("\\");
  try {
    return ["http:", "https:"].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}

// A plain copy: some drivers return objects that cannot be passed to a client component.
const parse = (row: Row) => ({ ...row }) as unknown as Shortlink;

export const listShortlinks = async () => (await db("SELECT * FROM shortlinks ORDER BY created_at DESC")).map(parse);

export async function findShortlink(slug: string) {
  const [row] = await db("SELECT * FROM shortlinks WHERE slug = ?", [slug]);
  return row ? parse(row) : undefined;
}

const columns = ["slug", "title", "destination", "ios", "android", "fallback", ...utmFields, "expires", "max_clicks", "status", "enabled", "created_at", "folder", "tags", "params", "workspace", "track", "aliases", "domain", "alias_utms", "description"] as const;

/** The link that answers to this name, whether it is its own or an alias. */
export async function findByAddress(name: string) {
  const own = await findShortlink(name);
  if (own) return own;
  // "_" is a wildcard for LIKE, so the matches are checked again.
  const rows = await db("SELECT * FROM shortlinks WHERE aliases LIKE ?", [`%${name}%`]);
  return rows.map(parse).find((link) => aliasesOf(link).includes(name));
}

/** Gives a link another short name; what was counted follows it. */
export async function renameShortlink(from: string, to: string, keptAsAlias = false) {
  // Clicks stay with the name they came through.
  if (keptAsAlias) await db("UPDATE events SET alias = ? WHERE slug = ? AND alias = '' AND type IN ('click', 'external')", [from, from]);
  await db("UPDATE events SET alias = '' WHERE slug = ? AND alias = ? AND type IN ('click', 'external')", [from, to]);
  await db("UPDATE shortlinks SET slug = ? WHERE slug = ?", [to, from]);
  await db("UPDATE events SET slug = ?, path = ? WHERE slug = ? AND type IN ('click', 'external')", [to, `/${to}`, from]);
  await db("UPDATE robots SET path = ? WHERE path IN (?, ?)", [`/${to}`, `/${from}`, `/${from}/`]);
}

export async function saveShortlink(link: Shortlink, exists: boolean) {
  if (exists) {
    const changed = columns.filter((c) => c !== "slug" && c !== "created_at");
    await db(`UPDATE shortlinks SET ${changed.map((c) => `${c} = ?`).join(", ")} WHERE slug = ?`, [...changed.map((c) => link[c] ?? ""), link.slug]);
  } else {
    await db(`INSERT INTO shortlinks (${columns.join(", ")}) VALUES (${columns.map(() => "?").join(", ")})`, columns.map((c) => link[c] ?? ""));
  }
}

export const setShortlinkEnabled = (slug: string, enabled: boolean) => db("UPDATE shortlinks SET enabled = ? WHERE slug = ?", [enabled ? 1 : 0, slug]);

/** Deletes the counted clicks of one link; the link itself stays. */
export async function resetShortlink(slug: string) {
  await db("DELETE FROM events WHERE type IN ('click', 'external') AND slug = ?", [slug]);
  await db("DELETE FROM robots WHERE path IN (?, ?)", [`/${slug}`, `/${slug}/`]);
}

/** Removes the link and its clicks, so a later link with the same name starts clean. */
export async function deleteShortlink(slug: string) {
  await db("DELETE FROM shortlinks WHERE slug = ?", [slug]);
  await resetShortlink(slug);
}

export async function isExpired(link: Shortlink) {
  if (!link.enabled) return true;
  if (link.expires && new Date().toISOString().slice(0, 10) > link.expires) return true;
  if (!link.max_clicks) return false;
  const [row] = await db("SELECT COUNT(*) AS total FROM events WHERE type = 'click' AND slug = ?", [link.slug]);
  return Number(row?.total ?? 0) >= link.max_clicks;
}
