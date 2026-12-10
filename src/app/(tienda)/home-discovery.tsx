import { ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { RevealSection } from "@/components/reveal-section";
import { WhatsAppIcon } from "@/components/whatsapp-icon";
import type { Product } from "@/data/products";
import { catalogGroupPath, catalogGroups, groupForProduct } from "@/lib/catalog-groups";
import { storeBrand, whatsappLink } from "@/lib/store";
import styles from "./home.module.css";

const categoryDetails = {
  cobertores: {
    detail: "Para motos lineales y mototaxis",
    image: "/imagen/categoria-cobertores.webp",
    message: `Hola, ${storeBrand.wordmark}. Quisiera consultar por un cobertor para mi moto lineal o mototaxi. ¿Qué medidas tienen disponibles?`,
  },
  iluminacion: {
    detail: "Faros, exploradoras e intermitentes",
    image: "/imagen/Faro neblinero.jpg",
    message: `Hola, ${storeBrand.wordmark}. Quisiera consultar por iluminación para mi moto.`,
  },
  accesorios: {
    detail: "Portacelulares, candados y más",
    image: "/imagen/Portacelular para moto.jpg",
    message: `Hola, ${storeBrand.wordmark}. Quisiera consultar por accesorios para mi moto.`,
  },
};

export function HomeCategories({ products }: { products: Product[] }) {
  return (
    <RevealSection className={styles.categorySection} aria-labelledby="category-title">
      <div className="shell">
        <div className={styles.sectionHeading} data-reveal-heading>
          <h2 id="category-title" className={`display ${styles.sectionTitle}`}>Categorías</h2>
        </div>
        <ul className={styles.categoryGrid} data-reveal-list>
          {catalogGroups.map(({ id, label }) => {
            const { detail, image, message } = categoryDetails[id];
            const product = products.find((entry) => groupForProduct(entry) === id);
            const name = label.toLocaleLowerCase("es");
            return (
              <li key={id} className={styles.categoryCard}>
                <div className={styles.categoryMedia} data-illustration={id === "cobertores" && !product}>
                  <Image src={product?.images[0] ?? image} alt="" fill sizes="(max-width: 620px) 40vw, (max-width: 1250px) 31vw, 400px" />
                </div>
                <div className={styles.categoryBody}>
                  <h3 className={`display ${styles.categoryName}`}>{label}</h3>
                  <p>{detail}</p>
                  {product ? (
                    <Link className={styles.categoryAction} href={catalogGroupPath(id)}>
                      Ver {name} <ArrowRight size={17} aria-hidden="true" />
                    </Link>
                  ) : (
                    <a className={styles.categoryAction} href={whatsappLink(message)} target="_blank" rel="noopener noreferrer"
                      aria-label={`Consultar ${name} por WhatsApp`}>
                      <WhatsAppIcon size={17} /> Consultar {name}
                    </a>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </RevealSection>
  );
}
