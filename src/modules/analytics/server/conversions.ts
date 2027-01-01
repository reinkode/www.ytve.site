// Server-only: stores a conversion reported from another website and joins it to its click.
import { attributionDays, isClid } from "../shared/conversion";
import { db, isDatabaseConfigured } from "./db";
import { announce } from "./events";

export type Conversion = { clid: string; goal: string; value: string; currency: string; order: string };

const PER_CLICK = 50;

/** Never says whether it was stored, and never throws: the page reporting it must not be able to probe. */
export async function recordConversion({ clid, goal, value, currency, order }: Conversion) {
  if (!isDatabaseConfigured() || !isClid(clid)) return;
  try {
    const [click] = await db("SELECT * FROM events WHERE clid = ? AND type = 'click' LIMIT 1", [clid]);
    if (!click || Date.now() - Date.parse(String(click.created_at)) > attributionDays * 86_400_000) return;
    const name = goal.trim().slice(0, 40) || "conversion";
    const ref = order.trim().slice(0, 64);
    // Reloading the thank-you page, or a repeated notice, must not count twice.
    const stored = await db("SELECT goal, ref FROM events WHERE clid = ? AND type = 'external'", [clid]);
    if (stored.length >= PER_CLICK || stored.some((row) => row.goal === name && row.ref === ref)) return;
    const amount = Number(value);
    const money = value.trim() && Number.isFinite(amount) && amount >= 0 && amount <= 1e9
      ? `${amount.toFixed(2)}${/^[a-z]{3}$/i.test(currency) ? ` ${currency.toUpperCase()}` : ""}` : "";
    const now = new Date().toISOString();
    // Everything about the person is what was already known from the click.
    await db(
      `INSERT INTO events (day, created_at, type, path, lang, referrer, source, medium, campaign, device, browser, visitor, slug, params, ip, browser_lang, clid, goal, value, ref, alias)
       VALUES (?, ?, 'external', ?, '', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [now.slice(0, 10), now, click.path, click.referrer, click.source, click.medium, click.campaign, click.device, click.browser,
        click.visitor, click.slug, click.params, click.ip, click.browser_lang, clid, name, money, ref, click.alias].map((v) => String(v ?? "")),
    );
    announce({ type: "external", path: String(click.path) });
  } catch (error) {
    console.error("Conversion error:", error instanceof Error ? error.message : error);
  }
}
