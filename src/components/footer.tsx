import Image from "next/image";
import Link from "next/link";
import { navigation, whatsappDisplay, whatsappLink } from "@/lib/store";
import { WhatsAppIcon } from "./whatsapp-icon";

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="shell">
        <div className="footer-grid">
          <div>
            <Link href="/" className="footer-brand">
              <Image src="/imagen/Bikerr.png" alt="" width={82} height={48} />
              <span className="display">SAMA <span className="accent">BIKERS</span></span>
            </Link>
            <p>Repuestos y accesorios para equipar tu moto.</p>
          </div>
          <nav aria-label="Navegación del pie de página">
            <h2>Navegación</h2>
            <ul>{navigation.map(({ href, label }) => <li key={href}><Link href={href}>{label}</Link></li>)}</ul>
          </nav>
          <div>
            <h2>Contacto</h2>
            <a className="inline-link" href={whatsappLink("Hola, SAMA BIKERS. Quisiera hacer una consulta.")}
              aria-label={`WhatsApp: ${whatsappDisplay}`} target="_blank" rel="noopener noreferrer">
              <WhatsAppIcon size={18} /> {whatsappDisplay}
            </a>
            <p>Chiclayo, Perú</p>
          </div>
        </div>
        <div className="footer-bottom">© SAMA BIKERS. Todos los derechos reservados.</div>
      </div>
    </footer>
  );
}
