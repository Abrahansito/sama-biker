import { MapPin } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { navigation, storeLocation, whatsappDisplay, whatsappLink } from "@/lib/store";
import { SocialLinks } from "./social-links";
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
            <ul>
              <li>
                <a className="inline-link" href={whatsappLink("Hola, SAMA BIKERS. Quisiera hacer una consulta.")}
                  aria-label={`WhatsApp: ${whatsappDisplay}`} target="_blank" rel="noopener noreferrer">
                  <WhatsAppIcon size={18} /> {whatsappDisplay}
                </a>
              </li>
              <li>
                <a className="inline-link" href={storeLocation.mapsUrl}
                  aria-label={`${storeLocation.label} en Google Maps`} target="_blank" rel="noopener noreferrer">
                  <MapPin size={18} aria-hidden="true" /> {storeLocation.label}
                </a>
              </li>
            </ul>
          </div>
          <nav aria-label="Redes sociales">
            <h2>Redes sociales</h2>
            <SocialLinks />
          </nav>
        </div>
        <div className="footer-bottom">© SAMA BIKERS. Todos los derechos reservados.</div>
      </div>
    </footer>
  );
}
