// Figures of the diagnosis: channel metrics, a score per area, the goal worked backwards and the plan.
// The benchmarks are working assumptions to adjust, not guarantees.
import type { Answers } from "../server/store";

const benchmarks = { close: 0.2, callsPerView: 0.0005, subsPerView: 0.01, startingViews: 300 };

export type Video = { title: string; description: string; date: string; tags: number; views: number; likes: number | null; comments: number | null; seconds: number };
export type ChannelData =
  | { state: "ok"; channel: { name: string; description: string; created: string; subs: number | null; banner: boolean; trailer: boolean; keywords: boolean; handle: boolean }; videos: Video[] }
  | { state: "not_found" | "quota" | "error" };

const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);
const mean = (list: number[]) => (list.length ? sum(list) / list.length : 0);
const median = (list: number[]) => {
  const sorted = [...list].sort((a, b) => a - b);
  const middle = sorted.length >> 1;
  return !sorted.length ? 0 : sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
};
const share = <T>(list: T[], test: (item: T) => boolean) => (list.length ? list.filter(test).length / list.length : 0);

export function channelMetrics(data: ChannelData | null) {
  if (data?.state !== "ok") return null;
  const { channel, videos } = data;
  const day = 86_400_000;
  const age = (date: string) => (Date.now() - Date.parse(date)) / day;
  const last10 = videos.slice(0, 10);
  const last30 = videos.slice(0, 30);
  const views = mean(last10.map((v) => v.views));
  const typical = median(last30.map((v) => v.views));
  const n90 = videos.filter((v) => age(v.date) <= 90).length;
  const best = last30.reduce<Video | null>((m, v) => (!m || v.views > m.views ? v : m), null);
  const worst = last30.reduce<Video | null>((m, v) => (!m || v.views < m.views ? v : m), null);
  const ratio = (field: "likes" | "comments") => {
    const counted = last10.filter((v) => v[field] !== null);
    return (sum(counted.map((v) => v[field]!)) / Math.max(sum(counted.map((v) => v.views)), 1)) * 100;
  };
  const long = last30.filter((v) => v.seconds > 180);
  const short = last30.filter((v) => v.seconds <= 180);
  const byDay = Array.from({ length: 7 }, (_, i) => {
    const on = last30.filter((v) => (new Date(v.date).getUTCDay() + 6) % 7 === i);
    return { count: on.length, views: mean(on.map((v) => v.views)) };
  });
  const described = long.length ? long : last30;
  const titles = last30.map((v) => v.title);
  return {
    channel, videos, total: videos.length, subs: channel.subs, views, typical, n90, perWeek: n90 / (90 / 7), best, worst, byDay,
    reach: channel.subs ? (views / channel.subs) * 100 : null,
    sinceLast: videos.length ? Math.floor(age(videos[0].date)) : null,
    outlier: best && typical ? best.views / typical : 0,
    likes: ratio("likes"), comments: ratio("comments"),
    longMinutes: long.length ? mean(long.map((v) => v.seconds)) / 60 : null,
    nLong: long.length, nShort: short.length, longViews: mean(long.map((v) => v.views)), shortViews: mean(short.map((v) => v.views)),
    steady: share(last10, (v) => Boolean(typical) && v.views >= typical * 0.5 && v.views <= typical * 2),
    titles: {
      length: mean(titles.map((t) => t.length)),
      inRange: share(titles, (t) => t.length >= 40 && t.length <= 70),
      number: share(titles, (t) => /\d/.test(t)),
      question: share(titles, (t) => /[¿?]|^(c[oó]mo|por qu[eé]|qu[eé]|how|why|what)\b/i.test(t)),
    },
    descriptions: {
      length: mean(described.map((v) => v.description.length)),
      link: share(described, (v) => /https?:\/\//i.test(v.description)),
      action: share(described, (v) => /(suscr|reserv|agend|llamada|descarg|enlace|link|book|call|subscribe|download)/i.test(v.description)),
      chapters: share(described, (v) => /(^|\n)\s*\(?\d{1,2}:\d{2}/.test(v.description)),
      tags: mean(last30.map((v) => v.tags)),
    },
    front: {
      descriptionLength: channel.description.length,
      link: /https?:\/\/|www\./i.test(channel.description),
      trailer: channel.trailer, banner: channel.banner, keywords: channel.keywords, handle: channel.handle,
    },
  };
}
export type Metrics = NonNullable<ReturnType<typeof channelMetrics>>;

export const areaList = [
  { id: "strategy", name: "Estrategia y mensaje|Strategy and message", short: "la estrategia y el mensaje|strategy and message" },
  { id: "research", name: "Investigación de temas|Topic research", short: "la investigación de temas|topic research" },
  { id: "business", name: "Negocio y monetización|Business and monetisation", short: "el negocio y la monetización|business and monetisation" },
  { id: "production", name: "Producción y constancia|Production and consistency", short: "la constancia|consistency" },
  { id: "launch", name: "Arranque del canal|Channel launch", short: "el arranque del canal|the channel launch" },
  { id: "front", name: "Optimización del canal|Channel setup", short: "la portada del canal|the channel front page" },
  { id: "seo", name: "SEO de títulos y descripciones|Title and description SEO", short: "los títulos y descripciones|titles and descriptions" },
  { id: "videos", name: "Rendimiento de los vídeos|Video performance", short: "el rendimiento de los vídeos|video performance" },
] as const;
export type AreaId = (typeof areaList)[number]["id"];
export type Area = (typeof areaList)[number] & { value: number; fromData: boolean };

const points = (table: Record<string, number>, key: string | undefined) => table[key ?? ""] ?? 0;

export function areaScores(a: Answers, m: Metrics | null): Area[] {
  const scores: Partial<Record<AreaId, number>> = {};
  const length = (a.sentence ?? "").length;
  scores.strategy = (a.sentence_unknown ? 0 : length >= 25 ? 60 : length >= 10 ? 40 : 0) + points({ clear: 40, unsure: 20 }, a.clarity);
  scores.research = points({ yes: 100, partly: 50 }, a.topics);
  scores.business = points({ low_sales: 20, scaling: 45 }, a.stage) + points({ result: 15, time: 8 }, a.billing)
    + points({ "1": 5, "2-3": 10, "4-9": 15, "10+": 20 }, a.clients) + points({ "1k-3k": 8, "3k-5k": 14, gt5k: 20 }, a.revenue);
  if (m) {
    const rhythm = m.perWeek >= 1 ? 55 : m.perWeek >= 0.5 ? 40 : m.perWeek >= 0.25 ? 25 : m.n90 > 0 ? 12 : 0;
    const recent = m.sinceLast === null ? 0 : m.sinceLast <= 14 ? 25 : m.sinceLast <= 30 ? 15 : m.sinceLast <= 60 ? 6 : 0;
    scores.production = rhythm + recent + points({ month: 20, quarter: 12, year: 6 }, a.first_video);
    const f = m.front;
    scores.front = (f.descriptionLength >= 300 ? 25 : f.descriptionLength >= 120 ? 15 : f.descriptionLength > 0 ? 6 : 0)
      + (f.trailer ? 15 : 0) + (f.banner ? 10 : 0) + (f.keywords ? 10 : 0) + (f.link ? 15 : 0) + (m.total >= 10 ? 10 : 0) + (f.handle ? 15 : 0);
    const d = m.descriptions;
    scores.seo = Math.round(30 * m.titles.inRange) + (d.length >= 300 ? 25 : d.length >= 150 ? 15 : d.length > 0 ? 6 : 0)
      + (d.tags >= 5 ? 15 : d.tags >= 1 ? 7 : 0) + Math.round(15 * d.chapters) + Math.round(15 * d.link);
    scores.videos = (m.reach === null ? 12 : m.reach >= 25 ? 40 : m.reach >= 10 ? 25 : m.reach >= 4 ? 12 : 4)
      + (m.likes >= 3 ? 20 : m.likes >= 1.5 ? 12 : 4) + (m.comments >= 0.15 ? 10 : m.comments >= 0.05 ? 6 : 2)
      + (m.outlier >= 3 ? 15 : m.outlier >= 2 ? 9 : 3) + Math.round(15 * m.steady);
  } else {
    scores.launch = points({ month: 100, quarter: 60, year: 30 }, a.first_video);
  }
  return areaList.filter((area) => scores[area.id] !== undefined).map((area) => ({
    ...area,
    value: Math.max(0, Math.min(100, Math.round(scores[area.id]!))),
    fromData: ["front", "seo", "videos"].includes(area.id) || (area.id === "production" && Boolean(m)),
  }));
}

export const overall = (areas: Area[]) => Math.round(mean(areas.map((a) => a.value)));
export const weakest = (areas: Area[]) => [...areas].sort((a, b) => a.value - b.value);

/** The goal backwards: what each step needs every month. */
export function goalPath(a: Answers, m: Metrics | null) {
  const target = Number(a.goal_number);
  if (!(target > 0)) return null;
  const unit = a.goal_unit;
  const perVideo = m && m.views > 0 ? m.views : benchmarks.startingViews;
  const base = { unit, target, perVideo, fromData: Boolean(m && m.views > 0) };
  // Revenue cannot be turned into calls without knowing the price.
  if (unit === "revenue") return { ...base, monthly: target / 3, views: 0, clients: 0, calls: 0 };
  const clients = unit === "clients" ? target / 3 : 0;
  const calls = clients / benchmarks.close;
  const views = unit === "clients" ? calls / benchmarks.callsPerView : target / 3 / benchmarks.subsPerView;
  return { ...base, monthly: target / 3, views, clients, calls };
}
export type Goal = NonNullable<ReturnType<typeof goalPath>>;

/** Videos a week the plan asks for. */
export function rhythm(goal: Goal | null, m: Metrics | null) {
  if (goal?.views) return Math.min(3, Math.max(1, Math.ceil(goal.views / goal.perVideo / 4.3)));
  return m && m.perWeek >= 1 ? Math.min(3, Math.ceil(m.perWeek)) : 1;
}
