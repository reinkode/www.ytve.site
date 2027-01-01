"use client";

import { useState } from "react";
import { siteHost } from "../config";
import type { Locale } from "../config";
import { LocalTime } from "./controls";
import { Icon, ValueIcon } from "./icons";
import { linksText } from "./links-text";
import { Hint } from "./links-ui";
import { Help } from "./help";

export type StreamRow = { domain: string; slug: string; name: string; at: string; robot: string; country: string; flag: string; referrer: string; utm: string; browser: string; device: string; ip: string };
export type ConversionRow = { slug: string; at: string; type: string; country: string; flag: string; utm: string; goal: string; value: string };

const card = "relative mt-4 rounded-2xl border border-navy/10 bg-white p-5 shadow-sm";
const control = "rounded-md border-2 border-navy/20 bg-white px-3 py-2 text-base";

const Country = ({ country, flag }: { country: string; flag: string }) => (
  <span className="inline-flex items-center gap-2">
    {/* eslint-disable-next-line @next/next/no-img-element */}
    {flag && <img src={flag} alt="" width={18} height={12} />}
    {country || "—"}
  </span>
);

/** Spreadsheet programs run cells that start like a formula, and these values come from visitors. */
const cell = (value: string) => `"${(/^[=+\-@\t\r]/.test(value) ? `'${value}` : value).replaceAll('"', '""')}"`;

export function ClickStream({ locale, rows, showIps, showBots, actions }: { locale: Locale; rows: StreamRow[]; showIps: boolean; showBots: boolean; actions: React.ReactNode }) {
  const t = linksText[locale];
  const [who, setWho] = useState("all");
  const [search, setSearch] = useState("");
  const [limit, setLimit] = useState(25);
  const [open, setOpen] = useState(false);
  // What the list holds under the current switches; the report sends the newest 500 at most.
  const total = rows.filter((r) => showBots || !r.robot).length;
  const needle = search.trim().toLowerCase();
  const shown = rows.filter((r) => (showBots || !r.robot) && (who === "all" || (who === "bot") === Boolean(r.robot))
    && (!needle || `${r.name} ${r.country} ${r.referrer} ${r.utm} ${r.browser} ${r.device} ${r.robot} ${r.ip}`.toLowerCase().includes(needle)));
  const columns = [t.link, t.when, t.visitor, t.country, t.referrer, "utm_source", t.browser, t.device, ...(showIps ? ["IP"] : [])];

  const download = () => {
    const lines = [columns, ...shown.map((r) => [`${r.domain || siteHost}/${r.name}`, new Date(r.at).toLocaleString(), r.robot || t.human, r.country, r.referrer, r.utm, r.browser, r.device, ...(showIps ? [r.ip] : [])])];
    const url = URL.createObjectURL(new Blob(["\ufeff" + lines.map((line) => line.map(cell).join(",")).join("\r\n")], { type: "text/csv" }));
    Object.assign(document.createElement("a"), { href: url, download: "clicks.csv" }).click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className={card}>
      <div className="flex items-start justify-between gap-3">
        <h3 className="flex items-center text-2xl font-bold">
          <button type="button" aria-expanded={open} aria-controls="click-stream" onClick={() => setOpen(!open)} className="flex cursor-pointer items-center gap-2 text-left hover:text-brand">
            <span className={`inline-flex transition-transform duration-200 motion-reduce:transition-none ${open ? "rotate-90" : ""}`}><Icon name="chevron" className="size-5" /></span>
            {t.stream} ({total}{rows.length >= 500 ? "+" : ""})
          </button>
          <Help topic="clickStream" locale={locale} />
        </h3>
        {actions}
      </div>
      {open && <div id="click-stream" className="rise">
      <div className="mt-2 flex flex-wrap gap-2">
        {showBots && <select className={control} value={who} onChange={(event) => setWho(event.target.value)} aria-label={t.visitor} title={t.help.who}>
          <option value="all">{t.everyone}</option>
          <option value="human">{t.human}</option>
          <option value="bot">{t.bots}</option>
        </select>}
        <input type="search" className={control} value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t.search} aria-label={t.search} />
        <button type="button" className={`${control} cursor-pointer hover:border-brand`} title={t.help.csv} onClick={download}>⬇ CSV</button>
      </div>
      {shown.length === 0 ? (
        <p className="mt-3 text-muted">{t.empty}</p>
      ) : (
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[52rem] text-left text-sm">
            <thead><tr>{columns.map((c) => <th key={c} className="py-2 pr-3">{c}</th>)}</tr></thead>
            <tbody>
              {shown.slice(0, limit).map((r, index) => (
                <tr key={`${r.at}-${index}`} className="border-t border-navy/10">
                  <td className="py-2 pr-3 font-semibold">{(r.domain || siteHost).replace(/^www\./, "")}/{r.name}</td>
                  <td className="pr-3 whitespace-nowrap"><LocalTime value={r.at} /></td>
                  <td className="pr-3">{r.robot ? <span className="font-semibold text-[#b45309]"><ValueIcon kind="robot" value={r.robot} />Bot · {r.robot}</span> : t.human}</td>
                  <td className="pr-3"><Country country={r.country} flag={r.flag} /></td>
                  <td className="pr-3">{r.referrer ? <><ValueIcon kind="source" value={r.referrer} />{r.referrer}</> : "—"}</td>
                  <td className="pr-3">{r.utm || "—"}</td>
                  <td className="pr-3">{r.browser ? <><ValueIcon kind="browser" value={r.browser} />{r.browser}</> : "—"}</td>
                  <td className="pr-3">{r.device ? <><ValueIcon kind="device" value={r.device} />{r.device}</> : "—"}</td>
                  {showIps && <td className="pr-3">{r.ip}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {shown.length > limit && <button type="button" className="mt-3 cursor-pointer underline underline-offset-4" onClick={() => setLimit(limit + 50)}>{t.more} ({shown.length - limit})</button>}
      </div>}
    </section>
  );
}

export function Conversions({ locale, rows, visitors, converted }: { locale: Locale; rows: ConversionRow[]; visitors: number; converted: number }) {
  const t = linksText[locale];
  const names = t.goals as Record<string, string>;
  // Money reported by other websites, added up by currency.
  const totals = new Map<string, number>();
  for (const row of rows) {
    const [amount, currency = ""] = row.value.split(" ");
    if (amount) totals.set(currency, (totals.get(currency) ?? 0) + Number(amount));
  }
  return (
    <section className={card}>
      <h3 className="text-2xl font-bold">{t.conversions}<Help topic="conversions" locale={locale} /></h3>
      <p className="mt-2 text-base text-muted">{t.conversionIntro}</p>
      <div className="relative mt-3 flex flex-wrap gap-3">
        {Object.entries(names).map(([type, name]) => (
          <p key={type} className="rise rounded-xl bg-mist px-4 py-2"><span className="block text-2xl font-semibold">{rows.filter((r) => r.type === type).length}</span>{name}</p>
        ))}
        {[...totals].map(([currency, total]) => (
          <p key={currency} className="rise rounded-xl bg-mist px-4 py-2"><span className="block text-2xl font-semibold">{total.toLocaleString("en", { maximumFractionDigits: 2 })} {currency}</span>{t.earned}</p>
        ))}
        <p className="rise rounded-xl bg-mist px-4 py-2">
          <span className="block text-2xl font-semibold">{visitors ? ((converted / visitors) * 100).toFixed(1) : "0.0"}%</span>{t.rate}<Hint text={t.help.rate} />
        </p>
      </div>
      <details className="mt-3">
        <summary className="cursor-pointer underline underline-offset-4">{t.how}</summary>
        {t.steps.map(([title, body]) => (
          <p key={title} className="mt-2 text-base"><strong>{title}</strong> {body}</p>
        ))}
      </details>
      {rows.length === 0 ? (
        <p className="mt-3 text-muted">{t.noConversions}</p>
      ) : (
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[36rem] text-left text-sm">
            <thead><tr>{[t.link, t.conversion, t.when, t.country, "utm_source"].map((c) => <th key={c} className="py-2 pr-3">{c}</th>)}</tr></thead>
            <tbody>
              {rows.slice(0, 50).map((r, index) => (
                <tr key={`${r.at}-${index}`} className="border-t border-navy/10">
                  <td className="py-2 pr-3 font-semibold">/{r.slug}</td>
                  <td className="pr-3">{r.type === "external" ? `${r.goal}${r.value && ` · ${r.value}`} (${names.external})` : names[r.type]}</td>
                  <td className="pr-3 whitespace-nowrap"><LocalTime value={r.at} /></td>
                  <td className="pr-3"><Country country={r.country} flag={r.flag} /></td>
                  <td className="pr-3">{r.utm || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
