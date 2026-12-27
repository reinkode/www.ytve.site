// Server-only, cookieless statistics. No IP address is ever stored.
import { createHash } from "node:crypto";
import { db, isDatabaseConfigured } from "@/lib/db";
import { clientIp } from "@/lib/rate-limit";

export const eventTypes = ["view", "click", "subscribe", "youtube", "video", "lead"] as const;
export type EventType = (typeof eventTypes)[number];

type EventData = Partial<Record<"path" | "lang" | "referrer" | "source" | "medium" | "campaign" | "slug", unknown>>;

export const clean = (value: unknown, max = 100) => (typeof value === "string" ? value.trim().slice(0, max) : "");

const BOTS = /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|curl|wget|python|headless|monitor|lighthouse/i;

function device(ua: string) {
  if (/ipad|tablet|(android(?!.*mobile))/i.test(ua)) return "tablet";
  return /mobi|iphone|android/i.test(ua) ? "mobile" : "desktop";
}

function browser(ua: string) {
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
  try {
    await db(
      `INSERT INTO events (day, created_at, type, path, lang, referrer, source, medium, campaign, device, browser, visitor, slug)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [day, now, type, clean(data.path, 200), clean(data.lang, 5), clean(data.referrer), clean(data.source),
        clean(data.medium), clean(data.campaign), device(ua), browser(ua), visitor, clean(data.slug, 64)],
    );
  } catch (error) {
    console.error("Statistics error:", error instanceof Error ? error.message : error);
  }
}
