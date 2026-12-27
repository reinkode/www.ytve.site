import { site } from "@/content/site";

const enlaces = [
  ["#metodo", "Método"],
  ["#videos", "Videos"],
  ["#servicios", "Servicios"],
  ["#sobre", "Sobre mí"],
];

export default function Cabecera() {
  return (
    <header className="sticky top-0 z-20 border-b border-niebla bg-white/95 backdrop-blur">
      <div className="caja flex h-16 items-center justify-between gap-4">
        <a href="#inicio" className="flex items-center gap-2 font-display text-2xl font-extrabold">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-ve.png" alt="" width={40} height={40} />
          <span className="whitespace-nowrap">YouTube con VE</span>
        </a>
        <nav aria-label="Secciones" className="hidden gap-7 md:flex">
          {enlaces.map(([href, texto]) => (
            <a key={href} href={href} className="hover:text-rojo">{texto}</a>
          ))}
        </nav>
        <a href={site.suscribirse} target="_blank" rel="noopener noreferrer" className="boton boton-rojo !px-4 !py-2 !text-lg">
          Suscribirme
        </a>
      </div>
    </header>
  );
}
