// Tells a domain from a subdomain, which are connected with different steps.
// First the Public Suffix List, the one browsers use, so "com.ve" or "co.uk" count as one ending.
import { parse } from "tldts";

// For an ending the list does not know: these two-part ones still count as one.
const second = /^(com|co|net|org|gob|gov|edu|ac|or|ne|nom|web|info)$/;

function byShape(labels: string[]) {
  const size = labels.length > 2 && labels[labels.length - 1].length === 2 && second.test(labels[labels.length - 2]) ? 3 : 2;
  return labels.slice(-size).join(".");
}

/** The registered domain, and what hangs before it: empty when the name is the domain itself. */
export function domainParts(name: string) {
  const { domain, isIcann } = parse(name);
  const root = (isIcann && domain) || byShape(name.split("."));
  return { root, sub: name === root ? "" : name.slice(0, -root.length - 1) };
}
