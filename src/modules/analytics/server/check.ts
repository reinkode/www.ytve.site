// Asks a short link's destination whether it answers. Only the owner can trigger it.
import { lookup } from "node:dns/promises";
import { BlockList, isIP } from "node:net";

/** "unverified" is a doubt, not a failure: many sites turn away automatic checks while working for people. */
export type Health = "online" | "unverified" | "missing" | "error" | "offline";

// Answers that mean the address really cannot be reached.
const unreachable = ["ENOTFOUND", "ECONNREFUSED", "EHOSTUNREACH", "ENETUNREACH"];

// A destination must never make the server call itself or its private network.
const internal = new BlockList();
for (const [net, bits] of [["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16], ["172.16.0.0", 12], ["192.168.0.0", 16]] as const) internal.addSubnet(net, bits, "ipv4");
for (const [net, bits] of [["::", 127], ["fc00::", 7], ["fe80::", 10]] as const) internal.addSubnet(net, bits, "ipv6");

async function isPublic(url: URL) {
  if (url.protocol !== "http:" && url.protocol !== "https:") return false;
  const host = url.hostname.replace(/^\[|\]$/g, "");
  const addresses = isIP(host) ? [host] : (await lookup(host, { all: true })).map((a) => a.address);
  return addresses.length > 0 && addresses.every((a) => !internal.check(a, isIP(a) === 6 ? "ipv6" : "ipv4"));
}

export async function checkUrl(target: string): Promise<{ health: Health; status?: number }> {
  const signal = AbortSignal.timeout(8000);
  try {
    let url = new URL(target);
    // Redirects are followed by hand so that every step is checked.
    for (let step = 0; step < 6; step++) {
      if (!(await isPublic(url))) return { health: "offline" };
      const response = await fetch(url, { redirect: "manual", signal, cache: "no-store", headers: { "User-Agent": "Mozilla/5.0 (compatible; LinkCheck/1.0)", Accept: "text/html,*/*" } });
      await response.body?.cancel();
      const { status } = response;
      const next = response.headers.get("location");
      if (status >= 300 && status < 400 && next) {
        url = new URL(next, url);
        continue;
      }
      // Other refusals (400, 403, 429, 503, 999...) are how sites usually answer robots.
      const health: Health = status < 400 ? "online" : status === 404 || status === 410 ? "missing" : status >= 500 && status < 600 && status !== 503 ? "error" : "unverified";
      return { health, status };
    }
    return { health: "unverified" };
  } catch (error) {
    const { code, cause } = error as { code?: string; cause?: { code?: string } };
    return { health: unreachable.includes(cause?.code ?? code ?? "") ? "offline" : "unverified" };
  }
}
