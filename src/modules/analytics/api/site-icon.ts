// The icon service answers 404 with a picture of its own, which a browser would show as if it were the
// site's. Passing it through here lets only real icons arrive, and the owner's browser never contacts it.
import type { NextRequest } from "next/server";
import { currentContext } from "../server/context";

export const dynamic = "force-dynamic";

const none = () => new Response(null, { status: 404, headers: { "Cache-Control": "private, max-age=3600" } });

export async function GET(request: NextRequest) {
  if (!(await currentContext())) return new Response(null, { status: 401 });
  const domain = (request.nextUrl.searchParams.get("domain") ?? "").toLowerCase();
  if (domain.length > 253 || !/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(domain)) return none();
  try {
    const response = await fetch(`https://icons.duckduckgo.com/ip3/${domain}.ico`, { signal: AbortSignal.timeout(5000), cache: "no-store" });
    const type = response.headers.get("content-type") ?? "";
    // No SVG: it can carry scripts and would be served from this website.
    if (response.status !== 200 || !type.startsWith("image/") || type.includes("svg")) return none();
    const image = await response.arrayBuffer();
    if (!image.byteLength || image.byteLength > 500_000) return none();
    return new Response(image, { headers: { "Content-Type": type, "Cache-Control": "private, max-age=86400", "X-Content-Type-Options": "nosniff" } });
  } catch {
    return none();
  }
}
