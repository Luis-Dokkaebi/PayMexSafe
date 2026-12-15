import type { Metadata, Viewport } from "next";
import { Inter, IBM_Plex_Mono } from "next/font/google";
import { SiteNav } from "@/components/SiteNav";
import { SiteFooter } from "@/components/SiteFooter";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const mono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-mono-plex", display: "swap" });

export const metadata: Metadata = {
  title: { default: "Pay Mex Safe", template: "%s · Pay Mex Safe" },
  description:
    "Pay Mex Safe: análisis de riesgo cambiario y de mercancía para importadores mexicanos, con Pay Mex Actuarial, 137 agentes auditables y Pay Mex Solution.",
};

export const viewport: Viewport = { themeColor: "#040812" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-MX" className={`${inter.variable} ${mono.variable}`}>
      <body className="min-h-screen bg-white font-sans text-slate-900">
        <a href="#contenido" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded focus:bg-white focus:px-3 focus:py-2">
          Saltar al contenido
        </a>
        <SiteNav />
        <main id="contenido">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
