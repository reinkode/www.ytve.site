// Server-only management of tracked short links.
import { site } from "@/content/site";
import { db } from "@/lib/db";

export const utmFields = ["source", "medium", "campaign", "term", "content"] as const;

export type Link = { slug: string; destination: string; created_at: string } & Record<(typeof utmFields)[number], string>;

export const isSlug = (value: string) => /^[a-z0-9][a-z0-9-]{0,63}$/.test(value);

/** Accepts a path on this site ("/en/") or a full http(s) URL. */
export function isDestination(value: string) {
  if (value.length > 1000) return false;
  if (value.startsWith("/")) return !value.startsWith("//") && !value.includes("\\");
  try {
    return ["http:", "https:"].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}

/** Final address of a link: the destination plus its UTM parameters. */
export function targetUrl(link: Link) {
  const url = new URL(link.destination, site.url);
  for (const field of utmFields) {
    if (link[field]) url.searchParams.set(`utm_${field}`, link[field]);
  }
  return url.toString();
}

export const listLinks = async () => (await db("SELECT * FROM links ORDER BY created_at DESC")) as unknown as Link[];

export async function findLink(slug: string) {
  const rows = await db("SELECT * FROM links WHERE slug = ?", [slug]);
  return rows[0] as unknown as Link | undefined;
}

export async function createLink(link: Omit<Link, "created_at">) {
  await db(
    `INSERT INTO links (slug, destination, source, medium, campaign, term, content, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [link.slug, link.destination, link.source, link.medium, link.campaign, link.term, link.content, new Date().toISOString()],
  );
}

export const deleteLink = async (slug: string) => void (await db("DELETE FROM links WHERE slug = ?", [slug]));
