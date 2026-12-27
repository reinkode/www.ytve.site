import type { Metadata } from "next";
import "@fontsource/barlow-condensed/700.css";
import "@fontsource/barlow-condensed/800.css";
import "@fontsource-variable/source-sans-3";
import "../globals.css";
import "@/modules/analytics/dashboard/dashboard.css";
import { getLocale } from "@/modules/analytics/dashboard/locale";

export const metadata: Metadata = { title: "Dashboard | YouTube con VE", robots: { index: false, follow: false } };

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang={await getLocale()}>
      <body className="bg-mist">{children}</body>
    </html>
  );
}
