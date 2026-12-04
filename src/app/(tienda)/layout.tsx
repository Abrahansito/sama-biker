import type { ReactNode } from "react";
import { Footer } from "@/components/footer";
import { Navbar } from "@/components/navbar";

export default function StorefrontLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <a className="skip-link" href="#contenido">Ir al contenido</a>
      <Navbar />
      <main id="contenido">{children}</main>
      <Footer />
    </>
  );
}
