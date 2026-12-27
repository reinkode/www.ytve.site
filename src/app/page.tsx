import Cabecera from "@/components/Cabecera";
import Contacto from "@/components/Contacto";
import Estrategias from "@/components/Estrategias";
import Video from "@/components/Video";
import { metodo, preguntas, servicios, site, videos } from "@/content/site";

function Suscribir({ className = "boton boton-rojo" }: { className?: string }) {
  return (
    <a href={site.suscribirse} target="_blank" rel="noopener noreferrer" className={className}>
      Suscribirme al canal
    </a>
  );
}

export default function Inicio() {
  return (
    <>
      <Cabecera />
      <main id="inicio">
        <section className="overflow-hidden bg-niebla">
          <div className="caja grid gap-10 py-14 sm:py-20 lg:grid-cols-[1.05fr_1fr] lg:items-center">
            <div>
              <h1 className="text-6xl font-extrabold sm:text-7xl xl:text-8xl">
                Que tu negocio se vea en <span className="franja">YouTube</span>
              </h1>
              <p className="mt-6 max-w-lg text-xl">
                No te falta contenido, te falta visibilidad estratégica. Aprende a atraer a la audiencia correcta y a convertirla en clientes.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Suscribir />
                <a href="#servicios" className="boton boton-linea">Ver servicios</a>
              </div>
            </div>
            <figure>
              <Video id={videos[0].id} titulo={videos[0].titulo} prioridad />
              <figcaption className="mt-3 text-gris">Empieza por aquí: {videos[0].titulo}</figcaption>
            </figure>
          </div>
        </section>

        {/* La fórmula del canal */}
        <section className="bg-rojo text-white" aria-label="VE es igual a autoridad más clientes">
          <div className="caja relative py-10">
            <p className="flex flex-wrap items-baseline justify-center gap-x-2 text-center sm:gap-x-5 font-display text-[2.1rem] font-extrabold leading-none sm:text-7xl">
              <span>VE</span><span aria-hidden="true">=</span><span>Autoridad</span><span aria-hidden="true">+</span><span>Clientes</span>
            </p>
            <svg className="mx-auto mt-4 h-8 w-full max-w-2xl" viewBox="0 0 600 40" fill="none" aria-hidden="true">
              <path className="flecha" pathLength={1} d="M4 34L140 22L220 32L360 14L430 24L590 5M566 3L592 5L578 26" stroke="white" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round" />
            </svg>
            <p className="mt-2 text-center text-xl">VE es Visibilidad Estratégica: que te encuentre quien puede comprarte.</p>
          </div>
        </section>

        <section id="metodo" className="caja py-20">
          <h2 className="titulo max-w-2xl">De publicar por publicar a tener un sistema</h2>
          <ol className="mt-12 grid gap-10 md:grid-cols-3">
            {metodo.map((paso, i) => (
              <li key={paso.titulo} className="border-t-4 border-marino pt-5">
                <span className="font-display text-6xl font-extrabold leading-none text-rojo" aria-hidden="true">{i + 1}</span>
                <h3 className="mt-3 text-3xl font-bold">{paso.titulo}</h3>
                <p className="mt-3 text-gris">{paso.texto}</p>
              </li>
            ))}
          </ol>
        </section>

        <section id="videos" className="bg-marino py-20">
          <div className="caja">
            <h2 className="titulo text-white">Estrategias para nichos rentables</h2>
            <p className="mt-4 max-w-xl text-white/80">Elige la que más se parezca a tu situación y mira el video corto.</p>
            <Estrategias />
            <div className="mt-16 grid gap-8 md:grid-cols-2">
              {videos.map((v) => (
                <figure key={v.id}>
                  <Video id={v.id} titulo={v.titulo} />
                  <figcaption className="mt-3 text-white">
                    <span className="block font-display text-2xl font-bold leading-tight">{v.titulo}</span>
                    <span className="text-white/70">{v.duracion}</span>
                  </figcaption>
                </figure>
              ))}
            </div>
            <a href={`${site.canal}/videos`} target="_blank" rel="noopener noreferrer" className="boton mt-10 bg-white text-marino hover:bg-niebla">
              Ver todos los videos
            </a>
          </div>
        </section>

        <section id="servicios" className="caja py-20">
          <h2 className="titulo">Cómo puedo ayudarte</h2>
          <div className="mt-10 border-b border-marino/20">
            {servicios.map((s) => (
              <article key={s.nombre} className="grid gap-4 border-t border-marino/20 py-8 md:grid-cols-2">
                <div>
                  <h3 className="text-3xl font-bold sm:text-4xl">{s.nombre}</h3>
                  <p className="mt-2 text-gris">{s.paraQuien}</p>
                </div>
                <ul className="list-disc space-y-1 pl-5 marker:text-rojo">
                  {s.incluye.map((x) => <li key={x}>{x}</li>)}
                </ul>
              </article>
            ))}
          </div>
          <div className="mt-8"><Contacto /></div>
        </section>

        <section id="sobre" className="bg-niebla py-20">
          <div className="caja grid gap-10 md:grid-cols-[16rem_1fr] md:items-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo-ve.png" alt="Logotipo de YouTube con VE" width={256} height={256} loading="lazy" className="mx-auto" />
            <div className="max-w-2xl">
              <h2 className="titulo">Soy Reinkode</h2>
              <p className="mt-5 text-xl">
                Ayudo a profesionales, emprendedores y negocios a usar YouTube como herramienta de crecimiento.
              </p>
              <p className="mt-4">
                En el canal hablo de estrategia, posicionamiento, creación de contenido, monetización y captación de clientes. Cuando atraes a la audiencia correcta con el mensaje correcto, YouTube deja de ser una red social y se convierte en un activo para tu negocio.
              </p>
            </div>
          </div>
        </section>

        <section className="caja py-20">
          <h2 className="titulo">Preguntas frecuentes</h2>
          <div className="mt-8 max-w-3xl">
            {preguntas.map((q) => (
              <details key={q.p} className="group border-b border-marino/20 py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-display text-2xl font-bold leading-tight">
                  {q.p}
                  <span className="text-3xl text-rojo transition-transform group-open:rotate-45" aria-hidden="true">+</span>
                </summary>
                <p className="mt-3 text-gris">{q.r}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="bg-rojo py-20 text-white">
          <div className="caja text-center">
            <h2 className="text-5xl font-extrabold sm:text-7xl">Deja de publicar por publicar</h2>
            <p className="mx-auto mt-4 max-w-xl text-xl">Suscríbete y empieza a usar YouTube como una ventaja para hacer crecer tu negocio.</p>
            <Suscribir className="boton mt-8 bg-white text-rojo hover:bg-niebla" />
          </div>
        </section>
      </main>

      <footer className="bg-marino py-10 text-white/80">
        <div className="caja flex flex-wrap items-center justify-between gap-4 text-base">
          <p>© {new Date().getFullYear()} {site.nombre}. Sitio independiente, no afiliado a YouTube.</p>
          <a href={site.canal} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">@youtubeconve</a>
        </div>
      </footer>
    </>
  );
}
