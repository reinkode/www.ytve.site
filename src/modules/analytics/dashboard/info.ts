// Explanations shown in the information tooltips: what it is, why it matters and how it is obtained.
import type { Locale } from "../config";

export type Info = [what: string, why: string, how: string];

export const headings: Record<Locale, Info> = {
  en: ["What it is", "Why it matters", "How it is obtained"],
  es: ["Qué es", "Para qué sirve", "Cómo se obtiene"],
};

const fromLink = { en: "You write it in the link you share.", es: "Lo escribes tú en el enlace que compartes." };
const automatic = (who: string): Record<Locale, string> => ({
  en: `${who} adds it to the link automatically.`,
  es: `${who} lo añade al enlace automáticamente.`,
});
const clickId = (network: string): Record<Locale, Info> => ({
  en: [`Click identifier of ${network}.`, `Shows the visit came from a click on ${network}, usually an ad.`, automatic(network).en],
  es: [`Identificador de clic de ${network}.`, `Indica que la visita vino de un clic en ${network}, normalmente un anuncio.`, automatic(network).es],
});

const entries: Record<string, Record<Locale, Info>> = {
  utm_source: {
    en: ["The place that sends the visit: instagram, youtube, newsletter.", "Shows which channel brings people.", fromLink.en],
    es: ["El lugar que envía la visita: instagram, youtube, boletín.", "Muestra qué canal trae gente.", fromLink.es],
  },
  utm_medium: {
    en: ["The kind of channel: social, email, cpc (paid ad), video.", "Compares types of promotion, such as free against paid.", fromLink.en],
    es: ["El tipo de canal: social, email, cpc (anuncio pagado), video.", "Compara tipos de promoción, por ejemplo gratis frente a pagado.", fromLink.es],
  },
  utm_campaign: {
    en: ["The name of the promotion or launch.", "Measures the result of one campaign across all channels.", fromLink.en],
    es: ["El nombre de la promoción o lanzamiento.", "Mide el resultado de una campaña en todos los canales.", fromLink.es],
  },
  utm_term: {
    en: ["The keyword of a search ad.", "Shows which searches bring visits.", "You write it in the ad link; some ad platforms fill it in."],
    es: ["La palabra clave de un anuncio de búsqueda.", "Muestra qué búsquedas traen visitas.", "Lo escribes en el enlace del anuncio; algunas plataformas lo rellenan."],
  },
  utm_content: {
    en: ["Which version or button was clicked: bio, story, banner-a.", "Tells apart links of the same campaign to see which works better.", fromLink.en],
    es: ["Qué versión o botón se pulsó: bio, historia, banner-a.", "Distingue enlaces de la misma campaña para ver cuál funciona mejor.", fromLink.es],
  },
  utm_id: {
    en: ["Numeric code of a campaign.", "Matches visits with campaign data of an ad platform.", "You or the ad platform put it in the link."],
    es: ["Código numérico de una campaña.", "Relaciona las visitas con los datos de la campaña en una plataforma de anuncios.", "Lo pones tú o la plataforma de anuncios en el enlace."],
  },
  gclid: clickId("Google Ads"),
  gbraid: clickId("Google Ads (iOS)"),
  wbraid: clickId("Google Ads (web, iOS)"),
  dclid: clickId("Google Display"),
  fbclid: {
    en: ["Click identifier of Facebook and Instagram.", "Shows the visit came from one of them, paid or not.", automatic("Meta").en],
    es: ["Identificador de clic de Facebook e Instagram.", "Indica que la visita vino de una de ellas, sea o no un anuncio.", automatic("Meta").es],
  },
  ttclid: clickId("TikTok"),
  msclkid: clickId("Microsoft (Bing) Ads"),
  twclid: clickId("X (Twitter)"),
  li_fat_id: clickId("LinkedIn"),
  yclid: clickId("Yandex"),
  epik: clickId("Pinterest"),
  igshid: {
    en: ["Instagram sharing code.", "Shows the link was shared from Instagram.", automatic("Instagram").en],
    es: ["Código de compartido de Instagram.", "Indica que el enlace se compartió desde Instagram.", automatic("Instagram").es],
  },
  igsh: {
    en: ["Instagram sharing code.", "Shows the link was shared from Instagram.", automatic("Instagram").en],
    es: ["Código de compartido de Instagram.", "Indica que el enlace se compartió desde Instagram.", automatic("Instagram").es],
  },
  si: {
    en: ["Sharing code of YouTube or Spotify.", "Shows someone used the Share button.", automatic("YouTube / Spotify").en],
    es: ["Código de compartido de YouTube o Spotify.", "Indica que alguien usó el botón Compartir.", automatic("YouTube / Spotify").es],
  },
  srsltid: {
    en: ["Google results identifier.", "Shows the visit came from a Google result, often a product listing.", automatic("Google").en],
    es: ["Identificador de resultados de Google.", "Indica que la visita vino de un resultado de Google, a menudo de productos.", automatic("Google").es],
  },
  mc_cid: {
    en: ["Mailchimp campaign code.", "Shows which email brought the visit.", automatic("Mailchimp").en],
    es: ["Código de campaña de Mailchimp.", "Indica qué correo trajo la visita.", automatic("Mailchimp").es],
  },
  mc_eid: {
    en: ["Mailchimp recipient code.", "Ties the click to one subscriber of an email list.", automatic("Mailchimp").en],
    es: ["Código de destinatario de Mailchimp.", "Relaciona el clic con un suscriptor de la lista de correo.", automatic("Mailchimp").es],
  },
  _gl: {
    en: ["Google Analytics linker.", "Keeps the same visitor between two sites; of little use here.", automatic("Google Analytics").en],
    es: ["Enlazador de Google Analytics.", "Mantiene al mismo visitante entre dos webs; aquí aporta poco.", automatic("Google Analytics").es],
  },
  ref: {
    en: ["Short label saying who referred the visit.", "Useful for affiliates or collaborators.", "Whoever shares the link writes it."],
    es: ["Etiqueta corta de quién recomendó la visita.", "Útil para afiliados o colaboradores.", "La escribe quien comparte el enlace."],
  },
  sub_confirmation: {
    en: ["YouTube option that opens the subscribe prompt.", "Used by subscribe links.", "It is written in the link."],
    es: ["Opción de YouTube que abre el aviso de suscripción.", "Se usa en enlaces para suscribirse.", "Va escrita en el enlace."],
  },
  nocache: {
    en: ["Forces a fresh copy of the page, skipping the cache.", "Technical; says nothing about your audience.", "Added by testing tools or the server, often with the current time."],
    es: ["Fuerza una copia nueva de la página, sin usar la caché.", "Es técnico; no dice nada de tu audiencia.", "Lo añaden herramientas de prueba o el servidor, a menudo con la hora."],
  },
  visitors: {
    en: ["Different browsers per day: one person with two browsers counts twice.", "Approximates how many people visit.", "A code from IP and browser that changes daily; over several days each day adds up."],
    es: ["Navegadores distintos por día: una persona con dos navegadores cuenta doble.", "Aproxima cuántas personas entran.", "Un código de IP y navegador que cambia cada día; en varios días se suma cada día."],
  },
  uniqueIps: {
    en: ["Different IP addresses in the whole period.", "Counts one connection once, whatever browser or device it uses.", "From the stored IP; a home or office counts as one, and earlier visits without IP are not included."],
    es: ["Direcciones IP distintas en todo el periodo.", "Cuenta una conexión una sola vez, use el navegador o equipo que use.", "De la IP guardada; una casa u oficina cuenta como una, y no incluye visitas antiguas sin IP."],
  },
  clicks: {
    en: ["Times a short link was opened by a person.", "Measures how well each link works.", "Counted by the server before redirecting."],
    es: ["Veces que una persona abrió un enlace corto.", "Mide cómo funciona cada enlace.", "Las cuenta el servidor antes de redirigir."],
  },
  received: {
    en: ["Parameters the destination got.", "Shows which tags and campaigns arrive.", "From the final address of each counted click."],
    es: ["Parámetros que recibió el destino.", "Muestra qué etiquetas y campañas llegan.", "De la dirección final de cada clic contado."],
  },
  views: {
    en: ["Times a page was opened.", "Measures activity.", "The site reports each page it shows."],
    es: ["Veces que se abrió una página.", "Mide la actividad.", "La web avisa de cada página que muestra."],
  },
  subscribe: {
    en: ["Clicks on subscribe buttons.", "Shows interest in your channel; it does not confirm the subscription.", "Recorded when the button is pressed."],
    es: ["Clics en los botones de suscribirse.", "Muestra interés en tu canal; no confirma la suscripción.", "Se registra al pulsar el botón."],
  },
  video: {
    en: ["Videos started on the site.", "Shows which visitors watch.", "Recorded when play is pressed."],
    es: ["Videos iniciados en la web.", "Muestra cuántos visitantes miran.", "Se registra al pulsar reproducir."],
  },
  leads: {
    en: ["People who sent the contact form.", "Your main result.", "Recorded when Brevo accepts the form."],
    es: ["Personas que enviaron el formulario.", "Es tu resultado principal.", "Se registra cuando Brevo acepta el formulario."],
  },
  conversion: {
    en: ["Leads divided by visitors.", "Shows how well the site turns visits into contacts.", "Calculated from the two figures."],
    es: ["Contactos divididos entre visitantes.", "Indica qué tan bien la web convierte visitas en contactos.", "Se calcula con esas dos cifras."],
  },
  uniqueShare: {
    en: ["Unique human visitors divided by human page views.", "Near 100% means one page each; lower means people return or see more.", "Calculated from those two figures."],
    es: ["Visitantes humanos únicos entre las páginas vistas por personas.", "Cerca del 100% es una página por persona; menos indica que vuelven o ven más.", "Se calcula con esas dos cifras."],
  },
  allVisits: {
    en: ["Human page views plus robot requests.", "Shows the real load on your site.", "Adds both records."],
    es: ["Páginas vistas por personas más peticiones de robots.", "Muestra el tráfico real que recibe la web.", "Suma ambos registros."],
  },
  humanShare: {
    en: ["Part of all visits made by people.", "Tells how much of the traffic is audience.", "Human views divided by all visits."],
    es: ["Parte de las visitas hechas por personas.", "Indica cuánto del tráfico es audiencia.", "Visitas humanas entre el total."],
  },
  robotShare: {
    en: ["Part of all visits made by robots.", "A high value is normal on a new site.", "Robot requests divided by all visits."],
    es: ["Parte de las visitas hechas por robots.", "Un valor alto es normal en una web nueva.", "Peticiones de robots entre el total."],
  },
  robots: {
    en: ["Programs that visit: search engines, link previews, tools.", "Shows who indexes or previews your site.", "Recognised by their identification; one posing as a browser goes unnoticed. Kept 90 days."],
    es: ["Programas que visitan: buscadores, vistas previas de enlaces, herramientas.", "Muestra quién indexa o previsualiza tu web.", "Se reconocen por su identificación; uno que finja ser un navegador pasa inadvertido. Se guardan 90 días."],
  },
  daily: {
    en: ["Page views on each day.", "Shows peaks after you publish or promote something.", "Grouped by the date on this computer."],
    es: ["Páginas vistas cada día.", "Muestra los picos tras publicar o promocionar algo.", "Agrupadas por la fecha de este equipo."],
  },
  addresses: {
    en: ["Each address people opened, without language or parameters.", "Shows which pages or shared links get visits.", "Taken from the address bar."],
    es: ["Cada dirección abierta, sin idioma ni parámetros.", "Muestra qué páginas o enlaces compartidos reciben visitas.", "Se toma de la barra de direcciones."],
  },
  sources: {
    en: ["Where visitors came from; (direct) means unknown.", "Shows which channels work.", "From utm_source or, without it, the previous site."],
    es: ["De dónde llegaron; (direct) significa desconocido.", "Muestra qué canales funcionan.", "De utm_source o, si no hay, del sitio anterior."],
  },
  referrers: {
    en: ["Other sites whose links brought visits.", "Reveals who links to you.", "The browser tells it; apps often hide it."],
    es: ["Otras webs cuyos enlaces trajeron visitas.", "Revela quién te enlaza.", "Lo indica el navegador; las apps suelen ocultarlo."],
  },
  leadSources: {
    en: ["Source of the visitors who became leads.", "Shows where to put your effort.", "Matches each lead with the same day's visit."],
    es: ["Origen de los visitantes que dejaron contacto.", "Indica dónde conviene esforzarte.", "Une cada contacto con su visita del mismo día."],
  },
  devices: {
    en: ["Phone, tablet or computer.", "Tells which screen to take care of first.", "Read from the browser's identification."],
    es: ["Teléfono, tableta o computadora.", "Dice qué pantalla cuidar primero.", "Se lee de la identificación del navegador."],
  },
  browsers: {
    en: ["Program used; In-app means inside Instagram, TikTok or Facebook.", "Helps find display problems.", "Read from the browser's identification."],
    es: ["Programa usado; In-app es dentro de Instagram, TikTok o Facebook.", "Ayuda a detectar fallos de visualización.", "Se lee de la identificación del navegador."],
  },
  languages: {
    en: ["Preferred language of the visitor's browser.", "Shows which languages your audience uses.", "The browser sends it with each visit."],
    es: ["Idioma preferido del navegador de quien visita.", "Muestra qué idiomas usa tu audiencia.", "El navegador lo envía con cada visita."],
  },
  pageLanguages: {
    en: ["Language of the page viewed.", "Shows which translation is used more.", "From the address (/es/ or /en/)."],
    es: ["Idioma de la página vista.", "Muestra qué traducción se usa más.", "De la dirección (/es/ o /en/)."],
  },
  ips: {
    en: ["Network address of the connection, IPv4 or IPv6.", "Helps spot robots and repeated access. It is personal data.", "The server receives it with each visit; only the protocol used is seen."],
    es: ["Dirección de red de la conexión, IPv4 o IPv6.", "Ayuda a detectar robots y accesos repetidos. Es un dato personal.", "El servidor la recibe en cada visita; solo ve el protocolo usado."],
  },
};

const unknown: Record<Locale, Info> = {
  en: ["A parameter that came in the link; it is not a common one.", "Its meaning depends on whoever created the link.", "Read from the address after the ? sign."],
  es: ["Un parámetro que venía en el enlace y no es de los habituales.", "Su significado depende de quien creó el enlace.", "Se lee de la dirección, después del signo ?."],
};

export const infoFor = (locale: Locale, key: string) => (Object.hasOwn(entries, key) ? entries[key] : unknown)[locale];
