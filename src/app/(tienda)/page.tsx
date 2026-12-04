import { ArrowRight, ChevronDown, ShieldCheck, Truck } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { ProductCard } from "@/components/product-card";
import { WhatsAppIcon } from "@/components/whatsapp-icon";
import { listPublishedProducts } from "@/lib/catalog-repository";
import { siteUrl } from "@/lib/site-url";
import { whatsappLink } from "@/lib/store";

const benefits = [
  { icon: Truck, title: "Envíos a todo el Perú", description: "Enviamos a través de tu agencia preferida." },
  { icon: ShieldCheck, title: "Garantía asegurada", description: "Productos originales con respaldo." },
  { icon: WhatsAppIcon, title: "Asesoría experta", description: "Te ayudamos a elegir el repuesto adecuado para tu moto." },
];

const heroPoster = "/imagen/inicio-poster.jpg";

export default async function Home() {
  const featured = await listPublishedProducts(true);
  return (
    <>
      <link rel="preload" as="image" href={heroPoster} fetchPriority="high" />
      <section className="hero" aria-labelledby="hero-title">
        <div className="hero-media" aria-hidden="true" style={{ backgroundImage: `url(${heroPoster})` }}>
          <video className="hero-video" poster={heroPoster} autoPlay muted loop playsInline src="/video/moto-hero.mp4" />
        </div>
        <div className="hero-copy shell">
          <h1 className="display" id="hero-title">SAMA <span className="accent">BIKERS</span></h1>
          <p>
            <span>Encuentra los mejores repuestos y accesorios para tu moto.</span>
            <span>Calidad garantizada, velocidad en la entrega y la confianza que necesitas en cada kilómetro.</span>
          </p>
          <div className="hero-actions">
            <Link href="/catalogo" className="button button--red">Ver catálogo <ArrowRight size={21} aria-hidden="true" /></Link>
            <Link href="/contacto" className="button button--outline">Contáctanos</Link>
          </div>
        </div>
        {featured.length > 0 && (
          <a href="#destacados" className="hero-down" aria-label="Ver productos destacados">
            <span>Destacados</span>
            <ChevronDown size={32} aria-hidden="true" />
          </a>
        )}
      </section>

      <section className="section featured" id="destacados" aria-labelledby="featured-title" hidden={!featured.length}>
        <div className="shell">
          <div className="section-heading">
            <p className="eyebrow">Novedades</p>
            <h2 className="display" id="featured-title">Productos <span className="muted">destacados</span></h2>
          </div>
          <div className="product-grid featured-grid">
            {featured.map((product) => <ProductCard key={product.id} product={product} origin={siteUrl} />)}
          </div>
          <div className="section-action">
            <Link href="/catalogo" className="button button--outline">Ver todo el catálogo</Link>
          </div>
        </div>
      </section>

      <section className="benefits" aria-label="Servicios de Sama Bikers">
        <div className="shell benefits-grid">
          {benefits.map(({ icon: Icon, title, description }) => (
            <div key={title} className="benefit">
              <Icon className="service-icon" aria-hidden="true" />
              <h3>{title}</h3>
              <p>{description}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="special" aria-labelledby="special-title">
        <Image src="/imagen/motos.png" alt="" fill sizes="100vw" />
        <div className="special-shade" />
        <div className="shell special-content">
          <h2 className="display" id="special-title">¿No encuentras <span className="accent">tu repuesto?</span></h2>
          <p>Importamos accesorios bajo pedido. Escríbenos para consultar por el tuyo.</p>
          <a className="button button--red" href={whatsappLink("Hola, SAMA BIKERS. Quisiera cotizar un pedido especial.")}
            aria-label="Cotizar pedido especial por WhatsApp" target="_blank" rel="noopener noreferrer">
            <WhatsAppIcon size={19} /> Cotizar pedido especial
          </a>
        </div>
      </section>
    </>
  );
}
