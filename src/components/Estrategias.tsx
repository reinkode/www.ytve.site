"use client";
import { useState } from "react";
import { estrategias } from "@/content/site";
import Video from "./Video";

export default function Estrategias() {
  const [elegida, setElegida] = useState(estrategias[0]);
  return (
    <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_20rem] lg:items-start">
      <ul className="flex flex-wrap gap-x-3 gap-y-4">
        {estrategias.map((e) => (
          <li key={e.id}>
            <button
              type="button"
              aria-pressed={e.id === elegida.id}
              onClick={() => setElegida(e)}
              className="cursor-pointer rounded-sm border-2 border-white/30 px-3 py-1 font-display text-2xl font-bold text-white hover:border-white aria-pressed:border-rojo aria-pressed:bg-rojo sm:text-3xl"
            >
              {e.nombre}
            </button>
          </li>
        ))}
      </ul>
      <div aria-live="polite" className="mx-auto w-full max-w-72">
        <Video vertical key={elegida.id} id={elegida.id} titulo={`${elegida.nombre}: estrategia para nichos rentables`} />
        <p className="mt-3 text-white">
          <strong>{elegida.nombre}.</strong>{" "}
          <a className="underline underline-offset-4" href={`https://www.youtube.com/watch?v=${elegida.id}`} target="_blank" rel="noopener noreferrer">
            Abrir en YouTube
          </a>
        </p>
      </div>
    </div>
  );
}
