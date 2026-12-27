// Server-only log of robot requests. Kept apart so they never mix with the statistics of people.
import { isHostingRobot, normalizePath, parseParams } from "@/lib/address";
import { BOTS } from "@/lib/analytics";
import { db, isDatabaseConfigured } from "@/lib/db";
import { clientIp } from "@/lib/rate-limit";

const KEEP_DAYS = 90;

const NAMES: [RegExp, string][] = [
  [/googlebot|google-inspectiontool|googleother|adsbot|mediapartners/i, "Google"],
  [/bingbot|bingpreview/i, "Bing"],
  [/whatsapp/i, "WhatsApp"],
  [/facebookexternalhit|meta-externalagent|facebot/i, "Facebook / Meta"],
  [/twitterbot/i, "X (Twitter)"],
  [/telegrambot/i, "Telegram"],
  [/linkedinbot/i, "LinkedIn"],
  [/gptbot|oai-searchbot|chatgpt/i, "OpenAI"],
  [/claudebot|claude-user|anthropic/i, "Anthropic"],
  [/applebot/i, "Apple"],
  [/yandex/i, "Yandex"],
  [/ahrefs/i, "Ahrefs"],
  [/semrush/i, "Semrush"],
  [/lighthouse|pagespeed/i, "PageSpeed"],
  [/curl|wget|python|headless/i, "Script / tool"],
];

/** Records the request when it comes from a robot. Never throws. */
export async function recordRobot(headers: Headers, pathname: string, search: string) {
  if (!isDatabaseConfigured()) return;
  const ua = headers.get("user-agent") ?? "";
  const ip = clientIp(headers);
  const hosting = isHostingRobot(ip, parseParams(search));
  if (ua && !hosting && !BOTS.test(ua)) return;
  const name = hosting ? "Hosting" : (NAMES.find(([pattern]) => pattern.test(ua))?.[1] ?? "Other");
  const now = new Date().toISOString();
  try {
    await db("INSERT INTO robots (day, created_at, name, path, ip) VALUES (?, ?, ?, ?, ?)",
      [now.slice(0, 10), now, name, normalizePath(pathname), ip.slice(0, 45)]);
    // Old entries are cleared now and then, not on every request.
    if (Math.random() < 0.02) await db("DELETE FROM robots WHERE day < ?", [new Date(Date.now() - KEEP_DAYS * 86_400_000).toISOString().slice(0, 10)]);
  } catch (error) {
    console.error("Robot log error:", error instanceof Error ? error.message : error);
  }
}
