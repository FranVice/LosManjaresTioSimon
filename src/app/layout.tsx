import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Plus_Jakarta_Sans } from "next/font/google";
import { LOCAL, SITIO } from "@/lib/local";
import "./globals.css";

const titulos = Cormorant_Garamond({ variable: "--f-titulos", subsets: ["latin"], weight: ["500", "600"], display: "swap" });
const cuerpo = Plus_Jakarta_Sans({ variable: "--f-cuerpo", subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(SITIO),
  title: { default: `${LOCAL.nombre} | Restaurante y tapería en Murcia`, template: `%s | ${LOCAL.nombre}` },
  description: "Cocina murciana en el barrio de Santa Eulalia: marineras, zarangollo, croqueta de puerro con leche de coco y menú del día. Mira la carta con precios y reserva.",
  openGraph: { type: "website", locale: "es_ES", siteName: LOCAL.nombre },
  twitter: { card: "summary_large_image" },
  formatDetection: { telephone: false },
};
export const viewport: Viewport = { themeColor: "#f6f1e7" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" data-scroll-behavior="smooth" className={`${titulos.variable} ${cuerpo.variable}`}>
      <body>{children}</body>
    </html>
  );
}
