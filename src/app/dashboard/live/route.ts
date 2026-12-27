import type { NextRequest } from "next/server";
import { normalizePath } from "@/lib/address";
import { isSignedIn } from "@/lib/auth";
import { getLive } from "@/lib/report";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  if (!(await isSignedIn())) return new Response(null, { status: 401 });
  const query = request.nextUrl.searchParams;
  const path = query.get("path");
  const param = query.get("param");
  const value = query.get("value");
  try {
    const live = await getLive({ path: path ? normalizePath(path) : undefined, ...(param && value ? { param, value } : {}) });
    return Response.json(live, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("Live statistics error:", error instanceof Error ? error.message : error);
    return new Response(null, { status: 500 });
  }
}
