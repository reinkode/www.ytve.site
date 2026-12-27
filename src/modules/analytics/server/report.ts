// Server-only aggregation and deletion of statistics.
import { isHostingRobot, normalizePath, type Params } from "./address";
import { inPaths } from "../shared/paths";
import { shiftDay } from "../shared/time";
import { db, type Row } from "./db";

const LIMIT = 50_000;

export const utmKeys = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"];

export type Ranking = { label: string; value: number; name?: string; flag?: string }[];
export type Filter = { path?: string; param?: string; value?: string; ip?: string };

function ranking(labels: string[], top = 8): Ranking {
  const counts = new Map<string, number>();
  for (const label of labels) if (label) counts.set(label, (counts.get(label) ?? 0) + 1);
  return [...counts].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value).slice(0, top);
}

function paramsOf(row: Row): Params {
  try {
    return JSON.parse(String(row.params || "{}"));
  } catch {
    return {};
  }
}

export type Range = { from: string; to: string };
/** Pages a workspace may see; undefined is the whole website. */
export type Pages = string[] | undefined;

const within = (pages: Pages, row: Row) => !pages || inPaths(pages, normalizePath(String(row.path)));

const DAY = 86_400_000;
const MAX_DAYS = 366;
const dayOf = (time: number) => new Date(time).toISOString().slice(0, 10);
const timeOf = (day?: string) => (day && /^\d{4}-\d{2}-\d{2}$/.test(day) ? Date.parse(day) : NaN);

export const lastDays = (days: number, today: string): Range => ({ from: shiftDay(today, 1 - days), to: today });

/** A valid range from two dates typed by the user (either order), or nothing. */
export function customRange(today: string, from?: string, to?: string): Range | undefined {
  const a = timeOf(from);
  const b = timeOf(to);
  if (Number.isNaN(a) || Number.isNaN(b)) return;
  const end = Math.min(Math.max(a, b), Date.parse(today));
  const start = Math.max(Math.min(a, b, end), end - (MAX_DAYS - 1) * DAY);
  return { from: dayOf(start), to: dayOf(end) };
}

/** Gives a day of the viewer's zone to each instant. */
export type Local = (instant: string) => string;

// Stored days are UTC and can be one off the viewer's, so one more on each side is read and then trimmed.
const span = (from: string, to: string) => [shiftDay(from, -1), shiftDay(to, 1)];
const localRows = (rows: Row[], from: string, to: string, local: Local) =>
  rows.map((row) => ({ ...row, day: local(String(row.created_at)) }) as Row).filter((row) => String(row.day) >= from && String(row.day) <= to);

const isRobot = (row: Row) => isHostingRobot(String(row.ip ?? ""), paramsOf(row));

const uniqueIps = (rows: Row[]) => new Set(rows.map((row) => String(row.ip ?? "")).filter(Boolean)).size;

const matches = (row: Row, filter: Filter) =>
  (!filter.path || row.path === filter.path) && (!filter.ip || row.ip === filter.ip) && (!filter.param || paramsOf(row)[filter.param] === filter.value);

/** Activity of the last 30 minutes. */
export async function getLive(filter: Filter = {}, pages?: Pages) {
  const now = Date.now();
  const since = new Date(now - 30 * 60_000).toISOString();
  const stored = await db("SELECT * FROM events WHERE day >= ? AND created_at >= ? ORDER BY id DESC LIMIT 5000", [since.slice(0, 10), since]);
  const views = stored
    .filter((row) => row.type === "view" && !isRobot(row) && within(pages, row))
    .map((row) => ({ ...row, path: normalizePath(String(row.path)) }) as Row)
    .filter((row) => matches(row, filter));
  const age = (row: Row) => Math.max(0, Math.floor((now - Date.parse(String(row.created_at))) / 60_000));
  const minutes = Array<number>(30).fill(0);
  for (const row of views) if (age(row) < 30) minutes[29 - age(row)]++;

  return {
    active: new Set(views.filter((row) => age(row) < 5).map((row) => row.visitor)).size,
    views: views.length,
    minutes,
    latest: views.slice(0, 10).map((row) => ({
      at: String(row.created_at),
      path: String(row.path),
      source: String(row.source || row.referrer || "(direct)"),
      device: String(row.device),
      ip: String(row.ip ?? ""),
    })),
  };
}

export type Live = Awaited<ReturnType<typeof getLive>>;

/** The same totals for the period just before, so the dashboard can show the change. */
async function previousTotals(range: Range, length: number, filter: Filter, pages: Pages, local: Local) {
  const start = dayOf(Date.parse(range.from) - length * DAY);
  const stored = await db(`SELECT * FROM events WHERE day >= ? AND day <= ? ORDER BY id DESC LIMIT ${LIMIT}`, span(start, shiftDay(range.from, -1)));
  const rows = localRows(stored, start, shiftDay(range.from, -1), local).filter((row) => !isRobot(row) && within(pages, row)).map((row) => ({ ...row, path: normalizePath(String(row.path)) }) as Row);
  const views = rows.filter((row) => row.type === "view" && matches(row, filter));
  const visitors = new Set(views.map((row) => String(row.visitor)));
  const filtered = Boolean(filter.path || filter.param || filter.ip);
  const count = (type: string) => rows.filter((row) => row.type === type && (!filtered || visitors.has(String(row.visitor)))).length;
  return { views: views.length, visitors: visitors.size, ips: uniqueIps(views), subscribe: count("subscribe"), video: count("video"), leads: count("lead") };
}

