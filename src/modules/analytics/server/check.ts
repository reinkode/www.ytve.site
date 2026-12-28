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

/** Asks for an address, following redirects by hand so that every step is checked. */
async function ask(url: URL, signal: AbortSignal) {
  for (let step = 0; step < 6; step++) {
    if (!(await isPublic(url))) return "private";
    const response = await fetch(url, { redirect: "manual", signal, cache: "no-store", headers: { "User-Agent": "Mozilla/5.0 (compatible; LinkCheck/1.0)", Accept: "text/html,*/*" } });
    const next = response.headers.get("location");
    if (response.status < 300 || response.status >= 400 || !next) return response;
    await response.body?.cancel();
    url = new URL(next, url);
  }
  return "loop";
}

export async function checkUrl(target: string): Promise<{ health: Health; status?: number }> {
  try {
    const response = await ask(new URL(target), AbortSignal.timeout(8000));
    if (response === "private") return { health: "offline" };
    if (response === "loop") return { health: "unverified" };
    await response.body?.cancel();
    const { status } = response;
    // Other refusals (400, 403, 429, 503, 999...) are how sites usually answer robots.
    const health: Health = status < 400 ? "online" : status === 404 || status === 410 ? "missing" : status >= 500 && status < 600 && status !== 503 ? "error" : "unverified";
    return { health, status };
  } catch (error) {
    const { code, cause } = error as { code?: string; cause?: { code?: string } };
    return { health: unreachable.includes(cause?.code ?? code ?? "") ? "offline" : "unverified" };
  }
}

const entities: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", ndash: "–", mdash: "—" };
const decode = (text: string) =>
  text.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (all, name: string) => {
    if (name[0] !== "#") return entities[name.toLowerCase()] ?? all;
    const code = Number(name[1].toLowerCase() === "x" ? `0x${name.slice(2)}` : name.slice(1));
    return code >= 0 && code <= 0x10ffff ? String.fromCodePoint(code) : all;
  });

/** The first part of a page, which holds its title; the rest is never downloaded. */
async function head(response: Response) {
  const reader = response.body?.getReader();
  const chunks: Uint8Array[] = [];
  for (let size = 0; reader && size < 600_000; ) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    size += value.length;
  }
  await reader?.cancel();
  const bytes = Buffer.concat(chunks);
  const charset = /charset=["']?([\w-]+)/i.exec(`${response.headers.get("content-type")} ${bytes.subarray(0, 2000)}`)?.[1];
  try {
    return new TextDecoder(charset || "utf-8").decode(bytes);
  } catch {
    return bytes.toString("utf8");
  }
}

/** The title of a public page, or "" when it cannot be read. */
export async function pageTitle(url: URL) {
  const signal = AbortSignal.timeout(8000);
  try {
    // YouTube often answers servers with a consent page; its embedding service gives the title.
    if (/(^|\.)(youtube\.com|youtu\.be)$/.test(url.hostname)) {
      const embed = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(url.toString())}`, { signal, cache: "no-store" });
      if (embed.ok) return String((await embed.json()).title ?? "").slice(0, 150);
    }
    const response = await ask(url, signal);
    if (typeof response === "string" || !response.ok || !response.headers.get("content-type")?.includes("html")) return "";
    const html = await head(response);
    const meta = /<meta[^>]+(?:property|name)=["']og:title["'][^>]*>/i.exec(html)?.[0];
    const found = (meta && /content=(["'])(.*?)\1/is.exec(meta)?.[2]) || /<title[^>]*>([^<]*)<\/title>/i.exec(html)?.[1] || "";
    return decode(found).replace(/\s+/g, " ").trim().slice(0, 150);
  } catch {
    return "";
  }
}
