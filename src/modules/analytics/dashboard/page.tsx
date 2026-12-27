import { isPasswordConfigured } from "../server/auth";
import { allows, allowsGenerally, currentContext } from "../server/context";
import { cookies, headers } from "next/headers";
import { listAccess, outcomes, recordAccess } from "../server/access";
import { normalizePath } from "../server/address";
import { isDatabaseConfigured } from "../server/db";
import { withFlags } from "../server/language";
import { dayIn, validZone, ZONE_COOKIE } from "../shared/time";
import { PERIOD_COOKIE, periodDays, periodOf } from "../shared/period";
import { getReport, lastDays, type Filter } from "../server/report";
import { login, logout, removeStatistics } from "./actions";
import { InfoTip, RankingCard, Stat, type Tip } from "./charts";
import { DeleteButton, EyeButton, KeepSignedIn, LanguageButton, LanguageChoice, LocalTime, LocalZone, Menu, OwnVisits, RememberPeriod, RobotButton, WorkspaceSwitch } from "./controls";
import { LivePanel } from "./live";
import { Icon, ValueIcon, type Glyph } from "./icons";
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
import { workspacesText } from "./workspaces-text";
import { MembersView, WorkspacesView } from "./workspaces-view";

export const dynamic = "force-dynamic";

const field = "mt-1 w-full rounded-md border-2 border-navy/20 bg-white px-3 py-2 text-base";
const card = "relative rounded-2xl border border-navy/10 bg-white p-5 shadow-sm";

