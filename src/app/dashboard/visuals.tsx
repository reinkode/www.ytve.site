"use client";
import { useEffect, useState } from "react";

/** Counts up to the figure when it appears or changes. */
export function CountUp({ value }: { value: number }) {
  const [shown, setShown] = useState(value);
  useEffect(() => {
    if (document.hidden || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return setShown(value);
    const start = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const progress = Math.min(1, (now - start) / 700);
      setShown(Math.round(value * (1 - (1 - progress) ** 3)));
      if (progress < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return <>{shown.toLocaleString("en")}</>;
}

type Day = { day: string; views: number; visitors: number };

/** One series at a time. Move over it, or use the arrow keys, to read each day. */
export function TrendChart({ data, views, visitors }: { data: Day[]; views: string; visitors: string }) {
  const [metric, setMetric] = useState<"views" | "visitors">("views");
  const [active, setActive] = useState<number | null>(null);
  const max = Math.max(1, ...data.map((d) => d[metric]));
  const nice = max <= 4 ? 4 : Math.ceil(max / 4) * 4;
  const x = (i: number) => (data.length === 1 ? 500 : (i / (data.length - 1)) * 1000);
  const y = (value: number) => 200 - (value / nice) * 190;
  const line = data.map((d, i) => `${i ? "L" : "M"}${x(i)} ${y(d[metric])}`).join(" ");
  const point = active === null ? null : data[active];
  const move = (i: number) => setActive(Math.max(0, Math.min(data.length - 1, i)));
  const names = { views, visitors };

  return (
    <div className="mt-3">
      <div className="inline-flex rounded-lg bg-mist p-1 text-base">
        {(["views", "visitors"] as const).map((key) => (
          <button key={key} type="button" aria-pressed={metric === key} onClick={() => setMetric(key)}
            className="cursor-pointer rounded-md px-3 py-1 text-muted transition aria-pressed:bg-white aria-pressed:font-semibold aria-pressed:text-navy aria-pressed:shadow">
            {names[key]}
          </button>
        ))}
      </div>
      <div className="mt-4 flex gap-2">
        <div className="flex h-56 flex-col justify-between text-right text-sm tabular-nums text-muted">
          {[4, 3, 2, 1, 0].map((step) => <span key={step} className="leading-none">{(nice / 4) * step}</span>)}
        </div>
        <div className="relative h-56 flex-1 touch-pan-y outline-offset-4" tabIndex={0} role="img" aria-label={names[metric]}
          onPointerMove={(event) => {
            const box = event.currentTarget.getBoundingClientRect();
            move(Math.round(((event.clientX - box.left) / box.width) * (data.length - 1)));
          }}
          onPointerLeave={() => setActive(null)}
          onBlur={() => setActive(null)}
          onKeyDown={(event) => {
            if (event.key === "ArrowLeft") move((active ?? data.length) - 1);
            if (event.key === "ArrowRight") move((active ?? -1) + 1);
          }}>
          <svg viewBox="0 0 1000 200" preserveAspectRatio="none" className="size-full overflow-visible">
            <defs>
              <linearGradient id="trend" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0" stopColor="var(--color-brand)" stopOpacity="0.28" />
                <stop offset="1" stopColor="var(--color-brand)" stopOpacity="0" />
              </linearGradient>
            </defs>
            {[0, 1, 2, 3, 4].map((step) => <line key={step} x1="0" x2="1000" y1={y((nice / 4) * step)} y2={y((nice / 4) * step)} stroke="currentColor" className="text-navy/10" vectorEffect="non-scaling-stroke" />)}
            <g key={metric} className="rise">
              <path d={`${line} L${x(data.length - 1)} 200 L${x(0)} 200 Z`} fill="url(#trend)" />
              <path d={line} fill="none" stroke="var(--color-brand)" strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
            </g>
          </svg>
          {point && active !== null && (
            <>
              <div className="pointer-events-none absolute inset-y-0 w-px bg-navy/30" style={{ left: `${x(active) / 10}%` }} />
              <div className="pointer-events-none absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-brand" style={{ left: `${x(active) / 10}%`, top: `${y(point[metric]) / 2}%` }} />
              <div className={`pointer-events-none absolute top-0 whitespace-nowrap rounded-lg bg-navy px-3 py-2 text-sm text-white shadow-lg ${x(active) > 500 ? "-translate-x-full -ml-3" : "ml-3"}`} style={{ left: `${x(active) / 10}%` }}>
                <span className="block text-lg font-semibold">{point[metric]} <span className="text-sm font-normal">{names[metric].toLowerCase()}</span></span>
                {point.day}
              </div>
            </>
          )}
        </div>
      </div>
      <div className="mt-2 flex justify-between pl-6 text-sm text-muted"><span>{data[0].day}</span><span>{data.at(-1)!.day}</span></div>
    </div>
  );
}
