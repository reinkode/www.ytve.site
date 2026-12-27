import { site, videos } from "@/content/site";

/** Botones de contacto. Si no hay datos en content/site.ts, invita a preguntar en YouTube. */
export default function Contacto() {
  const { whatsapp, email, agenda } = site.contacto;
  const opciones = [
    agenda && { href: agenda, texto: "Agendar una llamada" },
    whatsapp && { href: `https://wa.me/${whatsapp}`, texto: "Escribir por WhatsApp" },
    email && { href: `mailto:${email}`, texto: "Enviar un correo" },
  ].filter(Boolean) as { href: string; texto: string }[];

  if (opciones.length === 0) {
    opciones.push({ href: `https://www.youtube.com/watch?v=${videos[0].id}`, texto: "Preguntar en los comentarios" });
  }

  return (
    <div className="flex flex-wrap gap-3">
      {opciones.map((o) => (
        <a key={o.href} href={o.href} target="_blank" rel="noopener noreferrer" className="boton boton-linea">{o.texto}</a>
      ))}
    </div>
  );
}
