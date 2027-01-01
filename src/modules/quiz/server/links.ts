// Server-only: the short links that lead to a quiz follow what happens to it.
import { siteUrl } from "@/modules/analytics/config";
import { db } from "@/modules/analytics/server/db";
import { aliasesOf } from "@/modules/analytics/shared/link-url";
import { quizPath } from "../config";
import { deleteShortlink, listShortlinks, saveShortlink, setShortlinkEnabled, type Shortlink } from "@/modules/analytics/server/shortlinks";

const host = (url: URL) => url.hostname.replace(/^www\./, "");

/** Whether an address, relative or complete, opens this quiz. */
function pointsTo(address: string, token: string) {
  if (!address) return false;
  try {
    const url = new URL(address, siteUrl);
    return host(url) === host(new URL(siteUrl)) && new RegExp(`^/(?:[a-z]{2}/)?q/${token}/?$`).test(url.pathname);
  } catch {
    return false;
  }
}

export const linksTo = (links: Shortlink[], token: string) => links.filter((link) => [link.destination, link.ios, link.android].some((address) => pointsTo(address, token)));

const quizLinks = async (token: string) => linksTo(await listShortlinks(), token);

// Remembers which links a paused quiz switched off, so that resuming leaves alone those paused by hand.
// A link is known by its creation time, which a rename does not change.
const table = () => db("CREATE TABLE IF NOT EXISTS quiz_paused_links (token VARCHAR(32) NOT NULL, link VARCHAR(24) NOT NULL)");

export async function pauseLinks(token: string) {
  await table();
  for (const link of (await quizLinks(token)).filter((l) => l.enabled)) {
    await db("INSERT INTO quiz_paused_links (token, link) VALUES (?, ?)", [token, link.created_at]);
    await setShortlinkEnabled(link.slug, false);
  }
}

export async function resumeLinks(token: string) {
  await table();
  const paused = new Set((await db("SELECT link FROM quiz_paused_links WHERE token = ?", [token])).map((row) => String(row.link)));
  if (!paused.size) return;
  for (const link of await listShortlinks()) if (paused.has(link.created_at)) await setShortlinkEnabled(link.slug, true);
  await db("DELETE FROM quiz_paused_links WHERE token = ?", [token]);
}

/** The links keep their name and statistics, and lead somewhere else. */
export async function redirectLinks(token: string, destination: string) {
  for (const link of await quizLinks(token)) {
    await saveShortlink(
      {
        ...link,
        destination: pointsTo(link.destination, token) ? destination : link.destination,
        ios: pointsTo(link.ios, token) ? "" : link.ios,
        android: pointsTo(link.android, token) ? "" : link.android,
      },
      true,
    );
  }
  await resumeLinks(token);
}

/** Removes the links and their statistics. */
export async function deleteLinks(token: string) {
  await table();
  for (const link of await quizLinks(token)) await deleteShortlink(link.slug);
  await db("DELETE FROM quiz_paused_links WHERE token = ?", [token]);
}

export const isQuizAddress = pointsTo;

/**
 * One address stops leading to the quiz and goes to another page. An alias becomes a link of
 * its own so the rest stay; a link's own name takes its aliases with it.
 */
export async function unlinkAddress(token: string, name: string, destination: string) {
  await table();
  const link = (await quizLinks(token)).find((l) => l.slug === name || aliasesOf(l).includes(name));
  if (!link) return;
  const [held] = await db("SELECT link FROM quiz_paused_links WHERE token = ? AND link = ?", [token, link.created_at]);
  const elsewhere = { destination, ios: "", android: "", enabled: held ? 1 : link.enabled };
  if (link.slug === name) {
    await saveShortlink({ ...link, ...elsewhere }, true);
    await db("DELETE FROM quiz_paused_links WHERE token = ? AND link = ?", [token, link.created_at]);
  } else {
    await saveShortlink({ ...link, aliases: aliasesOf(link).filter((alias) => alias !== name).join(",") }, true);
    await saveShortlink({ ...link, ...elsewhere, slug: name, aliases: "", alias_utms: "", created_at: new Date().toISOString() }, false);
  }
}

/** An existing link starts leading to the quiz, paused with it if the quiz is paused. */
export async function linkExisting(token: string, slug: string, quizEnabled: boolean) {
  await table();
  const link = (await listShortlinks()).find((l) => l.slug === slug);
  if (!link) return;
  await saveShortlink({ ...link, destination: `${quizPath(token)}/`, ios: "", android: "" }, true);
  if (!quizEnabled && link.enabled) {
    await db("INSERT INTO quiz_paused_links (token, link) VALUES (?, ?)", [token, link.created_at]);
    await setShortlinkEnabled(link.slug, false);
  }
}
