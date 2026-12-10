import { ShieldCheck, Truck, Wrench } from "lucide-react";
import Link from "next/link";
import { ProductCard } from "@/components/product-card";
import { RevealSection } from "@/components/reveal-section";
import { WhatsAppIcon } from "@/components/whatsapp-icon";
import { listPublishedProducts } from "@/lib/catalog-repository";
import { siteUrl } from "@/lib/site-url";
import { storeBrand, whatsappLink } from "@/lib/store";
import { HomeCategories } from "./home-discovery";
import { HomeHero } from "./home-hero";
import { HomeVideos } from "./home-videos";
import styles from "./home.module.css";

const benefits = [
  { icon: Truck, title: "Envíos a todo el Perú" },
  { icon: ShieldCheck, title: "Garantía asegurada" },
  { icon: Wrench, title: "Asesoría para tu moto" },
];

export default async function Home() {
  const [products, featured] = await Promise.all([listPublishedProducts(), listPublishedProducts(true)]);
  const hasFeatured = featured.length > 0;

  return (
    <div className={styles.home} data-storefront-home>
      <HomeHero hasFeatured={hasFeatured} />

      <div className={styles.services}>
        <ul className={`shell ${styles.serviceList}`} aria-label={`Servicios de ${storeBrand.name}`}>
          {benefits.map(({ icon: Icon, title }) => (
            <li key={title}><Icon size={24} aria-hidden="true" />{title}</li>
          ))}
        </ul>
      </div>

      <HomeCategories products={products} />

      {hasFeatured && (
        <RevealSection className={styles.featured} id="destacados" aria-labelledby="featured-title">
          <div className="shell">
            <div className={styles.sectionHeading} data-reveal-heading>
              <h2 id="featured-title" className={`display ${styles.sectionTitle}`}>Productos <span>destacados</span></h2>
              <Link href="/catalogo" className={styles.catalogLink}>Ver catálogo completo</Link>
            </div>
            <div className={`product-grid ${styles.featuredGrid}`} data-reveal-list>
              {featured.map((product) => <ProductCard key={product.id} product={product} origin={siteUrl} />)}
            </div>
          </div>
        </RevealSection>
      )}

      <HomeVideos />

      <RevealSection className={styles.special} aria-labelledby="special-title">
        <div className={`shell ${styles.specialInner}`}>
          <div data-reveal-heading>
            <h2 id="special-title" className={`display ${styles.sectionTitle}`}>¿Buscas un repuesto <span>especial?</span></h2>
            <p>Cuéntanos qué pieza necesitas y el modelo de tu moto. También importamos bajo pedido.</p>
          </div>
          <a className="button button--red" data-reveal-item href={whatsappLink(`Hola, ${storeBrand.wordmark}. Quisiera cotizar un pedido especial.`)}
            aria-label="Cotizar pedido especial por WhatsApp" target="_blank" rel="noopener noreferrer">
            <WhatsAppIcon size={19} /> Cotizar pedido especial
          </a>
        </div>
      </RevealSection>
    </div>
  );
}
