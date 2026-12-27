"use client";
import { useState } from "react";

/** Muestra la miniatura y solo carga YouTube cuando la persona pulsa (más rápido y sin cookies previas). */
export default function Video({ id, titulo, prioridad = false, vertical = false }: { id: string; titulo: string; prioridad?: boolean; vertical?: boolean }) {
  const [activo, setActivo] = useState(false);
  return (
    <div className={`relative overflow-hidden rounded-lg bg-black ${vertical ? "aspect-[9/16]" : "aspect-video"}`}>
      {activo ? (
        <iframe
          className="absolute inset-0 h-full w-full"
          src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`}
          title={titulo}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
        />
      ) : (
        <button type="button" onClick={() => setActivo(true)} className="group absolute inset-0 h-full w-full cursor-pointer" aria-label={`Reproducir: ${titulo}`}>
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
            loading={prioridad ? "eager" : "lazy"}
            className="h-full w-full object-cover"
          />
          <span className="absolute bottom-3 left-3 grid h-12 w-16 place-items-center rounded-lg bg-rojo text-white shadow-lg group-hover:bg-rojo-oscuro">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M5 3l12 7-12 7z" /></svg>
          </span>
        </button>
      )}
    </div>
  );
}
