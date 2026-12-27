"use client";
import { useState } from "react";
import type { Dictionary } from "@/content/en";
import { strategyIds } from "@/content/site";
import Video from "./Video";

export default function Strategies({ t }: { t: Dictionary["videos"] }) {
  const [selected, setSelected] = useState(0);
  const id = strategyIds[selected];
  const name = t.strategies[selected];
  return (
    <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_20rem] lg:items-start">
      <ul className="flex flex-wrap gap-x-3 gap-y-4">
        {t.strategies.map((strategy, i) => (
          <li key={strategyIds[i]}>
            <button
              type="button"
              aria-pressed={i === selected}
              onClick={() => setSelected(i)}
              className="cursor-pointer rounded-sm border-2 border-white/30 px-3 py-1 font-display text-2xl font-bold text-white hover:border-white aria-pressed:border-brand aria-pressed:bg-brand sm:text-3xl"
            >
              {strategy}
            </button>
          </li>
        ))}
      </ul>
      <div aria-live="polite" className="mx-auto w-full max-w-72">
        <Video vertical key={id} id={id} title={`${name}: ${t.strategyAlt}`} playLabel={t.play} />
        <p className="mt-3 text-white">
          <strong>{name}.</strong>{" "}
          <a className="underline underline-offset-4" href={`https://www.youtube.com/watch?v=${id}`} target="_blank" rel="noopener noreferrer">
            {t.openOnYouTube}
          </a>
        </p>
      </div>
    </div>
  );
}
