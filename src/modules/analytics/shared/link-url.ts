// Final address of a short link. Shared by the redirect and the form preview, so keep it free of server imports.
import { siteUrl } from "../config";

export const utmFields = ["source", "medium", "campaign", "term", "content"] as const;

export type LinkTarget = Record<"destination" | "ios" | "android" | "params" | (typeof utmFields)[number], string>;

/**
 * Device destination plus parameters. For a name that appears more than once, what belongs to the
 * link wins: first the destination's own, then the link's UTM tags and additional parameters, and
 * only then what the visitor arrived with. Names are compared ignoring case, as statistics do.
 * The UTM tags of the alias used are the exception: they replace any other value of the same name.
 */
export function targetUrl(link: LinkTarget, userAgent = "", search = "", aliasUtms = "") {
  const device = /iphone|ipad|ipod/i.test(userAgent) ? link.ios : /android/i.test(userAgent) ? link.android : "";
  const url = new URL(device || link.destination, siteUrl);
  const taken = new Set([...url.searchParams.keys()].map((key) => key.toLowerCase()));
  /** Adds the names that are still free; a list may repeat one of its own. */
  const add = (entries: Iterable<[string, string]>) => {
    const added: string[] = [];
    for (const [key, value] of entries) {
      if (taken.has(key.toLowerCase())) continue;
      url.searchParams.append(key, value);
      added.push(key.toLowerCase());
    }
    for (const key of added) taken.add(key);
  };
  add(utmFields.filter((field) => link[field]).map((field): [string, string] => [`utm_${field}`, link[field]]));
  add(new URLSearchParams(link.params));
  add(new URLSearchParams(search));
  for (const [key, value] of new URLSearchParams(aliasUtms)) {
    for (const old of [...url.searchParams.keys()]) if (old.toLowerCase() === key) url.searchParams.delete(old);
    url.searchParams.append(key, value);
  }
  return url.toString();
}

/** What goes before the short name: the link's own domain, or the website's. */
export const linkBase = (domain?: string) => (domain ? `https://${domain}` : siteUrl);

/** The other names that answer like the link's own one, stored comma separated. */
export const aliasesOf = (link: { aliases?: string }) => (link.aliases ? link.aliases.split(",") : []);
export const maxAliases = 20;

/** The UTM tags of each alias, as a query string; stored as JSON. */
export function aliasUtmsOf(link: { alias_utms?: string | null }): Record<string, string> {
  try {
    return JSON.parse(link.alias_utms || "{}");
  } catch {
    return {};
  }
}
