import { currentAccount, isPasswordConfigured } from "../server/auth";
import { can } from "../shared/roles";
import { cookies, headers } from "next/headers";
import { listAccess, recordAccess } from "../server/access";
import { normalizePath } from "../server/address";
import { isDatabaseConfigured } from "../server/db";
import { customRange, getReport, lastDays, type Filter } from "../server/report";
import { login, logout, removeStatistics } from "./actions";
import { InfoTip, RankingCard, Stat, type Tip } from "./charts";
import { DeleteButton, EyeButton, KeepSignedIn, LanguageButton, LocalTime, MarkOwner, RobotButton } from "./controls";
import { LivePanel } from "./live";
import { ValueIcon } from "./icons";
import { locate } from "../server/geo";
import { Globe } from "./globe";
import { globeText } from "./globe-text";
import { headings, infoFor } from "./info";
import { linksText } from "./links-text";
import { Hint } from "./links-ui";
import { LinksView } from "./links-view";
import { getLocale } from "./locale";
import { text } from "./text";
import { ProfileView } from "./profile-view";
import { usersText } from "./users-text";
import { UsersView } from "./users-view";
import { TrendChart } from "./visuals";

export const dynamic = "force-dynamic";

const ranges = [7, 30, 90];
const field = "mt-1 w-full rounded-md border-2 border-navy/20 bg-white px-3 py-2 text-base";
const card = "relative rounded-2xl border border-navy/10 bg-white p-5 shadow-sm";

