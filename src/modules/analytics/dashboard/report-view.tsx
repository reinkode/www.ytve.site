// Every figure of a set of visits. Shared by the general statistics and by the short links.
import type { Locale } from "../config";
import type { locate } from "../server/geo";
import { withFlags } from "../server/language";
import type { Filter, getReport } from "../server/report";
import { removeStatistics } from "./actions";
import { InfoTip, RankingCard, Stat, type Tip } from "./charts";
import { DeleteButton, LocalTime } from "./controls";
import { Globe } from "./globe";
import { globeText } from "./globe-text";
import { Icon, ValueIcon } from "./icons";
import { headings, infoFor } from "./info";
import { linksText } from "./links-text";
import { Hint } from "./links-ui";
import { text } from "./text";
import { TrendChart } from "./visuals";
import { Help } from "./help";

const card = "relative rounded-2xl border border-navy/10 bg-white p-5 shadow-sm";

type Report = Awaited<ReturnType<typeof getReport>>;
type Shared = { locale: Locale; report: Report; showIps: boolean; showBots: boolean; eye: React.ReactNode; bot: React.ReactNode };

const tipsIn = (locale: Locale) => (key: string, title = key): Tip => ({ title, rows: infoFor(locale, key).map((value, i) => [headings[locale][i], value]) });
const number = (n: number) => n.toLocaleString("en");
const masked = (showIps: boolean) => (value: string) => (!value ? "–" : showIps ? value : "••••••");

