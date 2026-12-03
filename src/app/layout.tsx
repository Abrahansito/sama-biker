import type { Metadata } from "next";
import localFont from "next/font/local";
import { Footer } from "@/components/footer";
import { Navbar } from "@/components/navbar";
import { siteUrl } from "@/lib/site-url";
import "./globals.css";

const inter = localFont({
  src: "../../node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2",
  variable: "--font-inter",
  weight: "100 900",
  display: "block",
  fallback: ["Arial", "sans-serif"],
});

const racing = localFont({
  src: "../../node_modules/@fontsource/racing-sans-one/files/racing-sans-one-latin-400-normal.woff2",
  variable: "--font-racing",
  weight: "400",
  display: "block",
  fallback: ["Arial", "sans-serif"],
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl ?? "http://localhost:3000"),
  title: { default: "SAMA BIKERS | Repuestos y accesorios para moto", template: "%s | SAMA BIKERS" },
  description: "Explora el catálogo de repuestos y accesorios para moto de Sama Bikers en Chiclayo. Consulta atención y disponibilidad por WhatsApp.",
  icons: { icon: "/imagen/Bikerr.png" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es-PE" className={`${inter.variable} ${racing.variable}`}>
      <body>
        <a className="skip-link" href="#contenido">Ir al contenido</a>
        <Navbar />
        <main id="contenido">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
