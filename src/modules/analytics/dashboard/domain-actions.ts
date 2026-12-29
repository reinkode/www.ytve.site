"use server";
import { allowsGenerally, currentContext } from "../server/context";
import { lookupDomain } from "../server/domain-dns";
import { listDomains } from "../server/domains";

/** DNS of a registered domain, for the check on screen. */
export async function checkDns(name: string) {
  const context = await currentContext();
  if (!context || context.workspace || !allowsGenerally(context, "edit") || !(await listDomains()).includes(name)) return null;
  return lookupDomain(name).catch(() => null);
}
