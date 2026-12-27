import type { NextRequest } from "next/server";
import { recordEvent } from "../server/analytics";
import { clientIp, createLimiter } from "../server/rate-limit";

const isRateLimited = createLimiter(120, 10 * 60 * 1000);
// Leads are recorded by the server, never taken from the browser.
const allowed = ["view", "subscribe", "youtube", "video"] as const;

export async function POST(request: NextRequest) {
  const done = new Response(null, { status: 204 });
  if (request.headers.get("sec-fetch-site") === "cross-site") return done;
  if (isRateLimited(clientIp(request.headers))) return done;
  const body = await request.json().catch(() => null);
  const type = allowed.find((t) => t === body?.type);
  if (type) await recordEvent(request.headers, type, body);
  return done;
}