export async function getReport(range: Range, local: Local, filter: Filter = {}, pages?: Pages) {
  const length = Math.round((Date.parse(range.to) - Date.parse(range.from)) / DAY) + 1;
  const dates = Array.from({ length }, (_, i) => dayOf(Date.parse(range.from) + i * DAY));
  const stored = await db(`SELECT * FROM events WHERE day >= ? AND day <= ? ORDER BY id DESC LIMIT ${LIMIT}`, span(range.from, range.to));
  const rows = localRows(stored, range.from, range.to, local).filter((row) => !isRobot(row) && within(pages, row)).map((row) => ({ ...row, path: normalizePath(String(row.path)) }) as Row);
  const allViews = rows.filter((row) => row.type === "view");

  const filtered = Boolean(filter.path || filter.param || filter.ip);
  const views = allViews.filter((row) => matches(row, filter));
  // With a filter, actions count when they come from the visitors who arrived that way.
  const visitors = new Set(views.map((row) => String(row.visitor)));
  const of = (type: string) => rows.filter((row) => row.type === type && (!filtered || visitors.has(String(row.visitor))));
  const leads = of("lead");

  // Traffic source of each visitor (they are only recognisable within one day).
  const origin = new Map<string, string>();
  for (const row of [...views].reverse()) {
    const source = String(row.source || row.referrer || "");
    if (source && !origin.has(String(row.visitor))) origin.set(String(row.visitor), source);
  }
  const sourceOf = (visitor: string) => origin.get(visitor) ?? "(direct)";

  const params = views.map(paramsOf);

  // Robots have no visitor or parameters, so a parameter filter leaves none.
  const robotRows = filter.param
    ? []
    : localRows(await db(`SELECT created_at, name, path, ip FROM robots WHERE day >= ? AND day <= ? ORDER BY id DESC LIMIT ${LIMIT}`, span(range.from, range.to)), range.from, range.to, local)
        .filter((row) => within(pages, row) && (!filter.path || row.path === filter.path) && (!filter.ip || row.ip === filter.ip));
  const robots = {
    views: robotRows.length,
    // A robot agent is one robot from one address on one day, like a visitor.
    agents: new Set(robotRows.map((row) => `${row.day}|${row.name}|${row.ip}`)).size,
    // Addresses used by people or robots, each counted once.
    ips: uniqueIps(robotRows),
    allIps: uniqueIps([...views, ...robotRows]),
    names: ranking(robotRows.map((row) => String(row.name)), 20),
    latest: robotRows.slice(0, 100).map((row) => ({ at: String(row.created_at), name: String(row.name), path: String(row.path), ip: String(row.ip) })),
  };
  const paramCard = (key: string) => ({ key, data: ranking(params.map((p) => p[key] ?? "")) });
  const otherKeys = ranking(params.flatMap((p) => Object.keys(p).filter((key) => !utmKeys.includes(key))), 12);

  const leadVisitors = new Set(rows.filter((row) => row.type === "lead").map((row) => String(row.visitor)));
  const addresses = ranking(allViews.map((row) => String(row.path)), 100).map(({ label, value }) => {
    const who = new Set(allViews.filter((row) => row.path === label).map((row) => String(row.visitor)));
    return { path: label, views: value, visitors: who.size, leads: [...who].filter((v) => leadVisitors.has(v)).length };
  });

  return {
    truncated: stored.length === LIMIT,
    robots,
    previous: await previousTotals(range, length, filter, pages, local),
    totals: {
      views: views.length,
      visitors: visitors.size,
      ips: uniqueIps(views),
      subscribe: of("subscribe").length,
      video: of("video").length,
      leads: leads.length,
    },
    daily: dates.map((day) => {
      const onDay = views.filter((row) => row.day === day);
      return { day, views: onDay.length, visitors: new Set(onDay.map((row) => row.visitor)).size };
    }),
    addresses,
    utm: utmKeys.map(paramCard),
    otherParams: otherKeys.map(({ label }) => paramCard(label)),
    ips: ranking(views.map((row) => String(row.ip ?? "")), 50),
    hits: views.map((row): [string, string] => [String(row.ip ?? ""), String(row.visitor)]),
    sources: ranking([...visitors].map(sourceOf)),
    referrers: ranking(views.map((row) => String(row.referrer))),
    leadSources: ranking(leads.map((row) => sourceOf(String(row.visitor)))),
    devices: ranking(views.map((row) => String(row.device))),
    browsers: ranking(views.map((row) => String(row.browser))),
    // Records from before the browser's language was stored have none and are left out.
    languages: ranking(views.map((row) => String(row.browser_lang ?? ""))),
    pageLanguages: ranking(views.map((row) => String(row.lang))),
  };
}

