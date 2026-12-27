// Server-only log of who opens or tries to open the dashboard. It never adds to the statistics and stores no IP.
import { browser, device } from "@/lib/analytics";
import { db, isDatabaseConfigured } from "@/lib/db";

export type Outcome = "opened" | "ok" | "wrong" | "locked";
export type Access = { created_at: string; outcome: Outcome; device: string; browser: string };

const KEEP_DAYS = 90;
const REPEAT_MINUTES = 30;
const ago = (ms: number) => new Date(Date.now() - ms).toISOString();

/** Never throws: the log must not block the owner from signing in. */
export async function recordAccess(headers: Headers, outcome: Outcome) {
  if (!isDatabaseConfigured()) return;
  const ua = headers.get("user-agent") ?? "";
  const entry = [outcome, device(ua), browser(ua)];
  try {
    // Reloads and repeated blocked attempts would bury everything else.
    if (outcome === "opened" || outcome === "locked") {
      const also = outcome === "opened" ? "ok" : outcome;
      const recent = await db(
        "SELECT id FROM access WHERE created_at >= ? AND outcome IN (?, ?) AND device = ? AND browser = ? LIMIT 1",
        [ago(REPEAT_MINUTES * 60_000), outcome, also, entry[1], entry[2]],
      );
      if (recent.length) return;
    }
    await db("INSERT INTO access (created_at, outcome, device, browser) VALUES (?, ?, ?, ?)", [new Date().toISOString(), ...entry]);
    await db("DELETE FROM access WHERE created_at < ?", [ago(KEEP_DAYS * 86_400_000)]);
  } catch (error) {
    console.error("Access log error:", error instanceof Error ? error.message : error);
  }
}

export const listAccess = async () =>
  (await db("SELECT created_at, outcome, device, browser FROM access ORDER BY id DESC LIMIT 100")) as unknown as Access[];
