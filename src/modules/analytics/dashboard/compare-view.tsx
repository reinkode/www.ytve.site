// Links or aliases side by side: pick up to four, see their figures and clicks per day.
import Form from "next/form";
import type { Locale } from "../config";
import type { compareLinks } from "../server/report";
import { Help } from "./help";

// Validated for colour-blind readers on white; the table carries the same figures.
const colors = ["#2a78d6", "#eb6834", "#1baf7a", "#4a3aa7"];
export const compareSlots = [1, 2, 3, 4].map((n) => `cmp${n}`);

const text = {
  en: { title: "Compare links and aliases", choose: "Choose up to four", none: "—", pick: "Item", show: "Compare", clear: "Clear", whole: "whole link", own: "only this name", clicks: "Clicks", visitors: "Unique visitors", ips: "Unique IPs", conversions: "Conversions", rate: "Conversion rate", source: "Top source", what: "Link or name", perDay: "Clicks per day", day: "Day", table: "See the days as a table", empty: "Choose at least two to compare them.", note: "Clicks made before aliases were told apart count under the link’s main name." },
  es: { title: "Comparar enlaces y alias", choose: "Elige hasta cuatro", none: "—", pick: "Elemento", show: "Comparar", clear: "Limpiar", whole: "enlace completo", own: "solo este nombre", clicks: "Clics", visitors: "Visitantes únicos", ips: "IP únicas", conversions: "Conversiones", rate: "Tasa de conversión", source: "Fuente principal", what: "Enlace o nombre", perDay: "Clics por día", day: "Día", table: "Ver los días en una tabla", empty: "Elige al menos dos para compararlos.", note: "Los clics anteriores a distinguir los alias cuentan en el nombre principal del enlace." },
};

export type Option = { value: string; label: string };
/** What can be compared: every link and, for those with aliases, each of its names. */
export function compareOptions(locale: Locale, links: { slug: string; names: string[] }[]): Option[] {
  const t = text[locale];
  return links.flatMap(({ slug, names }) => [
    { value: slug, label: names.length > 1 ? `/${slug} (${t.whole})` : `/${slug}` },
    ...(names.length > 1 ? names.map((name) => ({ value: `${slug}:${name}`, label: `/${slug} → /${name} (${t.own})` })) : []),
  ]);
}

type Data = Awaited<ReturnType<typeof compareLinks>>;

