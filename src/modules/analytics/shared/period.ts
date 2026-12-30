// The period being looked at, shared by the statistics and the links. Live unless another one is chosen.
import { customRange, type Range } from "../server/report";

export const PERIOD_COOKIE = "period";
export const periodDays = [7, 30, 90];

export type Period = { live: boolean; /** The whole history; `days` is then 0. */ all?: boolean; days: number; custom?: Range; params: Record<string, string> };

/** What the address asks for; when it says nothing, the choice remembered from before. */
export function periodOf(today: string, query: Record<string, string | undefined>, saved = ""): Period {
  const asked = query.live || query.days || query.from ? query : Object.fromEntries(new URLSearchParams(saved));
  const custom = asked.live ? undefined : customRange(today, asked.from, asked.to);
  if (custom) return { live: false, days: 30, custom, params: custom };
  if (!asked.live && asked.days === "all") return { live: false, all: true, days: 0, params: { days: "all" } };
  const days = Number(asked.days);
  if (!asked.live && periodDays.includes(days)) return { live: false, days, params: { days: String(days) } };
  return { live: true, days: 30, params: { live: "1" } };
}
