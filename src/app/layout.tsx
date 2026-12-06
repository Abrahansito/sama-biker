import type { Metadata } from "next";
import localFont from "next/font/local";
import { siteUrl } from "@/lib/site-url";
import "./globals.css";

const inter = localFont({
  src: "../../node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2",
  variable: "--font-inter",
  weight: "100 900",
  display: "block",
  fallback: ["Arial", "sans-serif"],
});

const display = localFont({
  src: "./(tienda)/fonts/barlow-condensed-800-italic.woff2",
  variable: "--font-display",
  weight: "800",
  style: "italic",
  display: "block",
  fallback: ["Arial Narrow", "Arial", "sans-serif"],
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl ?? "http://localhost:3000"),
  title: { default: "SAMA BIKERS | Repuestos y accesorios para moto", template: "%s | SAMA BIKERS" },
  description: "Explora el catálogo de repuestos y accesorios para moto de Sama Bikers en Chiclayo. Consulta atención y disponibilidad por WhatsApp.",
  icons: { icon: "/imagen/Bikerr.png" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es-PE" data-scroll-behavior="smooth" className={`${inter.variable} ${display.variable}`}>
      <body>{children}</body>
    </html>
  );
}
