// The statistics of the quizzes alone, in the same shape as the general ones.
import Link from "next/link";
import Form from "next/form";
import type { SectionStats } from "@/modules/analytics/sections";
import { LocalTime, RememberPeriod } from "@/modules/analytics/dashboard/controls";
import { AutoRefresh } from "@/modules/analytics/dashboard/links-ui";
import { linksText } from "@/modules/analytics/dashboard/links-text";
import { ReportView } from "@/modules/analytics/dashboard/report-view";
import { text } from "@/modules/analytics/dashboard/text";
import { listDomains } from "@/modules/analytics/server/domains";
import { locate } from "@/modules/analytics/server/geo";
import { allDays, getReport, lastDays, type Filter } from "@/modules/analytics/server/report";
import type { Shortlink } from "@/modules/analytics/server/shortlinks";
import { periodDays } from "@/modules/analytics/shared/period";
import { dayIn } from "@/modules/analytics/shared/time";
import { quizPath, type Locale } from "../config";
import { linksTo } from "../server/links";
import type { Quiz } from "../server/store";
import { removeQuizStats } from "./actions";
import { DeleteStatsButton } from "./confirm-button";
import { quizText } from "./text";
import { Help } from "@/modules/analytics/dashboard/help";

const card = "rounded-2xl border border-navy/10 bg-white p-5 shadow-sm";
const date = "mt-1 w-full rounded-md border-2 border-navy/20 bg-white px-3 py-2 text-base";
const choice = "rounded-md border border-navy/20 bg-white px-3 py-2 aria-[current=page]:bg-navy aria-[current=page]:text-white";
const percent = (part: number, whole: number) => (whole ? `${((part / whole) * 100).toFixed(1)}%` : "–");

