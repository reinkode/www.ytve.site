import { NextResponse, type NextRequest } from "next/server";
import { isLocale } from "@/i18n/config";
import { brevoConfig, saveLead } from "@/lib/brevo";

// Basic abuse protection: a few requests per visitor, kept in memory.
const WINDOW_MS = 10 * 60 * 1000;
const MAX_REQUESTS = 5;
const hits = new Map<string, number[]>();

function isRateLimited(ip: string) {
  const now = Date.now();
  if (hits.size > 5000) hits.clear();
  const recent = (hits.get(ip) ?? []).filter((time) => now - time < WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > MAX_REQUESTS;
}

const reply = (status: number) => NextResponse.json({ ok: status === 200 }, { status });
const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");

export async function POST(request: NextRequest) {
  if (!brevoConfig()) return reply(503);
  if (isRateLimited(request.headers.get("x-forwarded-for")?.split(",")[0] ?? "unknown")) return reply(429);

  const body = await request.json().catch(() => null);
  if (!body) return reply(400);
  // Hidden field that only bots fill in.
  if (text(body.website)) return reply(200);

  const email = text(body.email).toLowerCase();
  const name = text(body.name);
  const message = text(body.message);
  const locale = isLocale(body.locale) ? body.locale : "en";

  const valid =
    body.consent === true &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) &&
    email.length <= 254 &&
    name.length > 0 &&
    name.length <= 100 &&
    message.length <= 2000;
  if (!valid) return reply(400);

  try {
    await saveLead({ email, name, message, locale });
    return reply(200);
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    return reply(502);
  }
}
