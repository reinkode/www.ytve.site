// Server-only short links: www.ytve.site/<slug> redirects elsewhere and counts each click.
import { randomBytes } from "node:crypto";
import { site } from "@/content/site";
import { db, type Row } from "@/lib/db";

export const utmFields = ["source", "medium", "campaign", "term", "content"] as const;
export const redirectTypes = [302, 301, 307] as const;

export type Shortlink = Record<"slug" | "title" | "destination" | "ios" | "android" | "fallback" | "expires" | "created_at" | (typeof utmFields)[number], string> & {
  max_clicks: number;
  status: number;
  enabled: number;
};

/** Addresses the site already uses. */
const RESERVED = ["en", "es", "api", "dashboard", "privacy", "videos", "method", "services", "about", "youtube", "subscribe", "home"];

export const isSlug = (value: string) => /^[a-z0-9][a-z0-9_-]{0,63}$/.test(value);
export const isReserved = (value: string) => RESERVED.includes(value);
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

const parse = (row: Row) => row as unknown as Shortlink;

export const listShortlinks = async () => (await db("SELECT * FROM shortlinks ORDER BY created_at DESC")).map(parse);

export async function findShortlink(slug: string) {
  const [row] = await db("SELECT * FROM shortlinks WHERE slug = ?", [slug]);
  return row ? parse(row) : undefined;
}

const columns = ["slug", "title", "destination", "ios", "android", "fallback", ...utmFields, "expires", "max_clicks", "status", "enabled", "created_at"] as const;

export async function saveShortlink(link: Shortlink, exists: boolean) {
  if (exists) {
    const changed = columns.filter((c) => c !== "slug" && c !== "created_at");
    await db(`UPDATE shortlinks SET ${changed.map((c) => `${c} = ?`).join(", ")} WHERE slug = ?`, [...changed.map((c) => link[c]), link.slug]);
  } else {
    await db(`INSERT INTO shortlinks (${columns.join(", ")}) VALUES (${columns.map(() => "?").join(", ")})`, columns.map((c) => link[c]));
  }
}

/** Removes the link and its clicks, so a later link with the same name starts clean. */
export async function deleteShortlink(slug: string) {
  await db("DELETE FROM shortlinks WHERE slug = ?", [slug]);
  await db("DELETE FROM events WHERE type = 'click' AND slug = ?", [slug]);
}

/** Final address: device destination, the link's UTM tags and whatever came in the short address. */
export function targetUrl(link: Shortlink, userAgent = "", search = "") {
  const device = /iphone|ipad|ipod/i.test(userAgent) ? link.ios : /android/i.test(userAgent) ? link.android : "";
  const url = new URL(device || link.destination, site.url);
  for (const field of utmFields) if (link[field]) url.searchParams.set(`utm_${field}`, link[field]);
  for (const [key, value] of new URLSearchParams(search)) if (!url.searchParams.has(key)) url.searchParams.append(key, value);
  return url.toString();
}

export async function isExpired(link: Shortlink) {
  if (!link.enabled) return true;
  if (link.expires && new Date().toISOString().slice(0, 10) > link.expires) return true;
  if (!link.max_clicks) return false;
  const [row] = await db("SELECT COUNT(*) AS total FROM events WHERE type = 'click' AND slug = ?", [link.slug]);
  return Number(row?.total ?? 0) >= link.max_clicks;
}
