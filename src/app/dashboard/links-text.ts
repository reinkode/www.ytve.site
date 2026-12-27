import type { Locale } from "@/i18n/config";

const en = {
  title: "Links", intro: "Short links of your own that redirect wherever you choose. Each click is counted.",
  create: "New link", edit: "Edit link", save: "Save", cancel: "Cancel", slug: "Short name (empty = random)", name: "Title (for you)",
  destination: "Destination (https://… or /es/)", utm: "UTM tags (optional)", advanced: "Advanced options",
  ios: "Destination on iPhone/iPad", android: "Destination on Android", expires: "Expires after (date)",
  maxClicks: "Click limit (empty = none)", fallback: "Where to go when expired or paused (empty = home)",
  status: "Redirect type", statusNote: "302 counts every click. 301 is remembered by browsers, so repeat clicks may be missed.",
  enabled: "Active", paused: "Paused", expired: "Expired", clicks: "Clicks", visitors: "Unique visitors", ips: "Unique IPs",
  stats: "Statistics", allStats: "Clicks on all links", of: "Clicks on /{slug}", editShort: "Edit", copy: "Copy", copied: "Copied",
  qr: "QR", download: "Download PNG", remove: "Delete", confirm: "Delete /{slug} and its click statistics? It will stop working. This cannot be undone.",
  referrers: "Referring sites", devices: "Devices", browsers: "Browsers", addresses: "IP addresses", empty: "No data yet.",
  last: "Last {days} days", note: "Robots (such as link previews) are redirected but not counted. Your own clicks in this browser are not counted: test from another device.",
  errors: {
    invalid: "Check the short name (letters, numbers, - and _) and that every destination is a full https:// address or starts with /.",
    taken: "That short name already exists.", reserved: "That short name is a page of your site. Choose another.",
  } as Record<string, string>,
};

export const linksText: Record<Locale, typeof en> = {
  en,
  es: {
    title: "Enlaces", intro: "Enlaces cortos propios que redirigen adonde tú elijas. Cada clic se cuenta.",
    create: "Nuevo enlace", edit: "Editar enlace", save: "Guardar", cancel: "Cancelar", slug: "Nombre corto (vacío = al azar)", name: "Título (para ti)",
    destination: "Destino (https://… o /es/)", utm: "Etiquetas UTM (opcional)", advanced: "Opciones avanzadas",
    ios: "Destino en iPhone/iPad", android: "Destino en Android", expires: "Caduca después del (fecha)",
    maxClicks: "Límite de clics (vacío = sin límite)", fallback: "Adónde ir si caducó o está en pausa (vacío = portada)",
    status: "Tipo de redirección", statusNote: "302 cuenta cada clic. El navegador recuerda un 301, y los clics repetidos pueden no contarse.",
    enabled: "Activo", paused: "En pausa", expired: "Caducado", clicks: "Clics", visitors: "Visitantes únicos", ips: "IP únicas",
    stats: "Estadísticas", allStats: "Clics en todos los enlaces", of: "Clics en /{slug}", editShort: "Editar", copy: "Copiar", copied: "Copiado",
    qr: "QR", download: "Descargar PNG", remove: "Borrar", confirm: "¿Borrar /{slug} y sus estadísticas de clics? Dejará de funcionar. No se puede deshacer.",
    referrers: "Sitios de procedencia", devices: "Dispositivos", browsers: "Navegadores", addresses: "Direcciones IP", empty: "Todavía no hay datos.",
    last: "Últimos {days} días", note: "Los robots (como las vistas previas) se redirigen pero no se cuentan. Tus clics desde este navegador no se cuentan: prueba desde otro equipo.",
    errors: {
      invalid: "Revisa el nombre corto (letras, números, - y _) y que cada destino sea una dirección https:// completa o empiece por /.",
      taken: "Ese nombre corto ya existe.", reserved: "Ese nombre es una página de tu web. Elige otro.",
    },
  },
};