export function CompareView({ locale, options, picked, data, hidden, clear }: {
  locale: Locale; options: Option[]; /** Chosen values, in order. */ picked: string[]; data?: Data; /** The rest of the address, kept on submitting. */ hidden: Record<string, string>; clear: string;
}) {
  const t = text[locale];
  const labels = picked.map((value) => options.find((option) => option.value === value)?.label ?? value);
  const max = Math.max(1, ...(data?.results.flatMap((result) => result.daily) ?? []));
  const days = data?.dates.length ?? 0;
  const x = (i: number) => (days > 1 ? 40 + (i / (days - 1)) * 550 : 315);
  const y = (value: number) => 170 - (value / max) * 150;
  const key = (index: number) => <span aria-hidden="true" className="mr-2 inline-block size-3 shrink-0 rounded-sm" style={{ background: colors[index] }} />;

  return (
    <section id="compare" className="mt-6 rounded-2xl border border-navy/10 bg-white p-5 shadow-sm">
      {/* Closed until something is being compared. */}
      <details key={picked.length > 0 ? "open" : "closed"} open={picked.length > 0}>
      <summary className="cursor-pointer text-2xl font-bold">{t.title}</summary>
      <div className="mt-2 flex items-center gap-2 text-base text-muted">{t.choose}<Help topic="compare" locale={locale} /></div>
      <Form key={picked.join()} action="/dashboard/" className="mt-3 flex flex-wrap items-end gap-2 text-base">
        {Object.entries(hidden).map(([name, value]) => <input key={name} type="hidden" name={name} value={value} />)}
        {compareSlots.map((slot, index) => (
          <label key={slot} className="block min-w-48 grow">{t.pick} {index + 1}
            <select name={slot} defaultValue={picked[index] ?? ""} className="mt-1 w-full rounded-md border-2 border-navy/20 bg-white px-3 py-2">
              <option value="">{t.none}</option>
              {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
          </label>
        ))}
        <button type="submit" className="cursor-pointer rounded-md border-2 border-navy bg-navy px-4 py-2 text-white">{t.show}</button>
        {picked.length > 0 && <a href={clear} className="py-2 underline underline-offset-4">{t.clear}</a>}
      </Form>
      {!data ? <p className="mt-3 text-muted">{t.empty}</p> : (
        <>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[40rem] text-left text-base tabular-nums">
              <thead><tr>{[t.what, t.clicks, t.visitors, t.ips, t.conversions, t.rate, t.source].map((c) => <th key={c} className="py-2 pr-3">{c}</th>)}</tr></thead>
              <tbody>
                {data.results.map((result, index) => (
                  <tr key={picked[index]} className="border-t border-navy/10">
                    <th scope="row" className="py-2 pr-3 font-semibold break-all">{key(index)}{labels[index]}</th>
                    <td className="pr-3">{result.clicks}</td><td className="pr-3">{result.visitors}</td><td className="pr-3">{result.ips}</td><td className="pr-3">{result.conversions}</td>
                    <td className="pr-3">{result.visitors ? ((result.converted / result.visitors) * 100).toFixed(1) : "0.0"}%</td>
                    <td className="pr-3">{result.source || t.none}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <h3 className="mt-5 text-xl font-bold">{t.perDay}</h3>
          <ul className="mt-1 flex flex-wrap gap-x-5 gap-y-1 text-sm">{labels.map((label, index) => <li key={picked[index]} className="flex items-center">{key(index)}{label}</li>)}</ul>
          <svg viewBox="0 0 600 195" role="img" aria-label={t.perDay} className="mt-2 h-auto w-full">
            {[0, max].map((value) => (
              <g key={value}>
                <line x1="40" x2="590" y1={y(value)} y2={y(value)} stroke="currentColor" strokeOpacity="0.15" />
                <text x="32" y={y(value) + 4} textAnchor="end" fontSize="11" fill="currentColor" fillOpacity="0.6">{value}</text>
              </g>
            ))}
            {data.results.map((result, index) => (
              <g key={picked[index]}>
                <polyline points={result.daily.map((value, i) => `${x(i)},${y(value)}`).join(" ")} fill="none" stroke={colors[index]} strokeWidth="2" strokeLinejoin="round" />
                {result.daily.map((value, i) => (days <= 62 || value > 0) && (
                  <circle key={data.dates[i]} cx={x(i)} cy={y(value)} r="4" fill={colors[index]} stroke="#fff" strokeWidth="1.5">
                    <title>{`${labels[index]} · ${data.dates[i]}: ${value}`}</title>
                  </circle>
                ))}
              </g>
            ))}
            <text x="40" y="190" fontSize="11" fill="currentColor" fillOpacity="0.6">{data.dates[0]}</text>
            {days > 1 && <text x="590" y="190" textAnchor="end" fontSize="11" fill="currentColor" fillOpacity="0.6">{data.dates[days - 1]}</text>}
          </svg>
          <details className="mt-2 text-base">
            <summary className="cursor-pointer underline underline-offset-4">{t.table}</summary>
            <div className="max-h-80 overflow-auto">
              <table className="mt-2 w-full text-left tabular-nums">
                <thead><tr><th>{t.day}</th>{labels.map((label, index) => <th key={picked[index]} className="pr-3">{label}</th>)}</tr></thead>
                <tbody>{data.dates.map((day, i) => <tr key={day} className="border-t border-navy/10"><td>{day}</td>{data.results.map((result, index) => <td key={picked[index]}>{result.daily[i]}</td>)}</tr>)}</tbody>
              </table>
            </div>
          </details>
        </>
      )}
      <p className="mt-3 text-sm text-muted">{t.note}</p>
      </details>
    </section>
  );
}
