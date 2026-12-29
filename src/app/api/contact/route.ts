import { NextResponse, type NextRequest } from "next/server";
import { isLocale } from "@/i18n/config";
import { recordEvent } from "@/modules/analytics/server/analytics";
import { brevoConfig, saveLead } from "@/lib/brevo";
import { clientIp, createLimiter } from "@/modules/analytics/server/rate-limit";

// Basic abuse protection: a few requests per visitor.
const isRateLimited = createLimiter(5, 10 * 60 * 1000);

const reply = (status: number) => NextResponse.json({ ok: status === 200 }, { status });
const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");

export async function POST(request: NextRequest) {
  if (!brevoConfig()) return reply(503);
  if (isRateLimited(clientIp(request.headers))) return reply(429);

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
    await saveLead({ email, name, note: `Website form (${locale})\nName: ${name}\n\n${message}` });
    await recordEvent(request.headers, "lead", { path: `/${locale}/`, lang: locale });
    return reply(200);
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    return reply(502);
  }
}
