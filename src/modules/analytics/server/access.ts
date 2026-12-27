// Server-only log of who opens or tries to open the dashboard. It never adds to the statistics.
import { browser, device } from "./analytics";
import { db, isDatabaseConfigured } from "./db";
import { clientIp } from "./rate-limit";

export type Outcome = "opened" | "ok" | "wrong" | "locked";
export type Access = { created_at: string; outcome: Outcome; device: string; browser: string; ip: string; username: string };

const KEEP_DAYS = 90;
const REPEAT_MINUTES = 30;
const ago = (ms: number) => new Date(Date.now() - ms).toISOString();

/** Never throws: the log must not block the owner from signing in. */
export async function recordAccess(headers: Headers, outcome: Outcome, username = "") {
  if (!isDatabaseConfigured()) return;
  const ua = headers.get("user-agent") ?? "";
  const ip = clientIp(headers).slice(0, 45);
  const entry = [outcome, device(ua), browser(ua)];
  try {
    // Reloads and repeated blocked attempts would bury everything else.
    if (outcome === "opened" || outcome === "locked") {
      const also = outcome === "opened" ? "ok" : outcome;
      const recent = await db(
        "SELECT id FROM access WHERE created_at >= ? AND outcome IN (?, ?) AND device = ? AND browser = ? AND ip = ? AND username = ? LIMIT 1",
        [ago(REPEAT_MINUTES * 60_000), outcome, also, entry[1], entry[2], ip, username],
      );
      if (recent.length) return;
    }
    await db("INSERT INTO access (created_at, outcome, device, browser, ip, username) VALUES (?, ?, ?, ?, ?, ?)", [new Date().toISOString(), ...entry, ip, username]);
    await db("DELETE FROM access WHERE created_at < ?", [ago(KEEP_DAYS * 86_400_000)]);
  } catch (error) {
    console.error("Access log error:", error instanceof Error ? error.message : error);
  }
}

export const outcomes: Outcome[] = ["ok", "opened", "wrong", "locked"];

/** The latest 100 entries, optionally of one result or of one user ("admin" is stored without a name). */
export async function listAccess(outcome?: string, user?: string) {
  const where: string[] = [];
  const values: string[] = [];
  if (outcomes.includes(outcome as Outcome)) {
    where.push("outcome = ?");
    values.push(outcome!);
  }
  if (user) {
    where.push("username IN (?, ?)");
    values.push(user, user === "admin" ? "" : user);
  }
  const sql = `SELECT created_at, outcome, device, browser, ip, username FROM access${where.length ? ` WHERE ${where.join(" AND ")}` : ""} ORDER BY id DESC LIMIT 100`;
  return (await db(sql, values)) as unknown as Access[];
}
