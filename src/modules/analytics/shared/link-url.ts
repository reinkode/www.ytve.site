// Final address of a short link. Shared by the redirect and the form preview, so keep it free of server imports.
import { siteUrl } from "../config";

export const utmFields = ["source", "medium", "campaign", "term", "content"] as const;

export type LinkTarget = Record<"destination" | "ios" | "android" | "params" | (typeof utmFields)[number], string>;

/**
 * Device destination plus parameters. Nothing is replaced: the destination keeps its own,
 * then the visitor's are added, then the link's UTM tags and additional parameters,
 * each only where the name is still free.
 */
export function targetUrl(link: LinkTarget, userAgent = "", search = "") {
  const device = /iphone|ipad|ipod/i.test(userAgent) ? link.ios : /android/i.test(userAgent) ? link.android : "";
  const url = new URL(device || link.destination, siteUrl);
  const own = new Set(url.searchParams.keys());
  for (const [key, value] of new URLSearchParams(search)) if (!own.has(key)) url.searchParams.append(key, value);
  const taken = new Set(url.searchParams.keys());
  for (const field of utmFields) {
    const key = `utm_${field}`;
    if (link[field] && !taken.has(key)) {
      url.searchParams.append(key, link[field]);
      taken.add(key);
    }
  }
  for (const [key, value] of new URLSearchParams(link.params)) if (!taken.has(key)) url.searchParams.append(key, value);
  return url.toString();
}

/** What goes before the short name: the link's own domain, or the website's. */
export const linkBase = (domain?: string) => (domain ? `https://${domain}` : siteUrl);

/** The other names that answer like the link's own one, stored comma separated. */
export const aliasesOf = (link: { aliases?: string }) => (link.aliases ? link.aliases.split(",") : []);
export const maxAliases = 20;