/** Deletes every record of one address (in both languages), or all of them when no path is given. */
export async function deleteStatistics(path?: string) {
  if (!path) {
    await db("DELETE FROM robots");
    return void (await db("DELETE FROM events"));
  }
  await db("DELETE FROM robots WHERE path = ?", [path]);
  const stored = await db("SELECT DISTINCT path FROM events");
  for (const row of stored) {
    if (normalizePath(String(row.path)) === path) await db("DELETE FROM events WHERE path = ?", [String(row.path)]);
  }
}

/** Clicks on short links in a period: totals per link, and the detail of one (or of all). */
export async function getLinkReport(range: Range, local: Local, slugs: string[], slug?: string, live = false) {
  const now = Date.now();
  // The live view is the same report, of the last 30 minutes only.
  const since = live ? new Date(now - 30 * 60_000).toISOString() : "";
  const recent = (row: Row) => String(row.created_at) >= since;
  const length = Math.round((Date.parse(range.to) - Date.parse(range.from)) / DAY) + 1;
  const rows = localRows(await db(`SELECT * FROM events WHERE type = 'click' AND day >= ? AND day <= ? ORDER BY id DESC LIMIT ${LIMIT}`, span(range.from, range.to)), range.from, range.to, local)
    // Only the links being looked at: in a workspace, its own.
    .filter((row) => !isRobot(row) && recent(row) && slugs.includes(String(row.slug)));
  const chosen = slug ? rows.filter((row) => row.slug === slug) : rows;
  const unique = (list: Row[]) => new Set(list.map((row) => row.visitor)).size;

  // Robots that opened a link are logged apart; they are listed but never counted as clicks.
  const wanted = new Set(slug ? [slug] : slugs);
  const bots = localRows(await db(`SELECT created_at, name, path, ip FROM robots WHERE day >= ? AND day <= ? ORDER BY id DESC LIMIT ${LIMIT}`, span(range.from, range.to)), range.from, range.to, local)
    .filter(recent)
    .map((row) => ({ row, slug: String(row.path).replace(/^\/|\/$/g, "").toLowerCase() }))
    .filter((bot) => wanted.has(bot.slug));
  const utmOf = (row: Row) => {
    try {
      return String(JSON.parse(String(row.params || "{}")).utm_source ?? "");
    } catch {
      return "";
    }
  };
  const stream = [
    ...chosen.map((row) => ({ slug: String(row.slug), at: String(row.created_at), robot: "", ip: String(row.ip ?? ""), referrer: String(row.referrer ?? ""), utm: utmOf(row), browser: String(row.browser), device: String(row.device) })),
    ...bots.map(({ row, slug }) => ({ slug, at: String(row.created_at), robot: String(row.name), ip: String(row.ip ?? ""), referrer: "", utm: "", browser: "", device: "" })),
  ].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 500);

  // A conversion is a goal reached on this site by someone who clicked a link earlier that day.
  const goals = localRows(await db(`SELECT * FROM events WHERE type IN ('lead', 'subscribe', 'video') AND day >= ? AND day <= ? ORDER BY id DESC LIMIT ${LIMIT}`, span(range.from, range.to)), range.from, range.to, local)
    .filter((row) => !isRobot(row) && recent(row));
  const converters = new Set<unknown>();
  const conversions = goals.flatMap((goal) => {
    // Clicks are newest first, so this is the last one before the goal.
    const click = rows.find((row) => row.visitor === goal.visitor && String(row.created_at) <= String(goal.created_at));
    if (!click || (slug && click.slug !== slug)) return [];
    converters.add(goal.visitor);
    return [{ slug: String(click.slug), at: String(goal.created_at), type: String(goal.type), ip: String(goal.ip ?? ""), utm: utmOf(click) }];
  });

  const minutes = Array<number>(30).fill(0);
  if (live) for (const row of chosen) {
    const age = Math.max(0, Math.floor((now - Date.parse(String(row.created_at))) / 60_000));
    if (age < 30) minutes[29 - age]++;
  }

  return {
    minutes,
    stream,
    conversions,
    converted: converters.size,
    perLink: new Map(ranking(rows.map((row) => String(row.slug)), 1000).map((r) => [r.label, r.value])),
    clicks: chosen.length,
    visitors: unique(chosen),
    ips: uniqueIps(chosen),
    daily: Array.from({ length }, (_, i) => {
      const day = dayOf(Date.parse(range.from) + i * DAY);
      const onDay = chosen.filter((row) => row.day === day);
      return { day, views: onDay.length, visitors: unique(onDay) };
    }),
    referrers: ranking(chosen.map((row) => String(row.referrer || "(direct)"))),
    devices: ranking(chosen.map((row) => String(row.device))),
    browsers: ranking(chosen.map((row) => String(row.browser))),
    addresses: ranking(chosen.map((row) => String(row.ip ?? "")), 30),
    hits: chosen.map((row): [string, string] => [String(row.ip ?? ""), String(row.visitor)]),
    params: ranking(chosen.flatMap((row) => {
      try {
        return Object.entries(JSON.parse(String(row.params || "{}"))).map(([key, value]) => `${key}=${value}`);
      } catch {
        return [];
      }
    }), 20),
  };
}
