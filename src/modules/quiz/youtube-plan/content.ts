// Questions of the YouTube diagnosis. Texts are "Spanish|English".
import type { Locale } from "../config";

export const translator = (lang: Locale) => (pair: string) => pair.split("|")[lang === "en" ? 1 : 0] ?? pair;

/** A stored key and the text shown for it. */
export type Option = [key: string, label: string];

export const sections = ["1 · Tu situación|1 · Your situation", "2 · Tu mensaje y tus temas|2 · Your message and topics", "3 · Lo que te frena|3 · What holds you back", "4 · Plazos y meta|4 · Timing and goal"];

export const niches: Option[] = [
  ["health", "Salud y bienestar|Health and wellness"], ["fitness", "Fitness y nutrición|Fitness and nutrition"],
  ["psychology", "Psicología y desarrollo personal|Psychology and personal growth"], ["finance", "Finanzas e inversión|Finance and investing"],
  ["business", "Negocios y emprendimiento|Business and entrepreneurship"], ["marketing", "Marketing y ventas|Marketing and sales"],
  ["education", "Educación y formación|Education and training"], ["technology", "Tecnología y software|Technology and software"],
  ["professional", "Servicios profesionales (legal, contable)|Professional services (legal, accounting)"], ["realestate", "Inmobiliaria|Real estate"],
  ["beauty", "Belleza y estética|Beauty and aesthetics"], ["art", "Arte, diseño y creatividad|Art, design and creativity"], ["other", "Otro|Other"],
];

export type Question = { id: string; section: number; title: string; hint?: string; look?: "chips" | "big"; options: Option[] };

export const questions = {
  stage: { id: "stage", section: 0, title: "¿Dónde estás ahora mismo?|Where are you right now?", hint: "Elige lo más cercano.|Pick the closest.", options: [["no_income", "Todavía no gano dinero con mi audiencia|I’m not making money from my audience yet"], ["low_sales", "Tengo un negocio, pero vende menos de lo que quiero|I have a business, but it sells less than I want"], ["scaling", "Tengo clientes constantes y quiero escalar|Steady clients, and I want to scale"]] },
  billing: { id: "billing", section: 0, look: "chips", title: "Actualmente, ¿cobras por tiempo/hora o por resultado?|Do you currently charge by time/hour or by result?", options: [["time", "Por tiempo / hora|By time / hour"], ["result", "Por resultado|By result"], ["none", "Todavía no cobro|I don’t charge yet"]] },
  clients: { id: "clients", section: 0, look: "chips", title: "¿Cuántos clientes nuevos consigues al mes actualmente provenientes de YouTube?|How many new clients do you get a month right now from YouTube?", options: [["0", "0|0"], ["1", "1|1"], ["2-3", "2–3|2–3"], ["4-9", "4–9|4–9"], ["10+", "10+|10+"]] },
  sentence: { id: "sentence", section: 1, title: "Cuéntame en una sola frase a quién ayudas y qué problema le resuelves|Tell me in one sentence who you help and what problem you solve for them", hint: "Si aún no lo sabes, indícalo también.|If you don’t know yet, say so too.", options: [] },
  topics: { id: "topics", section: 1, look: "big", title: "¿Tienes una lista escrita de 10 temas que tu cliente ideal busca?|Do you have a written list of 10 topics your ideal client searches for?", options: [["yes", "Sí|Yes"], ["partly", "A medias|Partly"], ["no", "No|No"]] },
  brake: { id: "brake", section: 2, title: "¿Qué es lo que más te ha frenado hasta ahora?|What has held you back the most so far?", options: [["topics", "No sé de qué temas hablar|I don’t know what topics to talk about"], ["time", "No encuentro tiempo|I can’t find the time"], ["camera", "Me cuesta ponerme delante de la cámara|I struggle to get in front of the camera"], ["doubt", "No tengo claro que YouTube sirva para mi negocio|I’m not sure YouTube works for my business"], ["tried", "Ya lo intenté y no me dio resultados|I already tried and it didn’t work"]] },
  revenue: { id: "revenue", section: 2, title: "¿Cuánto facturas por mes hoy?|How much do you bill per month today?", options: [["lt1k", "Menos de USD 1.000|Under USD 1,000"], ["1k-3k", "Entre USD 1.000 y 3.000|USD 1,000 to 3,000"], ["3k-5k", "Entre USD 3.000 y 5.000|USD 3,000 to 5,000"], ["gt5k", "Más de USD 5.000|Over USD 5,000"]] },
  clarity: { id: "clarity", section: 2, title: "¿Tienes claro qué es lo que hoy te frena para vender más?|Are you clear on what is holding you back from selling more today?", options: [["clear", "Sí, sé exactamente cuál es mi problema|Yes, I know exactly what my problem is"], ["unsure", "Sé que algo está fallando, pero no tengo claro qué|I know something is off, but I’m not sure what"], ["looking", "No siento que tenga un problema, solo estoy mirando|I don’t feel I have a problem, I’m just looking"]] },
  first_video: { id: "first_video", section: 3, title: "¿Cuándo te gustaría publicar tu próximo vídeo hecho con estrategia?|When would you like to publish your next video made with a strategy?", options: [["month", "Este mes|This month"], ["quarter", "En los próximos 3 meses|In the next 3 months"], ["year", "Antes de que acabe el año|Before the year ends"], ["unknown", "Todavía no lo sé|I don’t know yet"]] },
} satisfies Record<string, Question>;

export const goalUnits: Option[] = [["clients", "Clientes|Clients"], ["revenue", "Facturación|Revenue"], ["followers", "Seguidores|Followers"]];

export const steps = ["about", "stage", "billing", "clients", "sentence", "topics", "brake", "revenue", "clarity", "first_video", "goal"] as const;

export const answerKeys = [
  "instagram", "name", "email", "country_code", "phone", "youtube", "niche", "niche_other",
  "stage", "billing", "clients", "sentence", "sentence_unknown", "topics", "brake", "revenue", "clarity", "first_video", "goal_unit", "goal_number",
] as const;

/** Text of a stored key, for the report and the dashboard. */
export function labelOf(key: string, value: string, lang: Locale) {
  const options: Option[] = key === "niche" ? niches : key === "goal_unit" ? goalUnits : ((questions as Record<string, Question>)[key]?.options ?? []);
  const found = options.find(([option]) => option === value);
  return found ? translator(lang)(found[1]) : value;
}

/** Short name of each answer, [English, Spanish]. */
export const questionNames: Record<string, [en: string, es: string]> = {
  instagram: ["Instagram", "Instagram"], email: ["Email", "Correo"], country_code: ["Country code", "Código de país"], phone: ["Phone", "Teléfono"], youtube: ["YouTube", "YouTube"],
  niche: ["Niche", "Nicho"], niche_other: ["Niche (other)", "Nicho (otro)"], stage: ["Where they are", "Dónde está"], billing: ["Charges by", "Cómo cobra"], clients: ["New clients a month", "Clientes nuevos al mes"],
  sentence: ["Who they help", "A quién ayuda"], sentence_unknown: ["Does not know yet", "Aún no lo sabe"], topics: ["Has a topic list", "Lista de temas"], brake: ["What holds them back", "Qué le frena"],
  revenue: ["Monthly revenue", "Facturación mensual"], clarity: ["Knows the problem", "Tiene claro el problema"], first_video: ["Next video", "Próximo vídeo"], goal_unit: ["Goal unit", "Unidad de la meta"], goal_number: ["Goal", "Meta"],
};
