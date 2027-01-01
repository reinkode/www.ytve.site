import Link from "next/link";
import Form from "next/form";
import type { Locale } from "../config";
import { contextLinks, type Context } from "../server/context";
import { listDomains } from "../server/domains";
import { locate, placeLookup } from "../server/geo";
import { allDays, getLinkReport, getReport, lastDays, type Filter } from "../server/report";
import { isExpired, targetUrl, type Shortlink } from "../server/shortlinks";
import { ClickStream, Conversions } from "./links-activity";
import { dayIn } from "../shared/time";
import { periodDays, type Period } from "../shared/period";
import { linksText } from "./links-text";
import { text } from "./text";
import { AutoRefresh, LinkManager } from "./links-ui";
import { ReportView } from "./report-view";
import { Help } from "./help";

const date = "mt-1 w-full rounded-md border-2 border-navy/20 bg-white px-3 py-2 text-base";

export async function LinksView({ locale, params, showIps, canSeeIps, canEdit, context, period: chosen, zone, eye, bot, showBots }: { zone: string; eye: React.ReactNode; bot: React.ReactNode; showBots: boolean; period: Period; context: Context; locale: Locale; params: Record<string, string | undefined>; showIps: boolean; canSeeIps: boolean; canEdit: boolean }) {
  const t = linksText[locale];
  const { live, days, custom, params: period } = chosen;
  const local = dayIn(zone);
  const today = local(Date.now());
  const range = custom ?? (chosen.all ? await allDays(today, local) : lastDays(live ? 2 : days, today));
  const links = await contextLinks(context);
  const domains = await listDomains();
  // In the general view each link says which business it belongs to.
  const space = (id: string) => (context.workspace ? "" : (context.choices.find((w) => w.id === id)?.name ?? ""));
  const selected = links.find((l) => l.slug === params.link)?.slug;
  const editing = canEdit ? links.find((l) => l.slug === params.edit) : undefined;
  // Another section may open the form already filled in, e.g. to make a link for a quiz.
  const draft = canEdit && params.new
    ? ({ slug: "", destination: params.destination ?? "", title: params.title ?? "", folder: params.folder ?? "", tags: "", params: "", status: 302, enabled: 1, max_clicks: 0, track: 0, domain: "" } as unknown as Shortlink)
    : undefined;
  const template = canEdit ? (links.find((l) => l.slug === params.copy) ?? draft) : undefined;
  const slugs = links.map((l) => l.slug);
  const filter: Filter = {
    param: params.param && params.value ? params.param : undefined,
    value: params.param && params.value ? params.value : undefined,
    ip: (canSeeIps && params.ip) || undefined,
  };
  const narrowed = (f: Filter) => Object.fromEntries(Object.entries({ param: f.param, value: f.value, ip: f.ip }).filter((entry): entry is [string, string] => Boolean(entry[1])));
  const report = await getReport(range, local, filter, undefined,
    { site: false, include: selected ? [selected] : slugs, links: slugs, since: live ? new Date(Date.now() - 30 * 60_000).toISOString() : undefined });
  const clicks = await getLinkReport(range, local, slugs, selected, live, filter);
  const expired = new Set((await Promise.all(links.map(async (l) => ((await isExpired(l)) ? l.slug : "")))).filter(Boolean));
  const href = (extra: Record<string, string>) => `/dashboard/?${new URLSearchParams({ view: "links", ...period, ...extra })}`;
  const place = await placeLookup(locale, [...clicks.stream, ...clicks.conversions].map((row) => row.ip));
  const where = (ip: string) => {
    const p = place(ip);
    return { flag: p.flag, country: [p.city, p.country].filter(Boolean).join(", ") };
  };
  const locations = await locate(locale, report.hits);
  // Addresses only reach the browser while the owner chooses to see them.
  const stream = clicks.stream.map((row) => ({ ...row, ...where(row.ip), ip: showIps ? row.ip : "" }));
  const conversions = clicks.conversions.map(({ ip, ...row }) => ({ ...row, ...where(ip) }));
  // Changing the period keeps the link being looked at.
  const linksHref = (next: Record<string, string>) => `/dashboard/?${new URLSearchParams({ view: "links", ...next, ...(selected && { link: selected }), ...narrowed(filter) })}`;
  // The report filters by address too, which here means choosing a link.
  const reportHref = (next: Filter) => {
    const link = next.path ? next.path.slice(1) : selected;
    return `${href({ ...(link && { link }), ...narrowed(next) })}#link-stats`;
  };
  const active = [filter.param && `${filter.param}=${filter.value}`, filter.ip && `IP ${showIps ? filter.ip : "••••••"}`].filter(Boolean).join(" · ");
  const s = text[locale];

  return (
    <>
      <p className="mt-4 text-base text-muted">{t.intro} {t.note}<Help topic="linkList" locale={locale} /></p>
      {params.error && t.errors[params.error] && <p role="alert" className="mt-2 text-brand">{t.errors[params.error]}</p>}

      <AutoRefresh />
      <LinkManager domains={domains} locale={locale} canEdit={canEdit} base={href({})} editing={editing} template={template} failed={Boolean(params.error)} selected={selected}
        folders={[...new Set(links.map((l) => l.folder).filter(Boolean))].sort()}
        tags={[...new Set(links.flatMap((l) => l.tags.split(",")).filter(Boolean))].sort()}
        links={links.map((link) => ({ ...link, clicks: clicks.perLink.get(link.slug) ?? 0, expired: expired.has(link.slug), target: targetUrl(link), space: space(link.workspace) }))}>

      <div className="mt-6 flex flex-wrap items-end gap-x-8 gap-y-3 rounded-2xl border border-navy/10 bg-white p-3 text-base shadow-sm">
        <nav className="flex flex-wrap gap-2">
          <Link prefetch={false} href={linksHref({ live: "1" })} aria-current={live ? "page" : undefined}
            className="rounded-md border border-navy/20 bg-white px-3 py-2 font-semibold aria-[current=page]:bg-brand aria-[current=page]:text-white">
            {s.live}
          </Link>
          {periodDays.map((d) => (
            <Link prefetch={false} key={d} href={linksHref({ days: String(d) })} aria-current={!live && !custom && d === days ? "page" : undefined}
              className="rounded-md border border-navy/20 bg-white px-3 py-2 aria-[current=page]:bg-navy aria-[current=page]:text-white">
              {t.last.replace("{days}", String(d))}
            </Link>
          ))}
          <Link prefetch={false} href={linksHref({ days: "all" })} aria-current={chosen.all ? "page" : undefined}
            className="rounded-md border border-navy/20 bg-white px-3 py-2 aria-[current=page]:bg-navy aria-[current=page]:text-white">
            {s.all}
          </Link>
          <Help topic="period" locale={locale} />
        </nav>
        <Form key={`${range.from}-${range.to}`} action="/dashboard/" className="flex flex-wrap items-end gap-2">
          <input type="hidden" name="view" value="links" />
          {selected && <input type="hidden" name="link" value={selected} />}
          {Object.entries(narrowed(filter)).map(([name, value]) => <input key={name} type="hidden" name={name} value={value} />)}
          <label>{s.from}<input type="date" name="from" required max={today} defaultValue={range.from} className={date} /></label>
          <label>{s.to}<input type="date" name="to" required max={today} defaultValue={range.to} className={date} /></label>
          <button type="submit" className="cursor-pointer rounded-md border-2 border-navy bg-navy px-4 py-2 text-white">{s.showRange}</button>
        </Form>
      </div>

      <h2 id="link-stats" className="mt-8 text-3xl font-bold">
        {selected ? t.of.replace("{slug}", selected) : t.allStats}
        {selected && <a href={href({})} className="ml-3 font-sans text-base font-normal underline underline-offset-4">{t.allStats}</a>}<Help topic="linkStats" locale={locale} />
      </h2>
      {active && (
        <p className="mt-3 text-base">
          {s.showing} <strong>{active}</strong>{" "}
          <a href={href({ ...(selected && { link: selected }) })} className="ml-2 underline underline-offset-4">{s.clear}</a>
        </p>
      )}
      <ReportView links domains={domains.length ? report.domains : undefined} live={live} locale={locale} report={report} locations={locations} showIps={showIps} showBots={showBots} eye={eye} bot={bot} filter={filter} href={reportHref}>
        <ClickStream locale={locale} rows={stream} showIps={showIps} showBots={showBots} actions={<span className="flex gap-2">{bot}{eye}</span>} />
        <Conversions locale={locale} rows={conversions} visitors={report.totals.visitors} converted={clicks.converted} />
      </ReportView>
      </LinkManager>
    </>
  );
}
