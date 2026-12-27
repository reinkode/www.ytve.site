import type { Ranking } from "../server/report";
import { Icon, ValueIcon, type Glyph, type Kind } from "./icons";
import { CountUp } from "./visuals";

export type Tip = { title: string; rows: [string, string][] };

/** Explains a figure on hover, focus or tap. Its card must be positioned (relative). */
export function InfoTip({ tip }: { tip: Tip }) {
  return (
    <span tabIndex={0} aria-label={tip.title} className="group ml-2 inline-flex size-5 cursor-help items-center justify-center rounded-full border border-muted align-middle font-sans text-xs font-bold normal-case text-muted">
      i
      <span role="tooltip" className="pointer-events-none absolute inset-x-2 top-14 z-20 hidden rounded-md bg-navy p-3 text-left text-sm font-normal text-white shadow-lg group-hover:block group-focus:block">
        {tip.rows.map(([name, value]) => (
          <span key={name} className="mt-1 block first:mt-0"><strong>{name}:</strong> {value}</span>
        ))}
      </span>
    </span>
  );
}

export function Stat({ label, value, tip, icon, suffix = "", previous, previousLabel, bots, withBots, withBotsLabel }: {
  label: string; value: number | string; tip: Tip; icon: Glyph; suffix?: string; previous?: number; previousLabel?: string; bots?: number | string; withBots?: number | string; withBotsLabel?: string;
}) {
  // A change is only meaningful against a previous period that had something.
  const change = typeof value === "number" && previous ? Math.round(((value - previous) / previous) * 100) : null;
  return (
    <div className="rise relative rounded-2xl border border-navy/10 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <span className="inline-flex rounded-xl bg-brand/10 p-2 text-brand"><Icon name={icon} className="size-5" /></span>
      <p className="mt-2 text-base leading-tight text-muted">{label}<InfoTip tip={tip} /></p>
      <div className="mt-1 flex flex-wrap items-baseline gap-x-2">
        <p className="text-3xl font-semibold">{typeof value === "number" ? <CountUp value={value} /> : value}{suffix}</p>
        {withBots !== undefined && <p className="flex items-center gap-1 text-sm text-muted" title={withBotsLabel}>
          <Icon name="robot" className="size-3.5" />
          <span className="sr-only">{withBotsLabel}: </span>
          {typeof bots === "number" ? bots.toLocaleString("en") : bots} / {typeof withBots === "number" ? withBots.toLocaleString("en") : withBots}
          <Icon name="total" className="size-3.5" />
        </p>}
      </div>
      {change !== null && (
        <p className={`mt-1 text-sm font-semibold ${change > 0 ? "text-[#006300]" : change < 0 ? "text-brand" : "text-muted"}`}>
          {change > 0 ? "▲ +" : change < 0 ? "▼ " : "= "}{change}% <span className="font-normal text-muted">{previousLabel}</span>
        </p>
      )}
    </div>
  );
}

export function RankingCard({ title, data, empty, href, tip, kind, titleKind, action }: {
  title: string; data: Ranking; empty: string; href?: (label: string) => string; tip: Tip; kind?: Kind; titleKind?: string; action?: React.ReactNode;
}) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const total = data.reduce((sum, d) => sum + d.value, 0);
  // Percentages only when the list is complete, so they add up to 100%.
  const complete = data.length < 8;
  return (
    <section className="rise relative rounded-2xl border border-navy/10 bg-white p-5 shadow-sm transition hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <h2 className="flex items-center gap-2 text-2xl font-bold">
          {titleKind && <ValueIcon kind="param" value={titleKind} />}
          <span>{title}<InfoTip tip={tip} /></span>
        </h2>
        {action}
      </div>
      {data.length === 0 && <p className="mt-3 text-muted">{empty}</p>}
      <ul className="mt-3 grid gap-1.5 text-base">
        {data.map((d) => (
          <li key={d.label} className="group/row relative overflow-hidden rounded-lg">
            <div className="grow-x absolute inset-y-0 left-0 rounded-lg border-l-4 border-brand bg-brand/10 transition-colors group-hover/row:bg-brand/20" style={{ width: `${(d.value / max) * 100}%` }} />
            <div className="relative flex items-center gap-2 py-1.5 pl-3 pr-2">
              {kind && <ValueIcon kind={kind} value={d.label} flag={d.flag} />}
              {href ? (
                <a href={href(d.label)} className="truncate hover:text-brand hover:underline" title={d.label}>{d.name ?? d.label}</a>
              ) : (
                <span className="truncate" title={d.label}>{d.name ?? d.label}</span>
              )}
              <span className="ml-auto pl-2 font-semibold tabular-nums">{d.value.toLocaleString("en")}</span>
              {complete && <span className="w-11 text-right text-sm tabular-nums text-muted">{Math.round((d.value / total) * 100)}%</span>}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
