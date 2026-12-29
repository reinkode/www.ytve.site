// Server-only: what a domain's DNS says, next to the addresses of this website.
import { Resolver } from "node:dns/promises";
import { siteHost } from "../config";

export type Records = { a: string[]; aaaa: string[] };
export type DomainDns = { root: Records; www: Records; caa: boolean; site: Records; ip: string[] };

// Public resolvers: what visitors see, and the machine's own may not answer to Node.
const resolver = new Resolver({ timeout: 4000, tries: 2 });
resolver.setServers(["1.1.1.1", "8.8.8.8"]);

// "There is no such record" is an answer; a lookup that could not be made is not.
function none(error: NodeJS.ErrnoException): never[] {
  if (error.code === "ENOTFOUND" || error.code === "ENODATA") return [];
  throw error;
}

async function records(name: string): Promise<Records> {
  const [a, aaaa] = await Promise.all([resolver.resolve4(name).catch(none), resolver.resolve6(name).catch(none)]);
  return { a, aaaa };
}

/** The website's addresses: those without "www." are the hosting itself; with it, maybe a CDN's. */
export async function siteAddresses() {
  const [own, www] = await Promise.all([records(siteHost.replace(/^www\./, "")), records(siteHost)]);
  return { site: { a: [...new Set([...own.a, ...www.a])], aaaa: [...new Set([...own.aaaa, ...www.aaaa])] }, ip: own.a.length ? own.a : www.a };
}

export async function lookupDomain(name: string): Promise<DomainDns> {
  const [root, www, caa, ours] = await Promise.all([records(name), records(`www.${name}`), resolver.resolveCaa(name).catch(none).then((list) => list.length > 0), siteAddresses()]);
  return { root, www, caa, ...ours };
}
