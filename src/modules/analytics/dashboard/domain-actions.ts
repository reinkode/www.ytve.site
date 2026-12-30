"use server";
import { allowsGenerally, currentContext } from "../server/context";
import { lookupDomain } from "../server/domain-dns";
import { listDomains } from "../server/domains";
import { addAlias, canAlias, isAlias } from "../server/hostinger";

/** Only who manages the website, and only about a domain that was added here. */
async function mayCheck(name: string) {
  const context = await currentContext();
  return Boolean(context && !context.workspace && allowsGenerally(context, "edit") && (await listDomains()).includes(name));
}

/** DNS of a registered domain, for the check on screen. */
export async function checkDns(name: string) {
  if (!(await mayCheck(name))) return null;
  return lookupDomain(name).catch(() => null);
}

export type Activation = { state: "added" | "already" | "dns" | "failed"; detail: string };

/** Adds the domain to the hosting as an alias of this website, once its DNS points here. */
export async function activateDomain(name: string): Promise<Activation> {
  if (!canAlias() || !(await mayCheck(name))) return { state: "failed", detail: "" };
  try {
    if (await isAlias(name)) return { state: "already", detail: "" };
    const { root, site, ip } = await lookupDomain(name);
    // Every record has to lead here: an old one left beside the right one would break it now and then.
    const ready = root.a.length > 0 && root.a.every((address) => site.a.includes(address)) && root.aaaa.every((address) => site.aaaa.includes(address));
    if (!ready) return { state: "dns", detail: [[...root.a, ...root.aaaa].join(", ") || "–", ip.join(", ")].join("|") };
    await addAlias(name);
    return { state: "added", detail: "" };
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    console.error("Domain activation error:", detail);
    return { state: "failed", detail };
  }
}
