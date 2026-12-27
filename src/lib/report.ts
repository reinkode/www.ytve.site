// Server-only aggregation and deletion of statistics.
import { normalizePath, type Params } from "@/lib/address";
import { db, type Row } from "@/lib/db";

const LIMIT = 50_000;

export const utmKeys = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"];

export type Ranking = { label: string; value: number }[];
export type Filter = { path?: string; param?: string; value?: string };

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

export async function getReport(days: number, filter: Filter = {}) {
  const dates = Array.from({ length: days }, (_, i) => new Date(Date.now() - (days - 1 - i) * 86_400_000).toISOString().slice(0, 10));
  const stored = await db(`SELECT * FROM events WHERE day >= ? ORDER BY id DESC LIMIT ${LIMIT}`, [dates[0]]);
  const rows = stored.map((row) => ({ ...row, path: normalizePath(String(row.path)) }) as Row);
  const allViews = rows.filter((row) => row.type === "view");

  const filtered = Boolean(filter.path || filter.param);
  const views = allViews.filter(
    (row) => (!filter.path || row.path === filter.path) && (!filter.param || paramsOf(row)[filter.param] === filter.value),
  );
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
  const paramCard = (key: string) => ({ key, data: ranking(params.map((p) => p[key] ?? "")) });
  const otherKeys = ranking(params.flatMap((p) => Object.keys(p).filter((key) => !utmKeys.includes(key))), 12);

  const leadVisitors = new Set(rows.filter((row) => row.type === "lead").map((row) => String(row.visitor)));
  const addresses = ranking(allViews.map((row) => String(row.path)), 100).map(({ label, value }) => {
    const who = new Set(allViews.filter((row) => row.path === label).map((row) => String(row.visitor)));
    return { path: label, views: value, visitors: who.size, leads: [...who].filter((v) => leadVisitors.has(v)).length };
  });

  return {
    truncated: stored.length === LIMIT,
    totals: {
      views: views.length,
      visitors: visitors.size,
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
    sources: ranking([...visitors].map(sourceOf)),
    referrers: ranking(views.map((row) => String(row.referrer))),
    leadSources: ranking(leads.map((row) => sourceOf(String(row.visitor)))),
    devices: ranking(views.map((row) => String(row.device))),
    browsers: ranking(views.map((row) => String(row.browser))),
    languages: ranking(views.map((row) => String(row.lang))),
  };
}

/** Deletes every record of one address (in both languages), or all of them when no path is given. */
export async function deleteStatistics(path?: string) {
  if (!path) return void (await db("DELETE FROM events"));
  const stored = await db("SELECT DISTINCT path FROM events");
  for (const row of stored) {
    if (normalizePath(String(row.path)) === path) await db("DELETE FROM events WHERE path = ?", [String(row.path)]);
  }
}
