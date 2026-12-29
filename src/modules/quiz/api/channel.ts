import { NextResponse, type NextRequest } from "next/server";
import { clientIp, createLimiter } from "@/modules/analytics/server/rate-limit";
import { findQuiz } from "../server/store";
import { readChannel } from "../server/youtube";

// Each reading spends quota of the YouTube API.
const isRateLimited = createLimiter(6, 10 * 60 * 1000);

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams;
  // Only someone answering an open quiz may ask.
  const quiz = await findQuiz(query.get("token") ?? "").catch(() => undefined);
  if (!quiz?.enabled || isRateLimited(clientIp(request.headers))) return NextResponse.json({ state: "error" }, { status: 403 });
  return NextResponse.json(await readChannel((query.get("channel") ?? "").slice(0, 200)), { headers: { "Cache-Control": "no-store" } });
}
