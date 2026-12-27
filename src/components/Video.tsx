"use client";
import { useState } from "react";

type Props = { id: string; title: string; playLabel: string; priority?: boolean; vertical?: boolean };

/** Shows the thumbnail and only loads YouTube on click (faster, and no cookies beforehand). */
export default function Video({ id, title, playLabel, priority = false, vertical = false }: Props) {
  const [active, setActive] = useState(false);
  return (
    <div className={`relative overflow-hidden rounded-lg bg-black ${vertical ? "aspect-[9/16]" : "aspect-video"}`}>
      {active ? (
        <iframe
          className="absolute inset-0 h-full w-full"
          src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`}
          title={title}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
        />
      ) : (
        <button type="button" data-track="video" onClick={() => setActive(true)} className="group absolute inset-0 h-full w-full cursor-pointer" aria-label={`${playLabel}: ${title}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`https://i.ytimg.com/vi/${id}/${vertical ? "oar2" : "maxresdefault"}.jpg`}
            onError={(e) => {
              const img = e.currentTarget;
              if (!img.src.endsWith("hqdefault.jpg")) img.src = `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
            }}
            alt=""
            width={vertical ? 720 : 1280}
            height={vertical ? 1280 : 720}
            loading={priority ? "eager" : "lazy"}
            className="h-full w-full object-cover"
          />
          <span className="absolute bottom-3 left-3 grid h-12 w-16 place-items-center rounded-lg bg-brand text-white shadow-lg group-hover:bg-brand-dark">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M5 3l12 7-12 7z" /></svg>
          </span>
        </button>
      )}
    </div>
  );
}
