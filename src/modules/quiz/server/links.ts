// Server-only: the short links that lead to a quiz follow what happens to it.
import { siteUrl } from "@/modules/analytics/config";
import { db } from "@/modules/analytics/server/db";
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
