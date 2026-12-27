import type { Metadata, Viewport } from "next";
import "@fontsource/barlow-condensed/600.css";
import "@fontsource/barlow-condensed/700.css";
import "@fontsource/barlow-condensed/800.css";
import "@fontsource-variable/source-sans-3";
import "./globals.css";
import { site } from "@/content/site";

const titulo = "YouTube con VE: convierte tu canal en clientes para tu negocio";
const descripcion =
  "Estrategia de YouTube para profesionales, emprendedores y negocios. Visibilidad estratégica para ganar autoridad y conseguir clientes.";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: titulo,
  description: descripcion,
  alternates: { canonical: "/" },
  openGraph: { title: titulo, description: descripcion, url: "/", siteName: site.nombre, locale: "es", type: "website", images: ["/og.png"] },
  twitter: { card: "summary_large_image", title: titulo, description: descripcion, images: ["/og.png"] },
};

export const viewport: Viewport = { themeColor: "#ffffff" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const datos = {
    "@context": "https://schema.org",
    "@type": "ProfessionalService",
    name: site.nombre,
    url: site.url,
    logo: `${site.url}/logo-ve.png`,
    description: descripcion,
    founder: { "@type": "Person", name: site.autor },
    sameAs: [site.canal],
  };
  return (
    <html lang="es">
      <body>
        {children}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(datos) }} />
      </body>
    </html>
  );
}
