import type { Metadata } from "next";
import { MapPin } from "lucide-react";
import { ContactForm } from "@/components/contact-form";
import { RevealSection } from "@/components/reveal-section";
import { WhatsAppIcon } from "@/components/whatsapp-icon";
import { whatsappDisplay, whatsappLink } from "@/lib/store";

export const metadata: Metadata = {
  title: "Contacto",
  description: "Contacta con Sama Bikers por WhatsApp para consultar por repuestos, accesorios y pedidos especiales.",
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
          <div className="contact-method">
            <span className="service-icon"><MapPin aria-hidden="true" /></span>
            <div><h3>Ubicación</h3><p>Chiclayo, Perú</p></div>
          </div>
          <a className="contact-method" href={whatsappLink("Hola, SAMA BIKERS. Quisiera hacer una consulta.")}
            aria-label={`Chat de atención por WhatsApp: ${whatsappDisplay}`} target="_blank" rel="noopener noreferrer">
            <span className="service-icon"><WhatsAppIcon /></span>
            <div><h3>Chat de atención</h3><p>{whatsappDisplay}</p></div>
          </a>
        </section>
        <ContactForm />
      </div>
      <iframe className="contact-map" data-reveal-item title="Mapa de Chiclayo, Perú" src="https://www.google.com/maps?q=Chiclayo%2C%20Per%C3%BA&output=embed" loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
    </RevealSection>
  );
}