export function RobotLog({ locale, report, showIps, showBots, eye, bot }: Shared) {
  const t = text[locale];
  const tip = tipsIn(locale);
  const mask = masked(showIps);
  const head = (
    <div className="flex items-start justify-between gap-3">
      <h2 className="text-2xl font-bold">{t.robotLog}<InfoTip tip={tip("robots", t.robotLog)} /></h2>
      <span className="flex gap-2">{bot}{showBots && eye}</span>
    </div>
  );
  return !showBots ? (
    <section className={`mt-8 ${card}`}>
      {head}
      <p className="mt-3 text-muted">{t.robotsHidden}</p>
    </section>
  ) : (
    <section className={`mt-8 ${card}`}>
      {head}
      <p className="mt-1 text-base text-muted">{report.robots.names.map((n) => `${n.label}: ${number(n.value)}`).join(" · ") || t.empty}</p>
      <div className="mt-3 max-h-96 overflow-auto">
        <table className="w-full min-w-[32rem] text-left text-base">
          <thead><tr><th className="py-2">{t.date}</th><th>{t.robot}</th><th>{t.address}</th><th>{t.ip}</th></tr></thead>
          <tbody>
            {report.robots.latest.map((entry, i) => (
              <tr key={i} className="border-t border-navy/10">
                <td className="py-2 pr-3 tabular-nums"><LocalTime value={entry.at} /></td>
                <td className="pr-3"><span className="flex items-center gap-2"><ValueIcon kind="robot" value={entry.name} />{entry.name}</span></td>
                <td className="break-all pr-3">{entry.path}</td>
                <td className="break-all tabular-nums">{mask(entry.ip)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

/** Visits per minute of the last half hour. */
function Minutes({ data, note }: { data: number[]; note: string }) {
  const max = Math.max(1, ...data);
  return (
    <>
      <p className="mt-1 flex items-center gap-2 text-sm text-muted">
        <span className="relative flex size-2" aria-hidden="true">
          <span className="absolute inline-flex size-full rounded-full bg-brand opacity-60 motion-safe:animate-ping" />
          <span className="relative inline-flex size-2 rounded-full bg-brand" />
        </span>
        {note}
      </p>
      <div className="mt-3 flex h-32 items-end gap-1">
        {data.map((value, i) => (
          <div key={i} title={`-${data.length - 1 - i} min: ${value}`} className="flex h-full flex-1 items-end border-b border-navy/10">
            <div className="w-full rounded-t-sm bg-brand transition-[height] duration-700" style={{ height: `${(value / max) * 100}%` }} />
          </div>
        ))}
      </div>
    </>
  );
}

export function ReportView({ locale, report, locations, showIps, showBots, eye, bot, filter, href, canDelete = false, domains, links = false, live = false, note, children }: Shared & {
  locations: Awaited<ReturnType<typeof locate>>;
  filter: Filter;
  domains?: Report["domains"];
  /** The same view narrowed to a filter. */
  href: (filter: Filter) => string;
  canDelete?: boolean;
  /** Short link clicks instead of page views. */
  links?: boolean;
  live?: boolean;
  note?: string;
  children?: React.ReactNode;
}) {
  const t = text[locale];
  const tip = tipsIn(locale);
  const { totals } = report;
  // There is nothing to compare half an hour with.
  const previous = live ? undefined : report.previous;
  const views = links ? linksText[locale].clicks : t.views;
  const ipsTitle = links ? linksText[locale].addresses : t.ips;
  const percent = (part: number, whole: number) => (whole ? `${((part / whole) * 100).toFixed(1)}%` : "–");
  const allVisits = totals.views + report.robots.views;
  const byParam = (key: string) => (label: string) => href({ ...filter, param: key, value: label });
  const rankings = [
    // Only for short links, and only once there is more than the website's own domain.
    ...(domains ? [[linksText[locale].domainsCard, domains, { title: linksText[locale].domainsCard, rows: [[headings[locale][0], linksText[locale].domainsTip]] } as Tip, undefined] as const] : []),
    [t.sources, report.sources, tip("sources", t.sources), "source"], [t.referrers, report.referrers, tip("referrers", t.referrers), "source"], [t.leadSources, report.leadSources, tip("leadSources", t.leadSources), "source"],
    [t.devices, report.devices, tip("devices", t.devices), "device"], [t.browsers, report.browsers, tip("browsers", t.browsers), "browser"], [t.languages, withFlags(report.languages, locale), tip("languages", t.languages), "language"],
    // A click on a short link opens no page of this website, so it has no page language.
    ...(links ? [] : [[t.pageLanguages, withFlags(report.pageLanguages, locale), tip("pageLanguages", t.pageLanguages), "language"] as const]),
  ] as const;

  return (
    <>
      <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
        <Stat icon="eye" bots={report.robots.views} withBots={allVisits} withBotsLabel={t.withBots} label={views} tip={tip(links ? "clicks" : "views", views)} value={totals.views} previous={previous?.views} previousLabel={t.vsPrevious} />
        <Stat icon="users" bots={report.robots.agents} withBots={totals.visitors + report.robots.agents} withBotsLabel={t.withBots} label={t.uniqueAgents} tip={tip("visitors", t.uniqueAgents)} value={totals.visitors} previous={previous?.visitors} previousLabel={t.vsPrevious} />
        <Stat icon="server" bots={report.robots.ips} withBots={report.robots.allIps} withBotsLabel={t.withBots} label={t.uniqueIps} tip={tip("uniqueIps", t.uniqueIps)} value={totals.ips} previous={previous?.ips} previousLabel={t.vsPrevious} />
        <Stat icon="bell" bots={0} withBots={totals.subscribe} withBotsLabel={t.withBots} label={t.subscribe} tip={tip("subscribe", t.subscribe)} value={totals.subscribe} previous={previous?.subscribe} previousLabel={t.vsPrevious} />
        <Stat icon="play" bots={0} withBots={totals.video} withBotsLabel={t.withBots} label={t.video} tip={tip("video", t.video)} value={totals.video} previous={previous?.video} previousLabel={t.vsPrevious} />
        <Stat icon="mail" bots={0} withBots={totals.leads} withBotsLabel={t.withBots} label={t.leads} tip={tip("leads", t.leads)} value={totals.leads} previous={previous?.leads} previousLabel={t.vsPrevious} />
        <Stat icon="percent" bots={percent(0, report.robots.agents)} withBots={percent(totals.leads, totals.visitors + report.robots.agents)} withBotsLabel={t.withBots} label={t.conversion} tip={tip("conversion", t.conversion)} value={totals.visitors ? `${((totals.leads / totals.visitors) * 100).toFixed(1)}%` : "–"} />
        <Stat icon="repeat" bots={percent(report.robots.agents, report.robots.views)} withBots={percent(totals.visitors + report.robots.agents, allVisits)} withBotsLabel={t.withBots} label={t.uniqueShare} tip={tip("uniqueShare", t.uniqueShare)} value={percent(totals.visitors, totals.views)} />
        {showBots && (
          <>
            <Stat icon="globe" bots={report.robots.views} withBots={allVisits} withBotsLabel={t.withBots} label={t.allVisits} tip={tip("allVisits", t.allVisits)} value={allVisits} />
            <Stat icon="person" label={t.humanShare} tip={tip("humanShare", t.humanShare)} value={percent(totals.views, allVisits)} />
            <Stat icon="robot" label={t.robotShare} tip={tip("robotShare", t.robotShare)} value={percent(report.robots.views, allVisits)} />
          </>
        )}
      </div>
      <div className="mt-2 flex items-center justify-between gap-3 text-sm text-muted">
        <p className="flex flex-wrap items-center gap-1"><ValueIcon kind="robot" value="" />{t.withBotsNote} /<Icon name="total" className="size-3.5" />{t.totalNote}</p>
        {bot}
      </div>
      {note && <p role="status" className="mt-2 text-base text-muted">{note}</p>}
      {report.truncated && <p className="mt-2 text-base text-muted">{t.truncated}</p>}

      <section className={`mt-4 ${card}`}>
        <h2 className="text-2xl font-bold">{links ? views : t.daily}<InfoTip tip={links ? tip("clicks", views) : tip("daily", t.daily)} /></h2>
        {live ? <Minutes data={report.minutes} note={`${linksText[locale].liveNote} · ${t.updates}`} /> : <TrendChart data={report.daily} views={views} visitors={t.visitors} />}
        {!live && (
          <details className="mt-3 text-base">
            <summary className="cursor-pointer underline underline-offset-4">{t.table}</summary>
            <table className="mt-2 w-full text-left tabular-nums">
              <thead><tr><th>{t.day}</th><th>{views}</th><th>{t.visitors}</th></tr></thead>
              <tbody>{report.daily.map((d) => <tr key={d.day} className="border-t border-navy/10"><td>{d.day}</td><td>{d.views}</td><td>{d.visitors}</td></tr>)}</tbody>
            </table>
          </details>
        )}
      </section>

      <Globe data={locations} t={globeText[locale]} help={<Hint text={globeText[locale].help} />} />

      {children}

      <section className={`mt-4 ${card}`}>
        <h2 className="text-2xl font-bold">{links ? linksText[locale].title : t.addresses}<InfoTip tip={tip("addresses", t.addresses)} /></h2>
        <div className="mt-3 max-h-96 overflow-auto">
          <table className="w-full min-w-[32rem] text-left text-base tabular-nums">
            <thead><tr><th className="py-2">{t.address}</th><th className="text-right">{views}</th><th className="text-right">{t.visitors}</th><th className="text-right">{t.leads}</th>{canDelete && <th className="text-right">{t.actions}</th>}</tr></thead>
            <tbody>
              {report.addresses.map((a) => (
                <tr key={a.path} className="border-t border-navy/10 transition-colors hover:bg-mist">
                  <td className="py-2 pr-3 break-all"><span className="flex items-center gap-2"><ValueIcon kind="path" value={a.path} /><a href={href({ ...filter, path: a.path })} className="hover:text-brand hover:underline">{a.path}</a></span></td>
                  <td className="text-right">{number(a.views)}</td>
                  <td className="text-right">{number(a.visitors)}</td>
                  <td className="text-right">{number(a.leads)}</td>
                  {canDelete && <td className="text-right">
                    <form action={removeStatistics}>
                      <input type="hidden" name="path" value={a.path} />
                      <DeleteButton locale={locale} recount label={t.remove} question={t.confirmRemove.replace("{path}", a.path)} />
                    </form>
                  </td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {report.addresses.length === 0 && <p className="mt-2 text-muted">{t.empty}</p>}
      </section>

      <h2 className="mt-8 text-3xl font-bold">{t.utm}<Help topic="utm" locale={locale} /></h2>
      <div className="mt-3 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {report.utm.map((p) => <RankingCard key={p.key} titleKind={p.key} kind={p.key === "utm_source" ? "source" : undefined} title={p.key} data={p.data} empty={t.empty} href={byParam(p.key)} tip={tip(p.key)} />)}
      </div>

      <h2 className="mt-8 text-3xl font-bold">{t.otherParams}<Help topic="otherParams" locale={locale} /></h2>
      {report.otherParams.length === 0 && <p className="mt-2 text-muted">{t.noParams}</p>}
      <div className="mt-3 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {report.otherParams.map((p) => <RankingCard key={p.key} titleKind={p.key} title={p.key} data={p.data} empty={t.empty} href={byParam(p.key)} tip={tip(p.key)} />)}
      </div>

      <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {rankings.map(([title, ranking, info, kind]) => <RankingCard key={title} title={title} data={ranking} empty={t.empty} tip={info} kind={kind} />)}
      </div>

      <RobotLog locale={locale} report={report} showIps={showIps} showBots={showBots} eye={eye} bot={bot} />

      {eye && <div className={`mt-8 ${showIps ? "max-h-[32rem] overflow-auto" : ""}`}>
        {showIps ? (
          <RankingCard kind="ip" action={eye} title={ipsTitle} tip={tip("ips", t.ips)} data={report.ips} empty={t.empty} href={(label) => href({ ...filter, ip: label })} />
        ) : (
          <section className={card}>
            <div className="flex items-start justify-between gap-3">
              <h2 className="text-2xl font-bold">{ipsTitle}<InfoTip tip={tip("ips", t.ips)} /></h2>
              {eye}
            </div>
            <p className="mt-3 text-muted">{t.ipsHidden}</p>
          </section>
        )}
      </div>}

    </>
  );
}
