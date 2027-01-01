import Link from "next/link";
import Form from "next/form";
import { isPasswordConfigured } from "../server/auth";
import { allows, allowsGenerally, contextLinks, currentContext } from "../server/context";
import { cookies, headers } from "next/headers";
import { listAccess, outcomes, recordAccess } from "../server/access";
import { normalizePath } from "../server/address";
import { isDatabaseConfigured } from "../server/db";
import { dayIn, validZone, ZONE_COOKIE } from "../shared/time";
import { PERIOD_COOKIE, periodDays, periodOf } from "../shared/period";
import { allDays, getReport, lastDays, type Filter } from "../server/report";
import { sections } from "../sections";
import { requestDomain } from "../server/domains";
import { siteUrl } from "../config";
import { redirect } from "next/navigation";
import { login, logout, removeStatistics } from "./actions";
import { DeleteButton, EyeButton, KeepSignedIn, LanguageButton, LanguageChoice, LinksSwitch, LocalTime, LocalZone, Menu, OwnVisits, RememberPeriod, RobotButton, WorkspaceSwitch } from "./controls";
import { LivePanel } from "./live";
import { Icon, type Glyph } from "./icons";
import { locate } from "../server/geo";
import { ReportView, RobotLog } from "./report-view";
import { linksText } from "./links-text";
import { LinksView } from "./links-view";
import { DomainsView } from "./domains-view";
import { domainsText } from "./domains-text";
import { getLocale } from "./locale";
import { text } from "./text";
import { ProfileView } from "./profile-view";
import { usersText } from "./users-text";
import { UsersView } from "./users-view";
import { workspacesText } from "./workspaces-text";
import { MembersView, WorkspacesView } from "./workspaces-view";
import { Help } from "./help";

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

  // Added domains serve short links only.
  if (await requestDomain(await headers())) redirect(`${siteUrl}/dashboard/`);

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
  // A section added by another module; it belongs to the whole website, not to a workspace.
  const extra = !workspace && !profile ? sections.find((section) => section.view === view) : undefined;
  // Domains serve the whole website's links.
  const canDomains = !workspace && allowsGenerally(context, "edit");
  const domainsPage = view === "domains" && canDomains && !profile;
  // The statistics screens: nothing else is being looked at.
  const onStats = !linksPage && !accessLog && !config && !profile && !extra && !domainsPage;
  const stats = onStats && !chosen.live;
  const range = custom ?? (chosen.all ? await allDays(today, local) : lastDays(days, today));
  const filter: Filter = {
    path: rawPath ? normalizePath(rawPath) : undefined,
    param: param && value ? param : undefined,
    value: param && value ? value : undefined,
    ip: (canSeeIps && ip) || undefined,
  };
  const showIps = canSeeIps && (await cookies()).get("show_ip")?.value === "1";
  const showBots = (await cookies()).get("show_bots")?.value === "1";
  const mask = (value: string) => (!value ? "–" : showIps ? value : "••••••");
  // Short links are left out of the general statistics unless asked for.
  const withLinks = (await cookies()).get("with_links")?.value === "1";
  const slugs = (await contextLinks(context)).map((l) => l.slug);
  const report = await getReport(range, local, filter, workspace?.paths, { site: true, include: withLinks ? slugs : [], links: slugs }).catch((e) => {
    console.error("Dashboard error:", e instanceof Error ? e.message : e);
    return null;
  });
  if (!report) return <main className="container-page py-16"><p role="alert">{t.databaseError}</p></main>;
  const locations = await locate(locale, report.hits);
  const link = (next: Filter, when = period) => {
    const query = new URLSearchParams(when);
    for (const [key, val] of Object.entries(next)) if (val) query.set(key, val);
    return `/dashboard/?${query}`;
  };
  const filterQuery = new URLSearchParams(Object.entries(filter).filter((entry): entry is [string, string] => Boolean(entry[1])));
  const hidden = (values: Record<string, string>) => Object.entries(values).map(([name, val]) => <input key={name} type="hidden" name={name} value={val} />);
  const liveHref = `/dashboard/?${new URLSearchParams([["live", "1"], ...filterQuery])}`;
  const activeFilter = [filter.path, filter.param && `${filter.param}=${filter.value}`, filter.ip && `IP ${mask(filter.ip)}`].filter(Boolean).join(" · ");

  // The same two switches, next to every heading whose figures they change.
  const eye = canSeeIps ? <EyeButton shown={showIps} label={showIps ? t.hideIps : t.showIps} /> : null;
  const bot = <RobotButton shown={showBots} label={showBots ? t.hideBots : t.showBots} />;
  const nav: [string, string, Glyph, boolean, boolean][] = [
    ["/dashboard/", linksText[locale].statsNav, "chart", onStats, Boolean(context.role)],
    ["/dashboard/?view=links", linksText[locale].title, "link", linksPage && !profile, Boolean(context.role)],
    ["/dashboard/?view=domains", domainsText[locale].title, "globe", domainsPage, canDomains],
    ...sections.map((s): [string, string, Glyph, boolean, boolean] => [`/dashboard/?view=${s.view}`, s.label[locale], s.icon, extra === s, Boolean(context.role) && !workspace]),
  ];
  // Everything about the account and its administration hangs from the profile.
  const menu: [string, string, Glyph, boolean, boolean][] = [
    ["/dashboard/?view=profile", usersText[locale].profile, "person", profile, true],
    ["/dashboard/?view=config", workspace ? w.members : w.manage, "users", config, canManage],
    ["/dashboard/?view=access", t.accessLog, "clock", accessLog, canSeeLog],
  ];
  const entry = "flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left hover:bg-mist hover:text-brand aria-[current=page]:font-bold aria-[current=page]:text-brand";

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6">
      <KeepSignedIn />
      <LocalZone current={zone} />
      {!accessLog && !config && !profile && !extra && !domainsPage && <RememberPeriod value={new URLSearchParams(period).toString()} />}
      <header className="border-b border-navy/10">
        <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3 pb-3">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <h1 className="text-4xl font-extrabold">{t.title}{(onStats || linksPage || config) && <Help locale={locale} topic={linksPage ? "links" : config ? "settings" : "stats"} />}</h1>
            {context.choices.length > 0 && (
              <WorkspaceSwitch label={w.switch} current={workspace?.id ?? ""}
                options={[...(context.general ? [["", w.general] as [string, string]] : []), ...context.choices.map((c): [string, string] => [c.id, c.name])]} />
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2 text-base">
            {onStats && <LinksSwitch on={withLinks} label={`${t.addLinks}. ${t.addLinksHint}`} />}
            <RobotButton shown={showBots} label={showBots ? t.hideBots : t.showBots} />
            {canSeeIps && <EyeButton shown={showIps} label={showIps ? t.hideIps : t.showIps} />}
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
      </header>

      <div className="md:grid md:grid-cols-[12rem_minmax(0,1fr)] md:items-start md:gap-6">
      <nav aria-label={t.title} className="mt-4 flex flex-wrap gap-1 text-base md:sticky md:top-4 md:flex-col">
        {nav.filter((item) => item[4]).map(([href, label, icon, current]) => (
          <a key={href} href={href} aria-current={current ? "page" : undefined}
            className="inline-flex items-center gap-2 rounded-lg px-3 py-2 hover:bg-white hover:text-brand aria-[current=page]:bg-navy aria-[current=page]:font-bold aria-[current=page]:text-white">
            <Icon name={icon} />{label}
          </a>
        ))}
      </nav>
      <div className="min-w-0">

      <div className="mt-2 flex flex-wrap items-center justify-between gap-x-6 gap-y-1 text-sm">
        <p className="text-muted">{t.note.replace("{zone}", zone.replaceAll("_", " "))} <OwnVisits t={t} /><Help topic="visits" locale={locale} /></p>
        {canDelete && !accessLog && !config && !profile && !extra && !domainsPage && (
          <div className="flex flex-wrap gap-4">
            {filter.path && (
              <form action={removeStatistics}>
                <input type="hidden" name="path" value={filter.path} />
                <DeleteButton locale={locale} recount label={t.removeFiltered.replace("{path}", filter.path)} question={t.confirmRemove.replace("{path}", filter.path)} />
              </form>
            )}
            {allowsGenerally(context, "purge") && (
              <form action={removeStatistics}>
                {/* Only what is being looked at is deleted; the question says which. */}
                <input type="hidden" name="all" value={linksPage ? "links" : withLinks ? "all" : "site"} />
                <DeleteButton locale={locale} recount label={linksPage ? t.removeLinks : t.removeAll} question={linksPage ? t.confirmRemoveLinks : withLinks ? t.confirmRemoveAll : t.confirmRemoveSite} />
              </form>
            )}
          </div>
        )}
      </div>

      {!context.role && <p role="status" className="mt-4 font-bold">{w.none}</p>}
      {workspace && workspace.paths.length === 0 && !linksPage && !config && !profile && <p className="mt-4 text-muted">{w.noPages}</p>}
      {deleted && <p role="status" className="mt-4 font-bold">{t.deleted}</p>}

      {onStats && (
      <div className="mt-4 flex flex-wrap items-end gap-x-8 gap-y-3 rounded-2xl border border-navy/10 bg-white p-3 text-base shadow-sm">
        <nav className="flex flex-wrap gap-2">
          <Link prefetch={false} href={liveHref} aria-current={!stats && !accessLog && !linksPage ? "page" : undefined}
            className="rounded-md border border-navy/20 bg-white px-3 py-2 font-semibold aria-[current=page]:bg-brand aria-[current=page]:text-white">
            {t.live}
          </Link>
          {periodDays.map((r) => (
            <Link prefetch={false} key={r} href={link(filter, { days: String(r) })} aria-current={stats && !custom && r === days ? "page" : undefined}
              className="rounded-md border border-navy/20 bg-white px-3 py-2 aria-[current=page]:bg-navy aria-[current=page]:text-white">
              {t.range.replace("{days}", String(r))}
            </Link>
          ))}
          <Link prefetch={false} href={link(filter, { days: "all" })} aria-current={stats && chosen.all ? "page" : undefined}
            className="rounded-md border border-navy/20 bg-white px-3 py-2 aria-[current=page]:bg-navy aria-[current=page]:text-white">
            {t.all}
          </Link>
          <Help topic="period" locale={locale} />
        </nav>
        <Form key={`${range.from}-${range.to}`} action="/dashboard/" className="flex flex-wrap items-end gap-2">
          {hidden(Object.fromEntries(filterQuery))}
          <label>{t.from}<input type="date" name="from" required max={today} defaultValue={range.from} className={field} /></label>
          <label>{t.to}<input type="date" name="to" required max={today} defaultValue={range.to} className={field} /></label>
          <button type="submit" className="cursor-pointer rounded-md border-2 border-navy bg-navy px-4 py-2 text-white">{t.showRange}</button>
        </Form>
          <form action="/dashboard/" method="get" className="flex grow flex-wrap items-end gap-2">
            {stats && hidden(period)}
            <label className="min-w-40 grow">{t.filterAddress}
              <input key={filter.path ?? ""} name="path" list="addresses" defaultValue={filter.path} placeholder="/prueba" className={field} />
            </label>
            <Help topic="filter" locale={locale} />
            <datalist id="addresses">{report.addresses.map((a) => <option key={a.path} value={a.path} />)}</datalist>
            <button type="submit" className="cursor-pointer rounded-md border-2 border-navy bg-navy px-4 py-2 text-white">{t.apply}</button>
          </form>
      </div>
      )}

      {profile ? (
        <ProfileView locale={locale} account={account} error={error} saved={Boolean(query.saved)} />
      ) : extra ? (
        <extra.View locale={locale} canEdit={canEdit} stats={{ canPurge: allowsGenerally(context, "purge"), zone, period: chosen, query, showIps, canSeeIps, showBots, eye, bot }} />
      ) : config ? (
        workspace ? <MembersView locale={locale} workspace={workspace} error={error} /> : (
          <>
            <WorkspacesView locale={locale} error={error} />
            <UsersView locale={locale} error={error} />
          </>
        )
      ) : domainsPage ? (
        <DomainsView locale={locale} selected={query.domain} error={error} removed={query.removed} records={query.records} />
      ) : linksPage ? (
        <LinksView zone={zone} eye={eye} bot={bot} showBots={showBots} period={chosen} context={context} locale={locale} params={query} showIps={showIps} canSeeIps={canSeeIps} canEdit={canEdit} />
      ) : accessLog ? (
        <section className={`mt-4 ${card}`}>
          <div className="flex items-start justify-between gap-3">
            <h2 className="text-2xl font-bold">{t.accessLog}<Help topic="accessLog" locale={locale} /></h2>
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
        <ReportView locale={locale} report={report} locations={locations} showIps={showIps} showBots={showBots} eye={eye} bot={bot} filter={filter}
          href={link} canDelete={canDelete} note={withLinks ? t.linksCounted : undefined} />
      ) : (
        <>
          <LivePanel action={eye} key={filterQuery.toString()} query={filterQuery.toString()} showIps={showIps} t={t} help={<Help topic="live" locale={locale} />} />
          <RobotLog locale={locale} report={report} showIps={showIps} showBots={showBots} eye={eye} bot={bot} />
        </>
      )}
        </>
      )}
      </div>
      </div>
    </main>
  );
}
