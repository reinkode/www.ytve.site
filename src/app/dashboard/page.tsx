import { site } from "@/content/site";
import { isPasswordConfigured, isSignedIn } from "@/lib/auth";
import { isDatabaseConfigured } from "@/lib/db";
import { listLinks, targetUrl, utmFields } from "@/lib/links";
import { getReport } from "@/lib/report";
import { addLink, login, logout, removeLink } from "./actions";
import { DailyChart, RankingCard, Stat } from "./charts";
import { CopyButton, DeleteButton, LanguageButton, MarkOwner } from "./controls";
import { getLocale } from "./locale";
import { text } from "./text";

export const dynamic = "force-dynamic";

const ranges = [7, 30, 90];
const field = "mt-1 w-full rounded-md border-2 border-navy/20 bg-white px-3 py-2 text-base";
const card = "rounded-lg border border-navy/10 bg-white p-5";

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ days?: string; error?: string }> }) {
  const { days: rawDays, error } = await searchParams;
  const locale = await getLocale();
  const t = text[locale];

  if (!isDatabaseConfigured() || !isPasswordConfigured()) {
    return (
      <main className="container-page max-w-xl py-16">
        <h1 className="heading">{t.setupTitle}</h1>
        {!isDatabaseConfigured() && <p className="mt-4">{t.setupDatabase}</p>}
        {!isPasswordConfigured() && <p className="mt-4">{t.setupPassword}</p>}
      </main>
    );
  }

  if (!(await isSignedIn())) {
    return (
      <main className="container-page max-w-sm py-20">
        <div className="flex items-center justify-between">
          <h1 className="text-4xl font-extrabold">{t.title}</h1>
          <LanguageButton locale={locale} />
        </div>
        <form action={login} className="mt-8 grid gap-4">
          <label>{t.password}<input name="password" type="password" required autoComplete="current-password" className={field} /></label>
          {error && <p role="alert" className="text-brand">{t.errors[error]}</p>}
          <button type="submit" className="btn btn-brand cursor-pointer">{t.signIn}</button>
        </form>
      </main>
    );
  }

  const days = ranges.includes(Number(rawDays)) ? Number(rawDays) : 30;
  const data = await Promise.all([getReport(days), listLinks()]).catch((e) => {
    console.error("Dashboard error:", e instanceof Error ? e.message : e);
    return null;
  });
  if (!data) return <main className="container-page py-16"><p role="alert">{t.databaseError}</p></main>;
  const [report, links] = data;
  const { totals } = report;
  const number = (value: number) => value.toLocaleString("en");
  const rankings = [
    [t.sources, report.sources], [t.campaigns, report.campaigns], [t.leadSources, report.leadSources],
    [t.pages, report.pages], [t.devices, report.devices], [t.browsers, report.browsers], [t.languages, report.languages],
  ] as const;

  return (
    <main className="container-page py-8">
      <MarkOwner />
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-4xl font-extrabold">{t.title}</h1>
        <div className="flex items-center gap-4">
          <LanguageButton locale={locale} />
          <form action={logout}><button type="submit" className="cursor-pointer underline underline-offset-4">{t.signOut}</button></form>
        </div>
      </header>

      {/* One filter row for everything below. */}
      <nav className="mt-6 flex flex-wrap gap-2 text-base">
        {ranges.map((r) => (
          <a key={r} href={`/dashboard/?days=${r}`} aria-current={r === days ? "page" : undefined}
            className="rounded-md border border-navy/20 bg-white px-3 py-1 aria-[current=page]:bg-navy aria-[current=page]:text-white">
            {t.range.replace("{days}", String(r))}
          </a>
        ))}
      </nav>

      <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4 lg:grid-cols-7">
        <Stat label={t.visitors} value={number(totals.visitors)} />
        <Stat label={t.views} value={number(totals.views)} />
        <Stat label={t.clicks} value={number(totals.clicks)} />
        <Stat label={t.subscribe} value={number(totals.subscribe)} />
        <Stat label={t.video} value={number(totals.video)} />
        <Stat label={t.leads} value={number(totals.leads)} />
        <Stat label={t.conversion} value={totals.visitors ? `${((totals.leads / totals.visitors) * 100).toFixed(1)}%` : "–"} />
      </div>
      {report.truncated && <p className="mt-2 text-base text-muted">{t.truncated}</p>}

      <section className={`mt-4 ${card}`}>
        <h2 className="text-2xl font-bold">{t.daily}</h2>
        <DailyChart data={report.daily} unit={t.views.toLowerCase()} />
        <details className="mt-3 text-base">
          <summary className="cursor-pointer underline underline-offset-4">{t.table}</summary>
          <table className="mt-2 w-full text-left tabular-nums">
            <thead><tr><th>{t.day}</th><th>{t.views}</th><th>{t.visitors}</th></tr></thead>
            <tbody>{report.daily.map((d) => <tr key={d.day} className="border-t border-navy/10"><td>{d.day}</td><td>{d.views}</td><td>{d.visitors}</td></tr>)}</tbody>
          </table>
        </details>
      </section>

      <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {rankings.map(([title, ranking]) => <RankingCard key={title} title={title} data={ranking} empty={t.empty} />)}
      </div>

      <section id="links" className={`mt-4 ${card}`}>
        <h2 className="text-2xl font-bold">{t.links}</h2>
        {error && t.errors[error] && <p role="alert" className="mt-2 text-brand">{t.errors[error]}</p>}
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[36rem] text-left text-base">
            <thead><tr><th className="py-2">{t.short}</th><th>{t.goesTo}</th><th className="text-right">{t.clicksColumn}</th><th /></tr></thead>
            <tbody>
              {links.map((link) => {
                const short = `${site.url}/go/${link.slug}/`;
                return (
                  <tr key={link.slug} className="border-t border-navy/10 align-top">
                    <td className="py-2 pr-3 font-semibold">/go/{link.slug}/ <CopyButton value={short} label={t.copy} done={t.copied} /></td>
                    <td className="max-w-md break-all pr-3 text-muted">{targetUrl(link)}</td>
                    <td className="text-right tabular-nums">{number(report.linkClicks.get(link.slug) ?? 0)}</td>
                    <td className="pl-4 text-right">
                      <form action={removeLink}>
                        <input type="hidden" name="slug" value={link.slug} />
                        <DeleteButton label={t.remove} question={t.confirmRemove} />
                      </form>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {links.length === 0 && <p className="mt-2 text-muted">{t.empty}</p>}

        <h3 className="mt-8 text-2xl font-bold">{t.newLink}</h3>
        <form action={addLink} className="mt-3 grid gap-3 text-base md:grid-cols-2">
          <label>{t.slug}<input name="slug" required pattern="[a-zA-Z0-9][a-zA-Z0-9\-]{0,63}" maxLength={64} placeholder="instagram-bio" className={field} /></label>
          <label>{t.destination}<input name="destination" required maxLength={1000} defaultValue={`/${locale}/`} className={field} /></label>
          {utmFields.map((name) => (
            <label key={name}>{t[name]}<input name={name} required={name === "source"} maxLength={100} className={field} /></label>
          ))}
          <button type="submit" className="btn btn-brand cursor-pointer justify-self-start">{t.create}</button>
        </form>
      </section>
      <p className="mt-4 text-base text-muted">{t.note}</p>
    </main>
  );
}
