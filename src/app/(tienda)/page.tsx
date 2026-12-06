import { ShieldCheck, Truck, Wrench } from "lucide-react";
import localFont from "next/font/local";
import Link from "next/link";
import { ProductCard } from "@/components/product-card";
import { WhatsAppIcon } from "@/components/whatsapp-icon";
import { listPublishedProducts } from "@/lib/catalog-repository";
import { siteUrl } from "@/lib/site-url";
import { whatsappLink } from "@/lib/store";
import { HomeHero } from "./home-hero";
import styles from "./home.module.css";

const barlow = localFont({
  src: "./fonts/barlow-condensed-800-italic.woff2",
  variable: "--font-home-display",
  weight: "800",
  style: "italic",
  display: "block",
});

const benefits = [
  { icon: Truck, title: "Envíos a todo el Perú" },
  { icon: ShieldCheck, title: "Garantía asegurada" },
  { icon: Wrench, title: "Asesoría para tu moto" },
];

export default async function Home() {
  const featured = await listPublishedProducts(true);
  const hasFeatured = featured.length > 0;

  return (
    <div className={`${styles.home} ${barlow.variable}`}>
      <HomeHero hasFeatured={hasFeatured} />

      <div className={styles.services}>
        <ul className={`shell ${styles.serviceList}`} aria-label="Servicios de Sama Bikers">
          {benefits.map(({ icon: Icon, title }) => (
            <li key={title}><Icon size={24} aria-hidden="true" />{title}</li>
          ))}
        </ul>
      </div>

      {hasFeatured && (
        <section className={styles.featured} id="destacados" aria-labelledby="featured-title">
          <div className="shell">
            <div className={styles.sectionHeading}>
              <h2 id="featured-title" className={styles.sectionTitle}>Productos <span>destacados</span></h2>
              <Link href="/catalogo" className={styles.catalogLink}>Ver catálogo completo</Link>
            </div>
            <div className={`product-grid ${styles.featuredGrid}`}>
              {featured.map((product) => <ProductCard key={product.id} product={product} origin={siteUrl} />)}
            </div>
          </div>
        </section>
      )}

      <section className={styles.special} aria-labelledby="special-title">
        <div className={`shell ${styles.specialInner}`}>
          <div>
            <h2 id="special-title" className={styles.sectionTitle}>¿Buscas un repuesto <span>especial?</span></h2>
            <p>Cuéntanos qué pieza necesitas y el modelo de tu moto. También importamos bajo pedido.</p>
          </div>
          <a className="button button--red" href={whatsappLink("Hola, SAMA BIKERS. Quisiera cotizar un pedido especial.")}
            aria-label="Cotizar pedido especial por WhatsApp" target="_blank" rel="noopener noreferrer">
            <WhatsAppIcon size={19} /> Cotizar pedido especial
          </a>
        </div>
      </section>
    </div>
  );
}
