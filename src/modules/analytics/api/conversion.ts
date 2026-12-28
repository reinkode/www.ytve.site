// Public endpoint for conversions: the script, the image pixel and server-to-server notices all end here.
import type { NextRequest } from "next/server";
import { recordConversion } from "../server/conversions";
import { clientIp, createLimiter } from "../server/rate-limit";
import { clidParam } from "../shared/conversion";

export const dynamic = "force-dynamic";

const isRateLimited = createLimiter(300, 10 * 60 * 1000);
const pixel = Buffer.from("R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7", "base64");

async function record(request: NextRequest, body: Record<string, unknown> = {}) {
  if (isRateLimited(clientIp(request.headers))) return;
  const query = request.nextUrl.searchParams;
  const read = (name: string) => String(query.get(name) ?? body[name] ?? "").slice(0, 100);
  let clid = read(clidParam) || read("clid");
  if (!clid) {
    // A plain image cannot read the address of its page; the browser may tell it.
    try {
      clid = new URL(request.headers.get("referer") ?? "").searchParams.get(clidParam) ?? "";
    } catch {
      // No referrer.
    }
  }
  await recordConversion({ clid, goal: read("goal"), value: read("value"), currency: read("currency"), order: read("order") });
}

export async function GET(request: NextRequest) {
  await record(request);
  return new Response(pixel, { headers: { "Content-Type": "image/gif", "Cache-Control": "no-store", "Cross-Origin-Resource-Policy": "cross-origin" } });
}

export async function POST(request: NextRequest) {
  const text = (await request.text().catch(() => "")).slice(0, 20_000);
  let body: Record<string, unknown> = {};
  try {
    body = text.trimStart().startsWith("{") ? JSON.parse(text) : Object.fromEntries(new URLSearchParams(text));
  } catch {
    // Not readable: only the address is used.
  }
  await record(request, body);
  return new Response(null, { status: 204, headers: { "Access-Control-Allow-Origin": "*" } });
}
