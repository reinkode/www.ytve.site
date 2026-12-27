import { site } from "@/content/site";
import type { Locale } from "@/i18n/config";
import { getLinkReport, lastDays } from "@/lib/report";
import { isExpired, listShortlinks, redirectTypes, targetUrl, utmFields } from "@/lib/shortlinks";
import { removeLink, saveLink } from "./actions";
import { InfoTip, RankingCard, Stat } from "./charts";
import { DeleteButton } from "./controls";
import { headings, infoFor } from "./info";
import { linksText } from "./links-text";
import { CopyButton, QrButton } from "./qr";
import { TrendChart } from "./visuals";

const field = "mt-1 w-full rounded-md border-2 border-navy/20 bg-white px-3 py-2 text-base";
const card = "relative rounded-2xl border border-navy/10 bg-white p-5 shadow-sm";

export async function LinksView({ locale, params, showIps }: { locale: Locale; params: Record<string, string | undefined>; showIps: boolean }) {
  const t = linksText[locale];
  const days = [7, 30, 90].includes(Number(params.days)) ? Number(params.days) : 30;
  const links = await listShortlinks();
  const selected = links.find((l) => l.slug === params.link)?.slug;
  const editing = links.find((l) => l.slug === params.edit);
  const report = await getLinkReport(lastDays(days), selected);
  const expired = new Set((await Promise.all(links.map(async (l) => ((await isExpired(l)) ? l.slug : "")))).filter(Boolean));
  const href = (extra: Record<string, string>) => `/dashboard/?${new URLSearchParams({ view: "links", days: String(days), ...extra })}`;
  const tip = (key: string, title: string) => ({ title, rows: infoFor(locale, key).map((v, i) => [headings[locale][i], v] as [string, string]) });
  const input = (name: string, label: string, value = "", extra: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label key={name}>{label}<input name={name} defaultValue={value} maxLength={1000} className={field} {...extra} /></label>
  );

  return (
    <>
      <p className="mt-4 text-base text-muted">{t.intro} {t.note}</p>
      {params.error && t.errors[params.error] && <p role="alert" className="mt-2 text-brand">{t.errors[params.error]}</p>}

      <section className={`mt-4 ${card}`}>
        <h2 className="text-2xl font-bold">{editing ? `${t.edit} /${editing.slug}` : t.create}</h2>
        <form key={editing?.slug ?? "new"} action={saveLink} className="mt-3 grid gap-3 text-base md:grid-cols-2">
          {editing && <input type="hidden" name="existing" value={editing.slug} />}
          {input("destination", t.destination, editing?.destination, { required: true })}
          {input("slug", t.slug, editing?.slug, { disabled: Boolean(editing), placeholder: "oferta", maxLength: 64 })}
          {input("title", t.name, editing?.title, { maxLength: 150 })}
          <details className="md:col-span-2">
            <summary className="cursor-pointer underline underline-offset-4">{t.utm}</summary>
            <div className="mt-3 grid gap-3 md:grid-cols-2">{utmFields.map((f) => input(f, `utm_${f}`, editing?.[f], { maxLength: 100 }))}</div>
          </details>
          <details className="md:col-span-2">
            <summary className="cursor-pointer underline underline-offset-4">{t.advanced}</summary>
            <div className="mt-3 grid gap-3 md:grid-cols-2">
              {input("ios", t.ios, editing?.ios)}
              {input("android", t.android, editing?.android)}
              {input("expires", t.expires, editing?.expires, { type: "date" })}
              {input("max_clicks", t.maxClicks, editing?.max_clicks ? String(editing.max_clicks) : "", { type: "number", min: 1 })}
              {input("fallback", t.fallback, editing?.fallback)}
              <label>{t.status}
                <select name="status" defaultValue={editing?.status ?? 302} className={field}>
                  {redirectTypes.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
                <span className="text-sm text-muted">{t.statusNote}</span>
              </label>
            </div>
          </details>
          <label className="flex items-center gap-2 md:col-span-2"><input type="checkbox" name="enabled" defaultChecked={editing ? Boolean(editing.enabled) : true} />{t.enabled}</label>
          <div className="flex items-center gap-4">
            <button type="submit" className="btn btn-brand cursor-pointer">{t.save}</button>
            {editing && <a href={href({})} className="underline underline-offset-4">{t.cancel}</a>}
          </div>
        </form>
      </section>

      <div className="mt-6 flex flex-wrap items-center gap-2 text-base">
        {[7, 30, 90].map((d) => (
          <a key={d} href={href({ days: String(d), ...(selected ? { link: selected } : {}) })} aria-current={d === days ? "page" : undefined}
            className="rounded-md border border-navy/20 bg-white px-3 py-2 aria-[current=page]:bg-navy aria-[current=page]:text-white">
            {t.last.replace("{days}", String(d))}
          </a>
        ))}
      </div>

      <section className={`mt-4 ${card}`}>
        <div className="max-h-[32rem] overflow-auto">
          <table className="w-full min-w-[40rem] text-left text-base">
            <thead><tr><th className="py-2">{t.title}</th><th className="text-right">{t.clicks}</th><th /></tr></thead>
            <tbody>
              {links.map((link) => {
                const short = `${site.url}/${link.slug}`;
                return (
                  <tr key={link.slug} className="border-t border-navy/10 align-top">
                    <td className="py-3 pr-3">
                      <span className="font-semibold">/{link.slug}</span> {link.title && <span className="text-muted">· {link.title}</span>}
                      {expired.has(link.slug) && <span className="ml-2 rounded bg-mist px-2 text-sm">{link.enabled ? t.expired : t.paused}</span>}
                      <span className="block break-all text-sm text-muted">→ {targetUrl(link)}</span>
                      <span className="mt-1 flex flex-wrap items-start gap-4 text-sm">
                        <CopyButton value={short} label={t.copy} done={t.copied} />
                        <QrButton value={short} name={link.slug} label={t.qr} download={t.download} />
                        <a href={href({ link: link.slug })} className="underline underline-offset-4 hover:text-brand">{t.stats}</a>
                        <a href={href({ edit: link.slug })} className="underline underline-offset-4 hover:text-brand">{t.editShort}</a>
                      </span>
                    </td>
                    <td className="py-3 text-right text-xl font-semibold tabular-nums">{report.perLink.get(link.slug) ?? 0}</td>
                    <td className="py-3 pl-4 text-right">
                      <form action={removeLink}>
                        <input type="hidden" name="slug" value={link.slug} />
                        <DeleteButton label={t.remove} question={t.confirm.replace("{slug}", link.slug)} />
                      </form>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {links.length === 0 && <p className="mt-2 text-muted">{t.empty}</p>}
      </section>

      <h2 className="mt-8 text-3xl font-bold">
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
      <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <RankingCard title={t.referrers} tip={tip("referrers", t.referrers)} data={report.referrers} empty={t.empty} kind="source" />
        <RankingCard title={t.devices} tip={tip("devices", t.devices)} data={report.devices} empty={t.empty} kind="device" />
        <RankingCard title={t.browsers} tip={tip("browsers", t.browsers)} data={report.browsers} empty={t.empty} kind="browser" />
        {showIps && <RankingCard title={t.addresses} tip={tip("ips", t.addresses)} data={report.addresses} empty={t.empty} kind="ip" />}
      </div>
    </>
  );
}
