import type { NextRequest } from "next/server";
import { normalizePath } from "../server/address";
import { isSignedIn } from "../server/auth";
import { getLive } from "../server/report";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  if (!(await isSignedIn())) return new Response(null, { status: 401 });
  const query = request.nextUrl.searchParams;
  const path = query.get("path");
  const param = query.get("param");
  const value = query.get("value");
  const ip = query.get("ip") ?? undefined;
  try {
    const live = await getLive({ ip, path: path ? normalizePath(path) : undefined, ...(param && value ? { param, value } : {}) });
    return Response.json(live, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("Live statistics error:", error instanceof Error ? error.message : error);
    return new Response(null, { status: 500 });
  }
}
