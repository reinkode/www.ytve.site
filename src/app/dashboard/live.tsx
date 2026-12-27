"use client";
import { useEffect, useState } from "react";
import type { Live } from "@/lib/report";

type Labels = Record<"live" | "activeNow" | "lastHalfHour" | "latest" | "time" | "address" | "ip" | "source" | "device" | "updates" | "updateError" | "empty", string>;

/** Refreshes itself every 10 seconds while the tab is visible. */
export function LivePanel({ query, showIps, t }: { query: string; showIps: boolean; t: Labels }) {
  const [data, setData] = useState<Live | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      if (document.hidden) return;
      try {
        const response = await fetch(`/dashboard/live/?${query}`, { cache: "no-store" });
        if (response.status === 401) return window.location.reload();
        if (!response.ok) throw new Error();
        const next: Live = await response.json();
        if (active) {
          setData(next);
          setFailed(false);
        }
      } catch {
        if (active) setFailed(true);
      }
    }
    load();
    const timer = setInterval(load, 10_000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [query]);

  const max = Math.max(1, ...(data?.minutes ?? []));
  return (
    <section className="mt-4 rounded-lg border border-navy/10 bg-white p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-2xl font-bold">{t.live}</h2>
        <p role="status" className="text-sm text-muted">{failed ? t.updateError : t.updates}</p>
      </div>
      <div className="mt-3 grid gap-6 md:grid-cols-[14rem_1fr]">
        <div>
          <p className="text-base text-muted">{t.activeNow}</p>
          <p className="text-5xl font-semibold">{data?.active ?? "–"}</p>
          <p className="mt-4 text-base text-muted">{t.lastHalfHour}: <strong>{data?.views ?? "–"}</strong></p>
          <div className="mt-2 flex h-16 items-end gap-px border-b border-navy/40">
            {data?.minutes.map((value, i) => (
              <div key={i} title={`-${data.minutes.length - 1 - i} min: ${value}`} className="flex h-full flex-1 items-end">
                <div className="w-full rounded-t-sm bg-brand" style={{ height: `${(value / max) * 100}%` }} />
              </div>
            ))}
          </div>
        </div>
        <div className="overflow-x-auto">
          <p className="text-base text-muted">{t.latest}</p>
          <table className="mt-1 w-full min-w-[24rem] text-left text-base">
            <thead><tr><th>{t.time}</th><th>{t.address}</th><th>{t.source}</th><th>{t.ip}</th><th>{t.device}</th></tr></thead>
            <tbody>
              {data?.latest.map((visit, i) => (
                <tr key={i} className="border-t border-navy/10">
                  <td className="py-1 pr-3 tabular-nums">{new Date(visit.at).toLocaleTimeString()}</td>
                  <td className="break-all pr-3">{visit.path}</td>
                  <td className="pr-3">{visit.source}</td>
                  <td className="break-all pr-3 tabular-nums">{showIps ? visit.ip : "••••••"}</td>
                  <td>{visit.device}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {data && data.latest.length === 0 && <p className="mt-2 text-muted">{t.empty}</p>}
        </div>
      </div>
    </section>
  );
}
