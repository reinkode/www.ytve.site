import { notFound } from "next/navigation";
import Contact from "@/components/Contact";
import Header from "@/components/Header";
import LeadForm from "@/components/LeadForm";
import Strategies from "@/components/Strategies";
import Video from "@/components/Video";
import { dictionaries } from "@/content/dictionaries";
import { privacy } from "@/content/privacy";
import { site, videoIds } from "@/content/site";
import { isLocale } from "@/i18n/config";
import { brevoConfig } from "@/lib/brevo";

function Subscribe({ label, className = "btn btn-brand" }: { label: string; className?: string }) {
  return (
    <a href={site.subscribe} target="_blank" rel="noopener noreferrer" className={className}>
      {label}
    </a>
  );
}

export default async function Home({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = dictionaries[lang];
  return (
    <>
      <Header locale={lang} t={t.header} />
      <main id="home">
        <section className="overflow-hidden bg-mist">
          <div className="container-page grid gap-10 py-14 sm:py-20 lg:grid-cols-[1.05fr_1fr] lg:items-center">
            <div>
              <h1 className="text-6xl font-extrabold sm:text-7xl xl:text-8xl">
                {t.hero.titleStart} <span className="stripe">YouTube</span>
              </h1>
              <p className="mt-6 max-w-lg text-xl">{t.hero.text}</p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Subscribe label={t.subscribe} />
                <a href="#services" className="btn btn-outline">{t.hero.services}</a>
              </div>
            </div>
            <figure>
              <Video id={videoIds[0]} title={t.videos.items[0].title} playLabel={t.videos.play} priority />
              <figcaption className="mt-3 text-muted">{t.hero.startHere} {t.videos.items[0].title}</figcaption>
            </figure>
          </div>
        </section>

        {/* The channel formula */}
        <section className="bg-brand text-white" aria-label={t.formula.label}>
          <div className="container-page relative py-10">
            <p className="flex flex-wrap items-baseline justify-center gap-x-2 text-center sm:gap-x-5 font-display text-[2.1rem] font-extrabold leading-none sm:text-7xl">
              <span>VE</span><span aria-hidden="true">=</span><span>{t.formula.authority}</span><span aria-hidden="true">+</span><span>{t.formula.clients}</span>
            </p>
            <svg className="mx-auto mt-4 h-8 w-full max-w-2xl" viewBox="0 0 600 40" fill="none" aria-hidden="true">
              <path className="arrow" pathLength={1} d="M4 34L140 22L220 32L360 14L430 24L590 5M566 3L592 5L578 26" stroke="white" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round" />
            </svg>
            <p className="mt-2 text-center text-xl">{t.formula.text}</p>
          </div>
        </section>

        <section id="method" className="container-page py-20">
          <h2 className="heading max-w-2xl">{t.method.title}</h2>
          <ol className="mt-12 grid gap-10 md:grid-cols-3">
            {t.method.steps.map((step, i) => (
              <li key={step.title} className="border-t-4 border-navy pt-5">
                <span className="font-display text-6xl font-extrabold leading-none text-brand" aria-hidden="true">{i + 1}</span>
                <h3 className="mt-3 text-3xl font-bold">{step.title}</h3>
                <p className="mt-3 text-muted">{step.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section id="videos" className="bg-navy py-20">
          <div className="container-page">
            <h2 className="heading text-white">{t.videos.title}</h2>
            <p className="mt-4 max-w-xl text-white/80">{t.videos.text}</p>
            <Strategies t={t.videos} />
            <div className="mt-16 grid gap-8 md:grid-cols-2">
              {t.videos.items.map((video, i) => (
                <figure key={videoIds[i]}>
                  <Video id={videoIds[i]} title={video.title} playLabel={t.videos.play} />
                  <figcaption className="mt-3 text-white">
                    <span className="block font-display text-2xl font-bold leading-tight">{video.title}</span>
                    <span className="text-white/70">{video.duration}</span>
                  </figcaption>
                </figure>
              ))}
            </div>
            <a href={`${site.channel}/videos`} target="_blank" rel="noopener noreferrer" className="btn mt-10 bg-white text-navy hover:bg-mist">
              {t.videos.all}
            </a>
          </div>
        </section>

        <section id="services" className="container-page py-20">
          <h2 className="heading">{t.services.title}</h2>
          <div className="mt-10 border-b border-navy/20">
            {t.services.items.map((service) => (
              <article key={service.name} className="grid gap-4 border-t border-navy/20 py-8 md:grid-cols-2">
                <div>
                  <h3 className="text-3xl font-bold sm:text-4xl">{service.name}</h3>
                  <p className="mt-2 text-muted">{service.forWhom}</p>
                </div>
                <ul className="list-disc space-y-1 pl-5 marker:text-brand">
                  {service.includes.map((item) => <li key={item}>{item}</li>)}
                </ul>
              </article>
            ))}
          </div>
          <div id="contact" className="mt-8"><Contact t={t.contact} /></div>
          {/* Only shown once the Brevo variables are set at build time. */}
          {brevoConfig() && <div className="mt-12"><LeadForm locale={lang} t={t.form} /></div>}
        </section>

        <section id="about" className="bg-mist py-20">
          <div className="container-page grid gap-10 md:grid-cols-[16rem_1fr] md:items-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo-ve.png" alt={t.about.logoAlt} width={256} height={256} loading="lazy" className="mx-auto" />
            <div className="max-w-2xl">
              <h2 className="heading">{t.about.title}</h2>
              <p className="mt-5 text-xl">{t.about.intro}</p>
              <p className="mt-4">{t.about.text}</p>
            </div>
          </div>
        </section>

        <section className="container-page py-20">
          <h2 className="heading">{t.faq.title}</h2>
          <div className="mt-8 max-w-3xl">
            {t.faq.items.map((item) => (
              <details key={item.q} className="group border-b border-navy/20 py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-display text-2xl font-bold leading-tight">
                  {item.q}
                  <span className="text-3xl text-brand transition-transform group-open:rotate-45" aria-hidden="true">+</span>
                </summary>
                <p className="mt-3 text-muted">{item.a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="bg-brand py-20 text-white">
          <div className="container-page text-center">
            <h2 className="text-5xl font-extrabold sm:text-7xl">{t.closing.title}</h2>
            <p className="mx-auto mt-4 max-w-xl text-xl">{t.closing.text}</p>
            <Subscribe label={t.subscribe} className="btn mt-8 bg-white text-brand hover:bg-mist" />
          </div>
        </section>
      </main>

      <footer className="bg-navy py-10 text-white/80">
        <div className="container-page flex flex-wrap items-center justify-between gap-4 text-base">
          <p>© {new Date().getFullYear()} {site.name}. {t.footer}</p>
          <div className="flex gap-5">
            <a href={`/${lang}/privacy/`} className="underline underline-offset-4">{privacy[lang].link}</a>
            <a href={site.channel} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">@youtubeconve</a>
          </div>
        </div>
      </footer>
    </>
  );
}
