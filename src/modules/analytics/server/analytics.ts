// Server-only, cookieless statistics.
import { announce } from "./events";
import { browserLanguage } from "./language";
import { createHash } from "node:crypto";
import { isHostingRobot, normalizePath, parseParams } from "./address";
import { db, isDatabaseConfigured } from "./db";
import { clientIp } from "./rate-limit";

export const eventTypes = ["view", "click", "subscribe", "youtube", "video", "lead"] as const;
export type EventType = (typeof eventTypes)[number];

type EventData = Partial<Record<"path" | "lang" | "referrer" | "query" | "slug" | "alias" | "clid" | "domain", unknown>>;

export const clean = (value: unknown, max = 100) => (typeof value === "string" ? value.trim().slice(0, max) : "");

export const BOTS = /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|curl|wget|python|headless|monitor|lighthouse/i;

export function device(ua: string) {
  if (/ipad|tablet|(android(?!.*mobile))/i.test(ua)) return "tablet";
  return /mobi|iphone|android/i.test(ua) ? "mobile" : "desktop";
}

export function browser(ua: string) {
  if (/instagram|fban|fbav|tiktok|musical_ly/i.test(ua)) return "In-app";
  if (/edg\//i.test(ua)) return "Edge";
  if (/opr\//i.test(ua)) return "Opera";
  if (/samsungbrowser/i.test(ua)) return "Samsung";
  if (/firefox|fxios/i.test(ua)) return "Firefox";
  if (/chrome|crios/i.test(ua)) return "Chrome";
  return /safari/i.test(ua) ? "Safari" : "Other";
}

/** Stores one event. Never throws: statistics must not break the site. */
export async function recordEvent(headers: Headers, type: EventType, data: EventData = {}) {
  const ua = headers.get("user-agent") ?? "";
  if (!isDatabaseConfigured() || !ua || BOTS.test(ua)) return;
  const now = new Date().toISOString();
  const day = now.slice(0, 10);
  // Changes every day, so a visitor cannot be followed over time.
  const secret = process.env.DATABASE_URL ?? "local";
  const visitor = createHash("sha256").update(`${day}|${clientIp(headers)}|${ua}|${secret}`).digest("hex").slice(0, 16);
  // The dashboard is never part of the statistics, not even a mistyped address of it.
  const path = normalizePath(clean(data.path, 300));
  if (path === "/dashboard" || path.startsWith("/dashboard/")) return;
  const params = parseParams(clean(data.query, 3000));
  if (isHostingRobot(clientIp(headers), params)) return;
  try {
    await db(
      `INSERT INTO events (day, created_at, type, path, lang, referrer, source, medium, campaign, device, browser, visitor, slug, params, ip, browser_lang, clid, domain, alias)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [day, now, type, path, clean(data.lang, 5), clean(data.referrer), params.utm_source ?? "",
        params.utm_medium ?? "", params.utm_campaign ?? "", device(ua), browser(ua), visitor, clean(data.slug, 64), JSON.stringify(params), clientIp(headers).slice(0, 45), browserLanguage(headers), clean(data.clid, 32), clean(data.domain, 253), clean(data.alias, 64)],
    );
    announce({ type, path });
  } catch (error) {
    console.error("Statistics error:", error instanceof Error ? error.message : error);
  }
}