export async function QuizStats({ locale, quizzes, shortlinks, stats, canEdit }: { canEdit: boolean; locale: Locale; quizzes: Quiz[]; shortlinks: Shortlink[]; stats: SectionStats }) {
  const t = quizText[locale];
  const s = text[locale];
  const { canPurge, zone, showIps, canSeeIps, showBots, eye, bot, query } = stats;
  const { live, days, custom, params: period } = stats.period;
  const local = dayIn(zone);
  const today = local(Date.now());
  const range = custom ?? (stats.period.all ? await allDays(today, local) : lastDays(live ? 2 : days, today));
  const since = live ? new Date(Date.now() - 30 * 60_000).toISOString() : undefined;
  const selected = quizzes.find((quiz) => quiz.token === query.quiz);
  const filter: Filter = {
    param: query.param && query.value ? query.param : undefined,
    value: query.param && query.value ? query.value : undefined,
    ip: (canSeeIps && query.ip) || undefined,
  };
  const pages = (selected ? [selected] : quizzes).map((quiz) => quizPath(quiz.token));
  const slugs = shortlinks.map((link) => link.slug);
  const report = await getReport(range, local, filter, pages, { site: true, include: [], links: slugs, since });
  // What each quiz got, whichever one is being looked at.
  const all = await getReport(range, local, {}, quizzes.map((quiz) => quizPath(quiz.token)), { site: true, include: [], links: slugs, since });
  // Clicks on the quiz's links, from the day it was made: a link may be older than the quiz.
  const linkClicks = new Map(await Promise.all(quizzes.map(async (quiz): Promise<[string, number]> => {
    const names = linksTo(shortlinks, quiz.token).map((link) => link.slug);
    if (!names.length) return [quiz.token, 0];
    const from = since && since > quiz.created_at ? since : quiz.created_at;
    return [quiz.token, (await getReport(range, local, {}, undefined, { site: false, include: names, links: slugs, since: from })).totals.views];
  })));
  const byPath = new Map(all.addresses.map((a) => [a.path, a]));
  const domains = await listDomains();
  const locations = await locate(locale, report.hits);

  const narrowed = (f: Filter) => Object.fromEntries(Object.entries({ param: f.param, value: f.value, ip: f.ip }).filter((entry): entry is [string, string] => Boolean(entry[1])));
  const href = (next: Record<string, string>) => `/dashboard/?${new URLSearchParams({ view: "quizzes", ...next })}#quiz-stats`;
  const chosen: Record<string, string> = selected ? { quiz: selected.token } : {};
  const periodHref = (next: Record<string, string>) => href({ ...next, ...chosen, ...narrowed(filter) });
  // The report narrows by address too, which here means choosing a quiz.
  const reportHref = (next: Filter) => {
    const token = next.path?.split("/")[2] ?? selected?.token;
    return href({ ...period, ...(token && { quiz: token }), ...narrowed(next) });
  };
  const active = [filter.param && `${filter.param}=${filter.value}`, filter.ip && `IP ${showIps ? filter.ip : "••••••"}`].filter(Boolean).join(" · ");

  // The addresses whose clicks would go with the statistics, if that is asked for.
  const linked = (selected ? [selected] : quizzes).flatMap((quiz) => linksTo(shortlinks, quiz.token)).map((link) => `/${link.slug}`);

  return (
    <section id="quiz-stats" aria-labelledby="quiz-stats-title" className="mt-10 border-t border-navy/10 pt-2">
      <AutoRefresh />
      <RememberPeriod value={new URLSearchParams(period).toString()} />
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <h2 id="quiz-stats-title" className="text-3xl font-bold">{selected ? t.statsOf.replace("{name}", () => selected.name) : t.stats}<Help topic="quizStats" locale={locale} /></h2>
        {canEdit && (selected || canPurge) && (
          <DeleteStatsButton key={selected?.token ?? ""} action={removeQuizStats} token={selected?.token ?? ""} links={[...new Set(linked)]} className="cursor-pointer text-sm text-brand underline underline-offset-4"
            t={{ label: selected ? t.deleteStats : t.deleteAllStats, question: selected ? t.deleteStatsQuestion.replace("{name}", () => selected.name) : t.deleteAllStatsQuestion, cancel: t.cancel, confirm: t.deleteStatsButton, only: t.onlyQuiz, onlyHint: t.onlyQuizHint, also: t.quizAndLinks, alsoHint: t.quizAndLinksHint }} />
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-end gap-x-8 gap-y-3 rounded-2xl border border-navy/10 bg-white p-3 text-base shadow-sm">
        <nav aria-label={t.title} className="flex w-full flex-wrap gap-2">
          <Link prefetch={false} href={href({ ...period, ...narrowed(filter) })} aria-current={selected ? undefined : "page"} className={choice}>{t.allQuizzes}</Link>
          {quizzes.map((quiz) => <Link prefetch={false} key={quiz.token} href={href({ ...period, ...narrowed(filter), quiz: quiz.token })} aria-current={quiz === selected ? "page" : undefined} className={choice}>{quiz.name}</Link>)}
        </nav>
        <nav className="flex flex-wrap gap-2">
          <Link prefetch={false} href={periodHref({ live: "1" })} aria-current={live ? "page" : undefined}
            className="rounded-md border border-navy/20 bg-white px-3 py-2 font-semibold aria-[current=page]:bg-brand aria-[current=page]:text-white">
            {s.live}
          </Link>
          {periodDays.map((d) => (
            <Link prefetch={false} key={d} href={periodHref({ days: String(d) })} aria-current={!live && !custom && d === days ? "page" : undefined} className={choice}>
              {linksText[locale].last.replace("{days}", String(d))}
            </Link>
          ))}
          <Link prefetch={false} href={periodHref({ days: "all" })} aria-current={stats.period.all ? "page" : undefined} className={choice}>{s.all}</Link>
          <Help topic="period" locale={locale} />
        </nav>
        <Form key={`${range.from}-${range.to}`} action="/dashboard/" className="flex flex-wrap items-end gap-2">
          {Object.entries({ view: "quizzes", ...chosen, ...narrowed(filter) }).map(([name, value]) => <input key={name} type="hidden" name={name} value={value} />)}
          <label>{s.from}<input type="date" name="from" required max={today} defaultValue={range.from} className={date} /></label>
          <label>{s.to}<input type="date" name="to" required max={today} defaultValue={range.to} className={date} /></label>
          <button type="submit" className="cursor-pointer rounded-md border-2 border-navy bg-navy px-4 py-2 text-white">{s.showRange}</button>
        </Form>
      </div>
      {active && (
        <p className="mt-3 text-base">
          {s.showing} <strong>{active}</strong>{" "}
          <a href={href({ ...period, ...chosen })} className="ml-2 underline underline-offset-4">{s.clear}</a>
        </p>
      )}

      <ReportView locale={locale} report={report} locations={locations} showIps={showIps} showBots={showBots} eye={eye} bot={bot} filter={filter}
        href={reportHref} live={live} domains={domains.length ? report.domains : undefined} note={t.statsNote}>
        <section className={`mt-4 ${card}`}>
          <h2 className="text-2xl font-bold">{t.byQuiz}<Help topic="byQuiz" locale={locale} /></h2>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[36rem] text-left text-base tabular-nums">
              <thead><tr><th className="py-2">{t.quiz}</th><th className="text-right">{t.linkClicks}</th><th className="text-right">{s.views}</th><th className="text-right">{s.visitors}</th><th className="text-right">{t.completed}</th><th className="text-right">{s.conversion}</th></tr></thead>
              <tbody>
                {quizzes.map((quiz) => {
                  const row = byPath.get(quizPath(quiz.token));
                  return (
                    <tr key={quiz.token} className="border-t border-navy/10">
                      <td className="py-2 pr-3 break-all">
                        <a href={href({ ...period, quiz: quiz.token })} className="hover:text-brand hover:underline">{quiz.name}</a>
                        <span className="block text-sm text-muted"><LocalTime value={quiz.created_at} /></span>
                      </td>
                      <td className="text-right">{(linkClicks.get(quiz.token) ?? 0).toLocaleString("en")}</td>
                      <td className="text-right">{(row?.views ?? 0).toLocaleString("en")}</td>
                      <td className="text-right">{(row?.visitors ?? 0).toLocaleString("en")}</td>
                      <td className="text-right">{(row?.leads ?? 0).toLocaleString("en")}</td>
                      <td className="text-right">{percent(row?.leads ?? 0, row?.visitors ?? 0)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </ReportView>
    </section>
  );
}
