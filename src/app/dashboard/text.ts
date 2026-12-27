import type { Locale } from "@/i18n/config";

const en = {
  title: "Dashboard", password: "Password", signIn: "Sign in", signOut: "Sign out",
  setupTitle: "Setup needed", setupDatabase: "Set DATABASE_URL so data can be stored.",
  setupPassword: "Set DASHBOARD_PASSWORD (12 characters or more) in the Hostinger environment variables, then redeploy.",
  databaseError: "The database could not be reached. Check DATABASE_URL and the server logs.",
  errors: { password: "Wrong password.", locked: "Too many attempts. Wait 15 minutes.", invalid: "Check the short name (letters, numbers, hyphens), the destination and the source.", taken: "That short name already exists." } as Record<string, string>,
  range: "Last {days} days", views: "Page views", visitors: "Visitors", clicks: "Short link clicks",
  subscribe: "Subscribe clicks", video: "Video plays", leads: "Leads", conversion: "Leads per visitor",
  daily: "Page views per day", table: "Show as table", day: "Day", empty: "No data yet.",
  pages: "Top pages", sources: "Traffic sources", campaigns: "Campaigns", leadSources: "Where leads come from",
  devices: "Devices", browsers: "Browsers", languages: "Languages",
  links: "Tracked links", newLink: "Create a link", slug: "Short name", destination: "Destination (/en/ or https://…)",
  source: "Source (utm_source)", medium: "Medium (utm_medium)", campaign: "Campaign (utm_campaign)",
  term: "Term (utm_term)", content: "Content (utm_content)", create: "Create link", short: "Short link",
  goesTo: "Goes to", clicksColumn: "Clicks", copy: "Copy", copied: "Copied", remove: "Delete",
  confirmRemove: "Delete this link? It will stop working.", truncated: "Only the latest 50,000 events are counted.",
  note: "Days are in UTC. This browser is not counted in the statistics.",
};

export const text: Record<Locale, typeof en> = {
  en,
  es: {
    title: "Panel", password: "Contraseña", signIn: "Entrar", signOut: "Salir",
    setupTitle: "Falta configurar", setupDatabase: "Define DATABASE_URL para poder guardar datos.",
    setupPassword: "Define DASHBOARD_PASSWORD (12 caracteres o más) en las variables de entorno de Hostinger y vuelve a desplegar.",
    databaseError: "No se pudo conectar con la base de datos. Revisa DATABASE_URL y los registros del servidor.",
    errors: { password: "Contraseña incorrecta.", locked: "Demasiados intentos. Espera 15 minutos.", invalid: "Revisa el nombre corto (letras, números, guiones), el destino y el origen.", taken: "Ese nombre corto ya existe." },
    range: "Últimos {days} días", views: "Páginas vistas", visitors: "Visitantes", clicks: "Clics en enlaces cortos",
    subscribe: "Clics en suscribirse", video: "Videos reproducidos", leads: "Contactos", conversion: "Contactos por visitante",
    daily: "Páginas vistas por día", table: "Ver como tabla", day: "Día", empty: "Todavía no hay datos.",
    pages: "Páginas más vistas", sources: "Fuentes de tráfico", campaigns: "Campañas", leadSources: "De dónde vienen los contactos",
    devices: "Dispositivos", browsers: "Navegadores", languages: "Idiomas",
    links: "Enlaces medidos", newLink: "Crear un enlace", slug: "Nombre corto", destination: "Destino (/es/ o https://…)",
    source: "Origen (utm_source)", medium: "Medio (utm_medium)", campaign: "Campaña (utm_campaign)",
    term: "Término (utm_term)", content: "Contenido (utm_content)", create: "Crear enlace", short: "Enlace corto",
    goesTo: "Lleva a", clicksColumn: "Clics", copy: "Copiar", copied: "Copiado", remove: "Borrar",
    confirmRemove: "¿Borrar este enlace? Dejará de funcionar.", truncated: "Solo se cuentan los últimos 50.000 eventos.",
    note: "Los días están en UTC. Este navegador no se cuenta en las estadísticas.",
  },
};
