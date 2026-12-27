// Server-only aggregation for the dashboard.
import { db, type Row } from "@/lib/db";

const LIMIT = 50_000;

export type Ranking = { label: string; value: number }[];

function ranking(rows: Row[], key: (row: Row) => string, top = 8): Ranking {
  const counts = new Map<string, number>();
  for (const row of rows) {
    const label = key(row);
    if (label) counts.set(label, (counts.get(label) ?? 0) + 1);
  }
  return [...counts].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value).slice(0, top);
}

export async function getReport(days: number) {
  const dates = Array.from({ length: days }, (_, i) => new Date(Date.now() - (days - 1 - i) * 86_400_000).toISOString().slice(0, 10));
  const rows = await db(`SELECT * FROM events WHERE day >= ? ORDER BY id DESC LIMIT ${LIMIT}`, [dates[0]]);
  const of = (type: string) => rows.filter((row) => row.type === type);
  const views = of("view");
  const leads = of("lead");

  // Traffic source of each visitor (they are only recognisable within one day).
  const origin = new Map<string, string>();
  for (const row of [...views].reverse()) {
    const source = String(row.source || row.referrer || "");
    if (source && !origin.has(String(row.visitor))) origin.set(String(row.visitor), source);
  }
  const sourceOf = (row: Row) => origin.get(String(row.visitor)) ?? "(direct)";
  const visitors = new Set(views.map((row) => String(row.visitor)));

  return {
    truncated: rows.length === LIMIT,
    totals: {
      views: views.length,
      visitors: visitors.size,
      clicks: of("click").length,
      subscribe: of("subscribe").length,
      video: of("video").length,
      leads: leads.length,
    },
    daily: dates.map((day) => {
      const onDay = views.filter((row) => row.day === day);
      return { day, views: onDay.length, visitors: new Set(onDay.map((row) => row.visitor)).size };
    }),
    pages: ranking(views, (row) => String(row.path)),
    sources: ranking([...new Map(views.map((row) => [row.visitor, row])).values()], sourceOf),
    campaigns: ranking(views, (row) => String(row.campaign)),
    leadSources: ranking(leads, sourceOf),
    devices: ranking(views, (row) => String(row.device)),
    browsers: ranking(views, (row) => String(row.browser)),
    languages: ranking(views, (row) => String(row.lang)),
    linkClicks: new Map(ranking(of("click"), (row) => String(row.slug), 1000).map((r) => [r.label, r.value])),
  };
}
