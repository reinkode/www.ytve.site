import type { Locale } from "../config";
import { contextLinks, type Context } from "../server/context";
import { locate, placeLookup } from "../server/geo";
import { Globe } from "./globe";
import { globeText } from "./globe-text";
import { getLinkReport, lastDays } from "../server/report";
import { isExpired, targetUrl } from "../server/shortlinks";
import { InfoTip, RankingCard, Stat } from "./charts";
import { headings, infoFor } from "./info";
import { ClickStream, Conversions } from "./links-activity";
import { dayIn } from "../shared/time";
import { periodDays, type Period } from "../shared/period";
import { linksText } from "./links-text";
import { text } from "./text";
import { AutoRefresh, Hint, LinkManager } from "./links-ui";
import { TrendChart } from "./visuals";

const card = "relative rounded-2xl border border-navy/10 bg-white p-5 shadow-sm";
const date = "mt-1 w-full rounded-md border-2 border-navy/20 bg-white px-3 py-2 text-base";

export async function LinksView({ locale, params, showIps, canEdit, context, period: chosen, zone, eye, bot, showBots }: { zone: string; eye: React.ReactNode; bot: React.ReactNode; showBots: boolean; period: Period; context: Context; locale: Locale; params: Record<string, string | undefined>; showIps: boolean; canEdit: boolean }) {
  const t = linksText[locale];
  const { live, days, custom, params: period } = chosen;
  const local = dayIn(zone);
  const today = local(Date.now());
  const range = custom ?? lastDays(live ? 2 : days, today);
  const links = await contextLinks(context);
  // In the general view each link says which business it belongs to.
  const space = (id: string) => (context.workspace ? "" : (context.choices.find((w) => w.id === id)?.name ?? ""));
  const selected = links.find((l) => l.slug === params.link)?.slug;
  const editing = canEdit ? links.find((l) => l.slug === params.edit) : undefined;
  const template = canEdit ? links.find((l) => l.slug === params.copy) : undefined;
  const report = await getLinkReport(range, local, links.map((l) => l.slug), selected, live);
  const expired = new Set((await Promise.all(links.map(async (l) => ((await isExpired(l)) ? l.slug : "")))).filter(Boolean));
  const href = (extra: Record<string, string>) => `/dashboard/?${new URLSearchParams({ view: "links", ...period, ...extra })}`;
  const place = await placeLookup(locale, [...report.stream, ...report.conversions].map((row) => row.ip));
  const where = (ip: string) => {
    const p = place(ip);
    return { flag: p.flag, country: [p.city, p.country].filter(Boolean).join(", ") };
  };
  const locations = await locate(locale, report.hits);
  const g = globeText[locale];
  // Addresses only reach the browser while the owner chooses to see them.
  const stream = report.stream.map((row) => ({ ...row, ...where(row.ip), ip: showIps ? row.ip : "" }));
  const conversions = report.conversions.map(({ ip, ...row }) => ({ ...row, ...where(ip) }));
  // Changing the period keeps the link being looked at.
  const linksHref = (next: Record<string, string>) => `/dashboard/?${new URLSearchParams({ view: "links", ...next, ...(selected && { link: selected }) })}`;
  const s = text[locale];
  const max = Math.max(1, ...report.minutes);
  const tip = (key: string, title: string) => ({ title, rows: infoFor(locale, key).map((v, i) => [headings[locale][i], v] as [string, string]) });

  return (
    <>
      <p className="mt-4 text-base text-muted">{t.intro} {t.note}</p>
      {params.error && t.errors[params.error] && <p role="alert" className="mt-2 text-brand">{t.errors[params.error]}</p>}

      <AutoRefresh />
      <LinkManager locale={locale} canEdit={canEdit} base={href({})} editing={editing} template={template} failed={Boolean(params.error)} selected={selected}
        folders={[...new Set(links.map((l) => l.folder).filter(Boolean))].sort()}
        tags={[...new Set(links.flatMap((l) => l.tags.split(",")).filter(Boolean))].sort()}
        links={links.map((link) => ({ ...link, clicks: report.perLink.get(link.slug) ?? 0, expired: expired.has(link.slug), target: targetUrl(link), space: space(link.workspace) }))}>

      <div className="mt-6 flex flex-wrap items-end gap-x-8 gap-y-3 rounded-2xl border border-navy/10 bg-white p-3 text-base shadow-sm">
        <nav className="flex flex-wrap gap-2">
          <a href={linksHref({ live: "1" })} aria-current={live ? "page" : undefined}
            className="rounded-md border border-navy/20 bg-white px-3 py-2 font-semibold aria-[current=page]:bg-brand aria-[current=page]:text-white">
            {s.live}
          </a>
          {periodDays.map((d) => (
            <a key={d} href={linksHref({ days: String(d) })} aria-current={!live && !custom && d === days ? "page" : undefined}
              className="rounded-md border border-navy/20 bg-white px-3 py-2 aria-[current=page]:bg-navy aria-[current=page]:text-white">
              {t.last.replace("{days}", String(d))}
            </a>
          ))}
        </nav>
        <form key={`${range.from}-${range.to}`} action="/dashboard/" method="get" className="flex flex-wrap items-end gap-2">
          <input type="hidden" name="view" value="links" />
          {selected && <input type="hidden" name="link" value={selected} />}
          <label>{s.from}<input type="date" name="from" required max={today} defaultValue={range.from} className={date} /></label>
          <label>{s.to}<input type="date" name="to" required max={today} defaultValue={range.to} className={date} /></label>
          <button type="submit" className="cursor-pointer rounded-md border-2 border-navy bg-navy px-4 py-2 text-white">{s.showRange}</button>
        </form>
      </div>

      <h2 id="link-stats" className="mt-8 text-3xl font-bold">
        {selected ? t.of.replace("{slug}", selected) : t.allStats}
        {selected && <a href={href({})} className="ml-3 font-sans text-base font-normal underline underline-offset-4">{t.allStats}</a>}
      </h2>
      <div className="mt-3 grid grid-cols-3 gap-3">
        <Stat icon="link" label={t.clicks} tip={tip("clicks", t.clicks)} value={report.clicks} />
        <Stat icon="users" label={t.visitors} tip={tip("visitors", t.visitors)} value={report.visitors} />
        <Stat icon="server" label={t.ips} tip={tip("uniqueIps", t.ips)} value={report.ips} />
      </div>
      <section className={`mt-4 ${card}`}>
        <h3 className="text-2xl font-bold">{t.clicks}<InfoTip tip={tip("clicks", t.clicks)} /></h3>
        {live ? (
          <>
            <p className="mt-1 flex items-center gap-2 text-sm text-muted">
              <span className="relative flex size-2" aria-hidden="true">
                <span className="absolute inline-flex size-full rounded-full bg-brand opacity-60 motion-safe:animate-ping" />
                <span className="relative inline-flex size-2 rounded-full bg-brand" />
              </span>
              {t.liveNote} · {s.updates}
            </p>
            <div className="mt-3 flex h-32 items-end gap-1">
              {report.minutes.map((value, i) => (
                <div key={i} title={`-${report.minutes.length - 1 - i} min: ${value}`} className="flex h-full flex-1 items-end border-b border-navy/10">
                  <div className="w-full rounded-t-sm bg-brand transition-[height] duration-700" style={{ height: `${(value / max) * 100}%` }} />
                </div>
              ))}
            </div>
          </>
        ) : (
          <TrendChart data={report.daily} views={t.clicks} visitors={t.visitors} />
        )}
      </section>
      <Globe data={locations} t={g} help={<Hint text={g.help} />} />
      <ClickStream locale={locale} rows={stream} showIps={showIps} showBots={showBots} actions={<span className="flex gap-2">{bot}{eye}</span>} />
      <Conversions locale={locale} rows={conversions} visitors={report.visitors} converted={report.converted} />
      <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <RankingCard title={t.referrers} tip={tip("referrers", t.referrers)} data={report.referrers} empty={t.empty} kind="source" />
        <RankingCard title={t.devices} tip={tip("devices", t.devices)} data={report.devices} empty={t.empty} kind="device" />
        <RankingCard title={t.browsers} tip={tip("browsers", t.browsers)} data={report.browsers} empty={t.empty} kind="browser" />
        <RankingCard title={t.received} tip={tip("received", t.received)} data={report.params} empty={t.empty} />
        {showIps ? (
          <RankingCard action={eye} title={t.addresses} tip={tip("ips", t.addresses)} data={report.addresses} empty={t.empty} kind="ip" />
        ) : eye && (
          <section className={card}>
            <div className="flex items-start justify-between gap-3">
              <h2 className="text-2xl font-bold">{t.addresses}<InfoTip tip={tip("ips", t.addresses)} /></h2>
              {eye}
            </div>
            <p className="mt-3 text-muted">{s.ipsHidden}</p>
          </section>
        )}
      </div>
      </LinkManager>
    </>
  );
}