export default async function Dashboard({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const query = await searchParams;
  const { days: rawDays, error, deleted, path: rawPath, param, value, from, to, view, ip } = query;
  const linksPage = view === "links";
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

  const account = await currentAccount();
  if (!account) {
    return (
      <main className="container-page max-w-sm py-20">
        <div className="flex items-center justify-between">
          <h1 className="text-4xl font-extrabold">{t.title}</h1>
          <LanguageButton locale={locale} />
        </div>
        <form action={login} className="mt-8 grid gap-4">
          <label>{usersText[locale].userField}<input name="username" autoComplete="username" autoCapitalize="none" spellCheck={false} maxLength={40} className={field} /></label>
          <label>{t.password}<input name="password" type="password" required autoComplete="current-password" className={field} /></label>
          {error && <p role="alert" className="text-brand">{t.errors[error]}</p>}
          <button type="submit" className="btn btn-brand cursor-pointer">{t.signIn}</button>
        </form>
      </main>
    );
  }

  await recordAccess(await headers(), "opened", account.name);
  // What this group may see and change. The actions check it again.
  const canEdit = can(account.role, "edit");
  const canSeeIps = can(account.role, "ips");
  const accessLog = view === "access" && can(account.role, "accessLog");
  const config = view === "config" && can(account.role, "users");
  const profile = view === "profile";
  const log = accessLog ? await listAccess().catch(() => []) : [];

  const days = ranges.includes(Number(rawDays)) ? Number(rawDays) : 30;
  const custom = customRange(from, to);
  // Without a chosen period the dashboard shows what is happening now.
  const stats = !linksPage && !config && !profile && Boolean(custom || rawDays);
  const range = custom ?? lastDays(days);
  const period: Record<string, string> = custom ? custom : { days: String(days) };
  const filter: Filter = {
    path: rawPath ? normalizePath(rawPath) : undefined,
    param: param && value ? param : undefined,
    value: param && value ? value : undefined,
    ip: (canSeeIps && ip) || undefined,
  };
  const showIps = canSeeIps && (await cookies()).get("show_ip")?.value === "1";
  const showBots = (await cookies()).get("show_bots")?.value === "1";
  const mask = (value: string) => (!value ? "–" : showIps ? value : "••••••");
  const report = await getReport(range, filter).catch((e) => {
    console.error("Dashboard error:", e instanceof Error ? e.message : e);
    return null;
  });
  if (!report) return <main className="container-page py-16"><p role="alert">{t.databaseError}</p></main>;
  const { totals } = report;
  const locations = await locate(locale, report.hits);
  const number = (n: number) => n.toLocaleString("en");
  const link = (next: Filter, when = period) => {
    const query = new URLSearchParams(when);
    for (const [key, val] of Object.entries(next)) if (val) query.set(key, val);
    return `/dashboard/?${query}`;
  };
  const filterQuery = new URLSearchParams(Object.entries(filter).filter((entry): entry is [string, string] => Boolean(entry[1])));
  const hidden = (values: Record<string, string>) => Object.entries(values).map(([name, val]) => <input key={name} type="hidden" name={name} value={val} />);
  const today = lastDays(1).to;
  const liveHref = filterQuery.size ? `/dashboard/?${filterQuery}` : "/dashboard/";
  const byParam = (key: string) => (label: string) => link({ ...filter, param: key, value: label });
  const tip = (key: string, title = key): Tip => ({ title, rows: infoFor(locale, key).map((value, i) => [headings[locale][i], value]) });
  const percent = (part: number, whole: number) => (whole ? `${((part / whole) * 100).toFixed(1)}%` : "–");
  const allVisits = totals.views + report.robots.views;
  const rankings = [
    [t.sources, report.sources, tip("sources", t.sources), "source"], [t.referrers, report.referrers, tip("referrers", t.referrers), "source"], [t.leadSources, report.leadSources, tip("leadSources", t.leadSources), "source"],
    [t.devices, report.devices, tip("devices", t.devices), "device"], [t.browsers, report.browsers, tip("browsers", t.browsers), "browser"], [t.languages, report.languages, tip("languages", t.languages), "language"],
  ] as const;
  const activeFilter = [filter.path, filter.param && `${filter.param}=${filter.value}`, filter.ip && `IP ${mask(filter.ip)}`].filter(Boolean).join(" · ");

  const robotLog = showBots && (
    <section className={`mt-8 ${card}`}>
      <h2 className="text-2xl font-bold">{t.robotLog}<InfoTip tip={tip("robots", t.robotLog)} /></h2>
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

  return (
    <main className="container-page py-8">
      <MarkOwner />
      <KeepSignedIn />
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <h1 className="text-4xl font-extrabold">{t.title}</h1>
          <div className="text-sm">
            {canEdit && <div className="flex flex-wrap gap-4">
              {filter.path && (
                <form action={removeStatistics}>
                  <input type="hidden" name="path" value={filter.path} />
                  <DeleteButton label={t.removeFiltered.replace("{path}", filter.path)} question={t.confirmRemove.replace("{path}", filter.path)} />
                </form>
              )}
              {can(account.role, "purge") && <form action={removeStatistics}>
                <input type="hidden" name="all" value="yes" />
                <DeleteButton label={t.removeAll} question={t.confirmRemoveAll} />
              </form>}
            </div>}
            <p className="mt-1 text-muted">{t.note}</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <LanguageButton locale={locale} />
          <a href="/dashboard/?days=7" aria-current={!linksPage && !accessLog && !config && !profile ? "page" : undefined} className="underline underline-offset-4 aria-[current=page]:font-bold">{linksText[locale].statsNav}</a>
          <a href="/dashboard/?view=links" aria-current={linksPage ? "page" : undefined} className="underline underline-offset-4 aria-[current=page]:font-bold">{linksText[locale].title}</a>
          {can(account.role, "accessLog") && <a href="/dashboard/?view=access" aria-current={accessLog ? "page" : undefined} className="underline underline-offset-4 aria-[current=page]:font-bold">{t.accessLog}</a>}
          {can(account.role, "users") && <a href="/dashboard/?view=config" aria-current={config ? "page" : undefined} className="underline underline-offset-4 aria-[current=page]:font-bold">{usersText[locale].nav}</a>}
          <RobotButton shown={showBots} label={showBots ? t.hideBots : t.showBots} />
          {canSeeIps && <EyeButton shown={showIps} label={showIps ? t.hideIps : t.showIps} />}
          <a href="/dashboard/?view=profile" aria-current={profile ? "page" : undefined} title={usersText[locale].profile} className="underline underline-offset-4 aria-[current=page]:font-bold">{usersText[locale].profile} ({account.name || "admin"})</a>
          <form action={logout}><button type="submit" className="cursor-pointer underline underline-offset-4">{t.signOut}</button></form>
        </div>
      </header>

      {deleted && <p role="status" className="mt-4 font-bold">{t.deleted}</p>}

      {!linksPage && !config && !profile && (
      <div className="mt-6 flex flex-wrap items-end gap-3 text-base">
        <nav className="flex flex-wrap gap-2">
          <a href={liveHref} aria-current={!stats && !accessLog && !linksPage ? "page" : undefined}
            className="rounded-md border border-navy/20 bg-white px-3 py-2 font-semibold aria-[current=page]:bg-brand aria-[current=page]:text-white">
            {t.live}
          </a>
          {ranges.map((r) => (
            <a key={r} href={link(filter, { days: String(r) })} aria-current={stats && !custom && r === days ? "page" : undefined}
              className="rounded-md border border-navy/20 bg-white px-3 py-2 aria-[current=page]:bg-navy aria-[current=page]:text-white">
              {t.range.replace("{days}", String(r))}
            </a>
          ))}
        </nav>
        <form key={`${range.from}-${range.to}`} action="/dashboard/" method="get" className="flex flex-wrap items-end gap-2">
          {hidden(Object.fromEntries(filterQuery))}
          <label>{t.from}<input type="date" name="from" required max={today} defaultValue={range.from} className={field} /></label>
          <label>{t.to}<input type="date" name="to" required max={today} defaultValue={range.to} className={field} /></label>
          <button type="submit" className="cursor-pointer rounded-md bg-navy px-4 py-2 text-white">{t.showRange}</button>
        </form>
      </div>
      )}

      {profile ? (
        <ProfileView locale={locale} account={account} error={error} saved={Boolean(query.saved)} />
      ) : config ? (
        <UsersView locale={locale} error={error} />
      ) : linksPage ? (
        <LinksView locale={locale} params={query} showIps={showIps} canEdit={canEdit} />
      ) : accessLog ? (
        <section className={`mt-4 ${card}`}>
          <h2 className="text-2xl font-bold">{t.accessLog}</h2>
          <p className="mt-1 text-base text-muted">{t.accessNote}</p>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[28rem] text-left text-base">
              <thead><tr><th className="py-2">{t.date}</th><th>{usersText[locale].username}</th><th>{t.result}</th><th>{t.device}</th><th>{t.browser}</th><th>{t.ip}</th></tr></thead>
              <tbody>
                {log.map((entry, i) => (
                  <tr key={i} className="border-t border-navy/10">
                    <td className="py-2 pr-3 tabular-nums"><LocalTime value={entry.created_at} /></td>
                    <td className="pr-3">{entry.username || (entry.outcome === "ok" ? "admin" : "–")}</td>
                    <td className="pr-3">{t.outcomes[entry.outcome]}</td>
                    <td className="pr-3">{entry.device}</td>
                    <td className="pr-3">{entry.browser}</td>
                    <td className="break-all tabular-nums">{entry.ip || "–"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {log.length === 0 && <p className="mt-2 text-muted">{t.empty}</p>}
        </section>
      ) : (
        <>
      {/* The address filter applies to live and past periods. */}
      <div className="mt-4 text-base">
        <form action="/dashboard/" method="get" className="flex items-end gap-2">
          {stats && hidden(period)}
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


      <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
        <Stat icon="eye" bots={report.robots.views} withBots={allVisits} withBotsLabel={t.withBots} label={t.views} tip={tip("views", t.views)} value={totals.views} previous={report.previous.views} previousLabel={t.vsPrevious} />
        <Stat icon="users" bots={report.robots.agents} withBots={totals.visitors + report.robots.agents} withBotsLabel={t.withBots} label={t.uniqueAgents} tip={tip("visitors", t.uniqueAgents)} value={totals.visitors} previous={report.previous.visitors} previousLabel={t.vsPrevious} />
        <Stat icon="server" bots={report.robots.ips} withBots={report.robots.allIps} withBotsLabel={t.withBots} label={t.uniqueIps} tip={tip("uniqueIps", t.uniqueIps)} value={totals.ips} previous={report.previous.ips} previousLabel={t.vsPrevious} />
        <Stat icon="bell" bots={0} withBots={totals.subscribe} withBotsLabel={t.withBots} label={t.subscribe} tip={tip("subscribe", t.subscribe)} value={totals.subscribe} previous={report.previous.subscribe} previousLabel={t.vsPrevious} />
        <Stat icon="play" bots={0} withBots={totals.video} withBotsLabel={t.withBots} label={t.video} tip={tip("video", t.video)} value={totals.video} previous={report.previous.video} previousLabel={t.vsPrevious} />
        <Stat icon="mail" bots={0} withBots={totals.leads} withBotsLabel={t.withBots} label={t.leads} tip={tip("leads", t.leads)} value={totals.leads} previous={report.previous.leads} previousLabel={t.vsPrevious} />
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
      <p className="mt-2 flex items-center gap-1 text-sm text-muted"><ValueIcon kind="robot" value="" />{t.withBotsNote}</p>
      {report.truncated && <p className="mt-2 text-base text-muted">{t.truncated}</p>}

      <section className={`mt-4 ${card}`}>
        <h2 className="text-2xl font-bold">{t.daily}<InfoTip tip={tip("daily", t.daily)} /></h2>
        <TrendChart data={report.daily} views={t.views} visitors={t.visitors} />
        <details className="mt-3 text-base">
          <summary className="cursor-pointer underline underline-offset-4">{t.table}</summary>
          <table className="mt-2 w-full text-left tabular-nums">
            <thead><tr><th>{t.day}</th><th>{t.views}</th><th>{t.visitors}</th></tr></thead>
            <tbody>{report.daily.map((d) => <tr key={d.day} className="border-t border-navy/10"><td>{d.day}</td><td>{d.views}</td><td>{d.visitors}</td></tr>)}</tbody>
          </table>
        </details>
      </section>

      <Globe data={locations} t={globeText[locale]} help={<Hint text={globeText[locale].help} />} />

      <section className={`mt-4 ${card}`}>
        <h2 className="text-2xl font-bold">{t.addresses}<InfoTip tip={tip("addresses", t.addresses)} /></h2>
        <div className="mt-3 max-h-96 overflow-auto">
          <table className="w-full min-w-[32rem] text-left text-base tabular-nums">
            <thead><tr><th className="py-2">{t.address}</th><th className="text-right">{t.views}</th><th className="text-right">{t.visitors}</th><th className="text-right">{t.leads}</th>{canEdit && <th className="text-right">{t.actions}</th>}</tr></thead>
            <tbody>
              {report.addresses.map((a) => (
                <tr key={a.path} className="border-t border-navy/10 transition-colors hover:bg-mist">
                  <td className="py-2 pr-3 break-all"><span className="flex items-center gap-2"><ValueIcon kind="path" value={a.path} /><a href={link({ path: a.path })} className="hover:text-brand hover:underline">{a.path}</a></span></td>
                  <td className="text-right">{number(a.views)}</td>
                  <td className="text-right">{number(a.visitors)}</td>
                  <td className="text-right">{number(a.leads)}</td>
                  {canEdit && <td className="text-right">
                    <form action={removeStatistics}>
                      <input type="hidden" name="path" value={a.path} />
                      <DeleteButton label={t.remove} question={t.confirmRemove.replace("{path}", a.path)} />
                    </form>
                  </td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {report.addresses.length === 0 && <p className="mt-2 text-muted">{t.empty}</p>}
      </section>

      <h2 className="mt-8 text-3xl font-bold">{t.utm}</h2>
      <div className="mt-3 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {report.utm.map((p) => <RankingCard key={p.key} titleKind={p.key} kind={p.key === "utm_source" ? "source" : undefined} title={p.key} data={p.data} empty={t.empty} href={byParam(p.key)} tip={tip(p.key)} />)}
      </div>

      <h2 className="mt-8 text-3xl font-bold">{t.otherParams}</h2>
      {report.otherParams.length === 0 && <p className="mt-2 text-muted">{t.noParams}</p>}
      <div className="mt-3 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {report.otherParams.map((p) => <RankingCard key={p.key} titleKind={p.key} title={p.key} data={p.data} empty={t.empty} href={byParam(p.key)} tip={tip(p.key)} />)}
      </div>

      <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {rankings.map(([title, ranking, info, kind]) => <RankingCard key={title} title={title} data={ranking} empty={t.empty} tip={info} kind={kind} />)}
      </div>

      {robotLog}

      {canSeeIps && <div className={`mt-8 ${showIps ? "max-h-[32rem] overflow-auto" : ""}`}>
        {showIps ? (
          <RankingCard kind="ip" title={t.ips} tip={tip("ips", t.ips)} data={report.ips} empty={t.empty} href={(label) => link({ ...filter, ip: label })} />
        ) : (
          <section className={card}>
            <h2 className="text-2xl font-bold">{t.ips}<InfoTip tip={tip("ips", t.ips)} /></h2>
            <p className="mt-3 text-muted">{t.ipsHidden}</p>
          </section>
        )}
      </div>}

        </>
      ) : (
        <>
          <LivePanel key={filterQuery.toString()} query={filterQuery.toString()} showIps={showIps} t={t} />
          {robotLog}
        </>
      )}
        </>
      )}
    </main>
  );
}
