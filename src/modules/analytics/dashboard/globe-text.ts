import type { Locale } from "../config";
import type { GlobeText } from "./globe";

export const globeText: Record<Locale, GlobeText> = {
  en: {
    title: "Where they are", countries: "Countries", places: "Cities and regions", visits: "visits", visitors: "unique", unknown: "Visits without a known location",
    help: "Approximate place of each visit, from its IP address. Drag the globe, zoom, or press a place in the list to go there. Robots are not included.",
    globe: "Globe", map: "Flat map", spin: "Spin", stop: "Stop", zoomIn: "Zoom in", zoomOut: "Zoom out", empty: "No located visits yet.", more: "Show more",
    credit: "The city is an estimate and may be that of the internet provider.",
  },
  es: {
    title: "Desde dónde acceden", countries: "Países", places: "Ciudades y regiones", visits: "visitas", visitors: "únicos", unknown: "Visitas sin ubicación conocida",
    help: "Lugar aproximado de cada visita según su dirección IP. Arrastra el globo, acerca o pulsa un lugar de la lista para ir allí. No incluye robots.",
    globe: "Globo", map: "Mapa plano", spin: "Girar", stop: "Parar", zoomIn: "Acercar", zoomOut: "Alejar", empty: "Todavía no hay visitas ubicadas.", more: "Ver más",
    credit: "La ciudad es una estimación y puede ser la del proveedor de internet.",
  },
};
