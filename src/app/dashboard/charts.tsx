import type { Ranking } from "@/lib/report";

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

export function Stat({ label, value, tip }: { label: string; value: string; tip: Tip }) {
  return (
    <div className="relative rounded-lg border border-navy/10 bg-white p-4">
      <p className="text-base text-muted">{label}<InfoTip tip={tip} /></p>
      <p className="mt-1 text-3xl font-semibold">{value}</p>
    </div>
  );
}

/** One series, so no legend: the card title names it. Hover or focus a column for its value. */
export function DailyChart({ data, unit }: { data: { day: string; views: number }[]; unit: string }) {
  const max = Math.max(1, ...data.map((d) => d.views));
  return (
    <div className="mt-6">
      <p className="text-sm text-muted">{max.toLocaleString("en")}</p>
      <div className={`flex h-48 items-end ${data.length > 90 ? "gap-0" : "gap-0.5"} border-y border-t-navy/10 border-b-navy/40`}>
        {data.map((d, i) => (
          <div key={d.day} tabIndex={0} aria-label={`${d.day}: ${d.views} ${unit}`} className="group relative flex h-full flex-1 items-end justify-center">
            <div className="w-full max-w-6 rounded-t bg-brand group-hover:bg-brand-dark" style={{ height: `${(d.views / max) * 100}%` }} />
            <div className={`pointer-events-none absolute top-0 z-10 hidden whitespace-nowrap rounded-md bg-navy px-2 py-1 text-sm text-white group-hover:block group-focus:block ${i > data.length / 2 ? "right-0" : "left-0"}`}>
              <strong>{d.views}</strong> {unit} · {d.day}
            </div>
          </div>
        ))}
      </div>
      <div className="mt-1 flex justify-between text-sm text-muted"><span>{data[0].day}</span><span>{data.at(-1)!.day}</span></div>
    </div>
  );
}

export function RankingCard({ title, data, empty, href, tip }: { title: string; data: Ranking; empty: string; href?: (label: string) => string; tip: Tip }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <section className="relative rounded-lg border border-navy/10 bg-white p-5">
      <h2 className="text-2xl font-bold">{title}<InfoTip tip={tip} /></h2>
      {data.length === 0 && <p className="mt-3 text-muted">{empty}</p>}
      <ul className="mt-3 grid gap-3 text-base">
        {data.map((d) => (
          <li key={d.label}>
            <div className="flex justify-between gap-3">
              {href ? (
                <a href={href(d.label)} className="truncate underline underline-offset-4 hover:text-brand" title={d.label}>{d.label}</a>
              ) : (
                <span className="truncate" title={d.label}>{d.label}</span>
              )}
              <span className="tabular-nums">{d.value.toLocaleString("en")}</span>
            </div>
            <div className="mt-1 h-2 rounded-r bg-brand" style={{ width: `${(d.value / max) * 100}%` }} />
          </li>
        ))}
      </ul>
    </section>
  );
}
