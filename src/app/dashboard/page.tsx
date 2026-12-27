import { isPasswordConfigured, isSignedIn } from "@/lib/auth";
import { normalizePath } from "@/lib/address";
import { isDatabaseConfigured } from "@/lib/db";
import { customRange, getReport, lastDays, type Filter } from "@/lib/report";
import { login, logout, removeStatistics } from "./actions";
import { DailyChart, RankingCard, Stat } from "./charts";
import { DeleteButton, LanguageButton, MarkOwner } from "./controls";
import { LivePanel } from "./live";
import { getLocale } from "./locale";
import { text } from "./text";

export const dynamic = "force-dynamic";

const ranges = [7, 30, 90];
const field = "mt-1 w-full rounded-md border-2 border-navy/20 bg-white px-3 py-2 text-base";
const card = "rounded-lg border border-navy/10 bg-white p-5";

export default async function Dashboard({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const { days: rawDays, error, deleted, path: rawPath, param, value, from, to, tab } = await searchParams;
  const stats = tab === "stats";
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
  const custom = customRange(from, to);
  const range = custom ?? lastDays(days);
  const period: Record<string, string> = custom ? custom : { days: String(days) };
  const filter: Filter = {
    path: rawPath ? normalizePath(rawPath) : undefined,
    param: param && value ? param : undefined,
    value: param && value ? value : undefined,
  };
  const report = await getReport(range, filter).catch((e) => {
    console.error("Dashboard error:", e instanceof Error ? e.message : e);
    return null;
  });
  if (!report) return <main className="container-page py-16"><p role="alert">{t.databaseError}</p></main>;
  const { totals } = report;
  const number = (n: number) => n.toLocaleString("en");
  const link = (next: Filter, when = period) => {
    const query = new URLSearchParams({ tab: "stats", ...when });
    for (const [key, val] of Object.entries(next)) if (val) query.set(key, val);
    return `/dashboard/?${query}`;
  };
  const filterQuery = new URLSearchParams(Object.entries(filter).filter((entry): entry is [string, string] => Boolean(entry[1])));
  const hidden = (values: Record<string, string>) => Object.entries(values).map(([name, val]) => <input key={name} type="hidden" name={name} value={val} />);
  const today = lastDays(1).to;
  const tabs = [
    { label: t.live, href: `/dashboard/?${filterQuery}`, current: !stats },
    { label: t.statistics, href: link(filter), current: stats },
  ];
  const byParam = (key: string) => (label: string) => link({ ...filter, param: key, value: label });
  const rankings = [
    [t.sources, report.sources], [t.referrers, report.referrers], [t.leadSources, report.leadSources],
    [t.devices, report.devices], [t.browsers, report.browsers], [t.languages, report.languages],
  ] as const;
  const activeFilter = [filter.path, filter.param && `${filter.param}=${filter.value}`].filter(Boolean).join(" · ");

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

      {deleted && <p role="status" className="mt-4 font-bold">{t.deleted}</p>}

      <nav className="mt-6 flex gap-1 border-b border-navy/20 text-lg">
        {tabs.map((item) => (
          <a key={item.label} href={item.href} aria-current={item.current ? "page" : undefined}
            className="-mb-px border-b-4 border-transparent px-4 py-2 font-semibold text-muted aria-[current=page]:border-brand aria-[current=page]:text-navy">
            {item.label}
          </a>
        ))}
      </nav>

      {/* The address filter applies to both tabs. */}
      <div className="mt-4 text-base">
        <form action="/dashboard/" method="get" className="flex items-end gap-2">
          {stats && hidden({ tab: "stats", ...period })}
          <label>{t.filterAddress}
            <input key={filter.path ?? ""} name="path" list="addresses" defaultValue={filter.path} placeholder="/prueba" className={field} />
          </label>
          <datalist id="addresses">{report.addresses.map((a) => <option key={a.path} value={a.path} />)}</datalist>
          <button type="submit" className="cursor-pointer rounded-md bg-navy px-4 py-2 text-white">{t.apply}</button>
        </form>
      </div>
      {activeFilter && (
        <p className="mt-3 text-base">
          {t.showing} <strong>{activeFilter}</strong>{" "}
          <a href={stats ? link({}) : "/dashboard/"} className="ml-2 underline underline-offset-4">{t.clear}</a>
          {stats && <span className="block text-muted">{t.filterNote}</span>}
        </p>
      )}

      {stats ? (
        <>
      <div className="mt-6 flex flex-wrap items-end gap-3 text-base">
        <nav className="flex flex-wrap gap-2">
          {ranges.map((r) => (
            <a key={r} href={link(filter, { days: String(r) })} aria-current={!custom && r === days ? "page" : undefined}
              className="rounded-md border border-navy/20 bg-white px-3 py-2 aria-[current=page]:bg-navy aria-[current=page]:text-white">
              {t.range.replace("{days}", String(r))}
            </a>
          ))}
        </nav>
        <form key={`${range.from}-${range.to}`} action="/dashboard/" method="get" className="flex flex-wrap items-end gap-2">
          {hidden({ tab: "stats", ...Object.fromEntries(filterQuery) })}
          <label>{t.from}<input type="date" name="from" required max={today} defaultValue={range.from} className={field} /></label>
          <label>{t.to}<input type="date" name="to" required max={today} defaultValue={range.to} className={field} /></label>
          <button type="submit" className="cursor-pointer rounded-md bg-navy px-4 py-2 text-white">{t.showRange}</button>
        </form>
      </div>


      <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
        <Stat label={t.visitors} value={number(totals.visitors)} />
        <Stat label={t.views} value={number(totals.views)} />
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

      <section className={`mt-4 ${card}`}>
        <h2 className="text-2xl font-bold">{t.addresses}</h2>
        <div className="mt-3 max-h-96 overflow-auto">
          <table className="w-full min-w-[32rem] text-left text-base tabular-nums">
            <thead><tr><th className="py-2">{t.address}</th><th className="text-right">{t.views}</th><th className="text-right">{t.visitors}</th><th className="text-right">{t.leads}</th><th className="text-right">{t.actions}</th></tr></thead>
            <tbody>
              {report.addresses.map((a) => (
                <tr key={a.path} className="border-t border-navy/10">
                  <td className="py-2 pr-3 break-all"><a href={link({ path: a.path })} className="underline underline-offset-4 hover:text-brand">{a.path}</a></td>
                  <td className="text-right">{number(a.views)}</td>
                  <td className="text-right">{number(a.visitors)}</td>
                  <td className="text-right">{number(a.leads)}</td>
                  <td className="text-right">
                    <form action={removeStatistics}>
                      <input type="hidden" name="path" value={a.path} />
                      <DeleteButton label={t.remove} question={t.confirmRemove.replace("{path}", a.path)} />
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {report.addresses.length === 0 && <p className="mt-2 text-muted">{t.empty}</p>}
      </section>

      <h2 className="mt-8 text-3xl font-bold">{t.utm}</h2>
      <div className="mt-3 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {report.utm.map((p) => <RankingCard key={p.key} title={p.key} data={p.data} empty={t.empty} href={byParam(p.key)} />)}
      </div>

      <h2 className="mt-8 text-3xl font-bold">{t.otherParams}</h2>
      {report.otherParams.length === 0 && <p className="mt-2 text-muted">{t.noParams}</p>}
      <div className="mt-3 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {report.otherParams.map((p) => <RankingCard key={p.key} title={p.key} data={p.data} empty={t.empty} href={byParam(p.key)} />)}
      </div>

      <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {rankings.map(([title, ranking]) => <RankingCard key={title} title={title} data={ranking} empty={t.empty} />)}
      </div>

      <div className="mt-8 flex flex-wrap gap-6 border-t border-navy/20 pt-4 text-base">
        {filter.path && (
          <form action={removeStatistics}>
            <input type="hidden" name="path" value={filter.path} />
            <DeleteButton label={t.removeFiltered.replace("{path}", filter.path)} question={t.confirmRemove.replace("{path}", filter.path)} />
          </form>
        )}
        <form action={removeStatistics}>
          <input type="hidden" name="all" value="yes" />
          <DeleteButton label={t.removeAll} question={t.confirmRemoveAll} />
        </form>
      </div>
      <p className="mt-4 text-base text-muted">{t.note}</p>
        </>
      ) : (
        <LivePanel key={filterQuery.toString()} query={filterQuery.toString()} t={t} />
      )}
    </main>
  );
}
