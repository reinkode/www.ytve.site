import type { Locale } from "../config";
import { locate, placeLookup } from "../server/geo";
import { Globe } from "./globe";
import { globeText } from "./globe-text";
import { getLinkReport, lastDays } from "../server/report";
import { isExpired, listShortlinks, targetUrl } from "../server/shortlinks";
import { InfoTip, RankingCard, Stat } from "./charts";
import { headings, infoFor } from "./info";
import { ClickStream, Conversions } from "./links-activity";
import { linksText } from "./links-text";
import { AutoRefresh, Hint, LinkForm, LinkList } from "./links-ui";
import { TrendChart } from "./visuals";

const card = "relative rounded-2xl border border-navy/10 bg-white p-5 shadow-sm";

export async function LinksView({ locale, params, showIps }: { locale: Locale; params: Record<string, string | undefined>; showIps: boolean }) {
  const t = linksText[locale];
  const days = [7, 30, 90].includes(Number(params.days)) ? Number(params.days) : 30;
  const links = await listShortlinks();
  const selected = links.find((l) => l.slug === params.link)?.slug;
  const editing = links.find((l) => l.slug === params.edit);
  const template = links.find((l) => l.slug === params.copy);
  const report = await getLinkReport(lastDays(days), links.map((l) => l.slug), selected);
  const expired = new Set((await Promise.all(links.map(async (l) => ((await isExpired(l)) ? l.slug : "")))).filter(Boolean));
  const href = (extra: Record<string, string>) => `/dashboard/?${new URLSearchParams({ view: "links", days: String(days), ...extra })}`;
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
  const tip = (key: string, title: string) => ({ title, rows: infoFor(locale, key).map((v, i) => [headings[locale][i], v] as [string, string]) });

  return (
    <>
      <p className="mt-4 text-base text-muted">{t.intro} {t.note}</p>
      {params.error && t.errors[params.error] && <p role="alert" className="mt-2 text-brand">{t.errors[params.error]}</p>}

      <AutoRefresh />
      <section className={`mt-4 ${card}`}>
        <h2 className="text-2xl font-bold">{editing ? `${t.edit} /${editing.slug}` : t.create}</h2>
        <LinkForm key={editing?.slug ?? `new-${template?.slug ?? ""}-${links.length}`} template={template} locale={locale} editing={editing} cancel={href({})}
          folders={[...new Set(links.map((l) => l.folder).filter(Boolean))].sort()}
          tags={[...new Set(links.flatMap((l) => l.tags.split(",")).filter(Boolean))].sort()} />
      </section>

      <div className="mt-6 flex flex-wrap items-center gap-2 text-base">
        {[7, 30, 90].map((d) => (
          <a key={d} href={href({ days: String(d), ...(selected ? { link: selected } : {}) })} aria-current={d === days ? "page" : undefined}
            className="rounded-md border border-navy/20 bg-white px-3 py-2 aria-[current=page]:bg-navy aria-[current=page]:text-white">
            {t.last.replace("{days}", String(d))}
          </a>
        ))}
      </div>

      <LinkList locale={locale} base={href({})} links={links.map((link) => ({
        ...link, clicks: report.perLink.get(link.slug) ?? 0, expired: expired.has(link.slug), target: targetUrl(link),
      }))} />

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
        <TrendChart data={report.daily} views={t.clicks} visitors={t.visitors} />
      </section>
      <Globe data={locations} t={g} help={<Hint text={g.help} />} />
      <ClickStream locale={locale} rows={stream} showIps={showIps} />
      <Conversions locale={locale} rows={conversions} visitors={report.visitors} converted={report.converted} />
      <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <RankingCard title={t.referrers} tip={tip("referrers", t.referrers)} data={report.referrers} empty={t.empty} kind="source" />
        <RankingCard title={t.devices} tip={tip("devices", t.devices)} data={report.devices} empty={t.empty} kind="device" />
        <RankingCard title={t.browsers} tip={tip("browsers", t.browsers)} data={report.browsers} empty={t.empty} kind="browser" />
        <RankingCard title={t.received} tip={tip("received", t.received)} data={report.params} empty={t.empty} />
        {showIps && <RankingCard title={t.addresses} tip={tip("ips", t.addresses)} data={report.addresses} empty={t.empty} kind="ip" />}
      </div>
    </>
  );
}
