import { renewSession } from "../server/auth";

export const dynamic = "force-dynamic";

/** Pushes the end of the session forward; asked each time the dashboard is opened. */
export async function GET() {
  return new Response(null, { status: (await renewSession()) ? 204 : 401, headers: { "Cache-Control": "private, no-store" } });
}