export default async function Dashboard({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const query = await searchParams;
  const { error, deleted, path: rawPath, param, value, view, ip } = query;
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

  const context = await currentContext();
  if (!context) {
    return (
      <main className="container-page max-w-sm py-20">
        <div className="flex items-center justify-between">
          <h1 className="text-4xl font-extrabold">{t.title}</h1>
          <LanguageButton locale={locale} />
        </div>
        <form action={login} className="mt-8 grid gap-4">
          <label>{usersText[locale].username}<input name="username" required autoComplete="username" autoCapitalize="none" spellCheck={false} maxLength={40} className={field} /></label>
          <label>{t.password}<input name="password" type="password" required autoComplete="current-password" className={field} /></label>
          {error && <p role="alert" className="text-brand">{t.errors[error]}</p>}
          <button type="submit" className="btn btn-brand cursor-pointer">{t.signIn}</button>
        </form>
      </main>
    );
  }

  const { account, workspace } = context;
  const w = workspacesText[locale];
  await recordAccess(await headers(), "opened", account.name);
  // What this group may see and change. The actions check it again.
  const canEdit = allows(context, "edit");
  // Statistics and the access log belong to the whole website, not to a workspace.
  const canDelete = !workspace && allowsGenerally(context, "edit");
  const canSeeLog = !workspace && allowsGenerally(context, "accessLog");
  const canManage = workspace ? allows(context, "users") : allowsGenerally(context, "users");
  const canSeeIps = allows(context, "ips");
  const accessLog = view === "access" && canSeeLog;
  const config = view === "config" && canManage;
  // Someone with no workspace yet only has their profile.
  const profile = view === "profile" || !context.role;
  const { result, user } = query;
  const log = accessLog ? await listAccess(result, user).catch(() => []) : [];
  const logHref = (next: string) => `/dashboard/?${new URLSearchParams({ view: "access", ...(next && { result: next }), ...(user && { user }) })}`;

  // Days are those of the computer looking at the dashboard, which tells its zone in a cookie.
  const zone = validZone((await cookies()).get(ZONE_COOKIE)?.value);
  const local = dayIn(zone);
  const today = local(Date.now());
  // Without a chosen period the dashboard shows what is happening now.
  const chosen = periodOf(today, query, (await cookies()).get(PERIOD_COOKIE)?.value);
  const { days, custom, params: period } = chosen;
  const stats = !linksPage && !config && !profile && !chosen.live;
  const range = custom ?? lastDays(days, today);
  const filter: Filter = {
    path: rawPath ? normalizePath(rawPath) : undefined,
    param: param && value ? param : undefined,
    value: param && value ? value : undefined,
    ip: (canSeeIps && ip) || undefined,
  };
  const showIps = canSeeIps && (await cookies()).get("show_ip")?.value === "1";
  const showBots = (await cookies()).get("show_bots")?.value === "1";
  const mask = (value: string) => (!value ? "–" : showIps ? value : "••••••");
  const report = await getReport(range, local, filter, workspace?.paths).catch((e) => {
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
  const liveHref = `/dashboard/?${new URLSearchParams([["live", "1"], ...filterQuery])}`;
  const byParam = (key: string) => (label: string) => link({ ...filter, param: key, value: label });
  const tip = (key: string, title = key): Tip => ({ title, rows: infoFor(locale, key).map((value, i) => [headings[locale][i], value]) });
  const percent = (part: number, whole: number) => (whole ? `${((part / whole) * 100).toFixed(1)}%` : "–");
  const allVisits = totals.views + report.robots.views;
  const rankings = [
    [t.sources, report.sources, tip("sources", t.sources), "source"], [t.referrers, report.referrers, tip("referrers", t.referrers), "source"], [t.leadSources, report.leadSources, tip("leadSources", t.leadSources), "source"],
    [t.devices, report.devices, tip("devices", t.devices), "device"], [t.browsers, report.browsers, tip("browsers", t.browsers), "browser"], [t.languages, withFlags(report.languages, locale), tip("languages", t.languages), "language"],
    [t.pageLanguages, withFlags(report.pageLanguages, locale), tip("pageLanguages", t.pageLanguages), "language"],
  ] as const;
  const activeFilter = [filter.path, filter.param && `${filter.param}=${filter.value}`, filter.ip && `IP ${mask(filter.ip)}`].filter(Boolean).join(" · ");

  // The same two switches, next to every heading whose figures they change.
  const eye = canSeeIps ? <EyeButton shown={showIps} label={showIps ? t.hideIps : t.showIps} /> : null;
  const bot = <RobotButton shown={showBots} label={showBots ? t.hideBots : t.showBots} />;
  const robotHead = (
    <div className="flex items-start justify-between gap-3">
      <h2 className="text-2xl font-bold">{t.robotLog}<InfoTip tip={tip("robots", t.robotLog)} /></h2>
      <span className="flex gap-2">{bot}{showBots && eye}</span>
    </div>
  );
  const robotLog = !showBots ? (
    <section className={`mt-8 ${card}`}>
      {robotHead}
      <p className="mt-3 text-muted">{t.robotsHidden}</p>
    </section>
  ) : (
    <section className={`mt-8 ${card}`}>
      {robotHead}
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

  const nav: [string, string, Glyph, boolean, boolean][] = [
    ["/dashboard/", linksText[locale].statsNav, "chart", !linksPage && !accessLog && !config && !profile, Boolean(context.role)],
    ["/dashboard/?view=links", linksText[locale].title, "link", linksPage && !profile, Boolean(context.role)],
  ];
  // Everything about the account and its administration hangs from the profile.
  const menu: [string, string, Glyph, boolean, boolean][] = [
    ["/dashboard/?view=profile", usersText[locale].profile, "person", profile, true],
    ["/dashboard/?view=config", workspace ? w.members : w.manage, "users", config, canManage],
    ["/dashboard/?view=access", t.accessLog, "clock", accessLog, canSeeLog],
  ];
  const entry = "flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left hover:bg-mist hover:text-brand aria-[current=page]:font-bold aria-[current=page]:text-brand";

  return (
    <main className="container-page py-6">
      <KeepSignedIn />
      <LocalZone current={zone} />
      {!accessLog && !config && !profile && <RememberPeriod value={new URLSearchParams(period).toString()} />}
      <header className="border-b border-navy/10">
        <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3 pb-3">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <h1 className="text-4xl font-extrabold">{t.title}</h1>
            {context.choices.length > 0 && (
              <WorkspaceSwitch label={w.switch} current={workspace?.id ?? ""}
                options={[...(context.general ? [["", w.general] as [string, string]] : []), ...context.choices.map((c): [string, string] => [c.id, c.name])]} />
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2 text-base">
            <LanguageButton locale={locale} />
            <Menu key={view ?? ""} label={usersText[locale].nav} current={profile || config || accessLog}
              trigger={<Icon name="avatar" className="size-6" />}>
              <p className="border-b border-navy/10 px-3 py-2 text-sm text-muted"><strong className="text-navy">{account.name || "admin"}</strong> · {context.role ? usersText[locale].roles[context.role] : w.only}</p>
              {menu.filter((item) => item[4]).map(([href, label, icon, current]) => (
                <a key={href} href={href} aria-current={current ? "page" : undefined} className={entry}><Icon name={icon} />{label}</a>
              ))}
              <LanguageChoice locale={locale} label={t.language} />
              <form action={logout} className="border-t border-navy/10"><button type="submit" className={`cursor-pointer ${entry}`}><Icon name="exit" />{t.signOut}</button></form>
            </Menu>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
          <nav className="flex flex-wrap gap-1 self-end text-base">
            {nav.filter((item) => item[4]).map(([href, label, icon, current]) => (
              <a key={href} href={href} aria-current={current ? "page" : undefined}
                className="-mb-px inline-flex items-center gap-1.5 border-b-2 border-transparent px-3 py-2 hover:text-brand aria-[current=page]:border-brand aria-[current=page]:font-bold">
                <Icon name={icon} />{label}
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-2 pb-1">
            <RobotButton shown={showBots} label={showBots ? t.hideBots : t.showBots} />
            {canSeeIps && <EyeButton shown={showIps} label={showIps ? t.hideIps : t.showIps} />}
          </div>
        </div>
      </header>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-x-6 gap-y-1 text-sm">
        <p className="text-muted">{t.note.replace("{zone}", zone.replaceAll("_", " "))} <OwnVisits t={t} /></p>
        {canDelete && (
          <div className="flex flex-wrap gap-4">
            {filter.path && (
              <form action={removeStatistics}>
                <input type="hidden" name="path" value={filter.path} />
                <DeleteButton recount label={t.removeFiltered.replace("{path}", filter.path)} question={t.confirmRemove.replace("{path}", filter.path)} />
              </form>
            )}
            {allowsGenerally(context, "purge") && (
              <form action={removeStatistics}>
                <input type="hidden" name="all" value="yes" />
                <DeleteButton recount label={t.removeAll} question={t.confirmRemoveAll} />
              </form>
            )}
          </div>
        )}
      </div>

      {!context.role && <p role="status" className="mt-4 font-bold">{w.none}</p>}
      {workspace && workspace.paths.length === 0 && !linksPage && !config && !profile && <p className="mt-4 text-muted">{w.noPages}</p>}
      {deleted && <p role="status" className="mt-4 font-bold">{t.deleted}</p>}

      {!linksPage && !accessLog && !config && !profile && (
      <div className="mt-4 flex flex-wrap items-end gap-x-8 gap-y-3 rounded-2xl border border-navy/10 bg-white p-3 text-base shadow-sm">
        <nav className="flex flex-wrap gap-2">
          <a href={liveHref} aria-current={!stats && !accessLog && !linksPage ? "page" : undefined}
            className="rounded-md border border-navy/20 bg-white px-3 py-2 font-semibold aria-[current=page]:bg-brand aria-[current=page]:text-white">
            {t.live}
          </a>
          {periodDays.map((r) => (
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
          <button type="submit" className="cursor-pointer rounded-md border-2 border-navy bg-navy px-4 py-2 text-white">{t.showRange}</button>
        </form>
          <form action="/dashboard/" method="get" className="flex grow flex-wrap items-end gap-2">
            {stats && hidden(period)}
            <label className="min-w-40 grow">{t.filterAddress}
              <input key={filter.path ?? ""} name="path" list="addresses" defaultValue={filter.path} placeholder="/prueba" className={field} />
            </label>
            <datalist id="addresses">{report.addresses.map((a) => <option key={a.path} value={a.path} />)}</datalist>
            <button type="submit" className="cursor-pointer rounded-md border-2 border-navy bg-navy px-4 py-2 text-white">{t.apply}</button>
          </form>
      </div>
      )}

      {profile ? (
        <ProfileView locale={locale} account={account} error={error} saved={Boolean(query.saved)} />
      ) : config ? (
        workspace ? <MembersView locale={locale} workspace={workspace} error={error} /> : (
          <>
            <WorkspacesView locale={locale} error={error} />
            <UsersView locale={locale} error={error} />
          </>
        )
      ) : linksPage ? (
        <LinksView zone={zone} eye={eye} bot={bot} showBots={showBots} period={chosen} context={context} locale={locale} params={query} showIps={showIps} canEdit={canEdit} />
      ) : accessLog ? (
        <section className={`mt-4 ${card}`}>
          <div className="flex items-start justify-between gap-3">
            <h2 className="text-2xl font-bold">{t.accessLog}</h2>
            {eye}
          </div>
          <p className="mt-1 text-base text-muted">{t.accessNote}</p>
          <div className="mt-3 flex flex-wrap items-end justify-between gap-3 text-base">
            <nav aria-label={t.result} className="flex flex-wrap gap-2">
              {["", ...outcomes].map((value) => (
                <a key={value} href={logHref(value)} aria-current={value === (result ?? "") ? "page" : undefined}
                  className="rounded-md border border-navy/20 bg-white px-3 py-2 aria-[current=page]:bg-navy aria-[current=page]:text-white">
                  {value ? t.outcomes[value] : t.allEvents}
                </a>
              ))}
            </nav>
            <form action="/dashboard/" method="get" className="flex items-end gap-2">
              <input type="hidden" name="view" value="access" />
              {result && <input type="hidden" name="result" value={result} />}
              <label>{usersText[locale].username}<input key={user ?? ""} name="user" defaultValue={user} maxLength={40} autoCapitalize="none" className={field} /></label>
              <button type="submit" className="cursor-pointer rounded-md border-2 border-navy bg-navy px-4 py-2 text-white">{t.apply}</button>
            </form>
          </div>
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
                    <td className="break-all tabular-nums">{mask(entry.ip)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {log.length === 0 && <p className="mt-2 text-muted">{t.empty}</p>}
        </section>
      ) : (
        <>
      {activeFilter && (
        <p className="mt-3 text-base">
          {t.showing} <strong>{activeFilter}</strong>{" "}
          <a href={stats ? link({}) : "/dashboard/?live=1"} className="ml-2 underline underline-offset-4">{t.clear}</a>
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
      <div className="mt-2 flex items-center justify-between gap-3 text-sm text-muted">
        <p className="flex flex-wrap items-center gap-1"><ValueIcon kind="robot" value="" />{t.withBotsNote} /<Icon name="total" className="size-3.5" />{t.totalNote}</p>
        {bot}
      </div>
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
            <thead><tr><th className="py-2">{t.address}</th><th className="text-right">{t.views}</th><th className="text-right">{t.visitors}</th><th className="text-right">{t.leads}</th>{canDelete && <th className="text-right">{t.actions}</th>}</tr></thead>
            <tbody>
              {report.addresses.map((a) => (
                <tr key={a.path} className="border-t border-navy/10 transition-colors hover:bg-mist">
                  <td className="py-2 pr-3 break-all"><span className="flex items-center gap-2"><ValueIcon kind="path" value={a.path} /><a href={link({ path: a.path })} className="hover:text-brand hover:underline">{a.path}</a></span></td>
                  <td className="text-right">{number(a.views)}</td>
                  <td className="text-right">{number(a.visitors)}</td>
                  <td className="text-right">{number(a.leads)}</td>
                  {canDelete && <td className="text-right">
                    <form action={removeStatistics}>
                      <input type="hidden" name="path" value={a.path} />
                      <DeleteButton recount label={t.remove} question={t.confirmRemove.replace("{path}", a.path)} />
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
          <RankingCard kind="ip" action={eye} title={t.ips} tip={tip("ips", t.ips)} data={report.ips} empty={t.empty} href={(label) => link({ ...filter, ip: label })} />
        ) : (
          <section className={card}>
            <div className="flex items-start justify-between gap-3">
              <h2 className="text-2xl font-bold">{t.ips}<InfoTip tip={tip("ips", t.ips)} /></h2>
              {eye}
            </div>
            <p className="mt-3 text-muted">{t.ipsHidden}</p>
          </section>
        )}
      </div>}

        </>
      ) : (
        <>
          <LivePanel action={eye} key={filterQuery.toString()} query={filterQuery.toString()} showIps={showIps} t={t} />
          {robotLog}
        </>
      )}
        </>
      )}
    </main>
  );
}
