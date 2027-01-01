// The domains section: the list, and a window for each domain with its steps and its check.
import { siteHost, siteUrl, type Locale } from "../config";
import { siteAddresses } from "../server/domain-dns";
import { listDomains } from "../server/domains";
import { canAlias, isAlias } from "../server/hostinger";
import { listShortlinks } from "../server/shortlinks";
import { domainParts } from "../shared/domain-parts";
import { ActivateDomain, AddDomain, ConnectionCheck, RemoveDomain } from "./domains";
import { domainsText } from "./domains-text";
import { CopyButton } from "./qr";
import { Help } from "./help";

const card = "mt-4 rounded-2xl border border-navy/10 bg-white p-5 shadow-sm";

export async function DomainsView({ locale, selected, error, removed, records }: { locale: Locale; selected?: string; error?: string; /** The domain just removed, and the DNS records deleted with it. */ removed?: string; records?: string }) {
  const t = domainsText[locale];
  const domains = await listDomains();
  const links = await listShortlinks();
  const site = siteHost.replace(/^www\./, "");
  const fill = (value: string, name = "") => {
    const { root, sub } = domainParts(name);
    return value.replaceAll("{site}", site).replaceAll("{url}", siteUrl).replaceAll("{domain}", name).replaceAll("{root}", root).replaceAll("{sub}", sub);
  };
  const list = (steps: string[], name = "") => <ul className="mt-2 list-disc pl-5">{steps.map((step) => <li key={step} className="mt-1 break-words">{fill(step, name)}</li>)}</ul>;
  const name = domains.find((domain) => domain === selected);

  if (name) {
    const { ip } = await siteAddresses().catch(() => ({ ip: [] as string[] }));
    const address = ip[0] ?? "";
    const { root, sub } = domainParts(name);
    const parking = !sub ? t.park.steps : root === site ? t.parkOwn : t.parkSub;
    const dns = sub ? t.dnsSub : t.dns;
    // A subdomain of the website itself is made by hand: it is not an alias.
    const automatic = canAlias() && !(sub && root === site);
    const added = automatic && (await isAlias(name).catch(() => false));
    const step = (n: number, title: string, children: React.ReactNode) => (
      <section className={card}>
        <h3 className="flex items-center gap-3 text-2xl font-bold">
          <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-navy text-lg text-white">{n}</span>{title}
        </h3>
        <div className="mt-2">{children}</div>
      </section>
    );
    return (
      <section className="text-base">
        <a href="/dashboard/?view=domains" className="mt-4 inline-block underline underline-offset-4 hover:text-brand">← {t.back}</a>
        <h2 className="mt-2 break-all text-3xl font-bold">{name}<Help topic="domainSteps" locale={locale} /></h2>
        {!automatic && step(1, t.park.title, <>
          <ol className="list-decimal pl-5">{parking.map((s) => <li key={s} className="mt-1">{fill(s, name)}</li>)}</ol>
          {!canAlias() && <p className="mt-2 text-sm text-muted">{t.activate.off}</p>}
        </>)}
        {step(automatic ? 1 : 2, t.dns.title, <>
          <p>{fill(dns.remove, name)}</p>
          <p className="mt-2">{dns.create}</p>
          <div className="mt-2 overflow-x-auto">
            <table className="w-full min-w-[22rem] text-left">
              <thead><tr>{t.dns.columns.map((column) => <th key={column} className="py-1 pr-3">{column}</th>)}</tr></thead>
              <tbody>
                {(sub ? [sub] : ["@", "www"]).map((host) => (
                  <tr key={host} className="border-t border-navy/10">
                    <td className="py-2 pr-3 font-semibold">A</td>
                    <td className="pr-3 font-semibold">{host}</td>
                    <td className="pr-3">{address ? <span className="flex flex-wrap items-center gap-2"><code className="rounded bg-mist px-2">{address}</code><CopyButton value={address} label={t.copy} done={t.copied} /></span> : t.dns.unknown}</td>
                    <td className="pr-3 font-semibold">300</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-sm"><strong>{t.dns.ttlTitle}.</strong> {t.dns.ttlWhy}</p>
          <p className="mt-2 text-sm text-muted">{automatic ? t.dns.hintAuto : t.dns.hint}</p>
          <details className="mt-3">
            <summary className="cursor-pointer font-semibold">{t.special}</summary>
            {t.notes.map(([title, steps]) => <div key={title} className="mt-2"><p className="font-semibold">{title}</p>{list(steps, name)}</div>)}
          </details>
        </>)}
        {automatic && step(2, t.activate.title, <ActivateDomain locale={locale} name={name} added={added} />)}
        {step(3, t.check.title, <ConnectionCheck locale={locale} name={name} sub={sub} />)}
      </section>
    );
  }

  return (
    <section className="text-base" aria-labelledby="domains-title">
      <h2 id="domains-title" className="mt-4 text-3xl font-bold">{t.title}<Help topic="domains" locale={locale} /></h2>
      <p className="mt-1 text-muted">{fill(t.intro)}</p>
      {error === "domain" && <p role="alert" className="mt-2 text-brand">{t.invalid}</p>}
      {removed && (
        <p role="status" className="mt-3 rounded-xl bg-mist px-4 py-3 break-words">
          {(records ? t.removed.withDns : t.removed.byHand).replace("{name}", () => removed).replace("{records}", () => records ?? "").replace("{record}", () => domainParts(removed).sub || "@, www")}
        </p>
      )}
      <div className="mt-4"><AddDomain locale={locale} /></div>
      {domains.length === 0 && <p className="mt-4 text-muted">{t.empty}</p>}
      {domains.map((domain) => (
        <article key={domain} className={`flex flex-wrap items-center justify-between gap-3 ${card}`}>
          <div>
            <h3 className="break-all text-2xl font-bold">{domain}</h3>
            <p className="text-sm text-muted">{t.uses.replace("{count}", String(links.filter((link) => link.domain === domain).length))}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <a className="btn btn-brand" href={`/dashboard/?view=domains&domain=${encodeURIComponent(domain)}`}>{t.open}</a>
            <RemoveDomain locale={locale} name={domain} automatic={canAlias()} />
          </div>
        </article>
      ))}
      <details className={card}>
        <summary className="cursor-pointer font-semibold">{t.keepSite.title}</summary>
        <div className="mt-2"><Help topic="keepSite" locale={locale} /></div>
        {list(t.keepSite.steps)}
      </details>
    </section>
  );
}
