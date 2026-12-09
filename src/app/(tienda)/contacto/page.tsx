import type { Metadata } from "next";
import { MapPin } from "lucide-react";
import { ContactForm } from "@/components/contact-form";
import { RevealSection } from "@/components/reveal-section";
import { SocialLinks } from "@/components/social-links";
import { WhatsAppIcon } from "@/components/whatsapp-icon";
import { storeLocation, whatsappDisplay, whatsappLink } from "@/lib/store";

export const metadata: Metadata = {
  title: "Contacto",
  description: `Encuentra a Sama Bikers en ${storeLocation.label}. Consulta por repuestos, accesorios y pedidos especiales.`,
};

export default function ContactPage() {
  return (
    <RevealSection className="shell inner-page" aria-labelledby="contact-title" animateVisible>
      <header className="section-heading page-heading" data-reveal-heading>
        <h1 id="contact-title" className="display">Contáctanos</h1>
        <p>Estamos listos para equipar tu aventura.</p>
      </header>
      <div className="contact-grid" data-reveal-list>
        <section className="contact-info" aria-labelledby="contact-info-title">
          <h2 id="contact-info-title">Información</h2>
          <a className="contact-method" href={storeLocation.mapsUrl}
            aria-label={`${storeLocation.label} en Google Maps`} target="_blank" rel="noopener noreferrer">
            <span className="service-icon"><MapPin aria-hidden="true" /></span>
            <div><h3>Ubicación</h3><p>{storeLocation.label}</p></div>
          </a>
          <a className="contact-method" href={whatsappLink("Hola, SAMA BIKERS. Quisiera hacer una consulta.")}
            aria-label={`Chat de atención por WhatsApp: ${whatsappDisplay}`} target="_blank" rel="noopener noreferrer">
            <span className="service-icon"><WhatsAppIcon /></span>
            <div><h3>Chat de atención</h3><p>{whatsappDisplay}</p></div>
          </a>
          <SocialLinks variant="contact" />
        </section>
        <ContactForm />
      </div>
      <iframe className="contact-map" data-reveal-item title={`Mapa de ${storeLocation.label}`} src={storeLocation.embedUrl}
        loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
    </RevealSection>
  );
}
